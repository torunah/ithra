# Ithra design notes

Ithra is an original fantasy world. The current playable continent is Aelvar. Aim for the sense of a long journey through distinct regions, with useful loot even on return trips. Use crisp pixel creatures, equipment and profession art. Keep readable, rounded panels and compact controls. Avoid oversized or stretched portraits.

This file records design intent. The first sections describe the current game. The numbered update sections are kept as history, and ROADMAP.md has the notes for Updates 50–81.

## Monster types

Normal enemies of a type have a separate special attack beside their normal one. As each swing begins, a creature has a 25% chance to wind up the special instead, and the swing bar names it. Each of the 25 enemies has its own name for it. Normal attacks are never changed. Bosses and elites keep their own patterns.

- Beast, bleed: 60% damage, and the same again as a bleed that fades each second.
- Venomous, poison: 60% damage and 2 doses, up to 5. It hurts every 2 seconds for 12% of a normal hit per dose, and one dose wears off each time. Nature resistance weakens it.
- Undead, life drain: full damage, and heals for 80% of it. Shadow resistance weakens it.
- Shelled, hard shell: 60% damage and a raised shell. The next weapon hit on that creature deals 30% less, less with penetration. Abilities pass through.
- Thief, pickpocket: 60% damage and takes 16% of its coin reward from the wallet. Coins return when it falls or the hero leaves, and it pays 15% more. A lost fight keeps them.

Bleeding and poison carry over when an enemy falls and keep hurting between enemies, but never take the last point of health there. Leaving the hunt ends them.

The choice uses the saved random state, so time away gives the same fights. In a test of 25 enemies with fitting gear, most kill rates changed by less than 5%. The largest changes were 11%, and 23% for an Arcanist hunting packs of Redcrest Lizards that otherwise fall in one blow.

## Current limits (Update 144)

- All twelve skills cap at 60, including Combat and Adventuring. Excess XP on older characters stays on file.
- The Combat level-gap XP reduction compares the player up to level 60.
- Dungeons and fort battles within five levels pay about three quarters of the Combat XP per hour of the best hunt, measured with typical gear and meals. Even strong gear only draws level, so hunting stays the fastest way to 60.
- Six dungeons have Normal and Heroic versions. The Ember Spire is a raid for all three heroes. The Rising Fen and Glassfall are solo boss events.
- One activity runs at a time, including raids. Offline progress covers up to 12 hours.

## Larkhold

- A shared border fort and the main late use for coins. It opens at Adventuring 20 with one short quest.
- Six buildings with three levels. A level costs 3, 30 or 120 gold plus planks and bars of level 20, 35 or 50, then 30 minutes, 3 hours or 10 hours of work. The whole fort costs 918 gold, about a third of what one hero earns from kills between Combat 20 and 60.
- No other building may be a higher level than the Great hall. Bonuses stay small, so level 60 remains a long grind: at most 6% Combat XP, 6% meal healing, one free craft in 17 and 12 bag slots.
- Building gives Carpentry and Blacksmithing XP at about 40% each of what crafting its planks from the tree would give.
- Three fort battles, one per Watchtower level, match dungeons of Combat 20, 35 and 50 in difficulty and pay. From 35 on most heroes need food to survive them, and weaker gear needs cooked meals. A win gives two planks, two bars and one mark, and a 15 to 24% chance of one of three pieces. Marks buy all three in about 110 to 140 wins.

## Player loop

Choose Ranger, Vanguard or Arcanist. Begin in Briarwood Vale or the alternate boar hunting region. Hunt solo or train for packs, equip drops, complete local chains, earn standing and return to Highmere for training and trading. Adventuring opens Hollowdeep Mine at 10 and the Sunken Belfry at 20. Normal dungeon rooms have three foes and bosses fight alone. Class lessons begin at class level 3 and specialization trials at 10. Only the active class earns class XP.

Mining supplies Blacksmithing. Fishing supplies Cooking. Keep ore acquisition tied to play. Players can queue work, organize and lock items, expand bags and track discoveries. One active action at a time keeps planning meaningful. Keep reward previews accurate.

## Update 41 balance

Historical: Update 69 replaced the level 99 cap and the level 49 comparison ceiling below with 60.

Combat and Adventuring have separate XP curves, with levels to 99 and optional virtual levels to 120. Class training caps at 60. Combat compares the player up to level 49 against the enemy or dungeon boss. A lead of 0–5 levels gives full XP, 6–10 gives 60%, 11–15 gives 30%, and 16+ gives 10%, rounded per kill. Loot and coin stay unchanged. Class training uses its own gap and starts from 75% of base XP. Specialization mastery is independent.

A long-term completionist run of 1,400–2,000 hours is the target. Update 95 estimates 1,300–2,050 hours to bring all 12 skills and three heroes to 60, depending on how many gathered materials feed crafting. Update 100 shortens the start: with good play, Combat 10 takes 10 to 25 minutes, 20 takes 1 to 2 hours and 30 takes 8 to 12 hours. Gathering reaches 10 in under 10 minutes and 20 in about an hour. From 40 on the thresholds are unchanged. Keep the early levels approachable. Retest pacing when adding zones or changing the level 49 comparison ceiling.

## Update 42 • Class passives

Apply the active class passive once after equipment and set bonuses. Keen Eye grants Rangers 1 damage per 2 Agility (max 15) and 1 percentage point of crit per 2 Agility (max 10 points). Update 43 replaces the original Agility-based Starweave with caster stats. Iron Grip names the existing Vanguard bonus of 1 damage per Strength. Special attacks use the same base hit. Changing classes recalculates the passive. No additional XP, item or save field is required.

## Update 43 • Arcanist

Arcanists use Intelligence for spell damage (+1 per point) and crit (+0.5 percentage points per point, maximum +25 points from Intelligence). Spell Power adds another 1 damage per point. Apply these to base hits before ability and crit multipliers, including each area target. Agility and Strength give no spell bonuses. Ranger and Vanguard ignore both caster stats. Shared equipment keeps its physical stats. Gear IDs and saves remain unchanged.

## Update 44 • Starweave

Base spell scaling remains unchanged. Starweave adds one percentage point of critical damage per Intelligence, capped at 40 points. Add this to the 200% base and any talent and gear bonuses. Each target rolls independently.

## Update 45 • Hero roster

Recruit one Ranger, Vanguard and Arcanist on a shared account. Only one plays at a time. Inactive heroes keep their health and gear and their food timers pause. To transfer an item, unequip it or return the inactive outfit to the shared bag. Professions, Adventuring, dungeon access, world standing, currencies and collections are account-wide. Combat requirements are checked per active hero. Future raids require all three heroes at once.

## Update 46 • Arms of Aelvar

Each region has a normal hunt with three rare weapons. One roll per kill gives each weapon 3,000 tickets out of one million, using previously empty outcomes. The shared inventory lets one hero farm for another. Individual Combat gates use enemy levels for drops and recipe levels for crafted equipment. Armour remains universal. Each matching cloth, leather or plate piece adds one point to Intelligence, Agility or Strength respectively for its preferred class. Mail adds five Armour for any class.

## Update 47 • Moonfall Observatory

Adventuring 30 and one victory in each earlier dungeon unlock Moonfall. Nine enemies and Maelis award a single guaranteed chest roll. Shard of the Lens and Orbital Band each have 47% odds. Each class trinket has 2% odds. The older tables remain unchanged.

Each hero can wear its own order’s four pieces. Hollowdeep gloves cost 8 marks and boots cost 14, the Belfry head costs 20 and the Moonfall chest costs 24. A full set costs 66 clears across three dungeons. Heroes share dungeon balances. Class armour is an exception to the unrestricted ordinary armour rule. Two and four piece effects stack.

## Update 48 • Jewelcrafting and batch planning

Each base ore gives a cut stone. Make jewellery from two matching stones and a bar. A fresh Dawn Band takes four copper ore, two cuts, one smelt and one setting. Six optional designs consume rare finds from Mining and Fishing. Each mineral awards an extra stone every ten cuts through 50, then every five. Jewellery uses the shared inventory and personal Combat requirements. The planner also prepares Blacksmithing materials and fish for meals.

## Update 49 • Herbalism and Alchemy

Seven regions supply two herbs each. Each pair produces a Fury potion from three of the first herb, Guard from three of the second, and Renewal from two of each. Both skills cap at 60. Each plant and recipe earns an extra unit every ten actions through 50, then every five.

Potion auto-use defaults off and is independent per hero. A dose occupies the slot for 180 combat seconds, including room transitions. It stacks with food. Resting and gathering freeze the timer. Changing selection only affects the next dose. Defeat consumes any remaining duration. Inventory is shared.

## The Amber Cellar

The Amber Cellar opens at Combat 50 after Prune the Crown and bridges the Bellvault and the Sunless Court. Its gate is Combat, not Adventuring. Each clear pays 23,500 Combat XP and one item. In found gear its XP is about a sixth to a quarter below the best level 50 hunts, so its draw is the loot. Set pieces cost 40 marks and sit between Bellvault and Court power. The three weapons and First Seed are 0.55% each. At Combat 50 all three classes clear it in found gear with regular meals. Rations alone cost the Arcanist about six defeats an hour. Heroic expects the four-piece set and good meals.

## Update 103 • Food and resting

Heroes regain 4% of health per win and 2% every five seconds. Trail rations heal 12% of health, at least 8 HP, while cooked meals heal fixed amounts. A hero without food who ends a fight below 80% health rests until healed. Resting costs time rather than lives against enemies of the hero's level. Bosses and dungeons can still kill in one fight. Shop kits at Combat 20, 30, 40 and 50 stay below the weapons of same-level regional bosses.
