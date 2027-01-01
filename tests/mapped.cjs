'use strict';
const assert=require('node:assert/strict');
const M=require('../app/media'),S=require('../app/settings'),B=require('../app/compiler');
const A=require('../app/columns'),L=require('../app/library'),Store=require('../app/storage');
const video=require('./video.cjs'),{sample}=require('./memory-tree.cjs');
function edit(original,edits,extras=[]){
  const copy=original.slice(),s=S.decoded(original,1).s;
  const requested={...s,...edits};
  S.verifySave(requested);
  const p=B.review(M.pack(original),1,requested,extras);
  assert.deepEqual(p.errors,[]);
  const bytes=M.unpack(p.output),resolved=S.decoded(bytes,1).s;
  for(const [k,v] of Object.entries(edits))assert.equal(resolved[k],v,k);
  M.checkTransfer(original,bytes,1);M.checkTransfer(bytes,original,1);
  assert.deepEqual(copy,original);
  assert.deepEqual(B.review(p.output,1,requested,extras).changes,[]);
  return bytes;
}
function refuse(b,edits){
  const p=B.review(M.pack(b),1,{...S.decoded(b,1).s,...edits});
  assert.ok(p.errors.length);
  assert.deepEqual(p.changes,[]);assert.equal(p.output,M.pack(b));
}
const movie=video(1),sq=video(1,true),photo=sample(1);
for(const original of [movie,sq,photo]){
  for(const mode of [1,2,3,4])edit(original,{mode,iso:16});
  for(const [d,code] of [[2,0x1100],[40,0x1555],[60,0x1600],[100,0x16aa],[125,0x1700],[160,0x1755],[400,0x18aa],[1000,0x1a00],[8000,0x1d00]]){
    const b=edit(original,{mode:3,shutter:d});
    assert.equal(b[320]+256*b[321],code);
    assert.deepEqual(b.slice(332,336),original.slice(332,336));
  }
  for(const focal of Object.keys(S.fields.focal.options).map(Number)){
    const b=edit(original,{steady:2,adjust:1,focal});
    assert.deepEqual([b[1167],b[1171]],[focal,focal]);
  }
  for(let bank=1;bank<=10;bank++){
    const k=S.pk(bank,0),b=edit(original,{[k]:-14,ab1:-6.5,gm1:6.75},[bank]);
    assert.equal(b[bank<=7?789+2*(bank-1):1315+2*(bank-8)],242);
  }
  refuse(original,{family:original===photo?1:0});
  refuse(original,{iso:0,low:32,high:11});
}
for(const [record,[rate,bits]] of [[3,10],[2,4],[2,10],[0,6],[0,10],[4,11],[4,14],[3,11],[3,14],[2,11],[2,14],[4],[5]].entries()){
  const b=edit(movie,{record,proxy:0});
  if(record>=11)assert.deepEqual([b[655],b[659]],[3,rate]);
  else{
    const hd=record<7,i=hd?1203:1199,j=hd?1199:1203;
    assert.deepEqual([b[655],b[671],b[673],b[669],b[661],b[i],b[i+2]],[9,hd?0:4,hd?1:6,rate,bits,rate,bits]);
    assert.deepEqual([b[j],b[j+2]],[movie[j],movie[j+2]]);
  }
}
for(const play of [0,2,3])for(let fps=1;fps<=8;fps++){
  if(play===0&&fps===8){refuse(sq,{play,fps});continue}
  const b=edit(sq,{play,fps});
  assert.deepEqual([b[1470],b[1472],b[655],b[677]],[play,fps,sq[655],sq[677]]);
}
for(let level=0;level<=31;level++)assert.equal(edit(movie,{level})[736],level);
for(const record of [6,11,12])refuse(movie,{record,proxy:1});
for(const at of [477,705,1169,1171,1203,1205]){
  const invalid=movie.slice();invalid[at]^=1;
  refuse(M.seal(invalid),{audio:0});
}
const opaque=movie.slice();opaque[3422]^=1;
assert.throws(()=>M.checkTransfer(movie,M.seal(opaque),1),/read-only/);
assert.equal(edit(sq,{meter:1,meterFace:0})[1855],0);
assert.equal(edit(photo,{meter:1,meterFace:0})[1855],1);
for(let rate=0;rate<=3;rate++){
  const b=edit(photo,{drive:rate+2});
  assert.deepEqual([b[397],b[391],b[734]],[1,rate,rate]);
}
for(let threshold=1;threshold<=13;threshold++)assert.equal(edit(photo,{threshold})[1179],threshold);
const timer=M.seal(Object.assign(photo.slice(),{397:7,399:5,1197:1,728:1}));
assert.equal(S.decoded(timer,1).s.focus,null);
assert.equal(S.decoded(timer,1).file.fields.find(f=>f.name==='Focus mode').grade,'Unknown');
assert.equal(S.inferred(4,'shutter',40),false);
assert.equal(S.inferred(4,'shutter',8000),true);
assert.equal(S.inferred(1,'level',19),true);
assert.equal(S.inferred(1,'level',27),false);
assert.equal(S.decoded(timer,1).s.drive,8);
assert.equal(edit(timer,{iso:18})[728],1);
for(const drive of [1,6,7,8])assert.equal(B.eligible('drive',drive),false);
(async()=>{
  const w=L.workspace();
  for(const [i,b] of [photo,sq,movie].entries()){
    w.drafts[i+1]=A.read(w,S.decoded(b,1).s);
    A.save(w,i+1,'Memory '+i);
  }
  const bundle=await Store.archive(w);
  assert.deepEqual((await Store.openArchive(bundle)).revisions,w.revisions);
  const old=L.workspace(true),legacy=await Store.archive(old);
  for(const r of legacy.payload.data.revisions)for(const key of S.extraKeys)delete r.settings[key];
  legacy.sha256=await M.digest(legacy.payload);
  const migrated=await Store.openArchive(legacy);
  for(const r of migrated.revisions){
    assert.equal(r.settings.family,0);
    assert.equal(r.settings.steady,null);
    assert.equal(Object.keys(r.settings).length,S.keys.length);
  }
  console.log('Same-family compiler, ISO, shutter, burst, stabilization, all recording choices, signed banks, audio, conflict gates and legacy archives passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
