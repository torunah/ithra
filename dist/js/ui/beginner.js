import { level,tradePrice } from '../core/formulas.js'
import { questStatus,questNeeds,questTally } from '../systems/quests.js'
import { saleOffer } from '../systems/organizer.js'
import { upgradeWaiting } from '../systems/equipment.js'
import { el,icon,modal,coins } from './common.js'

// First steps read saved progress only. Nothing here is stored in the save or pays a reward.
const hiddenKey='ithra.firstStepsHidden'
let stepsHidden=null,shownSteps='',shownWords=''
function stepsAreHidden(){
  if(stepsHidden===null)try{stepsHidden=localStorage.getItem(hiddenKey)==='yes'}catch{stepsHidden=false}
  return stepsHidden
}
export function hideSteps(hidden=true){
  stepsHidden=hidden
  try{localStorage.setItem(hiddenKey,hidden?'yes':'no')}catch{/* The choice still lasts for this visit. */}
}
// The cheapest Rare weapon at Ember & Anvil that this hero can already use.
export function firstWeapon(s,d){
  const rank=level(s.xp.adventuring,false,'adventuring')
  return Object.keys(d.city.vendors.forge.stock).filter(id=>{
    const item=d.items[id]
    return item.weapon&&item.weaponRole===s.role&&item.rarity>=3&&(item.requiredCombat||1)<=Math.max(5,rank)
  }).map(id=>({id,name:d.items[id].name,price:tradePrice(d,'forge',id,'buy',s)})).sort((a,b)=>a.price-b.price)[0]
}
// Shop armour for slots that are empty or still hold starter gear, cheapest first.
export function firstArmour(s,d){
  const rank=level(s.xp.adventuring,false,'adventuring')
  return Object.keys(d.city.vendors.forge.stock).filter(id=>{
    const item=d.items[id],worn=d.items[s.equipped[item.slot]]
    return ['head','hands','chest','off'].includes(item.slot)&&(!worn||worn.starter)&&(item.requiredCombat||1)<=Math.max(5,rank)
  }).map(id=>({id,name:d.items[id].name,price:tradePrice(d,'forge',id,'buy',s),owned:s.items[id]>0})).sort((a,b)=>b.owned-a.owned||a.price-b.price)[0]
}
// What to do when the shop price is out of reach: the nearest quest or sale first, then a hunt.
export function waysToEarn(s,d,short){
  const rank=level(s.xp.adventuring,false,'adventuring'),ways=[]
  const quests=Object.entries(d.quests).filter(([,q])=>!q.local&&!q.whole).map(([id,q])=>({id,q,...questStatus(s,id,q),need:questNeeds(d,q)}))
    .filter(x=>x.stage==='ready'||(x.stage==='active'||x.stage==='offer')&&level(s.xp[x.need.skill],false,x.need.skill)>=x.need.level)
    .sort((a,b)=>a.need.level-b.need.level)
  const quest=['ready','active','offer'].map(stage=>quests.find(x=>x.stage===stage)).find(Boolean)
  const spare=upgradeWaiting(s,d)?0:saleOffer(s,d,1,'gear').total
  const pays=quest?' (pays '+coins(quest.q.copper)+')':''
  if(quest?.stage==='ready')ways.push({text:'claim '+quest.q.title+pays,label:'Claim reward',go:'data-page="city" data-stall="quests"'})
  else if(spare>=short)ways.push({text:'sell spare gear for '+coins(spare),label:'Sell spare gear',go:'data-bulk="yes"'})
  else if(quest?.stage==='active')ways.push({text:'finish '+quest.q.title+' · '+questTally(quest.q,quest.count)+pays,label:'Go to quest',go:'data-objective="'+quest.id+'"'})
  else if(quest)ways.push({text:'accept '+quest.q.title+pays,label:'Open quests',go:'data-page="city" data-stall="quests"'})
  const prey=Object.entries(d.zones).flatMap(([zone,z])=>z.hunts.map(key=>({zone,...d.monsters[key]})))
    .filter(foe=>!foe.boss&&!foe.elite&&foe.level<=rank).sort((a,b)=>b.copper-a.copper)[0]
  if(prey){
    const kills=Math.ceil(short/prey.copper)
    ways.push({text:'hunt '+(kills<=200?'about '+kills+' ':'')+(kills===1?prey.name:prey.plural)+' ('+coins(prey.copper)+' each)',label:'Go hunting',go:'data-hunts-key="'+prey.zone+'"'})
  }
  return ways
}
// A shop step names the price. When the hero cannot pay, it says how much is missing and where to earn it.
function buying(s,d,offer,reason){
  const short=offer.price-s.copper,shop=' at Ember & Anvil in Highmere. '
  if(short<=0)return {text:'Buy '+offer.name+' for '+coins(offer.price)+shop+reason,go:'data-page="city" data-stall="forge"'}
  const ways=waysToEarn(s,d,short),plan=ways.map(way=>way.text).join(', or ')
  return {...ways[0],also:ways[1],later:true,
    text:offer.name+' costs '+coins(offer.price)+shop+'You need '+coins(short)+' more: '+plan+'.'}
}
export function firstSteps(s,d){
  const piece=firstArmour(s,d)
  const held=s.equipped[s.role==='ranger'?'ranged':'main'],offer=firstWeapon(s,d),owned=!!offer&&s.items[offer.id]>0
  const combat=level(s.xp.adventuring,false,'adventuring'),road=questStatus(s,'road',d.quests.road)
  const made=skill=>Object.entries(d.actions).some(([id,a])=>a.skill===skill&&s.counts[id])
  const count=(id,goal)=>Math.min(goal,s.counts[id])+' / '+goal
  return [
    {title:'Choose your class',text:'Ranger shoots, Vanguard fights up close and Arcanist casts spells. You can recruit the other two later.',go:'data-page="classes"',icon:'helm',done:!!s.role},
    {title:'Put on your gear',text:'Press Equip Best, then confirm. You start with a jerkin and boots. Do it again whenever enemies drop something better.',go:'data-page="equipment"',icon:'ui-equipment',done:combat>=5||road.stage==='ready'||road.stage==='done'||Object.entries(s.equipped).some(([slot,id])=>id&&slot!=='main'&&slot!=='ranged')},
    {title:'Accept The Last Cart Home',text:'Mira in Highmere has your first quest. Kills count once you accept it.',go:'data-page="city" data-stall="quests"',icon:'ui-quest',done:road.stage!=='offer'},
    {title:'Defeat 5 wolves in Briarwood Vale',text:'Press Hunt next to Timber Wolf. Your hero then keeps fighting by themselves.',go:'data-hunts-key="vale"',icon:'wolf.png',note:road.stage==='active'?road.count+' / 5':'',done:road.stage==='ready'||road.stage==='done'},
    {title:'Collect your reward',text:'Return to Quests in Highmere and press Claim reward.',go:'data-page="city" data-stall="quests"',icon:'seal',done:road.stage==='done'},
    {title:'Fill your armour slots',go:'data-page="equipment"',icon:piece?d.items[piece.id].icon:'ui-equipment',done:!piece,
      ...!piece?{text:'Ember & Anvil in Highmere sells armour.'}:piece.owned?{text:piece.name+': in your bag. Press Equip Best to wear new armour.'}:buying(s,d,piece,'Armour makes the first bosses much easier.')},
    {title:'Buy a better weapon',go:'data-page="'+(owned?'equipment':'city')+'"',icon:'ui-smithing',done:!!held&&!d.items[held].starter,
      ...!offer?{text:'Ember & Anvil in Highmere sells weapons.',later:true}:owned?{text:'Your '+offer.name+' is in your bag. Press Equip Best to use it.'}:buying(s,d,offer,'You will win fights faster.')},
    {title:'Cook a meal',text:'Wolf meat makes Seared Wolf Flank. Food heals your hero in fights.',go:'data-page="cooking"',icon:'ui-cooking',done:made('cooking')},
    {title:'Mine 6 Copper ore',text:'Gathering supplies every craft. Only one activity runs at a time.',go:'data-page="mining"',icon:'ui-mining',note:count('copperOre',6),done:s.counts.copperOre>=6||made('smithing')},
    {title:'Smelt a Copper bar',text:'Two ore make one bar. Bars become weapons, armour and tools.',go:'data-page="smithing"',icon:'ui-smithing',done:made('smithing')},
    {title:'Walk an Adventuring route',text:'Adventuring levels open new routes and dungeons.',go:'data-page="home"',icon:'ui-wayfinding',done:made('wayfinding')}
  ]
}
function newcomer(s){
  return Math.max(level(s.xp.adventuring,false,'adventuring'),level(s.xp.wayfinding,false,'wayfinding'))<20
}
// A weapon the hero cannot afford yet waits while the other steps go on.
export function nextStep(steps){
  return steps.find(step=>!step.done&&!step.later)||steps.find(step=>!step.done)
}
const stepButtons=step=>`<button class="primary" ${step.go}>${step.label||'Show me'}</button>${step.also?`<button ${step.also.go}>${step.also.label}</button>`:''}`
// One line under the activity bar, only for new characters.
export function drawFirstSteps(s,d){
  const node=el('firstSteps'),steps=firstSteps(s,d),step=nextStep(steps),at=steps.indexOf(step)
  const show=!!step&&newcomer(s)&&!stepsAreHidden()
  node.hidden=!show
  if(!show)return
  // Coins and kill counts change often. The buttons are only replaced when they lead somewhere new.
  const words=`<small>First steps · ${at+1} of ${steps.length}</small><b>${step.title}${step.note?' · '+step.note:''}</b><span>${step.text}</span>`
  const frame=way=>`${icon(step.icon,30)}<div>${way}</div>${stepButtons(step)}<button data-page="beginner">Guide</button><button class="plain" data-command="hideSteps" title="Hide first steps" aria-label="Hide first steps">${icon('x',16)}</button>`
  if(shownSteps!==frame('')){node.innerHTML=frame(words);shownSteps=frame('')}
  else if(shownWords!==words)node.querySelector('div').innerHTML=words
  shownWords=words
}
const basics=[
  ['ui-adventuring','How the game plays','Pick something to do and your hero repeats it, even while the game is closed. When you return, you see everything you earned. Settings has the offline time limit.'],
  ['helm','One activity at a time','Your hero can fight, gather, craft or adventure, but only one at once. The bar at the top always shows what is running. Use the queue there to line up what comes next.'],
  ['ui-world','Fighting','Hunt in a region that matches your Combat level. Every kill gives XP, coins and materials, with a chance of gear. If you lose, eat better food, upgrade your gear or try an easier region. Ember & Anvil in Highmere sells weapons and armour.'],
  ['ui-equipment','Gear','A red dot on Bag & gear means you found something better. Equip Best picks the strongest gear for your class and shows it before you confirm.'],
  ['ui-inventory','Your bag','A full bag never loses items. Extras wait in overflow until you make room. Sell spare gear and materials in Highmere for coins.'],
  ['ui-mining','Gather, then make','Mining feeds Blacksmithing and Jewelcrafting. Woodcutting feeds Carpentry. Fishing and hunting feed Cooking. Herbalism feeds Alchemy.'],
  ['ui-quest','Quests','The quest board in Highmere shows work that suits your level. Accept a quest first, because only later progress counts. Finish a region’s story and hunts to claim its seal.'],
  ['ui-dungeons','Later on','Dungeons open from Adventuring 10 and world bosses from Combat 20. At 60, a team of all three heroes can raid.'],
  ['save','Saving','The game saves by itself in this browser. Export a copy in Settings now and then, so you can restore it or move to another device.']
]
export function beginnerPage(s,d){
  const steps=firstSteps(s,d),left=steps.filter(step=>!step.done).length
  modal('Beginner guide',`<p>New to Ithra? Follow the first steps, then use the basics below whenever you need them.</p>
    <div class="between"><h2>First steps</h2><b>${left?steps.length-left+' / '+steps.length:'All done'}</b></div>
    <div class="stepList">${steps.map((step,i)=>`<article class="${step.done?'done':''}">${step.done?'<b class="tick">✓</b>':icon(step.icon,30)}<div><b>${i+1}. ${step.title}</b><small>${step.text}</small></div>${step.done?'<small>Done</small>':`<div class="stepWays">${stepButtons(step)}</div>`}</article>`).join('')}</div>
    ${left&&newcomer(s)&&stepsAreHidden()?'<button data-command="showSteps">Show first steps at the top again</button>':''}
    <h2>The basics</h2>
    <div class="stepList">${basics.map(([key,title,text])=>`<article>${icon(key,30)}<div><b>${title}</b><small>${text}</small></div></article>`).join('')}</div>`)
}
