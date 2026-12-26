import { el,icon,coins,modal } from './common.js'
import { level,toolRank,masteryLevel,dungeonMarks } from '../core/formulas.js'
import { capacity,stackCount } from '../systems/bags.js'
import { standing } from '../systems/world.js'
import { questStatus } from '../systems/quests.js'

const adminTabs=['Items','Resources','Levels','Heroes','Tools','World','Quests','Activity']
let adminTab='Items',adminPage=0,adminQuery='',adminAmount=1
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
  if(b.turn)adminPage=Math.max(0,adminPage+Number(b.turn))
  if(b.qty){adminAmount=Number(b.qty);el('ed-amount').value=adminAmount;return true}
  return false
}
function adminList(s,d){
  const words=adminQuery.trim().toLowerCase().split(/\s+/)
  const rows=[]
  function add(text,draw){if(words.every(w=>text.toLowerCase().includes(w)))rows.push(draw)}
  if(adminTab==='Items'){
    for(const [id,t] of Object.entries(d.items)){
      if(t.starter)continue
      const info=[d.rarities[t.rarity],t.slot,t.role||t.weaponRole,t.potion?'potion':'',t.recipe?'plan':''].filter(Boolean).join(' · ')
      add([id,t.name,info,t.description].join(' '),()=>editRow(t.icon,`<span class="tier${t.rarity}">${t.name}</span>`,info+' · Owned '+(s.items[id]+(s.overflow[id]||0)),editButton('give',id,'+1')+editButton('give',id,'Give','amount','class="primary"')+editButton('set',id,'Set','amount')))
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
  const pages=Math.max(1,Math.ceil(rows.length/10))
  adminPage=Math.min(adminPage,pages-1)
  return `<div class="between"><small>${rows.length} results</small><div class="edControls"><button data-turn="-1" ${adminPage?'':'disabled'}>Prev</button> ${adminPage+1} / ${pages} <button data-turn="1" ${adminPage+1<pages?'':'disabled'}>Next</button></div></div>`+(rows.slice(adminPage*10,adminPage*10+10).map(draw=>draw()).join('')||'<p>No matches. Try a shorter search.</p>')
}
function adminBody(s,d){
  if(adminTab==='Levels')return '<small>Sets XP to the start of the level. Lowering levels can remove tools, unequip gear or stop locked actions.</small>'+Object.entries(d.skills).map(([id,t])=>editRow('ui-'+id,t.name,s.xp[id]+' XP · Max '+(t.cap||120),editValue('skill',id,level(s.xp[id],true,id),t.cap||120)+editButton('skill',id,'Max','',`data-n="${t.cap||120}"`))).join('')
  if(adminTab==='Tools')return editButton('maxTools','','Equip all legendary tools')+'<p>Raises skill levels if needed. Replaces unfinished tool trials.</p>'+Object.entries(d.tools).map(([id,t])=>editRow('ui-'+id,d.skills[id].name,t.type,`<select id="ed-tier-${id}" aria-label="${t.type}">${t.tiers.map((v,i)=>`<option value="${i}" ${i===toolRank(s,id)?'selected':''}>${v.name} · ${v.level}</option>`).join('')}</select>`+editButton('tool',id,'Equip','tier-'+id))).join('')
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
    Items:'Give adds the quantity. Set replaces the stored stack. Use 0 to clear it. Equipped items stay equipped.',
    Resources:'Grant all ingredients and any required plan for a recipe. Quantity is the number of crafts.',
    Quests:'Complete includes prerequisites and skips rewards.',
    Activity:'Set lifetime counts for kills, clears or profession mastery. Advancing time runs the actual queue, including deaths and consumables.'
  }
  const amount=['Items','Resources'].includes(adminTab)
  return (adminTab==='Resources'?editRow('shop','Wallet',coins(s.copper,false,true),editValue('gold','',10,1e9,'Add gold')+editValue('wallet','',s.copper,1e15,'Set copper',0))+
    editRow('bag','Inventory',stackCount(s)+' / '+capacity(s,d),editButton('bags','','Expand to all items')):'')+
    (adminTab==='Activity'?editRow('clock',d.actions[s.active]?.name||'Idle',s.running?'Running':'Paused',editValue('time','',60,720,'Advance min')):'')+
    `<p>${top[adminTab]}</p><div class="edSearch"><input type="search" aria-label="Search" id="edSearch" placeholder="${adminTab==='Items'?'Name, rarity, slot, ID…':'Search '+adminTab.toLowerCase()+'…'}">${amount?'<label>Qty '+editNumber('amount',adminAmount)+'</label>'+[1,10,100,1000].map(n=>'<button data-qty="'+n+'">'+n+'</button>').join(''):''}</div><div id="edList">${adminList(s,d)}</div>`
}
export function adminPanel(s,d,testing,undo,backup,message='',confirm=false){
  const top=el('edScroll')?.scrollTop||0
  modal('Admin panel',`<section class="edPanel"><div class="between"><strong>${testing?'Test copy':'Main save'} · Local edits</strong>${coins(s.copper,false,true)}
    <div class="edControls">${editButton('heal','','Heal all')}${editButton('undo','','Undo','',undo?'':'disabled')}${editButton('backup','','Restore backup','',backup?'':'disabled')}</div></div>
    <div class="edTabs">${adminTabs.map(t=>`<button data-admin-tab="${t}" aria-pressed="${t===adminTab}">${t}</button>`).join('')}</div>
    <div id="edMessage" role="status"></div>
    ${confirm?'<div class="edControls">Restore the entire save to before the last edit? <button data-admin-tab="'+adminTab+'">Cancel</button>'+editButton('restore','','Restore now')+'</div>':''}
    <div id="edScroll">${adminBody(s,d)}</div></section>`)
  el('edMessage').textContent=message||'Edits save immediately. Undo rolls back all progress since that edit.'
  if(el('edSearch'))el('edSearch').value=adminQuery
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
