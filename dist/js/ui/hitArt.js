// Pixel effects for hero attacks: a sword arc, a fireball and an arrow.
// Everything is drawn in code on one small canvas over the scene.
// Times are milliseconds from the start of a blow. Positions are effect pixels.
export const blowLength={slash:700,fire:960,arrow:760}
export const blowLands={slash:190,fire:300,arrow:210}
const blowStep=33,lessMotion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
export const blowKind=kind=>kind==='Bow'||kind==='Crossbow'?'arrow':kind==='Staff'||kind==='Wand'?'fire':'slash'

// The same number always gives the same spark, so frames of one blow agree.
const scatter=n=>{const v=Math.sin(n*127.1+31.7)*43758.5453;return v-Math.floor(v)}
const part=(t,from,to)=>Math.max(0,Math.min(1,(t-from)/(to-from)))

function blob(put,x,y,r,color){
  for(let j=-Math.ceil(r);j<=r;j++)for(let i=-Math.ceil(r);i<=r;i++)if(i*i+j*j<=r*r+.4)put(x+i,y+j,color)
}
function halo(put,x,y,r,color,gap=0){
  const steps=Math.ceil(r*7)
  for(let i=0;i<steps;i++)if(!gap||i%gap)put(x+Math.cos(i/steps*6.2832)*r,y+Math.sin(i/steps*6.2832)*r,color)
}
function sparks(put,x,y,age,count,reach,colors,seed,fall=0){
  if(age<=0||age>=1)return
  for(let i=0;i<count;i++){
    if(scatter(seed+i*3+2)<age*.9)continue
    const angle=scatter(seed+i*3)*6.2832,far=reach*(.35+.65*scatter(seed+i*3+1))*Math.sqrt(age)
    put(x+Math.cos(angle)*far,y+Math.sin(angle)*far*.8+fall*age*age,colors[Math.min(colors.length-1,Math.floor(age*colors.length))])
  }
}
const hot=['#ffffff','#fff3a6','#ffc04a','#ee7a32']

function slashArt(time,put,from,to,size){
  // Wait for the raised blade to come down.
  const t=time-60
  if(t<0)return
  const r=size*.5,cx=to.x-r*.62,cy=to.y,start=-2.05,end=1.15
  const head=start+(end-start)*part(t,40,130),tail=start+(end-start)*part(t,190,470),span=end-start
  for(let a=start;a<head;a+=.5/r){
    const along=(a-start)/span,wide=Math.sin(Math.PI*Math.min(1,along*.94+.03))*size*.13
    const x=Math.cos(a),y=Math.sin(a)
    if(t<200)for(let k=0;k<wide;k++)put(cx+x*(r-k),cy+y*(r-k),k<wide*.6?'#ffffff':'#fff3a6')
    // Thin afterglow lines close up behind the blade.
    if(t>=100&&a>tail)[['#fff3a6',.02],['#ffd65c',.1],['#f8a83e',.18],['#e8622c',.27]].forEach(([color,inset],i)=>{
      if(inset*size<wide*2.4&&(t<240||scatter(Math.round(a*r)+i*91)>part(t,240,560)))put(cx+x*(r-inset*size),cy+y*(r-inset*size),color)
    })
  }
  const hx=cx+Math.cos(.35)*r,hy=cy+Math.sin(.35)*r,age=part(t,130,620)
  if(t>=100&&t<200)blob(put,hx,hy,size*.09,'#ffffff')
  if(t>=165&&t<300)halo(put,hx,hy,size*(.1+.16*part(t,165,300)),'#ffffff')
  if(t>=200&&t<430)for(let i=0;i<size*.3*(1-part(t,250,430));i++)put(hx+i*.9,hy+i*.6,'#ffffff')
  sparks(put,hx,hy,age,20,size*.42,hot,7,size*.12)
  sparks(put,cx+r*.4,cy-r*.85,age,10,size*.3,hot,83,size*.08)
}
function fireArt(t,put,from,to,size){
  const go=part(t,90,300),x=from.x+(to.x-from.x)*go,y=from.y+(to.y-from.y)*go-Math.sin(go*Math.PI)*size*.07
  if(t<110){
    const pull=1-part(t,0,110)
    for(let i=0;i<11;i++){
      const angle=scatter(i+5)*6.2832,far=size*.2*pull*(.5+scatter(i+40))
      put(from.x+Math.cos(angle)*far,from.y+Math.sin(angle)*far,hot[1+i%3])
    }
    blob(put,from.x,from.y,1+2*(1-pull),'#fff3a6')
  }
  if(t>=90&&t<300){
    const r=size*.062
    for(let i=9;i>0;i--){
      const back=i*size*.02
      blob(put,x-back,y+Math.sin(i+t/40)*size*.008,Math.max(.4,r*(1-i/11)),i>5?'#ee7a32':'#ffc04a')
    }
    for(let i=0;i<7;i++)put(x-size*(.18+.24*scatter(i+Math.floor(t/66)*9)),y+(scatter(i+60)-.5)*size*.09,'#e8622c')
    blob(put,x,y,r,'#ffc04a');blob(put,x+r*.15,y,r*.75,'#fff3a6');blob(put,x+r*.25,y,r*.42,'#ffffff')
  }
  if(t<300)return
  if(t<350)return blob(put,to.x,to.y,size*.19,'#ffffff')
  // Smoke first, so the flames stay on top.
  if(t>430)for(let i=0;i<7;i++){
    const age=part(t,430,900),angle=i*.9+scatter(i+20),far=size*(.13+.13*age),r=size*(.045+.035*scatter(i+70))*(1-age*.45)
    if(scatter(i+130)<age*.8)continue
    const px=to.x+Math.cos(angle)*far,py=to.y+Math.sin(angle)*far*.8-size*.14*age
    blob(put,px,py,r,'#493d45cc');blob(put,px-1,py-1,r*.55,'#665660cc')
  }
  const bloom=part(t,350,520)
  if(bloom<1)for(let i=0;i<5;i++){
    const angle=i*1.257+.4,far=size*(.08+.11*bloom),r=size*(.085+.02*scatter(i))*(1-bloom*.75)
    const px=to.x+Math.cos(angle)*far,py=to.y+Math.sin(angle)*far
    blob(put,px,py,r,'#ee7a32');blob(put,px,py,r*.75,'#ffc04a');blob(put,px,py,r*.4,'#fff3a6')
  }
  if(t<470)halo(put,to.x,to.y,size*(.2+.14*part(t,350,470)),'#fff3a6',t>410?3:0)
  sparks(put,to.x,to.y,part(t,350,940),34,size*.46,['#fff3a6','#ffc04a','#ee7a32','#c8482a'],11,size*.2)
}
// Tail to tip along the flight line. Row 0 is the shaft.
// Doubled pixels match the size of the hero's own.
function arrowSprite(place,left,top,length,buried=0){
  const x=0,y=0,put=(i,j,color)=>{if(i<=-buried)for(const [u,v] of [[0,0],[1,0],[0,1],[1,1]])place(left+i*2+u,top+j*2+v,color)}
  for(let i=0;i<length;i++)put(x-i,y,i<1?'#ffffff':i<4?'#c8d4dc':i%5===4?'#8a5a34':'#b98550')
  put(x-2,y-1,'#e8f0f4');put(x-3,y-1,'#c8d4dc');put(x-2,y+1,'#8c9aa8');put(x-3,y+1,'#8c9aa8')
  for(let i=0;i<4;i++){
    put(x-length+i,y-1,i%2?'#f4ead8':'#c8443c');put(x-length+i,y+1,i%2?'#d8c8b0':'#98302c')
    if(i<3){put(x-length-1+i,y-2,'#f4ead8');put(x-length-1+i,y+2,'#d8c8b0')}
  }
}
function arrowArt(t,put,from,to,size){
  const go=part(t,30,210),length=Math.max(10,Math.round(size*.19))
  const x=Math.round(from.x+(to.x-from.x)*go),y=Math.round(from.y+(to.y-from.y)*go-Math.sin(go*Math.PI)*size*.05)
  if(go<1){
    if(go>0){
      for(let i=0;i<size*.3*go;i+=2)put(x-length*2-6-i,y+(i%4?0:1),'#ffffff77')
      arrowSprite(put,x,y,length)
    }
    return
  }
  // The shaft quivers where it struck, then breaks up.
  if(t<620||Math.floor(t/45)%2)arrowSprite(put,x+6,y+(t<400?Math.round(Math.sin(t/16)*(1-part(t,210,400))):0),length,4)
  if(t<265)blob(put,x,y,size*.065,'#ffffff')
  else if(t<400)halo(put,x,y,size*(.07+.13*part(t,265,400)),'#fff6dc',t>335?3:0)
  sparks(put,x,y,part(t,210,560),18,size*.32,['#ffffff','#fff6dc','#e8c890','#b98550'],29,size*.14)
}
const blowArt={slash:slashArt,fire:fireArt,arrow:arrowArt}
export function paintBlow(kind,t,put,from,to,size){
  if(t>=0&&t<blowLength[kind])blowArt[kind](t,put,from,to,size)
}

// Plays one blow from a hero to a target. A new blow replaces that hero's last one.
export function playBlow(scene,kind,hero,target,strong=false){
  const field=scene?.querySelector?.('.clearing')
  if(!field?.clientWidth||!hero||!target||lessMotion?.matches||globalThis.document?.hidden)return false
  const by=hero.id||'hero'
  let canvas=field.querySelector('.hitArt[data-by="'+by+'"]')
  if(!canvas){
    canvas=document.createElement('canvas')
    canvas.className='hitArt'
    canvas.dataset.by=by
    canvas.setAttribute('aria-hidden','true')
    field.append(canvas)
  }
  const pen=canvas.getContext('2d')
  if(!pen)return false
  const tall=hero.offsetHeight,cell=Math.max(2,Math.round(tall/62))
  canvas.width=Math.ceil(field.clientWidth/cell)
  canvas.height=Math.ceil(field.clientHeight/cell)
  canvas.style.width=canvas.width*cell+'px'
  canvas.style.height=canvas.height*cell+'px'
  const from={x:(hero.offsetLeft+hero.offsetWidth*(kind==='fire'?1.02:.98))/cell,y:(hero.offsetTop+tall*(kind==='fire'?.3:.5))/cell}
  const to={x:target.x/cell,y:target.y/cell},size=tall/cell*(strong?1.25:.95)
  const put=(x,y,color)=>{pen.fillStyle=color;pen.fillRect(Math.round(x),Math.round(y),1,1)}
  const turn=canvas.blowTurn=(canvas.blowTurn||0)+1,start=performance.now()
  let shown=-1
  function step(now){
    if(turn!==canvas.blowTurn||!canvas.isConnected)return
    const t=Math.max(0,now-start)
    if(t>=blowLength[kind])return pen.clearRect(0,0,canvas.width,canvas.height)
    const frame=Math.floor(t/blowStep)
    if(frame!==shown){
      shown=frame
      pen.clearRect(0,0,canvas.width,canvas.height)
      paintBlow(kind,frame*blowStep,put,from,to,size)
    }
    requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
  return true
}
