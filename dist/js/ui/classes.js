import { el } from './common.js'

const sigils={
  pierce:'M3 21 20 4M12 5 21 3 19 12M4 13 10 7M11 20 17 14',
  rain:'M3 5 9 11 3 17M9 5 15 11 9 17M15 5 21 11 15 17',
  sunder:'M2 22 9 15M4 11 13 20M7 13 17 3 22 2 21 7 11 17',
  cyclone:'M5 6Q16 -3 22 11Q12 2 6 12ZM18 17Q7 27 2 13Q12 22 18 12Z',
  ember:'M12 2C14 9 23 10 19 18Q12 26 5 18Q2 12 8 8L9 13Q14 9 12 2ZM12 14 10 18 13 21 15 18Z',
  storm:'M12 2 4 14 12 13 9 23 21 8 13 9 16 2Z'
}
export function emblem(job){
  return `<span class="emblem ${job.effect}"><svg width="26" height="26" viewBox="0 0 24 24" shape-rendering="crispEdges" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${sigils[job.effect]}"/></svg></span>`
}
export function describe(job){
  return job.damage+'% damage'+(job.targets>1?' to each enemy':' to one enemy')+' · '+job.cooldown/1000+'s cooldown'
}
export function classPicker(s,data){
  el('classes').innerHTML=`<div class="skillHead"><h1>Choose your class</h1></div>
    <p>Select a specialization to play. You can switch freely and keep your gear and levels.</p>
    <div class="roster">${Object.entries(data.classes).map(([key,role])=>`
      <section class="frame profession">
        <div class="classArt ${key}"><div><h2>${role.name}</h2><span>${role.style}</span></div></div>
        <div class="paths">${Object.entries(role.jobs).map(([id,job])=>{
          const active=key===s.role&&id===s.job
          return `<button data-role="${key}" data-job="${id}" title="${describe(job)}" aria-pressed="${active}">
            ${emblem(job)}<span><b>${job.name}</b><small>${job.ability} · ${job.damage}%</small></span>
            <span class="targetCount">${active?'Selected':job.targets===1?'Single':'AoE ×3'}</span>
          </button>`
        }).join('')}</div>
      </section>`).join('')}</div>
    <p>Specials cast automatically. Switching specialization restarts the current encounter.</p>
    ${s.role||s.zone?'<button data-page="back">Back to game</button>':''}`
}
