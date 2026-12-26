import { protectedItem } from '../systems/organizer.js'
import { bagOffer } from './bags.js'
import { roomFor } from '../systems/bags.js'
import { trainingQuarter } from './classes.js'
import { pickShop } from './mining.js'
import { tradePrice,tradeLimit } from '../core/formulas.js'
import { el,icon,coins,fmt,modal,toast } from './common.js'
import { summary } from './inventory.js'

import { questPanel } from './quests.js'
let stall,mode,batch,asking
export function openCity(data,initial){
  asking=null
  stall=initial||Object.keys(data.city.vendors)[0]
  mode='buy'
  batch='1'
}
export function stockRow(s,data,id,local=null,side=null){
  return marketItem(s,data,id,local||stall,side||mode,local?'1':batch,local)
}
function marketItem(s,data,id,stall,mode,batch,local){
  const item=data.items[id],price=tradePrice(data,stall,id,mode,s)
  const full=mode==='buy'&&(!roomFor(s,data,id)||s.overflow[id])
  const kept=mode==='sell'&&protectedItem(s,id)
  const max=kept||full?0:Math.min(item.recipe?1-s.items[id]:Infinity,tradeLimit(s,price,id,mode))
  const n=batch==='max'?max||1:Number(batch)
  const label=mode==='buy'?'Buy':'Sell'
  const detail=item.slot?summary(data,item):item.description
  return `<div class="marketRow tier${item.rarity}">
    <div class="tile">${icon(item.icon,38)}</div>
    <div><b>${item.name}</b><small>${detail}</small>
      <small>In bag ×${fmt(s.items[id],false)} · ${coins(price,false)} each</small></div>
    <button data-trade="${id}" ${local?`data-counter="${local}" data-side="${mode}"`:''} data-count="${n}" aria-label="${label} ${item.name} ×${n}" ${n>max?'disabled':''}>
      ${kept?'Protected':full?(s.overflow[id]?"Collect overflow":"Bag full"):label+" ×"+fmt(n,false)+coins(n*price,false)}</button>
  </div>`
}
export function drawCity(s,data){
  const archiveOpen=el('city').querySelector?.('.chronicle')?.open
  const city=data.city,board=stall==='quests',shop=city.vendors[stall]||city.vendors.goods
  for(const node of document.querySelectorAll('nav [data-stall]'))node.classList.toggle('active',node.dataset.stall===stall)
  const ids=mode==='buy'?Object.keys(shop.stock):Object.keys(s.items).filter(k=>s.items[k]&&tradePrice(data,stall,k,mode,s))
  const vendors=Object.entries(city.vendors).map(([id,v])=>
    `<button data-stall="${id}" aria-pressed="${stall===id}">${icon(v.icon,36)}
    <span>${v.name}<small>${v.gear?'Equipment':'Food & materials'}</small></span></button>`).join('')
  const choices=['1','5','10','max'].map(q=>`<button data-batch="${q}" aria-pressed="${batch===q}">${q==='max'?'Max':'×'+q}</button>`).join('')
  const hint=mode==='sell'?'Worn items and starter gear stay with you.':'Prices below each item are per unit.'
  el('city').innerHTML=`<article class="frame market">
    <div class="cityArt" style="background-image:linear-gradient(transparent 46%,#0d0a08ed),url(art/${city.art}.png)">
      <button class="square" data-page="back" aria-label="Leave city">${icon('x')}</button>
      <h1>${city.name}</h1><span>${stall==="training"?"Training Quarter":"Market Square"}</span></div>
    <button class="wide" data-page="hall" data-wing="charters">Market charters · ${s.town.charters.length} owned</button><div class="stalls"><button data-page="hall">${icon("ui-quest",30)}<span>Guild Hall<small>Orders</small></span></button><button data-page="hall" data-wing="house">${icon("ui-city",30)}<span>My home<small>Workshops</small></span></button>${vendors}<button data-page="city" data-stall="training" aria-pressed="${stall==="training"}">${icon("helm",30)}<span>Training<small>Class trainers</small></span></button><button data-page="city" data-stall="quests" aria-pressed="${board}">${icon('scroll',30)}<span>Quests<small>Market Square</small></span></button></div>
    ${stall==="training"?trainingQuarter(s,data):board?`${questPanel(s,data)}`:`

    ${questPanel(s,data,stall,asking)}
    <div class="counter between"><h2>${shop.keeper}</h2>${coins(s.copper,false,true)}</div>
    ${stall==='goods'&&mode==='buy'?bagOffer(s,data):''}
    ${shop.gear&&mode==='buy'?pickShop(s,data)+'<button class="wide" data-page="workshop">Highmere toolwright · All professions</button>':''}
    <div class="tradeTools between"><div>${['buy','sell'].map(k=>`<button data-mode="${k}" aria-pressed="${mode===k}">${k==='buy'?'Buy':'Sell'}</button>`).join('')}</div>
    <div>${choices}</div></div>
    ${mode==='sell'?'<button class="wide" data-bulk="yes">Sell by rarity</button>':''}
    <div class="marketList">${ids.map(id=>stockRow(s,data,id)).join('')}</div>
    <p>${ids.length?'':'No '+(shop.gear?'equipment':'materials')+' to sell. '}${hint}</p>`}
  </article>`
  if(board&&archiveOpen)el('city').querySelector('.chronicle').open=true
}
export function cityClick(b,s,data,game){
  const d=b.dataset
  if(d.ask){
    asking=asking===d.ask?null:d.ask
    drawCity(s,data)
    return true
  }
  if(d.stall)asking=null
  if(d.stall||d.mode||d.batch){
    if(d.stall)stall=d.stall
    if(d.mode)mode=d.mode
    batch=d.batch||'1'
    drawCity(s,data)
    return true
  }
  return tradeClick(d,s,data,game,stall,mode)
}
export function tradeClick(d,s,data,game,stall,mode){
  const id=d.trade||d.acceptTrade
  if(!id)return false
  const n=Number(d.count),item=data.items[id]
  const value=tradePrice(data,stall,id,mode,s)*n
  if(d.trade && ((mode==='sell'&&(s.options.confirmSell||item.rarity>=3))||n>1)){
    const verb=mode==='buy'?'Buy':'Sell'
    modal(verb+' '+item.name+'?',`<div class="item">${icon(item.icon,42)}${item.name} ×${fmt(n,false)}</div>
      <p class="between">${mode==='buy'?'You pay':'You receive'} ${coins(value,false)}</p>
      <div class="buttons"><button data-close>Cancel</button>
      <button class="primary" data-accept-trade="${id}" ${d.counter?`data-counter="${stall}" data-side="${mode}"`:''} data-count="${n}">Confirm ${mode==='buy'?'purchase':'sale'}</button></div>`)
    return true
  }
  if(d.acceptTrade)el('dialog').close()
  if(!d.counter)batch='1'
  if(game.trade(stall,id,mode,n))toast((mode==='buy'?'Bought ':'Sold ')+item.name+' ×'+fmt(n,false))
  else toast('Check your balance and bag quantity.')
  return true
}
