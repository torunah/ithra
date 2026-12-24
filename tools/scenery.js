// Fixed pixel grids stay crisp behind inventory sprites at any scale.
const vistas=new Map()
export function scenery(type,water=0){
  const key=type+water
  if(vistas.has(key))return vistas.get(key)
  let seed=3187
  const rand=n=>Math.floor((seed=seed*16807%2147483647)/2147483647*n)
  let shapes=''
  function rect(x,y,w,h,c){
    shapes+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="#'+c+'"/>'
  }
  if(type==='water'){
    const [sky,haze,mount,tree,deep,light]=[
      ['7fbbba','f7db92','609487','264c49','184a49','a5dabb'],
      ['6c9eb2','edd8af','4d7985','203b49','1c424f','93c7cc'],
      ['ce7057','ffcc73','ae5949','5c3541','3b394f','ffad62'],
      ['799abe','def3ea','7899ae','344466','264967','d2f3ff'],
      ['302453','ae779a','514675','201f46','141e37','9a92e7']
    ][water]
    rect(0,0,200,80,sky)
    rect(0,20,200,20,haze)
    for(let i=0;i<42;i++)rect(rand(200),rand(21),water===4?1:rand(16)+2,1,haze)
    for(let i=-6;i<=6;i++){
      const r=Math.round(Math.sqrt(40-i*i))
      rect(49-r,15+i,2*r,1,'fff4bf')
    }
    for(let x=0;x<200;x+=2){
      const y=Math.floor(23+6*Math.sin(x/11)+4*Math.cos(x/6))+rand(3)
      rect(x,y,2,40-y,mount)
      if(water===3&&y<19)rect(x,y,2,19-y,'d6eeee')
    }
    for(let x=0;x<200;x+=4){
      const bank=Math.abs(x-100)
      if(bank<26)continue
      const y=38-rand(7)-Math.floor(bank/14)
      rect(x,y,4,40-y,tree)
      if(water===2)continue
      for(let j=0;j<4;j++)rect(x-j,y-9+j*3,1+2*j,4,tree)
    }
    rect(0,39,200,41,deep)
    for(let i=0;i<155;i++)rect(rand(200),40+rand(39),1+rand(11),1,i%4?mount:light)
    for(let i=0;i<20;i++)rect(40+rand(13),40+rand(20),1+rand(10),1,haze)
    for(let i=0;i<40;i++){
      const x=i%2?rand(34):199-rand(34)
      rect(x,50+rand(24),2,30,'11262a')
      rect(x,54+rand(18),1,15,tree)
    }
  }else{
    const forge=type==='forge'
    rect(0,0,200,80,'140f13')
    for(let y=0;y<80;y+=7)for(let x=-(y%2)*8;x<200;x+=16){
      rect(x,y,15,6,['413031','362930','473435','37282a'][rand(4)])
      rect(x,y,14,1,'5b423b')
    }
    for(const x of [6,64,130,188]){
      rect(x,0,7,70,'221517');rect(x,0,2,70,'74412c')
      for(const y of [8,46])rect(x-1,y,9,3,'151720')
    }
    for(const x of [20,142]){
      rect(x-3,26,44,37,'26191b');rect(x,20,38,43,'171418')
      rect(x+4,17,30,4,'5e4d44')
      for(let j=0;j<38;j++){
        const h=5+rand(forge?27:16)
        rect(x+j,60-h,1,h,'a13920');rect(x+j,62-h*.6|0,1,h,'ed6825')
        rect(x+j,62-h*.35|0,1,h,'ffc04d')
      }
      rect(x-2,59,42,4,'8c573a')
      if(forge){
        for(let i=0;i<7;i++)rect(x+2+i*5,42,2,17,'241e23')
        rect(x,48,38,2,'211922')
      }else{
        rect(x+19,0,1,37,'151316');rect(x+6,35,27,3,'916e51')
        rect(x+8,38,23,9,'211e22');rect(x+11,47,17,3,'211e22')
        rect(x+10,38,3,7,'62504a')
      }
    }
    rect(0,63,200,17,'351e16');rect(0,63,200,2,'a76234')
    for(let i=0;i<45;i++)rect(rand(200),66+rand(14),rand(16)+2,1,'663521')
    for(let i=0;i<30;i++)rect((i%2?22:142)+rand(34),10+rand(30),1,1,'ff993d')
  }
  const svg='<svg class="backdrop" aria-hidden="true" viewBox="0 0 200 80" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges">'+shapes+'</svg>'
  vistas.set(key,svg)
  return svg
}

// Regenerate only when changing the art. No runtime scene construction.
import { writeFileSync } from 'node:fs'
for(const [type,n] of [['forge',0],['hearth',0],...[0,1,2,3,4].map(i=>['water',i])]){
  writeFileSync(new URL('../dist/art/'+type+n+'.svg',import.meta.url),scenery(type,n).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" '))
}
