# Ithra

An idle fantasy RPG set in Aelvar. Play a Ranger, Vanguard or Arcanist, choose one of six specializations, and hunt solo or in packs across seven zones. Each of the twelve monsters has its own loot table.

## Run in Bolt or locally

Use Node.js 20 or newer. Run `npm run dev` to serve the game on port 5173. No dependencies or framework are required. The server serves the checked-in `dist` directory directly. Refresh the preview after editing.

## Editing the game

- Edit `dist/index.html`, `dist/css`, `dist/data` and the ES modules in `dist/js`. These are the editable sources. Keep the dist folder under version control.
- Set gear odds in `dist/data/monsters.js`. Each enemy rolls once per kill. A weight of 50 out of a million gives a 0.005% chance.
- Run `npm run build` after edits to update the cached asset URLs and portable fallback. The generated `dist/js/local.js` is used when opening the HTML directly from disk.
- Run `npm test` to check combat, loot, equipment, save migration and offline progression.
- For static hosting, publish `dist`. Art and fonts are included. Optional art-generation scripts in `tools` may require @napi-rs/canvas outside Bolt.

## Moving progress

The game stores saves in the browser for each site address. Use Settings → Export save on the original site, then Settings → Import save in the new preview. Keep a backup of the export outside the repository.
