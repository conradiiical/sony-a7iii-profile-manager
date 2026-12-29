'use strict';
const assert=require('node:assert/strict');
const A=require('../app/columns'),L=require('../app/library'),S=require('../app/storage'),P=require('../app/packages');
const C=require('../app/settings'),M=require('../app/media'),B=require('../app/compiler');
(async()=>{
  const w=L.workspace(true),before=L.copy(w.card);
  const slot=n=>L.effective(w,w.drafts[n]);
  w.drafts[1]=A.fresh();assert.equal(slot(1).format,0);assert.equal(slot(1).pp,0);
  A.setColor(w,1,'#0976fe');
  const scratch=await S.archive(w);
  assert.equal(scratch.payload.version,4);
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
  console.log('Column drafts, exact and ambiguous matches, independent saves, color isolation, v3 import and v4 restore passed');
})();
