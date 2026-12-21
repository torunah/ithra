# Project memory

## Product intent & audience

- Game with monster-hunting loot loops; players kill monsters for gear drops, including offline progression.
- Loot rarity is a core tuning concern; the player actively wants rare drops to feel achievable, not punishing.
- Currently 7 zones (5 "beginner", 2 late: Starfall Grove, Cinderwatch Keep); player plans to extend zones up to level 60 later.

## Brand personality & voice

- (Nothing inferred yet.)

## Visual design & UX direction

- Pixel-art creature PNGs are generated via a script (`tools/hunts.cjs` also has a boss art generator appended).
- Bosses get clear "BOSS" labels in zone hunt lists and loot dialogs; boss hoards are separately identified in loot tables.

## Decisions, constraints & rationale

- Boss design pattern: one boss per zone, locked at zone's max level, stronger stats, guaranteed unique trophy material, custom generated pixel art, 4 unique epic drops (beginner zones); last 2 zones add 1 legendary each. Future zones (up to 60) should follow this shared pattern automatically.
- All drop weights live in a single monster data file; items, monsters, zones data are separate files wired together per zone. New hunts require save-activity counter initialization and test updates (some tests assumed exactly 2 regular hunts per zone).
- Watch for generated data files in the tools folder when editing drop tables; stylesheet cache marker goes stale after styling changes and must be regenerated before rebuilds.
- Rare-tier gear tuned up ~10x: ultra-rares 0.005% → 0.05% (Epics), legendaries 0.001–0.002% → 0.01–0.02%; mid-tier got a smaller boost; ultra-rare "no gear" chance on higher-level monsters shrank to compensate.
- Note: the rare-rate tuning was found reverted in the data during boss work and restored — verify persistence when editing that file.

## Open questions & assumptions

- New rarity tuning and boss encounters not yet validated by playtesting; drops may still feel too stingy and need further increases.
- Zone extension to level 60 will need boss/loot design decisions for the new zones.