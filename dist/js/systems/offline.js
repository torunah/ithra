// Gross gains and consumed inputs are separate so a mine → smelt chain stays legible.
export function catchUp(state,now,advance) {
  const away=Math.max(0,now-state.savedAt)
  const applied=Math.min(away,state.options.cap*3600000)
  state.savedAt=now
  if(state.raids?.active){
    const raid=advance(applied)
    return raid?{away,applied,raid,log:[],used:{},collected:raid.items,stopped:!state.raids.active}:null
  }
  if(!state.running)return null
  const deaths=state.deaths,orders=state.scheduled?state.queue.length:0
  const log=[],used={},collected={}
  const gain=advance(applied,(result,inputs,food)=>{
    if(result){
      log.push(result)
      for(const [id,n] of Object.entries(result.items))collected[id]=(collected[id]||0)+n
      for(const [id,n] of Object.entries(inputs||{}))used[id]=(used[id]||0)+n*(result.consumed??result.count)
    }
    for(const [id,n] of Object.entries(food||{}))used[id]=(used[id]||0)+n
  })
  return {away,applied,gain,log,used,collected,deaths:state.deaths-deaths,orders,remaining:state.queue.length,
    stopped:!state.running,dish:state.food,meals:state.food==='ration'?0:used[state.food]||0,
    foodUsed:used.ration||0,defeat:state.defeat}
}
