# Ithra • Update 144 — Lasting Marks

A single-player idle RPG set in Aelvar. Play directly from **dist/index.html**, or run **npm run dev** (npm start is the same) and open http://localhost:5173/. The checked-in game is ready to play. No account, external assets or package installation needed.
Check Enemy abilities before a run. Every listed attack replaces a regular swing. Each matching ward cuts that special by 12% up to 50%. Inspect gear in Equipment and review dungeon achievements in Dungeon records.

## Current release • Update 144 (Lasting Marks)

The complete playable release is in dist, including Bellvault test mode at dist/bellvault.html. The root GitHub Pages landing page redirects to dist. Update 144 lets bleeding and poison carry over to the next enemy. Update 143 names special attacks on the swing bar and shows bleeding and poison as debuff icons. Update 142 removes doubled links from the World menu. Update 141 turns monster tricks into separate attacks used by chance. Update 140 lets places in the side menu open into their tabs. Update 139 gives 25 normal enemies a monster type with its own trick. Update 138 makes First steps show how to earn missing coins. Update 137 turns quest cards into bars that open on click. Update 136 redraws Vesper, the Last Toll at the shared pixel scale. Update 135 redraws seven rare creatures and the enemies of The Amber Cellar, The Sunless Court and the Larkhold battles. Update 134 redraws the 20 regular Northroad enemies. Update 133 redraws the 16 regular Heartlands enemies. Update 132 redraws the five regular Drowned Vesper enemies. Update 131 redraws the five regular Galecrest Ridge enemies. Update 130 redraws the five regular Saltwake Strand enemies. Update 129 draws new scenes for the seven later hunting zones. Update 128 gives all six dungeons matching pixel scenes. Update 127 adds backup files, a backup reminder, dungeon bars that open on click and fewer progress bars. Update 126 hides the admin panel from players. Update 125 redraws the three group specials. Update 124 animates every button press. Update 123 steadies the layout, so numbers, lists and pages no longer jump. Update 122 redraws Harth, the Orchard King, Orren, Aureth and Ilse. Update 121 redraws Orro, Vaun, Eris and the Hollow Sun. Update 120 redraws the six Bellvault enemies. Update 119 redraws the five raid bosses. Update 118 shows the full raid team fighting in the scene. Update 117 keeps enemies clear of the coin counter on phones. Update 116 previews gear on the hero in the bag, shops and marks windows. Update 115 shows equipped armour on the heroes, with 15 hand-drawn class sets. Update 114 shows the equipped tool tier in the hero's hands. Update 113 raises the Combat XP of dungeons and fort battles. Update 112 turns the admin panel (F8) into a movable window with pictures of every fort stage, weapon and tool. Update 111 adds three fort battles, their gear and the last Larkhold quest. Update 110 brings the fort to life while you build and lists every requirement at once. Update 109 gives the trainer notice and the activity bar more room. Update 108 adds Larkhold, a ruined fort you rebuild with gold, planks and bars. Update 107 marks what needs checking in red and rewrites the other guides. Update 106 rewrites the Combat guide in short sections. Update 105 keeps the health boxes clear of the fighters. Update 104 adds a pixel attack effect for each class. Update 103 makes food matter, lets heroes without food rest between fights and adds shop gear for Combat 20 to 50. Update 102 raises early weapon drops and adds shop gear to the beginner guide. Update 101 gives every class a starter weapon. Update 100 shortens the early levels in every skill and class. Update 99 adds a beginner guide, keeps the quest board close to your level and corrects tool direction and arm length in the work animations. Update 98 puts the equipped weapon in each hero's hands and lets the hero do the work in every profession. Update 97 redraws the three region maps in one style and completes the menu icon set. Update 96 adds The Amber Cellar, a six-room dungeon for Combat 50 with three sets, three weapons, a necklace and a companion. Update 95 doubles the road to level 60 and keeps every level. Update 94 lets Equip Best use overflow gear and marks waiting upgrades. Update 93 makes level 60 in a profession a long grind and keeps every existing level. Update 92 opens achievements, statistics, unlocks, session rates, the armory and loot history as pages instead of pop-ups. Update 91 fits every page to large monitors. Update 90 rebuilds the game view: a scene and activity bar on every page, all skills in one menu, and picture cards for professions. Update 88 gives 11 swords and 4 axes that shared pictures their own pixel art. Update 87 redraws the last 82 armour pieces and shields and 16 staffs and wands as pixel art. Update 86 redraws all 27 helmets and 27 main-hand weapons as pixel art. Update 85 redraws 36 rings and 9 necklaces as pixel art. Update 84 redraws all 17 cloaks and 54 trinkets as pixel art. Update 83 redraws all 45 bows and crossbows as pixel art. Update 82 repairs saves affected by the bag tab bug, adds a phone details sheet and lets you sell from Inventory. It includes the level-60 endgame and the Update 81 visual overhaul. Browser saves are local and must be exported and imported manually when changing origins.

## Exploring the Eastern Marches

Open World Zones → Eastern Marches or take the ferry from the Heartlands. Choose Vendor in any eastern settlement to trade. Combat 26 starts the hunts. Adventuring 26 starts the regional gathering trips. Talk to Mira at the Trading Post for Claws on the Line. The three settlements also have independent local stories. Finish Let It Rest and reach Adventuring 40 to enter The Bellvault from Dungeons. Finish Prune the Crown and reach Combat 50 to enter The Amber Cellar.


## Before a public release

RELEASE_CHECKLIST.md lists what to play, decide and fix before inviting players.

## Switching editors

1. Clone https://github.com/torunah/ithra.git or import the repository into Bolt. Use main for the latest integrated version. Start with Node 22 and npm run dev. The preview serves dist on port 5173.
2. Before editing, check git status, fetch origin and fast-forward a clean main with git pull --ff-only. Commit outstanding work on its own branch before changing checkouts.
3. Read AGENTS.md, GAME_DESIGN.md and ROADMAP.md. Make a branch for your update. Run the checks below and review the diff including generated files.
4. Push your branch and merge it into main. In another editor or ChatGPT, ask it to open torunah/ithra, read the current main commit and these documents, then continue from that version. Each editor must fetch new changes. The separate ChatGPT-hosted game needs its own deployment.

## Development

Run from the repository root. Some art generators need optional tools: @napi-rs/canvas, sharp or ImageMagick. The game, tests and portable exporter use no external packages.

    npm run portable
    npm test
    node tools/audit.mjs

The first command rebuilds the file-mode script and hosted cache keys. npm run build is an alias. For static hosting publish dist as-is. On GitHub Pages with main and the root folder selected, the root landing page opens dist automatically.

## Move a character safely

On the original site, open Settings → Back up save. Download the file or copy the complete Base64 string to a private file outside the repository. Open the destination game and back up any existing character before using Settings → Import save. Verify gear, levels and inventory before closing the original. Use one active copy to avoid divergent progress. Browser storage is tied to the origin and browser profile. File URLs can also have separate saves. Never publish your save code.

## Release record

The in-game patch history is in dist/data/patches.js. Update 41 corresponds to Sites source 374907351319c2d0c3c3d9dc3bdb755eb121649e. The earlier Bolt project remains on backup/bolt-before-update-41. See ARCHITECTURE.md for runtime details. Bundled fonts have license files in dist/fonts.

## Trying the Guild Hall, home and companions

These arrived in Updates 53–56 and are part of main. Saves now use version 49. Older saves upgrade when opened, but an older build cannot read a newer save. Export a backup before switching versions.

1. Open Highmere → Guild Hall → Mining. Use Plan on the local order, add it to the queue and start the queue. Deliver 12 Copper ore from your bag. Guild ranks increase pay at 100, 400 and 1,200 reputation.
2. Review Charters for optional permanent benefits. Supplier’s seal costs 1.5 gold, Export licence costs 5 gold and Guild patronage costs 12.5 gold. They reduce shop prices by 10%, increase eligible sale prices by 10% or add 50% guild reputation respectively.
3. Build My home with 1 gold, 20 Ash planks and 12 Copper bars. Each workshop has two stages, each adding 5 percentage points to the relevant profession XP bonus. Both stages work offline.
4. Gather in any of four professions or at a World Zone gathering site. Check Guild Hall → Companions for sightings and select Follow. Encounters grant 25 copper plus 5 per activity level. A new friend averages one per 8,192 actions in its habitat, with no guaranteed deadline. Check Records → Companions and the Welcome back report.
