import { stockRow } from './city.js'
import { standing } from '../systems/world.js'
import { questStatus } from '../systems/quests.js'
import { level,duration } from '../core/formulas.js'
import { icon,coins } from './common.js'

function townScene(s,d,key,p){
  const next=p.steps.find(id=>s.quests[id]!=='done')
  const id=next||p.steps[2],q=d.quests[id],index=p.steps.indexOf(id)
  const {stage,count}=questStatus(s,id,q)
  const n=p.portrait+index%2
  const portrait=`<i class="localFace" style="background-position:${n%4*100/3}% ${Math.floor(n/4)*100/3}%"></i>`
  const goal=d.actions[q.actions[0]]
  const objectiveLink=goal.region||goal.foe
    ?`<button class="wide primary" data-region-tab="${goal.foe?.rare?'explore':goal.foe?'hunts':'work'}" data-area="${key}">${goal.foe?.rare?'Follow tracks':goal.foe?'Visit hunting grounds':'Visit '+p.site} →</button>`
    :`<button class="wide primary" data-resource="${q.actions[0]}">${d.skills[goal.skill].name} Lv. ${goal.level} →</button>`
  const button=stage==='offer'?'Accept quest':stage==='ready'?'Turn in':''
  return `<div class="visit">
    <h3>${p.town}</h3><p>${p.arrival}</p>
    <div class="localTalk">${portrait}<div><b>${p.people[index%2]}</b><small>Chapter ${index+1} / 3 · ${q.title}</small></div></div>
    <blockquote>“${stage==='done'||stage==='ready'?q.done:q.offer}”</blockquote>
    ${next?`<div class="between"><b>${q.objective}</b><small>${count} / ${q.goal}</small></div>
      <div class="questTrack"><i style="width:${100*count/q.goal}%"></i></div>
      <small>${coins(q.copper,false)} · ${q.quantity} × ${p.material} · +20 reputation</small>
      ${button?`<button class="wide primary" data-local="${id}" data-verb="${stage==='offer'?'accept':'claim'}">${button}</button>`:objectiveLink}`:'<b class="plus">Local story complete</b>'}
    ${index>0?'<details><summary>Earlier chapters</summary>'+p.tales.slice(0,index).map(([title,,line])=>'<p><b>'+title+'</b> · '+line+'</p>').join('')+'</details>':''}
    </div>`
}
function northroadResources(key,d){
  if(key!=='zenith')return ''
  return '<div class="regionalLinks">'+['dragonstoneOre','koi'].map(id=>'<button data-resource="'+id+'">'+d.actions[id].name+' · Lv. 60</button>').join('')+'</div>'
}
function regionalWork(s,d,key,p){
  const a=d.actions[p.gather],running=s.running&&s.active===p.gather,locked=level(s.xp.wayfinding,false,'wayfinding')<a.level
  const r=d.actions[p.ringId]
  return `<div class="visit"><h3>${p.site}</h3>
    <div class="localTalk">${icon(d.items[p.mat].icon,42)}<div><b>${p.material} · ${s.items[p.mat]} in bag</b>
    <small>Adventuring Lv. ${a.level} · +${a.xp} XP · ${duration(a)/1000}s</small></div></div>
    <button class="wide ${running?'stop':'primary'}" data-route="${p.gather}" ${locked?'disabled':''}>${running?'Pause gathering':locked?'Requires Adventuring '+a.level:a.name}</button>
    <small>${s.counts[p.gather]} trips · ${s.tracks[key]===-1?'Rare tracks found! Open Explore.':'Each trip can uncover rare tracks.'}</small>
    <button data-page="hall" data-wing="pets">Wayfox encounter · 1 / ${d.wildlife.encounter}</button>
    <div class="regionalLinks">${[p.mine,p.fish,...d.alchemy.herbs[key],...Object.values(d.timber||{}).filter(t=>t.zone===key).map(t=>t.log)].map(id=>`<button data-resource="${id}">${icon(d.actions[id].icon,24)} ${d.actions[id].name} · Lv. ${d.actions[id].level}</button>`).join('')}</div>
    ${northroadResources(key,d)}
    <h3>Local smithing</h3><div class="localTalk">${icon(r.icon,38)}<div><b class="tier3">${p.ring}</b><small>12 × ${p.material} · 2 × ${d.items[p.metal].name}</small></div></div>
    <button class="wide" data-resource="${p.ringId}">View recipe · Blacksmithing ${r.level}</button></div>`
}
function exploreScene(s,d,key,p,rank){
  const known=s.secrets.includes(key),f=d.actions[p.rareId].foe
  const ready=s.tracks[key]===-1,locked=level(s.xp.adventuring,false,'adventuring')<f.level
  return `<div class="visit"><h3>${known?p.sites[p.answer]:'A hidden landmark'}</h3>
    ${known?'<p>'+p.secret+'</p><b class="plus">Recorded in Discoveries</b>':rank<1?'<p>Earn 30 reputation to hear a local clue.</p>':'<blockquote>“'+p.clue+'”</blockquote><div class="regionalLinks">'+p.sites.map((name,i)=>`<button data-inspect="${i}" data-area="${key}">${name}</button>`).join('')+'</div>'}
    <div class="localTalk spoor">${icon(f.art+'.png',56)}<div><b>${f.name} · Lv. ${f.level}</b><small>Rare · Solo · ${s.counts[p.rareId]} defeated</small></div></div>
    <p>${ready?p.rare[3]:'Gather at '+p.site+' for a '+(d.tracking.chance*100)+'% chance per trip. Guaranteed within '+(d.tracking.limit-(s.tracks[key]||0))+' more trips.'}</p>
    <small>One sighting stays until victory. Only one can wait here at a time.</small>
    <div class="regionalLinks"><button data-loot="${p.rareId}">Loot table</button>
    ${ready?`<button class="primary" data-hunt="${p.rareId}" ${locked?'disabled':''}>${locked?'Combat '+f.level+' required':'Track down'}</button>`:`<button data-region-tab="work" data-area="${key}">Gather →</button>`}</div></div>`
}
function localMarket(s,d,key,p,side){
  const {keeper,shop,line,stock}=p.market
  const ids=Object.keys(stock)
  if(side==='sell')ids.push(p.mat)
  const rows=ids.filter(id=>side==='buy'||s.items[id]).map(id=>stockRow(s,d,id,key,side))
  return `<div class="visit localMarket"><h3>${icon('shop',26)} ${shop}</h3>
    <p><b>${keeper}</b> · “${line}”</p>
    <div class="regionalLinks">${['buy','sell'].map(id=>`<button data-area="${key}" data-region-tab="${id}" aria-pressed="${side===id}">${id==='buy'?'Buy':'Sell'}</button>`).join('')}</div>
    <small>Trades local stock and buys ${p.material}.</small>
    <div class="marketList">${rows.join('')||'<p>No matching goods in your bag.</p>'}</div></div>`
}
export function atlasScene(s,d,key,tab,hunts,banner){
  const p=d.provinces[key],z=d.zones[key],{rank,score}=standing(s,d,key)
  const next=d.standing[rank+1],combat=level(s.xp.adventuring,false,'adventuring')
  const regions=Object.entries(d.zones).filter(([,area])=>!!area.march===!!z.march&&!!area.north===!!z.north)
  const pins=regions.map(([id,area])=>{
    const t=d.provinces[id]
    const ready=t.steps.some(q=>questStatus(s,q,d.quests[q]).stage==='ready')
    const mark=[s.tracks[id]===-1?'✦':'',ready?'!':'',s.seals.includes(id)?'◆':''].join('')
    return `<button class="mapPin" style="left:${t.pin[0]}%;top:${t.pin[1]}%" data-preview="${id}" aria-pressed="${key===id}" title="${area.name} · ${t.town}">
      <i></i><span>${area.name} <strong>${mark}</strong><small>Lv. ${area.range.join('–')}</small></span></button>`
  }).join('')
  const tabs={town:'Settlement',...(p.market?{buy:'Vendor'}:{}),work:'Gather',hunts:'Hunts',explore:s.tracks[key]===-1?'Explore ✦':'Explore',rep:'Standing'}
  return `<div class="worldSpread">
    <section class="frame chart"><div class="regionalLinks"><button data-preview="vale" aria-pressed="${!z.march&&!z.north}">Heartlands</button><button data-preview="shoal" aria-pressed="${!!z.march}">Eastern Marches · 26–40</button><button data-preview="rime" aria-pressed="${!!z.north}">Northroad · 41–60</button></div><div class="mapArt" ${z.north?'style="background-image:url(art/northAtlas.png)"':z.march?'style="background-image:url(art/eastAtlas.png)"':'style="background-image:url(art/heartAtlas.png)"'}>${pins}
      ${z.march||z.north?'':'<button class="mapPin capital" style="left:50%;top:57%" data-page="city"><i></i><span>Highmere</span></button>'}
      <div class="chartRose">${icon('compass',44)}<b>${z.north?"Northroad":z.march?"Marches":"Aelvar"}</b></div></div>
      <button class="wide ferry" data-preview="${z.north?'nave':z.march?'fen':'shoal'}">${icon('compass',22)} ${z.north?'Return to Last Landing · Eastern Marches':z.march?'Ferry to Rushlight · Heartlands':'Ferry to Keelwick · Eastern Marches'} →</button>
      <div class="chartKey"><span>✦ Rare tracks</span><span>! Quest ready</span><span>◆ Sealed</span><span>Combat ${combat}</span></div>
      <div class="roadIndex">${regions.map(([id,area])=>`<button data-preview="${id}" aria-pressed="${key===id}">${area.name} <small>${area.range.join('–')}</small></button>`).join('')}</div>
    </section>
    <article class="frame localPage">
      <div class="localVista" style="background-image:linear-gradient(transparent,#0b0d0bf5),url(art/${z.art}.png)"><small>LEVEL ${z.range.join('–')} · ${p.town}</small><h2>${z.name}</h2></div>
      <div class="repBar"><div class="between"><b>${p.folk}</b><small>${d.standing[rank][0]} · ${score}${next?' / '+next[1]:''}</small></div>
      <div class="questTrack"><i style="width:${next?100*score/next[1]:100}%"></i></div></div>
      <div class="placeTabs">${Object.entries(tabs).map(([id,label])=>`<button data-region-tab="${id}" data-area="${key}" aria-pressed="${tab===id||tab==='sell'&&id==='buy'}">${label}</button>`).join('')}</div>
      ${p.market&&['buy','sell'].includes(tab)?localMarket(s,d,key,p,tab):tab==='town'?townScene(s,d,key,p):tab==='work'?regionalWork(s,d,key,p):tab==='explore'?exploreScene(s,d,key,p,rank):tab==='rep'?`<div class="visit"><h3>${p.folk}</h3>
        ${d.standing.map(([name,n,reward])=>`<p class="${score>=n?'plus':''}"><b>${name} · ${n}</b> — ${reward}</p>`).join('')}
        <small>+1 per local hunt (30 max) and gathering trip (60 max). +20 per local quest and hidden landmark. +10 per rare victory (30 max).</small><h3>${z.north?"The Missing Sun":z.march?"The Drowned Bell":"The Bell Road"}</h3>${banner}</div>`:''}
      <div class="localHunts" ${tab==='hunts'?'':'hidden'}>${hunts}${tab==='hunts'?banner:''}</div>
    </article></div>`
}
