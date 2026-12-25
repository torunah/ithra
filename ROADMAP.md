# Development roadmap

## Update 60 • The enemy strikes back

Scheduled attacks for all zone and dungeon bosses, Marches elites and Bellvault packs. Fury adds 35 percentage points at half health. Drain heals 35% of actual damage. Save v35 preserves enemy attack cycles across sessions.

## Update 59 • Gear of the Marches

Regional set tiers, set comparisons, legendary procs and life steal based on effective damage.

## Update 58 • The Bellvault

Six rooms, a campaign gate, marks, three class sets, three clear achievements, chest and kill records, and Pell.

## Update 57.1 • The Rushlight Ferry

Highmere remains on the Heartlands map. A free ferry links Rushlight and Keelwick. All three Marches settlements now trade local materials, supplies and exclusive equipment.

## Update 57 • The Eastern Marches

Alternate Combat 26–40 road through Saltwake Strand, Galecrest Ridge and Drowned Vesper. The Drowned Bell campaign adds nine Highmere quests alongside nine local quests and three seals. Each region has four pack hunts, a solo elite, a solo boss, a tracked rare, a discovery and a Trusted ring. Boss odds per kill are 0.5% for each class weapon and 0.1% for the reliquary. Existing saves use the same schema with new counters initialized at zero.

Original pixel art is checked in. To regenerate optionally run node tools/marches.cjs with sharp available.

## Update 56.1 • Highmere interface fixes

Guild Hall, mastery and tools clear the sidebar. Workshop projects stack on small screens. Order selection changes the XP header and Quick Find now includes charters. No save or balance changes.

## Update 56 • Rare Gathering Encounters & Profession Pets

Five habitats add an encounter every 512 completions on average and a 1 in 16 friendship chance per encounter. Save v34 tracks a dedicated random stream and a cosmetic follower. Encounters run during live, queued and offline work.

## Update 55 • Player Housing & Workshop Upgrades

Save v33 adds Lantern Cottage. The deed costs 1 gold plus materials for eight slots. Each workshop costs 2 then 8.5 gold plus materials. Its two +5% XP stages stack additively with mastery before rounding.

## Update 54 • Economy & Market Charters

Bar sales reflect 120% of ore value and single-fish meals pay at least 125% of the fish value, rounded down. Guild rates use base prices. Save v32 adds optional permanent charters.

## Update 53 • Crafting Orders & Profession Guilds

Highmere’s Guild Hall hosts 36 repeatable orders. Four tiers in each profession give 10–40 reputation and pay 125–155% of base sale value. No resets or deadlines. Save v31 tracks standings and delivery counts.

## Update 52 • Woodcutting & Carpentry

Thirteen trees, thirteen planks and twenty-one class items connect nine professions. Next, consider crafting orders and profession guilds.

## Update 51 • Profession mastery

All seven professions now support lifetime stars and automatic passives. Consider Woodcutting and Carpentry next. Account roles and server-side authorization remain pre-release work.

## Update 50.1 • Local admin panel

Settings or F8 opens the active save editor. Update 51 remains reserved for profession mastery.

## Update 50 • Tools of the Trade

Seven shared tools and three-stage legendary commissions shipped. Next, consider profession mastery and passive milestones.

## Update 49.1 • Nightfall

Quick Find and inventory links now connect gathering, crafting and combat previews. Profession tools remain planned for Update 50.

## Update 49 • Herbalism and Alchemy

Regional gathering now supplies three potion lines for combat. Consider profession tools and equipment next.

## Update 48 • Jewelcrafting and batch planning

Prioritize the profession loop. Explore crafting orders and more uses for gathered materials before revisiting raid preparation.

## Update 47 • Moonfall Observatory

Three solo dungeons now fund four-piece class sets. Next, consider a three-hero readiness view and encounter simulations before introducing a raid.

## Update 46 • Arms of Aelvar

Class weapons, regional loot guides, Combat gates and armour affinities shipped. Review hero damage and survivability in mixed gear before adding group encounters.

## Update 45 • Hero roster

Independent Combat XP, health and equipment shipped. Next focus is equipment progression and class-specific loot. A future raid must require the three distinct recruited heroes together. Plan simultaneous attack timers, targeting, healing, team defeat and deterministic offline resolution before introducing bosses.

## Update 44 • Starweave

Arcanist critical damage now scales with Intelligence. Check high-crit builds when balancing late-game equipment.

## Update 43 • Arcanist spell stats

Intelligence and Spell Power replace Agility for spells. Five-seed drop-only Combat 20 mean is now 216.6 minutes for Arcanist. Compare staff purchases and caster drops in future pacing tests. The Update 42 numbers below are historical.

## Shipped through Update 42

Combat & Class Identity adds Keen Eye and Starweave and labels the existing Vanguard Strength bonus Iron Grip. No changes to XP curves, drop tables, timers or save schema.

Run node tools/balance.mjs to repeat the five-seed comparison. The normal route checks balanced gear and the highest available regular enemy every five minutes. It measures the first minute reaching each threshold, with no lessons purchased.

| Class | Combat 20 minutes before → after | Class 10 minutes before → after | Solo kills before → after | Pack kills before → after |
|---|---|---|---|---|
| Ranger | 252 → 200.4 | 46.2 → 42.8 | 104 → 125.4 | 134.6 → 168.4 |
| Vanguard | 183.4 → 183.4 | 39 → 39 | 118 → 118 | 142.8 → 142.8 |
| Arcanist | 255.6 → 200 | 45.8 → 41.4 | 82.2 → 95.4 | 118.4 → 162.6 |

Kill tests are separate ten-minute Shaman encounters with matched equipment and level 20 specialists. No deaths. Mean pack ration use fell from 25 to 17.4 for Ranger and 28 to 22.8 for Arcanist. Vanguard used 17.8. These are scenario results. Test late weapons, boss health thresholds and caster overkill before further tuning.

## Later candidates

- Extend regional content toward level 60. Revisit the combat gap ceiling, rare encounters, quest continuity and dungeon rewards together.
- Measure profession and collection completion times before changing grind length.
- Review mobile navigation, accessibility and late-game inventory pressure. Keep rebirth optional and undecided.
