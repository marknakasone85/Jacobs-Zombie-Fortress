#!/usr/bin/env python3
"""Check the game's download the way a family uses it: the ZIP unzipped, index.html opened straight from the folder
(file://, no server, nothing installed), in every web browser this computer has.

GitHub runs it on Windows, Linux and a Mac for every Release (.github/workflows/zip-check.yml). It runs here too:

    python3 tools/zip_check.py <unzipped game folder> [--version 0.46] [chrome edge firefox safari webkit]

With no browser names it tries every browser it finds. On GitHub's Mac that includes Safari itself (`open -a Safari`).
On any other Mac it runs 'webkit' instead: Safari's engine in a see-through window with a throwaway profile (a little
Swift program, compiled on the first run), so the check never opens or changes the person's own Safari. (GitHub's
virtual Mac has no working graphics for Safari: every canvas there stays black and can't be read, so the pictures and
the drawing are only noted there, not checked; the 'webkit' run on a real Mac checks them.) For each browser it adds a small test to the folder (zip-check.html, zip-check.js and
zip-check-early.js, a copy of index.html with the same security rules; all three are deleted afterwards) and opens it.
The test:
  - catches any error while the game loads, and checks that every one of the game's scripts loaded,
  - checks the title screen and its version, the three fonts, Web Audio, and the pictures in the build menu, the Gun
    Shop and the HOW TO page (the game draws them on canvases and turns them into images),
  - plays the Farmhouse Fort: a night starts, the player shoots 4 zombies, the canvas is drawn,
  - saves, reloads the page and checks the save came back (progress is kept between games),
  - then sends what it found back to this script by opening http://127.0.0.1:<port>/r?d=... (only this computer).
It also checks the Wi-Fi share from the folder (tools/share_server.py --local: serves the game, refuses other files)
and, on a Mac or Linux, that share-on-network.command can still be double-clicked (it's executable).
Exit code 0 = everything passed. A Markdown summary goes to $GITHUB_STEP_SUMMARY on GitHub.
"""
import argparse
import http.server
import json
import os
import pathlib
import re
import shutil
import signal
import socket
import subprocess
import sys
import tempfile
import threading
import time
import urllib.error
import urllib.parse
import urllib.request

TIMEOUT = 150   # seconds a browser gets for both pages


def browsers():
    """name -> how to start it with a URL (a function), for the browsers this computer has."""
    win, mac = sys.platform.startswith('win'), sys.platform == 'darwin'
    found = {}

    def first(paths):
        for p in paths:
            if p and (os.path.isfile(p) or shutil.which(p)):
                return shutil.which(p) or p
        return None

    pf, pf86, local = os.environ.get('ProgramFiles', r'C:\Program Files'), os.environ.get('ProgramFiles(x86)', r'C:\Program Files (x86)'), os.environ.get('LOCALAPPDATA', '')
    chrome = first([os.path.join(pf, r'Google\Chrome\Application\chrome.exe'), os.path.join(pf86, r'Google\Chrome\Application\chrome.exe'), os.path.join(local, r'Google\Chrome\Application\chrome.exe')] if win else
                   ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'] if mac else ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'])
    edge = first([os.path.join(pf86, r'Microsoft\Edge\Application\msedge.exe'), os.path.join(pf, r'Microsoft\Edge\Application\msedge.exe')] if win else
                 ['/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'] if mac else ['microsoft-edge', 'microsoft-edge-stable'])
    firefox = first([os.path.join(pf, r'Mozilla Firefox\firefox.exe'), os.path.join(pf86, r'Mozilla Firefox\firefox.exe')] if win else
                    ['/Applications/Firefox.app/Contents/MacOS/firefox'] if mac else ['firefox'])

    def chromium(exe):
        return lambda url, prof: [exe, '--headless=new', f'--user-data-dir={prof}', '--no-first-run', '--no-default-browser-check',
                                  '--disable-features=Translate', '--window-size=1280,800', url]
    if chrome:
        found['chrome'] = chromium(chrome)
    if edge:
        found['edge'] = chromium(edge)
        if not win and not mac and os.environ.get('GITHUB_ACTIONS'):   # GitHub's Linux machine installs Edge with a broken sandbox helper (it refuses to start)
            found['edge'] = lambda url, prof, f=found['edge']: f(url, prof)[:1] + ['--no-sandbox'] + f(url, prof)[1:]
    if firefox:
        found['firefox'] = lambda url, prof: [firefox, '-headless', '-no-remote', '-new-instance', '-profile', prof, '-width', '1280', '-height', '800', url]
    if mac and os.path.isdir('/Applications/Safari.app'):
        found['safari'] = lambda url, prof: ['open', '-a', 'Safari', url]
    if mac and not os.environ.get('GITHUB_ACTIONS'):
        found['webkit'] = lambda url, prof: [webkit_loader(), url, str(pathlib.Path(urllib.request.url2pathname(urllib.parse.urlsplit(url).path)).parent)]
    return found


WEBKIT_SWIFT = r'''import Cocoa
import WebKit
// tools/zip_check.py's 'webkit' browser: Safari's engine (WebKit) in a see-through window with a throwaway profile,
// so the check never opens or changes the person's own Safari. Arguments: the page's file:// URL, the game's folder.
final class Loader: NSObject {
  let web: WKWebView, win: NSWindow
  init(url: URL, folder: URL) {
    let cfg = WKWebViewConfiguration()
    cfg.websiteDataStore = .nonPersistent()
    web = WKWebView(frame: NSRect(x: 0, y: 0, width: 1280, height: 800), configuration: cfg)
    win = NSWindow(contentRect: NSRect(x: 40, y: 40, width: 1280, height: 800), styleMask: [.titled], backing: .buffered, defer: false)
    super.init()
    win.contentView = web
    win.alphaValue = 0.01
    win.orderFrontRegardless()
    web.loadFileURL(url, allowingReadAccessTo: folder)
  }
}
let a = CommandLine.arguments
let app = NSApplication.shared
app.setActivationPolicy(.accessory)
let loader = Loader(url: URL(string: a[1])!, folder: URL(fileURLWithPath: a[2]))
app.run()
'''


def webkit_loader():
    """Compile the WebKit loader once (cached in the temp folder). The Command Line Tools may carry a newer macOS SDK
    than their Swift compiler can read, so it tries the SDKs it finds, newest first."""
    import hashlib
    out = pathlib.Path(tempfile.gettempdir()) / ('zf-webkit-' + hashlib.sha1(WEBKIT_SWIFT.encode()).hexdigest()[:10])
    if out.is_file():
        return str(out)
    src = out.with_suffix('.swift')
    src.write_text(WEBKIT_SWIFT, encoding='utf-8')
    sdks = [None] + sorted((str(p) for base in ('/Library/Developer/CommandLineTools/SDKs', '/Applications/Xcode.app/Contents/Developer/Platforms/MacOSX.platform/Developer/SDKs')
                            for p in pathlib.Path(base).glob('MacOSX*.sdk') if pathlib.Path(base).is_dir()), reverse=True)
    for sdk in sdks:
        r = subprocess.run(['swiftc', '-O', str(src), '-o', str(out)] + (['-sdk', sdk] if sdk else []), capture_output=True)
        if r.returncode == 0 and out.is_file():
            return str(out)
    raise RuntimeError('could not compile the WebKit loader (swiftc): ' + r.stderr.decode('utf-8', 'replace')[-300:])


class Results:
    def __init__(self):
        self.got, self.cv = {}, threading.Condition()

    def put(self, d):
        with self.cv:
            self.got[d.get('browser', '?')] = d
            self.cv.notify_all()

    def wait(self, name, secs):
        end = time.time() + secs
        with self.cv:
            while name not in self.got and time.time() < end:
                self.cv.wait(end - time.time())
            return self.got.get(name)


def start_listener(res):
    class H(http.server.BaseHTTPRequestHandler):
        def do_GET(self):
            u = urllib.parse.urlsplit(self.path)
            if u.path == '/r':
                try:
                    d = json.loads(urllib.parse.parse_qs(u.query).get('d', ['{}'])[0])
                    if isinstance(d, dict):
                        res.put(d)
                except ValueError:
                    pass
            body = b'<!doctype html><title>done</title><h1>Checked.</h1>'
            self.send_response(200)
            self.send_header('Content-Type', 'text/html')
            self.send_header('Content-Length', str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def log_message(self, *a):
            pass
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def game_funcs(folder):
    """One top-level function from each of the game's scripts: if a script didn't load, its function is missing."""
    out = []
    for src in re.findall(r'<script src="(js/[^"]+)"></script>', (folder / 'index.html').read_text(encoding='utf-8')):
        m = re.search(r'^function (\w+)', (folder / src).read_text(encoding='utf-8'), re.M)
        if m:
            out.append([src, m.group(1)])
    return out


EARLY = r"""'use strict';
// zip-check: catch every error while the game loads (tools/zip_check.py; this file is deleted afterwards)
window.__zc = { errors: [] };
addEventListener('error', e => {
  const t = e.target, src = t && t !== window && (t.src || t.href);
  window.__zc.errors.push(src ? 'could not load ' + String(src).split('/').slice(-2).join('/') : String(e.message) + ' (' + String(e.filename || '').split('/').pop() + ':' + e.lineno + ')');
}, true);
addEventListener('unhandledrejection', e => window.__zc.errors.push('promise: ' + String(e.reason)));
"""

TEST = r"""'use strict';
// zip-check: the test (tools/zip_check.py; this file is deleted afterwards)
(() => {
  const CONF = __CONF__;
  const phase2 = location.search.indexOf('phase=2') >= 0;
  let R;
  if (phase2) { try { R = JSON.parse(decodeURIComponent(location.hash.slice(1))); } catch (e) { R = { browser: CONF.browser, ok: [], bad: ['the first page\'s results were lost on the reload'], errors: [] }; } }
  else R = { browser: CONF.browser, ua: navigator.userAgent, ok: [], bad: [], errors: [] };
  const check = (c, msg) => (c ? R.ok : R.bad).push(msg);
  let at = 'start';   // where the test is (for an error report)
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const errs = () => (window.__zc ? window.__zc.errors : ['the error catcher did not run']).map(e => (phase2 ? 'after the reload: ' : '') + e);
  const send = () => { R.errors = R.errors.concat(errs()); location.href = 'http://127.0.0.1:' + CONF.port + '/r?d=' + encodeURIComponent(JSON.stringify(R)); };
  async function first() {
    at = 'the scripts';
    const miss = CONF.funcs.filter(f => typeof window[f[1]] !== 'function').map(f => f[0]);
    check(!miss.length, miss.length ? 'scripts that did not load: ' + miss.join(', ') : 'all ' + CONF.funcs.length + ' game scripts loaded');
    const ver = typeof VERSION === 'string' ? VERSION : '?';
    R.version = ver;
    check(!CONF.version || ver === CONF.version, 'version ' + ver + (CONF.version ? ' (the release is ' + CONF.version + ')' : ''));
    const text = document.body.innerText || '';
    check(text.indexOf('VERSION ' + ver) >= 0 && text.indexOf('1 PLAYER') >= 0, 'the title screen shows VERSION ' + ver + ' and 1 PLAYER');
    const uz = document.getElementById('unzipFirst');
    check(!uz || getComputedStyle(uz).display === 'none', 'the "unzip it first" note is hidden');
    at = 'the fonts';
    for (const f of ['Bungee', 'Creepster', 'Rubik']) {
      let n = 0;
      try { const r = await Promise.race([document.fonts.load('20px ' + f), wait(8000)]); n = r && r.length || 0; } catch (e) { /* counted as not loaded */ }
      check(n > 0, 'font ' + f + (n ? ' loaded' : ' did NOT load'));
    }
    check(typeof (window.AudioContext || window.webkitAudioContext) === 'function', 'sound (Web Audio) is there');
    // Can this machine draw on canvases at all? (GitHub's virtual Mac can't for Safari: a new canvas can't be read back,
    // InvalidStateError, and everything stays black.) Then the pictures and the drawing are noted, not checked.
    at = 'a small canvas';
    let canvasOK = false;
    try { const t = document.createElement('canvas'); t.width = t.height = 8; const tc = t.getContext('2d'); tc.fillStyle = '#f00'; tc.fillRect(0, 0, 8, 8); canvasOK = tc.getImageData(0, 0, 1, 1).data[0] === 255; R.readback = canvasOK ? 'works' : 'reads the wrong colour'; } catch (e) { R.readback = e.name; }
    R.notes = [];
    if (!canvasOK) R.notes.push('this machine can\'t draw on canvases in this browser (a canvas read-back gave ' + R.readback + '; GitHub\'s virtual Mac has no graphics for Safari), so the pictures and the drawing are not checked here');
    const shown = (c, msg) => canvasOK ? check(c, msg) : R.notes.push('not checked here: ' + msg);
    at = 'the pictures in the shop and build menu';
    // the game draws its shop and build-menu pictures on little canvases and turns them into images (toDataURL)
    const urls = [].concat(Object.values(typeof ICON_URL === 'object' ? ICON_URL : {}), Object.values(typeof FORT_ICON_URL === 'object' ? FORT_ICON_URL : {}));
    const empty = urls.filter(u => typeof u !== 'string' || u.length < 400).length;
    shown(urls.length > 20 && !empty, 'the shop and build-menu pictures were made (' + urls.length + ' pictures, ' + empty + ' empty)');
    // play: the Farmhouse Fort, a night, four zombies in front of the player, hold FIRE
    at = 'starting the fort';
    const run = step; step = () => {};
    startLevel(0, true); G.talk = null;
    at = 'the menus';
    const pics = sel => {
      const cards = [...document.querySelectorAll(sel)];
      let good = 0;
      for (const el of cards) {
        const im = el.querySelector('img'), src = im ? im.getAttribute('src') || '' : '';
        if (src.length > 400 && im.clientHeight > 0) good++;
      }
      return [good, cards.length];
    };
    const hold = ms => CONF.pause ? wait(ms) : null;
    const ti = G.fort.pads.findIndex(q => q.type === 'tower');
    openBuild(ti); await hold(2500);
    const [bg, bn] = pics('#build .card');
    shown(bn > 3 && bg === bn, 'the build menu shows its pictures (' + bg + ' of ' + bn + ')');
    closeBuild();
    openDayShop(); await hold(2500);
    const [sg, sn] = pics('#shopGrid .card');
    shown(sn > 10 && sg === sn, 'the Gun Shop shows its pictures (' + sg + ' of ' + sn + ')');
    hideOverlays();
    openHowto(); await hold(1500);
    const [hg, hn] = pics('.howto .step');
    shown(hn > 3 && hg === hn, 'the HOW TO page shows its pictures (' + hg + ' of ' + hn + ')');
    hideOverlays();
    at = 'starting the night';
    startNight();
    for (let i = 0; i < 60; i++) { at = 'the night, frame ' + i; G.uiLock = false; run(1 / 30); }
    const p = G.players[0], zs = [];
    for (let i = 0; i < 4; i++) { const z = spawnZombie('walker'); z.x = p.x + 240 + i * 45; zs.push(z); }
    const t0 = performance.now();
    for (let i = 0; i < 450; i++) { at = 'shooting, frame ' + i; G.uiLock = false; keys[' '] = true; run(1 / 30); if (i % 2 === 0) { at = 'drawing, frame ' + i; render(); } }
    keys[' '] = false;
    R.msFrame = Math.round((performance.now() - t0) / 450 * 100) / 100;
    check(G.state === 'playing', 'a night at the Farmhouse Fort runs (state: ' + G.state + ')');
    const dead = zs.filter(z => z.dead).length;
    check(dead > 0, 'the player shot ' + dead + ' of 4 zombies');
    at = 'reading the canvas';
    const cv = document.getElementById('game');
    let cols = 0;
    if (canvasOK) { const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, seen = new Set(); for (let i = 0; i < d.length; i += 4 * 503) seen.add(d[i] << 16 | d[i + 1] << 8 | d[i + 2]); cols = seen.size; }
    shown(cols > 30, 'the game is drawn on the screen (' + cols + ' colours)');
    // progress: save, reload, see it come back
    at = 'saving';
    save.players[0].coins = 4321; writeSave();
    let stored = null; try { stored = localStorage.getItem(SAVE_KEY); } catch (e) { /* counted below */ }
    check(!!stored, 'the game saved in the browser');
  }
  async function second() {
    check(save && save.players && save.players[0] && save.players[0].coins === 4321, 'the save came back after reloading the page (progress is kept)');
    writeSave = () => {};
    try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* nothing to clean */ }
  }
  addEventListener('load', () => setTimeout(async () => {
    try { await (phase2 ? second() : first()); } catch (e) { check(false, 'error while testing (' + at + '): ' + e + ' | ' + String(e && e.stack || '').split('\n').slice(0, 6).join(' <- ')); }
    if (phase2) return send();
    R.errors = R.errors.concat(errs());
    location.replace(location.pathname.split('/').pop() + '?phase=2#' + encodeURIComponent(JSON.stringify(R)));
  }, 400));
})();
"""


def make_test_page(folder, name, port, version, funcs, pause=False):
    html = (folder / 'index.html').read_text(encoding='utf-8')
    early = '<script src="zip-check-early.js"></script>'
    html = html.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n' + early, 1)
    html = html.replace('</body>', '<script src="zip-check.js"></script>\n</body>', 1)
    if early not in html or 'zip-check.js' not in html:
        sys.exit('index.html has no <meta charset="utf-8"> or </body>')
    (folder / 'zip-check-early.js').write_text(EARLY, encoding='utf-8')
    conf = json.dumps({'browser': name, 'port': port, 'version': version, 'funcs': funcs, 'pause': pause})
    (folder / 'zip-check.js').write_text(TEST.replace('__CONF__', conf), encoding='utf-8')
    (folder / 'zip-check.html').write_text(html, encoding='utf-8')
    return (folder / 'zip-check.html').resolve().as_uri() + '?phase=1'


def clean_test_page(folder):
    for f in ('zip-check.html', 'zip-check.js', 'zip-check-early.js'):
        try:
            (folder / f).unlink()
        except FileNotFoundError:
            pass


def stop(proc, name):
    if name == 'safari':
        subprocess.run(['osascript', '-e', 'quit app "Safari"'], capture_output=True)
    if proc.poll() is None:
        if sys.platform.startswith('win'):
            subprocess.run(['taskkill', '/F', '/T', '/PID', str(proc.pid)], capture_output=True)
        else:
            try:
                os.killpg(proc.pid, signal.SIGTERM)
            except (ProcessLookupError, PermissionError):
                pass
        try:
            proc.wait(10)
        except subprocess.TimeoutExpired:
            proc.kill()


def check_browser(folder, name, cmd, res, port, version, funcs, shots=None):
    url = make_test_page(folder, name, port, version, funcs, pause=bool(shots))
    prof = tempfile.mkdtemp(prefix='zf-' + name + '-')
    log = open(os.path.join(prof, 'zip-check-browser.log'), 'w+b')
    kw = {'stdout': log, 'stderr': subprocess.STDOUT}
    if not sys.platform.startswith('win'):
        kw['start_new_session'] = True
    t0 = time.time()
    proc = subprocess.Popen(cmd(url, prof), **kw)
    stop_shots = threading.Event()
    if shots:   # the screen every 1.5 s (a Mac): to look at the menus' pictures afterwards
        shots.mkdir(parents=True, exist_ok=True)
        def shoot():
            n = 0
            while not stop_shots.wait(1.5) and n < 40:
                n += 1
                subprocess.run(['screencapture', '-x', '-t', 'jpg', str(shots / f'{name}-{n:02d}.jpg')], capture_output=True)
        threading.Thread(target=shoot, daemon=True).start()
    try:
        d = res.wait(name, TIMEOUT)
        stop_shots.set()
    finally:
        stop(proc, name)
        clean_test_page(folder)
        log.seek(0)
        tail = log.read().decode('utf-8', 'replace').strip().splitlines()[-12:]
        log.close()
        shutil.rmtree(prof, ignore_errors=True)
    if not d:
        return {'browser': name, 'ok': [], 'bad': [f'no answer in {TIMEOUT} s (the page never finished)'] + [f'browser said: {t[:300]}' for t in tail], 'errors': []}
    d['secs'] = round(time.time() - t0, 1)
    return d


def check_share(folder):
    """The Wi-Fi share from the unzipped folder (the same server the Mac .command and the host apps run)."""
    out = {'browser': 'Wi-Fi share (tools/share_server.py)', 'ok': [], 'bad': [], 'errors': []}
    with socket.socket() as s:
        s.bind(('127.0.0.1', 0))
        port = s.getsockname()[1]
    kw = {'stdout': subprocess.PIPE, 'stderr': subprocess.STDOUT, 'cwd': folder}
    if not sys.platform.startswith('win'):
        kw['start_new_session'] = True
    proc = subprocess.Popen([sys.executable, '-I', 'tools/share_server.py', '--local', '--port', str(port), '--hours', '0.1'], **kw)
    try:
        def get(path):
            try:
                with urllib.request.urlopen(f'http://127.0.0.1:{port}{path}', timeout=5) as r:
                    return r.status, r.read()
            except urllib.error.HTTPError as e:
                return e.code, b''
        st = None
        for _ in range(40):
            try:
                st, body = get('/')
                break
            except OSError:
                time.sleep(0.25)
        (out['ok'] if st == 200 and b'Zombie Fortress' in body else out['bad']).append(f'serves the game: / -> {st}')
        st2, _ = get('/js/util.js')
        (out['ok'] if st2 == 200 else out['bad']).append(f'/js/util.js -> {st2}')
        st3, _ = get('/README.md')
        (out['ok'] if st3 in (403, 404) else out['bad']).append(f'refuses other files: /README.md -> {st3}')
    finally:
        stop(proc, 'share')
    if not sys.platform.startswith('win'):
        cmd = folder / 'share-on-network.command'
        (out['ok'] if os.access(cmd, os.X_OK) else out['bad']).append('share-on-network.command can be double-clicked (executable)')
    return out


def main():
    ap = argparse.ArgumentParser(description='Check the unzipped game download in every browser here.')
    ap.add_argument('folder')
    ap.add_argument('--version', default='')
    ap.add_argument('names', nargs='*', help='chrome, edge, firefox, safari, webkit (default: all found; Safari only on GitHub, webkit on any other Mac)')
    ap.add_argument('--shots', default='', help='a folder for screenshots of Safari while it runs (a Mac only)')
    a = ap.parse_args()
    folder = pathlib.Path(a.folder).resolve()
    if not (folder / 'index.html').is_file():
        sys.exit(f'No index.html in {folder}')
    have = browsers()
    names = a.names or [n for n in have if n != 'safari' or os.environ.get('GITHUB_ACTIONS')]
    if not names:
        sys.exit('No web browser found')
    res = Results()
    srv = start_listener(res)
    funcs = game_funcs(folder)
    plat = {'win32': 'Windows', 'darwin': 'Mac'}.get(sys.platform, 'Linux')
    report = []
    for n in names:
        if n not in have:
            report.append({'browser': n, 'ok': [], 'bad': ['not on this computer'], 'errors': []})
            continue
        print(f'{plat}: {n}...', flush=True)
        try:
            r = check_browser(folder, n, have[n], res, srv.server_address[1], a.version, funcs, shots=pathlib.Path(a.shots) if a.shots and n == 'safari' else None)
            if 'msFrame' not in r and 'version' not in r:   # it never answered: once more (GitHub's machines stall a browser now and then)
                print(f'{plat}: {n} again...', flush=True)
                r2 = check_browser(folder, n, have[n], res, srv.server_address[1], a.version, funcs)
                r = r2 if ('version' in r2) else r
        except (OSError, RuntimeError) as e:
            r = {'browser': n, 'ok': [], 'bad': [f'could not start it: {e}'], 'errors': []}
        report.append(r)
    srv.shutdown()
    report.append(check_share(folder))
    failed = False
    lines = [f'## The game ZIP on {plat}', '']
    for r in report:
        if r.get('readback') and r['readback'] != 'works':   # no canvas graphics: its pictures come out as 'data:,' and fail to load (part of the note)
            blank = [e for e in r.get('errors', []) if e.endswith('could not load data:,')]
            if blank:
                r['errors'] = [e for e in r['errors'] if e not in blank]
                r.setdefault('notes', []).append(f'{len(blank)} blank pictures (data:,) did not load: the same missing canvas graphics')
        bad = r.get('bad', []) + r.get('errors', [])
        failed |= bool(bad)
        extra = f" ({r['msFrame']} ms a frame, {r.get('secs')} s)" if 'msFrame' in r else ''
        lines.append(f"**{'PASS' if not bad else 'FAIL'}: {r['browser']}**{extra}")
        lines += [f'- ok: {m}' for m in r.get('ok', [])] + [f'- **FAILED: {m}**' for m in r.get('bad', [])] + [f'- **ERROR: {m}**' for m in r.get('errors', [])]
        lines += [f'- note: {m}' for m in r.get('notes', [])]
        if r.get('readback'):
            lines.append(f"- canvas read-back: {r['readback']}")
        if r.get('ua'):
            lines.append(f"- browser: `{r['ua']}`")
        lines.append('')
    text = '\n'.join(lines)
    print(text)
    if os.environ.get('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'], 'a', encoding='utf-8') as f:
            f.write(text + '\n')
    sys.exit(1 if failed else 0)


if __name__ == '__main__':
    main()
