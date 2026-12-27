import test from 'node:test'
import assert from 'node:assert/strict'
import { blowKind,blowLands,blowLength,paintBlow,playBlow } from '../dist/js/ui/hitArt.js'

function frame(kind,t){
  const dots=[]
  paintBlow(kind,t,(x,y,color)=>dots.push([Math.round(x),Math.round(y),color]),{x:14,y:36},{x:78,y:40},62)
  return dots
}
test('each weapon type has its own attack effect',()=>{
  assert.deepEqual(['Bow','Crossbow','Staff','Wand','Sword','Axe',undefined].map(blowKind),['arrow','arrow','fire','fire','slash','slash','slash'])
})
test('effects draw valid pixels, repeat exactly, reach the target and end',()=>{
  for(const kind of ['slash','fire','arrow']){
    for(let t=0;t<blowLength[kind];t+=33){
      const dots=frame(kind,t)
      assert.deepEqual(frame(kind,t),dots)
      for(const [x,y,color] of dots){
        assert.ok(Number.isFinite(x)&&Number.isFinite(y),kind+t)
        assert.match(color,/^#[\da-f]{6}([\da-f]{2})?$/)
      }
    }
    assert.ok(frame(kind,blowLands[kind]+20).some(([x])=>x>=74),kind)
    assert.equal(frame(kind,blowLength[kind]).length,0)
  }
})
test('the arrow has no green in it',()=>{
  for(let t=0;t<blowLength.arrow;t+=33)for(const [,,color] of frame('arrow',t)){
    const [r,g,b]=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16))
    assert.ok(g<=Math.max(r,b),color)
  }
})
test('group specials reach every enemy, repeat exactly and end',()=>{
  const all=[{x:78,y:40,foot:58},{x:104,y:44,foot:62},{x:130,y:40,foot:58}]
  const draw=(kind,t,to)=>{
    const dots=[]
    paintBlow(kind,t,(x,y,color)=>dots.push([Math.round(x),Math.round(y),color]),{x:14,y:36},to,62)
    return dots
  }
  for(const kind of ['cyclone','rain','storm'])for(const to of [all,all.slice(0,1),all.slice(2)]){
    const reached=new Set
    for(let t=0;t<blowLength[kind];t+=33){
      const dots=draw(kind,t,to)
      assert.deepEqual(draw(kind,t,to),dots)
      for(const [x,y,color] of dots){
        assert.ok(Number.isFinite(x)&&Number.isFinite(y),kind+t)
        assert.match(color,/^#[\da-f]{6}([\da-f]{2})?$/)
        to.forEach((p,i)=>{if(Math.abs(x-p.x)<6&&Math.abs(y-p.y)<8)reached.add(i)})
      }
    }
    assert.equal(reached.size,to.length,kind)
    assert.equal(draw(kind,blowLength[kind],to).length,0)
  }
})
test('a missing scene is skipped quietly',()=>assert.equal(playBlow(null,'slash',null,null),false))
