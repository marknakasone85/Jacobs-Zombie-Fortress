#!/usr/bin/env python3
"""Take the pictures on the README page (the screenshots/ folder) with Google Chrome on a Mac.

Chrome opens the game hidden, tools/screenshot_scenes.js sets up each scene (a fort, what's built on it,
zombies, a gun firing), and Chrome saves a picture. macOS's own `sips` turns it into a small JPEG (1280x720).
Nothing is installed and your saved game isn't touched: Chrome uses a fresh, temporary profile.

    python3 tools/take_screenshots.py                 # all the pictures
    python3 tools/take_screenshots.py night city      # just these scenes
    python3 tools/take_screenshots.py night,1.3       # a scene at a different moment (seconds)

Look at the new pictures before saving them: zombies move a little differently every time.
"""
import pathlib
import re
import subprocess
import sys
import tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'screenshots'
CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

# scene in screenshot_scenes.js -> picture name, and how long Chrome waits (ms) for the scene to be set up
SCENES = {
    'night': ('fort-night', 4000),
    'build': ('build-the-fort', 3000),
    'forest': ('forest-fort', 4000),
    'desert': ('desert-fort', 4000),
    'arctic': ('arctic-outpost', 4000),
    'city': ('city-stronghold', 4000),
    'base': ('military-base', 4000),
    'wifi': ('three-friends', 4000),
    'big': ('big-zombies', 4000),
    'vehicles': ('zombie-vehicles', 4000),
    'guns': ('new-guns', 4000),
    'super': ('super-fortress', 4000),
    'journey': ('journey-map', 4000),
    'mountain': ('mountain-peak', 4000),
    'volcano': ('the-volcano', 4000),
    'dam': ('the-dam', 4000),
    'rig': ('oil-rig', 4000),
    'dc': ('washington-dc', 4000),
    'nyc': ('new-york', 4000),
    'vegas': ('las-vegas', 4000),
    'bunker': ('mountain-bunker', 4000),
    'cave': ('crystal-caverns', 4000),
    'zoo': ('roadside-zoo', 4000),
    'swamp': ('florida-swamp', 4000),
    'hollow': ('appalachian-hollow', 4000),
    'texas': ('texas-ranch', 4000),
    'kings': ('kings-and-wolves', 4000),
    'soldiers': ('four-soldiers', 4000),
    'towers': ('new-tower-guns', 4000),
    'armored': ('armored-zombies', 4000),
    'siege': ('siege-weapons', 4000),
}


def make_page(tmp, script='tools/screenshot_scenes.js'):
    """index.html, reading the game's files from this folder, without the security line
    (it would stop the extra script, which isn't one of the game's files), plus that script."""
    html = (ROOT / 'index.html').read_text()
    html = re.sub(r'<meta http-equiv="Content-Security-Policy"[^>]*>\n?', '', html)
    html = html.replace('<head>', f'<head><base href="{ROOT.as_uri()}/">', 1)
    html = html.replace('</body>', f'<script src="{script}"></script>\n</body>', 1)
    page = tmp / 'shots.html'
    page.write_text(html)
    return page


def main():
    wanted = sys.argv[1:] or list(SCENES)
    OUT.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as t:
        tmp = pathlib.Path(t)
        page = make_page(tmp)
        for arg in wanted:
            scene = arg.split(',')[0]
            if scene not in SCENES:
                sys.exit(f'No scene called {scene!r}. Scenes: {", ".join(SCENES)}')
            name, wait = SCENES[scene]
            png, jpg = tmp / f'{name}.png', OUT / f'{name}.jpg'
            subprocess.run([CHROME, '--headless=new', f'--user-data-dir={tmp / "profile"}', '--no-first-run',
                            '--allow-file-access-from-files', '--window-size=960,540', '--force-device-scale-factor=2',
                            '--hide-scrollbars', '--mute-audio', f'--virtual-time-budget={wait}',
                            f'--screenshot={png}', f'{page.as_uri()}#{arg}'], capture_output=True, timeout=120)
            if not png.exists():
                sys.exit(f'Chrome made no picture for {scene}')
            subprocess.run(['sips', '-s', 'format', 'jpeg', '-s', 'formatOptions', '72', '-z', '720', '1280',
                            str(png), '--out', str(jpg)], capture_output=True, check=True)
            print(f'{jpg.relative_to(ROOT)}  {jpg.stat().st_size // 1024} KB')


if __name__ == '__main__':
    main()
