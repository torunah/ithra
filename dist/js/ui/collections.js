import { raidPortrait } from './raids.js'
import { gradePlan,wornGrade } from '../systems/quality.js'
import { honourBook,honourTabs } from './achievements.js'
import { fieldRecords } from '../systems/collections.js'
import { bestOutfit,reachableGear } from '../systems/equipment.js'
import { armoryStatsView } from './armory.js'
import { el,icon,modal,fmt } from './common.js'

const folios={log:'Completion log',beasts:'Bestiary',items:'Items',quests:'Quests',seals:'Seals',secrets:'Discoveries',pets:'Companions'}
function recordBar(name,rows,key){
  const n=rows.filter(r=>r.done).length
  const tag=key?'button':'div'
  return `<${tag} class="recordBar" ${key?'data-folio="'+key+'"':''}>
    <span>${name}</span><b>${n} / ${rows.length}</b>
    <i><em style="width:${100*n/rows.length}%"></em></i></${tag}>`
}
function recordLine(src,name,detail,status,done,attrs='',style=''){
  const tag=attrs?'button':'div'
  return `<${tag} class="recordLine ${done?'logged':'undiscovered'}" ${attrs}>
    ${icon(src,36)}<span><b class="${style}">${name}</b><small>${detail}</small></span><strong>${status}</strong></${tag}>`
}
export function collectionBook(s,d,tab='log',missing=false,group='all',pageNo=0){
  if(tab==='awards'||tab==='titles')return honourBook(s,d,tab,group,missing)
  const lists=fieldRecords(s,d),all=Object.values(lists).flat()
  const link=(title,key,active,filter=false,category='all',num=0)=>
    `<button data-folio="${key}" data-missing="${+filter}" data-group="${category}" data-num="${num}" aria-pressed="${active}">${title}</button>`
  const tabs=Object.entries(folios).map(([k,title])=>link(title,k,k===tab)).join('')
  let content=''
  if(tab==='log'){
    const pct=Math.floor(1000*all.filter(x=>x.done).length/all.length)/10
    content=recordBar('Aelvar · '+pct+'%',all)+Object.entries(lists).map(([k,rows])=>recordBar(folios[k]+' ›',rows,k)).join('')+
      '<p>Defeat each enemy, collect each item, finish quests and claim region seals. Each discovery counts once, even after selling or using an item.</p><small>Earlier saves use recorded kills, completed runs, guaranteed rewards, recent finds and owned items. Recollect any missing finds.</small>'
  }else{
    const rows=lists[tab]
    content=recordBar(folios[tab],rows)+'<div class="folioTabs">'+link('All',tab,!missing,false,group)+link('Missing',tab,missing,true,group)+'</div>'
    const category=r=>r.item?.slot?'gear':r.item?.heal?'food':'goods'
    if(tab==='pets')content+='<button class="wide" data-page="hall" data-wing="pets">View odds &amp; choose companion</button>'
    if(tab==='items')content+='<div class="folioTabs">'+Object.entries({all:'Everything',gear:'Equipment',food:'Food',goods:'Other'}).map(([key,title])=>link(title,tab,key===group,missing,key)).join('')+'</div>'
    const filtered=rows.filter(r=>(!missing||!r.done)&&(group==='all'||category(r)===group))
    if(!filtered.length)content+='<p>Nothing missing here.</p>'
    if(tab==='items'){
      filtered.sort((a,b)=>a.item.name.localeCompare(b.item.name))
      const last=Math.max(0,Math.ceil(filtered.length/16)-1),num=Math.min(pageNo,last)
      const pager=last?`<div class="between">${num?link('‹ Prev',tab,false,missing,group,num-1):'<span></span>'}<small>Page ${num+1} of ${last+1}</small>${num<last?link('Next ›',tab,false,missing,group,num+1):'<span></span>'}</div>`:''
      content+=pager+filtered.slice(num*16,num*16+16).map(({item,from,done})=>recordLine(item.icon,item.name,from,done?'Found':'Missing',done,'','tier'+(item.rarity??1))).join('')+pager
    }else if(tab==='beasts'){
      let area=''
      for(const {id,f,kills,group:zone,done,expedition} of filtered){
        if(area!==zone){area=zone;content+='<h3>'+area+'</h3>'}
        const stats='Lv. '+f.level+(f.boss?' · Boss':f.rare?' · Rare':'')+' · '+f.health+' HP · '+f.min+'–'+f.max+' damage'
        if(expedition){
          content+='<button class="recordLine '+(done?'logged':'undiscovered')+'" data-expedition="'+id+'">'+raidPortrait(f.art)+'<span><b>'+f.name+'</b><small>'+stats+' · '+f.move.element+' ›</small></span><strong>'+fmt(kills,false)+' clears</strong></button>'
          continue
        }
        content+=recordLine(f.art+'.png',f.name,stats+(f.loot?' · Loot ›':' · '+f.title),fmt(kills,false)+(kills===1?' kill':' kills'),done,f.loot?'data-loot="'+id+'" data-codex="beasts'+(+missing)+'"':'')
      }
    }else content+=filtered.map(r=>recordLine(r.icon,r.name,r.detail,r.done?'Complete':'Missing',r.done)).join('')
  }
  modal('Achievements &amp; Titles',honourTabs('log')+'<div class="folioTabs">'+tabs+'</div><section class="fieldBook">'+content+'</section>')
}

export function outfitPreview(s,d,mode){
  const next=bestOutfit(s,d,mode),before=armoryStatsView(s,d),after=armoryStatsView(reachableGear(s,d),d,next)
  const grades=gradePlan(reachableGear(s,d),next,true).worn
  const changes=Object.keys(next).filter(k=>s.equipped[k]!==next[k]||wornGrade(s,k)!==(grades[k]||0))
  const tabs=Object.entries({balanced:'Balanced',damage:'Damage',survival:'Survival'}).map(([id,label])=>
    `<button data-best="${id}" aria-pressed="${id===mode}">${label}</button>`).join('')
  const rows=changes.map(k=>{
    const item=d.items[next[k]]
    return recordLine(item.icon,item.name+(grades[k]?' · '+grades[k]+'%':''),'Replaces '+(d.items[s.equipped[k]]?.name||'empty slot'),d.slots[k],true,'','tier'+item.rarity)
  }).join('')
  modal('Equip Best',`<div class="folioTabs">${tabs}</div>
    <p>${mode==='balanced'?'Balances estimated damage and effective health.':mode==='damage'?'Prioritizes estimated single-target damage.':'Prioritizes effective health against physical damage.'} Uses equipped gear, inventory and overflow, including set bonuses.</p>
    <div class="between"><span>Estimated DPS</span><b>${before.stats.dps.toFixed(2)} → ${after.stats.dps.toFixed(2)}</b></div>
    <div class="between"><span>Effective HP</span><b>${before.ehp} → ${after.ehp}</b></div>
    <section class="fieldBook">${rows||'<p>No upgrades found for this preference.</p>'}</section>
    <div class="buttons"><button data-close>Close</button>${changes.length?'<button class="primary" data-apply-best="'+mode+'">Equip '+changes.length+' pieces</button>':''}</div>`)
  el('dialog').scrollTop=0
  return next
}
