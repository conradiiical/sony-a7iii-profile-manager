const assert=require('node:assert/strict');
const M=require('../app/media'),L=require('../app/library'),S=require('../app/storage'),C=require('../app/settings'),B=require('../app/compiler');
(async()=>{
  const w=L.workspace(true);
  for(let i=0;i<10;i++){
    const item=L.starter(i);
    assert.deepEqual(C.conflicts(item.settings),[]);
    for(const n of C.banks)assert.equal(Object.keys(L.subset(item.settings,C.bankKeys(n))).length,25);
    item.settings.wb=18;assert.notEqual(L.starter(i).settings.wb,18);
  }
  assert.throws(()=>L.starter(10));
  const sample=L.lamplight(),original=L.save(w,sample,sample.settings);
  const duplicate=L.save(w,{name:'Variation'},{...original.settings,ab1:1,gm1:0});
  assert.deepEqual(C.keys.filter(k=>original.settings[k]!==duplicate.settings[k]),['ab1','gm1']);
  const r=w.revisions[0];w.drafts[2]=L.pin(r);
  L.edit(w,w.drafts[2],{p3_10:-3});
  for(const v of [1,-3,-1]){
    const next=L.save(w,r,{...r.settings,p3_10:v},r.profile);
    const a=L.assignment(w,w.drafts[2],next);
    assert.equal(a.pending.length,v===-1?1:0);
    assert.equal(a.result.over.p3_10,v===1?-3:undefined);
  }
  assert.equal(L.effective(w,w.drafts[1]).p3_10,r.settings.p3_10);
  for(let mask=1;mask<16;mask++){
    const positions=M.slots.filter(n=>mask&(1<<(n-1)));
    const set=L.setOf(w,'Set '+mask,positions);w.sets.push(set);
    const mapped=L.remap(w,set,{1:2,2:3,3:4,4:1});
    assert.equal(Object.keys(mapped).length,positions.length);
    for(const n of positions)assert.deepEqual(mapped[n%4+1],w.drafts[n]);
  }
  assert.throws(()=>L.setOf(w,'Bad',[]));assert.throws(()=>L.remap(w,w.sets[0],{1:1,2:1,3:2,4:4}));
  w.trials.push({id:L.id(),name:'Test',rid:r.id,variants:[{name:'Warm',settings:r.settings}]});
  for(let i=0;i<101;i++)w.backups.push(await S.snapshot(w.card,'Training'));
  const bundle=await S.archive(w),fresh=L.workspace();
  const rebuilt=(await S.merged(fresh,bundle,{positions:M.slots,preferences:true})).out;
  assert.deepEqual(await S.archive(rebuilt),bundle);
  const collision=L.copy(bundle);
  collision.payload.data.revisions[0].name='Collision';
  collision.payload.data.prefs.names[0]='Sun';
  collision.sha256=await M.digest(collision.payload);
  const first=(await S.merged(w,collision,{positions:[2]})).out;
  assert.equal(first.drafts[1].rid,r.id);assert.notEqual(first.drafts[2].rid,r.id);
  assert.equal(first.trials.at(-1).rid,first.drafts[2].rid);
  assert.equal(first.prefs.names[0],w.prefs.names[0]);
  assert.deepEqual((await S.merged(first,collision)).out,first);
  const another=L.workspace(true);
  const replacement=(await S.merged(first,await S.archive(another),{replace:true})).out;
  assert.deepEqual(replacement.backups,w.backups);assert.deepEqual(replacement.revisions,another.revisions);
  await assert.rejects(S.merged({...first,recovery:{}},collision,{replace:true}));
  for(const damage of [p=>p.version++,p=>p.data.drafts[1].rid=L.id(),p=>p.data.backups[0].items[0].data='x',
    p=>p.data.approved=true,p=>p.data.revisions[0].name=L.flash[0],p=>p.data.revisions[0].settings.wb=99]){
    const bad=L.copy(bundle);damage(bad.payload);
    bad.sha256=await M.digest(bad.payload);await assert.rejects(S.openArchive(bad));
  }
  const fake={read:()=>({}),commit:()=>{}};await assert.rejects(S.safeguard(fake,w));
  assert.equal((await S.openArchive(await S.archive(w,'profile',r.id))).revisions.length,1);
  assert.equal((await S.openArchive(await S.archive(w,'backups'))).backups.length,101);
  console.log('Library, 100 bank combinations, 15 sets, 101 snapshots, archive integrity, merge and replace passed');
})().catch(e=>{console.error(e.message.slice(0,500),e.stack.split('\n').slice(-4));process.exitCode=1});
