# Jacob's Zombie Fortress - project guide

**Part 2 of Jacob's Zombie Survival**: a side-view fortress survival game for Jacob (age 9; he designs the games with his dad, the owner) and his friends. By day you build a fort (walls, watchtowers with fixed weapons, traps, barrels), by night you hold it against a wave of zombies; if they wreck the generator in the middle, the fort falls. Original game in the fortress-defense genre: inspired by games like Kingshot, never copying their names, art, UI or levels.

Plain HTML5 canvas + JavaScript, **no build step, no dependencies**: every picture and sound is made in code. Double-clicking `index.html` works; it also runs on phones/tablets and over home Wi-Fi via `share-on-network.command`. The README is the player-facing guide and lists what each file does. Part 1 lives in its own folder next to this one, `Jacob-ZombieSurvival` (finished, v1.0): never change that folder or its repo from here. Its CLAUDE.md has the history of the shared code (Wi-Fi, sound on phones, zombies...).

## Rules the owner cares about
- **Keep the folder and GitHub in step.** After each finished and tested change: commit and `git push` without asking first, then tell the owner it's done. Check `git status` is clean and HEAD = origin/main. End commit messages with the Co-Authored-By line from the system reminder. There is **no Claude Artifact** for Part 2 (the owner chose "GitHub page only" on 2026-11-28).
  - Public repo https://github.com/marknakasone85/Jacobs-Zombie-Fortress (account marknakasone85, signed in through `gh`). Public page https://marknakasone85.github.io/Jacobs-Zombie-Fortress/ (GitHub Pages from `main`, `.nojekyll`).
  - Commits use the GitHub noreply address (`111397626+marknakasone85@users.noreply.github.com`, set in this repo's git config). Never the owner's Gmail.
  - **Before every push, scan for private details** (Wi-Fi addresses, network names, the home location, emails, keys): the repo and everything in it are public. The owner also wants a security check before going public and a hard code review once the family has tested a version ("no leaks or security issues").
- Never write the family's home Wi-Fi address, network name or location in any file. Use `127.0.0.1` or `<wifi-network-address>`. Jacob's and Matthew's names being public is fine.
- Real gun calibres are welcome (".50 BMG", "7.62"); real brand names and real aircraft markings are not.
- **Keep it small and easy to deploy** (the owner: "want the size to be small"): no build tools, no npm, no outside scripts/fonts/trackers, no backend beyond `tools/share_server.py`. A 3D "hardcore" game is an idea for Part 3, not this one.
- **License:** MIT (`LICENSE`, copyright Mark A. Nakasone), like Part 1. Fonts in `css/fonts` are OFL.
- The owner adds requirements as they go; new requests extend the game. Never remove forts. Use sub-agents efficiently (the owner asked).

## The design (agreed 2026-11-28 with the owner and Jacob)
- Name "Jacob's Zombie Fortress", side view like Part 1, Wi-Fi co-op from the first version.
- **Players stay behind their walls** inside the fort (they can stand on walls and towers); "it's all about strategy, setting it up".
- Keep all of Part 1's guns, grenades, armor and zombie variety; add more, "be creative". **Forts at different levels with their own strong points** (forest, Arctic, city, "whatever"). v0.1 has Farmhouse Fort (farm theme), Arctic Outpost (snow), City Stronghold (city).
- Story: Part 1's rescue helicopter ran out of fuel; the zombies followed.

## How the fort works (js/fort.js)
- A level = a fort: `L.fort = { gen, walls: [[x, 'wood'] | [x]], towers, traps, barrels }` (levels.js has the field list). `buildFort(L)` turns it into `G.fort.pads` (sorted by x), `G.fort.gen` and the players' bounds `lo/hi` (the inner walls = closest to `gen`). `fortPad(i)`, `padTop`, `wallStanding`.
- **States:** `'day'` (build time, in `PLAYING`, so the world updates) → `startNight()` → `startWave(k)` (`'playing'`) → `waveCleared` (`'cleared'`, dawn) → `afterClear` → `startDay(k+1)`, or `showWin()` after the last night. Generator wrecked → `genDown()` → `'dying'` → `showGameOver()`; TRY AGAIN = `startLevel(i)`, which carries on from the saved fort.
- **Saving:** `save.fort = { lv, night, pads: [[kind, lv, paid]] }` (`saveFort()` at every day and night start and after every build). `loadFort` checks every pad against the level. `fortSaved(i)` = the save if it belongs to fort i. `save.gifts` = forts where the 60-coin supply crate was found. "Start over" (`restartFort`) refunds local players. `SAVE_KEY = 'jacob-zombie-fortress.v1'`, save codes start `ZF1-`.
- **Zombies:** `fortTarget(z)` = a player within 260 px, else the generator (`G.fort.genT`). `fortContact` (before moving) stops a zombie at a wall face or the generator and makes it smash it (`hitWall`, `hitGen`; `T.wallDmg`, bosses ×3, heavy ×2); Bomb Carriers light their fuse at a wall, and `bombieBlast` calls `fortBlast`. `fortClamp` (after moving) keeps them outside standing walls unless they are above the top (leapers jump onto walls when a player is up there). `wallBetween` stops bites through walls. Flyers ignore walls.
- **Diggers** (`T.dig`) are kept in `G.diggers`, not `G.zombies`, while underground, so bullets, blasts and traps can't touch them; `updateDiggers` pops them up inside. Count them wherever zombies are counted (`zombiesLeft`, `updateSpawning`, the off-screen arrows).
- **Fixed weapons:** a player standing on a tower's platform (`p.onPlat === pad.plat`) mans it (`p.manning`, their own gun rests, `tryShoot` skipped). Levels: 1 built, 2 Auto-Fire (fires alone at `AUTO_RANGE`/`AUTO_SLOW`), 3 Power Up (`turretStats`). Cannonballs are bullet kind `'ball'` (gravity `wp.lob`, explode like rockets; last in `BULLET_KINDS`).
- **Traps:** spikes (`z.spiked`), slime (`z.sticky`, Part 1's slime), mines (3 at x-50/x/x+50, `explode()` so they chain into barrels). Barrel spots make `G.barrels` (`fortBarrels`), refilled every night.
- **Build menu:** HTML `#build` docked at the bottom (`openBuild`, `renderBuild`, `buildOptions`, `buildKey`: B, arrows, 1-9, Esc), signs on the canvas in the day (`signPos`, `signAt`, click/tap). `fortAct(id, i, act, kind)` is the only thing that changes the fort: host only, state `'day'`, and the option must be in `buildOptions(pad)`. Guests send `{t:'fort', i, a, k}`. **Take it down** refunds everyone in `pad.paid`.
- **Night look:** `G.night` 0..1 (`update`), `drawNight` darkens (level `dark`), `drawFortLights` adds the generator's glow after; explosions, bullets and particles are drawn after the dark so they stay bright.
- Pictures: js/fortart.js (made by a sub-agent; sizes, pivots and its rules are in its header comments). The new zombies' extra bits (digger helmet/shovel, Wall Breaker helmet/wrecking ball) are in js/specials.js gear functions.

## Wi-Fi (same system as Part 1)
- Host-authoritative snapshots (`js/netgame.js`). The fort goes in `s.ft` (`fortSnap` / `applyFortSnap`: pads `[kind index, lv, hp, flags, aim, recoil, flash, mines, paid total]`, generator, diggers' x, night). Player item 33 = manning. The shop works in the day too (`shopOpen()`), as a personal overlay; the host keeps `'day'` (opening the shop doesn't change the state for everyone).
- Guests look at a build spot with their own camera (`G.buildFocus`, `G.netCam`).
- Security rules carried over from Part 1 (keep them): the share server only serves `/index.html`, `/css/`, `/js/`; only this computer hosts; 4-digit code; 3-hour limit; body/rate/connection limits; lookups by guest-sent names are prototype-free (`WALLS`, `TURRETS`, `TRAPS`, `BARREL_PRICE` too) and names go through `plainName()`.
- **Ports:** the family's share for Part 2 is **8020** (`share-on-network.command`), so it never clashes with Part 1's 8010. Test servers in `.claude/launch.json`: `fortress` (8791, this computer only), `fortress-wifi-test` (8793), `fortress-preview` (8792, the whole folder, this computer only). Never use 8010 or 8020 for tests while the family may be hosting.

## Security review (2026-11-28, v0.1) and the rules it left
The owner asked for a hard review. Three parallel reviews: privacy/secrets (files, history, picture metadata, GitHub settings: no leaks), the share server under attack (Part 1's hardening intact; added `RecursionError` handling and connection closing on refused messages in `do_POST`), and the game code (fixed below). Keep these rules:
- **Guests:** a guest's profile is taken once per seat (`s.helloed`); a resent `hello` must never refill health, armor or grenades. `pad.paid` is keyed by a lasting owner (`ownerOf`: 'l0'/'l1' on this computer, `slot.key` = 'g<id>.<random>' for a guest while they stay), refunds only go back to that owner (`refund`, capped at 999,999 coins), and a guest may only take down what they alone paid for (`canTakeDown`, `paidMask` in the snapshot). Swapping a barrel refunds the old one.
- **Snapshots on a guest** (`NetGame.apply`): every number goes through `num`/`int` with limits, every name through `pickOf`/known sets, every list through `list(v, max)`, the camera is clamped, effects are replayed through `cleanFx`/`cleanPart` (known particle types, a place for every particle, capped counts and sizes), each effect and sound in its own try. Never put a value from a snapshot, a save or a guest into innerHTML without making it a number first.
- **Saves:** `cleanPadSave` (util.js) keeps only short plain kinds, whole levels and owner keys; `loadFort` caps every saved payment at `padMaxCost`; save codes are UTF-8 safe. Day-1 forts are saved too (`fortSaved` accepts night 0).
- The repo's Wiki, Issues and Projects were switched off on the owner's yes (2026-11-28), so strangers can't post on a kid's project. Part 1's same guest/snapshot weaknesses are being fixed in Part 1's own folder and repo.

## Same website as Part 1 (trap)
- Both games are on `marknakasone85.github.io`, the same origin: they share localStorage and Cache Storage. So Part 2 has its own `SAVE_KEY` and its own offline cache name (`sw.js`, `CACHE = 'zombie-fortress'`). Keep them different. The service worker's scope is its own folder.

## Testing
- In the app's browser pane, drive the game from the page: `startLevel(i, true)`, `fortAct(...)`, `startNight()`, `step(1/30)` in a loop (a hidden pane doesn't animate). Put zombies with `spawnZombie(type)` and set `x`.
- **Wi-Fi with 3 players** in one browser (the owner's rule): start `fortress-wifi-test`, host on `http://localhost:8793`, guests on `http://127.0.0.1:8793` and `http://zombie.localhost:8793` (separate origins = separate saves), `startHostTicker()` on each guest. Test building by a guest, manning a turret, a night, the generator going down and TRY AGAIN. Afterwards remove `SAVE_KEY` from every test origin, close the tabs and stop the server.
- The pane pauses the game when it is hidden (`visibilitychange`); `resumeGame()`.
- Syntax check without a browser: `/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -e "checkSyntax('js/fort.js')"`. Two top-level functions with the same name don't error (the later file wins): grep before adding one.
- README pictures: `python3 tools/take_screenshots.py [scene ...]` (headless Chrome, temporary profile); scenes in `tools/screenshot_scenes.js`. Look at each picture before committing. Icons: `python3 tools/make_icons.py` (`tools/icon_art.js`: the stone wall, the MG and a zombie).

## Versions
- **0.1** (2026-11-28): first playable version, 3 forts. `VERSION` in js/util.js. Releases like Part 1: `python3 tools/make_release.py` (dist/, gitignored), then `gh release create v<version> dist/...zip` after the push; look inside the ZIP for private details first.
