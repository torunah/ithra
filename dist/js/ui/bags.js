import { capacity,roomFor,stackCount } from '../systems/bags.js'
import { coins,icon,fmt } from './common.js'

function packArt(tier){
  const leather=['#ac713b','#8b5133','#467a57','#607380','#74549c','#337e82'][tier]
  return `<svg width="44" height="44" viewBox="0 0 20 20" shape-rendering="crispEdges" aria-hidden="true">
    <path fill="#180f15" d="M6 4V1h8v3h3v2h1v5h2v6h-3v2H3v-2H0v-6h2V6h1V4z"/><path fill="#e1ae63" d="M7 2h6v2h-1V3H8v1H7z"/>
    <path fill="${leather}" d="M4 5h12v1h1v4H3V6h1zM4 11h12v7H4zM1 12h2v4H1zM17 12h2v4h-2z"/>
    <path fill="#421f1e" d="M5 5h2v13H5zM13 5h2v13h-2zM3 9h14v1H3z"/>
    <path fill="#ffce73" d="M5 9h2v2H5zM13 9h2v2h-2zM8 5h4v1H8z"/>
    <path fill="#ffe2a1" d="M9 12h2v1h1v2h-1v1H9v-1H8v-2h1z"/></svg>`
}
export function bagOffer(s,d){
  const i=s.bagTier,bag=d.bags.tiers[i]
  return `<div class="bagOffer">${bag?packArt(i):icon('bag',38)}<div><b>${bag?bag[0]:'All bags owned'}</b>
    <small>${stackCount(s)} / ${capacity(s,d)} slots used${bag?' · Adds '+bag[1]+' permanent slots':''}</small></div>
    ${bag?`<button class="primary" data-buy-bag="${i}" ${s.copper<bag[2]?'disabled':''}>Buy bag ${coins(bag[2],false)}</button>`:''}</div>`
}
export function overflowList(s,d){
  const ids=Object.keys(s.overflow)
  return `<div class="between"><button data-page="city" data-stall="goods">${icon('bag',20)} Buy bags</button>
    <small${ids.length?' class="alertPill"':''}>${ids.length?'Overflow · '+ids.length+(ids.length===1?' stack':' stacks'):capacity(s,d)-stackCount(s)+' slots free'}</small></div>
    ${ids.length?`<small>These items are safe. Free a slot to collect a stack, or buy a bag to collect automatically.</small>
      <div class="overflowList">${ids.map(id=>`<button data-collect="${id}" ${roomFor(s,d,id)?'':'disabled'}>${icon(d.items[id].icon,24)} ${d.items[id].name} ×${fmt(s.overflow[id],false)} · Collect</button>`).join('')}</div>`:''}`
}
