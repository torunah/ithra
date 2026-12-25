# Ithra • Update 53 — Crafting Orders & Profession Guilds

A single-player idle RPG set in Aelvar. Play directly from **dist/index.html**, or run **npm run dev** and open http://localhost:5173/. The checked-in game is ready to play. No account, external assets or package installation needed.

## Switching editors

1. Clone https://github.com/torunah/ithra.git or import the repository into Bolt. Use main for the latest integrated version. Start with Node 22 and npm run dev. The preview serves dist on port 5173.
2. Before editing, check git status, fetch origin and fast-forward a clean main with git pull --ff-only. Commit outstanding work on its own branch before changing checkouts.
3. Read AGENTS.md, GAME_DESIGN.md and ROADMAP.md. Make a branch for your update. Run the checks below and review the diff including generated files.
4. Push your branch and merge it into main. In another editor or ChatGPT, ask it to open torunah/ithra, read the current main commit and these documents, then continue from that version. Each editor must fetch new changes. The separate ChatGPT-hosted game needs its own deployment.

## Development

Run from the repository root. The optional native canvas package is only required by some art generators. The game, tests and portable exporter use no external packages.

    npm run portable
    npm test
    node tools/audit.mjs

The first command rebuilds the file-mode script and hosted cache keys. npm run build is an alias. For static hosting publish dist as-is. On GitHub Pages with main and the root folder selected, the root landing page opens dist automatically.

## Move a character safely

On the original site, open Settings → Export save. Copy the complete Base64 string to a private file outside the repository. Open the destination game and back up any existing character before using Settings → Import save. Verify gear, levels and inventory before closing the original. Use one active copy to avoid divergent progress. Browser storage is tied to the origin and browser profile. File URLs can also have separate saves. Never publish your save code.

## Release record

The in-game patch history is in dist/data/patches.js. Update 41 corresponds to Sites source 374907351319c2d0c3c3d9dc3bdb755eb121649e. The earlier Bolt project remains on backup/bolt-before-update-41. See ARCHITECTURE.md for runtime details. Bundled fonts have license files in dist/fonts.
