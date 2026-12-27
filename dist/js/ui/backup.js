import { level } from '../core/formulas.js'
import { el,icon } from './common.js'

// Reminds players to keep a copy of their save. The dates live beside the save, never inside it.
const day=86400000
export const backupEvery=14*day,backupLater=5*day
let keepState=null,noteOpen=false,keepAsked=false
export function readBackups(key){
  try{
    const v=JSON.parse(localStorage.getItem(key+'.backup'))
    return {at:Number.isFinite(v?.at)?v.at:0,quiet:Number.isFinite(v?.quiet)?v.quiet:0}
  }catch{return {at:0,quiet:0}}
}
function writeBackups(key,record){
  try{localStorage.setItem(key+'.backup',JSON.stringify(record))}catch{/* The reminder simply returns next visit. */}
}
export function markBackup(key,now=Date.now()){
  noteOpen=false
  writeBackups(key,{at:now,quiet:0})
}
export function snoozeBackup(key,now=Date.now()){
  noteOpen=false
  writeBackups(key,{...readBackups(key),quiet:now+backupLater})
}
export function clearBackups(key){
  noteOpen=false
  writeBackups(key,{at:0,quiet:0})
}
// Worth a reminder once a character has something to lose. New players finish their first steps in peace.
export function backupDue(s,record,now,busy=false){
  const best=Math.max(...Object.keys(s.xp).map(skill=>level(s.xp[skill],false,skill)))
  if(!s.role||best<(busy?20:10))return false
  // A clock moved backwards must not silence the reminder for good.
  const quiet=record.quiet>now&&record.quiet<=now+backupLater
  return !quiet&&(record.at>now||now-record.at>=backupEvery)
}
// Decided once per visit, so the line never appears in the middle of play.
export function openBackupNote(s,key,now=Date.now()){
  noteOpen=backupDue(s,readBackups(key),now,!el('firstSteps').hidden)
}
export function drawBackupNote(key){
  const node=el('backupNote')
  node.hidden=!noteOpen
  if(!noteOpen){node.innerHTML='';return}
  el('firstSteps').hidden=true
  if(node.innerHTML)return
  node.innerHTML=`${icon('save',30)}<div><small>${readBackups(key).at?'Last backup: '+backupAge(key):'No backup yet'}</small><b>Back up your character</b><span>Your save lives only in this browser. Clearing browser data deletes it.</span></div>
    <button class="primary" data-command="export">Back up</button><button data-command="backupLater">Later</button>`
}
export function backupAge(key,now=Date.now()){
  const {at}=readBackups(key)
  if(!at||at>now)return at?'today':'never'
  const days=Math.floor((now-at)/day)
  return days<1?'today':days===1?'yesterday':days+' days ago'
}
export function backupStatus(key){
  return `<p>Last backup: <b>${backupAge(key)}</b><br>${keepState===true?'This browser has agreed not to clear your save by itself when space runs low.':'If this device runs low on space, the browser may clear your save.'} Clearing browser data always deletes it, so keep a backup.</p>`
}
export async function checkKeep(){
  try{keepState=await globalThis.navigator?.storage?.persisted?.()??null}catch{keepState=null}
}
// Firefox shows a permission question, so there it waits until the player asks for a backup.
export async function askKeep(byPlayer=false){
  if(keepState===true||keepAsked||!byPlayer&&'mozInnerScreenX' in globalThis)return
  keepAsked=true
  try{keepState=await globalThis.navigator?.storage?.persist?.()??null}catch{/* The save still works without it. */}
}
export const backupName=(now=new Date())=>'ithra-backup-'+[now.getFullYear(),now.getMonth()+1,now.getDate()].map(n=>String(n).padStart(2,'0')).join('-')+'.txt'
export function downloadBackup(code){
  const url=URL.createObjectURL(new Blob([code],{type:'text/plain'})),link=document.createElement('a')
  link.href=url
  link.download=backupName()
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(()=>URL.revokeObjectURL(url),60000)
}
