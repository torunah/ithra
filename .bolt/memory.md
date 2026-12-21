# Project memory

## Product intent & audience

- Game with monster-hunting loot loops; players kill monsters for gear drops, including offline progression.
- Loot rarity is a core tuning concern; the player actively wants rare drops to feel achievable, not punishing.

## Brand personality & voice

- (Nothing inferred yet.)

## Visual design & UX direction

- (Nothing inferred yet.)

## Decisions, constraints & rationale

- Drop rates for rare-tier gear were tuned up ~10x: ultra-rares went 0.005% → 0.05% (Epics), legendaries 0.001–0.002% → 0.01–0.02%. Mid-tier got a smaller boost; ultra-rare "no gear" chance on higher-level monsters shrank to compensate.
- All drop weights live in a single monster data file; tests assert loot odds and were updated alongside the change (37 tests passing at last run).
- Watch for generated data files in the tools folder when editing drop tables.

## Open questions & assumptions

- New rarity tuning not yet validated by playtesting; may need further increases if drops still feel too stingy.