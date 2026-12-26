import { professionRank,workXP } from '../core/formulas.js'
import { workBoard,workCounts } from './board.js'
import { professionHeading } from './finder.js'
import { level,miningPeriod,veinMastery } from '../core/formulas.js'
import { el,icon,fmt,coins } from './common.js'

let vein,previousMine
export function openMine(s,data){
  if(data.actions[s.active]?.skill==='mining')vein=s.active
  else vein=Object.keys(data.actions).find(k=>data.actions[k].skill==='mining')
  previousMine=''
}
export function pickShop(s,data){
  const pick=data.mining.picks[s.pick],next=data.mining.picks[s.pick+1]
  const locked=next&&level(s.xp.mining,false,'mining')<next.level
  return `<div class="pickShop">${icon('pick',36)}<div><b>${pick.name} pickaxe</b><small>${next?'Next · '+next.name+' pickaxe · Mining '+next.level+' · '+next.speed+'% shorter swings':'Fully upgraded'}</small></div>
    ${next&&!next.price?'<button data-page="workshop" data-prof="mining">Toolwright</button>':next?`<button data-upgrade="${s.pick+1}" ${locked||s.copper<next.price?'disabled':''}>Upgrade ${coins(next.price,false)}</button>`:''}</div>`
}
export function drawMine(s,data,visible){
  const rank=level(s.xp.mining,false,'mining'),cap=data.skills.mining.cap
  if(!visible)return
  const guild=professionRank(s,data,'mining').current
  const key=[vein,guild.name,s.active,s.running,rank,s.pick,s.counts[vein],s.items[vein],s.items.pebble,s.xp.mining,s.town.follower].join('/')
  if(previousMine===key)return
  previousMine=key
  const a=data.actions[vein],active=s.active===vein,working=active&&s.running
  const locked=rank<a.level,ms=miningPeriod(a,s,data),m=veinMastery(s.counts[vein],data)
  const pick=data.mining.picks[s.pick],place=data.mining.locations[a.district]
  const veins=workBoard(s,data,'mining',{entries:Object.entries(data.actions).filter(([,v])=>v.skill==='mining'),attr:id=>`data-vein="${id}" title="${data.mining.locations[data.actions[id].district]}"`,selected:vein})
  const finds=Object.entries(data.mining.finds).map(([id,w])=>`<span title="${data.items[id].description}">${icon(data.items[id].icon,31)}${data.items[id].name} <b>${s.items[id]&&data.items[id].bound?'Found':w/100+'%'}</b></span>`).join('')
  el('mining').innerHTML=`${professionHeading(s,data,'mining')}
    <div class="mineLayout">
      <section class="workList">${veins}</section>
      <section class="frame veinView">
        <div class="mineScene district${a.district}">${icon(a.icon,150)}${s.items.pebble?'<span class="mole" title="Pebble">'+icon(data.items.pebble.icon,48)+'</span>':''}<h2>${place}</h2></div>
        <div class="mineInfo">
          <div class="between"><h2>${data.items[vein].name}</h2><span>${icon('bag')} ${fmt(s.items[vein],false)} in bag</span></div>
          <div class="between"><span>1 ore · +${rank===cap?0:workXP(a,guild)} XP</span><span>${(ms/1000).toFixed(1)}s per swing</span></div>
          <div class="track" role="progressbar" aria-label="Mining progress" aria-valuenow="0"><i id="mineFill" data-vein-id="${vein}"></i></div>
          <button class="wide ${working?'stop':'primary'}" data-route="${vein}" ${locked?'disabled':''}>${locked?'Requires Mining '+a.level:working?'Pause mining':active?'Resume mining':a.name}</button>
          ${workCounts(s,data,'mining',vein)}
          <button class="wide" data-plan-batch="${vein}">Add to queue</button>
          <div class="between"><b>Mastery ${m.rank} / ${data.mining.mastery.length-1}</b><small>${m.next?s.counts[vein]+' / '+m.next+' swings':'Max mastery'}</small></div>
          <div class="track"><i style="width:${m.progress*100}%"></i></div>
          <small>${m.bonus}% double ore · +5% per mastery rank</small>
          <div class="finds">${finds}</div>
          <div class="between"><span>${icon('pick',25)} ${pick.name} pickaxe</span><button data-page="city">Highmere smith</button></div>
        </div>
      </section>
    </div>`
}
export function selectVein(id){vein=id}
