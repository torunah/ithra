# Development roadmap

## Update 144 • Lasting Marks

Bleeding and poison carry over from one enemy to the next.

## Update 143 • Open Wounds

The swing bar names special attacks while they wind up. Bleeding, poison, raised shells and stolen coins show as icons beside the health bars.

## Update 142 • No Doubles

The World menu no longer repeats Combat and Adventuring.

## Update 141 • Foul Play

Monster tricks are separate named attacks, used by chance beside the normal attack.

## Update 140 • Open House

The four places in the side menu unfold into their tabs, one at a time.

## Update 139 • Tooth and Venom

Five monster types with one trick each: beasts, venomous, undead, shelled and thieves. Ideas for later: flyers, soldiers, casters, slimes and charged enemies.

## Update 138 • Spare Change

First steps shows what a shop step still costs and how to earn it: a quest, a sale of spare gear, or a hunt.

## Update 137 • Short Notice

Quests and The Bell Road are bars that open on click. In shops all start closed. On the Quests page the most urgent quest starts open.

## Update 136 • The Last Toll

Vesper, the Last Toll uses the detailed canvas, so every dungeon enemy now shares one pixel scale.

## Update 135 • Strange Company

Seven rare creatures, six Cellar enemies, three Sunless Court enemies and six Larkhold battle enemies use the detailed canvas.

## Update 134 • Beyond Last Landing

The 20 regular Northroad enemies use the detailed canvas, so every regular zone enemy now does.

## Update 133 • Old Roads

The 16 regular Heartlands enemies use the same detailed canvas as the Eastern Marches ones.

## Update 132 • Evensong

The five regular Drowned Vesper enemies match their boss, which finishes the Eastern Marches.

## Update 131 • High Wind

The five regular Galecrest Ridge enemies match their boss.

## Update 130 • Low Tide

The five regular Saltwake Strand enemies match their boss.

## Update 129 • Seven Horizons

New scenes for the three Eastern Marches zones and the four northern zones, matching the dungeon pictures.

## Update 128 • Six Halls

New scenes for the four plainer dungeons, and all six pictures brought to one chunky pixel style.

## Update 127 • Safe Keeping

Backup files, a quiet backup reminder, a request for persistent storage and one experience bar per screen. Dungeons became a list of bars that open on click.

## Update 126 • Behind the Curtain

The admin panel, F8 and the debug console only appear in a browser unlocked with the private link.

## Update 125 • Storm of Blades

Blade Cyclone, Arrow Rain and Thunderfall match the other attack effects.

## Update 124 • A Satisfying Click

Buttons sink, spring back and throw pixels. Rewards throw coins.

## Update 123 • Steady Hands

The activity bar, combat log, lists and shop pages keep their place while the game runs. RELEASE_CHECKLIST.md collects what remains before a public test.

## Update 122 • Crowns of the North

Harth, the Orchard King, Orren, Aureth and Ilse are redrawn, which completes the bosses. Coarse art remains on regular enemies in the later regions.

## Update 121 • Four Fearsome Faces

Orro, Vaun, Eris and the Hollow Sun are redrawn in the style of the raid bosses.

## Update 120 • The Choir Returns

The six Bellvault enemies are redrawn in the style of the raid bosses.

## Update 119 • Faces of the Fallen

The five raid bosses are full creatures instead of masks.

## Update 118 • Three Against the Sun

The scene shows all three heroes in the party raid. Every hero strikes, takes hits and has a health bar.

## Update 117 • Clear View

Phone fights keep a clear band between the coin counter and the health boxes, so no enemy is covered.

## Update 116 • Try It On

The bag, shops, gear lists and marks windows preview weapons, shields and armour on the hero before you equip or buy them.

## Update 115 • Dressed for the Road

Seven armour slots show on the hero. The 15 class sets are drawn by hand and the other pieces take their colours from their icons.

## Update 114 • Tools of the Trade

The hero's work tools use the colours of their tier.

## Update 113 • Worth the Descent

Dungeons and fort battles paid 34 to 73% of the Combat XP per hour of the best hunt at the same level. They now pay 62 to 84% with typical gear. Coins, loot, marks and difficulty are unchanged. The Sunless Court is unchanged, because Combat XP ends at 60.

## Update 112 • The Moving Workbench

Movable admin panel with picture tabs for Larkhold, weapons and tools, and a shortcut to the test copy.

## Update 111 • The Unlit

Three fort battles, nine pieces of battle gear with marks, and the final Larkhold quest.

## Update 110 • Dust at Larkhold

Building cards list every requirement, and the fort picture shows builders, dust and the new level rising.

## Update 109 • Room to breathe

The trainer notice is its own box in the menu, and the activity bar has space above its button.

## Update 108 • The fort at Larkhold

data/fort.js, systems/fort.js and ui/fort.js add a shared fort with six buildings, three levels each, and the first three quests.

## Update 107 • Red means look

markAlerts in ui/sidebar.js puts one red mark on better gear, a full bag, waiting quests and finished trials. Every guide uses the short sections in ui/guides.js.

## Update 106 • A readable guide

The Combat guide uses short sections built by ui/guides.js, which reads its numbers from the balance settings.

## Update 105 • Clear view

Health boxes and coins stay clear of the fighters at every window width. Rules and saves are unchanged.

## Update 104 • Blow by blow

Each class has its own attack effect: a sword arc, a fireball and an arrow. Rules, balance and saves are unchanged.

## Update 103 • Food and forge

In good gear, normal enemies never required food before level 59, and rations stopped mattering around level 20. Free healing drops to 4% per win and 2% every five seconds, rations heal 12% of health, and a hero without food rests when a fight ends below 80% health. Ember & Anvil sells a Rare kit at Combat 20, 30, 40 and 50, since most heroes kept one weapon from level 15 to 35.

## Update 102 • Better early gear

Playing the first hours with simulated beginners showed that coins and bag space keep up with the faster levels, but weapon drops do not. Class weapons now drop at 1.2% each from Honeyback Bears, Redcrest Lizards and Kobold Miners, and 0.6% from Orc Shamans, up from 0.3%. The guide also sends new heroes to shop armour, which decided the Red Jack and Grask fights, and to a shop weapon. Prices and enemies are unchanged.

## Update 101 • A weapon for everyone

Each class is recruited with a plain weapon in hand. Save schema 45 hands one to Vanguards and Arcanists recruited earlier.

## Update 100 • A quicker start

Levels up to 40 need less XP in all skills and class training, with each stretch longer than the last. Levels 40 to 60 are unchanged. Save schema 44 keeps every level and progress bar.

## Update 99 • First steps

New characters follow nine first steps and everyone can read a Beginner guide. The quest board offers quests up to two levels above the hero and lists the rest by level. Tools and one-sided axes lead with the working edge, and arms keep one length while the hero leans into the work.

## Update 98 • Hands on

Heroes hold their equipped weapon or shield everywhere they appear, and use a tool for each profession instead of standing beside a floating one. Armour does not change how a hero looks. Saves and balance are unchanged.

## Update 97 • New maps of Aelvar

All three region maps share one drawn style, and every menu icon comes from one set at one size. Places, saves and balance are unchanged. The Amber Downs marker moved slightly to clear Highmere.

## Update 96 • The Amber Cellar

A Combat 50 dungeon fills the gap between the Bellvault and the Sunless Court: six rooms, three class sets, three weapons, a necklace, a Heroic version and Treacle the companion.

## Update 95 • The longer road

The road to 60 doubles: about 120 hours per gathering skill, 180 per craft with materials, 130 to 140 of Combat per hero and 120 of Adventuring. The first ten levels are unchanged. Class training keeps its own curve. Save schema 43 keeps every level.

## Update 94 • Nothing left behind

The Combat wall near 40 came from full bags, not weak drops. New gear went to overflow and Equip Best ignored it. It now counts overflow, and a gold dot marks a waiting upgrade. Combat balance is unchanged.

## Update 93 • The long road

Professions reached level 60 in two to four hours while Combat takes 85 to 115 per hero. Each profession now has its own curve: about 60 hours for gathering, 90 for crafting with materials. XP per action, recipes, prices and drops are unchanged. Save schema 42 converts older profession XP and keeps every level.

Measured but not changed: Combat slowed sharply near 40 (explained in Update 94), Adventuring drags from 36 to 40, dungeons pay less XP than fields, and coins outgrow one-time purchases.

## Update 92 • Open books

Six tabs under Hero and Bag & gear still opened a dialog. They are pages now, with the same content, and a test clicks every tab to keep it that way. Statistics and Unlocks gained a skill picker. Game rules, balance and the save schema (41) are unchanged.

## Update 91 • Close quarters

Update 90 kept pages in a 1,240-pixel column, which left wide monitors mostly empty and cut the scene off at 1,500 pixels. The menu and pages now share one centered frame up to 2,000 pixels wide (--shell in css/stage.css), and pages fill it. Game rules, balance and the save schema (41) are unchanged.

## Update 90 • The open road

One view for the whole game: scene, activity bar, skill menu and picture cards. Pages that lost their own menu entry became tabs under World, Bag & gear, Highmere and Hero. The profession strip was removed because the menu now lists every skill. Game rules, balance and the save schema (41) are unchanged.

## Update 89 • Court of three

The 15 Sunless Court pieces below the helmet have a separate design for each class, and Tollbreaker no longer borrows The Bellbreaker's picture. Every equipment item now has a unique sprite, checked by a test. Item IDs, stats, drops and the save schema (41) are unchanged.

## Update 88 • Named steel

The 11 swords and 4 axes that shared one sword and one axe picture have their own sprites, colored to match the staff or wand from the same foe. They use their item ID as icon key. Item IDs, stats, drops and the save schema (41) are unchanged.

At this release Tollbreaker still shared The Bellbreaker's picture and most Sunless Court armour looked the same for all three classes.

## Update 87 • Shield and staff

The last 82 pieces on the smooth fallback shapes (19 chests, 14 gloves, 19 boots, 9 leggings, 5 shoulders, 16 shields) have pixel sprites, and those shapes are gone. 13 staffs and 3 wands that shared generic pictures have their own heads and use their item ID as icon key. Empty slots use the same art. Item IDs, stats, drops and the save schema (41) are unchanged.

At this release 11 swords and 4 axes still shared one sword and one axe picture.

## Update 86 • Helm and blade

All 27 helmets, including the 12 class set helmets, and the 27 main-hand weapons that used the smooth dagger shape have their own 16-pixel sprite. Weapons are drawn flat and turned onto the diagonal in code. The empty helmet and main-hand slots use the same art. Item IDs, stats, drops and the save schema (41) are unchanged.

At this release 82 other equipment pieces still used the smooth fallback shapes.

## Update 85 • Rings of renown

The 36 rings and 9 necklaces that used smooth fallback shapes have their own 16-pixel sprite, built from a shared set of bands and chains with one top or pendant each. Heroic dungeon rings now use their item ID as the icon key. The empty ring and necklace slots use the same art, and every empty gear slot is dimmed so it cannot be mistaken for a worn item. Item IDs, stats, drops and the save schema (41) are unchanged.

At this release 124 other equipment pieces still used the smooth fallback shapes.

## Update 84 • Cloaks and curios

All 17 cloaks and the 54 trinkets that used smooth fallback shapes have their own 16-pixel sprite. Heroic dungeon cloaks and trinkets now use their item ID as the icon key. The empty cloak and trinket slots use the same art. Patch Notes no longer stretches emblem icons. Item IDs, stats, drops and the save schema (41) are unchanged.

At this release 169 other equipment pieces still used the smooth fallback shapes.

## Update 83 • Strung and true

All 45 ranged weapons have their own 16-pixel sprite built from five bow shapes and one crossbow. Previously 19 used a smooth vector silhouette and 13 shared a single picture. Boss, hunt and legendary bows now use their item ID as the icon key. The empty ranged slot uses the same art. Item IDs, stats, drops and the save schema (41) are unchanged.

At this release 240 other equipment pieces still used the smooth fallback shapes.

## Update 82 • The well-packed bag

Creating a tab from Move to tab stored the text `${id}` instead of the item ID, which made the save fail validation on the next load. The button now files the item, and restore removes that exact text from tabs. Other unknown IDs are still rejected. The save schema stays at 41 and balance is unchanged.

At 850px and below, Inventory and Equipment details open in a sheet above the shortcuts. At 900px and below, Professions, Highmere and Character start folded, and opening the menu reveals the current page. Fold state is not saved. Item details sell one or all copies at the Highmere price with the usual confirmation. Locked, bound, starter and plan items cannot be sold there. Equipment lists pieces in the bag, overflow or another slot first.

The largest bag, with the cottage, has 252 slots and the game has 619 items, 200 of them not gear. A separate materials pouch would relieve this but needs a save migration, so it remains a proposal.

## Update 81 • Lantern House

The visual release adds region-specific pixel-art scenery, a compact sidebar, shared controls, a three-column battle layout at wide widths and a quick profession strip with an expanded mining grid. Gameplay and save schema are unchanged from Update 80.

## Updates 70–80 • Level 60 endgame

- **70 • Steel and spell** Accuracy, dodge, block, parry and armour penetration affect battle. Inspect forecasts before facing heroic enemies and enraged bosses.
- **71 • Court regalia** Spend Court marks on 24 new pieces. Mix equipment across six sets or match two, four and six pieces for bonuses.
- **72 • Allies of Aelvar** Earn standing with the Wyrmguard, Farwalkers and Ivory Collegium. Existing records count toward the four ranks of each faction.
- **73 • The raid company** Equip and specialize three level 60 heroes. Set their tactics under Raids & bosses before setting out. Repeats stop on defeat, including offline.
- **74 • The Ember Spire** After a normal Sunless Court clear, face three bosses with your whole team. Carry health between fights and hunt Oath of the Three.
- **75 • Three legendary weapons** Reach Combat 60 and Trusted standing. Hunt bosses, gather regional materials and clear the heroic Court to finish your weapon.
- **76 • The stable** Collect six pixel mounts under Legacy → Mounts. Ride with your pet and track each missing mount at its source.
- **77 • A craft of your own** Choose a path for each of ten professions at level 30. Train on level 20+ work and keep progress when switching for one gold.
- **78 • Rising waters** Hunt The Rising Fen at 20 and Glassfall at 45. Every fifth victory demands a stronger boss and doubles loot and gear odds.
- **79 • Keeper of Aelvar** Open Legacy → Account to claim six ranks across your heroes. Each rank adds a copper to eligible level 20+ activities.
- **80 • My journey** Follow your next objectives from one page. Fold navigation groups, search for activities and check raid progress on smaller screens.

### Balance and regression checks

The two solo events award 150 and 950 copper before surge bonuses. The three-hero raid pays 18,000 copper per full clear. Compare sessions using identical gear and repeat settings. These encounters share the active action slot. Combat and Adventuring stay capped at 60. Legacy is shared within one local save.

Rebuild with `npm run portable`, run `npm test` and `node tools/audit.mjs`, then check My journey, Legacy and Raids & bosses on desktop and phone. For save testing, compare an interrupted raid with an uninterrupted run and confirm old characters retain their existing progress. Save v41 starts older characters with empty legacy and raid records. Bellvault uses separate test storage.

## Update 69 • The Missing Sun

World Zones → Northroad opens Rimeglass Sound (41–45), the Briarwild (46–50), Cinderstep Caldera (51–55) and Crown of Noon (56–60). Their main story begins independently at Highmere’s Trading Post with A Sun Below. Each settlement also has three local jobs, a rare, a discovery and a four-piece set. Existing world content remains available. Combat level-gap scaling ends at 60.

Finish Let Evening Fall and reach Adventuring 60 for The Sunless Court. Normal drops 12 class pieces at 8% each, three Legendary weapons and Heart of Totality at 1% each. Heroic requires one Normal clear and drops an exclusive cloak (65%), ring (32%) or trinket (3%). Each class piece costs 18 Court marks. Normal awards one and Heroic two per clear. Save v40 initializes missing counters and inventory keys on restore. Run node tools/north-art.mjs with ImageMagick installed to regenerate the Northroad PNG assets.

## Update 68 • Ember and Anvil

In Inventory salvage one eligible spare for 2, 5 or 12 Forge Scale at Uncommon, Rare or Epic. This uses the same lowest-copy and lock protections as disenchanting. Use Upgrade and reforge from a non-starter gear detail in Inventory or Equipment. The upgrade persists per item ID across heroes, sales and stronger copies. Identical jewellery counts once. Each rank adds 1 weapon damage, 1 percentage point critical damage for jewellery or 2 Armour elsewhere. Maximum +10. Upgrades require Forge Scale, bars, dust and coin. After +1 choose one secondary using Forge Scale, a cut gem, Lumen Shard and coin. Costs scale with rank. Reforging replaces the previous secondary without changing quality, base stats or runes. Save v40 initializes an empty tempering ledger for previous characters.

## Update 67 • Battle planning

Simulate 1 hour uses three deterministic copies of current combat, without the queue. Results include consumables, early defeat and actual XP. All dungeons show preparation targets. Iron Grip scales above 10 Strength. Base regeneration and victory recovery cap at 24 and 96 HP respectively, before bonuses. Defeat starts the shared food cooldown.

## Update 66 • Food progression

Trail rations heal 8 HP. The 20 cooked dishes restore fixed HP, from 14 for starter meat to 420 for Starfall Banquet. Existing stacks use the new values immediately, including offline. Cooldown, fallback, auto-eat and Well Fed effects are unchanged.

## Update 65 • Heroic dungeons

Normal clears unlock Heroic without an extra level gate. Heroic activities have separate permanent IDs, counters and room saves. Existing v39 saves initialize missing action and item counters to zero. Heroic clears pay two marks toward the original quartermaster, double coin and 1.5× base XP. Packs have 40% more health, bosses 65%, enemies gain four levels and 20% base damage rounded up. Every third boss swing is a special with 50 extra percentage points at or below half player health. Recommended levels are advisory. The risk sample covers only the first minute.

Heroic chests always roll one exclusive item. Back, ring and trinket odds are 65/25/10% in the first two dungeons and 65/32/3% in the last two. Heroic titles unlock at one and ten clears.

## Update 64 • Achievements and Titles

Achievements take the former Collections entry. Progress is shared across heroes on the same save. Each hero can equip one cosmetic title. Records retains every previous collection page. Save v39 backfills milestones from available evidence and stores permanent unlocks and title choices.

## Update 63 • Enchanting

Train to 60 at the Veilwell. Five Veil Dust make Dawnstrike I. Use Plan batch to gather and refine missing supplies automatically. Enchanting includes profession mastery, stylus upgrades and four Veilbinder contracts. Disenchanting is a manual exchange with no XP that removes one lowest-quality eligible bag copy. Bindings consume one inscribed rune per upgrade and follow equipped slots per hero. Dawnstrike adds Agility, Strength or Spell Power by class. Stonehide adds Armour, True Sight adds critical chance, Starfire adds critical damage, and Stillwater reduces incoming damage. Save v38 initializes empty bindings.

## Update 62 • The perfect drop

Combat drops of rarity 2–4 use an independent uniform 1–100 quality roll. Critical chance and critical damage scale together. Weapons receive double the bonus. Item level is the Combat requirement plus one per tier above Uncommon. Crafted, bought, redeemed, legendary and legacy items keep their original stats. At 95+ the whole stack locks until manually unlocked. Equip takes the strongest copy, sales remove the weakest first. Save v37 tracks counts by quality across inventory and overflow, plus each hero’s worn copies.

## Update 61 • Combat pacing

World health and damage increase by enemy level and rank, independent of player gear. Dungeon rooms have individual health budgets. Bellvault adds 15% pack and 32% boss base damage before rounding. Target geared clears around 2–3 minutes. Rewards per kill are unchanged, so tougher content pays less per hour. Save v36 rescales v35 wounds, including defeated pack members.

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

- Measure profession and collection completion times before changing grind length.
- Decide on a materials pouch for late-game inventory pressure. Continue the accessibility review. Keep rebirth optional and undecided.
