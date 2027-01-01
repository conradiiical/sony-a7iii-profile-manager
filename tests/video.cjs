'use strict';
const assert=require('node:assert/strict');
const M=require('../app/media'),C=require('../app/settings'),B=require('../app/compiler'),A=require('../app/columns');
const {sample}=require('./memory-tree.cjs'),Setup=require('../app/setup'),integrated=require('../tools/integrated.cjs');
const {videoRows}=require('../editor/web/a7iii/campro');
function video(n,sq=false,edits={}){
  const b=sample(n);
  const codes={379:sq?4:1,1468:sq?1:0,381:3,655:9,659:4,669:2,661:10,671:0,673:1,
    1203:2,1205:10,1199:3,1201:11,1470:2,1472:7,728:2,1160:0,732:0,
    477:2,479:2,1679:2,1687:2,677:1,736:0,679:2,705:2,1165:1,1169:1,1167:22,1171:22,
    407:14,469:45,1855:1,787:2,401:23,1494:2,1861:1,...edits};
  for(const [at,v] of Object.entries(codes))b[at]=v;
  return M.seal(b);
}
module.exports=video;
if(require.main===module)(async()=>{
  const parse=b=>C.decoded(b,1).file;
  const row=(bytes,name)=>parse(bytes).fields.find(r=>r.name===name);
  const m=video(1),q=video(1,true);
  const still=sample(1),s=C.decoded(still,1).s;
  const inputs=await require('./setup.cjs').inputs();
  for(const b of [m,q,video(1,false,{379:3}),video(1,true,{379:0}),video(1,false,{1468:1}),video(1,true,{1468:0})]){
    const before=b.slice(),v=C.decoded(b,1);
    if(b===m||b===q){
      assert.equal(v.s.family,b===m?1:4);
      assert.equal(B.review(M.pack(b),1,v.s).output,M.pack(b));
    }else{
      assert.equal(v.s,null);
      assert.throws(()=>A.read({},v.s),/recognized/);
    }
    for(const settings of [s,{...s,mode:4,ab1:2}]){
      const p=B.review(M.pack(b),1,settings);
      assert.match(p.errors.join(),/read-only/);
      assert.deepEqual(p.changes,[]);assert.equal(p.output,M.pack(b));
    }
    assert.throws(()=>M.checkTransfer(b,still,1),/read-only/);
    assert.throws(()=>M.checkTransfer(still,b,1),/read-only/);
    assert.throws(()=>Setup.previewLook({},1,{},M.pack(b)),/read-only/);
    const data=structuredClone(inputs);
    data.files[1]=M.pack(b);data.hashes[1]=await M.digest(b);
    await assert.rejects(Setup.templates(data),/template/);
    await assert.rejects(require('../app/setup-media').createMissing({chain:[],files:{},missing:[1]},data.files),/read-only/);
    assert.throws(()=>integrated.verify(data),/integrity/);
    assert.deepEqual(b,before);
  }
  assert.equal(parse(video(1,false,{379:255})).family,'Unknown');
  assert.equal(parse(video(1,false,{1468:1})).family,'Conflict');
  const rows=videoRows([parse(q),parse(m),parse(still),null]);
  assert.deepEqual(rows.find(r=>r.name==='Capture').cells.map(c=>c?.value),['60 fps',undefined,undefined,undefined]);
  assert.equal(row(q,'Audio recording').value,'Off');
  assert.equal(row(q,'Movie audio').value,'On');
  assert.equal(row(m,'Audio level').value,'0');
  assert.equal(row(m,'Focal length').value,'50 mm');
  assert.equal(row(m,'AF drive speed').value,'Slow');
  assert.equal(row(m,'AF tracking').value,'Responsive');
  for(const [edits,name,expected] of [
    [{705:0},'SteadyShot','Conflict'],[{1169:0},'Adjustment','Conflict'],[{1171:0},'Focal length','Conflict'],
    [{1167:3,1171:3},'Focal length','Unknown'],[{477:11},'Focus area','Conflict'],
    [{669:4},'Record setting','Conflict'],[{661:6},'Record setting','Conflict'],
    [{671:4},'File format','Conflict'],[{655:7},'File format','Unknown'],
    [{661:14,1205:14},'Record setting','Unknown'],[{728:1},'Focus area','Retained'],
    [{677:0,736:11},'Movie level','Retained'],[{320:0,321:0},'Shutter speed','Unknown']
  ])assert.equal(row(video(1,false,edits),name).grade,expected,name);
  const sqRow=(edits,name)=>row(video(1,true,edits),name);
  assert.equal(sqRow({1470:0,1472:8},'Clip duration').grade,'Conflict');
  assert.equal(sqRow({1470:0,1472:0},'Capture').grade,'Unknown');
  assert.equal(sqRow({1470:4},'Playback').grade,'Unknown');
  const counts={};
  for(const playback of [0,2,3])for(let i=1;i<=8;i++){
    const grade=sqRow({1470:playback,1472:i},'Clip duration').grade;
    counts[grade]=(counts[grade]||0)+1;
  }
  assert.deepEqual(counts,{'Tested pair':23,Conflict:1});
  assert.equal(sqRow({655:3,659:5},'File format').value,'XAVC S HD');
  assert.equal(row(video(1,false,{655:3,659:5}),'Record setting').value,'60i 24M FX');
  assert.equal(row(video(1,false,{728:1,722:3}),'Focus mode').value,'MF');
  for(const offset of [0,45,52,53,381,1468,4095,4096,4607]){
    const bad=q.slice();bad[offset]^=1;
    assert.throws(()=>C.decoded(bad,1));
  }
  assert.throws(()=>C.decoded(m,2));assert.throws(()=>C.decoded(m.slice(0,-1),1));
  console.log('Same-family gates, templates, transfers, 24 S&Q pairs, conflicting copies and integrity checks passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
