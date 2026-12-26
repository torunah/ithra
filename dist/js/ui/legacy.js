import {level} from '../core/formulas.js'
import {legacyStanding,legacyPoints,legacyScore,mountReady,storyIssue,legacyDo} from '../systems/legacy.js'
import {icon,coins,fmt} from './common.js'
import {mountArt} from './mounts.js'

let legacyTab='factions'
const legacyTabs={factions:'Factions',weapons:'Legendaries',stable:'Mounts',trades:'Specializations',house:'Account'}
const legacyMeter=(n,max)=>`<div class="lgMeter"><i style="width:${Math.min(100,n*100/max)}%"></i></div>`
const legacyButton=(op,key,text,arg='',disabled=false)=>`<button data-legacy="${op}" data-lg-key="${key}" data-lg-value="${arg}" ${disabled?'disabled':'class="primary"'}>${text}</button>`
function legacyRoute(d,id,label){
  const a=d.actions[id]
  const link=a.rooms?'data-page="dungeons" data-mode="'+(id.startsWith('heroic_')?'heroic':'normal')+'"':a.region?'data-area-key="'+a.region+'" data-gather-site="yes"':'data-hunts-key="'+a.zone+'"'
  return `<button ${link}>${label||a.foe?.name||a.name}<span aria-hidden="true">↗</span></button>`
}
function legacyFactions(s,d){
  const l=d.legacy
  return `<p>All earlier hunts, expeditions and clears count. Collect each rank in order to earn materials, unlock a weapon story and tame a mount.</p>
    <div class="lgGrid">${Object.entries(l.factions).map(([id,f])=>{
    const {rep,rank,next}=legacyStanding(s,d,id),material=d.items[f.cache]
    const story=Object.values(l.stories).find(t=>t.faction===id)
    const mount=Object.entries(l.mounts).find(([,m])=>m.faction===id)
    return `<article><div class="lgTitle">${icon(f.icon,40)}<div><small>${l.standings[rank-1]?.[1]||'Stranger'}</small><h2>${f.name}</h2></div></div>
      <p>${f.line}</p>
      <section><div class="between"><b>${fmt(rep,false)} rep</b><small>${next?next[1]+' · '+fmt(next[0],false):'Sworn'}</small></div>
      ${legacyMeter(rep,next?.[0]||1)}</section>
      <div class="lgTasks">${Object.entries(f.tasks).map(([k,n])=>`<div>${legacyRoute(d,k,d.actions[k].name.replace(/^Fight /,''))}<b>+${n}</b></div>`).join('')}</div>
      <div class="lgFoot"><small>Trusted · ${story.item}<br>Sworn · ${mount[1].name}</small>
      ${next?legacyButton('pledge',id,icon(material.icon,22)+' Claim '+next[2]+' × '+material.name,rank,rep<next[0]):legacyButton('tab','stable','Visit stable')}</div>
    </article>`
  }).join('')}</div>`
}
function legacyStories(s,d){
  const l=d.legacy,rules=l.story
  return `<p>Reach Combat 60 and Trusted standing. Accept each chapter on its hero. The final reward is bound and arrives in your inventory.</p>
    <div class="lgGrid">${Object.entries(l.stories).map(([role,story])=>{
    const p=s.legacy.stories[role],phase=p?.stage??-1,weapon=d.items['legend_'+role]
    const issue=storyIssue(s,d,role),boss=d.actions[story.boss].foe
    const stages=[[boss.name,p?.count||0,rules.kills,story.boss],[d.items[story.material].name,s.items[story.material],rules.materials,'gather_'+story.material.slice(4)],[d.actions[rules.final].name,p?.count||0,rules.clears,rules.final]]
    return `<article><div class="lgTitle">${icon(weapon.icon,42)}<div><small>${d.classes[role].name} · ${l.factions[story.faction].name}</small><h2 class="lgOrange">${weapon.name}</h2></div></div>
      <div><b>${story.name}</b><p>${phase===3?'The story is complete.':story.tale[Math.max(phase,0)]}</p></div>
      <div class="lgTasks">${stages.map(([label,have,n,id],i)=>`<div>${legacyRoute(d,id,label)}<b>${phase>i?'✓':(phase===i||i===1?Math.min(have,n):0)+' / '+n}</b></div>`).join('')}</div>
      <div class="lgFoot"><small>${weapon.weapon.min}–${weapon.weapon.max} · ${weapon.weapon.swing/1000}s · ${Object.entries(weapon.stats).map(([k,n])=>'+'+n+' '+k.replace('spellPower','spell power')).join(' · ')}<br>${weapon.proc.name} · ${weapon.proc.chance}% for ${weapon.proc.power}% bonus damage</small>
      ${legacyButton('quest',role,issue||['Accept story','Turn in hunt','Deliver '+rules.materials+' × '+d.items[story.material].name,'Claim weapon'][phase+1],phase,!!issue)}</div>
    </article>`
  }).join('')}</div>`
}
function legacyStable(s,d){
  const x=s.legacy,l=d.legacy
  return `<p>${x.mounts.length} / ${Object.keys(l.mounts).length} collected · Cosmetic mounts travel with every hero. You can still bring a companion.</p>
    <div class="lgGrid">${Object.entries(l.mounts).map(([id,m])=>{
    const riding=x.mount===id,owned=x.mounts.includes(id)
    const hint=m.rank?'Legacy rank · '+l.ranks[m.rank][1]:m.faction?'Sworn · '+l.factions[m.faction].name:Object.entries(m.wins).map(([k,n])=>l.events[k]+' '+Math.min(n,s.raids?.wins?.[k]||0)+' / '+n).join(' · ')
    return `<article class="lgMount ${riding?'lgActive':''}">${mountArt(id,92)}<div><h2>${m.name}</h2><small>${hint}</small></div>
      ${legacyButton('ride',id,riding?'Dismount':owned?'Ride':mountReady(s,d,id)?'Collect & ride':'Locked','',!owned&&!mountReady(s,d,id))}</article>`
  }).join('')}</div>`
}
function legacyTrades(s,d){
  const l=d.legacy,t=l.trade
  return `<p>Choose a path at profession level ${t.level}. The first choice is free. Switching costs ${coins(t.fee)} and preserves practice. Level 20+ actions build practice. At ${fmt(t.mastery,false)} practice the bonus doubles. Collect materials here when ready. Coin arrives automatically.</p>
    <div class="lgGrid lgTrades">${Object.entries(l.disciplines).map(([key,[material,coin,item]])=>{
    const practice=s.legacy.disciplines[key],lv=level(s.xp[key],false,key)
    return `<article><div class="lgTitle">${icon('ui-'+key,34)}<div><small>Level ${lv}</small><h2>${d.skills[key].name}</h2></div><button data-page="${key}">Train ↗</button></div>
      ${[material,coin].map((name,i)=>{
      const active=practice?.path===i,n=practice?.practice[i]||0,amount=n>=t.mastery?2:1,locked=lv<t.level
      return `<div class="lgPath ${active?'lgActive':''}"><div class="between"><b>${name}</b>
      ${legacyButton('learn',key,active?'Active':locked?'Lv. '+t.level:practice?'Switch '+coins(t.fee):'Choose',i,active||locked||!!practice&&s.copper<t.fee)}</div>
      <small>${i?coins(t.pay*amount)+' per action':'+'+amount+' '+d.items[item].name+' every '+t.steps+' actions'} · ${n>=t.mastery?'Mastered':fmt(n,false)+' / '+fmt(t.mastery,false)}</small>
      ${legacyMeter(n,t.mastery)}</div>`
    }).join('')}${practice?.pending?legacyButton('collect',key,icon(d.items[item].icon,22)+' Collect '+fmt(practice.pending,false)+' × '+d.items[item].name):''}</article>`
  }).join('')}</div>`
}
function legacyAccount(s,d){
  const x=s.legacy,l=d.legacy
  return `<p>All heroes in this save contribute to one legacy. Points never expire or get spent. Each claimed rank adds one copper per level 20+ action, including while offline.</p>
    <div class="lgGrid lgTrades"><article><h2>Legacy points</h2><p>One per faction rank, specialization, mastered path and mount. Two per level 60 class and four per legendary story.</p>
    ${Object.entries(legacyScore(s,d)).map(([label,n])=>`<div class="between"><span>${label}</span><b>${n} pts</b></div>`).join('')}</article>
    <article><h2>Rank rewards</h2>${l.ranks.map(([n,name],i)=>`<div class="between"><span>${n} · ${name}</span><b>${x.rank>=i?'✓ ':''}+${coins(i)}</b></div>`).join('')}</article></div>`
}
const legacyViews={factions:legacyFactions,weapons:legacyStories,stable:legacyStable,trades:legacyTrades,house:legacyAccount}
export function legacyPage(s,d){
  const rank=s.legacy.rank,ranks=d.legacy.ranks,points=legacyPoints(s,d),next=ranks[rank+1]
  return `<div class="lgBook">
    <div class="lgBanner">${s.legacy.mount?mountArt(s.legacy.mount,58):icon('ui-trophy',44)}
    <div><small>Legacy · Rank ${rank}</small><h1>${ranks[rank][1]}</h1></div>
    <section><div class="between"><b>${points} pts</b><small>${next?next[1]+' · '+next[0]:'Highest rank'}</small></div>${legacyMeter(points,next?.[0]||1)}</section>
    ${next&&points>=next[0]?legacyButton('advance',rank,'Claim rank'):rank?'<b>+'+coins(rank)+' / Lv. 20+ action</b>':legacyTab==='house'?'':legacyButton('tab','house','How to earn points')}</div>
    <div class="lgTabs">${Object.entries(legacyTabs).map(([key,label])=>`<button data-legacy="tab" data-lg-key="${key}" aria-pressed="${legacyTab===key}">${label}</button>`).join('')}</div>
    ${legacyViews[legacyTab](s,d)}</div>`
}
export function legacyClick(button,s,d){
  const {legacy:op,lgKey:key,lgValue:arg}=button.dataset
  if(op==='tab'&&Object.hasOwn(legacyTabs,key)){legacyTab=key;return ''}
  return legacyDo(s,d,op,key,arg)
}
