import { el,icon,fmt,coins } from './common.js'
import { guildStanding } from '../core/formulas.js'
import { guildOrder } from '../systems/highmere.js'

function contractRow(s,d,id){
  const item=d.items[id],have=s.items[id]
  const {tier,amount,pay,rep,serial,issue}=guildOrder(s,d,id)
  return `<article class="hallRow">
    <div class="hallItem">${icon(item.icon,40)}<div><small>${tier} · Lv. ${d.actions[id].level}</small>
    <b>${amount} × ${item.name}</b><small>${fmt(have,false)} in bag</small></div></div>
    <div><strong>+${rep} rep</strong> ${coins(pay,false,true)}</div>
    <div class="hallOps"><button data-resource="${id}">Source</button>
    ${have<amount?`<button data-plan-batch="${id}" data-amount="${amount-have}">Plan ${amount-have}</button>`:''}
    <button class="primary" data-deliver="${id}" data-serial="${serial}" ${issue?'disabled':''}>${issue||'Deliver'}</button></div></article>`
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
export function drawHall(s,d,key){
  el('hall').innerHTML=`<div class="skillHead"><h1>Highmere · Guild Hall</h1></div>
    ${contractBook(s,d,key)}`
}
