// One character per pixel. Dark silhouettes keep gear legible against busy terrain.
import { writeFileSync } from 'node:fs'
const palette={
 x:'#120f20',k:'#231d37',d:'#41233a',b:'#834331',f:'#bd6234',o:'#ed963c',y:'#ffda66',w:'#fff4c2',
 u:'#374862',g:'#6482a0',a:'#b5dbde',s:'#f5fcff',r:'#951e37',e:'#eb3932',t:'#ff7851',
 n:'#113838',m:'#116457',l:'#22ae78',j:'#8af084',i:'#c8ffb4',
 v:'#392262',h:'#6441bd',p:'#af79fb',z:'#f9a2ff',c:'#4fe7ff',q:'#2789eb'
}
function sprite(name,raw){
 const rows=raw.split('\n').slice(1,-1)
 const width=Math.max(...rows.map(r=>r.length))
 const paths={}
 rows.forEach((row,y)=>[...row].forEach((ch,x)=>{
   if(ch===' ')return
   if(!palette[ch])throw Error(ch)
   paths[ch]=(paths[ch]||'')+'M'+x+' '+y+'h1v1h-1Z'
 }))
 const svg=Object.entries(paths).map(([id,path])=>'<path fill="'+palette[id]+'" d="'+path+'"/>').join('')
 writeFileSync('dist/art/'+name+'.svg','<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+rows.length+'" viewBox="0 0 '+width+' '+rows.length+'" shape-rendering="crispEdges">'+svg+'</svg>')
}
sprite('ranger',`
        xxxxxxxx
      xxmlljjllmxx
    xxnmlijjllmmmlx
   xnnmjjllmmnnnmlmx
   xnmjllmmnxxxxxxmmx
  xnmillmnxxkkkkkkxnx     xx
  xnmllmnxkkkxxxxkkxx    xyox
  xnmllmxkkxxxiixxix    xwfx
   xnmlnxkkxxxjjxxjx     xyox
   xnnmmxkddxxxxxxkx     xfyo x
    xnmnnxbbddddbbx       xoyx
   xxnmnnnxxxxxxnnx       xfwyx
  xerrxxxxeeettteexx       xoyx
 xrtteeerryyeeerrrex        xoyx
xerrxxyfffwyfrxxxrmxx       xfwx
xrxxalmmmfobnnllnnmgyx     xgagx
xx xgljjllbbfmmlmmvugxxxxxxggggx
  xmnnmmnmmfoflmmmxgabbffoxxxxxxx
  xnnmxxnnnnfobyymxxbbyooyywwwwasx
 xnmllxgxnmmmfobnnxxxxbffbxggggx
 xnmmxgggxnmllbbmnx   xxxx xagx
xnmmmxuggxbbbbyybbx       xoyx
xnmnnxkkkxfffoyyofx      xfwyx
xnmnnxbboxmmnnnnmmx      xoyx
xnnmnnxxnmmnnxxxnmmx    xfyo x
xnmnnnxnmllmx  xmlmx   xwox
xnnnxxxbffbbx  xffbx    xx
xxxx  xbyofbx  xbyobx
      xbbbdbx  xbbdbbx
     xdbbbbdx  xdbbbbdx
     xxxxxxxx  xxxxxxxx
`.replaceAll('yo x','yox'))
sprite('vanguard',`
      xxxxxxxx
    xxrreetttrex
   xreeteeeeerrex
  xeerxxrrrrxrex
  xrx   xxrxxyx
  xx   xxgasyyaxxx
      xgsaagyoaasax          xx
     xgsaaggyoagaagx        xsx
     xgaagguyogggggx       xsax
     xoggyyywyyyyyox      xssax
     xgaxxxxyoxxxxux     xssagx
     xguxxtexoxtexux    xssagx
    xxuguxxxfoxxxgux   xssagx
  xxyrxgaguxbbxugax   xssagx
 xoyyyooxgguuuuuxyox xssagx
xynaassgyyxxbbxxgagyxssagx
xogaaagguoyyywyyoguxssagx
xfyyooyyfxggayaygxussagx
xrrxgggxgaggyoyguxxyggx
xrexuuxxugggyyguxfgoyoxxx
xrrxggauxuuggguxxgyffyyox
xrexuagaxbbbyybbxyguxxxfx
xrrrxuguxffoyyofxgux    x
xrerxxxxggggggguxx
xrrrxxaguugxxxugagx
xrrrxggagax   xgagx
xrexgguaagx   xgagux
xrrxuyyyofx   xoyyfx
xrxxuugggx    xguugx
xx xuggagx    xgguagx
  xugggggx    xuggggux
  xxxxxxxx    xxxxxxxx
`.replace('xyn','xyg'))
sprite('arcanist',`
          xx                 c
         xpx      c         csc
        xzphx                c
       xpphhvx            xx   xx
      xphhvhhx            xpxcxpx
     xzphvkvhhx           xhxcxhx
    xpphhvkvvhhx          xhcscphx
    xphvvhhvhhphx         xhcscphx
   xphhhhppzzphhhx         xpcphx
  xhhhppzwwwyyypphx         xyox
 xxppwyhhvvhhvvyyppxxx      xyo x
xpzyhhvvxxxxxxxxxhhhppx     xbx
 xhhvvkkxxxccxxccxvvvx      xbx
  xxxvhkxkxssxxssxkxx       xox
    xpgpxkxxxxxxxkx         xbx
   xxpaphxvvvhhvvxx      c  xbx
  xphyayppyyyyyyyhhx    csc xyx
 xhpphphhohhychhohhpx    c xopx
 xphhhvxhvhycchyhvhhpxxxxxxxoyox
xhvvhpxkhvhhyhhvhxvhppphxggxyx
xvvvpxghxvvvhyvvhxxvhhvxxuuxbx
xvvhxxgaxbbbywybbx xxxx xx xbx
xvvpxxuxhhppyypphhx        xyx
xvhpx xhvvhhyohvvhx        xbx
xvhx xhhvhhhyohhvhx        xbx
xvhxxphvhpphyohhvhpx       xyx
xvvxphvhhphhyohhhvhpx      xbx
xxxphvhhphhvyovhhhvhhx     xbx
  xhvhpphhvvyovvhhphhpx    xyx
 xpyyyoyyyyywyyyyoyyyox    xbx
 xhhvvvhhhhxxxhhhvhhhhx    xbx
  xxxxxxxxx   xxxxxxxx     xxx
`.replace('yo x','yox'))
sprite('arrow',`
ix xi
ji ij
 ixi
  i
  i
  i
  w
  w
  w
  w
  w
  w
  w
  w
  w
  w
  w
  w
  i
 iii
ijiji
 iji
  j
`)
sprite('bolt',`
        ssccc
       csssc
      csssc
     csssc
    csssc
   csssc
  cssscccccc
 cssssssssc
cccccqsssc
     cssc
    cssc
    cssc
   cssc
   csc
  csc
  cc
 c
`)
sprite('fire',`
       y
     e oy
    et ew   e
  e  yoew  ty
  te otww  yy
  yoeyoowweyt
 teoyyyyyyyoot
 eoyywwwwyyyoe
royywwsswwyyot
roywwsssswwyoe
reoywwsswwyoer
 reoywwwwyoer
  reoyyyyoer
    reeeer
`)
sprite('slash',`
                   w
                  wy
                wwy
               wwy
             wwwyo
            wwsyy
           wwsyy
          wwsyy
         wwsyy
        wwsyy
       wwsyy
      wwsyy
     wwsyy
    wwsyy
   wwwyo
  wwy
 wwy
 wy
w
`)
sprite('spin',`
          yyyyyyyyyyy
       oyywwwwwwwwwwwyy
     oywwwwyyyyyyyyywwwy
   oywwwyyo         yywwy
  owwwyo              ywwy
 ywwwy                 yw
 ywwy                 yy
 owwy                y
  ywwyy
    ywwyyyy        yyyyww
      yywwwwwwwwwwwwwwyy
         yyyyyyyyyyyy
`)
