# Ithra • Update 60 — The enemy strikes back

A single-player idle RPG set in Aelvar. Play directly from **dist/index.html**, or run **npm run dev** and open http://localhost:5173/. The checked-in game is ready to play. No account, external assets or package installation needed.
Check Enemy abilities before a run. Every listed attack replaces a regular swing. Each matching ward cuts that special by 12% up to 50%. Inspect gear in Equipment and review dungeon achievements in Vault records.

## Exploring the Eastern Marches

Open World Zones → Eastern Marches or take the ferry from the Heartlands. Choose Vendor in any eastern settlement to trade. Combat 26 starts the hunts. Adventuring 26 starts the regional gathering trips. Talk to Mira at the Trading Post for Claws on the Line. The three settlements also have independent local stories. Finish Let It Rest and reach Adventuring 40 to enter The Bellvault from Dungeons.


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

## Trying Updates 53–56

For the development build, check out updates-53-56 and open dist/index.html. To try it with an existing character, export your save first and import a copy on a separate local origin. Update 52 cannot read a v34 save.

1. Open Highmere → Guild Hall → Mining. Use Plan on the local order, add it to the queue and start the queue. Deliver 12 Copper ore from your bag. Guild ranks increase pay at 100, 400 and 1,200 reputation.
2. Review Charters for optional permanent benefits. Supplier’s seal costs 1.5 gold, Export licence costs 5 gold and Guild patronage costs 12.5 gold. They reduce shop prices by 10%, increase eligible sale prices by 10% or add 50% guild reputation respectively.
3. Build My home with 1 gold, 20 Ash planks and 12 Copper bars. Each workshop has two stages, each adding 5 percentage points to the relevant profession XP bonus. Both stages work offline.
4. Gather in any of four professions or at a World Zone gathering site. Check Guild Hall → Companions for sightings and select Follow. Encounters grant 25 copper plus 5 per activity level. A new friend averages one per 8,192 actions in its habitat, with no guaranteed deadline. Check Collections → Companions and the Welcome back report.

## Current release • Update 81 (Lantern House)

The complete playable release is in dist, including Bellvault test mode. Run npm start for local HTTP or open dist/index.html directly. The root GitHub Pages landing page redirects to dist. Update 81 includes all changes through the level-60 endgame and the latest visual overhaul. Browser saves are local and must be exported/imported manually when changing origins.
