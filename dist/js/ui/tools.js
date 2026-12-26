import { compileTile } from './fishSprite.js'
import { toolOffer,toolRank,toolInterval,level,dungeonMarks } from '../core/formulas.js'
import { el,icon,coins } from './common.js'

const silhouettes={
  enchanting:'.........s/........sws/.......smms/......ggms/.....mggh/....wmmd/...wmmd/..wmmd/.wmmd/.ggd/gd',
  woodcutting:'...mm..g/..wwwmgmm/.wwmmmggmm/mwmmmdghmmm/wmdd..gh.dm/m....gh/....gh/...gh/..gh/.gh/gd',
  carpentry:'........gggg/.......ghhhg/......wmghhg/.....wmmdggg/....wmmmd/...wmmmd/..wmmdm/.wmmd/wmdm/md',

  mining:'..wwmm/....mmmd/......dmmd/......ghmmd/.....gh..dm/....gh....d/...gh/..gh/.gh/gg',
  fishing:'.......wmmm/......wm..s/.....wm...s/....wm....s/...wm.....s/...gh.....s/..gmmd....g/.ghwmd...gd/gh.dd.....g/g',
  smithing:'....wwm/....wmmm/...dmggmm/....dmggmw/....ghdmmw/...gh..dm/..gh/.gh/gd',
  cooking:'.....wwmm/....wmddmm/...wmddggdm/...mddgwgdm/...mdddgddm/...dmddddm/..ghdmmmd/.gh/gh/g',
  herbalism:'...wwmm/......mmm/.......dmm/........wm/.......wmm/......wmm/....gmmmd/...ghdd/..gh/.gh/gd',
  alchemy:'...gggg/...dmm/....wm/....wm/...wmmmss/..wmddmm.s/.wmgwwgmm.s/.wmggggdm.g/.dmgggddm/..dddddd',
  jewels:'....wgggg/...gwmmssg/..gwmwsdmsg/..gmswdmmsg/..gsdmmmsg/...gsmmmg/..ghdggg/.gh/gh/g'
}
// One tint for each tool tier, from stone to legendary. The hero's hands use the same tints.
export const tierTints=['#98a0a9','#df8255','#bdcfe0','#76aace','#65e8c1','#b69efa','#ff576b','#ffc84b']
const toolArt=new Map()
export function toolSprite(key,i,size){
  const id=key+i
  if(!toolArt.has(id)){
    const m=tierTints[i]
    toolArt.set(id,compileTile(silhouettes[key].replaceAll('/','\n'),{m,d:'#504861',w:'#fff9da',g:i===7?'#68ffdb':'#efa651',h:'#914831',s:'#74def8'}))
  }
  return `<svg width="${size}" height="${size}" ${toolArt.get(id)}</svg>`
}
function benefit(s,d,key,i){
  const step=toolInterval(s,key,i)
  if(!step)return 'Standard speed'
  const bonus=key==='fishing'?i+'% Lanternfin chance':d.tools[key].effect+' every '+step
  return '−'+d.tools[key].tiers[i].speed+'% time · '+bonus
}
export function toolShortcut(s,d,key){
  const i=toolRank(s,key),tool=d.tools[key]
  return `<button data-page="workshop" data-prof="${key}"><span>${tool.tiers[i].name} ${tool.type}</span><small>${benefit(s,d,key,i)}</small>${toolSprite(key,i,28)}</button>`
}
export function drawTools(s,d,key){
  const scroll=el('toolRack')?.scrollLeft||0
  const {type,tiers,trials}=d.tools[key],i=toolRank(s,key),offer=toolOffer(s,d,key)
  const menu=Object.entries(d.tools).map(([k,t])=>{
    const rank=toolRank(s,k)
    return `<button data-page="workshop" data-prof="${k}" aria-pressed="${key===k}">${toolSprite(k,rank,34)}<span>${d.skills[k].name}<small>${t.tiers[rank].name} ${t.type}</small></span><b>${rank+1}/8</b></button>`
  }).join('')
  let deal='<h2>Legendary tool complete</h2>'
  if(offer){
    const {next,inputs,ready,trial,stage}=offer
    const row=(name,n,need,art)=>`<div class="between"><span>${art} ${name}</span><strong class="${n>=need?'plus':'minus'}">${n} / ${need}</strong></div>`
    deal=`<h2>${trial?trial.name:next.name+' '+type}</h2><p>${benefit(s,d,key,i+1)}</p>
      ${row(d.skills[key].name,level(s.xp[key],false,key),next.level,icon(d.skills[key].icon,24))}
      ${trial?row(d.dungeons[trial.zone].name+' marks',dungeonMarks(s,trial.zone),trial.marks,icon('seal',24)):''}
      ${Object.entries(inputs).map(([id,n])=>row(d.items[id].name,s.items[id],n,icon(d.items[id].icon,24))).join('')}
      <button class="wide primary" data-improve="${key}" data-rank="${i}" data-stage="${stage}" ${ready?'':'disabled'}>${trial?'Turn in · '+(stage+1)+' / 3':next.price?'Buy · '+coins(next.price,false):'Craft & equip'}</button>
      <small>${trial?'Each stage spends the listed marks and materials. Complete all three to equip the legendary tool.':next.price?'Sold by the Highmere toolwright.':'Crafting consumes the materials shown.'}</small>`
  }
  const ladder=tiers.map((t,r)=>`<div class="between" ${r===i?'aria-current="true"':''}><span>${toolSprite(key,r,26)} ${t.name}</span><small>Lv. ${t.level} · −${t.speed}% ${r<=i?'✓':''}</small></div>`).join('')
  el('workshop').innerHTML=`<div class="skillHead"><h1>Profession tools</h1></div>
    <div class="toolGrid"><div class="toolRack" id="toolRack">${menu}</div>
    <section class="frame toolBench"><div class="toolHero">${toolSprite(key,i,66)}<div><small>Highmere · Equipped</small><h2>${tiers[i].name} ${type}</h2>${benefit(s,d,key,i)}</div></div>
    ${deal}<button data-page="${key}">Open ${d.skills[key].name}</button></section>
    <section class="frame toolPath"><h2>${type} progression</h2>${ladder}
    <small>Shared by all heroes. Tools switch automatically, including offline. Times round to 0.1s. Milestones count separately for each recipe or resource.</small>
    <h3>Legendary trials</h3>${trials.map((t,j)=>`<small>${i===7||j<(s.trials[key]||0)?'✓ ':''}${t.name} · ${t.marks} ${d.dungeons[t.zone].name} marks</small>`).join('')}</section></div>`
  el('toolRack').scrollLeft=scroll
}
