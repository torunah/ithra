const {createCanvas,loadImage}=require('@napi-rs/canvas'),fs=require('fs')
let canvas,c,seed=2206,R=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
function size(w,h=w){canvas=createCanvas(w,h);c=canvas.getContext('2d');c.imageSmoothingEnabled=false}
function save(k){fs.writeFileSync('dist/art/'+k+'.png',canvas.toBuffer('image/png'))}
function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h))}
function dot(x,y,col){rect(x,y,1,1,col)}
function line(x,y,X,Y,col,w=1){
 const n=Math.max(Math.abs(X-x),Math.abs(Y-y),1)
 for(let i=0;i<=n;i++)rect(x+(X-x)*i/n,y+(Y-y)*i/n,w,w,col)
}
function disk(x,y,r,col){
 for(let i=-r;i<=r;i++){
 const w=Math.round(Math.sqrt(r*r-i*i));rect(x-w,y+i,2*w+1,1,col)}
}
const make=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h})
const palette={x:'#10131e',k:'#232134',s:'#494057',u:'#695871',t:'#a87969',b:'#704438',d:'#47303a',f:'#bd8150',o:'#edaa60',y:'#ffdb87',w:'#fff4c9',r:'#993833',e:'#e95839',l:'#32aa97',m:'#196161',n:'#143642',a:'#97d7c5',g:'#85929a',v:'#454f60',p:'#bf80f2',h:'#7e4caa'}
function sprite(x,y,rows){
 rows.forEach((s,j)=>[...s].forEach((l,i)=>{if(palette[l])rect(x+i,y+j,1,1,palette[l])}))
}
function hunter(){
 sprite(1,0,[
 '         xxxxxx','       xxallllmx','      xalllmmmlmx','     xllmmnnnmmmlx','     xlmnxxxxxxnnx','    xlmxxfffbbxxxx','    xmmxbbtoyftfx','    xmnbbbywxoyfx','    xnnxbbfffbbx','    xnnnxbttffx','   xxeeeerrrrrxx',' xxeerrryeeerrrx','xerrxxgggynnnvgx','xrxxvgvvvgnmmvvx','xx xgssgvmnnnmvxxx','   xgvggmnnyymbggoox','  xvvvxbfnmmnnxbbbfx','  xnnxbbbyffyfx',' xmnnxffffybbyx',' xlmnxmmnnbbbnx','xmmmnxvnnnxxxnvx','xnnnxvgvvx xnvvgx','xnnxxvvvsx xsvvvx','xxx xbbbx  xxbbbx','    xbbbx   xbbbx','    xdddbx  xdddbx','    xxxxxxx xxxxxxx'])
 line(18,7,23,14,'#613727',2);line(23,14,19,24,'#633627',2)
 line(19,7,24,14,'#ffd074');line(24,14,20,24,'#e29444')
 line(18,7,17,15,'#ecd3a899');line(17,15,19,24,'#ecd3a899')
 rect(16,15,11,1,'#ffeaad');rect(25,14,1,3,'#f8ead2')
}
size(30,28);hunter();save('archer')
size(36,23);sprite(0,0,[
'       xx   x',
'       xgx xx',
'      xgavxgx',
'     xgaggggxx                 xx',
'    xagagggvggxx              xgx',
'   xgyxgvvgagggvxxxxxxxx    xxggx',
'  xgxogvvsvaaggggggggggvxxxxgggvx',
' xxxgggvvgaggggvvvvvvvvggvgvvgvx',
'xkwwwagvgawaggvvvssssvvggvvvvsx',
'xxxkkggawwwagggvvvvvvvvggvsxxx',
'   xxxgwwwwaggvvvvvvvggggvsx',
'     xvawwgggagggggvggggvsx',
'     xvgawgvaaaaaaaxggvvvsx',
'      xgggvxagxxxxxxvgvsxvsx',
'      xgvgsxgx      xvgvxxvsx',
'      xvvxsgx       xvgvx xvsx',
'      xggxsvx        xvgx  xgx',
'     xggxxggx        xggx  xgx',
'    xwaxxwax        xwax  xgax',
'    xxxxxxxxx       xxxxxxxxxx'])
save('wolf')
size(34,22);sprite(0,0,[
'             xx xx x',
'       xxx  xusxsxxsx',
'        xtxxutsusssksxxx',
'         xttuttssssssskxx',
'      xxxxbtbtttbbussusskx',
'    xuttbbxtbbdbbbtbbbskkxx  xxx',
'   xbtbbbxxtbddbbdbbbbdsskkxxkxkx',
'  xbxyexbbdddddbbdddddkddskx xxx',
'xxdbbbbbywxkkdddkkkkkkkdddkx',
'xttttbbbywxkkdddkkkskkkdddkx',
'xbxbxbbywxkkkkkkkkskkkddddkx',
'xdddbwwxxdddddddbbddddsskkx',
' xxxxyyxxkkdssssddddddsskkx',
'        xbdkkxssxxxxxkdbbkx',
'        xbbkx xdkx  xdkx xbkx',
'       xbbkx xbkx   xbkx xbkx',
'       xdkx  xdkx   xdkx  xdkx',
'      xkkx  xkkx   xkkx  xkkx',
'      xxxx  xxxx   xxxx  xxxx'])
save('boar')
size(16);sprite(0,0,['  xx     xx','  xgx   xgx','  xvgxxxggx','  xggvvvggvx',' xxagggggavxx','xggvxgggxvggx','xgvxyxvxyxvgx',' xxgggavgggx','  xgawxwagx','  xvawwwavx','  xvgaagvvx',' xgvvgvgvvgx','xgxxvgxgvxxgx','xx  xvxvx  xx','     xxx']);save('pelt')
size(16);sprite(0,0,['          xx','          xwx','          xwx','          xwyx','         xwwyx','        xwwyyx','       xwwyyyx','     xxwwyyofx','   xxwwwyyofx','  xfwwyyyofx','  xofwyyofx',' xfoofyofx',' xffooffx','  xbfffx','   xxxx']);save('tusk')
function grad(stops,y=125){let g=c.createLinearGradient(0,0,0,y);stops.forEach((v,i)=>g.addColorStop(i/(stops.length-1),v));return g}
function pine(x,y,h,col,lit){
 rect(x-h*.021,y-h,h*.043,h,col)
 for(let j=0;j<h*.92;j+=1+R()*h*.018){
  let w=(.38+R()*.7)*j*.255
  for(let i=-w;i<w;i++){
    let yy=y-h+j+Math.abs(i)*.45+R()*h*.037
    rect(x+i,yy,1,1+R()*h*.045,col);if(R()<.17)dot(x+i,yy,lit)}
 }}
function mesa(x,y,w,h,top,face,dark){
 for(let i=0;i<w;i++){
 const j=Math.min(i,w-i),dy=j<6?10-j:0
 rect(x+i,y+dy,1,h-dy,face)
 if(i>w*.6||R()<.09)rect(x+i,y+dy,1,h*(.45+R()*.55),dark)
 rect(x+i,y+dy,1,3+R()*2,top)
 }
 for(let i=0;i<h;i+=7)rect(x-i*.13,y+i+7,w+i*.2,1,dark)
}
function cactus(x,y,h){
 const w=Math.ceil(h*.14)
 for(let [dx,dy] of [[0,0],[-w*2,.28],[w*2,.17]]){
 rect(x+dx,y-h+dy*h,w,h*(dx?.28:1),'#234338')
 rect(x+dx,y-h+dy*h,2,h*(dx?.28:1),'#779549')
 if(dx)rect(x+Math.min(dx,0),y-h+dy*h+.25*h,Math.abs(dx)+w,w,'#314931')
 }
}
function landscape(arid){
 size(480,176)
 rect(0,0,480,176,grad(arid?['#a85455','#ff9f4b','#ffdd75']:['#489ac0','#a4dccd','#ffeca2']))
 disk(arid?288:189,45,19,arid?'#fff5b0':'#fffad1')
 for(let i=0;i<60;i++)rect(R()*480,R()*65,15+R()*32,1+R()*2,'#ffffdc44')
 for(let j=0;j<3;j++)for(let x=0;x<480;x++){
 let h=46+19*j+12*Math.sin(x/34+j*3)+Math.sin(x/10)*4+R()*2
 rect(x,h,1,129-h,(arid?['#dd7751','#bc5342','#974336']:['#77b1ac','#568e85','#376c5f'])[j])}
 if(arid){
 for(let [x,y,w] of [[66,38,77],[152,56,14],[200,63,29],[326,35,54],[313,52,10],[382,63,31]])mesa(x,y,w,100-y,'#f9934b','#c35435','#973732')
 for(let [x,y,w] of [[0,12,63],[53,48,42],[365,77,65],[413,30,73],[122,77,54]])mesa(x,y,w,120-y,'#d75c32','#a03e2d','#692232')
 for(let i=0;i<8;i++){let x=235+R()*68,y=14+R()*17;line(x,y,x+3,y+2,'#833c2c');line(x+3,y+2,x+7,y-1,'#833c2c')}
 }else{
 for(let i=0;i<260;i++){let x=R()*480;pine(x,112,11+R()*30+Math.abs(x-212)*.2,'#295d52','#81aa65')}
 for(let x of [180,225,279]){
 let y=87+R()*6
 rect(x,y,27,17,'#e1b06b');rect(x+18,y-14,4,13,'#6f4330')
 for(let j=0;j<13;j++)rect(x+12-j*1.25,y-12+j,j*2.5+2,1,j%3?'#a14624':'#6d312b')
 rect(x+6,y+4,5,8,'#593724');rect(x+16,y+5,5,4,'#ffe383')
 }
 }
 for(let y=102;y<176;y++){
 let t=y-102,w=7+t*.71+Math.max(0,t-17)*7,m=244+Math.sin(t/6)*10
 rect(0,y,480,1,arid?'#c4532d':'#83aa38')
 rect(Math.floor(m-w),y,2*w,1,arid?'#ef9146':'#bb8949')
 for(let i=0;i<78;i++){let x=R()*480;rect(x,y,1+R()*7,1,Math.abs(m-x)<w?R()<.6?'#ffcd7077':'#6f3a2955':R()<.4?arid?'#ffac49':'#bcd459':arid?'#963e2b':'#52853b')}
 }
 for(let j=0;j<2;j++)for(let x=0;x<140;x+=3+R()*7){
 let xx=j?480-x:x
 if(arid)cactus(xx,115+R()*16,(140-x)*.24*R()+9)
 else pine(xx,114+R()*12,25+(140-x)*R()*1.25,'#143c36','#3f793a')
 }
 if(!arid)for(let x of [18,55,405,455])pine(x,150,194,'#0e2e2f','#2b5638')
 else for(let x of [46,408,445])cactus(x,148,55)
 for(let x=0;x<480;x++){
 let h=6+Math.pow(Math.abs(x-240)/240,4)*38+R()*6
 rect(x,176-h,1,h,arid?'#5c2730':'#0f332d')
 for(let j=0;j<h;j++){if(R()<.33)rect(x,176-h+j,1+R()*4,1,j<4?arid?'#ca5531':'#609137':arid?'#833030':'#255431')}
 if(R()<.07)rect(x,174-h,2,2,R()<.6?'#ffcf53':'#f86a45')
 }
 save(arid?'reach':'vale-hunt')
}
landscape(false);landscape(true)

// Zone bosses. Larger silhouettes with a gold crown glint to read as rare foes.
size(48,40);sprite(0,0,[
'            xx      xx',
'           xssx    xssx',
'          xsggsx  xsggsx',
'          xggggsxxsgggsx',
'         xxggggggggggsxx',
'        xsgggsxxxxxsgggsx',
'        xgggxsx   xsxgggx',
'       xsgggx xx xx xgggx',
'       xggggx xgxx xggggx',
'       xgggggxgggxgggggx',
'        xsssggggggggsssxx',
'       xxggggggggggggggsx',
'      xsgggggsxssxsgggggsx',
'     xsgggsxsx xgx xsxsggxx',
'    xsggsx  xsgxgxgsx  xsggx',
'   xsggx   xsggggggggx   xsggx',
'  xsggx   xsggxsxsgggsx   xsggx',
' xsggx   xsggx xgx xsggxx  xsggx',
'xsggsx  xsggsx xgx xsggsx  xsggsx',
'xgggsx xsggsx  xgx  xsggsx xsggxx',
'xggggx xggsx   xgx   xsggg xggggx',
'xsgggx xggx    xgx    xsggx xsgggx',
' xgggx  xx     xxx     xx xggggxx',
' xsgggxx        x         xggggsx',
'  xsggggxxxxxxxxxxxxxxxxxxxxgggsx',
'   xssggggggggggggggggggggggsssx',
'    xxssssssssssssssssssssssxx',
'      xxxxxxxxxxxxxxxxxxxxx'])
save('matriarch')
size(48,40);sprite(0,0,[
'     xx           xx',
'    xbxx         xxbx',
'   xbtbx        xbtbbsx',
'   xbttbxxxxxxx btttbsx',
'  xsbtttttttttttttttbsx',
' xsbtttttttttttttttttbsx',
'xbtttttsxxssssssxxtttttbx',
'xbtttsx     x     xsttttbsx',
'xbttsx  xkx x xkx  xstttbx',
'xbttsx xkkx xxxkkx xstttbx',
'xbttsx xkkxxx xkkx xstttbx',
'xbttsxxkkkbbbbxkkkxxstttbx',
'xbttskxkbbdbbbbbdbxkksttbx',
'xbttskkbbbbbbbbbbbbbksttbx',
'xbttskbbbbxbbxbbbbbbksttbx',
'xbttbkbbbx xbx xbbbbbkttbx',
'xbttkbbbbxx xbx xbbbbbktx',
'xbtkbbbbxxxx xxx xxxbbbkx',
'xbsbbbbbxx       xxbbbbbx',
'xbsbbbx  xx     xx  xbbsx',
'xbttbx xx         xx xbtx',
'xbttbx               xbtx',
'xbttbxx             xxbtbx',
'xbttttbxxxxxxxxxxxxbtttbx',
'xbtttttttttttttttttttttbx',
'xxbttttttttttttttttttbxx',
'  xxxbbbbbbbbbbbbbbbxxx',
'     xxxxxxxxxxxxxxxx'])
save('chieftain')
size(48,40);sprite(0,0,[
'          xssx     xssx',
'          xkksx   xskkx',
'          xkkksx xskkkx',
'          xkkkkxxkkkkx',
'          xskkkkkkkksx',
'           xkkkkkkkx',
'          xkkxkkkkxkkx',
'         xkkx xkkx xkkx',
'         xkx  xkkx  xkx',
'        xxkx  xkkx  xkxx',
'       xskkxx xkkx xxkksx',
'      xskkkkxxkkkxxkkkksx',
'     xskkkkkkkkkkkkkkkksx',
'    xskkkkkkkkkkkkkkkkkksx',
'   xskkkkkkkkkkkkkkkkkkkksx',
'  xsskkkkkkkkkkkkkkkkkkkkssx',
' xskkksxxkkkkkkkkkkkkxxskkkkx',
'xskkx   xskkkkkkkkkksx   xskkx',
'xkkx     xskkx  xskkx     xkkx',
'xkkx     xskx    xskx     xkkx',
'xkkx    xskx      xskx    xkkx',
'xkkx    xkx        xkx    xkkx',
'xkkx    xkx        xkx    xkkx',
'xskkx  xskx        xkx   xkkxs',
' xskkxxskx          xkxxkkkx',
'  xsskkkkx          xkkkkssx',
'   xxssssx          xssssx',
'      xxxx          xxxx'])
save('tollkeeper')
size(48,40);sprite(0,0,[
'          xxxx        xxxx',
'         xeeerx      xreeex',
'        xerrrrrx    xrrrrrex',
'        xerrrrrrxx xrrrrrrex',
'       xerrrrrrrrxxrrrrrrrex',
'       xerrrrrrrrrrrrrrrrrex',
'      xerrrrrrrrrrrrrrrrrrre',
'      xerrrrrrxssxrrrrrrrrex',
'     xerrrrrrxsksxrrrrrrrre',
'     xerrrrrrxssxrrrrrrrrrex',
'    xerrrrrrrrrrrrrrrrrrrrex',
'    xerrrrrrrrrrrrrrrrrrrre',
'   xerrrrrrrrrrrrrrrrrrrrrex',
'   xerrrrrrrrrrrrrrrrrrrrrex',
'  xerrrrrrrrrrrrrrrrrrrrrrrex',
'  xerrrrrrrrrrrrrrrrrrrrrrrex',
' xerrrrrrrrrrrrrrrrrrrrrrrre',
' xerrrrrrrrrrrrrrrrrrrrrrrex',
'xerrrrrrrrrrrrrrrrrrrrrrrrrex',
'xerrrrrrrrrrrrrrrrrrrrrrrrrex',
'xerrrrrrrrrrrrrrrrrrrrrrrrrex',
'xerrrrrrrrrrrrrrrrrrrrrrrrrex',
'xeerrrrrrrrrrrrrrrrrrrrrrreex',
'xeerrrrrrrrrrrrrrrrrrrrrrreex',
' xeerrrrrrrrrrrrrrrrrrrrree',
'  xeerrrrrrrrrrrrrrrrrrree',
'   xxeeeerrrrrrrrrrreeexx',
'     xxxeeeeeeeeeeexxx'])
save('warlord')
size(48,40);sprite(0,0,[
'       xx                    xx',
'      xmmlx                xmmlx',
'     xmlllmx              xmlllmx',
'    xmlllllmx            xmlllllmx',
'   xmlllllllmx          xmlllllllmx',
'  xmlllmlllllmx        xmllllmlllmx',
' xmlllmlmlllllmx      xmlllllmllelx',
'xmlllmlmmlllllmxxxxxxxmlllllmlmmllx',
'xllllmllmmlllllllllllllllllmmlllllx',
'lllllmllllllllllllllllllllllmllllll',
'lllllmmllllllllllllllllllllmlllllll',
'lllllllllllllllllllllllllllllllllll',
'lllllllllllllmlllllmlllllllllllllll',
'llllllllllllmmlllllmlllllllllllllll',
'lllllllllllmml  x  mllllllllllllllll',
'llllllllllmmlx xxx xmllllllllllllll',
'llllllllllmmllm xxx mllmlllllllllll',
'llllllllllmlllm mmm mllmlllllllllll',
'llllllllllmlllm     mllmlllllllllll',
'llllllllllmlllm     mllmlllllllllll',
'llllllllllmlllm     mllmlllllllllll',
'llllllllllmlllm     mllmlllllllllll',
'llllllllllmmlm       mllmlllllllllll',
' xllllllllmmlm       mllmlllllllllx',
' xllllllllmmll       llmllllllllllx',
'  xlllllllmlll       llmlllllllllx',
'   xllllllmmll       llmlllllllx',
'    xxlllllmml       llmlllllxx',
'      xlllllml       lmlllllx',
'        xlllml       lmlllx',
'          xxlx       xllxx',
'            xx       xx'])
save('mireborn')
size(48,40);sprite(0,0,[
'         xx              xx',
'        xnnx            xnnx',
'       xnaanx          xnaanx',
'       xnaaanxxxxxxxxxxaaanx',
'       xnaaaannnnnnnnnnaaanx',
'      xnnnaaaannnnnnnaaannnx',
'     xnnnnnaaaannnnnaaaannnx',
'    xnnnnnnnnnnnnnnnnnnnnnnx',
'   xnnnnnnnnnnnnnnnnnnnnnnnx',
'  xnnnnnnnxnnnnnnnnnxnnnnnnnx',
' xnnnnnnnxxnnnnnnnnnxxnnnnnnnx',
' xnnnnnnx xnnnnnnnnnx xnnnnnnx',
' xnnnnnx   xnnnnnnnx   xnnnnnx',
' xnnnnx     xnnnnnnx    xnnnnx',
' xnnnx   xx  xnnnnx  xx  xnnnx',
' xnnx   xnnx xnnnnx xnnx  xnnx',
' xnnx   xnnx xnnnnx xnnx  xnnx',
' xnnx   xnnx xnnnnx xnnx  xnnx',
' xnnx  xnnnx xnnnnx xnnnx  xnnx',
' xnnx  xnnx  xnnnnx  xnnx  xnnx',
' xnnx  xnnx  xnnnnx  xnnx  xnnx',
' xnnx xnnx   xnnnnx   xnnx xnnx',
' xnnx xnnx   xnnnnx   xnnx xnnx',
' xnnnxnnx    xnnnnx    xnnxnnnx',
' xnnnnnnx    xnnnnx    xnnnnnnx',
' xnnnnnx     xnnnnx     xnnnnnx',
' xnnnnx      xnnnnx      xnnnnx',
' xnnnx       xnnnnx       xnnnx',
' xnnx        xnnnnx        xnnx',
' xnx         xnnnnx         xnx',
' xx          xnnnnx          xx',
'              xxxx'])
save('moonwarden')
size(48,40);sprite(0,0,[
'          xrrx            xrrx',
'         xrrrrx          xrrrrx',
'        xreerrrx        xreeerrx',
'       xreeeerrrrxxxxxxrreeeerrx',
'       xreeeeerrrrrrrrrreeeerrx',
'      xrrreeeeeeeeeeeeeeeeerrx',
'     xrrrreeeeeerrrrreeeeeerrx',
'    xrrrrreeeeexyyyyxeeeeerrrx',
'   xrrrrrreeeexyyyyyyxeeeeerrx',
'  xrrrrrrreeexyyywwyyyxeeeeerx',
' xrrrrrrrreexyywwwwyyxeeeeerx',
' xrrrrrrrreexyywwyyyyxeeeeerx',
' xrrrrrrrreexyyywwyyyxeeeeerx',
' xrrrrrrrreexyyyyyyyyxeeeeerx',
' xrrrrrrrreexxyyyyyyxxeeeeerx',
' xrrrrrrrreexxxeeeeexxeeeeerx',
' xrrrrrrrreexeeeeeeeexeeeeerx',
' xrrrrrrrreexeeeeeeeexeeeeerx',
' xrrrrrrrreexeeeeeeeexeeeeerx',
' xrrrrrrrreexeeeeeeeexeeeeerx',
' xrrrrrrrreexeeeeeeeexeeeeerx',
' xrrrrrrrreexeeeeeeeexeeeeerx',
' xrrrrrrrreexeeeeeeeexeeeeerx',
' xrrrrrrrreexeeeeeeeexeeeeerx',
' xrrrrrrrreexeeeeeeeexeeeeerx',
' xrrrrrrrreexeeeeeeeexeeeeerx',
' xrrrrrrrreexeeeeeeeexeeeeerx',
' xrrrrrrrreexeeeeeeeexeeeeerx',
' xrrrrrrrreexeeeeeeeexeeeeerx',
' xrrrrrrrreexeeeeeeeexeeeeerx',
' xrrrrrrrreexeeeeeeeexeeeeerx',
' xrrrrrrrrreexeeeeeeexeeeeerx',
' xrrrrrrrrreexeeeeeeexeeeeerx',
' xrrrrrrrrreeexeeeeexeeeeerx',
'  xrrrrrrrrreeexeeexeeerx',
'   xrrrrrrrrreeexeeexerx',
'    xrrrrrrrrreeeeeeerx',
'     xxrrrrrrrrrrrrrxx',
'       xxxxxxxxxxxxx'])
save('cinderking')
