"""Zombie Fortress: the double-click app that plays the game and shares it on your home Wi-Fi.

Double-click it and:
  * the game's own locked-down web server starts (tools/share_server.py, the same one share-on-network.command
    uses, with all its safety rules),
  * the game opens in your web browser (http://localhost:8020, the same address as share-on-network.command,
    so it's the same saves),
  * a small window shows the address your friends type on their phones, tablets or computers on the same
    Wi-Fi, and the join code once you press WI-FI -> HOST A GAME.
Close the window (or press STOP) and the sharing stops. It also stops by itself after 3 hours.

GitHub builds it into apps for Mac, Windows and Linux with the game inside (.github/workflows/host-apps.yml and
tools/build_host_app.py), so nothing needs installing. From the game's folder it also runs as it is:
    python3 tools/host_app.py
    python3 tools/host_app.py --selftest [results.txt]   checks the server answers right, then quits (for the builds)
    python3 tools/host_app.py --guitest                  builds the window without showing it, then quits
"""
import collections
import json
import os
import re
import sys
import threading
import time
import urllib.error
import urllib.request
import webbrowser

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import share_server as S  # noqa: E402

PORT, HOURS = 8020, 3
LOCAL_URL = f"http://localhost:{PORT}/index.html"
BG, PANEL, TEXT, MUTED, GREEN, GOLD, RED = "#160f2a", "#241a3e", "#f4f0ff", "#b8b0d8", "#7CFC4A", "#FFD23F", "#ff7a6a"


def game_root():
    """Where the game's files are: inside the app when it's built, else the folder this file is in."""
    if getattr(sys, "frozen", False):
        return os.path.join(sys._MEIPASS, "game")
    return os.path.dirname(HERE)


def game_version():
    try:
        with open(os.path.join(game_root(), "js", "util.js"), encoding="utf-8") as f:
            m = re.search(r"VERSION = '([0-9.]+)'", f.read())
        return m.group(1) if m else ""
    except OSError:
        return ""


class Feed:
    """Stands in for the console: the server's news ("Join code: 1234", "Player 2 joined") goes to the window.
    (A Windows app has no console at all, and the server calls sys.stdout.flush().)"""
    def __init__(self):
        self.lines = collections.deque(maxlen=40)

    def write(self, text):
        for line in str(text).splitlines():
            if line.strip():
                self.lines.append(line.strip())
        return len(text)

    def flush(self):
        pass


FEED = Feed()
sys.stdout = FEED
if sys.stderr is None:
    sys.stderr = FEED


class Sharing:
    """The game's web server running in the background. Raises OSError if the port is already in use."""
    janitor = False

    def __init__(self, port=PORT, hours=HOURS, local=False):
        S.ROOT = os.path.realpath(game_root())
        S.more_open_files()
        self.server = S.ShareServer(("127.0.0.1" if local else "0.0.0.0", port), S.GameOnlyHandler)
        self.port, self.running = port, True
        self.ip = None if local else S.lan_ip()
        S.ADDRESS = f"http://{self.ip}:{port}" if self.ip else f"http://localhost:{port}"
        self.ends = time.time() + hours * 3600
        if not Sharing.janitor:   # drops players who left (one for the whole app)
            Sharing.janitor = True
            threading.Thread(target=S.janitor, daemon=True).start()
        threading.Thread(target=self.server.serve_forever, daemon=True).start()
        self.timer = threading.Timer(hours * 3600, self.stop)
        self.timer.daemon = True
        self.timer.start()

    def stop(self):
        if not self.running:
            return
        self.running = False
        self.timer.cancel()
        self.server.shutdown()
        self.server.server_close()


# ---------------------------------------------------------------- the window
def run_window(test=False):
    import tkinter as tk
    from tkinter import messagebox

    root = tk.Tk()
    if test:
        root.withdraw()
    ver = game_version()
    root.title(f"Zombie Fortress {ver}".strip())
    root.configure(bg=BG, padx=22, pady=18)
    root.resizable(False, False)

    try:
        sharing = Sharing(port=8059, local=True) if test else Sharing()   # (tests never use the family's port)
    except OSError:
        root.withdraw()
        if test:
            root.destroy()
            return 0
        if messagebox.askyesno("Zombie Fortress", "Zombie Fortress is already open in another window "
                               "(or another program is using its address).\n\nOpen the game in your web browser?"):
            webbrowser.open(LOCAL_URL)
        root.destroy()
        return 0
    state = {"sharing": sharing}

    def label(parent, text, size=12, color=TEXT, bold=False, wrap=440, pady=2):
        w = tk.Label(parent, text=text, bg=parent["bg"], fg=color, font=("TkDefaultFont", size, "bold" if bold else "normal"),
                     wraplength=wrap, justify="left", anchor="w")
        w.pack(fill="x", anchor="w", pady=pady)
        return w

    def button(parent, text, cmd, color=GREEN):
        b = tk.Button(parent, text=text, command=cmd, font=("TkDefaultFont", 12, "bold"), bg=color, fg="#111111",
                      activebackground=color, highlightbackground=parent["bg"], relief="flat", padx=12, pady=5, cursor="hand2")
        return b

    tk.Label(root, text="ZOMBIE FORTRESS", bg=BG, fg=GREEN, font=("TkDefaultFont", 22, "bold")).pack(anchor="w")
    label(root, "The game is open in your web browser.", 13)
    row = tk.Frame(root, bg=BG)
    row.pack(fill="x", pady=(4, 12))
    button(row, "Open the game", lambda: webbrowser.open(LOCAL_URL), GOLD).pack(side="left")

    box = tk.Frame(root, bg=PANEL, padx=14, pady=12)
    box.pack(fill="x")
    label(box, "Play with friends on the same Wi-Fi", 14, GOLD, True)
    label(box, "1.  On their phone, tablet or computer, open this in the web browser:")
    addr = tk.Entry(box, font=("TkFixedFont", 16, "bold"), fg=GREEN, bg="#0e0a1c", readonlybackground="#0e0a1c",
                    relief="flat", justify="center", width=26, highlightthickness=0)
    addr.pack(fill="x", pady=6, ipady=6)

    def show_address():
        addr.configure(state="normal")
        addr.delete(0, "end")
        addr.insert(0, S.ADDRESS if state["sharing"].ip else "No Wi-Fi found")
        addr.configure(state="readonly")
    show_address()

    def copy():
        root.clipboard_clear()
        root.clipboard_append(S.ADDRESS)
        copied.configure(text="Copied!")
        root.after(1500, lambda: copied.configure(text=""))
    crow = tk.Frame(box, bg=PANEL)
    crow.pack(fill="x")
    button(crow, "Copy", copy, "#9fe8ff").pack(side="left")
    copied = tk.Label(crow, text="", bg=PANEL, fg=GREEN, font=("TkDefaultFont", 11, "bold"))
    copied.pack(side="left", padx=8)
    label(box, "2.  In the game on THIS computer, press WI-FI, then HOST A GAME, and tell your friends the 4-number code.", pady=(8, 2))
    news = label(box, "", 12, GREEN, True)
    if not sharing.ip:
        label(box, "This computer isn't on a Wi-Fi network, so friends can't join. You can still play on this computer.", 11, RED)

    status = label(root, "", 11, MUTED, pady=(12, 2))
    label(root, "Only use this on your own home Wi-Fi, not in cafes, hotels or airports. "
                "Only the game is shared, read-only.", 10, MUTED)
    brow = tk.Frame(root, bg=BG)
    brow.pack(fill="x", pady=(12, 0))

    def quit_app():
        state["sharing"].stop()
        root.destroy()

    def share_again():
        try:
            state["sharing"] = Sharing()
        except OSError:
            status.configure(text="Couldn't start sharing again: is Zombie Fortress open in another window?", fg=RED)
            return
        show_address()
        again.pack_forget()

    again = button(brow, "Share for 3 more hours", share_again, GREEN)
    button(brow, "STOP and quit", quit_app, RED).pack(side="right")
    root.protocol("WM_DELETE_WINDOW", quit_app)

    def tick():
        sh = state["sharing"]
        if sh.running:
            left = max(0, int(sh.ends - time.time()))
            status.configure(text=f"Sharing stops by itself in {left // 3600} h {left % 3600 // 60:02d} min.", fg=MUTED)
        else:
            status.configure(text="Sharing has stopped (3 hours are up). The game in your browser can't reach "
                                  "friends any more.", fg=RED)
            if not again.winfo_ismapped():
                again.pack(side="left")
        codes = [line for line in FEED.lines if "Join code" in line or "joined" in line or "left" in line or "closed" in line]
        news.configure(text=codes[-1] if codes else "")
        root.after(1000, tick)
    tick()

    if test:   # press the buttons once, then close
        copy()
        root.update()
        root.after(300, quit_app)
        root.mainloop()
        return 0
    webbrowser.open(LOCAL_URL)
    root.mainloop()
    return 0


# ---------------------------------------------------------------- checking a build
def selftest(out=None):
    """Starts the server on this computer only, checks it serves the game and nothing else, and that a
    Wi-Fi game can be hosted. Writes the results to `out`; returns 0 if everything is right."""
    lines, ok = [], [True]

    def check(name, good):
        ok[0] = ok[0] and bool(good)
        lines.append(("ok   " if good else "FAIL ") + name)

    try:
        import tkinter
        check("Tcl/Tk " + tkinter.Tcl().eval("info patchlevel"), True)
    except Exception as e:  # noqa: BLE001
        check(f"Tcl/Tk: {e!r}", False)
    check(f"game version {game_version() or '?'}", bool(game_version()))
    port = 8057
    try:
        sh = Sharing(port=port, hours=0.05, local=True)

        def get(path, data=None, headers=None):
            req = urllib.request.Request(f"http://127.0.0.1:{port}{path}", data=data, headers=headers or {})
            try:
                with urllib.request.urlopen(req, timeout=5) as r:
                    return r.status, r.read()
            except urllib.error.HTTPError as e:
                return e.code, b""

        st, body = get("/index.html")
        check("serves index.html", st == 200 and b"Zombie Fortress" in body)
        check("serves / as the game", get("/")[0] == 200)
        check("serves js/game.js", get("/js/game.js")[0] == 200)
        check("serves css/style.css", get("/css/style.css")[0] == 200)
        for bad in ("/tools/share_server.py", "/README.md", "/js/../tools/host_app.py", "/%2e%2e/LICENSE",
                    "/js/%252e%252e/util.js", "/.git/config", "/js/"):
            check("blocks " + bad, get(bad)[0] == 404)
        st, body = get("/net/host", b"{}", {"Content-Type": "application/json", "X-Zombie": "1"})
        code = json.loads(body or b"{}").get("code", "") if st == 200 else ""
        check(f"hosts a Wi-Fi game (code {code})", st == 200 and len(str(code)) == 4)
        check("the news reaches the window", any("Join code" in line for line in FEED.lines))
        sh.stop()
    except Exception as e:  # noqa: BLE001
        check(f"server: {e!r}", False)
    text = "\n".join(lines) + ("\nALL OK\n" if ok[0] else "\nFAILED\n")
    if out:
        with open(out, "w", encoding="utf-8") as f:
            f.write(text)
    if sys.__stdout__:
        sys.__stdout__.write(text)
    return 0 if ok[0] else 1


if __name__ == "__main__":
    args = sys.argv[1:]
    if args[:1] == ["--selftest"]:
        sys.exit(selftest(args[1] if len(args) > 1 else None))
    sys.exit(run_window(test=args[:1] == ["--guitest"]))
