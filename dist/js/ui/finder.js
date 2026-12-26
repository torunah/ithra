import { rankButton } from './professions.js'
import { toolShortcut } from './tools.js'
import { el,icon,modal,fmt } from './common.js'
import { level,skillCurve,craftLimit } from '../core/formulas.js'

// A destination only opens a preview. Starting an action always takes another click.
const destinations=[
  ['journey','Journey · Next objectives','compass'],
  ['raids','Raids · World bosses · Ember Spire','ui-dungeons'],
  ['fort','Larkhold · Fort · Buildings','ui-carpentry'],
  ['legacy','Legacy · Factions · Legendary weapons · Mounts · Specializations','ui-trophy'],
  ['hall','Guild Hall · Crafting orders','ui-quest'],
  ['guild','Profession mastery','ui-trophy'],
  ['workshop','Profession tools','anvil'],
  ['hunts','Combat','ui-adventuring'],['inventory','Inventory','ui-inventory'],
  ['equipment','Equipment','ui-equipment'],['classes','Hero roster','helm'],
  ['dungeons','Dungeons','ui-dungeons'],['home','Adventuring','compass'],
  ['city','Trading Post','ui-city','goods'],['city','Quests','ui-quest','quests'],
  ['city','Training Quarter','ui-adventuring','training'],['city','Ember & Anvil','anvil','forge'],
  ['beginner','Beginner guide · How to play','book'],['stats','Statistics','ui-book'],['unlocks','Unlocks','lock'],['rates','Session rates','star'],
  ['armory','Armory · Loot guide · Gear sets','book'],['finds','Loot history','ui-quest'],
  ['mastery','Mastery & talents','ui-gem'],['journal','Journal','ui-book'],['settings','Settings','ui-settings']
]
export function finderResults(s,d,query){
  const words=query.trim().toLowerCase().split(/\s+/)
  const rows=[]
  function add(name,detail,art,attr,more=''){
    const text=[name,detail,more].join(' ').toLowerCase()
    if(!words.every(w=>text.includes(w)))return
    rows.push({name,detail,art,attr,priority:name.toLowerCase().startsWith(words[0])?0:1})
  }
  add('Achievements &amp; Titles','Hero milestones','ui-trophy','data-folio="awards"','collections')
  add('Titles','Equip a title','seal','data-folio="titles"')
  add('Completion log','Records and Bestiary','book','data-folio="log"','collections')
  add('Market charters','Highmere','shop','data-page="hall" data-wing="charters"')
  add('Profession pets · Companions','Highmere','pet-fishing','data-page="hall" data-wing="pets"')
  add('My home · Lantern Cottage','Highmere','ui-city','data-page="hall" data-wing="house"')
  for(const [page,name,art,stall] of destinations)add(name,stall?'Highmere':'Open page',art,'data-page="'+page+'"'+(stall?' data-stall="'+stall+'"':''))
  for(const [key,skill] of Object.entries(d.skills)){
    if(d.tools[key])add(skill.name,'Level '+level(s.xp[key],false,key)+' / '+skill.cap,skill.icon,'data-page="'+key+'"')
  }
  for(const [key,z] of Object.entries(d.zones))add(z.name,'World Zones · Lv. '+z.range.join('–'),'ui-world','data-area-key="'+key+'"',d.provinces[key]?.town)
  for(const [id,a] of Object.entries(d.actions)){
    if(a.foe){
      const label=a.rooms?a.name:a.foe.name
      add(label,(a.siege?'Fort battle':a.rooms?'Dungeon':d.zones[a.zone].name)+' · Lv. '+a.foe.level,a.foe.art+'.png',a.siege?'data-fort-tab="battles"':a.rooms?'data-page="dungeons" data-mode="'+(a.heroic?'heroic':'normal')+'"':'data-hunts-key="'+a.zone+'"',a.foe.name)
    }else if(d.tools[a.skill]){
      const info=a.inputs?' · '+craftLimit(s,a,id)+' ready':''
      add(a.label||a.name,d.skills[a.skill].name+' · Lv. '+a.level+info,a.icon,'data-resource="'+id+'"',a.name+' '+Object.keys(a.inputs||{}).map(k=>d.items[k].name).join(' '))
    }
  }
  const results=(query.trim()?rows:rows.slice(0,22)).sort((a,b)=>a.priority-b.priority)
  el('findList').innerHTML=results.map(r=>`<button ${r.attr}>${icon(r.art,28)}<span>${r.name}<small>${r.detail}</small></span>${icon('right',14)}</button>`).join('')||'<p>No results. Try a skill, ingredient or region.</p>'
  el('findList').scrollTop=0
}
export function openFinder(s,d){
  modal('Quick find','<input id="findGame" type="search" aria-label="Search Ithra" placeholder="Skill, recipe, ingredient, enemy or zone…" autocomplete="off"><div id="findList"></div>')
  finderResults(s,d,'')
  el('findGame').focus()
}
export function professionHeading(s,d,skill){
  const rank=level(s.xp[skill],false,skill),info=d.skills[skill]
  const next=Object.values(d.actions).filter(a=>a.skill===skill&&a.level>rank).sort((a,b)=>a.level-b.level)[0]
  const target=next?.level||info.cap
  const gap=skillCurve(skill)[target]-s.xp[skill]
  const cap=rank>=info.cap,curve=skillCurve(skill),span=cap?1:curve[rank+1]-curve[rank]
  return `<div class="workHeading"><h1>${icon(info.icon,40)}${info.name}</h1>
   <div class="workLevel"><div class="track" role="progressbar" aria-label="${info.name} experience" aria-valuemin="0" aria-valuemax="100"><i style="width:${cap?100:100*(s.xp[skill]-curve[rank])/span}%"></i></div>
   <small>${cap?'Max level · '+fmt(s.xp[skill],false)+' XP':fmt(curve[rank+1]-s.xp[skill],false)+' XP to level '+(rank+1)}</small></div>
   <strong class="workRank" title="Level ${rank} of ${info.cap}">${rank}<small> / ${info.cap}</small></strong>
   <div class="workLinks">${toolShortcut(s,d,skill)}${rankButton(s,d,skill)}${petShortcut(s,d,skill)}
   <button data-command="unlocks"><span>${next?'Next · '+(next.label||next.name):gap?'Next · Max level':'Max level reached'}</span>
   <small>Lv. ${target}${gap>0?' · '+fmt(gap,false)+' XP left':''}</small>${icon('right',14)}</button>
   <button data-command="stats"><span>Records</span><small>${info.name} totals</small>${icon('book',26)}</button></div></div>`
}

function petShortcut(s,d,key){
  const pet=s.town.follower,w=d.wildlife
  if(!pet&&!w.habitats[key])return ''
  const caption=w.habitats[key]?'Encounter · 1 / '+w.encounter:'Companion'
  return `<button data-page="hall" data-wing="pets"><span>${pet?w.habitats[pet].name:'Companions'}</span>
    <small>${caption}</small>${icon('pet-'+(pet||key),34)}</button>`
}
