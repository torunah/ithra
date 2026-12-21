# Project memory

## Product intent & audience

- Game with monster-hunting loot loops; players kill monsters for gear drops, including offline progression.
- Loot rarity is a core tuning concern; the player actively wants rare drops to feel achievable, not punishing.
- Currently 7 zones (5 "beginner", 2 late: Starfall Grove, Cinderwatch Keep); player plans to extend zones up to level 60 later.

## Brand personality & voice

- (Nothing inferred yet.)

## Visual design & UX direction

- Pixel-art creature PNGs are generated via a script (`tools/hunts.cjs`, with a boss art generator appended).
- Bosses get clear "BOSS" labels in zone hunt lists and loot dialogs; boss hoards are separately identified in loot tables.
- Latest boss implementation reuses existing monster art, removing generated image files as a failure point.

## Decisions, constraints & rationale

- Boss design pattern: one boss per zone, locked at zone's max level, stronger stats, guaranteed unique trophy material, 4 unique epic drops (beginner zones); last 2 zones add 1 legendary each (Evenstar on Moonwarden, Kingsbane on the Cinder King). Future zones (up to 60) should follow this shared pattern automatically.
- All drop weights live in a single monster data file; items, monsters, zones data are separate files wired together per zone. New hunts require save-activity counter initialization and test updates (some tests assumed exactly 2 regular hunts per zone).
- Watch for generated data files in the tools folder when editing drop tables; stylesheet cache marker goes stale after styling changes and must be regenerated before rebuilds.
- Rare-tier gear tuned up ~10x: ultra-rares 0.005% → 0.05% (Epics), legendaries 0.001–0.002% → 0.01–0.02%; mid-tier got a smaller boost; ultra-rare "no gear" chance on higher-level monsters shrank to compensate.
- **Persistence defect (diagnosed, ongoing):** the agent's sandbox and Bolt's preview/publish copy are out of sync — changes pass tests in-sandbox but don't reach the preview. Platform-level; re-applying repeatedly does not help.
- **GitHub is not a workaround within this project:** no repo, git commands blocked, no access to the player's GitHub account; Bolt preview never pulls from GitHub.
- **Migration plan (player is moving to a fresh project to escape the bug):** player exports via Bolt's GitHub integration (Connect → Create new repo from their side), then imports that repo into a new Bolt project. Caveat: any export snapshots Bolt's stale copy, so bosses/drop changes likely need one re-application in the new project — cheap because `.bolt/memory.md` travels with the code. Test sync there with a tiny visible change first. Zip download (project title → Download) is the non-Bolt fallback.
- **Recovery path if staying:** re-apply changes, verify files on disk, run tests (38 passing at last verification), ask player to reload preview and Publish; stale preview → Bolt **Version History** restore and report bug to Bolt support.
- Player verification checkpoint: Briarwood Vale showing 2 hunts with a gold BOSS badge on the second confirms a snapshot took.

## Open questions & assumptions

- New rarity tuning and boss encounters not yet validated by playtesting; drops may still feel too stingy.
- Zone extension to level 60 will need boss/loot design decisions for the new zones.
- Assume the sync defect persists until the player confirms bosses in preview/publish or Bolt resolves it; whether any snapshot captured the latest changes is unconfirmed.
- Whether the player has enabled Bolt's GitHub integration / completed the new-project migration is unknown.