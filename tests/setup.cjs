'use strict';
const assert=require('node:assert/strict');
const build=require('../tools/build-manager.cjs'),local=require('../tools/integrated.cjs');
const M=require('../app/media'),A=require('../app/columns'),L=require('../app/library'),C=require('../app/settings');
const Setup=require('../app/setup'),Card=require('../app/card'),S=require('../app/storage');
const {sample}=require('./memory-tree.cjs');
async function inputs(){
  if(process.argv.includes('--local'))return local.local();
  const files={},hashes={};
  for(const n of M.slots){
    files[n]=M.pack(sample(n));hashes[n]=await M.digest(sample(n));
  }
  return {files,hashes,looks:[{name:'Test daylight',settings:{pp:0,effect:0,box:255,style:1,style1_0:1,style1_1:0,
    style1_2:0,wb:1,ab1:3,gm1:0,dr:1,dro:1}}]};
}
async function run(){
  const data=await inputs(),bad=L.copy(data);
  bad.hashes[1]='0'.repeat(64);
  assert.throws(()=>build.integrated(bad));
  await assert.rejects(Setup.templates(bad));
  const invalid=L.copy(data);invalid.looks[0].settings.format=2;
  assert.throws(()=>build.integrated(invalid));
  for(const candidate of [build(),build.personal(),build.directoryTrial()]){
    assert.doesNotMatch(candidate.assets['app.js'],/setup-media|\.\/local-data|Create memories|setupReceipts/);
    for(const file of Object.values(data.files))assert.ok(!candidate.assets['app.js'].includes(file));
  }
  const w=L.workspace();
  for(const n of M.slots){
    const s=C.decoded(M.unpack(data.files[n]),n).s;
    w.drafts[n]=A.read(w,s);
    for(const look of data.looks){
      const saved=L.copy(w.drafts[n]);
      const p=Setup.previewLook(w,n,look,data.files[n]);
      assert.deepEqual(p.errors,[]);assert.deepEqual(p.unmet,[]);
      assert.deepEqual(p.after,{...p.before,...look.settings});
      L.action(w,'Apply',()=>{w.drafts[n]=p.draft});
      L.undo(w);assert.deepEqual(w.drafts[n],saved);
    }
    w.drafts[n]=Setup.previewLook(w,n,data.looks.at(-1),data.files[n]).draft;
  }
  for(let mask=1;mask<16;mask++){
    const missing=M.slots.filter(n=>mask&(1<<(n-1))),files={};
    for(const n of M.slots)if(!missing.includes(n))files[n]=data.files[n];
    const p=await Setup.plan(w,{files,missing},data);
    for(const n of M.slots){
      const after=C.decoded(M.unpack(p.files[n]),n).s;
      if(!missing.includes(n)){assert.equal(p.files[n],files[n]);continue}
      assert.deepEqual(p.plans[n].errors,[]);
      for(const [k,v] of Object.entries(data.looks.at(-1).settings))assert.equal(after[k],v);
    }
  }
  const b=await S.snapshot(data.files,'setup');w.backups.push(b);
  w.setupReceipts={[b.id]:await M.digest(b)};
  await Setup.receipt(w,b.id,data.files);
  await assert.rejects(Card.originalBackup(w,b.id));
  await assert.rejects(Setup.plan(w,{missing:[1,3],files:{}},data,b.id));
  console.log('Setup templates, private build isolation, '+data.looks.length+' looks × 4 slots, undo, 15 missing-slot combinations and mixed snapshot isolation passed.');
}
module.exports={inputs};
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1});
