import { heroPortrait,heldGear } from './heroArt.js'
import { compareView } from './armory.js'
import { icon,modal } from './common.js'

// Class gear is shown on its own class, everything else on the current hero.
const wearer=(s,item)=>item.role||item.weaponRole||s.role
const outfitOf=(s,role)=>(role===s.role?s.equipped:s.loadouts?.[role])||{}
const gearOf=(d,role,worn)=>Object.values(heldGear(d,role,worn)).join('/')
export function showsOnHero(s,d,id){
  const item=d.items[id],role=item&&wearer(s,item)
  if(!item?.slot||!role)return false
  return !['ring','neck','trinket'].includes(item.slot)&&(item.slot!=='off'||role==='vanguard')&&(item.slot!=='main'||role!=='ranger')&&(item.slot!=='ranged'||role==='ranger')
}
function picture(d,role,worn,label,mark=''){
  return `<figure class="${mark}" role="img" aria-label="${label}">${heroPortrait(d,role,worn)}<figcaption>${label}</figcaption></figure>`
}
// Two pictures, before and after. One is enough when nothing would change.
export function tryOnView(s,d,id){
  if(!showsOnHero(s,d,id))return ''
  const item=d.items[id],role=wearer(s,item),now=outfitOf(s,role),next={...now,[item.slot]:id}
  const same=gearOf(d,role,now)===gearOf(d,role,next),name=role===s.role?'':d.classes[role].name+' · '
  return `<div class="tryOn">${same?picture(d,role,now,name+'Worn now'):picture(d,role,now,name+'Now')+'<i aria-hidden="true">→</i>'+picture(d,role,next,'With it','new')}</div>`
}
export function smallLook(s,d,id){
  if(!showsOnHero(s,d,id))return ''
  const item=d.items[id],role=wearer(s,item)
  return `<span class="smallLook" aria-hidden="true">${heroPortrait(d,role,{...outfitOf(s,role),[item.slot]:id})}</span>`
}
export function setLook(s,d,set){
  if(!set.role)return ''
  const worn={...outfitOf(s,set.role)}
  for(const id of set.ids)worn[d.items[id].slot]=id
  return `<div class="tryOn">${picture(d,set.role,worn,'Full set','new')}</div>`
}
// In shops and gear lists the item picture opens the preview.
export function tryTile(s,d,id,size){
  const item=d.items[id],art=icon(item.icon,size)
  return showsOnHero(s,d,id)?`<button class="tile tryTile tier${item.rarity}" data-try="${id}" aria-label="Try on ${item.name}" title="Try on">${art}<i>${icon('helm',16)}</i></button>`:`<div class="tile">${art}</div>`
}
export function openTryOn(s,d,id){
  const item=d.items[id]
  if(!item||!showsOnHero(s,d,id))return
  modal(item.name,`<p>${d.rarities[item.rarity]} · ${d.slots[item.slot]} · Combat ${item.requiredCombat||1}</p>${tryOnView(s,d,id)}
    <div class="diff">${s.equipped[item.slot]===id?'':compareView(s,d,item.slot,id)}</div><button class="primary wide" data-close>Close</button>`)
}
