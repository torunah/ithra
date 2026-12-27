import { fortPerk,fortSteps,professionRank,workXP,workPeriod } from '../core/formulas.js'
import { combatGain, xpProgress,attributes,rewards,miningPeriod,duration,craftLimit } from '../core/formulas.js'
import { killPeriod } from '../systems/combat.js'
import { el,fmt,timeText,modal,icon } from './common.js'

// Retain the last five active minutes per activity, excluding pauses and catch-up.
// Long waits read better without the seconds.
function coarseTime(ms){
  const hours=Math.floor(ms/3600000)
  if(hours>=24)return Math.floor(hours/24)+'d'+(hours%24?' '+hours%24+'h':'')
  return hours?timeText(ms-ms%60000):timeText(ms)
}
export function paceTracker(){
  const samples=new Map(),session=new Map()
  function scoped(id,skill,role){
    return skill==='adventuring'?role+'/'+id:id
  }
  function record({id,ms,xp},d,role){
    const skillId=d.actions[id].skill,key=scoped(skillId,skillId,role)
    id=scoped(id,skillId,role)
    if(!session.has(key))session.set(key,{time:0,total:0})
    const skill=session.get(key)
    skill.time+=ms
    skill.total+=xp
    if(!samples.has(id))samples.set(id,{time:0,total:0,events:[]})
    const t=samples.get(id)
    t.time+=ms
    t.total+=xp
    if(xp)t.events.push({time:t.time,xp})
    while(t.events.length&&t.events[0].time<=t.time-300000)t.total-=t.events.shift().xp
  }
  function draw(s,d){
    const a=d.actions[s.active],node=el('livePace')
    node.hidden=!a||!s.running
    if(node.hidden)return
    const key=a.skill,xp=s.xp[key],{rank,goal}=xpProgress(xp,s.options.virtual,key)
    const cap=!goal||rank>=d.skills[key].cap
    const t=samples.get(scoped(s.active,key,s.role)),points=a.foe?combatGain(a,xp,1,fortPerk(s,'barracks')):d.tools[key]&&!a.fort?workXP(a,professionRank(s,d,key).current):rewards(a).xp
    const ms=a.foe?killPeriod(a,s.xp[key],attributes(s.equipped,d,s),s.size):workPeriod(a,s,d)
    const live=t?.total>0&&t.time>0
    const rate=cap?0:live?t.total*3600000/Math.min(300000,t.time):points*3600000/ms
    const need=Math.ceil((goal-xp)/points)
    const eta=a.foe?(goal-xp)*3600000/rate:ms*need-s.elapsed-s.remainder
    const short=a.inputs&&craftLimit(s,a)<need||a.fort&&fortSteps(s,d,a)<need||a.foe?.rare&&need>1||s.scheduled&&s.queue[0].left<need
    const label=cap?'Max level':'Lv. '+(rank+1)+' in '+coarseTime(Math.max(1000,Math.ceil(eta/1000)*1000))+(short?' *':'')
    node.innerHTML='<b>'+(live||cap?'':'~')+fmt(Math.round(rate),s.options.compact)+' XP/h</b><small>'+label+'</small>'
    node.title=d.skills[key].name+' · '+(live?'Measured over '+timeText(Math.min(300000,t.time))+' of active play':'Projected until first reward')+' · '+fmt(Math.round(rate),false)+' XP/h · '+(short?'* Requires more actions or supplies at this pace':label)
  }
  function report(s,d){
    const rows=Object.entries(d.skills).map(([key,skill])=>{
      const t=session.get(scoped(key,key,s.role)),xp=s.xp[key],{rank,goal}=xpProgress(xp,s.options.virtual,key)
      const rate=t?.time?t.total*3600000/t.time:0
      const next=!goal||rank>=skill.cap?'Max level':rate?'Lv. '+(rank+1)+' in '+coarseTime(Math.ceil((goal-xp)*3600/rate)*1000):'Waiting for XP'
      return `<div class="awayStep"><div class="between"><b>${icon(skill.icon,21)} ${skill.name} · ${rank}</b><b>${fmt(Math.round(rate),false)} XP/h</b></div>
        <small>+${fmt(t?.total||0,false)} XP · ${timeText(t?.time||0)} active · ${next}</small></div>`
    }).join('')
    modal('Session rates','<p>Combat rates follow the active hero. Profession and Adventuring rates are shared. Pauses and offline time are excluded.</p>'+rows+'<p>The activity bar uses the last five active minutes of that action. ~ marks an estimate. * means the current supplies or step may run out before the next level.</p>')
  }
  return {record,draw,report,reset:()=>{samples.clear();session.clear()}}
}
