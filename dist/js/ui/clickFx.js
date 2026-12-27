// Click effects: every button sinks and springs back, main buttons add pixels and a ring, rewards throw coins.
// The pixels live on one canvas above the page, so a redraw after the click never cuts them short.
const CLICK_PIXEL=3
const clickColors={
  go:['#eafff2','#7be3a8','#3fae78'],
  stop:['#ffe3e0','#ff9a90','#d3564e'],
  gold:['#fff6cf','#ffd166','#d99a2b']
}
export function clickKind(button){
  if(button.matches('[data-collect]')||/^\s*(claim|collect)\b/i.test(button.textContent||''))return 'reward'
  if(button.matches('.stop,.danger'))return 'stop'
  return button.matches('.primary,.workGo,#pause,#fightToggle')?'go':'plain'
}
let clickCanvas,clickPen,clickBits=[],clickRings=[],clickFrame=0,clickLast=0

function openClickLayer(){
  if(!clickCanvas){
    clickCanvas=document.createElement('canvas')
    clickCanvas.id='clickLayer'
    clickCanvas.setAttribute('popover','manual')
    clickCanvas.setAttribute('aria-hidden','true')
    clickPen=clickCanvas.getContext('2d')
    document.body.append(clickCanvas)
  }
  // Opening it again lifts the layer above a dialog that opened later.
  if(clickCanvas.showPopover){
    if(clickCanvas.matches(':popover-open'))clickCanvas.hidePopover()
    clickCanvas.showPopover()
  }
  const wide=Math.ceil(innerWidth/CLICK_PIXEL),high=Math.ceil(innerHeight/CLICK_PIXEL)
  if(clickCanvas.width!==wide||clickCanvas.height!==high){clickCanvas.width=wide;clickCanvas.height=high}
  if(!clickFrame){clickLast=performance.now();clickFrame=requestAnimationFrame(drawClicks)}
}
function drawClicks(now){
  const dt=Math.max(0,Math.min(.04,(now-clickLast)/1000)),pen=clickPen
  clickLast=now
  pen.clearRect(0,0,clickCanvas.width,clickCanvas.height)
  for(const b of clickBits){
    b.age+=dt;b.vy+=b.fall*dt;b.x+=b.vx*dt;b.y+=b.vy*dt
    const part=b.age/b.life
    if(part>=1)continue
    const x=Math.round(b.x),y=Math.round(b.y),size=part>.7?1:b.size
    pen.fillStyle=b.colors[Math.floor(part*3)]
    pen.fillRect(x,y,size,size)
    if(b.coin&&part<.8){pen.fillStyle='#fff6cf';pen.fillRect(x,y,1,1)}
  }
  for(const r of clickRings){
    r.age+=dt
    const part=r.age/r.life
    if(part>=1)continue
    const reach=Math.round(3+(1-(1-part)**2)*15),dots=Math.max(8,reach*3)
    pen.fillStyle=r.colors[Math.floor(part*3)]
    for(let i=0;i<dots;i+=part>.55?2:1){
      const angle=i/dots*Math.PI*2
      pen.fillRect(Math.round(r.x+Math.cos(angle)*reach),Math.round(r.y+Math.sin(angle)*reach),1,1)
    }
  }
  clickBits=clickBits.filter(b=>b.age<b.life)
  clickRings=clickRings.filter(r=>r.age<r.life)
  clickFrame=clickBits.length||clickRings.length?requestAnimationFrame(drawClicks):0
  if(!clickFrame){
    pen.clearRect(0,0,clickCanvas.width,clickCanvas.height)
    clickCanvas.hidePopover?.()
  }
}
function burst(x,y,colors){
  x/=CLICK_PIXEL;y/=CLICK_PIXEL
  clickRings.push({x,y,colors,age:0,life:.3})
  for(let i=0;i<14;i++){
    const angle=-Math.PI/2+(Math.random()-.5)*Math.PI*1.7,speed=26+Math.random()*34
    clickBits.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,fall:120,age:0,life:.28+Math.random()*.22,size:Math.random()<.4?2:1,colors})
  }
}
function coinShower(box){
  const x=(box.left+box.width/2)/CLICK_PIXEL,y=box.top/CLICK_PIXEL,wide=Math.min(60,box.width/CLICK_PIXEL)
  for(let i=0;i<14;i++){
    const side=i/13-.5
    clickBits.push({x:x+side*wide*.8,y:y+Math.random()*4,vx:side*50+(Math.random()-.5)*14,vy:-35-Math.random()*75,fall:190,age:0,life:.6+Math.random()*.25,size:3,coin:true,colors:['#ffd166','#ffc23d','#d99a2b']})
  }
}
// Added on top of a button's own position, so map pins and centred buttons stay where they are.
const sunk=button=>'translateY(2px) scale('+(1-Math.min(.035,6/button.offsetWidth))+')'
function press(button){
  button.animate([{transform:'translateY(0) scale(1)'},{transform:sunk(button)}],{duration:60,fill:'forwards',composite:'add',id:'press'})
}
function release(button){
  for(const a of button.getAnimations())if(a.id==='press')a.cancel()
}
function spring(button,calm){
  if(calm){button.animate([{filter:'brightness(1.3)'},{filter:'brightness(1)'}],{duration:180,composite:'add'});return}
  button.animate([
    {transform:sunk(button),filter:'brightness(1.35)'},
    {transform:'translateY(-1px) scale('+(1+Math.min(.02,3/button.offsetWidth))+')',filter:'brightness(1.12)',offset:.45},
    {transform:'translateY(0) scale(1)',filter:'brightness(1)'}
  ],{duration:190,easing:'ease-out',composite:'add'})
}
export function startClickFx(){
  if(!globalThis.window?.addEventListener||!globalThis.Element?.prototype.animate)return
  const less=window.matchMedia('(prefers-reduced-motion: reduce)')
  const find=target=>target.closest?.('button,summary')
  let held=null
  window.addEventListener('pointerdown',e=>{
    const button=e.button?null:find(e.target)
    if(!button||less.matches)return
    if(button.disabled){button.animate([0,-4,4,-3,2,0].map(x=>({transform:'translateX('+x+'px)'})),{duration:220,composite:'add'});return}
    held=button
    press(button)
  },true)
  const letGo=()=>{
    const button=held
    held=null
    if(button)setTimeout(()=>release(button),0)
  }
  window.addEventListener('pointerup',letGo,true)
  window.addEventListener('pointercancel',letGo,true)
  // Runs before the game handles the click, while the button still has its old label.
  window.addEventListener('click',e=>{
    const button=find(e.target)
    if(!e.isTrusted||!button||button.disabled)return
    const box=button.getBoundingClientRect(),kind=clickKind(button)
    // Keyboard clicks have no position of their own.
    const x=e.detail?e.clientX:box.left+box.width/2,y=e.detail?e.clientY:box.top+box.height/2
    setTimeout(()=>{
      const now=button.isConnected?button:document.elementFromPoint(x,y)?.closest('button,summary')
      if(now){release(now);spring(now,less.matches)}
      if(less.matches||kind==='plain')return
      burst(x,y,clickColors[kind]||clickColors.gold)
      if(kind==='reward')coinShower(box)
      openClickLayer()
    },0)
  },true)
}
