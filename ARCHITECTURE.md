# Architecture and portability

The runtime is entirely in dist. index.html loads data scripts in order into globalThis.IthraData. skills.js creates the namespace. New data files must be wired into the page, tests and audit where needed. Hosted play uses js/main.js and native modules. File mode loads js/local.js. tools/portable.js walks imports, flattens modules and refreshes the import map. Keep imports simple and symbols unique across modules.

## Simulation

- js/core/tick.js accumulates elapsed time. The simulation uses 100 ms ticks. js/core/game.js owns actions and pays out rewards. js/core/events.js connects the simulation and UI.
- js/core/formulas.js defines progression, combat, crafting and reward rules. js/systems/combat.js resolves independent attack timers, packs, dungeon rooms, injury and recovery.
- js/systems/offline.js applies elapsed time with a configurable 12-hour maximum. Keep random cursors and event ordering deterministic. The audit compares live and offline state.
- js/systems contains training, armory, equipment, bags, organizer, world, quests and collections. js/ui holds screens and rendering helpers. main.js dispatches input. CSS load order is significant.

## Persistence

js/core/save.js stores version 49 at ithra.wayfinding. VERSION in that file is the source of truth. Older saves run through one migration per version, then restore validates every field. An unreadable save is kept for recovery and blocks writing. The v22 migration rebases the old XP curve, retaining rank and fractional progress to integer precision. The historical ID adventuring means Combat. The ID wayfinding means Adventuring. Use skill-aware level and xpProgress calls. Class training uses class. Professions retain the original curve.

## Assets and validation

art and fonts are committed runtime assets. Preserve exact file case. Some original illustrations are only stored as finished PNGs. Generators in tools are optional authoring utilities and can overwrite art. Run them on a separate branch. Tests cover mechanics, save migration, offline behavior and UI handlers through DOM doubles. Use a real browser for layout checks.

## Hero ownership (v24)

The active hero uses xp.adventuring, equipped, hunt, fed, power and size. For each inactive learned role, reserves holds Combat XP, injury, eating cooldown, food buff and pack preference. Its loadouts entry contains real equipped items outside the bank. Use heroStats for a read-only snapshot of either. The class record in training still holds lessons, class XP and path selection.

The v23 migration preserves the active simulation. Each inactive class receives its class level plus fractional progress on the Combat curve, clamped to the original shared Combat total. Matching bag and overflow copies fill inactive presets in training record order. Active gear takes priority. Slot conflicts leave missing pieces empty. Changing hero clears paused encounters and targets without deleting queued orders. Use returnGear for inactive outfits so the bag and overflow remain consistent.

## Equipment eligibility (v25)

Load data/equipment.js after world.js. It registers regional weapons before deriving Combat requirements from sources. gearLock checks the individual hero in comparisons, swaps and Equip Best. The v25 restore path checks all outfits after validating item ownership, returns incompatible copies via storeItem and clamps injuries after changes. The storage key is unchanged.

## Dungeon marks (v26)

The balance is lifetime dungeon clears minus spentMarks for that dungeon. Existing saves start with zero spent. Restore rejects unknown accounts and spending beyond clears. Only redeemGear spends marks, using the shared bag and overflow path. Both live and offline simulations already increment counts. Never add a second grant on rewards or import. The class sets are registered in dungeons.js before equipment.js derives other armour defaults.

## Profession batches (v27)

Load data/jewels.js before equipment.js. The v26 migration initializes the jewels XP key. Existing item and action defaults fill missing keys. Mastery derives from counts, with cutExtras calculating the difference in cumulative bonus yields. Jewelcrafting and Blacksmithing share the recipe browser.

planBatch reserves current bag quantities recursively using single-output recipes and guaranteed mining or fishing. Keep dependencies acyclic. The plan excludes random drops, hunt steps, bonus yields, overflow and future changes by existing orders. Confirmation appends ordinary queue entries. The simulation owns all costs, rewards and progression.

## Herbalism and Alchemy (v28)

data/alchemy.js defines plant locations and recipes. counts drives apothecaryYield for both skills. The planner uses base yields. Per-hero flasks store selected and active item IDs plus remaining combat milliseconds. Migration from v27 starts empty. The simulation includes expiry in event boundaries and resolves hits on the last tick with the outgoing dose. Item use is included in offline consumable totals. Previews never spend stock.

## Interface 49.1

ui/finder.js builds destinations from registered skills, actions, ingredients and zones. Navigation previews a destination without issuing a game action. All profession pages use professionHeading to derive the next level milestone. No save format change.

## Profession equipment

Tool definitions and trial costs live in dist/data/mining.js. Save v29 preserves pick indices, initializes tools and trials for older saves and spends the existing dungeon marks. workPeriod rounds to the fixed tick. paidCrafts tracks net ingredient use while craftLimit requires ingredients on hand even on a free craft. Rod drops use the opposite end of the existing pearl roll to preserve saved random streams.

The tier colours live once in tierTints in js/ui/tools.js. Icons use them directly and tierInk in js/ui/heroArt.js derives light and dark shades for the tool in the hero's hands. The stage key includes the tier, so a new tool redraws the scene.

Armour is painted in js/ui/armourArt.js. cellSlot assigns every cell of a hero's body to one armour slot. dressBody recolours those cells, stamps the shapes of the 15 class sets and returns the cells, the arm colours and the near shoulder plate. armourLooks is keyed by set name, so renaming a set also means renaming its look. Other pieces use iconColors, the two strongest colours of their own icon. A chest piece also covers empty shoulder, back and leg slots. armourKey is part of the portrait, frame and stage keys.

Gear previews live in js/ui/tryOn.js. Class gear is drawn on its own class with that hero's loadout, other gear on the current hero. Buttons with data-try open the preview window.

In a party raid the scene draws one unit per hero. The active hero keeps the playerBox id and the others use ally- plus their role. updateStage compares damage dealt and taken per hero to start their animations, and playBlow keeps one canvas per hero.

Raid bosses (dist/art/raid-*.png), the Bellvault, Saltwake, Galecrest and Drowned Vesper enemies, the regular Heartlands and Northroad enemies, seven rare creatures, the Amber Cellar, Sunless Court and Larkhold battle enemies, the later regional bosses and the Sunless Court bosses are drawn by tools/creature-art.py. The boss art key in data/raids.js names the file. dist/art/vesper.png was reduced from an earlier, larger picture and finished by hand, so no script draws it. The larger picture is in the git history before Update 136.

## Backups

js/ui/backup.js keeps the last backup and Later dates in a separate .backup key beside the save. The reminder is decided once when the game opens, so it never pushes the page around during play. It waits for level 10, or 20 while First steps are showing. A test copy never counts as a backup. askKeep requests persistent storage after the player's first click. Firefox shows a permission question for it, so there it waits for Back up.

## Local admin panel

js/ui/keeper.js hides the panel, F8 and the debug console unless this browser was unlocked. Opening the game with #key= and the private phrase unlocks it and saves ithra.keeper outside the save. Settings has a button to hide the tools again. The repository only holds phraseMark of the phrase, never the phrase. To change it, replace keeperMark. This hides the tools and is not security, because the game runs in the player's browser.

F8 and Settings open the active browser save editor. This static game has no server identities. Any player can edit their own local save. The game validates drafts with restore before committing through the existing save guard. Each save slot has a separate .beforeEdit snapshot. Undo history is in memory and cleared when loading a different save. Restoring a snapshot also restores the queue and rolls back any later gains.

The panel is its own non-modal dialog (#adminBox), so the game stays usable under it and ordinary windows open above it. dragAdmin, nudgeAdmin and placeAdmin in js/ui/admin.js move it and keep it on screen. Its place is a browser preference in ithra.adminPanel, outside the save. The test copy buttons reuse the debug console's separate .test save. The fort edits in js/systems/admin.js take a picture frame from 0 (ruin) to 6 (level 3), where odd frames are building sites, and keep counts, ranks and the hall rule consistent.

## Profession mastery

Update 51 used the existing v29 schema. Activity stars and profession ranks derive from lifetime counts. Configure the thresholds in dist/data/skills.js. The formulas module resolves batches in segments ending at each new star. The completion earning the star uses the old rank. A rank replaces the previous passive and works alongside tools. Equipment bonuses pay commissions without touching item rolls. The batch planner uses guaranteed outputs only.

## Timber professions

Save v30 initializes missing skill XP and keeps previous counts, inventory, tools and queues. Load dist/data/timber.js after regional and crafting content but before equipment finalization. The gathering action ID matches the log stack, and every Carpentry action shares its output ID. Linked previews and batch planning use those stable IDs. Tree, log, plank and equipment sprites share the existing pixel tile renderer.

## Highmere and wildlife (v31–34)

- Version 31 adds profession reputation and delivery counters to town. Version 32 adds charters, v33 adds buildings in construction order and v34 adds visits, pets, follower and wildSeed. Old gatherings never grant retroactive rewards. Keep a backup before opening a newer save in a different build.
- dist/data/skills.js defines contracts, rank thresholds, projects and wildlife. Each contract uses the matching action and item ID, with guaranteed output. js/systems/highmere.js checks materials and recalculates offers at purchase time. A serial protects each delivery. Commit only from bag stock. Overflow, locked stacks and ingredients used by running or queued work are unavailable.
- Use tradePrice with player state for actual sales and purchases. Omitting state gives base prices for guild quotes. The producer premium and guild premium are mutually exclusive. Keep stock out of order lists and require a gathered or dropped input for crafted goods.
- All XP previews use professionRank and workXP. professionPay passes the fixed workshop bonus through mastery boundaries. Count only guaranteed extra output for batch planning.
- Each eligible completion advances wildSeed once. A single uniform draw tests both the encounter threshold and its smaller adoption threshold. Repeated encounters award coins once through the regular reward object. Pets use no slots. petArt.js compiles and caches the pixel tiles. The existing Pebble mining drop remains a separate item.

## Combat, gear and endgame saves (v35–41)

| Version | Update | Migration |
|---|---|---|
| 35 | 60 | Adds the enemy attack step to the current hunt |
| 36 | 61 | Rescales wounds to the new enemy health |
| 37 | 62 | Adds quality counts and their random stream |
| 38 | 63 | Adds empty rune bindings |
| 39 | 64 | Adds achievement unlocks and hero titles |
| 40 | 68 | Adds an empty tempering ledger |
| 41 | 70–80 | Adds legacy and raid records |

dist/data/cellar.js holds the Amber Cellar and loads after enchanting.js and before heroic.js, so tactics.js never retunes its rooms and heroic.js builds its Heroic version. Heroic Cellar rewards share the Court step without the Court multiplier. Save schema stays at 43: missing counts and items load as zero.

tools/atlas holds the generators for the region maps (heart.py, east.py, north.py, sharing terrain.py) and the drawn menu icons (icons.py). They need Python with numpy, scipy and pillow and write to dist/art. A skill's icon is used in menus. Its hand tool and motion for the activity scene live in heroWork in dist/js/ui/heroArt.js. aelvar.png remains as the Journey and Legacy backdrop.

js/systems/legacy.js and js/systems/raids.js create and validate their own records. Raids keep separate wounds, clocks and a random stream, and use the same advance path live and offline. An active raid cannot run alongside another activity or the queue. Updates 81 through 92 keep version 41. Update 93 moves to version 42 and rebases profession XP. Update 95 moves to version 43 and rebases every skill and resting hero. ui/bowArt.js holds every bow and crossbow by item ID. A new ranged weapon needs a design there and a matching gear- icon; ui/relicArt.js does the same for cloaks and trinkets, ui/jewelArt.js for rings and necklaces, ui/wornArt.js for chests, gloves, boots, leggings, shoulders and shields, and ui/armoryArt.js for helmets, staffs, wands and the main-hand weapons without a sprite in ui/gearIcons.js or ui/timberArt.js. Jewelcrafting pieces, tideEye, glassSeal and spireBand stay in ui/gearIcons.js. tests/art.test.js fails if one is missing or repeated. Update 82 repairs one known bad bank tab entry inside readOrganizer.

css/lantern.css holds the Update 81 theme and css/stage.css the Update 90 layout. Older sheets sit in @layer game, with their overrides in @layer firm, so the unlayered rules in stage.css always win. Put layout changes in stage.css. bellvault.html loads the same game through js/trial-save.js, which stores to its own key.

## Game view

ui/stage.js draws the scene above every page and the queue preview in the activity bar. It rebuilds only when the activity, hero or enemy changes, then updateStage moves the health bars each tick. The battlefield page keeps the detailed numbers but no longer has its own scene.

ui/board.js draws the cards for every profession and regional gathering, plus the phone Skills page. A card previews an activity. Only its round button (data-route) or a set number (data-run-for) starts one. Set numbers put a normal step at the front of the queue, so they also finish offline and add no save fields.

ui/sidebar.js owns the menu and the tabs inside World, Bag & gear, Highmere and Hero. A new page needs an entry in placePages and placeTabs. A test checks that every page stays reachable.

Record pages (awards, stats, unlocks, rates, armory, finds) share the #records section. main.js lists them in recordPages and draws them through drawBookPage in js/ui/common.js, which sends the same modal() markup to the page. Tabs must open a page, never the dialog; tests/launch.test.js checks this.

Pages are redrawn with innerHTML. render() in main.js therefore remembers every scrolled list inside main, restores it by its place in the page and calls holdOffset so that a shorter page does not slide. Give numbers that change while the game runs a fixed or minimum width; the last sections of stage.css hold those rules.

Each profession has its own XP curve, built from professionTotals in js/core/formulas.js. Always pass the skill to level(), or it reads the original curve, which only save migrations need. Migration 41 keeps the level and the fraction toward the next one.

Equip Best reads reachableGear in js/systems/equipment.js, which treats overflow gear as collected. outfitChange moves only the chosen pieces out of overflow. upgradeWaiting drives the gold dot and is cached until owned gear, the hero or the target changes.

earlierCurves in js/core/formulas.js holds the version 42 thresholds and must never be retuned. Migrations before 42 end on them, and migration 42 moves XP from them to longRoadCurves, the version 43 thresholds, which are frozen too and include class training. Migration 43 moves XP from those to the live curves. road() builds the live curves: a steady percentage per level up to 30, then progression(). To change pacing again, freeze the live curves the same way and add a migration.

heroArt.js draws the heroes. heroBodies are the three bodies without a weapon, and each frame adds an arm plus an item turned around the hand. Weapons and shields come from their inventory pictures, so new gear needs no extra artwork. heroFrames returns the scene frames: work frames loop in CSS, and fight frames play when stage.js marks a blow. dressHeroes publishes each hero's portrait as --look-<role>, which classes.css reads, with the original SVG as the fallback. A hero with an empty weapon slot shows a plain training weapon.

Monster types live in monsterTypes in data/tactics.js, their rules beside typeRules in formulas.js and their timing in systems/combat.js. The hunt keeps bleed, venom, ache (total harm over time) and purse (stolen coins) since save version 47, and shell (one bit per creature with a raised shell) since version 48. Each creature draws once from the saved random state as its swing begins and plan (version 49, one bit per creature, null before choosing) keeps the choice so the swing bar can name it; specials are logged with trick. Bleed and poison fall on whole seconds of hunt.time, so live play and time away agree. js/ui/tracker.js lists accepted quests beside the scene. js/ui/monsterTypes.js draws the tags and rising numbers.

questCard in js/ui/quests.js draws each quest as a bar with a hidden body. questFolds keeps what the player opened until the game is reloaded, so it is not part of the save. The board and each shop remember their own bars.

ui/beginner.js derives the first steps from saved progress, so it needs no save fields and pays nothing. Only the choice to hide the strip is stored, under ithra.firstStepsHidden. questInReach in systems/quests.js decides what the board offers. It never blocks an accepted quest. waysToEarn picks the quest, sale and hunt it suggests from the live save.

Each class names its starter weapon in dist/data/classes.js. Items marked recruit arrive when the hero is recruited instead of in a new save's bag. grantStarter in systems/bags.js never gives a second copy, and saves with two copies of starter gear are rejected.

## Resting without food

When a pack falls and the hero cannot eat, combat.js adds the time needed to heal to hunt.respawn. A respawn above balance.respawn means the hero is resting, which isResting reports to the UI. Rest shares the respawn clock so live play, time away and saves agree, and save.js accepts values up to longestRest. Food ends a rest early. Combat healing values are in balance in js/core/formulas.js.

## Attack effects

ui/clickFx.js animates presses. It listens on window before main.js, so it reads the button's label before the redraw, then springs whichever button sits there afterwards. Its canvas is a manual popover, which keeps it above dialogs. Buttons whose text starts with Claim or Collect throw coins.

ui/hitArt.js draws the sword arc, fireball and arrow in code on one canvas over the scene. stage.js calls playBlow when a new blow appears in the combat log or a raid boss loses health. The weapon type picks the effect. paintBlow only depends on the time and positions, so tests can run it without a browser. The effects never touch game state or its random numbers, and stay off with reduced motion. Delays in stage.css keep the flinch in step with blowLands. The specials cyclone, rain and storm take a list of targets instead of one. stage.js passes everyone who was standing before the hit and sets --fall on each, so they drop one after another.

## Larkhold (v46)

dist/data/fort.js defines the buildings, the cost of each level and one activity per building level, fort_<building><level>. Those activities are non-enumerable properties of d.actions: d.actions[id] works everywhere, but recipe lists, mastery and records never show them. Load the file last, before patches.js.

fort.ranks in the save holds finished levels and fort.paid the buildings under construction. Progress is the activity count, so it runs through the ordinary live and offline path. finishFort in js/systems/fort.js opens the level on the last step and clears the activity. Restore checks ranks, counts and the Great hall rule together. Migration 45 adds an empty fort.

fortPerk in js/core/formulas.js reads every bonus. The Workshop's free crafts share paidCrafts and craftLimit with the profession tools, and a craft both would spare is only free once. Quests marked whole count all work on a building, including work from before the quest.

tools/atlas/fort.py draws all fort artwork and prints the boxes used in data/fort.js. Each building sheet has seven frames: ruin, then a building site and a finished picture per level.

paintFort in js/ui/fort.js owns the picture on the fort page and on the stage. It rebuilds only when a building, the light or the active site changes, so CSS animations keep running between steps, and then plays a dust cloud over whatever changed. Each step only updates --rise, which reveals the next level in whole pixel rows. fortNeeds in js/systems/fort.js is the one list of requirements, used by the card and by fortOffer.

Fort battles siege1 to siege3 are dungeon entries with a siege field that names the Watchtower level they need. siegeOpen in js/core/formulas.js is the one check, used by game.choose, the queue and save validation. They share rooms, marks and offline play with dungeons, but stay off the Dungeons page and out of the dungeon run records. Their loot tables may add up to less than a full roll, so a win can drop no gear. siegeStore in js/ui/dungeons.js sells battle gear for marks. The tower fire shows once quest fort4 is done, so the tower artwork itself has a cold brazier.

tools/atlas/siege.py draws the yard at night and the fire. It imports fort.py for the buildings.

## Zone and dungeon scenes

Each dungeon's art key names one file in dist/art, used behind its fights and in its bar on the Dungeons page. mine.png and belfry.png are also page and workshop backdrops. All six pictures are 480 pixels wide with 40 colours and no transparency, so one picture pixel is close to one hero pixel. They were reduced from larger generated or painted originals, which are not kept in the current tree. The seven zone pictures from shoal to zenith follow the same rule and are 160 pixels tall. Match that width and colour count when replacing one. The --art-y values in stage.css choose which strip of the picture a bar shows.
