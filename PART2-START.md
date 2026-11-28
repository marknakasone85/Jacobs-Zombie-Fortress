# Part 2: start here

(Notes from the Part 1 session, for the first Claude session in this folder. Nothing private in here.)

## The idea
Part 2 of **Jacob's Zombie Survival** is a brand-new, separate game, with its own folder (this one), its own GitHub repo and its own web page.
The owner's words: "more of a fortress survival game, Kingshot style, with weapons, traps, barrels, fixed weapons".

Make an ORIGINAL game in the fortress-defense / base-survival genre. Take inspiration from that kind of game, but don't copy Kingshot's name, characters, art, UI or levels.

The players defend a fortress against waves of zombies with:
- guns, like Part 1;
- walls and gates;
- traps: spikes, slime, mines...;
- explosive barrels;
- fixed weapons: mounted machine guns, cannons, flame turrets...;
- coins and upgrades between waves;
- bosses.

## First steps (don't start coding right away)
1. **Read Part 1's notes** to learn the style, the owner's rules and the traps already found: `~/Documents/Jacob-ZombieSurvival/CLAUDE.md` and `README.md`. Don't change anything in that folder or its repo; Part 1 is finished (v1.0).
2. **Talk with the owner and Jacob** (age 9; he designs the games with his dad).
   - Propose a short design: the core loop, what you build and place, the fixed weapons, the zombies and bosses, how it continues Part 1's story after the rescue, and Wi-Fi co-op.
   - Ask them to decide: the game's name, side view like Part 1 or top-down, and the first set of features.
3. **Set up the project** once the name is agreed:
   - `git init`, then `git config user.name marknakasone` and `git config user.email 111397626+marknakasone85@users.noreply.github.com`. Never use the owner's Gmail: the repo is public.
   - Create a new public GitHub repo with `gh` (account marknakasone85; the name is the owner's choice, e.g. Jacobs-Zombie-Fortress) only after they OK it.
   - Turn on GitHub Pages from `main`, with a `.nojekyll` file.
   - Add an MIT `LICENSE`, copyright Mark A. Nakasone (like Part 1).
   - Ask whether they also want a Claude Artifact copy like Part 1 has.
   - This folder may be renamed to match the game name before the repo is made.
4. **Build a small playable first version**, publish it on the new page, then grow it with them.

## How Part 1 is built (do the same)
- Plain HTML5 canvas + JavaScript, with no build step and no dependencies.
- Every picture and sound is made in code.
- Double-clicking `index.html` works.
- Works on phones and tablets (touch buttons, sideways), with a 16:9 canvas.
- A Content-Security-Policy, and bundled OFL fonts, so the page contacts no other website.
- Home-Wi-Fi co-op for 2 to 4 players through a small share server.
- Reuse Part 1 by **copying** files into this folder (each game keeps its own files):
  - the zombie drawings and types (`js/zombies.js`, `creatures.js`, `specials.js`);
  - guns (`js/weapons.js`);
  - barrels (`js/barrels.js`);
  - `js/audio.js` and `js/fx.js`;
  - the security-hardened `tools/share_server.py` with `js/net.js` / `netgame.js`;
  - the offline/home-screen setup (`sw.js`, `manifest.webmanifest`, `tools/make_icons.py`);
  - the screenshot and release tools.

## The owner's standing rules (carry them over)
- After each finished, tested change, commit and push (and update the Artifact if there is one) without asking first, then say it's done. Keep the folder, GitHub and the Artifact in step.
- Scan for private details before every push: the repo and everything in it are public.
- Never write the family's home Wi-Fi address, network name or location in any file.
- Jacob's and Matthew's names being public is fine.
- Real gun calibres are welcome; real brand names and real aircraft markings are not.
- Test Wi-Fi with 3 players in one browser using separate origins (localhost, 127.0.0.1, zombie.localhost) on test ports. Never use port 8010 while the family may be hosting. Back up and restore saves around tests.
- Use sub-agents efficiently, and run a secrets/security check before going public.

**What they like:** big chaotic kid-friendly set pieces, zombies with a "trick" you must answer, a boss on every level, satisfying weapons. They test on GitHub Pages and on real phones.

## Done for the first session
- The owner and Jacob have agreed a design.
- This folder, the new repo and its Pages site are set up, with a first playable version on the new page.
- There's a `CLAUDE.md` for this project and memory notes on what was learned.
- This file can then be deleted, or kept as history.
