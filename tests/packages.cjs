'use strict';
const assert=require('node:assert/strict'),L=require('../app/library'),P=require('../app/packages');
const S=require('../app/storage'),C=require('../app/settings'),M=require('../app/media');
(async()=>{
  const w=L.workspace(true),other=L.copy(w.drafts),v1=w.packages[0],draft=L.copy(v1);
  assert.equal(P.bankKeys.length,250);assert.equal(new Set(P.bankKeys).size,250);
  for(const i of C.banks){
    const b=i%10+1;
    P.copyBank(draft,v1,i,b,C.parameters.map((_,i)=>i));
    assert.equal(draft.names[b-1],v1.names[i-1]);
    assert.deepEqual(C.bankKeys(b).map(k=>draft.values[k]),C.bankKeys(i).map(k=>v1.values[k]));
  }
  const expected=L.copy(draft);
  P.copyBank(draft,v1,2,1,[10]);expected.values.p1_10=v1.values.p2_10;
  assert.deepEqual(draft,expected);
  draft.names[0]='Sun';draft.values.p1_10=3;
  const v2=P.save(w,draft);assert.equal(v2.number,2);assert.equal(v2.family,v1.family);
  draft.names[0]='Night';assert.equal(v2.names[0],'Sun');
  assert.throws(()=>P.save(w,{...draft,values:{...draft.values,p3_10:99}}));
  const d=w.drafts[1],before=L.effective(w,d);
  L.action(w,'Choose package',()=>P.apply(d,v2));
  assert.deepEqual(L.effective(w,d),{...before,...v2.values});
  L.undo(w);assert.deepEqual(w.drafts,other);L.undo(w,true);
  const local=w.drafts[1];local.bundle.names[0]='Late';
  L.edit(w,local,{p1_10:-5,pp:1});assert.equal(v2.values.p1_10,3);assert.equal(v2.names[0],'Sun');
  for(const n of [2,3,4])assert.deepEqual(w.drafts[n],other[n]);
  const s=L.effective(w,local),r=L.save(w,{name:'Complete',bundle:local.bundle},s);
  const stripped=L.save(w,{name:'No looks',includePP:false,bundle:v1},s);
  assert.ok(!stripped.bundle&&['pp',...P.bankKeys].every(k=>stripped.settings[k]===null));
  const full=L.assignment(w,other[3],r).result;
  assert.deepEqual(L.effective(w,full),s);assert.equal(L.find(w,full.rid).bundle.names[0],'Late');
  for(const rev of [r,stripped]){
    const keep=L.assignment(w,other[3],rev,{},false).result;
    const prior=L.effective(w,other[3]);
    assert.deepEqual(L.effective(w,keep),{...s,pp:prior.pp,...P.values(prior)});
    const empty=L.effective(w,L.assignment(w,null,rev,{},false).result);
    assert.equal(empty.pp,0);assert.deepEqual(P.values(empty),P.values(C.defaults));
  }
  w.workbench=draft;w.sets.push(L.setOf(w,'Named',[1]));
  const bundle=await S.archive(w);
  const out=(await S.merged(L.workspace(),bundle,{replace:true})).out;
  assert.deepEqual(await S.archive(out),bundle);
  const conflicting=L.workspace();conflicting.packages.push({...v2,name:'Another package'});
  const first=(await S.merged(conflicting,bundle,{positions:[1]})).out;
  assert.notEqual(first.drafts[1].bundle.id,v2.id);
  assert.equal(first.drafts[1].bundle.id,first.sets.at(-1).drafts[1].bundle.id);
  assert.deepEqual((await S.merged(first,bundle,{positions:[1]})).out,first);
  const legacy=await S.archive(L.workspace(true));legacy.payload.version=1;
  delete legacy.payload.data.working;delete legacy.payload.data.packages;delete legacy.payload.data.workbench;
  legacy.sha256=await M.digest(legacy.payload);
  const migrated=await S.openArchive(legacy);assert.deepEqual(migrated.packages,[]);
  assert.equal(migrated.workbench,null);assert.deepEqual(migrated.revisions,legacy.payload.data.revisions);
  const broken=L.copy(bundle);delete broken.payload.data.packages[0].values.p1_10;
  broken.sha256=await M.digest(broken.payload);await assert.rejects(S.openArchive(broken));
  console.log('Package isolation, ten banks, inclusion modes, version 1 imports and version 4 restore passed');
})().catch(e=>{console.error(e.message.slice(0,450),e.stack.split('\n').slice(-3));process.exitCode=1});
