# Biltong and Rice calculators

Hobby project: two installable web apps (PWAs) used on the owner's Samsung S25 Ultra in Chrome.

- Biltong: `index.html` at the repo root. Live at https://qman768.github.io/biltongcalculator/
- Rice: `rice/index.html`. Live at https://qman768.github.io/biltongcalculator/rice/

Each app is a single self-contained HTML file (inline CSS and JS, no build step, no dependencies). GitHub Pages serves `main`, so a push to `main` is live in a minute or two.

## Working with the owner

- Not a developer. Explain outcomes in plain English and give click-by-click steps for anything they must do (Google, phone settings).
- Australian spelling in anything user-facing. No em or en dashes in user-facing text.
- They're happy for Claude to commit and push app changes straight to `main` without asking.
- Before pushing a UI change, check it at phone width (375px) in a browser and look for console errors.

## Don't break saved data

Everything the user records lives in the phone's localStorage, and is mirrored to Google (below).

- Keep these localStorage keys stable: `biltong-state-v1`, `rice-state-v1`, `biltong-sync-url`, `biltong-sync-meta`, `rice-sync-meta`.
- Keep recipe `id`s and ingredient `name`s stable. Ticks, review adjustments, batches and reviews are keyed by them, so renaming one orphans its history.
- The old flavour-cure ids (`moroccan`, `italian`, etc., listed in `OLD_FLAVOUR_CURES`) are read-only history. The seasoning add-ons use `season-*` ids.
- When changing a recipe's base amounts, add a `{ date, text }` entry to its `history` so it shows as a new version.

## Biltong recipe model

- `kind: 'cure'` (Traditional, amounts per kg of raw meat) or `kind: 'season'` (seasoning add-ons, amounts per kg of finished biltong, shaken on in a bag after drying; no salt, no wet ingredients).
- `role` (salt, heat, flavour, vinegar, other) decides which review slider adjusts an ingredient. Review adjustments are multiplicative factors stored on the device.
- Tickboxes are only an "added" checklist (`state.added`). Tapping an ingredient name removes or re-adds it (`state.ticks`). In add-ons, a removed spice or chilli is shared across the remaining flavour ingredients; cures never redistribute.

## Google auto-save

- Backend code: `cloud-save/Code.gs` (Google Apps Script, stores JSON in Script Properties, keeps 3 daily snapshots, separate slot per app: default slot is biltong, `rice` slot is rice).
- The live Apps Script project in the owner's Google account is named "Copy of Biltong Save". After editing `Code.gs`, it must be pasted into that project and redeployed via Deploy > Manage deployments > edit (pencil) on the Active deployment > Version: New version. Never "New deployment": that changes the link and both apps stop saving.
- Check the deployed version by opening `<exec link>?info=1` (should return `{"version":2}` or higher).
- The `/exec` link is private (anyone with it can overwrite the data). Never commit it.
- The rice app refuses to save until the script reports version 2 or higher, so an old script can't overwrite biltong data. Keep that kind of guard if the protocol changes.

## PWA details

- `service-worker.js` (root) is network-first and ignores cross-origin and non-GET requests. Bump `CACHE_NAME` and update `ASSETS` if the cached files change.
- The biltong manifest `scope` is `./index.html` so the rice app installs separately. Keep the two scopes from overlapping.
- To change an installed app's icon, use new icon filenames so Android notices.

## Not in the repo

`Photos/` (the owner's recipe photos) and `.impeccable/` (local design-tool settings) are gitignored.
