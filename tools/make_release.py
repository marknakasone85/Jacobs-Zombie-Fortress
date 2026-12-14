#!/usr/bin/env python3
"""Make the download for a GitHub Release: dist/Jacobs-Zombie-Fortress-<version>.zip

Only what a player needs: the game (index.html, css/, js/), the Wi-Fi share (share-on-network.command,
tools/share_server.py and tools/host_app.py), the README and the LICENSE. (The double-click host apps for Mac,
Windows and Linux are built by GitHub and added to the same Release: .github/workflows/host-apps.yml.) Nothing else from the folder (no tools, notes, pictures,
hidden files). The version comes from VERSION in js/util.js.

    python3 tools/make_release.py
    gh release create v<version> dist/Jacobs-Zombie-Fortress-<version>.zip --title "..." --notes "..."
"""
import pathlib
import re
import subprocess
import sys
import zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
FILES = ['index.html', 'LICENSE', 'README.md', 'share-on-network.command', 'tools/share_server.py', 'tools/host_app.py']
FOLDERS = ['css', 'js']
RUNNABLE = {'share-on-network.command'}   # keeps its "double-click to run" permission inside the ZIP


def main():
    m = re.search(r"const VERSION = '([0-9.]+)'", (ROOT / 'js/util.js').read_text())
    if not m:
        sys.exit('No VERSION in js/util.js')
    version = m.group(1)
    top = f'Jacobs-Zombie-Fortress-{version}'
    paths = [ROOT / f for f in FILES]
    # only files git knows about: a scratch file left in js/ or css/ never ends up in the download (v0.36)
    tracked = subprocess.run(['git', 'ls-files', '-z', *FOLDERS], cwd=ROOT, capture_output=True, check=True).stdout.decode().split('\0')
    paths += sorted(ROOT / t for t in tracked if t and (ROOT / t).is_file())
    paths = [p for p in paths if not any(part.startswith('.') for part in p.relative_to(ROOT).parts)]
    out = ROOT / 'dist' / f'{top}.zip'
    out.parent.mkdir(exist_ok=True)
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
        for p in paths:
            rel = p.relative_to(ROOT).as_posix()
            info = zipfile.ZipInfo(f'{top}/{rel}', date_time=(2026, 1, 1, 0, 0, 0))
            info.external_attr = (0o100755 if rel in RUNNABLE else 0o100644) << 16   # (a regular file + its permissions: without the file type, the Mac's ditto dropped the .command's run permission, v0.46)
            info.compress_type = zipfile.ZIP_DEFLATED
            z.writestr(info, p.read_bytes())
    print(f'{out.relative_to(ROOT)}  {len(paths)} files, {out.stat().st_size // 1024} KB')


if __name__ == '__main__':
    main()
