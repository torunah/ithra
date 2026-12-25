import { icon,coins } from './common.js'
import { compileTile } from './fishSprite.js'
import { projectOffer,materialIssue } from '../systems/highmere.js'

const cottageArt=compileTile(`................s....
...............s.....
.............ss......
.......rr.....bb.....
......rwwr....dd.....
.....rwgggrrrrbbrr...
....rwgffggrrrrrrrr..
...rwggffgggrprrrrpr.
..rwgggggggggrrrprrrr
.rrrrrrrrrrrrrppppppp
..bwbwwwwwbwbddwddwb.
..bwbwbbbwwbwbfffffwb.
..bwbwdtdwbwbdfdfdwb.
.gbwbwdtdwbwbfffffwb.
ggbwbwdtfwbwbdwdwdwb.
ggbbbbdtwdbbbbbbbbbbgg
.ggssstttssssssssgggg
...ggtttttgggggggg...`,{
  s:'#96abae',b:'#59363e',r:'#bd5135',p:'#843445',w:'#f4cc84',f:'#ffed85',
  t:'#a36745',g:'#458576',d:'#724246'
})
export function buildingCost(s,d,p,plan){
  return `<div class="buildCosts">${Object.entries(p.materials).map(([id,n])=>{
    const issue=materialIssue(s,d,id,n),missing=n-s.items[id]
    const body=`${icon(d.items[id].icon,26)}<span><b>${d.items[id].name} · ${s.items[id]} / ${n}</b>
      <small>${missing>0&&plan?'Plan '+missing:issue||'Ready'}</small></span>`
    return plan&&missing>0?`<button data-plan-batch="${id}" data-amount="${missing}">${body}</button>`:`<div>${body}</div>`
  }).join('')}</div>`
}
export function cottageView(s,d){
  const built=s.town.built,ids=Object.keys(d.hall.buildings)
  return `<div class="guildHero"><svg width="104" height="90" ${cottageArt}</svg>
    <div><small>Millstream Lane · Highmere</small><h2>Lantern Cottage</h2>
    ${built.length} / ${ids.length} built · ${coins(s.copper,false)}</div></div>
    <p>${built.length?'Choose a workshop to improve.':'Build the cottage to unlock three workshops.'} Each stage adds 5% XP, including offline. Select missing supplies to plan a batch.</p>
    <div class="homePlans">${ids.map(id=>{
      const p=projectOffer(s,d,id),done=built.includes(id)
      return `<section class="frame guildBook"><div class="hallItem">${icon(p.icon,36)}
        <div><h2>${p.name}</h2><small>${p.detail}</small></div></div>
        ${done?'<strong>Built · Active</strong>':buildingCost(s,d,p,true)+
          `<div class="between">${coins(p.price,false)}<button data-review="${id}" ${p.issue?'disabled':''}>${p.issue||'Review'}</button></div>`}
      </section>`
    }).join('')}</div>`
}
