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
- Latest re-application made bosses reuse existing monster art, removing generated image files as a failure point.

## Decisions, constraints & rationale

- Boss design pattern: one boss per zone, locked at zone's max level, stronger stats, guaranteed unique trophy material, 4 unique epic drops (beginner zones); last 2 zones add 1 legendary each (Evenstar on Moonwarden, Kingsbane on the Cinder King). Future zones (up to 60) should follow this shared pattern automatically.
- All drop weights live in a single monster data file; items, monsters, zones data are separate files wired together per zone. New hunts require save-activity counter initialization and test updates (some tests assumed exactly 2 regular hunts per zone).
- Watch for generated data files in the tools folder when editing drop tables; stylesheet cache marker goes stale after styling changes and must be regenerated before rebuilds.
- Rare-tier gear tuned up ~10x: ultra-rares 0.005% → 0.05% (Epics), legendaries 0.001–0.002% → 0.01–0.02%; mid-tier got a smaller boost; ultra-rare "no gear" chance on higher-level monsters shrank to compensate.
- **Persistence defect (diagnosed, ongoing):** the agent's sandbox and the project copy Bolt uses for preview/publish are out of sync — changes apply and pass tests inside the sandbox but don't reach the preview. Platform-level; cannot be fixed from inside the project. Re-applying code repeatedly does not help.
- **GitHub is not a workaround:** the workspace has no repo, git commands are blocked (commits deleted at turn end), and the agent has no access to the player's GitHub account. Bolt's preview never pulls from GitHub — it serves Bolt's own project copy. The player can enable Bolt's GitHub integration from the integrations menu themselves as an off-platform code backup; recommended as insurance while the sync bug persists.
- **Current recovery path:** re-apply changes directly, verify files on disk, run tests (38 passing as of last verification), then ask the player to reload the preview and click **Publish** if correct. If the preview shows stale state, advise using Bolt's **Version History** to restore and reporting the bug to Bolt support ("agent file changes not persisting between messages").
- Player verification checkpoint: Briarwood Vale showing 2 hunts with a gold BOSS badge on the second confirms a snapshot took.

## Open questions & assumptions

- New rarity tuning and boss encounters not yet validated by playtesting; drops may still feel too stingy and need further increases.
- Zone extension to level 60 will need boss/loot design decisions for the new zones.
- Unconfirmed whether any snapshot has captured the latest changes; assume the sync defect persists until the player sees the bosses in preview/publish and/or Bolt support resolves it.
- Whether the player has enabled Bolt's GitHub integration as an external backup is unknown.