import { balance } from '../core/formulas.js'
import { icon } from './common.js'

// Guides made of short sections. Each entry is an icon, a title and its points.
const share=n=>Math.round(n*100)+'%'
function guideSections(sections){
  return `<div class="guideList">${sections.map(([key,title,points,extra=''])=>`<section><h3>${icon(key,26)}${title}</h3><ul>${points.map(p=>`<li>${p}</li>`).join('')}</ul>${extra}</section>`).join('')}</div>`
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
  ])+'<button class="primary wide" data-close>Got it</button>'
}
