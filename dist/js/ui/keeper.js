// The maker's private way into the admin panel. Opening the game with #key=<phrase> unlocks this browser.
// Only a fingerprint of the phrase is stored here. This keeps the tools out of sight; it cannot stop someone
// from editing their own save, because the whole game runs in the player's browser.
const keeperMark='f6115ed1f92c6c2f'
const keeperKey='ithra.keeper'
let keeperOn=null
export function phraseMark(text){
  let a=0xdeadbeef,b=0x41c6ce57
  for(const c of text.trim().toLowerCase()){
    a=Math.imul(a^c.codePointAt(0),2654435761)
    b=Math.imul(b^c.codePointAt(0),1597334677)
  }
  a=Math.imul(a^a>>>16,2246822507)^Math.imul(b^b>>>13,3266489909)
  b=Math.imul(b^b>>>16,2246822507)^Math.imul(a^a>>>13,3266489909)
  return (b>>>0).toString(16).padStart(8,'0')+(a>>>0).toString(16).padStart(8,'0')
}
export function isKeeper(){
  if(keeperOn===null)try{keeperOn=localStorage.getItem(keeperKey)==='yes'}catch{keeperOn=false}
  return keeperOn
}
export function setKeeper(on){
  keeperOn=on
  try{localStorage.setItem(keeperKey,on?'yes':'no')}catch{/* The choice still lasts for this visit. */}
}
// Returns true when the address holds the right phrase, and removes any phrase from the address bar.
export function readKey(place=globalThis.location,past=globalThis.history,mark=keeperMark){
  const found=/^#key=(.+)$/.exec(place?.hash||'')
  if(!found)return false
  try{past.replaceState(null,'',place.pathname+place.search)}catch{/* Some browsers refuse this for local files. */}
  let phrase=''
  try{phrase=decodeURIComponent(found[1])}catch{return false}
  if(phraseMark(phrase)!==mark)return false
  setKeeper(true)
  return true
}
