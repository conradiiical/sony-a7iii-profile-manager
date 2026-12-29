'use strict';
const assert=require('node:assert/strict');
const A=require('../app/columns'),L=require('../app/library'),S=require('../app/storage'),P=require('../app/packages');
const C=require('../app/settings'),M=require('../app/media'),B=require('../app/compiler');
(async()=>{
  const imported=L.workspace(true),stored={...C.defaults,pp:0,p9_1:11,p9_9:11};
  imported.drafts[1]=A.read(imported,stored);
  assert.deepEqual(C.saveConflicts(stored),[]);
  assert.deepEqual(A.save(imported,1,'Dormant bank').settings,stored);
  await S.openArchive(await S.archive(imported));
  assert.throws(()=>P.valid(imported.revisions.at(-1).bundle),/PP9/);
  assert.ok(B.review(imported.card[1],1,stored).errors.some(x=>x.includes('PP9')));
  imported.drafts[1]=A.read(imported,{...stored,pp:9});
  assert.throws(()=>A.save(imported,1,'Active bank'),/PP9/);
  const w=L.workspace(true),before=L.copy(w.card);
  const slot=n=>L.effective(w,w.drafts[n]);
  w.drafts[1]=A.fresh();assert.equal(slot(1).format,0);assert.equal(slot(1).pp,0);
  A.setColor(w,1,'#0976fe');
  const scratch=await S.archive(w);
  assert.equal(scratch.payload.version,5);
  assert.deepEqual((await S.merged(L.workspace(),scratch,{positions:[1]})).out.drafts[1],w.drafts[1]);
  const first=A.save(w,1,'Family');
  assert.equal(A.color(w,w.drafts[1],1),'#0976fe');
  w.drafts[2]=L.pin(first);L.edit(w,w.drafts[1],{aperture:50,pp:3,ab1:-3});
  const prior=slot(1);A.selectPackage(w,1,w.packages[0]);
  for(const k of C.keys.filter(k=>!C.fields[k].bank))assert.equal(slot(1)[k],prior[k]);
  const second=A.save(w,1);assert.equal(second.profile,first.profile);assert.equal(second.number,2);
  assert.equal(slot(2).aperture,40);assert.equal(slot(1).aperture,50);
  assert.deepEqual(A.profiles(w).filter(x=>x.profile===first.profile),[second]);
  const planned=B.review(w.card[1],1,slot(1));
  A.setColor(w,2,'#001122');assert.equal(A.color(w,w.drafts[1],1),'#001122');
  assert.deepEqual(B.review(w.card[1],1,slot(1)),planned);
  assert.throws(()=>A.setColor(w,1,'blue'));
  const bundle=await S.archive(w),single=await S.archive(w,'profile',second.id);
  for(const x of [bundle,single]){
    const merged=(await S.merged(L.workspace(),x)).out;
    assert.equal(merged.prefs.colors[first.profile],'#001122');
  }
  assert.deepEqual((await S.openArchive(bundle)).drafts,w.drafts);
  const bad=L.copy(bundle);bad.payload.data.prefs.colors[first.profile]='red';bad.sha256=await M.digest(bad.payload);
  await assert.rejects(S.openArchive(bad),/color/);
  const legacy=L.copy(bundle);legacy.payload.version=3;delete legacy.payload.data.prefs.colors;
  legacy.sha256=await M.digest(legacy.payload);
  const older=await S.openArchive(legacy);assert.equal(A.color(older,older.drafts[1],1).length,7);
  assert.deepEqual(w.card,before);
  for(const n of M.slots){
    const data=L.workspace(),s=C.decoded(M.unpack(data.card[n]),n).s;
    data.drafts[n]=A.read(data,s);
    assert.deepEqual(L.effective(data,data.drafts[n]),s);
    const r=A.save(data,n,'From M'+n);
    assert.equal(A.read(data,s).rid,r.id);
    assert.ok(A.read(data,{...s,ab1:3}).local);
    assert.ok(A.read(data,{...s,p10_0:4}).local);
    assert.ok(A.read(data,{...s,ev:0}).local);
    L.save(data,{name:'Duplicate'},s);
    assert.ok(A.read(data,s).local);
    assert.deepEqual(data.card,before);
  }
  const saved=P.save(w,w.packages[0]);
  assert.ok(A.packages(w).includes(saved)&&!A.packages(w).includes(w.packages[0]));
  // Inject faults only into the isolated save encoder. Neither save may publish a revision.
  const seal=M.seal,verify=C.verifySave,settingsPath=require.resolve('../app/settings');
  const originalModule=require.cache[settingsPath],beforeFault=L.copy(w);
  try{
    for(const offset of [53,4096]){
      M.seal=b=>{seal(b);b[offset]^=1;return b};
      delete require.cache[settingsPath];
      C.verifySave=require(settingsPath).verifySave;
      const failure=offset===53?/settings checksum/:/trailer checks/;
      assert.throws(()=>A.save(w,1),failure);
      assert.throws(()=>P.save(w,saved),failure);
      assert.deepEqual(w,beforeFault);
    }
  }finally{
    M.seal=seal;C.verifySave=verify;require.cache[settingsPath]=originalModule;
  }
  console.log('Save checksum rejection, column drafts, exact and ambiguous matches, independent saves, color isolation, v3 import and v5 restore passed');
})();
