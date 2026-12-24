// Keep the simulation on fixed ticks. Only these visual fills run at display speed.
const fills=new Map()
const reducedMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)')
export function clearTimers(){
  fills.clear()
}
export function timerFill(node,elapsed,period,interpolate,route=false){
  if(!node)return
  if(!route)node.parentNode.setAttribute('aria-valuenow',Math.floor(100*elapsed/period))
  fills.set(node,{elapsed,period,interpolate,route})
}
export function paintTimers(offset){
  for(const [node,t] of fills){
    const extra=t.interpolate&&!reducedMotion?.matches?offset:0
    const ratio=Math.min(1,(t.elapsed+extra)/t.period)
    if(t.route)node.style.setProperty('--fill',ratio)
    else node.style.transform='scaleX('+ratio+')'
  }
}
