import { el,icon,coins } from './common.js'
import { fortFrame,fortSprite } from './fort.js'
import { heroPortrait } from './heroArt.js'
import { toolSprite } from './tools.js'
import { level,toolRank,masteryLevel,dungeonMarks } from '../core/formulas.js'
import { capacity,stackCount } from '../systems/bags.js'
import { standing } from '../systems/world.js'
import { questStatus } from '../systems/quests.js'

const adminTabs=['Larkhold','Looks','Tools','Items','Resources','Levels','Heroes','World','Quests','Activity']
let adminTab='Items',adminPage=0,adminQuery='',adminAmount=1,adminRole='',adminPart='sets'
const editButton=(op,id,text,field='',extra='')=>`<button data-edit="${op}" data-key="${id}" data-field="${field}" ${extra}>${text}</button>`
const editNumber=(id,value,min=0,max=1e15)=>`<input type="number" aria-label="${id}" id="ed-${id}" min="${min}" max="${max}" value="${value}">`
const editRow=(art,name,detail,controls)=>`<div class="edRow">${icon(art,30)}<div><b>${name}</b><small>${detail}</small></div><div class="edControls">${controls}</div></div>`
const editValue=(op,id,value,max,label='Set',min=1)=>editNumber(op+'-'+id,value,min,max)+editButton(op,id,label,op+'-'+id)
export function adminSearch(s,d,query){
  adminQuery=query
  adminPage=0
  el('edList').innerHTML=adminList(s,d)
  el('edScroll').scrollTop=0
}
export function adminNavigate(b){
  const amount=el('ed-amount')?.value
  if(amount&&Number.isSafeInteger(Number(amount)))adminAmount=Number(amount)
  if(b.adminTab){adminTab=b.adminTab;adminQuery='';adminPage=0}
  if(b.adminRole){adminRole=b.adminRole;adminPage=0}
  if(b.adminPart){adminPart=b.adminPart;adminPage=0;adminQuery=''}
  if(b.turn)adminPage=Math.max(0,adminPage+Number(b.turn))
  if(b.qty){adminAmount=Number(b.qty);el('ed-amount').value=adminAmount;return true}
  return false
}
// Every piece that changes the picture, drawn on the hero before anything changes.
const lookParts={sets:'Full sets',weapon:'Weapons',off:'Shields',head:'Helmets',shoulders:'Shoulders',back:'Cloaks',chest:'Chests',hands:'Gloves',legs:'Legs',feet:'Boots'}
function lookCards(s,d,add){
  const role=adminRole||s.role||'vanguard',worn=(role===s.role?s.equipped:s.loadouts?.[role])||{},hand=role==='ranger'?'ranged':'main'
  const mine=t=>[undefined,role].includes(t.weaponRole||t.role),off=role===s.role?'':'disabled'
  const card=(art,name,tier,detail,on,button)=>`<div class="edLook${on?' on':''}">${art}<b class="tier${tier}">${name}</b><small>${detail}</small>${on?'<strong>Worn</strong>':button}</div>`
  if(adminPart==='sets'){
    const sets={}
    for(const [id,t] of Object.entries(d.items))if(t.role===role&&t.set&&Object.hasOwn(lookParts,t.slot))(sets[t.set]??={})[t.slot]=id
    for(const [name,gear] of Object.entries(sets).sort(([,a],[,b])=>d.items[a.chest].requiredCombat-d.items[b.chest].requiredCombat)){
      const {rarity,requiredCombat}=d.items[gear.chest]
      add(name,()=>card(heroPortrait(d,role,{[hand]:worn[hand],...gear}),name,rarity,Object.keys(gear).length+' pieces · Combat '+requiredCombat,
        Object.entries(gear).every(([slot,id])=>worn[slot]===id),editButton('wearSet',name,'Equip set','',off)))
    }
    return
  }
  const slot=adminPart==='weapon'?hand:adminPart
  const list=Object.entries(d.items).filter(([id,t])=>t.slot===slot&&mine(t)&&(slot!=='off'||role==='vanguard')&&(!t.starter||s.items[id]||worn[slot]===id))
  list.sort(([,a],[,b])=>(a.requiredCombat||0)-(b.requiredCombat||0)||a.rarity-b.rarity)
  for(const [id,t] of list)add([id,t.name,d.rarities[t.rarity],t.weaponType,t.set].join(' '),()=>card(heroPortrait(d,role,{...worn,[slot]:id}),t.name,t.rarity,
    (t.weaponType||t.set||d.rarities[t.rarity]||'Common')+' · Combat '+(t.requiredCombat||1),worn[slot]===id,editButton('wear',id,'Equip','',off)))
}
function adminList(s,d){
  const words=adminQuery.trim().toLowerCase().split(/\s+/)
  const rows=[]
  function add(text,draw){if(words.every(w=>text.toLowerCase().includes(w)))rows.push(draw)}
  if(adminTab==='Looks')lookCards(s,d,add)
  else if(adminTab==='Items'){
    for(const [id,t] of Object.entries(d.items)){
      if(t.starter)continue
      const info=[d.rarities[t.rarity],t.slot,t.role||t.weaponRole,t.potion?'potion':'',t.recipe?'plan':''].filter(Boolean).join(' · ')
      add([id,t.name,info,t.description].join(' '),()=>editRow(t.icon,`<span class="tier${t.rarity}">${t.name}</span>`,info+' · Owned '+(s.items[id]+(s.overflow[id]||0)),editButton('give',id,'+1')+editButton('give',id,'Give','amount','class="primary"')+editButton('set',id,'Set','amount')+(t.slot?editButton('wear',id,'Equip'):'')))
    }
  }else if(adminTab==='Quests'){
    for(const [id,q] of Object.entries(d.quests)){
      const {stage,count}=questStatus(s,id,q)
      add([id,q.title,q.objective,stage].join(' '),()=>editRow(q.icon,q.title,stage+' · '+count+'/'+q.goal,stage==='done'?'✓':editButton('quest',id,'Complete')))
    }
  }else{
    for(const [id,a] of Object.entries(d.actions)){
      const skill=d.skills[a.skill].name
      if(adminTab==='Resources'&&!a.inputs)continue
      add([id,a.name,skill].join(' '),()=>editRow(a.icon||'compass',a.name,skill+' · '+s.counts[id]+' completed',adminTab==='Resources'?editButton('materials',id,'Give inputs','amount'):editValue('count',id,s.counts[id],1e15,'Set',0)))
    }
  }
  const size=adminTab==='Looks'?12:10
  const pages=Math.max(1,Math.ceil(rows.length/size))
  adminPage=Math.min(adminPage,pages-1)
  return `<div class="between"><small>${rows.length} results</small><div class="edControls"><button data-turn="-1" ${adminPage?'':'disabled'}>Prev</button> ${adminPage+1} / ${pages} <button data-turn="1" ${adminPage+1<pages?'':'disabled'}>Next</button></div></div>`+(rows.length?`<div class="${adminTab==='Looks'?'edLooks':''}">${rows.slice(adminPage*size,adminPage*size+size).map(draw=>draw()).join('')}</div>`:'<p>No matches. Try a shorter search.</p>')
}
function fortLooks(s,d){
  const lit=s.quests.fort4==='done'&&s.fort.ranks.tower===3,most=d.fort.stages.length
  return `<div class="edControls"><b>Whole fort</b>${Array.from({length:most+1},(_,n)=>editButton('fortAll','',n?'Level '+n:'Ruin','',`data-n="${n}"`)).join('')}
    <b>Tower fire</b>${editButton('fortFire','',lit?'Put out':'Light','',`data-n="${lit?0:1}"`)}</div>
    <p>Choose a picture to see it in the fort. Pictures with scaffolding start building at 40%. A building above the hall raises the hall too.</p>
    ${Object.entries(d.fort.buildings).map(([key,b])=>{
      const now=fortFrame(s,key)
      return `<section class="edStrip"><b>${b.name}</b><small>${now%2?'Building level '+(now+1)/2:now?'Level '+now/2:'Ruin'}</small><div class="edPicks">${Array.from({length:most*2+1},(_,n)=>{
        const label=n%2?'Building '+(n+1)/2:n?'Level '+n/2:'Ruin'
        return editButton('fort',key,`<span>${fortSprite(d,key,n)}</span><small>${label}</small>`,'',`data-n="${n}" aria-pressed="${n===now}" aria-label="${b.name} · ${label}"`)
      }).join('')}</div></section>`
    }).join('')}`
}
function adminBody(s,d){
  if(adminTab==='Levels')return '<small>Sets XP to the start of the level. Lowering levels can remove tools, unequip gear or stop locked actions.</small>'+Object.entries(d.skills).map(([id,t])=>editRow('ui-'+id,t.name,s.xp[id]+' XP · Max '+(t.cap||120),editValue('skill',id,level(s.xp[id],true,id),t.cap||120)+editButton('skill',id,'Max','',`data-n="${t.cap||120}"`))).join('')
  if(adminTab==='Larkhold')return fortLooks(s,d)
  if(adminTab==='Tools')return editButton('maxTools','','Equip all legendary tools')+'<p>Choose a picture to equip that tool. Your hero holds it while working. Raises the skill level if needed and replaces unfinished tool trials.</p>'+Object.entries(d.tools).map(([id,t])=>{
    const now=toolRank(s,id)
    return `<section class="edStrip"><b>${d.skills[id].name}</b><small>${t.tiers[now].name} ${t.type}</small><div class="edPicks">${t.tiers.map((v,i)=>editButton('tool',id,toolSprite(id,i,40)+`<small>${v.level}</small>`,'',`data-n="${i}" aria-pressed="${i===now}" title="${v.name} ${t.type} · Level ${v.level}" aria-label="${v.name} ${t.type}"`)).join('')}</div></section>`
  }).join('')
  if(adminTab==='Heroes')return '<small>Recruiting selects the hero and ends a fight. Class levels include lessons and refund invalid builds. Setting mastery unlocks the path and raises class level to 10 if needed.</small>'+Object.entries(d.classes).map(([role,c])=>{
    const r=s.training[role]
    if(!r)return editRow(c.icon,c.name,'Unrecruited',editButton('recruit',role,'Recruit'))
    const active=role===s.role,xp=active?s.xp.adventuring:s.reserves[role].xp
    return editRow(c.icon,c.name,active?'Active':'Reserve',editValue('class',role,level(r.xp,false,'class'),60,'Set class'))+
      editRow('helm',c.name+' combat',xp+' XP',editValue('combat',role,level(xp,true,'adventuring'),d.skills.adventuring.cap))+
      Object.entries(c.jobs).map(([k,j])=>editRow('ui-gem',j.name,r.known.includes(k)?'Mastery':'Locked',editValue('mastery',role+'.'+k,masteryLevel(s.mastery[k]),100,'Set mastery')+(s.builds[k]?editButton('refund',role+'.'+k,'Refund'):'') )).join('')
  }).join('')
  if(adminTab==='World')return '<small>Complete grants the regional seal, story prerequisites, hunt goals, discovery and standing. Dungeon marks also increase clears.</small>'+Object.entries(d.dungeons).map(([k,a])=>editRow('ui-dungeons',a.name,dungeonMarks(s,a.heroic||k)+' shared marks',editValue('marks',k,10,999999,a.heroic?'Add Heroic clears':'Add marks'))).join('')+Object.keys(d.provinces).map(k=>editRow('ui-world',d.zones[k].name,standing(s,d,k).score+' reputation'+(s.seals.includes(k)?' · Sealed':''),editButton('rare',k,'Reveal rare')+editButton('region',k,'Complete'))).join('')
  const top={
    Looks:'Each picture shows the hero wearing the item. Equip adds a copy if needed and raises Combat to its level.',
    Items:'Give adds the quantity. Set replaces the stored stack. Use 0 to clear it. Equipped items stay equipped.',
    Resources:'Grant all ingredients and any required plan for a recipe. Quantity is the number of crafts.',
    Quests:'Complete includes prerequisites and skips rewards.',
    Activity:'Set lifetime counts for kills, clears or profession mastery. Advancing time runs the actual queue, including deaths and consumables.'
  }
  const amount=['Items','Resources'].includes(adminTab)
  const role=adminRole||s.role||'vanguard'
  return (adminTab==='Looks'?`<div class="edControls">${Object.entries(d.classes).map(([id,c])=>`<button data-admin-role="${id}" aria-pressed="${id===role}">${c.name}</button>`).join('')}</div><div class="edControls edParts">${Object.entries(lookParts).filter(([id])=>id!=='off'||role==='vanguard').map(([id,name])=>`<button data-admin-part="${id}" aria-pressed="${id===adminPart}">${name}</button>`).join('')}</div>${role===s.role?'':'<p>Play as '+d.classes[role].name+' to equip these.</p>'}`:'')+
    (adminTab==='Resources'?editRow('shop','Wallet',coins(s.copper,false,true),editValue('gold','',10,1e9,'Add gold')+editValue('wallet','',s.copper,1e15,'Set copper',0))+
    editRow('bag','Inventory',stackCount(s)+' / '+capacity(s,d),editButton('bags','','Expand to all items')):'')+
    (adminTab==='Activity'?editRow('clock',d.actions[s.active]?.name||'Idle',s.running?'Running':'Paused',editValue('time','',60,720,'Advance min')):'')+
    `<p>${top[adminTab]}</p><div class="edSearch"><input type="search" aria-label="Search" id="edSearch" placeholder="${adminTab==='Items'?'Name, rarity, slot, ID…':'Search '+adminTab.toLowerCase()+'…'}">${amount?'<label>Qty '+editNumber('amount',adminAmount)+'</label>'+[1,10,100,1000].map(n=>'<button data-qty="'+n+'">'+n+'</button>').join(''):''}</div><div id="edList">${adminList(s,d)}</div>`
}
// The panel floats above the game without blocking it. Its place is a browser preference, not part of the save.
const spotKey='ithra.adminPanel'
let spot=null,grab=null
export const adminOpen=()=>!!el('adminBox').open
function readSpot(){
  try{
    const v=JSON.parse(localStorage.getItem(spotKey))
    spot={x:Number.isFinite(v?.x)?v.x:1e5,y:Number.isFinite(v?.y)?v.y:1e5,folded:v?.folded===true}
  }catch{spot={x:1e5,y:1e5,folded:false}}
}
function keepSpot(){try{localStorage.setItem(spotKey,JSON.stringify(spot))}catch{}}
// Always keep the whole title bar within reach.
export function placeAdmin(){
  const box=el('adminBox')
  if(!box.open||!box.offsetWidth)return
  const limit=(n,most)=>Math.round(Math.max(8,Math.min(n,most-8)))
  box.style.left=limit(spot.x,window.innerWidth-box.offsetWidth)+'px'
  box.style.top=limit(spot.y,window.innerHeight-box.offsetHeight)+'px'
}
export function foldAdmin(){
  spot.folded=!spot.folded
  keepSpot()
  drawFold()
}
function drawFold(){
  const box=el('adminBox')
  box.classList.toggle('folded',spot.folded)
  el('edFold').textContent=spot.folded?'Open':'Fold'
  el('edFold').setAttribute('aria-expanded',!spot.folded)
  placeAdmin()
}
export function dragAdmin(e){
  const box=el('adminBox')
  if(e.type==='pointerdown'){
    const bar=e.target.closest?.('.edHead')
    if(!bar||e.button||e.target.closest('button'))return
    const at=box.getBoundingClientRect()
    grab={id:e.pointerId,x:e.clientX-at.left,y:e.clientY-at.top}
    bar.setPointerCapture?.(e.pointerId)
    e.preventDefault()
    bar.focus()
  }else if(grab&&e.pointerId===grab.id){
    if(e.type==='pointermove')Object.assign(spot,{x:e.clientX-grab.x,y:e.clientY-grab.y})
    else{
      grab=null
      const at=box.getBoundingClientRect()
      Object.assign(spot,{x:at.left,y:at.top})
      keepSpot()
    }
    placeAdmin()
  }
}
// Arrow keys move the panel while its title bar has focus.
export function nudgeAdmin(e){
  const move={ArrowLeft:[-24,0],ArrowRight:[24,0],ArrowUp:[0,-24],ArrowDown:[0,24]}[e.key]
  if(!move||!e.target?.classList?.contains('edHead'))return false
  const at=el('adminBox').getBoundingClientRect()
  Object.assign(spot,{x:at.left+move[0],y:at.top+move[1]})
  placeAdmin()
  keepSpot()
  e.preventDefault()
  return true
}
export function adminPanel(s,d,testing,copy,undo,backup,message='',confirm=false){
  const top=el('edScroll')?.scrollTop||0,box=el('adminBox')
  if(!spot)readSpot()
  box.innerHTML=`<div class="edHead" tabindex="0" title="Drag to move"><b id="adminHeading">Admin panel</b><small>${testing?'Test copy':'Main save'}</small>
      <button id="edFold" data-admin-fold="yes"></button><button class="plain" data-close aria-label="Close">${icon('x')}</button></div>
    <section class="edPanel"><div class="edControls">${coins(s.copper,false,true)}${editButton('heal','','Heal all')}${editButton('undo','','Undo','',undo?'':'disabled')}${editButton('backup','','Restore backup','',backup?'':'disabled')}
      ${testing?'<button data-command="debug-exit">Back to main save</button>':`<button data-command="debug-${copy?'resume':'copy'}">${copy?'Resume test copy':'Use a test copy'}</button>${copy?'<button data-command="debug-copy">New copy</button>':''}`}</div>
    <div class="edTabs">${adminTabs.map(t=>`<button data-admin-tab="${t}" aria-pressed="${t===adminTab}">${t}</button>`).join('')}</div>
    <div id="edMessage" role="status"></div>
    ${confirm?'<div class="edControls">Restore the entire save to before the last edit? <button data-admin-tab="'+adminTab+'">Cancel</button>'+editButton('restore','','Restore now')+'</div>':''}
    <div id="edScroll">${adminBody(s,d)}</div></section>`
  if(!box.open)box.show()
  el('edMessage').textContent=message||(testing?'Test copy. Your main save is not changed.':'Edits change your main save. A test copy keeps it safe.')
  if(el('edSearch'))el('edSearch').value=adminQuery
  drawFold()
  const tab=box.querySelector?.('.edTabs [aria-pressed=true]')
  if(tab)tab.parentNode.scrollLeft=tab.offsetLeft-60
  el('edScroll').scrollTop=top
}
export function adminNumber(b){
  if(!b.field)return Number(b.n||1)
  const raw=el('ed-'+b.field).value
  if(raw==='')throw Error('Enter a quantity first.')
  const n=Number(raw)
  if(b.field==='amount'&&Number.isSafeInteger(n)&&n>=0)adminAmount=n
  return n
}
