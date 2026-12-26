import { tierTints } from './tools.js'
import { armourKey,dressBody } from './armourArt.js'
import { icon } from './common.js'

// Heroes are drawn without a weapon. Armour, arms, equipped gear and hand tools are added per frame,
// on the same pixel grid, so a new item appears in hand without extra artwork.
// Palette first, then rows. k is the outline.
const heroBodies={
  ranger:['a116457 b22ae78 c8af084 d113838 ec8ffb4 f231d37 g41233a h834331 ieb3932 j951e37 lff7851 mffda66 nbd6234 offf4c2 pb5dbde qed963c r6482a0 s392262 t374862','........kkkkkkkk/......kkabbccbbakk/....kkdabeccbbaaabk/...kddaccbbaadddabak/...kdacbbaadkkkkkkaak/..kdaebbadkkffffffkd/..kdabbadkfffkkkkffk/..kdabbakffkkkeekkek/...kdabdkffkkkcckkck/...kddaakfggkkkkkkfk/....kdaddkhhgggghhk/...kkdadddkkkkkkddk/..kijjkkkkiiillliikk/.kjlliiijjmmiiijjjik/kijjkkmnnnomnjkkkjak/kjkkpbaaanqhddbbddar/kk.krbccbbhhnaabaast/..kaddaadaanqnbaaakr/..kddakkddddnqhmmakk/.kdabbkrkdaaanqhddkk/.kdaakrrrkdabbhhadk/kdaaaktrrkhhhhmmhhk/kdaddkfffknnnqmmqnk/kdaddkhhqkaaddddaak/kddaddkkdaaddkkkdaak/kdadddkdabbak..kabak/kdddkkkhnnhhk..knnhk/kkkk..khmqnhk..khmqhk/......khhhghk..khhghhk/.....kghhhhgk..kghhhhgk/.....kkkkkkkk..kkkkkkkk'],
  vanguard:['a951e37 beb3932 cff7851 dffda66 e6482a0 fb5dbde gf5fcff hed963c i374862 jfff4c2 lbd6234 m834331','......kkkkkkkk/....kkaabbcccabk/...kabbcbbbbbaabk/..kbbakkaaaakabk/..kak...kkakkdk/..kk...kkefgddfkkk/......kegffedhffgfk/.....kegffeedhfeffek/.....keffeeidheeeeek/.....kheedddjdddddhk/.....kefkkkkdhkkkkik/.....keikkcbkhkcbkik/....kkieikkklhkkkeik/..kkdakefeikmmkiefk/.khdddhhkeeiiiiikdh/kdeffggeddkkmmkkefe/khefffeeihdddjddhei/klddhhddlkeefdfdeki/kaakeeekefeedhdei/kabkiikkieeeddeik/kaakeefikiieeeikk/kabkifefkmmmddmmk/kaaakieikllhddhlk/kabakkkkeeeeeeeikk/kaaakkfeiiekkkiefek/kaaakeefefk...kefek/kabkeeiffek...kefeik/kaakidddhlk...khddlk/kakkiieeek....keiiek/kk.kieefek....keeifek/..kieeeeek....kieeeeik/..kkkkkkkk....kkkkkkkk'],
  arcanist:['aaf79fb b4fe7ff cf9a2ff d6441bd e392262 f231d37 gfff4c2 hffda66 if5fcff j6482a0 lb5dbde med963c n834331 o374862','..........kk/.........kak......b/........kcadk/.......kaaddek/......kaddeddk/.....kcadefeddk/....kaaddefeeddk/....kadeeddeddadk/...kaddddaaccadddk/..kdddaacggghhhaadk/.kkaaghddeeddeehhaakkk/kachddeekkkkkkkkkdddaak/.kddeeffkkkbbkkbbkeeek/..kkkedfkfkiikkiikfkk/....kajakfkkkkkkkfk/...kkaladkeeeddeekk/..kadhlhaahhhhhhhdd/.kdaadaddmddhbddmdd/.kadddekdedhbbdhded/kdeedakfdeddhddedke/keeeakjdkeeedheedkk/keedkkjlknnnhghnnk/keeakkokddaahhaaddk/kedak.kdeeddhmdeedk/kedk.kddedddhmddedk/kedkkadedaadhmddedak/keekadeddaddhmdddedak/kkkadeddaddehmedddeddk/..kdedaaddeehmeeddaddak/.kahhhmhhhhhghhhhmhhhmk/.kddeeeddddkkkdddeddddk/..kkkkkkkkk...kkkkkkkk']
}
const heroInk='#120f20',bowString='#e9e2d0',lookW=54,lookH=46,lookLeft=9,lookFloor=45
// Sleeve from light to dark, cuff, then hand from dark to light.
const heroArms={
  ranger:{sleeve:['#25b07a','#13675a','#103b3d'],cuff:'#ee9a3a',hand:['#8a4a33','#c4652f']},
  vanguard:{sleeve:['#b5dce0','#6484a8','#3a4a68'],cuff:'#ffd866',hand:['#6484a8','#b5dce0']},
  arcanist:{sleeve:['#b27cff','#6541bd','#3a2362'],cuff:'#ffd866',hand:['#3a4a68','#6484a8']}
}
const shoulderAt=[18,17]
// Hand tools lie flat with the grip on the left and the working edge below,
// so the edge leads the swing: forward when raised, down when it lands.
// Weapons use their inventory pictures.
const handTools={
  pick:'......ml/.......lll/.........ll/.........mll/.........tlm/rRrrrRrrrtTlm/.........tmm/.........mmm/.........mm/.......mmm/......dm',
  axe:'.........m/........ttt/rRrrrRrrrtTt/........ttt/........mmm/.......wlllm/.......wllll/.......lllll',
  hammer:'......dmmd/......mmmm/......TTTT/rRrrrrTTTT/......TTTT/......mlll/......mlll/......lwww',
  small:'......mmm/......TTT/rRrrrrTTT/......TTT/......mll/......lww',
  rod:'...hh/RRRrrrrrrrrrrrtttttttt/...uu',
  saw:'.tt/t..tllllllllll/R..twwwwwwwwwww/t..tmmmmmmmmmm/.tt.d.d.d.d.d',
  sickle:'........mm/......mmmmmm/.....ttt..mmm/RrRrrt......ml/...........ml/..........mml/.........mmll/.......lllwll/.........lll',
  ladle:'..........mm/.........ll.mm/rRrrrrrrrtl..mm/.........lloomm/..........ooo',
  flask:'....hh.eee/....h.eeeee/RrtttheeeccE/....h.eeeEE/....hh.EEE',
  wand:'............c/.........c.wcw/RrRrrrhrrt.ccwcc/.........C.wcw/............c',
  stick:'..............hhh/.............h..Th/rRrrrRrrrrrrRrrh.TTh/.............h..h/..............hh'
}
const handInk={r:'#a8683a',R:'#6e4028',l:'#cdd8ea',m:'#8593b4',d:'#55607f',w:'#ffffff',t:'#c98d3c',T:'#ffd866',h:'#e8d2a0',u:'#8a5a30',o:'#e06a34',e:'#ff6d8e',E:'#b52a55',c:'#6fe8ff',C:'#b27cff'}
// The parts that carry the tier: metal heads, the rod's upper half, the flask and the wand.
const tierParts={rod:{t:'m',h:'l',u:'d'},flask:{h:'l',e:'m',E:'d'},wand:{r:'m',R:'d',h:'l',C:'d',c:'m'},small:{l:'l',m:'m',d:'d',T:'m'}}
function mixInk(ink,to,share){
  const part=(color,i)=>parseInt(color.slice(i,i+2),16)
  return '#'+[1,3,5].map(i=>Math.round(part(ink,i)*(1-share)+part(to,i)*share).toString(16).padStart(2,'0')).join('')
}
function tierInk(name,tier){
  const m=tierTints[tier],shade={l:mixInk(m,'#ffffff',.25),m,d:mixInk(m,'#2b2145',.45)},ink={...handInk}
  for(const [letter,part] of Object.entries(tierParts[name]||{l:'l',m:'m',d:'d'}))ink[letter]=shade[part]
  // Legendary tools swap their brass fittings for teal, like their icons.
  if(tier===tierTints.length-1&&name!=='rod'&&name!=='flask')Object.assign(ink,{t:'#35b795',T:'#68ffdb'})
  return ink
}
// Hand position from the shoulder, then the angle of whatever it holds.
const swing=[[4,-5,72],[6,-2,28],[5,3,-18,{lean:2}],[6,-1,24,{lean:1}]]
export const heroWork={
  mining:['pick',swing],woodcutting:['axe',swing],smithing:['hammer',swing],jewels:['small',[[5,-2,58],[6,0,18],[6,2,-22,{lean:1}],[6,0,18]]],
  carpentry:['saw',[[4,4,-6],[6,3,-6,{lean:2}]]],herbalism:['sickle',[[6,1,25],[5,3,-24,{lean:2}]]],cooking:['ladle',[[5,0,-42],[6,0,-56,{lean:1}]]],
  alchemy:['flask',[[6,-1,10],[6,0,-38,{lean:1}]]],enchanting:['wand',[[4,-5,72],[6,-1,15,{lean:1}]]],
  fishing:['rod',[[6,1,38],[5,-2,56]],{size:1,line:40}],
  wayfinding:['stick',[[6,2,88,{leg:1}],[6,1,80,{step:1}],[6,2,88,{leg:2}],[6,1,80,{step:1}]],{grip:9}]
}

const lookGrid=(w=lookW,h=lookH)=>Array.from({length:h},()=>Array(w).fill(''))
function eachInk(grid,visit){grid.forEach((row,y)=>row.forEach((ink,x)=>{if(ink)visit(ink,x,y)}))}
function layer(base,top){eachInk(top,(ink,x,y)=>{if(base[y])base[y][x]=ink});return base}
function inkEdges(grid){
  const out=grid.map(row=>[...row]),solid=ink=>ink&&ink!==heroInk&&ink!==bowString
  grid.forEach((row,y)=>row.forEach((ink,x)=>{if(!ink&&[[0,1],[1,0],[0,-1],[-1,0]].some(([i,j])=>solid(grid[y+j]?.[x+i])))out[y][x]=heroInk}))
  return out
}
// Doubling with corner detection keeps turned pixels clean.
function smoothDouble(g){
  const out=lookGrid(g[0].length*2,g.length*2)
  g.forEach((row,y)=>row.forEach((p,x)=>{
    const a=g[y-1]?.[x]||'',b=row[x+1]||'',c=row[x-1]||'',e=g[y+1]?.[x]||''
    out[2*y][2*x]=c===a&&c!==e&&a!==b?a:p
    out[2*y][2*x+1]=a===b&&a!==c&&b!==e?b:p
    out[2*y+1][2*x]=e===c&&e!==b&&c!==a?c:p
    out[2*y+1][2*x+1]=b===e&&b!==a&&e!==c?e:p
  }))
  return out
}
function turnItem(item,[gx,gy],[hx,hy],degrees,size){
  const out=lookGrid(),src=smoothDouble(smoothDouble(item)),t=degrees*Math.PI/180,c=Math.cos(t),s=Math.sin(t)
  out.forEach((row,y)=>row.forEach((_,x)=>{
    const dx=x-hx,dy=y-hy
    row[x]=src[Math.floor((gy+.5+(dx*s+dy*c)/size)*4)]?.[Math.floor((gx+.5+(dx*c-dy*s)/size)*4)]||''
  }))
  return inkEdges(out)
}
function drawArm(arm,[sx,sy],[hx,hy]){
  const out=lookGrid(),n=Math.max(Math.abs(hx-sx),Math.abs(hy-sy))*2||1,flat=Math.abs(hx-sx)>=Math.abs(hy-sy)
  const dot=(x,y,ink)=>{if(out[y])out[y][x]=ink}
  for(let i=0;i<=n;i++)for(const k of [0,1,2])
    dot(Math.round(sx+(hx-sx)*i/n)+(flat?0:k-1),Math.round(sy+(hy-sy)*i/n)+(flat?k-1:0),i/n>.62&&i/n<.84?arm.cuff:arm.sleeve[k])
  for(const [u,v,k] of [[0,-1,1],[1,-1,1],[0,0,0],[1,0,0],[0,1,0]])dot(hx+u,hy+v,arm.hand[k])
  return inkEdges(out)
}
function drawLine(grid,[x,y],[u,v],ink){
  const n=Math.max(Math.abs(u-x),Math.abs(v-y))||1
  for(let i=0;i<=n;i++)grid[Math.round(y+(v-y)*i/n)][Math.round(x+(u-x)*i/n)]=ink
}
// Inventory pictures are pixel tiles with their own outline, which the turned copy redraws.
const itemGrids=new Map()
function itemGrid(d,id){
  if(!itemGrids.has(id)){
    const art=icon(d.items[id].icon,40),[,w,h]=art.match(/viewBox="0 0 (\d+) (\d+)"/).map(Number),grid=lookGrid(18,18)
    const left=w>=16?(18-w)/2:2,top=18-h-(w>=16?(18-h)/2:0)
    for(const [,ink,path] of art.matchAll(/<path fill="(#[0-9a-f]{6})" d="([^"]+)"/gi)){
      if(/^#(07060c|190f26|100e18)$/i.test(ink))continue
      for(const [,x,y] of path.matchAll(/M(\d+) (\d+)h1/g))if(grid[+y+top])grid[+y+top][+x+left]=ink
    }
    // One-sided axes are mirrored along the handle so the blade faces the enemy.
    if(d.items[id].weaponType==='Axe'){
      let back=0
      eachInk(grid,(ink,x,y)=>{back+=x+y<17?1:x+y>17?-1:0})
      if(back>0){
        const turned=lookGrid(18,18)
        eachInk(grid,(ink,x,y)=>{turned[17-x][17-y]=ink})
        turned.forEach((row,y)=>{grid[y]=row})
      }
    }
    itemGrids.set(id,grid)
  }
  return itemGrids.get(id)
}
function toolGrid(name,tier){
  const key='tool/'+name+tier
  if(!itemGrids.has(key)){
    const rows=handTools[name].split('/'),middle=rows.findIndex(row=>/^[rR]/.test(row)),grid=lookGrid(24,24)
    const inks=name==='stick'?handInk:tierInk(name,tier)
    rows.forEach((row,j)=>[...row].forEach((ink,i)=>{if(ink!=='.')grid[10+j-middle][i]=inks[ink]}))
    itemGrids.set(key,grid)
  }
  return itemGrids.get(key)
}
const bareBodies=new Map()
function bareBody(role){
  if(!bareBodies.has(role)){
    const [colors,tile]=heroBodies[role],ink={k:heroInk},cells=[]
    for(const color of colors.split(' '))ink[color[0]]='#'+color.slice(1)
    const rows=tile.split('/')
    rows.forEach((row,y)=>[...row].forEach((v,x)=>{if(v!=='.')cells.push([x,y,v,ink[v]])}))
    bareBodies.set(role,{cells,tall:rows.length})
  }
  return bareBodies.get(role)
}
function heroFrame(role,{item,grip,pose:[px,py,degrees],size=1,bow,pull,shield,armour,leg=0,step=0,line=0,lean=0}){
  const {cells,arm,pad}=armour,grid=lookGrid(),body=lookGrid()
  const top=lookFloor-bareBody(role).tall-step,tilt=y=>y<20?lean:y<26?lean>>1:0,split=role==='ranger'?14:12
  for(const [x,y,ink] of cells)body[y+top-(leg&&role!=='arcanist'&&y>=26&&(leg===1)===(x<split)?1:0)][x+lookLeft+tilt(y)]=ink
  layer(grid,inkEdges(body))
  if(shield){
    const front=lookGrid()
    eachInk(shield,(v,x,y)=>{front[y+top+14][x+lookLeft-6]=v})
    layer(grid,inkEdges(front))
  }
  const shoulder=[shoulderAt[0]+lookLeft+lean,shoulderAt[1]+top],hand=[shoulder[0]+px,shoulder[1]+py]
  if(item){
    // The painted string and arrow are removed so the string can follow the other hand.
    const held=bow?item.map(row=>row.map(v=>['#cfc7b4','#c98d4e','#f4fbff'].includes(v)?'':v)):item
    const front=turnItem(held,grip,hand,degrees,size)
    if(bow){
      const tips=[]
      front.forEach((row,y)=>{const x=row.findIndex(v=>v&&v!==heroInk);if(x>=0)tips.push([x,y])})
      const nock=[pull?shoulder[0]-5:tips[0][0]-1,hand[1]]
      for(const tip of [tips[0],tips.at(-1)])drawLine(front,tip,nock,bowString)
      if(pull){
        const y=nock[1]-1,end=hand[0]+4
        for(let x=nock[0];x<=end+1;x++)front[y][x]=x>=end?'#ffffff':x<nock[0]+3?'#ff7a4d':'#e0a860'
        front[y-1][end]='#dfe9ef';front[y+1][end]='#8a9aae'
        layer(front,drawArm(arm,[lookLeft+7,shoulder[1]],[nock[0]+1,y]))
      }
    }
    if(line){
      let tip=[0,lookH]
      eachInk(front,(v,x,y)=>{if(v!==heroInk&&y<tip[1])tip=[x,y]})
      drawLine(front,[tip[0]+1,tip[1]+1],[tip[0]+1,Math.min(lookFloor-8,tip[1]+line)],bowString)
    }
    layer(grid,front)
  }
  layer(grid,drawArm(arm,shoulder,hand))
  // The near shoulder plate sits on top of the arm.
  const plate=lookGrid()
  for(const [x,y,ink] of pad)plate[y+shoulder[1]][x+shoulder[0]]=ink
  return layer(grid,inkEdges(plate))
}
function lookSVG(grid,box=[0,0,lookW,lookH]){
  const paths={}
  grid.forEach((row,y)=>{
    for(let x=0,end;x<lookW;x=end){
      end=x+1
      while(end<lookW&&row[end]===row[x])end++
      if(row[x])paths[row[x]]=(paths[row[x]]||'')+'M'+x+' '+y+'h'+(end-x)+'v1H'+x+'z'
    }
  })
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+box.join(' ')+'" shape-rendering="crispEdges">'+Object.entries(paths).map(([ink,path])=>'<path fill="'+ink+'" d="'+path+'"/>').join('')+'</svg>'
}
// Heroes without a weapon still fight, so they carry their starter one.
export function heldGear(d,role,worn){
  const wielded=worn?.[role==='ranger'?'ranged':'main'],id=d.items[wielded]?wielded:d.classes[role].starter,off=worn?.off,kind=d.items[id]?.weaponType
  return {id,kind,shield:d.items[off]&&role==='vanguard'?off:'',armour:armourKey(worn)}
}
// Rest first, then the frames of one attack.
function fightPoses(role,kind){
  if(kind==='Bow')return [[9,0,-45,{pull:true}],[9,0,-45]]
  if(kind==='Crossbow')return [[9,0,-45],[7,-1,-38]]
  if(kind==='Staff'||kind==='Wand')return [[7,3,45],[8,1,14]]
  return [[4,4,0],[5,-6,40],[6,3,-52]]
}
function gearOptions(d,{id,kind,shield}){
  return {item:itemGrid(d,id),bow:kind==='Bow',shield:shield?itemGrid(d,shield):null,
    ...(kind==='Bow'?{grip:[10,7],size:1.35}:kind==='Crossbow'?{grip:[8,9],size:1.2}:kind==='Staff'||kind==='Wand'?{grip:[7,10],size:1.3}:{grip:[4,13],size:1})}
}
const lookCache=new Map()
function remembered(key,make){
  if(!lookCache.has(key)){
    if(lookCache.size>60)lookCache.clear()
    lookCache.set(key,make())
  }
  return lookCache.get(key)
}
// Frames for the scene. Work frames loop in CSS; fight frames play when a blow lands.
export function heroFrames(d,role,worn,skill,tier=0){
  role||='ranger'
  const work=heroWork[skill],gear=heldGear(d,role,worn)
  return remembered([role,work?skill+tier:gear.id+'/'+gear.shield,gear.armour].join('/'),()=>{
    const [tool,poses,extra={}]=work||['',fightPoses(role,gear.kind)]
    const options=work?{item:toolGrid(tool,tier),size:1.25,...extra,grip:[extra.grip||1,10]}:gearOptions(d,gear)
    const armour=dressBody(d,role,worn,bareBody(role).cells,heroArms[role])
    return poses.map(pose=>lookSVG(heroFrame(role,{...options,armour,...pose[3],pose}))).join('')
  })
}
export function heroPortrait(d,role,worn){
  const gear=heldGear(d,role,worn)
  return remembered(['portrait',role,gear.id,gear.shield,gear.armour].join('/'),()=>{
    const grid=heroFrame(role,{...gearOptions(d,gear),armour:dressBody(d,role,worn,bareBody(role).cells,heroArms[role]),pose:fightPoses(role,gear.kind)[0],...fightPoses(role,gear.kind)[0][3]})
    const top=grid.findIndex(row=>row.some(Boolean))
    return lookSVG(grid,[2,top,46,lookH-top])
  })
}
// Every portrait reads --look-<role>, so one update dresses the whole interface.
let dressed=''
export function dressHeroes(s,d,root=globalThis.document?.documentElement){
  const worn=role=>role===s.role?s.equipped:s.loadouts?.[role]
  const key=Object.keys(heroBodies).map(role=>Object.values(heldGear(d,role,worn(role))).join()).join('/')
  if(key===dressed||!root?.style?.setProperty)return
  dressed=key
  for(const role of Object.keys(heroBodies))root.style.setProperty('--look-'+role,'url("data:image/svg+xml,'+encodeURIComponent(heroPortrait(d,role,worn(role)))+'")')
}
