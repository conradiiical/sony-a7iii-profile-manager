'use strict';
const assert=require('node:assert/strict'),M=require('../app/media'),C=require('../app/settings');
const conversion=require('../app/conversion'),tools=require('../tools/conversion.cjs');
const video=require('./video.cjs'),{sample}=require('./memory-tree.cjs');
const types=[0,1,4];
async function inputs(){
  const pack={schema:1};
  for(const type of types){
    pack[type]={};
    for(const n of M.slots){
      const b=type?video(n,type===4):sample(n);
      b[3821]=type;
      pack[type][n]={data:M.pack(M.seal(b)),hash:await M.digest(b)};
    }
  }
  return pack;
}
function test(files){
  const X=conversion.create(files);
  for(const n of M.slots)for(const from of types)for(const family of types){
    if(from===family)continue;
    const before=M.unpack(files[from][n]);
    before[3821]=97;
    before[C.fields.p9_0.offset]=3;
    const data=M.pack(M.seal(before)),s=C.decoded(before,n).s;
    const next={...s,...C.typeEdits(s,family),wb:1,ab1:3,mode:2,aperture:45,pp:0,iso:0};
    if(!family)assert.equal(next.eyePriority,null);
    assert.ok(conversion.review(data,n,next).errors.length);
    const p=X.review(data,n,next);
    assert.deepEqual(p.errors,[]);
    assert.deepEqual(p.conversion,{from,to:family});
    const out=M.unpack(p.output),after=C.decoded(out,n).s;
    M.original(out,n);
    assert.deepEqual(out.slice(0,53),before.slice(0,53));
    assert.equal(out[3821],M.unpack(files[family][n])[3821]);
    for(const key of ['family','mode','ab1','pp','iso','aperture','wb'])assert.equal(after[key],next[key],key);
    assert.equal(after.p9_0,3);
    assert.throws(()=>M.checkTransfer(before,out,n));
    X.checkOutput(data,n,p);
    assert.equal(X.review(p.output,n,next).changes.length,0);
    const restore={items:[{slot:n,data}]};
    X.checkOutput(p.output,n,{output:data},restore);
    assert.throws(()=>X.checkOutput(p.output,n,{output:files[from][n]},restore));
    out[3821]^=1;
    assert.throws(()=>X.checkOutput(data,n,{...p,output:M.pack(M.seal(out))}));
    before[1468]^=1;
    assert.throws(()=>X.review(M.pack(M.seal(before)),n,next));
  }
}
module.exports={inputs,test};
if(require.main===module)(async()=>{
  const pack=await inputs();
  test(tools.verify(pack));
  const build=require('../tools/build-manager.cjs');
  assert.ok(!build.personal().assets['app.js'].includes(pack[1][1].data));
  assert.ok(build.personal(null,pack).assets['app.js'].includes(pack[1][1].data));
  assert.ok(!build().assets['app.js'].includes(pack[1][1].data));
  pack[1][1].hash='0'.repeat(64);
  assert.throws(()=>build.personal(null,pack));
  pack[1][1]=pack[4][1];
  assert.throws(()=>tools.verify(pack));
  console.log('All six conversions × four slots, exact restores, template isolation and tamper checks passed.');
})();
