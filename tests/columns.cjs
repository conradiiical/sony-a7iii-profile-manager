'use strict';
const assert=require('node:assert/strict'),Palette=require('../app/palette');
const A=require('../app/columns'),L=require('../app/library'),S=require('../app/storage'),P=require('../app/packages');
const C=require('../app/settings'),M=require('../app/media'),B=require('../app/compiler');
(async()=>{
  const reads=L.workspace(true),initial=A.fresh(),slotSettings={...L.blank(),ab1:3};
  assert.equal(A.readAction(reads,null,slotSettings),'load');
  assert.equal(A.readAction(reads,initial,slotSettings),'load');
  const unnamed={local:L.copy(slotSettings),rid:null,over:{},exception:false};
  assert.equal(A.readAction(reads,unnamed,slotSettings),'keep');
  assert.equal(A.readAction(reads,unnamed,{...slotSettings,ab1:0}),'load');
  assert.equal(A.readAction(reads,{...unnamed,color:'#ed9759'},{...slotSettings,ab1:0}),'confirm');
  L.edit(reads,initial,{ab1:3});
  assert.equal(A.readAction(reads,initial,L.effective(reads,initial)),'keep');
  assert.equal(A.readAction(reads,initial,{...L.effective(reads,initial),p10_0:4}),'confirm');
  L.edit(reads,initial,{ab1:initial.local.ab1});
  assert.equal(A.readAction(reads,initial,slotSettings),'load');
  const edited=L.copy(initial);
  edited.bundle.name='Local look';
  assert.equal(A.readAction(reads,edited,slotSettings),'confirm');
  const savedDraft=L.pin(L.save(reads,{name:'Reading'},slotSettings));
  assert.equal(A.readAction(reads,savedDraft,{...slotSettings,ab1:0}),'load');
  L.edit(reads,savedDraft,{ab1:0});
  assert.equal(A.readAction(reads,savedDraft,slotSettings),'confirm');
  assert.equal(A.readAction(reads,savedDraft,{...slotSettings,ab1:0}),'keep');
  const styles=L.workspace(true),d=styles.drafts[1]=A.fresh();
  const current=()=>L.effective(styles,d);
  assert.equal(C.styleChoice(current()),'style1');
  for(let i=0;i<6;i++){
    L.edit(styles,d,C.selectStyle(current(),'box'+i));
    assert.equal(current().style,current()['base'+i]);
    for(const id of C.fields.style.order){
      L.edit(styles,d,{['base'+i]:id});
      assert.equal(current().style,id);
      assert.equal(C.monochrome('box'+i+'_1',current()),[6,14].includes(id));
      C.verifySave(current());
    }
  }
  L.edit(styles,d,C.selectStyle(current(),'style3'));
  L.edit(styles,d,{base0:2,box0_0:-3,style1_0:3,style3_0:-1});
  assert.equal(C.styleChoice(current()),'style3');
  const savedStyle=A.save(styles,1,'Style test').settings;
  assert.deepEqual((await S.openArchive(await S.archive(styles))).revisions.at(-1).settings,savedStyle);
  const named=B.review(styles.card[1],1,savedStyle);
  assert.deepEqual(named.errors,[]);
  assert.equal(named.rows.style1_0.result,3);
  assert.equal(named.rows.style3_0.state,'Manual');
  assert.equal(named.rows.base0.result,2);
  assert.equal(named.rows.box0_0.result,-3);
  const custom=B.review(styles.card[1],1,{...savedStyle,...C.selectStyle(savedStyle,'box0')});
  assert.deepEqual(custom.errors,[]);
  assert.equal(custom.rows.style.result,2);
  assert.equal(custom.rows.box.result,0);
  const unsupported=B.review(styles.card[1],1,{...savedStyle,box:0,style:7,base0:7});
  assert.ok(unsupported.errors.some(e=>e.includes('Box 1')));
  assert.throws(()=>C.selectStyle(current(),'box6'));
  assert.throws(()=>C.selectStyle(current(),'style13'));
  const imported=L.workspace(true),stored={...C.defaults,pp:0,p9_1:11,p9_9:11};
  imported.drafts[1]=A.read(imported,stored);
  assert.deepEqual(C.saveConflicts(stored),[]);
  assert.deepEqual(A.save(imported,1,'Dormant bank').settings,stored);
  await S.openArchive(await S.archive(imported));
  assert.throws(()=>P.valid(imported.revisions.at(-1).bundle),/PP9/);
  assert.ok(!B.review(imported.card[1],1,stored).errors.some(x=>x.includes('PP9')));
  assert.ok(B.review(imported.card[1],1,stored,[9]).errors.some(x=>x.includes('PP9')));
  assert.ok(B.review(imported.card[1],1,{...stored,pp:9}).errors.some(x=>x.includes('PP9')));
  imported.drafts[1]=A.read(imported,{...stored,pp:9});
  assert.throws(()=>A.save(imported,1,'Active bank'),/PP9/);
  // Upgrade old records only after digest verification. Keep overrides and backup bytes intact.
  const old=L.workspace(true);
  old.drafts[1]=A.fresh();
  L.action(old,'Edit',()=>{old.drafts[1].local.meter=3});
  const drop=s=>{delete s.meterSize;delete s.meterPoint};
  const v5=await S.archive(old);
  v5.payload.version=5;
  for(const r of v5.payload.data.revisions)drop(r.settings);
  drop(v5.payload.data.drafts[1].local);
  await assert.rejects(S.openArchive(v5),/integrity/);
  v5.sha256=await M.digest(v5.payload);
  const upgraded=await S.openArchive(v5);
  assert.deepEqual(upgraded.drafts,old.drafts);
  assert.deepEqual(upgraded.revisions,old.revisions);
  assert.ok(!('meterSize' in v5.payload.data.drafts[1].local));
  const malformed=await S.archive(old);
  delete malformed.payload.data.drafts[1].local.meterPoint;
  malformed.sha256=await M.digest(malformed.payload);
  await assert.rejects(S.openArchive(malformed),/Incomplete/);
  drop(old.drafts[1].local);drop(old.undo[0].state.drafts[1].local);
  S.upgradeMetering(old);L.undo(old);
  assert.equal(old.drafts[1].local.meterPoint,1);
  L.undo(old,true);assert.equal(old.drafts[1].local.meterSize,2);
  const spot={...C.defaults,meter:4,meterSize:3,meterPoint:2};
  old.drafts[1]=A.read(old,spot);
  const spotSaved=A.save(old,1,'Spot test');
  assert.equal(A.read(old,spot).rid,spotSaved.id);
  assert.ok(A.read(old,{...spot,meterPoint:1}).local);
  assert.ok(A.read(old,{...spot,meterSize:2}).local);
  assert.deepEqual((await S.openArchive(await S.archive(old))).revisions.at(-1).settings,spot);
  const w=L.workspace(true),before=L.copy(w.card);
  const slot=n=>L.effective(w,w.drafts[n]);
  w.drafts[1]=A.fresh();assert.equal(slot(1).format,0);assert.equal(slot(1).pp,0);
  A.setColor(w,1,'#0976fe');
  const scratch=await S.archive(w);
  assert.equal(scratch.payload.version,6);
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
  assert.equal(Palette.solids.length,12);assert.equal(Palette.gradients.length,12);
  assert.equal(new Set(Palette.choices.map(c=>c.id)).size,24);
  const colors=L.copy(w);
  for(const choice of Palette.choices){
    A.setColor(colors,2,choice.id);
    assert.equal(A.color(colors,colors.drafts[1],1),choice.id);
    A.activate(colors,colors.packages[0],choice.id);
    assert.equal(A.tabs(colors)[0].color,choice.id);
    assert.deepEqual(B.review(colors.card[1],1,L.effective(colors,colors.drafts[1])),planned);
  }
  assert.deepEqual(colors.card,w.card);assert.deepEqual(colors.drafts,w.drafts);
  for(const id of ['gradient-unknown','url(external)','linear-gradient(red,blue)','#abc #111']){
    assert.throws(()=>A.setColor(colors,1,id),/color/);
    assert.throws(()=>A.activate(colors,colors.packages[0],id),/color/);
  }
  assert.equal(Palette.describe('#09ABfe').start,'#09ABfe');
  A.setArchived(colors,colors.packages[0].family,true);
  const colorBundle=await S.archive(colors);
  assert.equal(colorBundle.payload.version,8);
  for(const replace of [true,false]){
    const merged=(await S.merged(L.workspace(),colorBundle,{replace})).out;
    assert.deepEqual(A.tabs(merged,true),A.tabs(colors,true));
    assert.equal(merged.prefs.colors[first.profile],'gradient-graphite');
  }
  const savedColor=await S.archive(colors,'profile',second.id);
  assert.equal((await S.openArchive(savedColor)).prefs.colors[first.profile],'gradient-graphite');
  const sample=L.workspace();sample.drafts[1]=A.fresh();A.setColor(sample,1,'gradient-dawn');
  assert.equal((await S.openArchive(await S.archive(sample))).drafts[1].color,'gradient-dawn');
  const hidden=L.copy(w),pinned=L.copy(hidden.drafts);
  L.setProfileArchived(hidden,first.profile,true);
  assert.deepEqual(A.profiles(hidden,true),[second]);
  assert.ok(!A.profiles(hidden).some(r=>r.profile===second.profile));
  assert.ok(A.read(hidden,second.settings).local);
  assert.throws(()=>L.setProfileArchived(hidden,first.profile,true),/no longer/);
  assert.throws(()=>L.setProfileArchived(hidden,L.id(),true),/no longer/);
  assert.deepEqual(hidden.drafts,pinned);
  assert.deepEqual(hidden.card,before);
  // The visible version and edits win even when an archived profile has newer saves.
  const fork=L.copy(hidden);
  A.setColor(fork,2,'gradient-sunset');
  A.selectPackage(fork,2,fork.packages[1]);L.edit(fork,fork.drafts[2],{pp:4,ab1:1,aperture:56});
  const origin=L.copy(fork),expected=L.effective(fork,fork.drafts[2]);
  assert.equal(A.profileCopyName(fork,2),'Family (2)');
  for(const badName of [' ',' FAMILY '])assert.throws(()=>A.save(fork,2,badName,{asCopy:true}));
  assert.deepEqual(fork,origin);
  const renamed=L.copy(fork);
  for(const name of [' ',...L.flash])assert.throws(()=>L.renameProfile(renamed,first.profile,name));
  L.renameProfile(renamed,first.profile,' Family ');assert.deepEqual(renamed,fork);
  L.renameProfile(renamed,first.profile,' Window light ');
  const expectedNames=fork.revisions.map(r=>r.profile===first.profile?{...r,name:'Window light'}:r);
  assert.deepEqual(renamed.revisions,expectedNames);
  for(const k of ['drafts','card','prefs','packages'])assert.deepEqual(renamed[k],fork[k]);
  assert.equal(A.profileCopyName(renamed,2),'Window light (2)');
  assert.equal(A.profiles(renamed,true)[0].name,'Window light');
  assert.deepEqual((await S.openArchive(await S.archive(renamed))).revisions,expectedNames);
  L.undo(renamed);assert.deepEqual(renamed.revisions,fork.revisions);
  L.undo(renamed,true);assert.deepEqual(renamed.revisions,expectedNames);
  const nextCopy=A.save(renamed,2,'Family',{asCopy:true});
  assert.throws(()=>L.renameProfile(renamed,nextCopy.profile,' WINDOW LIGHT '),/archived/);
  assert.equal(A.save(renamed,1).name,'Window light');
  const variant=A.save(fork,2,A.profileCopyName(fork,2),{asCopy:true});
  assert.notEqual(variant.profile,first.profile);assert.equal(variant.number,1);
  assert.deepEqual(variant.settings,expected);assert.deepEqual(variant.bundle,origin.drafts[2].bundle);
  assert.equal(A.color(fork,fork.drafts[2],2),'gradient-sunset');
  assert.equal(A.profileCopyName(fork,2),'Family (3)');
  assert.deepEqual(fork.revisions.slice(0,-1),origin.revisions);
  for(const n of [1,3,4])assert.deepEqual(fork.drafts[n],origin.drafts[n]);
  assert.deepEqual(fork.card,origin.card);assert.deepEqual(fork.packages,origin.packages);
  assert.deepEqual(fork.prefs.archived,origin.prefs.archived);
  A.setColor(fork,2,'#aabbcc');L.edit(fork,fork.drafts[2],{aperture:80});
  const changedCopy=A.save(fork,2);assert.equal(changedCopy.number,2);
  assert.equal(changedCopy.profile,variant.profile);
  assert.deepEqual(L.latest(fork,first.profile),second);
  assert.equal(A.color(fork,fork.drafts[1],1),'gradient-sunset');
  const restoredCopy=await S.openArchive(await S.archive(fork));
  assert.deepEqual(restoredCopy.revisions,fork.revisions);
  assert.deepEqual(restoredCopy.drafts,fork.drafts);
  const hiddenBackup=await S.archive(hidden);
  for(const replace of [true,false]){
    const restored=(await S.merged(L.workspace(),hiddenBackup,{replace,positions:[1,2]})).out;
    assert.deepEqual(A.profiles(restored,true),[second]);
    assert.equal(A.color(restored,restored.drafts[1],1),'#001122');
    assert.deepEqual(restored.drafts[2],pinned[2]);
    L.setProfileArchived(restored,first.profile,false);
    assert.equal(A.read(restored,second.settings).rid,second.id);
    assert.equal(restored.drafts[2].rid,first.id);
  }
  hidden.drafts[3]=A.fresh();
  assert.throws(()=>A.save(hidden,3,first.name),/archived/);
  L.undo(hidden);assert.deepEqual(A.profiles(hidden,true),[]);
  assert.ok(hidden.drafts[3].local);
  L.undo(hidden,true);assert.deepEqual(A.profiles(hidden,true),[second]);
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
      assert.throws(()=>A.save(w,1,'Copy',{asCopy:true}),failure);
      assert.throws(()=>P.save(w,saved),failure);
      assert.deepEqual(w,beforeFault);
    }
  }finally{
    M.seal=seal;C.verifySave=verify;require.cache[settingsPath]=originalModule;
  }
  console.log('Save checksum rejection, column drafts, exact and ambiguous matches, independent saves, color isolation, v3 import and v6 restore passed');
})();
