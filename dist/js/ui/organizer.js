import { paidCrafts,workPeriod } from '../core/formulas.js'
import { planBatch,returnGear,validOrder,saleOffer,protectedItem } from '../systems/organizer.js'
import { duration,miningPeriod,siegeOpen,missingClear,level,craftLimit } from '../core/formulas.js'
import { standing } from '../systems/world.js'
import { timeText,el,icon,modal,toast,coins,fmt } from './common.js'

const tabText=name=>name.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
let tabIndex=-1,offer,queueSkill='mining',queueChoice
export function clearTools(){
  tabIndex=-1
  offer=null
  queueChoice=null
}
export function inTab(s,id){
  return tabIndex===-1||s.tabs[tabIndex]?.items.includes(id)
}
export function bankStrip(s){
  const button=(i,name)=>`<button data-bank="${i}" aria-pressed="${tabIndex===i}">${name}</button>`
  return button(-1,'All items')+s.tabs.map((t,i)=>button(i,tabText(t.name))).join('')+
    (s.tabs.length<12?'<button data-tab-edit="-1">+ New tab</button>':'')+
    (tabIndex>=0?'<button data-tab-edit="'+tabIndex+'">Edit tab</button>':'')
}
export function bankItem(s,id){
  const locked=s.locked.includes(id)
  const current=s.tabs.findIndex(t=>t.items.includes(id))
  return `<div class="bankItem"><button data-lock="${id}" aria-pressed="${locked}">${icon('lock',16)} ${locked?'Unlock item':'Lock item'}</button>
    <button data-file-item="${id}">${current<0?'Move to tab':tabText(s.tabs[current].name)+' · Move'}</button></div>
    ${protectedItem(s,id)?'<small>Protected from sale · '+(locked?'Locked':'Class loadout')+'</small>':''}`
}
function tabEditor(s,i,filing=''){
  modal(i<0?'Create bank tab':'Edit bank tab',`<p>Tabs organize the same inventory. New copies follow the item.</p>
    <input id="tabTitle" placeholder="Tab name" aria-label="Tab name" maxlength="24" value="${i<0?'':tabText(s.tabs[i].name)}">
    <div class="buttons"><button data-tab-save="${i}" data-filing="${filing}" class="primary">Save tab</button>
    ${i<0?'':'<button data-drop-tab="'+i+'">Remove tab · Keep items</button>'}</div><p id="tabError"></p>`)
  el('tabTitle').focus()
}
function bulkMenu(s,d,tier=1,kind='gear'){
  offer=saleOffer(s,d,tier,kind)
  const tabs=(list,action,current)=>list.map(([id,label])=>`<button data-${action}="${id}" aria-pressed="${id===current}">${label}</button>`).join('')
  modal('Sell by rarity',`<div class="folioTabs">${tabs([['gear','Equipment'],['goods','Materials & food'],['all','Both']],'sell-kind',kind)}</div>
    <div class="folioTabs">${tabs(d.rarities.map((r,i)=>[i,r]),'sell-tier',tier)}</div>
    <p>Only ${d.rarities[tier]} items in your bag. Excludes locked, equipped, bound, starter and saved loadout items. Materials may be needed for your queue.</p>
    <div class="saleRows">${offer.rows.map(({id,n,price})=>`<div class="between tier${tier}"><span>${icon(d.items[id].icon,24)} ${d.items[id].name} × ${fmt(n,false)}</span>${coins(price*n,false)}</div>`).join('')||'<p>No eligible items.</p>'}</div>
    <div class="between"><b>${offer.rows.length} stacks</b>${coins(offer.total,false,true)}</div>
    <div class="buttons"><button data-close>Cancel</button><button class="danger" data-sell-now="yes" ${offer.total?'':'disabled'}>Confirm sale</button></div>`)
}
function wardrobe(s,d){
  modal('Class loadouts',`<p>Each hero keeps their equipment. To share a piece, unequip it first or return the entire inactive outfit to your bag.</p>
    ${Object.entries(d.classes).map(([id,c])=>{
      const active=id===s.role,set=active?s.equipped:s.loadouts[id]
      return `<section class="awayStep"><b>${c.name} · ${active?'Current':set?'Saved':'No outfit yet'}</b>
      <div class="folioTabs">${set?Object.values(set).filter(Boolean).map(k=>'<span class="tile" title="'+d.items[k].name+'">'+icon(d.items[k].icon,30)+'</span>').join(''):''}</div>
      ${set&&!active&&Object.values(set).some(Boolean)?'<button data-forget-outfit="'+id+'">Return gear to bag</button>':''}</section>`
    }).join('')}<small>Saved outfits protect their items from sale. Extra gear goes to overflow if your bag is full.</small>`)
}
function blockReason(s,d,id){
  const a=d.actions[id]
  if(a.foe&&!s.role)return 'Choose a class'
  if(a.story&&s.quests[a.story]!=='done')return 'Finish '+d.quests[a.story].title
  if(!siegeOpen(s,a))return 'Build Watchtower '+a.siege
  if(missingClear(s,a))return 'Clear '+d.dungeons[missingClear(s,a)].name
  if(a.foe?.rare&&s.tracks[a.zone]!==-1)return 'Find rare tracks'
  if(a.province&&standing(s,d,a.province).rank<2)return 'Requires Trusted standing'
  const skill=a.gate||a.skill,required=a.required||a.foe?.level||a.level||1
  if(level(s.xp[skill],false,skill)<required)return d.skills[skill].name+' Lv. '+required+' required'
  if(a.inputs&&!craftLimit(s,a)){
    const missing=Object.entries(a.inputs).filter(([id,n])=>s.items[id]<n)
    return missing.length?'Need '+missing.map(([id,n])=>(n-s.items[id])+' × '+d.items[id].name).join(', '):'Recipe locked'
  }
  return ''
}
function queueWindow(s,d,refresh=false){
  const options=Object.entries(d.actions).filter(([,a])=>a.skill===queueSkill)
  if(!options.some(([k])=>k===queueChoice))queueChoice=options[0][0]
  const order=s.queue[0],running=s.scheduled&&s.running
  const rows=s.queue.map(({id,left},i)=>{
    const a=d.actions[id],reason=i?'':blockReason(s,d,id)
    const inputs=Object.entries(a.inputs||{}).map(([k,n])=>fmt(n*(1+paidCrafts(s,a,id,left-1)),false)+' × '+d.items[k].name).join(' · ')
    return `<div class="orderRow"><span>${i+1}</span><div><b>${a.name}</b><small>${fmt(left,false)} ${a.rooms?'clears':a.foe?'kills':'actions'} left${!i&&running?' · Running':''}</small>
      ${inputs?'<small>'+inputs+'</small>':''}${reason?'<small class="minus">'+reason+'</small>':''}</div>
      ${i&&(!running||i>1)?'<button data-earlier="'+i+'" aria-label="Move earlier">↑</button>':''}
      ${i||!running?'<button data-unqueue="'+i+'" aria-label="Remove step">×</button>':''}</div>`
  }).join('')
  const controls=order?`<button class="primary" data-run-orders="yes">${running?'Pause queue':s.running?'Switch to queue':'Start queue'}</button>`:''
  if(refresh){
    el('orderList').innerHTML=rows||'<p>Queue complete.</p>'
    el('orderControls').innerHTML=controls
    return
  }
  modal('Action queue',`<p>Steps run in order, even offline. Count actions, kills or dungeon clears. A pack hit can defeat extra enemies. Requirements are checked when each step starts. Missing supplies or defeat stops the queue.</p>
    <div class="queueForm"><select id="queueSkill" aria-label="Skill">${Object.entries(d.skills).map(([k,v])=>'<option value="'+k+'" '+(queueSkill===k?'selected':'')+'>'+v.name+'</option>').join('')}</select>
    <select id="queueAction" aria-label="Activity">${options.map(([k,a])=>'<option value="'+k+'" '+(queueChoice===k?'selected':'')+'>'+a.name+'</option>').join('')}</select>
    <label for="queueCount">Count</label><input type="number" id="queueCount" aria-label="Action count" min="1" max="999999" step="1" value="1">
    <button data-enqueue="yes" ${s.queue.length>=30?'disabled':''}>+ Add</button></div><small id="queueError"></small>
    <div class="orderList" id="orderList">${rows||'<p>No steps yet. Add a gathering action, then a recipe.</p>'}</div>
    <div class="buttons"><span id="orderControls">${controls}</span>
    <button data-close>Close</button></div>`)
}
export function updateOrders(s,d){
  if(el('dialog').open&&el('dialog').querySelector?.('#orderList'))queueWindow(s,d,true)
}
export function orderSelect(field,s,d){
  if(field.id==='queueSkill'){queueSkill=field.value;queueWindow(s,d)}
  if(field.id==='queueAction')queueChoice=field.value
}
export function toolClick(b,s,d,game,commit){
  const x=b.dataset
  const close=()=>el('dialog').close()
  const changed=()=>{commit();return true}
  if(x.runFor){
    // Put the counted step first. Anything already queued continues after it.
    const id=x.runFor,left=Number(x.times)
    if(!validOrder(d,id,left)||s.queue.length>=30){toast('Queue full · 30 steps maximum');return true}
    const reason=blockReason(s,d,id)
    if(reason){toast(reason);return true}
    s.queue.unshift({id,left})
    if(game.runQueue())toast(d.actions[id].name+' ×'+fmt(left,false)+(s.queue.length>1?' · Then the queue':' · Then stop'))
    else{s.queue.shift();toast('Check your materials and skill level.')}
    commit()
  }else if(x.planBatch||x.appendBatch){
    batchPreview(s,d,x.planBatch||x.appendBatch,Number(x.amount||1),!!x.appendBatch,commit)
  }else if(x.orders){
    if(s.active){queueSkill=d.actions[s.active].skill;queueChoice=s.active}
    queueWindow(s,d)
  }else if(x.enqueue||x.earlier||x.unqueue||x.runOrders){
    const i=Number(x.earlier||x.unqueue)
    if(x.enqueue){
      const id=el('queueAction').value,left=Number(el('queueCount').value)
      if(!validOrder(d,id,left)||s.queue.length>=30){
        el('queueError').textContent='Enter 1–999,999 whole actions. Maximum 30 steps.'
        return true
      }
      s.queue.push({id,left})
    }else if(x.runOrders){
      if(s.scheduled&&s.running)game.pause()
      else if(game.runQueue()){close();toast('Queue started');return true}
      else {el('queueError').textContent=blockReason(s,d,s.queue[0].id)||'Check current requirements.';return true}
    }else if(s.queue[i]&&(!(s.scheduled&&s.running)||i>(x.earlier?1:0))){
      if(!i||x.earlier&&i===1)s.scheduled=false
      if(x.earlier)s.queue.splice(i-1,0,s.queue.splice(i,1)[0])
      else s.queue.splice(i,1)
    }
    commit();queueWindow(s,d)
  }else if(x.wardrobe)wardrobe(s,d)
  else if(x.forgetOutfit){
    returnGear(s,d,x.forgetOutfit);commit();wardrobe(s,d)
  }else if(x.bulk)bulkMenu(s,d)
  else if(x.sellTier||x.sellKind)bulkMenu(s,d,Number(x.sellTier??offer.rarity),x.sellKind||offer.kind)
  else if(x.sellNow){
    close()
    toast(game.bulk(offer)?'Sold '+offer.rows.length+' stacks':'Inventory changed. Review the sale again.')
    offer=null
  }else if(x.bank){tabIndex=Number(x.bank);return changed()}
  else if(x.tabEdit)tabEditor(s,Number(x.tabEdit),x.filing)
  else if(x.tabSave){
    const name=el('tabTitle').value.trim().slice(0,24),i=Number(x.tabSave)
    if(!name||s.tabs.some((t,k)=>k!==i&&t.name.toLowerCase()===name.toLowerCase())){
      el('tabError').textContent='Choose a unique, non-empty name.'
      return true
    }
    if(i===-1){
      if(x.filing)for(const t of s.tabs)t.items=t.items.filter(k=>k!==x.filing)
      s.tabs.push({name,items:x.filing?[x.filing]:[]})
    }
    else s.tabs[i].name=name
    close();return changed()
  }else if(x.dropTab){
    s.tabs.splice(Number(x.dropTab),1);tabIndex=-1;close();return changed()
  }else if(x.fileItem){
    const id=x.fileItem
    modal('Move '+d.items[id].name,`<div class="folioTabs">${s.tabs.map((t,i)=>'<button data-move="'+id+'" data-to="'+i+'">'+tabText(t.name)+'</button>').join('')}
      <button data-move="${id}" data-to="-1">Unfiled</button>${s.tabs.length<12?'<button data-tab-edit="-1" data-filing="'+id+'">+ New tab</button>':''}</div>`)
  }else if(x.move){
    for(const t of s.tabs)t.items=t.items.filter(k=>k!==x.move)
    s.tabs[Number(x.to)]?.items.push(x.move)
    close();return changed()
  }else if(x.lock){
    s.locked=s.locked.includes(x.lock)?s.locked.filter(id=>id!==x.lock):[...s.locked,x.lock]
    return changed()
  }else return false
  return true
}

function batchPreview(s,d,id,n,append,commit){
  const plan=planBatch(s,d,id,n)
  if(!plan)return
  const {steps,missing}=plan
  const issues=Object.entries(missing).map(([k,count])=>{
    const hint=d.mining.finds[k]?'Mining':k==='riverPearl'?'Fishing':Object.values(d.actions).find(a=>a.foe&&a.items[k])?.foe.name
    return 'Need '+count+' × '+d.items[k].name+(hint?' · '+hint:'')
  })
  for(const step of steps){
    const a=d.actions[step.id]
    if(!validOrder(d,step.id,step.left))issues.push('Choose a smaller batch.')
    if(level(s.xp[a.skill],false,a.skill)<a.level)issues.push(d.skills[a.skill].name+' '+a.level+' required')
    if(a.plan&&!s.items[a.plan])issues.push('Need '+d.items[a.plan].name)
    if(a.quest&&s.quests[a.quest]!=='done')issues.push(a.source)
    if(a.province&&standing(s,d,a.province).rank<2)issues.push('Trusted standing required')
  }
  if(steps.length+s.queue.length>30)issues.push('Queue full · 30 steps maximum')
  if(append&&!issues.length){
    s.queue.push(...steps)
    queueSkill=d.actions[id].skill
    queueChoice=id
    commit()
    return queueWindow(s,d)
  }
  const total=steps.reduce((ms,{id,left})=>{
    const a=d.actions[id]
    return ms+left*(workPeriod(a,s,d))
  },0)
  const choices=[1,5,10,50,100].map(count=>`<button data-plan-batch="${id}" data-amount="${count}" aria-pressed="${n===count}">×${count}</button>`).join('')
  const rows=steps.map(({id,left},i)=>{
    const a=d.actions[id]
    return `<div class="orderRow"><span>${i+1}</span><div><b>${a.name}</b><small>${d.skills[a.skill].name}</small></div><b>×${left}</b></div>`
  }).join('')
  modal('Plan batch',`<p>${d.actions[id].name} · Choose how many actions to queue.</p>
    <div class="folioTabs">${choices}</div><div class="orderList">${rows}</div>
    <b>Estimated time · ${timeText(Math.ceil(total/1000)*1000)}</b>
    <p>Uses your current bag. Bonus yields are extra. Leave room for intermediate materials.${s.queue.length?' Earlier queue steps may change your supplies.':''}</p>
    ${[...new Set(issues)].map(issue=>'<p class="minus">'+issue+'</p>').join('')}
    <button class="primary wide" data-append-batch="${id}" data-amount="${n}" ${issues.length?'disabled':''}>Add ${steps.length} ${steps.length===1?'step':'steps'} to queue</button>`)
}
