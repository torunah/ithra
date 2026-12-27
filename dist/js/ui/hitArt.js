// Pixel effects for hero attacks: a sword arc, a fireball and an arrow,
// plus a whirlwind, an arrow volley and a thunderstorm for specials that hit a group.
// Everything is drawn in code on one small canvas over the scene.
// Times are milliseconds from the start of a blow. Positions are effect pixels.
export const blowLength={slash:700,fire:960,arrow:760,cyclone:900,rain:1000,storm:1000}
export const blowLands={slash:190,fire:300,arrow:210,cyclone:270,rain:290,storm:230}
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

// Specials that strike a whole group. Every target is {x,y,foot} in effect pixels.
const steel=['#ffffff','#eef6fa','#c8d4dc','#8c9aa8']
function cycloneArt(t,put,from,targets,size){
  const xs=targets.map(p=>p.x),low=Math.min(...xs),high=Math.max(...xs),foot=Math.max(...targets.map(p=>p.foot))
  const startX=Math.min(from.x+size*.1,low-size*.25),go=part(t,60,720),ease=go*go*(3-2*go),cx=startX+(high+size*.12-startX)*ease
  const grow=part(t,0,160)*(1-part(t,700,900)),turn=t/52
  // Dust and grit torn from the ground.
  for(let i=0;i<26;i++){
    const age=(t/420+scatter(i+9))%1,angle=scatter(i+31)*6.2832+turn*.5
    if(grow<.2||scatter(i+70)<age*.6)continue
    put(cx+Math.cos(angle)*size*(.16+.26*age),foot-size*.03+Math.sin(angle)*size*.05-age*size*.14,i%3?'#b9a27c':'#83705a')
  }
  // A pale funnel holds the whirl together.
  const tall=size*.86*(.45+.55*grow),wideAt=up=>size*(.1+.3*up**.8)*grow,sway=up=>Math.sin(t/85+up*3.4)*size*.03*(1-up*.4)
  if(grow>.05)for(let row=0;row<tall;row++){
    const up=row/tall,rx=wideAt(up),mid=cx+sway(up)
    for(let x=-rx;x<=rx;x++){
      const swirl=Math.sin(x/rx*2.6+up*13-turn*1.7)
      if(swirl>.45)put(mid+x,foot-row,swirl>.86?'#fff6dc88':'#f2d59a44')
    }
  }
  // Four blades circle it, one above the other. Far sides are dim and thin.
  for(let ring=0;ring<4;ring++){
    const up=.1+ring*.28,rx=wideAt(up)*1.18,ry=rx*.32,cy=foot-tall*up,mid=cx+sway(up),head=turn*1.15+ring*2.1
    if(rx<3)continue
    for(let k=0;k<2;k++)for(let back=2.5;back>=0;back-=.55/rx){
      const angle=head+k*Math.PI-back,front=Math.sin(angle),fade=back/2.5
      if(front<-.25&&fade>.5)continue
      const x=mid+Math.cos(angle)*rx,y=cy+front*ry
      const thick=Math.max(1,size*.075*Math.sin(Math.PI*Math.min(1,fade*.85+.12))*(front<0?.35:.55+.45*front))
      for(let q=0;q<thick;q++){
        const deep=q/thick,color=front<-.1?(fade<.3?'#e9b765':'#a85a35'):fade<.3?(deep<.65?'#ffffff':'#c8d4dc'):fade<.55?(deep<.4?'#ffffff':deep<.75?'#fff3a6':'#ffc04a'):fade<.78?(deep<.5?'#ffd65c':'#ee7a32'):'#c8482a'
        put(x,y-thick/2+q,color)
      }
    }
  }
  // Each enemy is cut as the whirl reaches it.
  targets.forEach((p,n)=>{
    let hit=60
    while(hit<720){const g=part(hit,60,720);if(startX+(high+size*.12-startX)*g*g*(3-2*g)>=p.x-size*.12)break;hit+=15}
    const age=t-hit
    if(age<0||age>330)return
    if(age<200)for(const side of [-1,1]){
      const reach=size*.26*part(age,0,70),fade=part(age,80,200)
      for(let i=-reach;i<=reach;i+=.7){
        if(Math.abs(i)<reach*fade)continue
        put(p.x+i,p.y+side*i*.55,'#ffffff')
        if(Math.abs(i)<reach*.6)put(p.x+i,p.y+side*i*.55+1,'#fff3a6')
      }
    }
    sparks(put,p.x,p.y,part(age,0,330),14,size*.3,hot,41+n*60,size*.1)
  })
}
// One falling arrow. x,y is the tip and buried hides the part below ground.
const rainX=.36,rainY=.933
function steepArrow(place,x,y,length,buried=0){
  // Drawn a pixel at a time along the shaft, lit from the left.
  const tall=length*2,dot=(back,side,color)=>{if(back>=buried*2)place(Math.round(x-rainX*back+rainY*side),Math.round(y-rainY*back-rainX*side),color)}
  for(let i=0;i<tall;i+=.5){dot(i,-1,'#f3d49a');dot(i,0,'#d9a45c');dot(i,1,'#7a4a28')}
  for(let i=0;i<7;i+=.5)for(let w=-Math.floor(i/2.2);w<=Math.floor(i/2.2);w++)dot(i,w,w<0?'#ffffff':w?'#8c9aa8':'#dfe8ee')
  for(let i=tall*.68;i<tall+2;i+=.5)for(let w=2;w<5;w++){
    const band=Math.floor((i-tall*.68)/4)%2
    dot(i+w*.7,-w,band?'#ffffff':'#e2504a');dot(i+w*.7,w,band?'#d8c8b0':'#a8332f')
  }
}
function rainArt(t,put,from,targets,size){
  const xs=targets.map(p=>p.x),low=Math.min(...xs)-size*.3,high=Math.max(...xs)+size*.3,foot=Math.max(...targets.map(p=>p.foot))
  const length=Math.max(8,Math.round(size*.17)),spots=[]
  targets.forEach((p,n)=>spots.push({x:p.x+size*.04,y:p.y+size*.04,at:250+n*110,flesh:true}))
  const extra=targets.length>1?7:5
  for(let i=0;i<extra;i++)spots.push({x:low+(high-low)*(i+.2+.6*scatter(i+3))/extra,y:foot-size*.06+size*.13*scatter(i+17),at:170+scatter(i+51)*430})
  // The volley leaves the bow before it comes down.
  if(t<170)for(let i=0;i<3;i++){
    const go=part(t,i*30,110+i*30)
    if(go>0&&go<1)for(let k=0;k<length*1.6;k++)put(from.x+size*.35*go+k*.45,from.y-size*1.1*go-k*.9,k>length*1.2?'#ffffff':'#e8c890')
  }
  spots.sort((a,b)=>a.y-b.y)
  spots.forEach((p,n)=>{
    const fall=part(t,p.at-130,p.at),age=t-p.at
    if(t<p.at-130)return
    if(age<0){
      const far=p.y+20,x=p.x-rainX/rainY*far*(1-fall),y=p.y-far*(1-fall)
      for(let k=length*2+3;k<length*2+size*.34;k+=2)put(x-rainX*k,y-rainY*k,k%4<2?'#ffffff99':'#ffffff55')
      return steepArrow(put,x,y,length)
    }
    const gone=part(t,820,1000)
    if(gone<1&&(gone<=0||Math.floor(t/45+n)%2)){
      const quiver=age<170?Math.round(Math.sin(age/14)*(1-age/170)*1.4):0
      steepArrow(put,p.x+quiver,p.y+3,length,p.flesh?3:2)
    }
    if(p.flesh){
      if(age<55)blob(put,p.x,p.y,size*.07,'#ffffff')
      else if(age<190)halo(put,p.x,p.y,size*(.07+.13*part(age,55,190)),'#fff6dc',age>125?3:0)
      sparks(put,p.x,p.y,part(age,0,340),13,size*.27,['#ffffff','#fff6dc','#e8c890','#b98550'],29+n*50,size*.12)
    }else if(age<260){
      const puff=part(age,0,260)
      for(let i=0;i<8;i++)if(scatter(i+n*9)>puff*.8)put(p.x+(i-3.5)*size*.022*(1+puff*1.6),p.y-Math.sin((i+.5)/8*3.14)*size*.09*puff,i%2?'#c9b48c':'#8d7a5e')
    }
  })
}
function boltPath(x,y,seed,size){
  // From the clouds down to the target, a little to each side on the way.
  const path=[],steps=9
  for(let i=0;i<=steps;i++)path.push([x+(i<steps?(scatter(seed+i*5)-.5)*size*.24*(1-i/steps*.35):0),-2+(y+2)*i/steps])
  return path
}
function drawBolt(put,path,wide,edge,core){
  for(let i=1;i<path.length;i++){
    const [ax,ay]=path[i-1],[bx,by]=path[i],n=Math.ceil(Math.max(Math.abs(bx-ax),Math.abs(by-ay)))||1
    for(let k=0;k<=n;k++)for(let w=-wide;w<=wide;w++)put(ax+(bx-ax)*k/n+w,ay+(by-ay)*k/n,Math.abs(w)>=wide&&wide?edge:core)
  }
}
function stormArt(t,put,from,targets,size){
  const xs=targets.map(p=>p.x),low=Math.min(...xs)-size*.34,high=Math.max(...xs)+size*.34
  // Charge at the staff.
  if(t<150)for(let i=0;i<12;i++){
    const angle=scatter(i+5+Math.floor(t/50)*20)*6.2832,far=size*.16*(1-part(t,0,150))*(.4+scatter(i+40))
    put(from.x+Math.cos(angle)*far,from.y+Math.sin(angle)*far,i%2?'#a4f4ff':'#ffffff')
  }
  // Thunderheads gather above the group and drift apart again.
  const cover=part(t,30,190)*(1-part(t,780,1000)),puffs=Math.round((high-low)/(size*.13))
  if(cover>0)for(const [lift,color] of [[0,'#2b3154'],[-.035,'#454e7d'],[-.075,'#6d79ac']])for(let i=0;i<=puffs;i++){
    const r=size*(.085+.05*scatter(i+3))*cover
    blob(put,low+(high-low)*i/puffs+Math.sin(t/300+i)*size*.012,size*(.045+lift)+scatter(i+22)*size*.035-size*.1*(1-cover),r,color)
  }
  targets.forEach((p,n)=>{
    const at=200+n*130,age=t-at
    if(age<-60||age>520)return
    if(age<0){const lead=boltPath(p.x,p.y,n*31+4,size).slice(0,4);return drawBolt(put,lead,0,'#a4f4ff','#a4f4ff')}
    const strike=age<100?0:age>=150&&age<230?1:-1
    if(strike>=0){
      const path=boltPath(p.x,p.y,n*31+4+strike*77,size)
      drawBolt(put,path,strike?1:3,'#5b7cf0','#a4f4ff')
      drawBolt(put,path,strike?0:1,'#ffffff','#ffffff')
      for(const from of [3,5]){
        const [bx,by]=path[from],side=scatter(n*7+from+strike*3)<.5?-1:1,fork=[[bx,by]]
        for(let i=1;i<4;i++)fork.push([bx+side*size*(.07*i+.03*scatter(i+from)),by+size*(.055*i+.03*scatter(i+n+from))])
        drawBolt(put,fork,0,'#a4f4ff',strike?'#7f9df5':'#d8fbff')
      }
    }
    if(age<60)blob(put,p.x,p.y,size*.17,'#ffffff')
    else if(age<230)halo(put,p.x,p.y,size*(.16+.16*part(age,60,230)),age<140?'#ffffff':'#a4f4ff',age>160?3:0)
    // Current crawls over the target afterwards.
    if(age>90&&age<440)for(let k=0;k<4;k++){
      const beat=Math.floor(age/50),angle=scatter(k*9+beat*13+n)*6.2832
      let x=p.x+Math.cos(angle)*size*.09,y=p.y+Math.sin(angle)*size*.11
      for(let i=0;i<7;i++){
        x+=Math.cos(angle)*1.4+(scatter(i+k*8+beat*3)-.5)*3;y+=Math.sin(angle)*1.6+(scatter(i+k*5+beat*7)-.5)*3
        put(x,y,i%3?'#a4f4ff':'#ffffff')
      }
    }
    sparks(put,p.x,p.y,part(age,20,480),16,size*.34,['#ffffff','#a4f4ff','#7f9df5','#5b7cf0'],61+n*50,size*.16)
  })
}
const groupArt={cyclone:cycloneArt,rain:rainArt,storm:stormArt}
const blowArt={slash:slashArt,fire:fireArt,arrow:arrowArt}
export function paintBlow(kind,t,put,from,to,size){
  if(t<0||t>=blowLength[kind])return
  if(groupArt[kind])groupArt[kind](t,put,from,[].concat(to),size)
  else blowArt[kind](t,put,from,to,size)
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
  const from={x:(hero.offsetLeft+hero.offsetWidth*(kind==='fire'||kind==='storm'?1.02:.98))/cell,y:(hero.offsetTop+tall*(kind==='fire'||kind==='storm'?.3:.5))/cell}
  const spots=[].concat(target).map(p=>({x:p.x/cell,y:p.y/cell,foot:(p.foot??p.y)/cell})),to=groupArt[kind]?spots:spots[0],size=tall/cell*(strong?1.25:.95)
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
