// Generated portable copy. Edit js/main.js and its modules.
(()=>{
'use strict'

// core/formulas.js
// Balance constants. Inventory amounts and money are always whole units.
const balance = Object.freeze({
  tick: 100, respawn:600, miss:.05, dodge:.05, crit:.05, maxLevel: 99, virtualMax: 120, xpLimit: 1e15,
  defaultCap: 12, capLimit: 12, autosave: 30, saveChoices: [10,30,60,120],
  actionSpeed: 1, xpRate: 1, coinRate: 1, silver: 100, gold: 10000
})

// Accumulate points before dividing, so rounding stays consistent at high levels.
function makeCurve(max = balance.virtualMax) {
  let total = 0
  const curve = [0,0]
  for (let i=1; i<max; i++) {
    total += Math.floor(i + 300 * 2 ** (i / 7))
    curve.push(Math.floor(total / 4))
  }
  return curve
}
const curve = makeCurve()
function level(xp, virtual=false) {
  let lo=1, hi=virtual ? balance.virtualMax : balance.maxLevel
  while (lo<hi) {
    const mid=Math.ceil((lo+hi)/2)
    if (curve[mid]<=xp) lo=mid
    else hi=mid-1
  }
  return lo
}
function xpProgress(xp,virtual) {
  const rank=level(xp,virtual)
  const capped=rank===(virtual ? balance.virtualMax : balance.maxLevel)
  const goal=capped ? null : curve[rank+1]
  return {rank,goal,ratio:capped ? 1 : (xp-curve[rank])/(goal-curve[rank])}
}
function mitigation(armour,enemyLevel){
  return Math.min(.75,armour/(armour+100+10*enemyLevel))
}
function fightStats(foe,xp=0,gear={}) {
  const rank=level(xp)
  const {min,max,swing}=gear.weapon
  const bonus=Math.min(6,Math.floor((rank-1)/2))+gear.agility
  const crit=balance.crit+Math.min(.25,gear.agility*.005)
  const reduction=mitigation(gear.armour,foe?.level||1)
  const mean=(min+max)/2+bonus
  return {min:min+bonus,max:max+bonus,swing,crit,reduction,health:40+rank*10+gear.stamina*10,
    dps:mean*(1-balance.miss-balance.dodge+crit)*1000/swing,
    enemyMin:foe?.min,enemyMax:foe?.max}
}
// Small reproducible game RNG. Saving the cursor prevents reloading to reroll a hit.
function draw(s){
  s.roll=(Math.imul(s.roll,1664525)+1013904223)>>>0
  return s.roll/4294967296
}
function rollHit(s,stats,outgoing,percent=100){
  const chance=draw(s)
  if(chance<balance.miss)return {kind:'Miss',amount:0}
  const avoid=balance.miss+balance.dodge
  if(chance<avoid)return {kind:'Dodge',amount:0}
  const critical=chance<avoid+(outgoing?stats.crit:balance.crit)
  const low=outgoing?stats.min:stats.enemyMin,high=outgoing?stats.max:stats.enemyMax
  const roll=low+Math.floor(draw(s)*(high-low+1))
  const damage=roll*percent/100*(critical?2:1)*(outgoing?1:1-stats.reduction)
  return {kind:critical?'Critical':'Hit',amount:Math.max(1,Math.round(damage))}
}
// Expected shots include overkill, avoidance and critical hits. Cache by damage profile.
const estimates=new Map()
function expectedPeriod(foe,stats){
  const {min,max,crit,swing}=stats
  const key=[foe.health,min,max,crit,swing].join('/')
  if(estimates.has(key))return estimates.get(key)
  const chance=1-balance.miss-balance.dodge,shots=[0]
  for(let hp=1;hp<=foe.health;hp++){
    let left=0
    for(let d=min;d<=max;d++)left+=(chance-crit)*(shots[hp-d]||0)+crit*(shots[hp-2*d]||0)
    shots[hp]=(1+left/(max-min+1))/chance
  }
  const estimate=shots[foe.health]*swing+balance.respawn
  estimates.set(key,estimate)
  return estimate
}
function duration(a,xp=0,gear) {
  if(a.foe)return expectedPeriod(a.foe,fightStats(a.foe,xp,gear))
  return Math.max(1,Math.round(a.durationMs / balance.actionSpeed / balance.tick)) * balance.tick
}
function rewards(a,count=1) {
  const times = n => count * Math.round(n)
  return {xp:times(a.xp*balance.xpRate),copper:times(a.copper*balance.coinRate),
    items:Object.fromEntries(Object.entries(a.items).map(([k,n])=>[k,times(n)]))}
}
function splitCoins(copper) {
  return [Math.floor(copper/balance.gold), Math.floor(copper%balance.gold/balance.silver),copper%balance.silver]
}

function attributes(equipped,data,state){
  const totals=Object.fromEntries(Object.keys(data.attributes).map(k=>[k,0]))
  for(const id of Object.values(equipped)){
    if(id)for(const [k,n] of Object.entries(data.items[id].stats))totals[k]+=n
  }
  const role=data.classes?.[state?.role]
  totals.job=role?.jobs[state.job]||null
  totals.weapon=role?.weapon||data.items[equipped.ranged]?.weapon||data.basicBow
  return totals
}
function fits(data,id,slot) {
  return Object.hasOwn(data.slots,slot) && Object.hasOwn(data.items,id)
    && data.items[id].slot===slot.replace(/[12]$/,'')
}

// A separate saved stream keeps batched loot rolls independent of combat timing.
// Each table carves out disjoint intervals. The remaining space gives no gear.
const lootScale=1000000
function lootChance(weight){
  return Number((100*weight/lootScale).toFixed(4))+'%'
}
function lootAt(table,ticket){
  for(const [id,weight] of table){
    if(ticket<weight)return id
    ticket-=weight
  }
  return null
}
function rollLoot(state,foe,count,items,data){
  const table=Object.entries(foe.loot)
  for(let n=0;n<count;n++){
    state.lootRoll=(Math.imul(state.lootRoll,1664525)+1013904223)>>>0
    const id=lootAt(table,Math.floor(state.lootRoll/4294967296*lootScale))
    if(!id)continue
    items[id]=(items[id]||0)+1
    if(data.items[id].rarity>=3){
      state.finds.unshift(id)
      state.finds.length=Math.min(12,state.finds.length)
    }
  }
}


// ui/gearIcons.js
// Each silhouette has a base, a lit face and trim. Empty slots reuse the same art.
const gearShapes={
  ranged:['M5 10 16 6Q36 11 42 32L38 44 34 31Q30 19 16 14Z','M9 10 16 7Q37 12 41 32L37 29Q31 13 9 10','M20 14 29 9 28 17 20 21ZM31 7 42 5 39 15 36 11 8 40 5 37 34 9Z'],
  chest:['M4 10 16 4 24 11 32 4 44 10 37 22 38 41 24 45 10 41 11 22Z','M6 11 15 6 22 13 22 29 12 25ZM26 13 33 6 42 11 34 24 26 29','M9 29 22 32 37 29 37 34 24 37 10 34ZM18 12 24 15 30 12 24 24Z'],
  feet:['M7 4 23 5 20 23 26 30 23 36 4 36 4 24ZM25 9 42 8 39 30 46 36 44 42 23 42 23 29Z','M8 8 16 9 12 24 5 29ZM26 13 35 14 31 30 24 36','M6 4 23 5 22 11 5 9ZM24 9 43 7 43 14 24 15ZM25 25 40 22 40 26 24 29Z'],
  back:['M16 5 31 5 38 11 34 16 44 41 31 38 24 45 17 40 4 43 14 16 9 12Z','M17 8 25 9 15 38 8 40ZM24 16 32 34 24 42','M10 12 24 16 38 10 34 17 24 22 14 17Z'],
  neck:['M4 6 8 5Q24 37 40 5L44 6Q37 24 26 25L27 31 20 31 22 25Q10 22 4 6','M6 6Q22 40 42 6Q23 34 6 6','M15 25 25 21 32 27Q31 38 17 45Q23 33 15 25'],
  hands:['M4 23 7 17 16 21 11 7 16 5 22 17 21 4 27 3 29 16 33 6 38 9 35 21 42 16 44 21 34 34 34 43 14 43 15 34Z','M6 22 12 21 24 30 17 32ZM17 18 31 16 33 26 25 29','M13 33 35 31 35 39 13 41Z'],
  ring:['M7 28A17 17 0 1 1 41 28A17 17 0 1 1 7 28M14 28A10 10 0 1 0 34 28A10 10 0 1 0 14 28','M10 35Q3 16 23 13L20 17Q10 21 10 35','M11 10 17 3 31 3 37 10 24 23Z'],
  main:['M4 40 15 27 14 22 37 4 45 3 43 12 24 34 19 32 9 45Z','M16 23 42 5 22 28','M9 19 16 21 27 32 29 40 21 36 13 26ZM2 38 10 39 11 46 4 45Z'],
  off:['M4 10 24 3 44 10 40 31 24 46 8 31Z','M8 13 23 7 23 40 12 29','M24 12 34 23 24 35 14 23Z'],
  head:['M4 28 7 14 16 6 31 6 41 15 44 29 39 39 28 44 30 28 24 24 17 28 20 44 9 39Z','M9 18 18 8 24 8 18 21 6 25','M20 4 28 4 26 31 22 34ZM4 28 17 22 17 26 6 33ZM44 28 32 22 32 26 42 33Z'],
  legs:['M8 4 40 4 39 43 26 43 23 24 21 43 8 43Z','M10 12 22 13 15 40 10 40ZM28 14 38 11 30 38','M7 5 41 5 41 11 7 11ZM7 29 21 32 21 36 7 34ZM26 32 40 29 40 34 26 36Z'],
  shoulders:['M2 25 7 11 16 6 22 11 19 30 6 38ZM46 25 41 11 32 6 26 11 29 30 42 38Z','M5 22 10 12 16 9 20 13ZM29 13 33 8 40 13 44 21','M2 24 22 15 20 23 3 30ZM26 15 46 24 45 30 28 23Z'],
  trinket:['M17 5 30 5 37 12 35 35 24 45 12 34 10 12Z','M14 13 22 7 20 36 15 32','M24 10 33 22 24 36 15 22Z']
}
function gearIcon(type,rarity=0,size=40){
  const [base,face,trim]=gearShapes[type]
  const [body,light,metal]=[
    ['#393833','#53514a','#777266'],['#804123','#d48942','#ffdc87'],['#125a49','#56b579','#ffda7e'],
    ['#334a7e','#92cae9','#ffdd8a'],['#593281','#cd97ff','#ffe2a2']
  ][rarity]||['#c3521f','#ffb256','#fff5a9']
  return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true" stroke="#181411" stroke-linejoin="round"><path fill="${body}" stroke-width="2.4" d="${base}"/><path fill="${light}" stroke="none" d="${face}"/><path fill="${metal}" stroke-width="1.4" d="${trim}"/></svg>`
}


// ui/common.js



const el=id=>document.getElementById(id)
const shapes={
  compass:'M12 3a9 9 0 1 1-.01 0M16 8l-2.8 5.2L8 16l2.8-5.2Z',
  book:'M12 6Q6 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  bag:'M5 10a7 7 0 0 1 14 0l2 10H3ZM9 5V2h6v3M7 14h10v6',
  pick:'M3 21 17 7M7 3q11-1 14 14L7 3Z',
  helm:'M5 13V9a7 7 0 0 1 14 0v10l-5 2v-7l5-3M5 11l5 3v7l-5-2v-6M12 2v7',
  shop:'M4 10v11h16V10M2 9l2-6h16l2 6q-2 4-5 1-3 3-5 0-3 3-5 0-3 3-5-1ZM9 21v-6h6v6',
  star:'m12 2 3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1Z',
  gear:'M10 2h4l.6 3 2 .8 2.5-1.6 2 3-2 2.5.4 2.3 2.4 1.4-1.4 3.5-3.1-.1-1.8 1.6-.3 3.1h-6l-.6-3-2-1.5-3 .3-1.5-3.7 2.5-1.6.1-2.4L3 7.3l2.3-3L8 5.8l1.5-1ZM12 8.5a3.5 3.5 0 1 0 .01 0',
  save:'M4 3h13l4 4v14H3V3ZM7 3v6h9V3M7 21v-8h10v8',
  lock:'M6 11h12v10H6ZM8 11V8a4 4 0 1 1 8 0v3',
  scroll:'M5 4a2 2 0 0 1 2-2h12q4 1 2 6h-4M5 4v13H2q0 5 4 5h8q3 0 3-4V5q0-3 2-3M5 17h8q0 5 2 5M8 8h6M8 12h4',
  seal:'M12 3a7 7 0 1 1-.01 0M8 16 6 22l6-3 6 3-2-6M9 10l2 2 4-4',
  trail:'M2 19 9 5l4 8 3-5 6 11M6 12l3 2 2-3M7 21h10',
  tower:'M5 21h14l-2-12H7ZM7 9 4 6V3h3v2h3V3h4v2h3V3h3v3l-3 3M10 21v-5q2-3 4 0v5M12 11v1',
  menu:'M3 5h18M3 12h18M3 19h18',right:'M5 12h14m-6-6 6 6-6 6',
  pause:'M8 5v14M16 5v14',play:'M6 4v16l13-8Z',clock:'M12 2a10 10 0 1 1-.01 0M12 6v6l4 2',
  pin:'M12 22S4 14 4 9a8 8 0 1 1 16 0q0 5-8 13ZM12 6a3 3 0 1 0 .01 0',
  x:'M5 5l14 14M5 19 19 5'
}
function icon(name,size=20) {
  if(name?.endsWith('.png'))return `<img class="pixel" width="${size}" height="${size}" alt="" src="art/${name}">`
  if(name?.startsWith('gear-')){const item=globalThis.IthraData.items[name.slice(5)];return gearIcon(item.slot,item.rarity,size)}
  if(['compass','book','bag','pick','helm','shop','star','scroll','seal','pelt','tusk'].includes(name))
    return `<img class="pixel" width="${size}" height="${size}" alt="" src="art/${name}.png">`

  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${name==='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="${name==='pause'?3:1.6}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${shapes[name]||shapes.star}"/></svg>`
}
const shortNumbers=new Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:1})
function fmt(n,compact=true) {
  return compact && n>=1000?shortNumbers.format(n):n.toLocaleString('en-US')
}
function coins(n,compact=true,full=false) {
  return '<span class="coins" title="'+fmt(n,false)+' copper">'+splitCoins(n).map((v,i)=>
    !v&&!full&&(n||i!==2)?'':`<span aria-label="${v} ${['gold','silver','copper'][i]}">${fmt(v,compact)}<i class="coin c${i}"></i></span>`
  ).join('')+'</span>'
}
function timeText(ms) {
  const sec=Math.floor(ms/1000)
  return [Math.floor(sec/3600),Math.floor(sec/60)%60,sec%60].map((n,i)=>n?n+'hms'[i]:'').filter(Boolean).join(' ')||'0s'
}
function bar(id,ratio) {
  el(id).style.width=(ratio*100)+'%'
  el(id).parentNode.setAttribute('aria-valuenow',Math.floor(ratio*100))
}
let toastId,prizeUntil=0,prizeTier=0
function toast(text,tier=0) {
  if(Date.now()<prizeUntil && tier<prizeTier)return
  const durationMs=tier>=4?9000:tier===3?5500:3300
  prizeTier=tier
  prizeUntil=tier>=3?Date.now()+durationMs:0
  el('toast').className=tier?'rewardToast tier'+tier:''
  clearTimeout(toastId)
  el('toast').textContent=text
  el('toast').hidden=false
  toastId=setTimeout(()=>el('toast').hidden=true,durationMs)
}
function modal(title,html) {
  const box=el('dialog')
  box.innerHTML=`<div class="between"><h2 id="modalHeading">${title}</h2><button class="plain" data-close aria-label="Close">${icon('x')}</button></div>${html}`
  if(!box.open) box.showModal()
}


// ui/loot.js



function lootSource(data,id){
  return Object.values(data.actions).find(a=>a.foe?.loot[id])
}
function lootLabel(data,id,n=1){
  const item=data.items[id]
  return `<span class="lootLabel tier${item.rarity}">${icon(item.icon,23)}${item.name}${n>1?' ×'+fmt(n,false):''}</span>`
}
function lootTable(data,id){
  const foe=data.actions[id].foe
  const rows=Object.entries(foe.loot).sort(([a],[b])=>data.items[b].rarity-data.items[a].rarity)
  const gear=rows.map(([key,weight])=>{
    const item=data.items[key],weapon=item.weapon
    const stats=Object.entries(item.stats).map(([stat,n])=>'+'+n+' '+data.attributes[stat])
    if(weapon)stats.unshift(weapon.min+'–'+weapon.max+' damage / '+weapon.swing/1000+'s')
    return `<div class="lootRow tier${item.rarity}">
      <div class="tile">${icon(item.icon,34)}</div>
      <div><b>${item.name}</b><small>${data.rarities[item.rarity]} · ${data.slots[item.slot]||item.slot} · ${stats.join(' · ')}</small></div>
      <strong>${lootChance(weight)}</strong></div>`
  }).join('')
  const guaranteed=Object.entries(foe.items).map(([key,n])=>lootLabel(data,key,n)).join('')
  modal(foe.name+' loot',`<p>Each kill rolls once for gear, even offline. Every enemy in a pack rolls separately.</p>
    <div class="lootSheet">
      <div class="between">${guaranteed}<small>Guaranteed</small></div>
      ${gear}
      <div class="between"><small>No gear</small><strong>${lootChance(lootScale-rows.reduce((sum,[,w])=>sum+w,0))}</strong></div>
    </div><button class="primary wide" data-close>Close</button>`)
}
function prizeSummary(gain,data){
  if(!gain)return ''
  const keys=Object.keys(gain.items).filter(k=>data.items[k].rarity>=3)
  if(!keys.length)return ''
  return keys.sort((a,b)=>data.items[b].rarity-data.items[a].rarity).map(id=>{
    const item=data.items[id],foe=data.actions[gain.id].foe
    return `<div class="prize tier${item.rarity}">
      ${icon(item.icon,42)}<div><small>${data.rarities[item.rarity]} · ${lootChance(foe.loot[id])} per kill</small>
      <b>${item.name}${gain.items[id]>1?' ×'+fmt(gain.items[id],false):''}</b></div></div>`
  }).join('')
}


// ui/classes.js


const sigils={
  pierce:'M3 21 20 4M12 5 21 3 19 12M4 13 10 7M11 20 17 14',
  rain:'M3 5 9 11 3 17M9 5 15 11 9 17M15 5 21 11 15 17',
  sunder:'M2 22 9 15M4 11 13 20M7 13 17 3 22 2 21 7 11 17',
  cyclone:'M5 6Q16 -3 22 11Q12 2 6 12ZM18 17Q7 27 2 13Q12 22 18 12Z',
  ember:'M12 2C14 9 23 10 19 18Q12 26 5 18Q2 12 8 8L9 13Q14 9 12 2ZM12 14 10 18 13 21 15 18Z',
  storm:'M12 2 4 14 12 13 9 23 21 8 13 9 16 2Z'
}
function emblem(job){
  return `<span class="emblem ${job.effect}"><svg width="26" height="26" viewBox="0 0 24 24" shape-rendering="crispEdges" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${sigils[job.effect]}"/></svg></span>`
}
function describe(job){
  return job.damage+'% damage'+(job.targets>1?' to each enemy':' to one enemy')+' · '+job.cooldown/1000+'s cooldown'
}
function classPicker(s,data){
  el('classes').innerHTML=`<div class="skillHead"><h1>Choose your class</h1></div>
    <p>Select a specialization to play. You can switch freely and keep your gear and levels.</p>
    <div class="roster">${Object.entries(data.classes).map(([key,role])=>`
      <section class="frame profession">
        <div class="classArt ${key}"><div><h2>${role.name}</h2><span>${role.style}</span></div></div>
        <div class="paths">${Object.entries(role.jobs).map(([id,job])=>{
          const active=key===s.role&&id===s.job
          return `<button data-role="${key}" data-job="${id}" title="${describe(job)}" aria-pressed="${active}">
            ${emblem(job)}<span><b>${job.name}</b><small>${job.ability} · ${job.damage}%</small></span>
            <span class="targetCount">${active?'Selected':job.targets===1?'Single':'AoE ×3'}</span>
          </button>`
        }).join('')}</div>
      </section>`).join('')}</div>
    <p>Specials cast automatically. Switching specialization restarts the current encounter.</p>
    ${s.role||s.zone?'<button data-page="back">Back to game</button>':''}`
}


// ui/inventory.js






let selected,slot,filter,query,sort
function resetInventory(){
  selected=null;slot='ranged';filter='all';query='';sort='default'
  el('searchBag').value=''
  el('orderBag').value=sort
}
function compatible(data,id){
  return Object.keys(data.slots).filter(k=>fits(data,id,k))
}
function summary(data,item){
  const weapon=item.weapon
  const prefix=weapon?weapon.min+'–'+weapon.max+' damage · '+(weapon.swing/1000).toFixed(1)+'s · ':''
  return prefix+Object.entries(item.stats||{}).map(([k,n])=>'+'+n+' '+data.attributes[k]).join(' · ')
}
function source(data,id){
  const item=data.items[id]
  if(item.starter)return 'Starter gear'
  const hunt=lootSource(data,id)
  if(!hunt)return item.description
  return data.zones[hunt.zone].name+' · '+hunt.foe.name+' · '+lootChance(hunt.foe.loot[id])+' per kill'
}
function changes(s,data,key,id){
  const before=data.items[s.equipped[key]],after=data.items[id]
  return Object.entries(data.attributes).map(([k,name])=>{
    const d=(after?.stats[k]||0)-(before?.stats[k]||0)
    return d?`<span class="${d>0?'plus':'minus'}">${d>0?'+':''}${d} ${name}</span>`:''
  }).join('')||'<small>No stat change</small>'
}
function tooltip(s,data,id){
  const item=data.items[id]
  const labels=[item.name,summary(data,item),source(data,id)]
  for(const key of compatible(data,id)){
    if(s.equipped[key]&&s.equipped[key]!==id)labels.push(data.slots[key]+' vs '+data.items[s.equipped[key]].name+' · '+changes(s,data,key,id).replace(/<[^>]+>/g,' '))
  }
  return labels.filter(Boolean).join('&#10;')
}
function itemHeading(data,item){
  return `<div class="itemHeader tier${item.rarity}"><div class="tile">${icon(item.icon,48)}</div>
    <div><h3>${item.name}</h3><small>${data.rarities[item.rarity]} · ${item.slot?data.slots[item.slot]||item.slot:'Material'}</small></div></div>`
}
function compareGear(s,data,id,key){
  if(s.equipped[key]===id)return '<div class="compare">'+data.slots[key]+' · Equipped</div>'
  const old=data.items[s.equipped[key]]
  return `<div class="compare"><div class="between"><b>${data.slots[key]}</b><small>${old?.name||'Empty'}</small></div>
    <div class="diff">${changes(s,data,key,id)}</div>
    <button class="primary wide" data-wear="${id}" data-where="${key}">${old?'Replace':'Equip'}${compatible(data,id).length>1?' · '+data.slots[key]:''}</button></div>`
}
function drawInventory(s,data){
  const owned=Object.keys(data.items).filter(k=>s.items[k])
  const entries=owned.filter(id=>{
    const item=data.items[id]
    return (filter==='all'||(filter==='gear')===!!item.slot)&&item.name.toLowerCase().includes(query)
  })
  if(sort==='name')entries.sort((a,b)=>data.items[a].name.localeCompare(data.items[b].name))
  if(sort==='quantity')entries.sort((a,b)=>s.items[b]-s.items[a])
  if(sort==='rarity')entries.sort((a,b)=>data.items[b].rarity-data.items[a].rarity)
  if(!entries.includes(selected))selected=entries.find(id=>data.items[id].slot)||entries[0]
  el('bagSize').textContent=owned.length+' stacks'
  el('bagCoins').innerHTML=coins(s.copper,s.options.compact,true)
  for(const button of document.querySelectorAll('[data-filter]'))button.setAttribute('aria-pressed',String(filter===button.dataset.filter))
  el('bagGrid').innerHTML=entries.map(id=>{
    const item=data.items[id]
    return `<button class="tile tier${item.rarity}" aria-label="${item.name}" title="${tooltip(s,data,id)}" data-item="${id}" aria-pressed="${selected===id}">${icon(item.icon,44)}<b>${fmt(s.items[id],s.options.compact)}</b></button>`
  }).join('')+'<div class="tile blank"></div>'.repeat(Math.max(0,24-entries.length))
  const item=data.items[selected]
  el('details').innerHTML=item?`${itemHeading(data,item)}
    <div class="between"><small>In inventory</small><b>${fmt(s.items[selected],false)}</b></div>
    ${item.slot?'<div class="diff">'+summary(data,item)+'</div>':''}
    <p>${source(data,selected)}</p>${item.starter?'<p>'+item.description+'</p>':''}
    ${compatible(data,selected).map(key=>compareGear(s,data,selected,key)).join('')}`:
    `<p>${owned.length?'No items match these filters.':'Your inventory is empty. Start a hunt or a route to collect items.'}</p>`
}
function slotTile(s,data,key){
  const id=s.equipped[key],item=data.items[id],label=data.slots[key]
  return `<button class="tile tier${item?.rarity||0}" aria-pressed="${slot===key}" data-slot="${key}" aria-label="${label}, ${item?.name||'empty'}"
    title="${label} · ${item?tooltip(s,data,id):'Empty'}">${item?icon(item.icon,39):gearIcon(key.replace(/[12]$/,''))}</button>`
}
function drawEquipment(s,data){
  const gear=attributes(s.equipped,data,s),stats=fightStats(null,s.xp.adventuring,gear)
  const id=s.equipped[slot],item=data.items[id]
  const row=keys=>keys.split(' ').map(key=>slotTile(s,data,key)).join('')
  el('className').textContent=data.classes[s.role]?.jobs[s.job].name||'Wayfarer'
  el('paperDoll').dataset.role=s.role||''
  el('paperDoll').innerHTML=`<div>${row('head shoulders chest hands legs feet')}</div>
    <div class="weapons">${row('main ranged off')}</div>
    <div>${row('neck back ring1 ring2 trinket1 trinket2')}</div>`
  el('combatRank').textContent='Level '+level(s.xp.adventuring,s.options.virtual)+' · Adventuring'
  el('worn').textContent=Object.values(s.equipped).filter(Boolean).length+' / '+Object.keys(data.slots).length+' equipped'
  el('bonuses').innerHTML=Object.entries(data.attributes).map(([k,label])=>`<div><small>${label}</small><b>+${gear[k]}</b></div>`).join('')+
    `<div><small>Health</small><b>${stats.health}</b></div><div><small>Base hit</small><b>${stats.min}–${stats.max}</b></div><div><small>Base DPS</small><b>${stats.dps.toFixed(2)}</b></div>`
  const choices=Object.keys(data.items).filter(k=>fits(data,k,slot))
  el('slotDetails').innerHTML=`<div class="between"><h2>${data.slots[slot]}</h2><small>${item?'Equipped':'Empty slot'}</small></div>
    ${item?itemHeading(data,item)+'<div class="diff">'+summary(data,item)+'</div><button class="wide" data-remove="'+slot+'">Unequip</button>':''}
    ${choices.filter(k=>k!==id).map(k=>{
      const other=data.items[k],where=Object.keys(s.equipped).find(key=>s.equipped[key]===k)
      return `<div class="option tier${other.rarity}">${icon(other.icon,34)}<div><b>${other.name}</b>
      ${s.items[k]?'<div class="diff">'+changes(s,data,slot,k)+'</div>':'<small>'+(where?'Equipped · '+data.slots[where]:source(data,k))+'</small>'}</div>
      ${s.items[k]?'<button class="primary" data-wear="'+k+'" data-where="'+slot+'">'+(item?'Swap':'Equip')+'</button>':''}</div>`
    }).join('')}`
}
function inventoryClick(button,game){
  const d=button.dataset
  if(d.filter)filter=d.filter
  else if(d.slot)slot=d.slot
  else if(d.item)selected=d.item
  else if(d.wear||d.remove){
    slot=d.where||d.remove
    if(game.equip(slot,d.wear||null))return d.wear?'Equipped '+data.items[d.wear].name:'Returned to inventory'
  }else return false
  return true
}
function inventoryFilter(field){
  if(field.id==='searchBag')query=field.value.trim().toLowerCase()
  if(field.id==='orderBag')sort=field.value
}


// systems/combat.js


function newHunt(size=1){
  return {enemyClock:0,injury:0,wounds:0,others:Array(size-1).fill(0),cooldown:0,respawn:0,time:0,dealt:0,taken:0,log:[]}
}
// A pack attacks together. Each living creature rolls its own hit and takes damage separately.
function strike(s,foe,stats,outgoing,ability){
  const h=s.hunt
  let amount=0,actual=0,targets=0,kills=0,kind='Miss'
  for(let i=0;i<=h.others.length;i++){
    const wound=i?h.others[i-1]:h.wounds
    if(wound===foe.health)continue
    if(outgoing && targets>=(ability?.targets||1))break
    targets++
    const hit=rollHit(s,stats,outgoing,ability?.damage)
    if(kind!=='Critical'&&(hit.amount||!amount))kind=hit.kind
    amount+=hit.amount
    if(outgoing){
      const dealt=Math.min(hit.amount,foe.health-wound)
      actual+=dealt
      if(i)h.others[i-1]+=dealt
      else h.wounds+=dealt
      if(wound+dealt===foe.health)kills++
    }else{
      // Hunts remain safe through this phase.
      const taken=Math.min(hit.amount,Math.max(0,stats.health-1-h.injury))
      actual+=taken
      h.injury+=taken
    }
  }
  if(outgoing)h.dealt+=actual
  else h.taken+=actual
  h.log.unshift({at:h.time,outgoing,kind,amount,actual,kill:kills>0,kills,targets,special:!!ability})
  if(h.log.length>6)h.log.pop()
  return kills
}
function passTime(h,ms){
  h.time+=ms
  h.cooldown=Math.max(0,h.cooldown-ms)
}

// Jump from event to event on long catch-ups. Player strikes resolve first on ties.
function advanceHunt(s,action,ms,gear){
  const h=s.hunt,foe=action.foe,xp=rewards(action).xp
  let count=0,stats=fightStats(foe,s.xp[action.skill],gear)
  while(ms>0){
    if(h.respawn){
      const step=Math.min(ms,h.respawn)
      ms-=step;passTime(h,step);h.respawn-=step
      if(!h.respawn){h.injury=h.wounds=0;h.others.fill(0)}
      continue
    }
    const step=Math.min(ms,stats.swing-s.elapsed,foe.swing-h.enemyClock)
    ms-=step;passTime(h,step);s.elapsed+=step;h.enemyClock+=step
    if(s.elapsed===stats.swing){
      s.elapsed=0
      const cast=h.cooldown===0?gear.job:null
      const kills=strike(s,foe,stats,true,cast)
      if(cast)h.cooldown=cast.cooldown
      if(kills){
        count+=kills
        stats=fightStats(foe,s.xp[action.skill]+xp*count,gear)
        if(h.wounds===foe.health && h.others.every(n=>n===foe.health)){
          h.enemyClock=0
          h.respawn=balance.respawn
          continue
        }
      }
    }
    if(h.enemyClock===foe.swing){
      h.enemyClock=0
      strike(s,foe,stats,false,null)
    }
  }
  return count
}

// Sample the real rotation on an isolated copy with fixed XP and seed.
// Cache by relevant attributes so the preview never changes a live roll.
const simulations=new Map()
function killPeriod(action,xp,gear,size){
  if(!action.foe||(!gear.job&&size===1))return duration(action,xp,gear)
  const {min,max,swing,crit}=fightStats(action.foe,xp,gear)
  const key=[action.zone,action.foe.art,gear.job?.effect,size,min,max,swing,crit].join('/')
  if(!simulations.has(key)){
    const sample={hunt:newHunt(size),elapsed:0,roll:1234,xp:{[action.skill]:xp}}
    const time=900000
    const kills=advanceHunt(sample,{...action,xp:0},time,gear)
    simulations.set(key,time/Math.max(1,kills))
  }
  return simulations.get(key)
}


// ui/hud.js





function drawHud(s,data,skill){
  const n=v=>fmt(v,s.options.compact)
  const xp=s.xp[skill],{rank,goal,ratio}=xpProgress(xp,s.options.virtual)
  el('hudIcon').innerHTML=icon(data.skills[skill].icon,31)
  el('hudSkill').textContent=data.skills[skill].name
  el('hudXP').textContent=n(xp)+(goal?' / '+n(goal):'')+' XP'
  el('rank').textContent=rank
  el('rank').title='Level '+rank
  el('rank').style.setProperty('--arc',ratio*360+'deg')
  bar('hudFill',ratio)
  const a=data.actions[s.active]
  el('zone').textContent=a&&!a.foe?data.region:s.zone?data.zones[s.zone].name:data.region
  if(!a || !s.running){
    el('rates').textContent=a?'Activity paused':'No active training'
    return
  }
  const count=Math.floor(3600000/killPeriod(a,s.xp[a.skill],attributes(s.equipped,data,s),s.size))
  const rate=rewards(a,count)
  el('rates').innerHTML=`<span>${icon('star',18)}+${n(rate.xp)} XP/h</span>
    <span>${coins(rate.copper,s.options.compact)} /h</span>`+
    Object.entries(rate.items).map(([id,q])=>`<span title="${data.items[id].name}">${icon(data.items[id].icon,19)}+${n(q)}/h</span>`).join('')
}

function lootLog(history,data,finds) {
  const events=history.filter(r=>data.actions[r.id].foe)
  const highlights=finds.map(id=>`<div class="between">${lootLabel(data,id)}<small>${lootSource(data,id)?.foe.name||''}</small></div>`).join('')
  modal('Loot history',`<p>Last 12 Rare or better drops</p>
    <div class="lootSheet">${highlights||'<small>Your first rare find will appear here.</small>'}</div>
    <p>Recent hunts this session</p>`+
    (events.length?events.map(r=>`<div class="item"><small>${r.time}</small>
    ${Object.entries(r.items).map(([id,q])=>lootLabel(data,id,q)).join(' ')}
    <strong>${coins(r.copper)}</strong></div>`).join(''):'<p>No kills recorded yet.</p>'))
}


// core/events.js
function createBus() {
  const handlers=new Map()
  return {
    on(event,fn) {
      if(!handlers.has(event)) handlers.set(event,new Set())
      const set=handlers.get(event)
      set.add(fn)
      return ()=>set.delete(fn)
    },
    emit(event,detail) {
      for(const fn of handlers.get(event) || []) fn(detail)
    }
  }
}


// systems/equipment.js


// Swaps are atomic. Carry the fraction of an attack forward, rounded down to a game tick.
function swapGear(s,data,slot,id){
  if(!Object.hasOwn(data.slots,slot))return false
  const old=s.equipped[slot]
  if(id===old || (id!==null && (!fits(data,id,slot)||!s.items[id])))return false
  const a=data.actions[s.active]
  const period=()=>fightStats(a.foe,s.xp[a.skill],attributes(s.equipped,data,s)).swing
  const before=a?.foe?period():0
  if(old)s.items[old]++
  if(id)s.items[id]--
  s.equipped[slot]=id
  if(before)s.elapsed=Math.floor(s.elapsed*period()/(before*balance.tick))*balance.tick
  if(before)s.hunt.injury=Math.min(s.hunt.injury,fightStats(a.foe,s.xp[a.skill],attributes(s.equipped,data,s)).health-1)
  return true
}


// core/tick.js


// Integer elapsed milliseconds are retained even between saves. For deterministic
// activities, consume a whole batch of fixed ticks without running a loop per tick.
function consumeTicks(state,ms) {
  const elapsed=state.remainder+Math.max(0,Math.floor(ms))
  const ticks=Math.floor(elapsed/balance.tick)
  state.remainder=elapsed%balance.tick
  return ticks
}


// core/game.js





function createGame(state,data,bus) {
  let gear=attributes(state.equipped,data,state)
  function equip(slot,id){
    if(!swapGear(state,data,slot,id))return false
    gear=attributes(state.equipped,data,state)
    bus.emit('change',state.active)
    return true
  }
  function choose(id) {
    if(id!==null && !Object.hasOwn(data.actions,id)) throw Error('Unknown activity.')
    const hunt=data.actions[id]
    if(hunt?.foe){
      if(level(state.xp[hunt.skill])<hunt.foe.level)return false
      state.zone=hunt.zone
      state.target=id
    }
    if(id!==state.active) {
      state.hunt=newHunt(state.size)
      state.active=id
      state.elapsed=state.remainder=0
    }
    state.running=id!==null
    bus.emit('change',id)
  }
  function specialize(role,job,size){
    if(!Object.hasOwn(data.classes,role)||!Object.hasOwn(data.classes[role].jobs,job))return false
    if(![1,3].includes(size))return false
    if(role===state.role && job===state.job && size===state.size)return true
    Object.assign(state,{role,job,size})
    gear=attributes(state.equipped,data,state)
    state.hunt=newHunt(size)
    if(data.actions[state.active]?.foe)state.elapsed=state.remainder=0
    bus.emit('change',state.active)
    return true
  }
  function pause() {
    state.running=false
    bus.emit('change',state.active)
  }
  function advance(ms) {
    if(!state.running) return null
    const action=data.actions[state.active]
    const key=action.skill
    const msFixed=consumeTicks(state,ms)*balance.tick
    if(!msFixed)return null
    let count
    if(action.foe)count=advanceHunt(state,action,msFixed,gear)
    else {
      const period=duration(action)
      state.elapsed+=msFixed
      count=Math.floor(state.elapsed/period)
      state.elapsed%=period
    }
    if(!count)return null
    const pay=rewards(action,count)
    const before=level(state.xp[key],state.options.virtual)
    pay.xp=Math.min(pay.xp,balance.xpLimit-state.xp[key])
    state.xp[key]+=pay.xp
    state.copper+=pay.copper
    state.counts[state.active]+=count
    if(action.foe)rollLoot(state,action.foe,count,pay.items,data)
    for(const [id,n] of Object.entries(pay.items)) state.items[id]+=n
    const after=level(state.xp[key],state.options.virtual)
    const result={...pay,count,id:state.active,before,after}
    bus.emit('reward',result)
    if(after>before) bus.emit('level',{skill:key,rank:after})
    return result
  }
  return {choose,pause,advance,equip,specialize}
}


// core/save.js



const SAVE_KEY='ithra.wayfinding'
const VERSION=8
function emptyTable(source) {
  return Object.fromEntries(Object.keys(source).map(k=>[k,0]))
}
function emptySlots(data){
  return Object.fromEntries(Object.keys(data.slots).map(k=>[k,null]))
}
function startingItems(data){
  const items=emptyTable(data.items)
  for(const [id,item] of Object.entries(data.items)){
    if(item.starter)items[id]=1
  }
  return items
}
function fresh(data,now=Date.now()) {
  return {version:VERSION,role:null,job:null,size:1,hunt:newHunt(),roll:now>>>0,lootRoll:(now^0xa5bc9387)>>>0,finds:[],zone:null,target:null,savedAt:now,active:null,running:false,elapsed:0,remainder:0,
    xp:emptyTable(data.skills),items:startingItems(data),equipped:emptySlots(data),counts:emptyTable(data.actions),copper:0,
    options:{theme:'midnight',compact:true,autosave:balance.autosave,cap:balance.defaultCap,
      virtual:false,confirmSell:true}}
}
// v1 was the prototype save schema with a wallet rather than a copper field.
const migrations={
  1: old=>({...old,version:2,copper:old.wallet,remainder:0}),
  2: old=>({...old,version:3,zone:null}),
  3: (old,data)=>({...old,version:4,equipped:emptySlots(data),items:{...startingItems(data),...old.items}}),
  4: (old,data)=>{
    const hunt=newHunt(),a=data.actions[old.active]
    let elapsed=old.elapsed
    if(a?.foe){
      const gear=attributes(old.equipped,data)
      const power=Math.min(12,6+Math.floor((level(old.xp.adventuring)-1)/2))+gear.agility
      guard(number(elapsed)<Math.ceil(a.foe.health/power)*1600 && elapsed%balance.tick===0)
      hunt.wounds=power*Math.floor(elapsed/1600)
      hunt.enemyClock=elapsed%a.foe.swing
      elapsed=Math.floor((elapsed%1600)*gear.weapon.swing/1600/balance.tick)*balance.tick
    }
    return {...old,version:5,hunt,elapsed,roll:old.savedAt>>>0}
  },
  5: old=>({...old,version:6,role:null,job:null,size:1,
    hunt:{...old.hunt,others:[],cooldown:0,log:(old.hunt?.log||[]).map(e=>({...e,kills:+e.kill,targets:1,special:false}))}}),
  6: old=>({...old,version:7,target:old.zone}),
  7: old=>({...old,version:8,lootRoll:(old.savedAt^0xa5bc9387)>>>0,finds:[]})
}
function guard(ok) {
  if(!ok) throw Error('Invalid or incompatible save. Your current progress was not replaced.')
}
function number(n,max=balance.xpLimit) {
  guard(Number.isSafeInteger(n) && n>=0 && n<=max)
  return n
}
function restore(raw,data) {
  let v=JSON.parse(raw)
  guard(v && Number.isInteger(v.version) && v.version>=1 && v.version<=VERSION)
  while(v.version<VERSION) v=migrations[v.version](v,data)
  const clean=fresh(data,number(v.savedAt,Number.MAX_SAFE_INTEGER))
  guard(v.active===null || (typeof v.active==='string' && Object.hasOwn(data.actions,v.active)))
  guard(typeof v.running==='boolean' && (!v.running || v.active!==null))
  guard(v.size===1||v.size===3)
  if(v.role===null)guard(v.job===null && v.size===1)
  else guard(typeof v.role==='string' && typeof v.job==='string' &&
    Object.hasOwn(data.classes,v.role) && Object.hasOwn(data.classes[v.role].jobs,v.job))
  Object.assign(clean,{role:v.role,job:v.job,size:v.size,hunt:newHunt(v.size)})
  clean.active=v.active
  clean.running=v.running
  guard(v.zone===null || (typeof v.zone==='string' && Object.hasOwn(data.zones,v.zone)))
  clean.zone=v.zone
  guard(v.zone===null ? v.target===null : typeof v.target==='string' && data.actions[v.target]?.zone===v.zone)
  clean.target=v.target
  guard(v.equipped && typeof v.equipped==='object' && !Array.isArray(v.equipped))
  const worn=new Set()
  for(const [slot,id] of Object.entries(v.equipped)){
    guard(Object.hasOwn(data.slots,slot))
    if(id===null)continue
    guard(typeof id==='string' && fits(data,id,slot))
    clean.equipped[slot]=id
    worn.add(id)
  }
  const action=data.actions[v.active]
  guard(!action?.zone || v.active===v.target)
  clean.roll=number(v.roll,4294967295)
  clean.lootRoll=number(v.lootRoll,4294967295)
  guard(Array.isArray(v.finds)&&v.finds.length<=12)
  clean.finds=v.finds.map(id=>{
    guard(typeof id==='string' && Object.hasOwn(data.items,id) && data.items[id].rarity>=3)
    return id
  })
  const stats=fightStats(action?.foe,number(v.xp?.adventuring??0),attributes(clean.equipped,data,clean))
  clean.elapsed=number(v.elapsed,action?.foe?stats.swing-1:action?duration(action)-1:0)
  if(action?.foe)clean.hunt=restoreHunt(v.hunt,action.foe,stats,clean.size,data.classes[v.role]?.jobs[v.job])
  guard(clean.elapsed%balance.tick===0)
  clean.remainder=number(v.remainder,v.active ? balance.tick-1 : 0)
  clean.copper=number(v.copper)
  for(const field of ['xp','items','counts']) {
    guard(v[field] && typeof v[field]==='object' && !Array.isArray(v[field]))
    for(const k of Object.keys(v[field])) {
      guard(Object.hasOwn(clean[field],k))
      clean[field][k]=number(v[field][k])
    }
  }
  for(const [id,item] of Object.entries(data.items)){
    if(item.starter)guard(clean.items[id]+Number(worn.has(id))<=1)
  }
  if(clean.target)guard(level(clean.xp.adventuring)>=data.actions[clean.target].foe.level)
  const opts=v.options
  guard(opts && ['midnight','parchment'].includes(opts.theme) && balance.saveChoices.includes(opts.autosave))
  number(opts.cap,balance.capLimit)
  for(const k of ['compact','virtual','confirmSell']) guard(typeof opts[k]==='boolean')
  for(const k of Object.keys(clean.options)) clean.options[k]=opts[k]
  return clean
}
function restoreHunt(value,foe,stats,size,job){
  guard(value && Array.isArray(value.log) && value.log.length<=6)
  const h=newHunt()
  for(const k of ['time','dealt','taken'])h[k]=number(value[k])
  h.enemyClock=number(value.enemyClock,foe.swing-1)
  h.injury=number(value.injury,stats.health-1)
  h.wounds=number(value.wounds,foe.health)
  h.respawn=number(value.respawn,balance.respawn)
  guard(Array.isArray(value.others) && value.others.length===size-1)
  h.others=value.others.map(n=>number(n,foe.health))
  h.cooldown=number(value.cooldown,job?.cooldown||0)
  guard(h.cooldown%balance.tick===0)
  guard((h.wounds===foe.health && h.others.every(n=>n===foe.health))===(h.respawn>0))
  guard(h.enemyClock%balance.tick===0 && h.respawn%balance.tick===0)
  h.log=value.log.map(({at,outgoing,kind,amount,actual,kill,kills,targets,special})=>{
    guard(typeof outgoing==='boolean' && typeof kill==='boolean')
    guard(['Hit','Critical','Miss','Dodge'].includes(kind))
    guard(typeof special==='boolean' && (!special || (job && outgoing)) && targets>=1)
    return {kills:number(kills,size),targets:number(targets,size),special,at:number(at,h.time),outgoing,kind,amount:number(amount),actual:number(actual,amount),kill}
  })
  return h
}
function encodeSave(state) {
  const bytes=new TextEncoder().encode(JSON.stringify(state))
  let text=''
  for(const byte of bytes) text+=String.fromCharCode(byte)
  return btoa(text)
}
function decodeSave(code,data) {
  try {
    guard(code.length<2000000)
    const text=atob(code.trim())
    const bytes=Uint8Array.from(text,c=>c.charCodeAt(0))
    return restore(new TextDecoder().decode(bytes),data)
  } catch {
    throw Error('This save code is invalid or from a different version.')
  }
}


// systems/offline.js
// Called only on load, import, wake or return to a hidden tab.
// Always consume the timestamp, even if the player reached the cap.
function catchUp(state,now,advance) {
  const away=Math.max(0,now-state.savedAt)
  const applied=Math.min(away,state.options.cap*3600000)
  state.savedAt=now
  if(!state.running) return null
  const gain=advance(applied)
  return {away,applied,gain}
}


// ui/adventure.js




const cycles=a=>Math.floor(3600000/duration(a))
function routeCards(data) {
  return Object.entries(data.actions).filter(([,a])=>!a.foe).map(([id,a])=>`
    <article class="frame route" id="card-${id}">
      <div class="scene" style="background-image:url(art/${a.icon}.png)">
        <span class="timing">${icon('clock',15)} ${duration(a)/1000}s</span>
      </div>
      <div class="routeContent">
        <h3>${a.name}</h3><p>${a.description}</p>
        <div class="rewards" id="pay-${id}"></div>
        <button data-route="${id}" id="btn-${id}" class="primary">Start</button>
      </div>
    </article>`).join('')
}
function updateTimer(s,data) {
  const a=data.actions[s.active]
  if(a?.foe){
    const speed=fightStats(a.foe,s.xp[a.skill],attributes(s.equipped,data,s)).swing
    el('timer').textContent=s.hunt.respawn?'Defeated':((speed-s.elapsed)/1000).toFixed(1)+'s'
    bar('progress',s.elapsed/speed)
    return
  }
  const period=a?duration(a):1
  el('timer').textContent=a?((period-s.elapsed)/1000).toFixed(1)+'s':''
  bar('progress',a?s.elapsed/period:0)
  if(a&&!a.foe) el('btn-'+s.active).style.setProperty('--fill',100*s.elapsed/period+'%')
}
function showAdventure(s,data,history,hourly=false) {
  const a=data.actions[s.active], compact=s.options.compact
  const key=Object.keys(data.skills)[0], total=s.xp[key]
  const {rank,goal,ratio}=xpProgress(total,s.options.virtual)
  const limit=s.options.virtual?balance.virtualMax:balance.maxLevel
  el('wallet').innerHTML=coins(s.copper,compact,true)
  el('level').innerHTML=rank+' <em>/ '+limit+'</em>'
  el('levelNav').textContent=rank+' / '+limit
  el('xp').textContent=fmt(total,compact)+(goal?' / '+fmt(goal,compact):'')+' XP'
  el('xp').title=fmt(total,false)+' total XP'
  el('percent').textContent=Math.floor(100*ratio)+'%'
  el('needed').textContent=goal?fmt(goal-total,compact):'Max'
  el('rate').textContent=a&&!a.foe&&s.running?fmt(rewards(a,cycles(a)).xp,compact):'0'
  bar('levelBar',ratio)
  el('current').textContent=a?(s.running?'':'Paused · ')+a.name:'Idle'
  el('pause').hidden=!a
  el('pause').innerHTML=icon(s.running?'pause':'play',16)
  el('pause').title=s.running?'Pause activity':'Resume activity'
  el('pause').setAttribute('aria-label',el('pause').title)
  updateTimer(s,data)
  for(const [id,route] of Object.entries(data.actions)){
    if(route.foe)continue
    const selected=id===s.active,active=selected&&s.running
    const pay=rewards(route,hourly?cycles(route):1)
    el('card-'+id).classList.toggle('selected',active)
    const b=el('btn-'+id)
    const label=active?'Pause':selected?'Resume':'Start'
    if(b.dataset.label!==label){
      b.dataset.label=label
      b.innerHTML=icon(active?'pause':'play',14)+label
    }
    el('pay-'+id).innerHTML=`<span class="xp">${icon('star',19)}+${fmt(pay.xp,compact)} XP</span>
      ${coins(pay.copper,compact)}
      ${Object.entries(pay.items).map(([k,n])=>`<span class="drop" title="${data.items[k].description}">${icon(data.items[k].icon,19)}${fmt(n,compact)} ${data.items[k].name}${n>1?'s':''}</span>`).join('')}`
  }
  const recent=el('recent'),top=recent.scrollTop
  recent.innerHTML=history.length?history.map(r=>`<div class="entry"><time>${r.time}</time><span>${data.actions[r.id].name} ${r.count>1?'×'+fmt(r.count,compact):''}</span><b>+${fmt(r.xp,compact)} XP</b>${coins(r.copper,compact)}</div>`).join(''):
    `<div class="empty">${icon('book',26)}<span>${s.running?'Your first results will appear here.':'Start a route to record your rewards.'}</span></div>`
  if(top)recent.scrollTop=top
}
function welcome(result,data) {
  const {away,applied,gain}=result
  const drops=Object.entries(gain?.items||{}).filter(([id])=>data.items[id].rarity<3).map(([k,n])=>`<div class="item">${icon(data.items[k].icon)}${data.items[k].name}<strong>+${fmt(n,false)}</strong></div>`).join('')
  modal('Welcome back',`<p>You were away for ${timeText(away)}. ${applied<away?'Offline time credited: '+timeText(applied)+'.':''}</p>
    ${gain && data.actions[gain.id].foe?'<p>'+data.actions[gain.id].foe.name+' · '+fmt(gain.count,false)+' defeated</p>':''}
    ${prizeSummary(gain,data)}
    <div class="summary"><div class="between">Experience <b>+${fmt(gain?.xp||0,false)} XP</b></div>
    <div class="between">Coin ${coins(gain?.copper||0,false,true)}</div>
    ${drops||'<p>No items gained.</p>'}</div>
    ${gain && gain.after>gain.before?'<p>Level '+gain.before+' → '+gain.after+'</p>':''}
    <button class="primary wide" data-close>Continue</button>`)
}


// ui/pages.js




function navigation(data) {
  function skill(id,page,label){
    const {name,icon:key}=data.skills[id]
    return `<button title="${name}" aria-label="${name}" data-page="${page}">${icon(key,29)}<span class="navLabel">${name}</span><small id="${label}"></small></button>`
  }
  return skill('adventuring','hunts','huntNav')+skill('wayfinding','home','levelNav')+
    `<button id="zones" title="Hunting zones" aria-label="Hunting zones">${icon('pin',23)}<span class="navLabel">Hunting zones</span></button>
    <div class="more"><button data-page="classes">${icon('helm')} Class</button><button id="saveMobile">${icon('save')} Save game</button><button data-page="inventory">${icon('bag')} Inventory</button><button data-page="equipment">${icon('gear-vest')} Equipment</button>
    <button data-page="journal">${icon('book')} Journal</button>
    <button data-command="guide">${icon('scroll')} Guide</button>
    <button data-page="settings">${icon('gear')} Settings</button></div>`
}
function pageTitle(name){
  return `<div class="between"><h1>${name}</h1><button class="square" data-page="back" aria-label="Close">${icon('x')}</button></div>`
}
function journal(s,data) {
  const n=v=>fmt(v,s.options.compact)
  function milestones(id,skill){
    const targets=[2,5,10,25,50,75,balance.maxLevel,...(s.options.virtual?[balance.virtualMax]:[])]
    return `<div><h2>${icon(skill.icon,24)}${skill.name}</h2><div class="panel records">${targets.map(rank=>{
      const goal=curve[rank],done=s.xp[id]>=goal
      return `<div class="milestone" title="${fmt(goal,false)} XP"><div class="between">Level ${rank}
      <strong>${done?'Reached':n(s.xp[id])+' / '+n(goal)+' XP'}</strong></div>
      <div class="track"><i style="width:${Math.min(100,s.xp[id]/goal*100)}%"></i></div></div>`
    }).join('')}</div></div>`
  }
  el('journal').innerHTML=pageTitle('Journal')+`<div class="pages"><div><h2>${icon('book',24)}Activities</h2>
    <div class="panel records">${Object.entries(data.actions).map(([id,a])=>`<div class="item">${a.foe?'<img class="pixel" width="30" alt="" src="art/'+a.foe.art+'.png">':icon(a.icon)}${a.name}<strong>${n(s.counts[id])}</strong></div>`).join('')}
    <div class="item">${icon('bag')}Coin<strong>${coins(s.copper,s.options.compact,true)}</strong></div></div></div>
    ${Object.entries(data.skills).map(([id,skill])=>milestones(id,skill)).join('')}</div>`
}
function settings(s) {
  function select(key,label,options) {
    return `<label class="between">${label}<select data-option="${key}">${options.map(([value,name])=>
      `<option value="${value}" ${value===s.options[key]?'selected':''}>${name}</option>`).join('')}</select></label>`
  }
  function toggle(key,label) {
    return `<label class="between">${label}<input type="checkbox" data-option="${key}" ${s.options[key]?'checked':''}></label>`
  }
  el('settings').innerHTML=`${pageTitle('Settings')}
   <div class="sectionTitle"><h2>Preferences</h2><i></i></div><div class="panel preferences">
   ${select('theme','Theme',[['midnight','Midnight'],['parchment','Parchment']])}
   ${toggle('compact','Compact numbers')}
   ${toggle('virtual','Show virtual levels through '+balance.virtualMax)}
   ${select('autosave','Autosave interval',balance.saveChoices.map(n=>[n,n+' seconds']))}
   ${select('cap','Offline cap',Array.from({length:balance.capLimit+1},(_,n)=>[n,n?n+(n===1?' hour':' hours'):'Off']))}
   </div>
   <div class="sectionTitle"><h2>Save management</h2><i></i></div>
   <div class="panel preferences"><p>Progress stays in this browser. Export a save before moving the folder, changing browsers or switching to a hosted copy.</p>
   <div class="buttons"><button data-command="export">Export save</button><button data-command="import">Import save</button>
   <button class="danger" data-command="reset">Hard reset</button></div></div>`
}
function exportBox(code) {
  modal('Export save','<p>Keep this Base64 code somewhere safe.</p><textarea id="code" aria-label="Save code" readonly></textarea><button class="primary wide" data-command="copy">Copy code</button>')
  el('code').value=code
  el('code').select()
}
function importBox() {
  modal('Import save','<p>Paste a Base64 save. A valid import replaces your current progress and preferences.</p><textarea id="code" aria-label="Save code" placeholder="Paste code here"></textarea><p id="issue" role="alert"></p><button class="primary wide" data-command="apply">Replace current save</button>')
  el('code').focus()
}
function resetBox() {
  modal('Reset all progress?','<p>All levels, rewards and settings for this game will be erased. Type RESET to confirm.</p><input id="confirm" aria-label="Type RESET" autocomplete="off"><p id="issue" role="alert"></p><button class="danger wide" data-command="erase">Erase this save</button>')
  el('confirm').focus()
}


// ui/hunts.js





let choosing=false,huntView='',previewZone=null
function selectMap(value,zone=null){choosing=value;previewZone=zone;huntView=''}
const seconds=ms=>(ms/1000).toFixed(1)+'s'
function huntRewards(action,data) {
  const reward=rewards(action)
  return `<div class="rewards"><span class="xp">${icon('star',18)}+${reward.xp} XP</span>
    ${coins(reward.copper)}${Object.entries(reward.items).map(([id,n])=>
    `<span title="${data.items[id].description}">${icon(data.items[id].icon,21)}${n} ${data.items[id].name}</span>`).join('')}</div>`
}
function zonePicker(s,data){
  const rank=xpProgress(s.xp.adventuring).rank
  const selected=previewZone||s.zone||Object.keys(data.zones)[0]
  const z=data.zones[selected]
  const entries=Object.entries(data.zones).map(([id,area])=>{
    const locked=rank<area.range[0]
    return `<button data-preview="${id}" aria-pressed="${selected===id}" class="${locked?'gated':''}">
      <img class="pixel" alt="" src="art/${area.art}.png">
      <span>${area.name}<small>Lv. ${area.range.join('–')}</small></span>
      ${locked?icon('lock',17):s.active&&data.actions[s.active].zone===id&&s.running?icon('play',15):''}
    </button>`
  }).join('')
  const hunts=Object.entries(data.actions).filter(([,a])=>a.zone===selected)
  const rows=hunts.map(([id,a])=>{
    const f=a.foe,locked=rank<f.level,here=s.active===id&&s.running
    const [best,weight]=Object.entries(f.loot).sort(([a],[b])=>data.items[b].rarity-data.items[a].rarity)[0]
    const drop=data.items[best]
    const estimate=locked?'':' · ~'+seconds(killPeriod(a,s.xp.adventuring,attributes(s.equipped,data,s),s.size))+' / kill'
    const award=`<button class="award tier${drop.rarity}" data-loot="${id}" aria-label="Loot table for ${f.name}">
      <span>Loot table</span>${icon(drop.icon,21)}${drop.name} · ${lootChance(weight)}</button>`
    return `<div class="quarry">
      <img class="pixel" alt="" src="art/${f.art}.png">
      <div><b>${f.name}</b> <small>Lv. ${f.level} · ${f.health} HP${estimate}</small>
      ${huntRewards(a,data)}${award}</div>
      <button class="primary" data-hunt="${id}" ${locked?'disabled':''} aria-label="${locked?f.name+' unlocks at level '+f.level:here?'Return to hunt':a.name}">
       ${locked?icon('lock',16)+' Lv. '+f.level:here?'Return to hunt':icon('play',14)+' Hunt'}</button>
    </div>`
  }).join('')
  return `<div class="picker">
    <div class="skillHead"><h1>${s.zone?'Hunting grounds':'Choose your starting zone'}</h1></div>
    <p>Adventuring level ${rank} · Select a zone to preview its hunts and rewards.</p>
    <div class="atlas">
      <div class="regions frame">${entries}</div>
      <article class="frame regionView">
        <div class="vista" style="background-image:url(art/${z.art}.png)">
          ${hunts.map(([,a])=>`<img class="pixel" alt="" src="art/${a.foe.art}.png">`).join('')}
          <h2>${z.name}</h2>
        </div>
        <p>${z.description}</p>
        ${rows}
      </article>
    </div>
    <p id="switchInfo"></p>
    ${s.zone?'<button id="returnFight">Back to '+data.zones[s.zone].name+'</button>':''}</div>`
}
function meter(id,label,cls){
  return `<div class="track ${cls}" role="progressbar" aria-label="${label}" aria-valuemin="0" aria-valuemax="100">
    <i id="${id}"></i></div>`
}
function combatant(id,name,art,attack,extra,link,size=1,scene=''){
  return `<section class="frame fighter" id="${id}Box">
    <div class="portraitArt ${art}" style="${scene}" role="img" aria-label="${name}">
      ${id==='enemy'?Array.from({length:size},(_,i)=>`<span id="mob${i}" class="creature mob${i}"></span>`).join(''):''}
      <div class="castFX" aria-hidden="true"><i></i><i></i><i></i></div>
      <div class="between"><h2>${name}</h2><b id="${id}Level"></b></div></div>
    <div class="fighterBody">
      <div class="healthGroup">${Array.from({length:size},(_,i)=>{
        const key=id+(i||'')
        return `<div class="hp">${meter(key+'Life',name+' '+(i+1)+' health','redBar')}<strong id="${key}HP"></strong></div>`
      }).join('')}</div>
      <div class="between attackLabel"><b>${attack}</b><span id="${id}Speed"></span></div>
      ${meter(id+'Swing',name+' attack','blueBar')}
      ${extra}
      ${link}
    </div>
  </section>`
}
function battlefield(s,data){
  const z=data.zones[s.zone],a=data.actions[s.target],f=a.foe
  const role=data.classes[s.role],job=role?.jobs[s.job]
  const hero=combatant('player',job?.name||'Wayfarer',s.role||'hunter',role?.attack||'Bow shot',`
    <div class="details">
      <div class="between">Damage <b id="damage"></b></div>
      <div class="between">Critical chance <b id="crit"></b></div>
      <div class="between">Damage reduction <b id="resist"></b></div>
      ${job?`<button class="special" title="${describe(job)}" data-page="classes">${emblem(job)}<span>${job.ability}<small id="cooldown"></small></span></button>`:'<button data-page="classes">Choose class</button>'}
    </div>`,`<button data-page="equipment">${icon('gear-vest')} Equipment</button>`)
  const enemy=combatant('enemy',f.name+(s.size>1?' ×3':''),'land'+(s.size===3?' pack':''),f.attack,`
    <div class="details">
      <div class="between">Damage <b>${f.min}–${f.max}</b></div>
      <div class="between">Total kills <b id="huntCount"></b></div>
      <button class="inspectLoot" data-loot="${s.target}">${icon('bag',18)} Loot table</button>
      ${huntRewards(a,data)}
      <div class="switch encounter" aria-label="Group size" title="Changing size restarts this encounter">
        <button data-size="1" aria-pressed="${s.size===1}">Solo</button>
        <button data-size="3" aria-pressed="${s.size===3}">Pack ×3</button>
      </div>
    </div>`,`<button data-page="inventory">${icon('bag')} Inventory</button>`,s.size,`--setting:url(art/${z.art}.png);--creature:url(art/${f.art}.png)`)
  return `<div class="fight" data-fx="${job?.effect||''}">
    <div class="skillHead"><h1>${z.name}</h1></div>
    <div class="duel">${hero}
      <section class="frame results">
        <h2>Combat</h2>
        <div class="numbers">
          <div><small>Damage dealt</small><strong id="hitFoe"></strong><b id="dealtDps"></b></div>
          <div><small>Damage taken</small><strong id="hitPlayer"></strong><b id="takenDps"></b></div>
        </div>
        <div class="between logTitle"><h3>Combat log</h3><span id="huntStatus"></span></div>
        <div id="combatLog"></div>
        <div class="between killEstimate">Avg. kill time <b id="killTime"></b></div>
      </section>
      ${enemy}
    </div>
    <div class="dock">
      <button id="map">${icon('pin',21)}Change zone</button>
      <button id="fightToggle" class="primary"></button>
      <button data-command="log">${icon('scroll',22)} Loot history</button>
    </div>
  </div>`
}
let lastHit=null
const duelKey=s=>[s.target,s.job,s.size].join('/')
function renderHunts(s,data,visible){
  const {rank}=xpProgress(s.xp.adventuring,s.options.virtual)
  el('huntNav').textContent=rank+' / '+(s.options.virtual?balance.virtualMax:balance.maxLevel)
  if(!visible)return
  const picker=choosing||!s.zone,gear=attributes(s.equipped,data,s)
  const view=picker?['pick',s.active,s.running,rank,gear.agility,gear.weapon.swing,duelKey(s)].join('/'):duelKey(s)
  if(view!==huntView){
    el('hunts').innerHTML=picker?zonePicker(s,data):battlefield(s,data)
    huntView=view
    lastHit=null
  }
  if(picker){
    el('switchInfo').textContent=s.running?'Active now: '+data.actions[s.active].name+'. Switching activities resets the current timer.':''
    return
  }
  const a=data.actions[s.target],xp=s.xp.adventuring,stats=fightStats(a.foe,xp,gear)
  const running=s.active===s.target&&s.running
  el('playerLevel').textContent='Lv. '+rank
  el('enemyLevel').textContent='Lv. '+a.foe.level
  el('damage').textContent=stats.min+'–'+stats.max
  el('crit').textContent=+(stats.crit*100).toFixed(1)+'%'
  el('resist').textContent=+(stats.reduction*100).toFixed(1)+'%'
  el('killTime').textContent=seconds(killPeriod(a,xp,gear,s.size))
  el('fightToggle').classList.toggle('stop',running)
  el('fightToggle').innerHTML=icon(running?'pause':'play',19)+(running?'Pause hunt':s.active===s.target?'Resume hunt':'Start hunt')
  el('huntCount').textContent=fmt(s.counts[s.target],s.options.compact)
  updateFight(s,data)
}
function hitText(event){
  if(!event)return '—'
  return event.amount?event.amount+(event.kind==='Critical'?'!':''):event.kind
}
function showHits(h,foe,role,job){
  const previous=lastHit
  lastHit=h.log[0]
  for(const outgoing of [true,false]){
    const event=h.log.find(e=>e.outgoing===outgoing)
    const number=el(outgoing?'hitFoe':'hitPlayer')
    number.textContent=hitText(event)
    number.dataset.kind=event?.kind||''
    const box=el(outgoing?'enemyBox':'playerBox')
    if(event?.amount && event.at>(previous?.at??-1) && h.time-event.at<400){
      const alternate=box.dataset.pulse==='a'?'b':'a'
      box.dataset.pulse=number.dataset.pulse=alternate
    }
  }
  const cast=h.log.find(e=>e.special)
  if(cast && cast.at>(previous?.at??-1) && h.time-cast.at<400){
    const box=el('enemyBox')
    box.dataset.cast=box.dataset.cast==='a'?'b':'a'
  }
  el('combatLog').innerHTML=h.log.length?h.log.slice(0,5).map(e=>
    `<div class="logLine ${e.outgoing?'out':'in'}"><span>${e.special?job.ability:e.outgoing?(role?.attack||'Bow shot'):foe.attack}${e.targets>1?' ×'+e.targets:''}</span>
      <small>${e.kill?(e.kills>1?e.kills+' kills':'Kill'):e.kind==='Critical'?'Critical':''}</small><b>${hitText(e)}</b></div>`).join(''):
    '<p>Hits will appear here.</p>'
}
function updateFight(s,data){
  if(!s.zone||choosing||huntView!==duelKey(s))return
  const foe=data.actions[s.target].foe
  const stats=fightStats(foe,s.xp.adventuring,attributes(s.equipped,data,s))
  const h=s.hunt,active=s.active===s.target
  function life(id,hp,damage,t,speed){
    el(id+'HP').textContent=(hp-damage)+' / '+hp
    bar(id+'Life',(hp-damage)/hp)
    bar(id+'Swing',t/speed)
    el(id+'Speed').textContent=seconds(speed-t)
  }
  life('player',stats.health,h.injury,active?s.elapsed:0,stats.swing)
  life('enemy',foe.health,h.wounds,h.enemyClock,foe.swing)
  el('huntStatus').textContent=!active?'Idle':!s.running?'Paused':h.respawn?'Defeated':'Fighting'
  const dps=n=>(h.time?1000*n/h.time:0).toFixed(2)+' DPS'
  el('dealtDps').textContent=dps(h.dealt)
  el('takenDps').textContent=dps(h.taken)
  el('mob0').classList.toggle('down',h.wounds===foe.health)
  if(s.size===3)h.others.forEach((value,i)=>{
    el('mob'+(i+1)).classList.toggle('down',value===foe.health)
    const id='enemy'+(i+1)
    el(id+'HP').textContent=(foe.health-value)+' / '+foe.health
    bar(id+'Life',1-value/foe.health)
  })
  const role=data.classes[s.role],job=role?.jobs[s.job]
  if(job)el('cooldown').textContent=(job.targets>1?'AoE':'Single')+' · '+(h.cooldown?seconds(h.cooldown):'Ready')
  if(lastHit!==h.log[0])showHits(h,foe,role,job)
}


// main.js














const data=globalThis.IthraData
const bus=createBus()
let state,game,lastFrame,lastSave,hidden=false,recovering=false,blocked=false
let hourly=false,rawSave=null,historyRows=[],page='home',dirty=true

let lastSkill='hunts'
function render() {
  drawHud(state,data,lastSkill==='hunts'?'adventuring':'wayfinding')
  document.body.dataset.theme=state.options.theme
  showAdventure(state,data,historyRows,hourly)
  renderHunts(state,data,page==='hunts')
  if(page==='inventory') drawInventory(state,data)
  if(page==='equipment') drawEquipment(state,data)
  if(page==='journal') journal(state,data)
  dirty=false
}
function menu(open) {
  el('rail').classList.toggle('open',open)
  el('shade').hidden=!open
  el('menu').setAttribute('aria-expanded',String(open))
}
function go(next) {
  if(next==='back') next=lastSkill
  if(next==='home'||next==='hunts') lastSkill=next
  page=next
  document.body.dataset.page=page
  menu(false)
  for(const key of ['home','settings','journal','hunts','inventory','equipment','classes']) el(key).hidden=key!==page
  for(const b of document.querySelectorAll('nav button')) b.classList.toggle('active',b.dataset.page===page)
  if(page==='classes')classPicker(state,data)
  if(page==='settings') settings(state)
  render()
  window.scrollTo(0,0)
}
function save(manual=false) {
  if(blocked) return false
  lastSave=Date.now()
  try {
    const current=localStorage.getItem(SAVE_KEY)
    if(current!==rawSave) {
      blocked=true
      el('saved').textContent='Another tab changed this save'
      modal('Save changed','<p>Another window saved this game. Close duplicate tabs and reload to use the latest save. Writing is paused here.</p><button class="primary wide" data-command="reload">Reload</button>')
      return false
    }
    const payload=JSON.stringify(state)
    localStorage.setItem(SAVE_KEY,payload)
    rawSave=payload
    el('saved').dataset.warning='false'
    el('saved').textContent='Saved · '+new Date(lastSave).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',second:'2-digit'})
    if(manual) toast('Game saved')
    return true
  } catch {
    el('saved').dataset.warning='true'
    el('saved').textContent='Storage blocked · export to save'
    if(manual) toast('Storage unavailable. Use Settings → Export save.')
    return false
  }
}
function resume(now) {
  recovering=true
  const report=catchUp(state,now,game.advance)
  recovering=false
  lastFrame=now
  hidden=false
  save()
  render()
  if(report && report.away>=1000 && !blocked) welcome(report,data)
}
function load(next) {
  resetInventory()
  state=next
  historyRows=[]
  game=createGame(state,data,bus)
  selectMap(false)
  go(state.active&&!data.actions[state.active].foe&&state.zone?'home':'hunts')
  if(!state.role)go('classes')
  resume(Date.now())
}
function step() {
  if(hidden || blocked) return
  const now=Date.now()
  // Treat long browser stalls (such as system sleep) like a closed tab.
  if(now-lastFrame>=60000) { resume(now); return }
  if(now>lastFrame) game.advance(now-lastFrame)
  state.savedAt=lastFrame=now
  if(dirty) render()
  else if(state.running){updateTimer(state,data);if(page==='hunts')updateFight(state,data)}
  if(now-lastSave>=state.options.autosave*1000) save()
}
function frame() {
  if(!hidden && !blocked && Date.now()-lastFrame>=50) step()
  requestAnimationFrame(frame)
}
function suspend() {
  if(hidden || blocked) return
  step()
  hidden=true
  save()
}
function wake() {
  if(hidden && !blocked && !document.hidden) resume(Date.now())
}
bus.on('reward',result=>{
  if(!recovering){
    const drops=Object.keys(result.items).filter(id=>data.items[id].rarity>=2).sort((a,b)=>data.items[b].rarity-data.items[a].rarity)
    if(drops.length){
      const best=data.items[drops[0]]
      toast(data.rarities[best.rarity]+' drop · '+best.name+(result.items[drops[0]]>1?' ×'+result.items[drops[0]]:''),best.rarity)
    }
  }
  historyRows.unshift({...result,time:new Date().toLocaleTimeString([],{hour12:false})})
  historyRows.length=Math.min(30,historyRows.length)
  dirty=true
})
bus.on('level',({skill,rank})=>{ if(!recovering){
  const unlocked=Object.values(data.actions).find(a=>a.skill===skill&&a.foe?.level===rank)
  toast(data.skills[skill].name+' level '+rank+' reached!'+(unlocked?' New hunt · '+data.zones[unlocked.zone].name+' · '+unlocked.foe.name:''))
} })
bus.on('change',()=>{save();render()})

function toggleAction(id) {
  if(state.active===id && state.running) game.pause()
  else game.choose(id)
}
async function command(name) {
  if(name==='guide'&&page==='classes')return modal('Class guide','<p>Single-target specialists strike one foe for extra damage. Area specialists open with a hit against every living enemy in a pack. Their special replaces the first basic attack after each cooldown.</p><p>Choose Solo or Pack ×3 in combat. Each surviving enemy attacks on the same beat. You earn rewards per kill and heal after the whole pack falls.</p><p>All classes share equipment bonuses. Rangers use equipped bow speed and damage. Vanguards and Arcanists bring their own sword or staff.</p><button class="primary wide" data-close>Got it</button>')
  if(name==='guide'&&(page==='inventory'||page==='equipment'))return modal('Equipment guide','<p>Each enemy rolls for gear when it falls. Open Loot table in combat or the zone browser for exact odds. Extra copies stack in your inventory. Select any slot to see its source or equip a matching item. Swapping puts the old item back in your inventory.</p><p>Each point of Agility adds 1 attack damage and 0.5 percentage points to critical chance. Stamina grants 10 health per point. Armour reduces incoming damage by up to 75%.</p><button class="primary wide" data-close>Got it</button>')
  if(name==='log')return lootLog(historyRows,data,state.finds)
  if(name==='guide'&&lastSkill==='hunts')return modal('Adventuring guide','<p>Pick a zone to hunt automatically. The blue bars show when each fighter will attack. Base odds are 85% normal hit, 5% double damage, 5% miss and 5% dodge. Agility converts some hits into critical strikes.</p><p>Every kill gives a material and a chance at one piece of gear. Drop odds stay the same on every kill, online or offline. Loot history keeps your last 12 Rare or better drops. Health refills after the encounter. Your specialization casts automatically when ready. Pack hunts have three attackers. All hunts are safe for now. Health stops at 1 HP. Select Change zone to preview new enemies. Each hunt unlocks at the enemy’s Adventuring level and stays open. Damage numbers show the full hit. DPS counts only health removed over the active hunt, including respawns. Changing activities clears the combat log.</p><p>Pause to keep your current progress. Starting a different activity resets the timer. The bottom bar estimates hourly rewards at your current level.</p><button class="primary wide" data-close>Got it</button>')
  if(name==='guide') return modal('Wayfinding guide','<p>Start a route to repeat it automatically. Pause keeps your progress. Changing routes starts a new timer.</p><p>Scouting earns XP faster. Deliveries earn more coin. Switch to Per hour to compare the rewards for uninterrupted training.</p><p>Choose your offline time limit in Settings. Open Journal to see your completed routes and level milestones.</p><button class="primary wide" data-close>Got it</button>')
  if(name==='reload') return location.reload()
  if(name==='export') return exportBox(encodeSave(state))
  if(name==='import') return importBox()
  if(name==='reset') return resetBox()
  if(name==='copy'){
    el('code').select()
    const value=el('code').value
    try { await navigator.clipboard.writeText(value);el('dialog').close();toast('Save copied') }
    catch { el('code').select();el('dialog').querySelector('p').textContent='Press Ctrl+C or use Copy to save the selected code.' }
  }
  if(name==='apply' || name==='erase'){
    let next
    if(name==='apply') {
      try {next=decodeSave(el('code').value,data)}
      catch(err) {el('issue').textContent=err.message;return}
    } else {
      if(el('confirm').value!=='RESET'){el('issue').textContent='Type RESET exactly to confirm.';return}
      next=fresh(data)
    }
    el('dialog').close()
    load(next)
    toast(name==='apply'?'Save imported':'Progress reset')
  }
}
document.addEventListener('click',event=>{
  const b=event.target.closest('button')
  if(!b) return
  if(b.hasAttribute('data-close')) return b.closest('dialog').close()
  if(b.dataset.job||b.dataset.size){
    step()
    if(blocked)return
    if(b.dataset.size){
      if(!state.role)return go('classes')
      game.specialize(state.role,state.job,Number(b.dataset.size))
    }else{
      const role=b.dataset.role,job=b.dataset.job
      const size=role===state.role&&job===state.job?state.size:data.classes[role].jobs[job].targets
      game.specialize(role,job,size)
      selectMap(false)
      go('hunts')
    }
    return
  }
  if(b.id==='follow'){
    selectMap(false)
    return go(state.active&&!data.actions[state.active].foe?'home':'hunts')
  }
  if(b.id==='zones'){selectMap(true);return go('hunts')}
  if(b.id==='eachRate'||b.id==='hourRate'){
    hourly=b.id==='hourRate'
    el('eachRate').setAttribute('aria-pressed',String(!hourly))
    el('hourRate').setAttribute('aria-pressed',String(hourly))
    render()
    return
  }
  if(b.id==='menu') return menu(true)
  if(b.id==='shade') return menu(false)
  if(b.dataset.page){
    if(b.dataset.page==='hunts')selectMap(false)
    return go(b.dataset.page)
  }
  step()
  if(blocked && b.dataset.command!=='reload' && b.dataset.command!=='export') return
  if(page==='equipment'||page==='inventory'){
    const result=inventoryClick(b,game)
    if(result){
      if(typeof result==='string')toast(result)
      else render()
      return
    }
  }
  if(b.dataset.command){menu(false);return command(b.dataset.command)}
  if(b.id==='saveNow'||b.id==='saveMobile'){menu(false);return save(true)}
  if(b.dataset.loot)return lootTable(data,b.dataset.loot)
  if(b.dataset.preview){selectMap(true,b.dataset.preview);render();return}
  if(b.id==='map'){selectMap(true);render();window.scrollTo(0,0);return}
  if(b.id==='returnFight'){selectMap(false);render();window.scrollTo(0,0);return}
  if(b.dataset.hunt){
    if(!state.role)return go('classes')
    selectMap(false)
    if(b.dataset.hunt===state.active && state.running) render()
    else game.choose(b.dataset.hunt)
    window.scrollTo(0,0)
    return
  }
  if(b.id==='fightToggle') return !state.role&&!state.running?go('classes'):toggleAction(state.target)
  if(b.id==='pause') return toggleAction(state.active)
  if(b.dataset.route) return toggleAction(b.dataset.route)
})
document.addEventListener('keydown',e=>{
  if(el('dialog').open)return
  if(e.key==='Escape'){
    if(el('rail').classList.contains('open'))menu(false)
    else if(page==='classes'||page==='journal'||page==='settings'||page==='equipment'||page==='inventory')go('back')
    else if(page==='hunts'&&state.zone){selectMap(false);render()}
  }
  if(e.code==='Space' && !e.repeat && page==='hunts' && state.zone && el('fightToggle') && e.target===document.body && !blocked){
    e.preventDefault()
    step()
    if(!blocked)toggleAction(state.target)
  }
})
document.addEventListener('input',e=>{
  if(e.target.id==='searchBag'||e.target.id==='orderBag'){
    inventoryFilter(e.target)
    drawInventory(state,data)
  }
})
document.addEventListener('change',e=>{
  const field=e.target.dataset.option
  if(!field || blocked) return
  step()
  const kind=typeof state.options[field]
  state.options[field]=kind==='boolean'?e.target.checked:kind==='number'?Number(e.target.value):e.target.value
  save()
  render()
})
document.addEventListener('visibilitychange',()=>document.hidden?suspend():wake())
window.addEventListener('pagehide',suspend)
window.addEventListener('pageshow',wake)

for(const node of document.querySelectorAll('[data-icon]')) node.innerHTML=icon(node.dataset.icon)
el('brandName').textContent=data.title
el('nav').innerHTML=navigation(data)
el('routes').innerHTML=routeCards(data)
el('zone').innerHTML=data.zone
el('skill').textContent=Object.values(data.skills)[0].name
try {rawSave=localStorage.getItem(SAVE_KEY)} catch { /* Leave export available. */ }
let initial
try {initial=rawSave===null?fresh(data):restore(rawSave,data)}
catch {
  // Avoid overwriting an unreadable save, even during automatic saves.
  blocked=true
  initial=fresh(data)
}
load(initial)
if(blocked) {
  el('saved').textContent='Original save preserved'
  modal('Unreadable save','<p>Your stored save could not be opened. Copy the original text below for recovery, or clear this game’s data to start fresh.</p><textarea id="recovery" readonly aria-label="Original data"></textarea><button class="danger wide" id="discard">Reset damaged save</button>')
  el('recovery').value=rawSave
  el('discard').onclick=()=>{
    if(confirm('Permanently remove this unreadable save?')){
      localStorage.removeItem(SAVE_KEY)
      location.reload()
    }
  }
}
requestAnimationFrame(frame)


})()
