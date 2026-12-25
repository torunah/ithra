import { el,icon,fmt,coins,modal } from './common.js'
import { cottageView,buildingCost } from './cottage.js'
import { guildStanding } from '../core/formulas.js'
import { guildOrder,projectOffer } from '../systems/highmere.js'

function contractRow(s,d,id){
  const item=d.items[id],have=s.items[id]
  const {tier,amount,pay,rep,serial,issue}=guildOrder(s,d,id)
  return `<article class="hallRow">
    <div class="hallItem">${icon(item.icon,40)}<div><small>${tier} · Lv. ${d.actions[id].level}</small>
    <b>${amount} × ${item.name}</b><small>${fmt(have,false)} in bag</small></div></div>
    <div class="hallPayout"><strong>+${rep} rep</strong> ${coins(pay,false)}</div>
    <div class="hallOps"><button data-resource="${id}">Source</button>
    ${have<amount?`<button data-plan-batch="${id}" data-amount="${amount-have}">Plan ${amount-have}</button>`:''}
    <button class="primary" aria-label="Deliver ${amount} × ${item.name}${issue?' · '+issue:''}" data-deliver="${id}" data-serial="${serial}" ${issue?'disabled':''}>${issue.startsWith('Need ')?'Deliver':issue||'Deliver'}</button></div></article>`
}
function contractBook(s,d,key){
  const [name,...ids]=d.hall.guilds[key]
  const {title,rep,next,premium}=guildStanding(s,d,key)
  const tabs=Object.keys(d.hall.guilds).map(k=>`<button data-page="hall" data-tradeskill="${k}" aria-pressed="${key===k}">${icon('ui-'+k,24)}${d.skills[k].name}</button>`).join('')
  return `<div class="guildTabs">${tabs}</div><div class="guildLayout">
    <section class="frame guildRanks"><div class="guildHero">${icon('ui-'+key,42)}<div><small>${title} · ${rep} rep</small><h2>${name}</h2>
    ${next?next-rep+' rep to next rank':'Highest rank'} · +${premium}% pay</div></div>
    ${d.hall.ranks.map(([n,label,bonus])=>`<div class="guildStep"><small>${n} rep</small><b>${label}</b><strong>+${bonus}%</strong></div>`).join('')}
    <p>${s.town.deliveries[key]||0} delivered here. Each guild pays a premium over base sale prices. Orders repeat without deadlines.</p>
    <button data-orders="yes" class="wide">Action queue · ${s.queue.length}</button></section>
    <section class="frame guildBook"><h2>${d.skills[key].name} orders</h2>
    <p>Deliver from your bag or plan the missing amount. Locked goods and ingredients in active or queued recipes stay safe.</p>
    ${ids.map(id=>contractRow(s,d,id)).join('')}</section></div>`
}
export function drawHall(s,d,key,wing){
  el('hall').innerHTML=`<div class="skillHead"><h1>Highmere · Guild Hall</h1></div>
    <div class="guildTabs hallWings">${Object.entries({orders:'Crafting orders',charters:'Charters',house:'My home',pets:'Companions'}).map(([id,name])=>`<button data-page="hall" data-wing="${id}" aria-pressed="${wing===id}">${name}</button>`).join('')}</div>
    ${wing==='pets'?petGallery(s,d):wing==='house'?cottageView(s,d):wing==='charters'?marketCharters(s,d):contractBook(s,d,key)}`
}

function marketCharters(s,d){
  return `<section class="frame guildBook"><div class="guildHero">${icon('shop',48)}
    <div><small>Permanent purchases · ${s.town.charters.length} / 3</small><h2>Highmere Exchange</h2>Balance ${coins(s.copper,false)}</div></div>
    ${Object.keys(d.hall.charters).map(id=>{
      const p=projectOffer(s,d,id)
      return `<article class="hallRow"><div class="hallItem">${icon(p.icon,40)}<div><b>${p.name} · ${p.bonus}%</b><small>${p.detail}</small></div></div>
        <div class="charterPrice">${coins(p.price,false)}<button data-review="${id}" ${p.issue?'disabled':''}>${p.issue||'Review'}</button></div></article>`
    }).join('')}
    <button class="wide" data-page="city" data-stall="goods">Trading Post</button></section>`
}
export function reviewProject(s,d,id){
  const p=projectOffer(s,d,id)
  if(!p||p.issue)return
  modal(p.name,`<p>${p.bonus?p.bonus+'% · ':''}${p.detail}</p>${p.materials?buildingCost(s,d,p,false):''}<p>Permanent purchase · ${coins(p.price,false)}</p>
    <p>Remaining balance ${coins(s.copper-p.price,false,true)}</p>
    <div class="buttons"><button data-close>Cancel</button><button class="primary" data-purchase-project="${id}">Confirm purchase</button></div>`)
}

function petGallery(s,d){
  const {pets,visits,follower}=s.town
  const {habitats,encounter,befriend,baseCoin,perLevel}=d.wildlife
  return `<section class="frame guildBook"><div class="guildHero">${icon('pet-'+(follower||'wayfinding'),70)}
    <div><small>${pets.length} / ${Object.keys(habitats).length} companions · ${follower?habitats[follower].name+' following':'Travelling alone'}</small>
    <h2>Highmere field journal</h2>Choose a companion to join you on profession pages.</div></div>
    <p>Each completed gathering action has a 1 in ${encounter} chance of an encounter, including offline.
    Each encounter pays ${baseCoin} copper plus ${perLevel} per activity level, with a 1 in ${befriend} chance to befriend the animal
    (1 in ${fmt(encounter*befriend,false)} per action). Companions are cosmetic. You keep earning coin after they join.</p>
    ${Object.entries(habitats).map(([key,p])=>{
      const owned=pets.includes(key),active=follower===key,regional=key==='wayfinding'
      return `<article class="hallRow"><div class="hallItem">${icon('pet-'+key,68)}
        <div><small>${regional?'Regional gathering':p.source||d.skills[key].name} · ${visits[key]||0} encounter${visits[key]===1?'':'s'}</small>
        <b>${p.name} · ${p.species}</b><small>${p.source?'1 in '+p.odds+' per clear · '+p.story:visits[key]?p.story:p.event}</small></div></div>
        <div class="hallOps"><button ${p.source?'data-page="dungeons"':regional?'data-area-key="vale" data-gather-site="yes"':'data-page="'+key+'"'}>${p.source?'Dungeon':regional?'World Zones':'Gather'}</button>
        <button data-follow-pet="${active?'none':key}" aria-pressed="${active}" ${owned?'':'disabled'}>${active?'Rest':owned?'Follow':'Undiscovered'}</button></div></article>`
    }).join('')}
    <button class="wide" data-folio="pets">Collections · Companions</button></section>`
}
