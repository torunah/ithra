import { bestGrade,qualityStats,canRoll } from '../systems/quality.js'
import { protectedItem } from '../systems/organizer.js'
import { tradePrice } from '../core/formulas.js'
import { coins } from './common.js'

export function gradeRange(item){
  if(item.rarity===5)return 'Legendary · Fixed attributes'
  if(!canRoll(item))return ''
  const max=qualityStats(item,100)
  return 'Drop range · 1–100% quality · up to +'+max.crit+'% crit chance and +'+max.power+'% crit damage'
}
export function gradeText(item,q){
  if(!q)return ''
  const b=qualityStats(item,q)
  return (q===100?'Perfect':q>=95?'Exceptional':'Quality')+' '+q+'% · +'+b.crit.toFixed(2)+'% crit chance · +'+b.power.toFixed(2)+'% crit damage'
}
export function gradePanel(s,d,id,equipped){
  const item=d.items[id],inBag=equipped===undefined
  const q=inBag?bestGrade(s,id):equipped
  if(!canRoll(item))return item.rarity===5?'<small>Legendary · Fixed attributes</small>':''
  const bins=s.quality.bag[id]||{}
  const plain=s.items[id]-Object.values(bins).reduce((a,b)=>a+b,0)
  const count=s.items[id]
  const price=tradePrice(d,'forge',id,'sell',s)
  const rows=inBag&&count>1?'<details><summary>Compare copies · '+count+'</summary>'+
    Object.keys(bins).reverse().map(k=>'<small>×'+bins[k]+' · '+gradeText(item,+k)+'</small>').join('')+
    (plain?'<small>×'+plain+' · Standard</small>':'')+
    (price&&!protectedItem(s,id)?'<button class="wide" data-spares="'+id+'">Sell '+(count-1)+' · Keep best</button>':'<small>Unlock the stack before selling.</small>')+'</details>':''
  const [label,...bonuses]=(gradeText(item,q)||'Standard').split(' · ')
  const max=qualityStats(item,100)
  return `<section class="gradePanel ${q===100?'perfect':''}">
    <div class="between"><span>Quality</span><b>${label.replace('Quality ','')}</b></div>
    ${q?'<meter max="100" value="'+q+'" aria-label="Roll quality"></meter><span>'+bonuses.join(' · ')+'</span>':''}
    <details><summary>Possible rolls</summary><small>Quality 1–100%</small>
      <small>Crit chance · up to +${max.crit}%</small><small>Crit damage · up to +${max.power}%</small></details>
    ${rows}</section>`

}
export function sparePrompt(s,d,id){
  const n=s.items[id]-1
  if(n<1||protectedItem(s,id))return ''
  const value=tradePrice(d,'forge',id,'sell',s)*n
  return '<p>Sell '+n+' × '+d.items[id].name+' for '+coins(value,false,true)+'? Your strongest bag copy stays. Equipped gear is untouched.</p><div class="buttons"><button data-close>Cancel</button><button class="primary" data-sell-spares="'+id+'" data-count="'+n+'">Sell extras</button></div>'
}
