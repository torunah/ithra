import { professionRank,workXP } from '../core/formulas.js'
import { workPeriod,tradePrice } from '../core/formulas.js'
import { professionHeading } from './finder.js'
import { level,duration,fishMastery } from '../core/formulas.js'
import { scenery } from './scenery.js'
import { el,icon,coins,fmt } from './common.js'

let shoal
export function openFishing(s,d,id){
  shoal=id||(d.actions[s.active]?.skill==='fishing'?s.active:Object.keys(d.actions).find(k=>d.actions[k].skill==='fishing'))
}
export function drawFishing(s,d,visible){
  const rank=level(s.xp.fishing),cap=d.skills.fishing.cap
  el('fishNav').textContent=rank+' / '+cap
  if(!visible)return
  const guild=professionRank(s,d,'fishing').current
  const a=d.actions[shoal],f=d.items[shoal],m=fishMastery(s.counts[shoal],d)
  const active=s.active===shoal,locked=rank<a.level
  const old=el('waters'),top=old?.scrollTop||0,left=old?.scrollLeft||0
  const list=d.fishing.waters.map((water,i)=>{
    const entries=Object.entries(d.actions).filter(([,v])=>v.skill==='fishing'&&v.water===i)
    return `<h3>${water}</h3>`+entries.map(([key,v])=>`<button data-shoal="${key}" aria-pressed="${key===shoal}" title="${water}">
      ${icon(v.icon,44)}<span>${v.label}<small>${workPeriod(v,s,d)/1000}s · ${fmt(s.counts[key],false)} casts</small></span>
      <small>${rank<v.level?icon('lock',13):key===s.active&&s.running?icon('play',14):''} Lv. ${v.level}</small></button>`).join('')
  }).join('')
  el('fishing').innerHTML=`${professionHeading(s,d,'fishing')}
    <div class="mineLayout">
      <section class="frame"><div class="between mineTitle"><h2>Fishing waters</h2><b>Level ${rank} / ${cap}</b></div><div class="veins" id="waters">${list}</div></section>
      <section class="frame veinView">
        <div class="illustration fishScene water${a.water}">${scenery('water',a.water)}${icon(f.icon,178)}<h2>${a.place}</h2></div>
        <div class="mineInfo">
          <div class="between"><h2>${f.name}</h2><span>${icon('bag')} ${fmt(s.items[shoal],false)} in bag</span></div>
          <div class="between"><span>1 fish · +${rank===cap?0:workXP(a,guild)} XP</span><span>${workPeriod(a,s,d)/1000}s per cast</span></div>
          <div class="track" role="progressbar" aria-label="Fishing progress" aria-valuenow="0"><i id="fishFill" data-shoal="${shoal}"></i></div>
          <button class="wide ${active&&s.running?'stop':'primary'}" data-route="${shoal}" ${locked?'disabled':''}>${locked?'Requires Fishing '+a.level:active?s.running?'Pause fishing':'Resume fishing':'Cast line'}</button>
          <div class="between"><b>Mastery ${m.rank} / ${d.fishing.mastery.length-1}</b><small>${m.next?s.counts[shoal]+' / '+m.next+' casts':'Max mastery'}</small></div>
          <div class="track"><i style="width:${100*m.progress}%"></i></div>
          <small>${m.bonus}% double catch · +${d.fishing.doublePerRank}% per rank</small>
          <div class="finds"><span>${icon('fish-pearl',23)} Moon pearl <b>${d.fishing.pearlChance*100}%</b></span><span>Lanternfin ${s.tools.fishing||0}%</span><span>Sale per fish ${coins(tradePrice(d,'goods',shoal,'sell',s),false)}</span></div>
          <div class="between"><span>Trail rations ×${s.items.ration}</span><button data-pack-fish="${shoal}" ${s.items[shoal]?'':'disabled'}>Pack 1 fish → ${a.rations} ration${a.rations===1?'':'s'}</button></div>
          <button data-page="city" data-stall="goods">Visit Trading Post</button>
        </div>
      </section>
    </div>`
  el('waters').scrollTop=top
  el('waters').scrollLeft=left
}
