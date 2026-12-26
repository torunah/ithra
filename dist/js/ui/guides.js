import { balance } from '../core/formulas.js'
import { icon } from './common.js'

// Guides made of short sections. Each entry is an icon, a title and its points.
const share=n=>Math.round(n*100)+'%'
function guideSections(sections){
  return `<div class="guideList">${sections.map(([key,title,points,extra=''])=>`<section><h3>${icon(key,26)}${title}</h3><ul>${points.map(p=>`<li>${p}</li>`).join('')}</ul>${extra}</section>`).join('')}</div><button class="primary wide" data-close>Got it</button>`
}
export function combatGuide(){
  const every=balance.regenPeriod/1000+' seconds',pace=[['0–5','100%'],['6–10','60%'],['11–15','30%'],['16+','10%']]
  return guideSections([
    ['ui-world','Start a hunt',[
      'Press <b>Change zone</b>, pick an enemy and your hero keeps fighting it, even while you are away.',
      'Each hunt opens at the enemy’s Combat level and stays open.',
      'The danger label shows how one minute without food would go: Favourable, Risky or Deadly.'
    ]],
    ['helm','Your attacks',[
      'Both sides attack on their own timer. The bar under each health bar shows the next attack.',
      'Your special ability is used by itself when it is ready.',
      `Critical hits deal double damage or more. Agility raises the chance. Arcanists use Intelligence.`,
      'Attacks can miss or be dodged. Enemies above your level hit harder.'
    ]],
    ['dish-chowder','Health and food',[
      `You heal ${share(balance.regen)} every ${every}, up to ${balance.regenCap} HP, and ${share(balance.victoryHeal)} after each win.`,
      `<b>Auto</b> eats for you at ${balance.eatAt.filter(Boolean).map(n=>n+'%').join(', ').replace(/, (?=[^,]*$)/,' or ')} health. You can turn it off.`,
      `You can eat once every ${balance.foodDelay/1000} seconds.`,
      `Trail rations heal ${share(balance.rationPart)} of your health. Cooked meals heal a set amount.`,
      `With no food, or with Auto off, you rest after a fight that leaves you below ${share(balance.restBelow)} health.`,
      'You eat after a hit, so one very big hit can still defeat you.'
    ]],
    ['ui-trophy','If you lose',[
      'The hunt stops and your health is restored. You keep everything you earned.',
      'A dungeon starts again from the first room.',
      'Try better food, better gear or an easier enemy.'
    ]],
    ['star','Combat XP',[
      'Fight near your own level. Enemies far below you give less XP, but the same loot.',
      'Your class level trains separately.'
    ],`<table><thead><tr><th scope="col">Levels above the enemy</th>${pace.map(([gap])=>`<td>${gap}</td>`).join('')}</tr></thead><tbody><tr><th scope="row">XP you get</th>${pace.map(([,xp])=>`<td><b>${xp}</b></td>`).join('')}</tr></tbody></table><small>Above Combat 60, your level counts as 60.</small>`],
    ['bag','Loot',[
      'Every kill gives materials and a chance of one piece of gear.',
      'The odds are the same on every kill, online or away. <b>Full loot table</b> lists them.',
      '<b>Loot history</b> keeps your last 12 Rare or better finds.'
    ]],
    ['ui-dungeons','Packs and bosses',[
      '<b>Pack ×3</b> means three enemies attack at once, and each one pays its own reward.',
      'Each zone has a boss at the top of its level range. Bosses fight alone and repeat until you stop.'
    ]],
    ['ui-book','Reading the screen',[
      'DPS is the health you remove per second, including the wait between fights.',
      'The bar at the top estimates your hourly rewards.',
      'Pause keeps your place. Starting another activity ends the fight and clears the combat log.'
    ]]
  ])
}
const guidePages={
  adventuring:['Adventuring guide',[
    ['compass','Travel',[
      'Start a route and your hero repeats it, even while you are away.',
      'Pause keeps your progress. Changing routes starts a new timer.'
    ]],
    ['scroll','Pick a route',[
      '<b>Scouting</b> earns XP faster. <b>Deliveries</b> earn more coins.',
      'Switch to <b>Per hour</b> to compare what each route earns.'
    ]],
    ['ui-dungeons','What it opens',[
      'Hollowdeep Mine opens at Adventuring 10.',
      'The Sunken Belfry opens at Adventuring 20.',
      'The dungeon guide lists the rest.'
    ]],
    ['book','Keep track',[
      'Your Journal shows finished routes and level milestones.',
      'Settings has the time limit for progress while away.'
    ]]
  ]],
  dungeons:['Dungeon guide',[
    ['ui-dungeons','How a run works',[
      'Clear every room, then beat the final boss for a chest and Combat XP.',
      'Regular rooms have three enemies. Minibosses and bosses fight alone.',
      'Pausing keeps your room. Losing or switching activity starts the run over.'
    ]],
    ['compass','When they open',[
      'Hollowdeep Mine: Adventuring 10.',
      'The Sunken Belfry: Adventuring 20.',
      'Moonfall Observatory: Adventuring 30, after clearing both dungeons above.',
      'The Bellvault: Adventuring 40, after the quest Let It Rest.',
      'The Amber Cellar: Combat 50, after the quest Prune the Crown.',
      'The Sunless Court: Adventuring 60, after the quest Let Evening Fall.'
    ]],
    ['ui-equipment','Before you enter',[
      'Your Combat level and gear decide how strong you are inside.',
      'Open <b>Enemy abilities</b> first. Matching resistance weakens specials by up to 50%.',
      'Pack cooked meals. Bosses are hard to survive without them.',
      'A run far below your Combat level gives less XP.'
    ]],
    ['ui-trophy','Heroic and marks',[
      'Clear a dungeon on Normal once to unlock Heroic.',
      'Normal pays one mark. Heroic pays two and has its own loot.',
      'Heroic boss specials hit harder when you are at half health or lower.',
      'Spend marks at the quartermaster on class armour for any of your heroes.'
    ]]
  ]],
  fort:['Larkhold guide',[
    ['ui-world','Finding it',[
      'Reach Adventuring 20, then ask Bren in Highmere about The Fire That Went Out.',
      'All your heroes share the fort.'
    ]],
    ['ui-carpentry','Building',[
      'Pay the gold, planks and bars for a level. Your hero then builds it, even while you are away.',
      'You can pause or do something else. Finished steps are kept.',
      'Every step gives Carpentry and Blacksmithing XP.'
    ]],
    ['ui-city','What comes first',[
      'The <b>Great hall</b> must reach a level before the other buildings can.',
      'Level 1 needs Carpentry and Blacksmithing 20, level 2 needs 35 and level 3 needs 50.'
    ]],
    ['ui-trophy','What you get',[
      '<b>Barracks:</b> 2, 4 or 6% more Combat XP from hunts and dungeons.',
      '<b>Kitchen:</b> cooked meals heal 2, 4 or 6% more.',
      '<b>Workshop:</b> every 50th, 25th or 17th craft of each recipe uses no materials.',
      '<b>Storehouse:</b> 4, 8 or 12 more bag slots.',
      '<b>Watchtower:</b> each level opens a harder fort battle, at Combat 20, 35 and 50.',
      '<b>Battles:</b> win every wave for planks, bars and one mark, with a chance of gear. Bring cooked meals from Combat 35.'
    ]]
  ]],
  apothecary:['Herbalism and Alchemy',[
    ['ui-herbalism','Gather herbs',[
      'Each region has its own herbs. Pick one to see what it brews.'
    ]],
    ['ui-alchemy','Brew potions',[
      '<b>Plan batch</b> gathers and brews in one queue.',
      '<b>Fury</b> raises damage.',
      '<b>Guard</b> lowers the damage you take.',
      '<b>Renewal</b> heals you every five seconds.'
    ]],
    ['helm','Use them in fights',[
      'Each hero picks one potion to use by itself.',
      'A potion lasts three minutes of combat. The next one starts after that.',
      'Potions work together with the bonus from meals.',
      'Losing a fight ends the potion.'
    ]]
  ]],
  cooking:['Cooking guide',[
    ['ui-fishing','Get ingredients',[
      'Catch fish, or hunt wolves, boars, bears and lizards for meat.'
    ]],
    ['ui-cooking','Cook',[
      'A recipe repeats until you run out of ingredients.',
      'Cooking the same dish often gives a chance of a second serving.',
      'Look under <b>Specials</b> for recipes from Mira, the Trading Post and Red Jack.'
    ]],
    ['dish-chowder','Eat',[
      'Put a dish in your food slot. Your hero eats it by itself when hurt.',
      'Trail rations take over when the dish runs out.'
    ]],
    ['star','Well Fed',[
      'Some dishes add damage for two minutes of combat.',
      'Eating another one replaces the bonus and restarts the time.',
      'Losing a fight ends it.'
    ]]
  ]],
  fishing:['Fishing guide',[
    ['ui-fishing','Cast your line',[
      'Pick a fish and start. Each cast catches one, even while you are away.',
      'Looking at another fish does not stop what you are doing.'
    ]],
    ['star','Mastery',[
      'Each fish has five ranks, at 25, 100, 250, 500 and 1,000 casts.',
      'Every rank raises the chance of a second fish.'
    ]],
    ['bag','Use your catch',[
      'Cook fish into meals, or pack them into trail rations.',
      'Sell spare fish and moon pearls at the Trading Post in Highmere.'
    ]]
  ]],
  mining:['Mining guide',[
    ['ui-mining','Dig',[
      'Pick a vein and press <b>Mine</b>. Each swing gives ore and XP.',
      'Better veins open as you level, up to Dragonstone at 60.'
    ]],
    ['star','Mastery',[
      'Each vein has five ranks, at 25, 100, 250, 500 and 1,000 swings.',
      'Every rank adds a 5% chance of double ore.',
      'Gems have their own chance on every swing, even while you are away.'
    ]],
    ['ui-smithing','Use your ore',[
      'Smelt it in Blacksmithing or cut it into stones in Jewelcrafting.',
      'Sell spare ore and gems at the Trading Post.',
      'Buy a better pickaxe at Ember & Anvil. You keep it for good.'
    ]]
  ]],
  timber:['Woodcutting and Carpentry',[
    ['ui-woodcutting','Your first planks',[
      'Chop six Ash logs in Briarwood Vale.',
      'Saw them into three planks.',
      'Turn the planks into a longbow, staff or bulwark.'
    ]],
    ['ui-carpentry','Bigger projects',[
      '<b>Plan batch</b> on a finished item queues every step for you.',
      'Later designs need two woods and a metal bar or a cut stone.',
      'Press any ingredient to see where it comes from.'
    ]],
    ['anvil','Better tools',[
      'A better axe gives extra logs.',
      'A better handsaw sometimes saves your materials.'
    ]]
  ]],
  enchanting:['Enchanting guide',[
    ['ui-enchanting','Get dust',[
      'Gather Veil Dust, or break down spare gear.',
      'Six dust make a Lumen Shard. Four shards make a Night Core.',
      '<b>Plan batch</b> queues any missing materials for you.'
    ]],
    ['ui-equipment','Enchant your gear',[
      'Make a rune, then bind it to a slot you have gear in.',
      'The enchant stays on the slot, so new gear in that slot has it too.',
      'An empty slot gives no bonus. Each hero has their own enchants.',
      'A higher rank replaces a lower one.'
    ]]
  ]],
  jewels:['Jewelcrafting guide',[
    ['ui-jewels','Your first ring',[
      'Start with copper: cut ore into stones, then add a smelted bar.',
      '<b>Plan batch</b> on the Dawn Band queues the mining, cutting and smelting.'
    ]],
    ['star','Mastery',[
      'Every tenth cut of a stone gives one extra.',
      'After 50 cuts, every fifth cut does.'
    ]],
    ['ui-mining','Rare gems',[
      'Mining sometimes finds emeralds and rubies. Fishing sometimes finds moon pearls.',
      'Use them under <b>Rare gems</b>.'
    ]],
    ['helm','Wear it',[
      'Your heroes share all jewellery. Each needs the Combat level shown on it.'
    ]]
  ]],
  smithing:['Blacksmithing guide',[
    ['ui-mining','Smelt',[
      'Two ore make one bar.',
      'One copper bar and one tin bar make bronze.',
      'Materials are only used when a craft finishes.'
    ]],
    ['ui-smithing','Forge gear',[
      'You get better quality after 10, 30, 75, 150 and 300 crafts of a recipe.',
      'Some designs also need hides, brushes, barbs or scales from hunts.',
      'Look for those in Briarwood Vale and Redstone Reach.'
    ]],
    ['scroll','Special plans',[
      'Rimefang, Brasshide and Varrok can drop plans.',
      'A plan opens its recipe for good. That gear always has the same quality.'
    ]]
  ]],
  hall:['Highmere guide',[
    ['ui-city','Guild projects',[
      'Pick a guild and plan the supplies it still needs.',
      'Run the queue, then deliver from your bag.',
      'You cannot deliver an item that is locked or needed by your queue.'
    ]],
    ['star','What you get',[
      'Charters and housing last for good and help all your heroes.',
      '<b>Companions</b> shows where pets are found. Take one along with you.'
    ]]
  ]],
  guild:['Mastery guide',[
    ['star','Earn stars',[
      'Repeat an activity to earn up to five stars in it.',
      'Stars from different activities add up for that profession.'
    ]],
    ['ui-trophy','Bonuses',[
      'The total unlocks lasting bonuses, starting with your next action.',
      'They also count in the queue and while you are away.'
    ]]
  ]],
  city:['Highmere guide',[
    ['ui-quest','Quests',[
      'Accept a quest first. Only what you do after that counts, also while away.',
      'Come back here to claim the reward.',
      'Finish The Last Cart Home to start either of the first two roads.'
    ]],
    ['ui-smithing','Shops',[
      '<b>Ember & Anvil</b> trades gear. <b>Trading Post</b> trades materials, food and bags.',
      'Pick Buy or Sell and an amount. Max uses all your coins or items.',
      'Selling Rare or better gear always asks first.',
      'Your hero keeps working while you shop.'
    ]],
    ['seal','Region seals',[
      'Finish a region’s story and hunts to earn its seal. Earlier hunts count.',
      'Claim each seal once under World zones.'
    ]]
  ]],
  raids:['Raid guide',[
    ['boss-crown.png','World bosses',[
      'Your active hero fights alone.',
      'Every fifth win brings a stronger boss with double rewards.'
    ]],
    ['ui-dungeons','The Ember Spire',[
      'Clear The Sunless Court on Normal first.',
      'Bring all three heroes at Combat 60, each with a weapon and a specialization.',
      'Everyone recovers 35% health between bosses.'
    ]],
    ['helm','Tactics',[
      'Choose a tactic under each hero before you start.',
      'The Vanguard takes direct hits. Boss specials hit everyone.',
      'The Arcanist heals the whole team when casting.'
    ]],
    ['ui-book','Good to know',[
      'Raids have their own health and give no XP. Food and potions are not used.',
      'Losing or running out of time stops the repeat.',
      'Switching activity ends the attempt. You keep earlier rewards.'
    ]]
  ]],
  legacy:['Legacy guide',[
    ['seal','Factions',[
      'Past hunts, gathering and dungeon clears raise your rank. Claim each rank here.',
      '<b>Trusted</b> opens a legendary quest for the matching hero.',
      '<b>Sworn</b> unlocks a mount.'
    ]],
    ['anvil','Specializations',[
      'Each profession can specialize at level 30.',
      'Train it with actions of level 20 or higher.',
      'You can switch paths without losing progress.'
    ]],
    ['ui-trophy','Account',[
      'Account ranks are shared by all your heroes. Collect them there.'
    ]]
  ]],
  classes:['Hero guide',[
    ['helm','Your three heroes',[
      'Rangers use bows, Vanguards melee weapons and Arcanists staffs and wands.',
      'Each hero has their own Combat level and gear.',
      'Only the active hero earns Combat XP. Pause before you switch.'
    ]],
    ['star','Specializations',[
      'Single-target heroes strike one enemy for extra damage.',
      'Area heroes hit every enemy in a pack.',
      'The special is used by itself each time it is ready.',
      'Your class bonus is always on. See it under Equipment.'
    ]],
    ['ui-adventuring','Solo or pack',[
      'In a pack, every enemy still standing attacks you.',
      'You are paid for each kill, and heal once the whole pack is down.'
    ]]
  ]],
  gear:['Equipment guide',[
    ['ui-equipment','Wear gear',[
      'Press a slot to see what fits, or let <b>Equip Best</b> choose.',
      'Each hero needs the Combat level shown. Weapons also need the right class.',
      'Anyone can wear any armour. What you take off goes back to your bag.'
    ]],
    ['helm','What the stats do',[
      '<b>Strength:</b> damage for Vanguards.',
      '<b>Agility:</b> damage and critical chance for Rangers and Vanguards.',
      '<b>Intelligence:</b> damage and critical chance for Arcanists.',
      '<b>Spell Power:</b> damage for Arcanists.',
      '<b>Stamina:</b> 10 health per point.',
      '<b>Armour:</b> lowers damage taken, by up to 75%.'
    ]],
    ['star','Quality',[
      'Uncommon to Epic gear from fights has a quality from 1% to 100%.',
      'Higher quality adds critical chance and critical damage.',
      'At 95% or more it locks by itself. A perfect roll has a gold border.',
      'Legendary gear always has the same stats.'
    ]],
    ['bag','Your bag',[
      'Copies stack. Equipping takes the best one and selling takes the worst.',
      'A full bag loses nothing. Extras wait in overflow until you make room.',
      'Sell spare gear at Ember & Anvil.'
    ]],
    ['ui-dungeons','Find more',[
      'Any enemy can drop gear. The loot table shows the exact odds.',
      'Every finished dungeon gives one piece.'
    ]]
  ]]
}
const guideNames={fort:'fort',dungeons:'dungeons',alchemy:'apothecary',herbalism:'apothecary',cooking:'cooking',fishing:'fishing',mining:'mining',woodcutting:'timber',carpentry:'timber',
  enchanting:'enchanting',jewels:'jewels',smithing:'smithing',hall:'hall',guild:'guild',city:'city',raids:'raids',legacy:'legacy',classes:'classes',inventory:'gear',equipment:'gear',home:'adventuring'}
// Pages without their own guide show the one for the last skill you looked at.
export function guideFor(page,skill){
  const name=guideNames[page]||(skill==='hunts'?'':guideNames[skill]||'adventuring')
  if(!name)return ['Combat guide',combatGuide()]
  const [title,sections]=guidePages[name]
  return [title,guideSections(sections)]
}
