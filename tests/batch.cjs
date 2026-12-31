'use strict';
const assert=require('node:assert/strict'),Batch=require('../app/batch'),Card=require('../app/card');
const M=require('../app/media'),S=require('../app/storage'),C=require('../app/settings'),L=require('../app/library');
const {qualifiedPicker}=require('../app/qualified-picker'),{tree,sample}=require('./memory-tree.cjs');
const {slots,pack,filename}=M;
// Node 22 predates the Web Locks API. Chrome runs the native implementation.
if(!navigator.locks){
  let busy=false;
  Object.defineProperty(navigator,'locks',{value:{async request(name,options,fn){
    assert.equal(name,'a7iii-memory-write');
    if(busy){assert.ok(options.ifAvailable);return fn(null)}
    busy=true;
    try{return await (fn||options)({name})}finally{busy=false}
  }}});
}
const vector=t=>Object.fromEntries(slots.map(n=>[n,pack(t.files[n-1].bytes)]));
const events=(t,key)=>t.events.filter(s=>s.startsWith(key+' ')).map(s=>Number(s.split(' ')[1]));
async function setup(settings,source){
  const t=tree();
  if(source)for(const n of slots)t.files[n-1].bytes=source[n].slice();
  const w=L.workspace(),flags=t.flags,before=vector(t);
  const folder={state:{}},name='A7III-Local-'+crypto.randomUUID()+'.json';
  let saved,content,link;
  const file={kind:'file',name,isSameEntry:other=>other===file,
    getFile:()=>({name,size:content.length,text:()=>content})};
  const dir={queryPermission:()=>flags.revoked?'denied':'granted',isSameEntry:h=>h===dir,resolve:()=>null,
    getFileHandle:(k,o)=>{assert.equal(k,name);assert.equal(o.create,false);return file}};
  t.dirs[0].resolve=h=>h===dir?(flags.overlap?['folder']:null):
    flags.outside?null:[...M.path.slice(1),h.name];
  const store={
    read:async(key)=>key==='folder'?link:L.copy(saved),
    stage:async(b,files)=>{if(flags.full)throw Error('Storage full');await S.verifySnapshot(b,files)},
    async commit(data){
      if(flags.progress&&data.cardOperation?.status[1]==='Attempted · unverified')throw Error('Progress unavailable');
      assert.equal(data.version,saved?.version||0);
      data.version++;saved=L.copy(data);
      content=JSON.stringify(await S.archive(data));
      link=folder.state.link={name,file,dir,hash:await M.digest(content)};
    }
  };
  for(const n of slots){
    const s=C.decoded(t.files[n-1].bytes,n).s;
    w.drafts[n]=L.pin(L.save(w,{name:'Test '+n},settings?settings(n,s):{...s,ab1:3}));
  }
  await store.commit(w);
  const fresh=()=>Batch.connect(qualifiedPicker(async(kind,options)=>{
    if(kind==='directory'){assert.equal(options.mode,'read');return t.dirs[0]}
    assert.equal(options.multiple,false);
    const n=slots.find(i=>options.types[0].description===filename(i));
    const picked=flags.picked||t.picker(n);
    t.last=picked;
    return flags.two?[picked,picked]:[picked];
  },{
    identity:()=>flags.swap?'other':'original',
    async inspect({step,n,expected,backup,plan}){
      flags.hook?.(step,n);
      if(step===flags.interrupt&&n===flags.slot)throw Error('Interruption');
      assert.equal(backup.file,file);
      assert.deepEqual(vector(t),expected);
      await Card.originalBackup(saved,plan.backup,plan.files);
      return {approvedPlan:true,sameReader:true,scope:true,offCardCopy:!flags.off,
        inventory:!flags.neighbor,temporaryFiles:!flags.temp};
    }
  }));
  const prepare=async(ns=[1],options={})=>(await fresh()).prepare(w,store,folder,ns,options);
  return Object.assign(t,{w,store,folder,before,fresh,prepare,damage:()=>{content+=' '},
    edit:fn=>{fn(w);saved=L.copy(w)}});
}
async function allow(test){
  for(const n of test.plan.changed){await test.pick(n);await test.grant(n)}
}
async function interrupt(){
  const t=await setup();
  t.flags.interrupt='committed';t.flags.slot=2;
  const test=await t.prepare([4,2,1]);
  await allow(test);await assert.rejects(test.commit(true),/Interruption/);
  t.flags.interrupt=null;
  assert.deepEqual(t.w.cardOperation.status,{1:'Readback verified',2:'Attempted · unverified',3:'Unselected',4:'Not attempted'});
  assert.deepEqual(events(t,'open'),[1,2]);
  return t;
}
async function mixed(source){
  const requests=[
    {mode:2,format:0,quality:2,wb:1,focus:3,area:1,pp:0,style:4},
    {mode:3,format:2,quality:2,wb:2,focus:3,area:11,pp:0,style:2},
    {mode:1,format:0,quality:2,wb:3,pp:3,p3_0:3,p1_0:5,p4_0:1},
    {mode:4,format:1,wb:1,pp:0,gm1:-1,ab1:2,focus:2}
  ];
  const t=await setup((n,s)=>({...s,...requests[n-1]}),source);
  const test=await t.prepare(slots,{extras:{3:[1,4]}});
  assert.deepEqual(test.plan.changed,slots);
  for(const n of slots)assert.deepEqual(test.plan.plans[n].errors,[]);
  assert.equal(test.plan.plans[3].rows.p3_0.state,'Change');
  assert.equal(test.plan.plans[3].rows.p1_0.state,'Change');
  assert.equal(test.plan.plans[3].rows.p4_0.state,'Manual');
  await allow(test);await test.commit(true);
  for(const n of slots){
    const actual=C.decoded(t.files[n-1].bytes,n).s;
    const rows=test.plan.plans[n].rows;
    for(const [k,v] of Object.entries(requests[n-1])){
      const r=rows[k];
      assert.equal(actual[k],r.state==='Change'?v:r.old,k);
      if(r.old!==v&&r.state!=='Change')assert.ok(['Manual','Retained','Unknown'].includes(r.state));
    }
    if(source)console.log('M'+n,Object.entries(rows).filter(([,r])=>r.state==='Change').map(([k])=>k).join(', '));
  }
  const restore=await t.prepare(slots,{restore:test.plan.backup});
  await allow(restore);await restore.commit(true);assert.deepEqual(vector(t),t.before);
}
// Model two case-sensitive browser identities backed by the same four files.
async function alternatePaths(){
  const t=await setup(),other=tree(),root=t.dirs[0],alias=other.dirs[0];
  alias.name='private';
  const {PathMismatch,repair}=require('../app/private-path');
  const {scopedPicker}=require('../app/qualified-picker');
  const access=o=>o.mode==='read'?'granted':'prompt';
  for(const dir of [root,alias]){
    dir.queryPermission=access;
    dir.isSameEntry=h=>h===dir;
    dir.resolve=h=>h.dir===dir?[...M.path.slice(1),h.name]:null;
  }
  for(const [i,f] of other.files.entries()){
    Object.defineProperty(f,'bytes',{get:()=>t.files[i].bytes,set:b=>t.files[i].bytes=b});
  }
  const parent={kind:'directory',queryPermission:access,keys:()=>['PRIVATE'],
    resolve:h=>h===alias||h===root?[h.name]:[h.dir.name,...M.path.slice(1),h.name],
    getDirectoryHandle:k=>k===alias.name?alias:root};
  const matched=await repair(parent,new PathMismatch(root,alias));
  async function prepare(restore){
    const picker=scopedPicker((k,o)=>{
      if(k==='directory')return root;
      const n=slots.find(i=>filename(i)===o.types[0].description);
      const target=n%2?t:other;
      return [Object.assign(target.picker(n),{dir:target.dirs[0]})];
    },matched);
    const session=await Batch.connect({...picker,alternateReference:matched.reference,
      identity:async()=>{await matched.verify();return 'paired'},checkpoint:async()=>true});
    return session.prepare(t.w,t.store,t.folder,slots,{restore});
  }
  const test=await prepare();
  await allow(test);await test.commit(true);
  assert.deepEqual(events(other,'close'),[2,4]);
  const restore=await prepare(test.plan.backup);
  await allow(restore);await restore.commit(true);
  assert.deepEqual(vector(t),t.before);
  const conflict=await prepare();
  await allow(conflict);
  parent.keys=()=>['PRIVATE','private'];
  await assert.rejects(conflict.commit(true),/Could not verify/);
  assert.deepEqual(events(other,'open'),[2,4,2,4]);
  assert.deepEqual(events(t,'open'),[1,3,1,3]);
}
(async()=>{
  // A video destination blocks the entire batch before any edit request.
  // An individual still on the same card can change and be restored.
  const video=require('./video.cjs');
  for(const b of [video(2),video(2,true),video(2,true,{379:0}),video(2,false,{379:9})]){
    const t=await setup();
    t.files[1].bytes=b;
    const start=vector(t);
    const blocked=await t.prepare(slots);
    assert.match(blocked.plan.plans[2].errors.join(),/read-only/);
    assert.ok(!blocked.plan.backup&&!blocked.commit);
    assert.deepEqual(t.events,[]);
    const still=await t.prepare([1]);
    await allow(still);await still.commit(true);
    assert.equal(vector(t)[2],start[2]);
    const undo=await t.prepare([1],{restore:still.plan.backup});
    await allow(undo);await undo.commit(true);
    assert.deepEqual(vector(t),start);
    t.files[1].bytes=sample(2);
    await assert.rejects(t.prepare([2],{restore:still.plan.backup}),/read-only/);
    assert.deepEqual(events(t,'open'),[1,1]);
  }
  console.log('Mixed-card write and restore passed. Protected slots opened zero streams.');
  await alternatePaths();
  await mixed();
  assert.throws(()=>qualifiedPicker(()=>{},null));
  for(let mask=1;mask<16;mask++){
    const t=await setup(),ns=slots.filter(n=>mask&(1<<(n-1)));
    const test=await t.prepare(ns.toReversed());
    assert.deepEqual(test.plan.changed,ns);
    assert.deepEqual(t.events,[]);
    await allow(test);assert.deepEqual(events(t,'permit'),ns);assert.deepEqual(events(t,'open'),[]);
    await test.commit(true);await assert.rejects(test.commit(true));
    assert.deepEqual(events(t,'open'),ns);assert.deepEqual(events(t,'close'),ns);
    for(const n of slots){
      const b=sample(n);
      if(ns.includes(n)){b[409]=3;M.seal(b)}
      assert.deepEqual(t.files[n-1].bytes,b);
    }
    assert.equal(t.w.cardOperation,null);
    assert.equal((await t.prepare(ns)).commit,undefined);
    const undo=await t.prepare(slots,{restore:test.plan.backup});
    assert.deepEqual(undo.plan.changed,ns);
    await allow(undo);await undo.commit(true);
    assert.deepEqual(events(t,'permit'),ns.concat(ns));
    assert.deepEqual(vector(t),t.before);
    assert.equal(t.w.backups.length,2);
  }
  console.log('All 15 install and restore selections passed with byte-exact comparisons.');
  for(const ns of [[],[5],[2,2],['1']])await assert.rejects((await setup()).prepare(ns));
  for(const flag of ['full','overlap','revoked','off','neighbor','temp']){
    const t=await setup();t.flags[flag]=true;
    await assert.rejects(t.prepare());assert.deepEqual(t.events,[]);
  }
  for(const mutate of [
    t=>t.files[2].bytes.set([255,216,255,224]),t=>t.files[2].bytes.set([73,73,42,0]),
    t=>t.files[2].bytes.set([137,80,78,71]),t=>t.files[2].bytes.set([0,0,0,24,102,116,121,112]),
    t=>t.files[2].name+=' .JPG',t=>t.files[2].bytes=sample(2),t=>t.files[3].isSameEntry=()=>true,
    t=>t.files[3].permission='granted',t=>t.files[2].bytes=C.synthetic(3)
  ]){
    const t=await setup();mutate(t);
    const snapshot=vector(t);await assert.rejects(t.prepare());
    assert.deepEqual(t.events,[]);assert.deepEqual(vector(t),snapshot);
  }
  for(const scenario of ['accept','unconfirmed','revoked','other','granted-after-pick','reused']){
    const t=await setup(),test=await t.prepare();
    const handle=t.flags.picked=scenario==='other'?tree().picker(1):t.picker(1);
    if(scenario!=='granted-after-pick')handle.permission='granted';
    if(scenario==='other')await assert.rejects(test.pick(1));
    else{
      const state=await test.pick(1);
      assert.equal(state,handle.permission);
      if(scenario==='granted-after-pick')handle.permission='granted';
      if(scenario==='revoked')handle.permission='prompt';
      if(scenario==='accept'){
        await test.grant(1,true);await test.commit(true);
        assert.deepEqual(events(t,'open'),[1]);
      }else if(scenario==='reused'){
        const again=await t.prepare();
        await assert.rejects(again.pick(1),/fresh file/);
      }else await assert.rejects(test.grant(1,scenario!=='unconfirmed'));
    }
    assert.deepEqual(events(t,'permit'),[]);
    if(scenario!=='accept')assert.deepEqual(t.events,[]);
  }
  for(const flag of ['outside','two','wrong','other','deny','abort','tamper','progress','backup','paused','lost','swap','lock']){
    const t=await setup(),test=await t.prepare();
    t.flags[flag]=true;
    if(flag==='other')t.flags.picked=tree().picker(1);
    if(flag==='wrong')t.flags.picked=t.picker(2);
    if(['outside','two','other','wrong','deny','swap'].includes(flag))await assert.rejects(allow(test));
    else{
      await allow(test);
      if(flag==='tamper')test.plan.plans[1].output=t.before[1];
      if(flag==='backup')t.damage();
      if(flag==='paused')t.folder.state.error='Drive full';
      if(flag==='lost')t.last.permission='denied';
      if(flag==='lock')await navigator.locks.request('a7iii-memory-write',()=>assert.rejects(test.commit(true)));
      else await assert.rejects(test.commit(flag!=='abort'));
    }
    await assert.rejects(test.commit(true));assert.deepEqual(events(t,'open'),[]);assert.deepEqual(vector(t),t.before);
  }
  for(const flag of ['revoked','full','swap','neighbor','backup','conflict','close']){
    const t=await setup(),test=await t.prepare([1,4]);await allow(test);
    t.flags.onWrite=f=>{
      if(flag==='revoked')f.permission='denied';
      if(flag==='full')throw new DOMException('Full','QuotaExceededError');
      if(flag==='backup')t.damage();
      if(flag==='conflict'){t.files[1].bytes[409]=1;M.seal(t.files[1].bytes)}
      t.flags[flag]=true;
    };
    if(flag==='close')t.flags.beforeClose=()=>{throw Error('Could not close')};
    await assert.rejects(test.commit(true));
    assert.deepEqual(events(t,'open'),[1]);assert.deepEqual(events(t,'abort'),[1]);
    assert.deepEqual(events(t,'close'),[]);assert.equal(vector(t)[1],t.before[1]);
  }
  for(const scenario of ['output','original','invalid','missing','unexpected','swapped','damaged','receipt','keep','second']){
    const t=await interrupt(),{w,store,flags}=t;
    if(scenario==='original')t.files[1].bytes=sample(2);
    if(scenario==='invalid')t.files[1].bytes[0]=0;
    if(scenario==='missing')t.files.pop();
    if(scenario==='unexpected'){t.files[1].bytes[409]=1;M.seal(t.files[1].bytes)}
    if(scenario==='swapped')flags.swap=true;
    if(scenario==='damaged')t.edit(x=>x.backups[0].items[0].data='bad');
    if(scenario==='receipt')t.edit(x=>x.cardOperation.plans[1].output='bad');
    const h=await t.fresh(),before=t.events.slice();
    if(['damaged','receipt'].includes(scenario)){await assert.rejects(h.inspect(w,store));continue}
    const view=await h.inspect(w,store);
    assert.deepEqual(t.events,before);
    if(['invalid','missing','unexpected','swapped'].includes(scenario)){
      assert.ok(!view.safe);assert.deepEqual(view.remaining,[]);
      await assert.rejects(h.keep(w,store,view,true));
      await assert.rejects(t.prepare([4],{view,action:'remaining'}));continue;
    }
    assert.deepEqual(view.remaining,scenario==='original'?[2,4]:[4]);
    if(scenario==='keep'){
      await h.keep(w,store,view,true);assert.equal(w.cardOperation,null);assert.deepEqual(t.events,before);continue;
    }
    await assert.rejects(t.prepare([1],{view,action:'remaining'}));
    const restore=scenario==='output';
    const test=await t.prepare(restore?[2]:view.remaining,{view,action:restore?'restore':'remaining'});
    assert.equal(w.backups.length,2);
    if(scenario==='second'){flags.interrupt='staged';flags.slot=4}
    await allow(test);
    if(scenario==='second'){
      await assert.rejects(test.commit(true));
      assert.equal(w.cardLog.length,1);assert.equal(w.cardOperation.previous,view.id);
      assert.deepEqual((await (await t.fresh()).inspect(w,store)).remaining,[4]);
      await Card.originalBackup(w,view.backup,t.before);
    }else{
      await test.commit(true);
      assert.equal(vector(t)[2]===t.before[2],restore);
    }
  }
  console.log('Round A negative tests passed · file scope, decoys, consent, quota, grant loss, conflicts and recovery.');
})().catch(e=>{console.error(e);process.exitCode=1});
