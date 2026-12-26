import { el,icon,fmt,coins } from './common.js'
import { compileTile } from './fishSprite.js'
import { activityStars,professionRank,professionIds,commission,level } from '../core/formulas.js'

const guildMedals=[]
function medal(rank,size){
  if(!guildMedals[rank]){
    const face=['#a2acbb','#dd8856','#88d3ed','#68dca1','#b897ff','#ffbf44'][rank]
    const pixels=[
      '..rrr...rrr..','..rrrs.srrr..','...rrrsrrr...','...ssrrrss...',
      '....wwmmm....','...wmdddmw...','..wmddwddmm..','..mddwwwddm..',
      '..mdwwwwwdm..','..mddwwwddm..','..mmwdmdwmm..','...mmdddmm...','....mmmmm....'
    ]
    guildMedals[rank]=compileTile(pixels.join('\n'),{r:'#347c8d',s:'#27506c',m:face,d:'#273547',w:'#fff4c2'})
  }
  return `<svg width="${size}" height="${size}" ${guildMedals[rank]}</svg>`
}
export function rankButton(s,d,key){
  const {stars,index,current,next}=professionRank(s,d,key)
  return `<button data-page="guild" data-discipline="${key}"><span>${current.name}</span><small>Mastery · ${stars}${next?' / '+next.stars:''} stars${current.workshop?' · Home +'+current.workshop+'% XP':''}</small>${medal(index,28)}</button>`
}
export function guildPage(s,d,key){
  const {stars,index,current,next}=professionRank(s,d,key)
  const {stars:steps,ranks,commissionPerLevel}=d.professionMastery
  const ids=professionIds(d,key),total=ids.length*steps.length
  const name=d.skills[key].name,skillLevel=level(s.xp[key],false,key)
  const entries=ids.map(id=>({id,a:d.actions[id],done:s.counts[id],earned:activityStars(d,s.counts[id])}))
  const geared=entries.some(({a})=>commission(d,a))
  const tabs=Object.keys(d.tools).map(k=>`<button data-page="guild" data-discipline="${k}" aria-pressed="${key===k}">${icon('ui-'+k,24)}${d.skills[k].name}</button>`).join('')
  const track=ranks.slice(1).map((r,i)=>`<div class="guildStep ${r===next?'upNext':''}">
    ${medal(i+1,36)}<div><b>${r.name}</b><small>+${r.xp}% XP${r.every?' · Bonus every '+r.every:''}</small></div>
    <strong>${i<index?'✓':r.stars+' ★'}</strong></div>`).join('')
  const rows=entries.sort((x,y)=>x.a.level-y.a.level).map(({id,a,done,earned})=>{
    const goal=steps[earned],base=steps[earned-1]||0,fee=commission(d,a)
    const active=s.running&&s.active===id
    const bonus=current.every?current.every-done%current.every:0
    return `<button class="guildRow" data-resource="${id}" ${active?'aria-current="true"':''}>
      ${icon(a.icon,36)}<span><b>${a.label||a.name}</b><small>${active?'Active':(a.level>skillLevel?'Requires Lv. ':'Lv. ')+a.level} · ${fmt(done,false)} done</small></span>
      <span class="starStrip" aria-label="${earned} of ${steps.length} stars"><strong>${'★'.repeat(earned)}</strong>${'☆'.repeat(steps.length-earned)}
      <small>${goal?fmt(goal-done,false)+' to next star':'Complete'}</small></span>
      <span class="guildBar"><i style="width:${goal?100*(done-base)/(goal-base):100}%"></i></span>
      ${bonus?`<small class="guildBonus">${fee?coins(fee,false,true):'+1 output'} in ${bonus}</small>`:''}</button>`
  }).join('')
  el('guild').innerHTML=`<div class="skillHead"><h1>Profession mastery</h1></div>
    <div class="guildTabs">${tabs}</div>
    <div class="guildLayout"><section class="frame guildRanks">
      <div class="guildHero">${medal(index,66)}<div><small>${name} · ${stars} / ${total} ★</small><h2>${current.name}</h2>
      ${next?next.stars-stars+' stars to '+next.name:'All passives unlocked'}</div></div>
      ${track}
      <p>Each rank replaces the previous bonus. It applies to all ${name} activities, alongside your tools and recipe bonuses.</p>
      <p>Bonus actions give one extra output.${geared?' Equipment earns '+commissionPerLevel+' copper per recipe level instead.':''} Each activity has its own counter.</p>
      <button data-page="${key}" class="wide">Open ${name}</button>
    </section><section class="frame guildBook"><h2>${name} records</h2>
      <p>Earn a star at ${steps.map(n=>fmt(n,false)).join(' · ')} completions of each activity. Select a row to preview it.</p>
      ${rows}</section></div>`
}
