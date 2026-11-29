"""Builds the double-click host app (tools/host_app.py) for the system it runs on, checks it, and packs it.

GitHub runs this on Mac, Windows and Linux (.github/workflows/host-apps.yml) and puts the results on the
Release page. It needs PyInstaller and Pillow (pip install pyinstaller pillow), which only GitHub's build
machines install: the game itself has no build step.

    python tools/build_host_app.py <download name>     e.g. Zombie-Fortress-Windows.exe

The app gets the game inside it (index.html, css/, js/: the only files the share server serves anyway),
so nothing else needs installing. Output: release-app/<download name> (build-app/ = PyInstaller's work).
"""
import os
import shutil
import subprocess
import sys
import tarfile

import PyInstaller.__main__

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WORK, DIST, OUT = (os.path.join(ROOT, d) for d in ("build-app", "build-app/dist", "release-app"))
MAC, WIN = sys.platform == "darwin", sys.platform.startswith("win")
NAME = "Zombie Fortress" if (MAC or WIN) else "zombie-fortress"


def build():
    sep = os.pathsep
    args = [
        os.path.join(ROOT, "tools", "host_app.py"),
        "--noconfirm", "--clean", "--name", NAME,
        "--workpath", WORK, "--distpath", DIST, "--specpath", WORK,
        "--paths", os.path.join(ROOT, "tools"),
        "--add-data", f"{os.path.join(ROOT, 'index.html')}{sep}game",
        "--add-data", f"{os.path.join(ROOT, 'css')}{sep}game/css",
        "--add-data", f"{os.path.join(ROOT, 'js')}{sep}game/js",
        "--exclude-module", "unittest", "--exclude-module", "pydoc", "--exclude-module", "doctest",
    ]
    if MAC:   # a .app bundle (a one-file .app is slow to start)
        args += ["--windowed", "--onedir", "--icon", os.path.join(ROOT, "icons", "icon-512.png"),
                 "--osx-bundle-identifier", "io.github.marknakasone85.zombiefortress"]
    elif WIN:  # one .exe, no console window
        args += ["--windowed", "--onefile", "--icon", os.path.join(ROOT, "icons", "icon-512.png")]
    else:      # one program file
        args += ["--onefile"]
    PyInstaller.__main__.run(args)


def program():
    if MAC:
        return os.path.join(DIST, NAME + ".app", "Contents", "MacOS", NAME)
    return os.path.join(DIST, NAME + (".exe" if WIN else ""))


def check():
    """Runs the built app's own self-check (tools/host_app.py --selftest)."""
    results = os.path.join(WORK, "selftest.txt")
    if os.path.exists(results):
        os.remove(results)
    code = subprocess.run([program(), "--selftest", results], timeout=180).returncode
    text = open(results, encoding="utf-8").read() if os.path.exists(results) else "(no results)"
    print(text)
    if code != 0 or "ALL OK" not in text:
        sys.exit(f"The built app failed its self-check (exit {code}).")


def pack(name):
    os.makedirs(OUT, exist_ok=True)
    dest = os.path.join(OUT, name)
    if os.path.exists(dest):
        os.remove(dest)
    if MAC:   # ditto keeps the app's signature and links intact
        subprocess.run(["ditto", "-c", "-k", "--keepParent", os.path.join(DIST, NAME + ".app"), dest], check=True)
    elif WIN:
        shutil.copy2(program(), dest)
    else:     # a .tar.gz keeps the "can run" permission
        with tarfile.open(dest, "w:gz") as t:
            t.add(program(), arcname=NAME)
    print(f"{dest}  {os.path.getsize(dest) / 1e6:.1f} MB")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    build()
    check()
    pack(sys.argv[1])
