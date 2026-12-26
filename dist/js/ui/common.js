import { petSprite } from './petArt.js'
import { timberSprite } from './timberArt.js'
import { bowSprite,hasBowArt } from './bowArt.js'
import { relicSprite,hasRelicArt } from './relicArt.js'
import { jewelSprite,hasJewelArt } from './jewelArt.js'
import { armorySprite,hasArmoryArt } from './armoryArt.js'
import { hasWornArt,wornSprite } from './wornArt.js'
import { gearIcon,armoryGlyph } from './gearIcons.js'
import { splitCoins } from '../core/formulas.js'

export const el=id=>document.getElementById(id)
const shapes={
  compass:'M12 3a9 9 0 1 1-.01 0M16 8l-2.8 5.2L8 16l2.8-5.2Z',
  bag:'M5 10a7 7 0 0 1 14 0l2 10H3ZM9 5V2h6v3M7 14h10v6',
  pick:'M3 21 17 7M7 3q11-1 14 14L7 3Z',
  shop:'M4 10v11h16V10M2 9l2-6h16l2 6q-2 4-5 1-3 3-5 0-3 3-5 0-3 3-5-1ZM9 21v-6h6v6',
  star:'m12 2 3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1Z',
  lock:'M6 11h12v10H6ZM8 11V8a4 4 0 1 1 8 0v3',
  trail:'M2 19 9 5l4 8 3-5 6 11M6 12l3 2 2-3M7 21h10',
  tower:'M5 21h14l-2-12H7ZM7 9 4 6V3h3v2h3V3h4v2h3V3h3v3l-3 3M10 21v-5q2-3 4 0v5M12 11v1',
  menu:'M3 5h18M3 12h18M3 19h18',right:'M5 12h14m-6-6 6 6-6 6',
  pause:'M8 5v14M16 5v14',play:'M6 4v16l13-8Z',clock:'M12 2a10 10 0 1 1-.01 0M12 6v6l4 2',
  pin:'M12 22S4 14 4 9a8 8 0 1 1 16 0q0 5-8 13ZM12 6a3 3 0 1 0 .01 0',
  x:'M5 5l14 14M5 19 19 5'
}
import { fishSprite } from './fishSprite.js'
import { dishSprite } from './dishes.js'
const emblems = ['adventuring','world','dungeons','wayfinding','mining','fishing','cooking','smithing','inventory','equipment','city','quest','trophy','book','gem','settings']
import { runeSprite } from './runeArt.js'
// Menu pictures drawn by tools/atlas/icons.py, and older small names shown with the matching emblem.
const drawnIcons={'ui-woodcutting':'ui-woodcutting','ui-herbalism':'ui-herbalism','ui-carpentry':'ui-carpentry','ui-alchemy':'ui-alchemy','ui-enchanting':'ui-enchanting',helm:'ui-hero',save:'ui-save',seal:'ui-seal'}
const emblemNames={'ui-jewels':'ui-gem',book:'ui-book',scroll:'ui-quest',gear:'ui-settings'}
export function icon(name,size=20) {
  if(name?.startsWith('rune-'))return runeSprite(name.slice(5),size)
  if(name==='pet-bellvault')return icon('pell.png',size)
  if(name==='pet-cellar')return icon('treacle.png',size)
  if(name?.startsWith('pet-'))return petSprite(name.slice(4),size)
  if(name?.startsWith('wood-bow_'))return bowSprite(name.slice(5),size)
  if(name?.startsWith('wood-'))return timberSprite(name.slice(5),size)
  if(drawnIcons[name])return `<img class="emblemArt" width="${size}" height="${size}" alt="" src="art/${drawnIcons[name]}.png">`
  name=emblemNames[name]||name
  const pos = name?.startsWith('ui-') ? emblems.indexOf(name.slice(3)) : -1
  if(pos>=0) return `<span aria-hidden="true" class="emblem38" style="width:${size}px;height:${size}px;background-position:${pos%4*100/3}% ${Math.floor(pos/4)*100/3}%"></span>`
  if(name?.startsWith('dish-'))return dishSprite(name.slice(5),size)
  if(name?.startsWith('fish-'))return fishSprite(name.slice(5),size)
  if(name?.startsWith('bar-')){
    const metal=({1:'#e78d50',5:'#a2abb9',6:'#ba7539',10:'#768192',15:'#dce4ef',20:'#ffc744',25:'#75d1cd',30:'#a3ddff',35:'#7ac080',40:'#806f8f',45:'#b45f75',50:'#c897ef',55:'#56bdff',60:'#ff694c'})[name.slice(4)]
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" shape-rendering="crispEdges"><path fill="${metal}" stroke="#161321" d="M1 14 4 9 15 4 21 6 23 12 10 20 1 17Z"/><path fill="#fff7" d="M4 9 15 5 20 6 10 11Z"/><path fill="#21133277" d="M10 12 20 7 22 12 10 19Z"/></svg>`
  }
  if(name?.endsWith('.png'))return `<img class="pixel" width="${size}" height="${size}" alt="" src="art/${name}">`
  if(name?.startsWith('gear-')&&hasBowArt(name.slice(5)))return bowSprite(name.slice(5),size)
  if(name?.startsWith('gear-')&&hasJewelArt(name.slice(5)))return jewelSprite(name.slice(5),size)
  if(name?.startsWith('gear-')&&hasArmoryArt(name.slice(5)))return armorySprite(name.slice(5),size)
  if(name?.startsWith('gear-')&&hasWornArt(name.slice(5)))return wornSprite(name.slice(5),size)
  if(name?.startsWith('gear-')&&hasRelicArt(name.slice(5)))return relicSprite(name.slice(5),size)
  if(name?.startsWith('gear-')){const item=globalThis.IthraData.items[name.slice(5)];return armoryGlyph(name.slice(5),size)||gearIcon(item.slot,size)}
  if(['compass','bag','pick','anvil','shop','star','pelt','tusk'].includes(name))
    return `<img class="pixel" width="${size}" height="${size}" alt="" src="art/${name}.png">`

  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${name==='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="${name==='pause'?3:1.6}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${shapes[name]||shapes.star}"/></svg>`
}
const shortNumbers=new Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:1})
export function fmt(n,compact=true) {
  return compact && n>=1000?shortNumbers.format(n):n.toLocaleString('en-US')
}
export function coins(n,compact=true,full=false) {
  return '<span class="coins" title="'+fmt(n,false)+' copper">'+splitCoins(n).map((v,i)=>
    !v&&!full&&(n||i!==2)?'':`<span aria-label="${v} ${['gold','silver','copper'][i]}">${fmt(v,compact)}<i class="coin c${i}"></i></span>`
  ).join('')+'</span>'
}
export function timeText(ms) {
  const sec=Math.floor(ms/1000)
  return [Math.floor(sec/3600),Math.floor(sec/60)%60,sec%60].map((n,i)=>n?n+'hms'[i]:'').filter(Boolean).join(' ')||'0s'
}
export function bar(id,ratio) {
  el(id).style.width=(ratio*100)+'%'
  el(id).parentNode.setAttribute('aria-valuenow',Math.floor(ratio*100))
}
let toastId,prizeUntil=0,prizeTier=0
export function toast(text,tier=0) {
  if(Date.now()<prizeUntil && tier<prizeTier)return
  const durationMs=tier>=4?9000:tier===3?5500:3300
  prizeTier=tier
  prizeUntil=tier>=3?Date.now()+durationMs:0
  el('toast').className=tier?'rewardToast tier'+tier:''
  clearTimeout(toastId)
  el('toast').textContent=text
  el('toast').hidden=false
  toastId=setTimeout(()=>el('toast').hidden=true,durationMs)
}
// Books can draw into the page instead of the dialog, so tabs open in place.
let bookPage=null,bookShown=''
export function drawBookPage(name,draw){
  bookPage=name
  try{draw()}finally{bookPage=null}
}
export function modal(title,html) {
  if(bookPage){
    const node=el('records'),markup=`<div class="recordPage" data-view="${bookPage}"><h1 class="recordTitle">${title}</h1>${html}</div>`
    if(bookShown===markup)return
    const open=!!node.querySelector?.('details')?.open
    node.innerHTML=bookShown=markup
    const fold=open&&node.querySelector('details')
    if(fold)fold.open=true
    return
  }
  const box=el('dialog')
  box.innerHTML=`<div class="between"><h2 id="modalHeading">${title}</h2><button class="plain" data-close aria-label="Close">${icon('x')}</button></div>${html}`
  if(!box.open) box.showModal()
}
