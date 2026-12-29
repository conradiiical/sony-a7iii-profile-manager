'use strict';
const assert=require('node:assert/strict');
const M=require('../app/media'),C=require('../app/settings'),S=require('../app/storage'),L=require('../app/library');
const Card=require('../app/card'),{physicalReader,qualificationHarness}=require('../app/candidate');
const {slots,filename,pack,seal}=M,{copy}=L;

// Generated in memory. No filesystem paths or device handles are accepted.
function sample(n){
  const b=C.synthetic(n);
  b.fill(0,3900,3916);
  b[3820]=n;
  return seal(b);
}
function tree(){
  const events=[],files=[],dirs=[],flags={};
  const fake=n=>({
    kind:'file',name:filename(n),bytes:sample(n),permission:'prompt',
    isSameEntry(other){return other===this||other?.entry===this},
    getFile(){
      const b=this.bytes.slice();
      return {name:this.name,size:b.length,arrayBuffer:()=>b.buffer};
    },
    queryPermission(){return this.permission},
    requestPermission(mode){
      events.push('permit '+n);assert.deepEqual(mode,{mode:'readwrite'});
      flags.onGrant?.(this,n);
      return this.permission=flags.deny?'denied':'granted';
    },
    createWritable(opts){
      assert.deepEqual(opts,{keepExistingData:true,mode:'exclusive'});
      events.push('open '+n);
      const f=this;
      let pending;
      flags.onOpen?.(f,n);
      return {
        write(b){events.push('stage '+n);pending=b.slice();flags.onWrite?.(f,n)},
        close(){
          flags.beforeClose?.(f,n);events.push('close '+n);
          f.bytes=pending;flags.afterClose?.(f,n);
        },
        abort(){events.push('abort '+n)}
      };
    }
  });
  function picker(n){
    const entry=files[n-1];
    return {...fake(n),entry,
      get bytes(){return flags.override||entry.bytes},
      set bytes(value){entry.bytes=value}
    };
  }
  files.push(...slots.map(n=>({...fake(n),
    requestPermission(){throw Error('Directory-derived permission request')},
    createWritable(){throw Error('Directory-derived write')}
  })));
  dirs.push(...M.path.map((name,i)=>({kind:'directory',name,permission:'prompt',
    queryPermission(){return this.permission},
    getDirectoryHandle(k,o){assert.equal(k,M.path[i+1]);assert.deepEqual(o,{create:false});return dirs[i+1]},
    getFileHandle(k,o){assert.equal(i,3);assert.deepEqual(o,{create:false});return files[slots.map(filename).indexOf(k)]}
  })));
  return {dirs,files,events,flags,fake,picker};
}
async function setup(){
  const t=tree(),w=L.workspace(),before={};
  let saved;
  const store={
    async commit(data){assert.equal(data.version,saved?.version||0);data.version++;saved=copy(data)},
    async read(){return copy(saved)},
    async stage(b,files){await S.verifySnapshot(copy(b),files)}
  };
  for(const n of slots){
    const b=t.files[n-1].bytes;
    before[n]=pack(b);
    const s=C.decoded(b,n).s;
    w.drafts[n]=L.pin(L.save(w,{name:'Test '+n},{...s,ab1:3}));
  }
  await store.commit(w);
  const observer={synthetic:true,exclusive:()=>true,offDevice:()=>true,fileScope:()=>true,sentinels:()=>true,
    async verifiedCopy(id,files){await Card.originalBackup(await store.read(),id,files);return true}};
  const fresh=()=>qualificationHarness(t.dirs[0],n=>t.flags.other||t.picker(n),observer);
  const h=await fresh();
  return {...t,w,before,store,observer,h,fresh};
}
(async()=>{
  assert.throws(physicalReader);
  await assert.rejects(qualificationHarness(tree().dirs[0],null,{}));
  for(const mutate of [
    t=>t.dirs[0].name='DCIM',t=>t.dirs[0].name='Untitled',t=>t.dirs[0].name='SONY',t=>t.dirs[2].name='setting',t=>t.dirs[3].permission='granted',
    t=>t.files[0].permission='granted',t=>t.files.pop(),t=>t.files[3].name='campro04.dat',t=>t.files[1].kind='directory',
    t=>t.files[1].isSameEntry=()=>true,t=>t.files[2].bytes=sample(1),t=>t.files[0].bytes[51]++,
    t=>t.files[0].bytes=new Uint8Array(4608).fill(255),t=>t.files[2].bytes=C.synthetic(3),
    t=>t.files[0].bytes=sample(1).slice(1),t=>t.files[0].bytes.set([255,216,255])
  ]){
    const t=await setup();mutate(t);
    await assert.rejects(t.h.prepare(t.w,t.store,[4]));assert.deepEqual(t.events,[]);
  }
  for(let mask=0;mask<15;mask++){
    const t=await setup();
    for(const n of slots)if(!(mask&1<<(n-1)))delete t.files[n-1];
    await assert.rejects(t.h.prepare(t.w,t.store,[4]));assert.deepEqual(t.events,[]);
  }
  for(const key of ['exclusive','offDevice','fileScope','sentinels','verifiedCopy']){
    const t=await setup();t.observer[key]=()=>false;
    await assert.rejects(t.h.prepare(t.w,t.store,[4]));assert.deepEqual(t.events,[]);
  }
  for(const fault of ['quota','damaged','cancel','unconfirmed','tamper','other','fresh','wrong slot','swapped','same bytes','broad','denied','stale','grant lost','during grant','on open','disk full','during write','closing','offsite lost','interrupted','readback','sentinel','corrupt journal']){
    const t=await setup(),{h,w,store,events,flags,files,dirs,before}=t;
    if(fault==='quota')store.commit=async()=>{throw Error('quota')};
    if(fault==='damaged')store.stage=b=>{b.items[0].data='';return S.verifySnapshot(b)};
    await assert.rejects(async()=>{
      const p=await h.prepare(w,store,[4]);
      assert.ok(p.backup);assert.deepEqual(events,[]);
      if(fault==='cancel')h.cancel(p);
      if(fault==='tamper')p.plans[4].output=before[4];
      if(fault==='other')flags.other=tree().files[3];
      if(fault==='wrong slot')flags.other=files[1];
      if(fault==='swapped')files[0].bytes[53]++;
      if(fault==='same bytes')files[0]=t.fake(1);
      if(fault==='broad')dirs[2].permission='granted';
      if(fault==='denied')flags.deny=true;
      if(fault==='stale')await store.commit(copy(w));
      if(fault==='grant lost')flags.onOpen=f=>f.permission='denied';
      if(fault==='during grant')flags.onGrant=()=>files[2]=t.fake(3);
      if(fault==='on open')flags.onOpen=f=>f.bytes[409]++;
      if(fault==='disk full')flags.onWrite=()=>{throw Error('full')};
      if(fault==='during write')flags.onWrite=()=>files[2]=t.fake(3);
      if(fault==='offsite lost')flags.onWrite=()=>t.observer.verifiedCopy=()=>false;
      if(fault==='closing')flags.beforeClose=()=>{throw Error('close')};
      if(fault==='interrupted'||fault==='corrupt journal')flags.afterClose=()=>{throw Error('disconnected')};
      if(fault==='readback')flags.afterClose=f=>f.bytes[409]++;
      if(fault==='sentinel')flags.afterClose=()=>t.observer.sentinels=()=>false;
      await (fault==='fresh'?await t.fresh():h).run(w,store,p,fault!=='unconfirmed');
    },"Expected rejection for "+fault);
    if(!['interrupted','readback','sentinel','corrupt journal'].includes(fault))assert.ok(!events.includes('close 4'),fault);
    if(['grant lost','on open','during write','disk full','closing'].includes(fault))assert.ok(events.includes('abort 4'),fault);
    if(fault==='corrupt journal'){
      const v=await store.read();v.cardOperation.status[4]='Verified';await store.commit(v);
      await assert.rejects(h.reconcile(v,store),/Damaged/);
    }
    if(fault==='readback'){
      const v=await store.read(),rec=await h.reconcile(v,store);
      assert.equal(rec.observed[4],'Unavailable');
      await assert.rejects(h.acknowledge(v,store,rec,true));
    }
  }
  for(const fault of ['picker lost','changed selected','changed during permission','prior grant','root broadened','sibling broadened','mirror grant','overwritten after close','picker lost before close','cancel picker']){
    const t=await setup(),{w,h,store,flags,files,dirs,events}=t;
    const review=await h.prepare(w,store,[4]);
    const chosen=flags.other=t.picker(4);
    const altered=sample(4);altered[409]=2;seal(altered);
    if(fault==='prior grant')chosen.permission='granted';
    if(fault==='cancel picker')flags.other={};
    if(fault==='changed selected')flags.override=altered;
    if(fault==='changed during permission')flags.onGrant=()=>flags.override=altered;
    if(fault==='picker lost')flags.onGrant=()=>chosen.entry=t.fake(4);
    if(fault==='root broadened')flags.onGrant=()=>dirs[0].permission='granted';
    if(fault==='sibling broadened')flags.onGrant=()=>files[0].permission='granted';
    if(fault==='mirror grant')flags.onGrant=()=>files[3].permission='granted';
    if(fault==='overwritten after close')flags.afterClose=()=>flags.override=altered;
    if(fault==='picker lost before close')flags.onWrite=()=>chosen.permission='prompt';
    await assert.rejects(h.run(w,store,review,true),undefined,fault);
    if(['prior grant','cancel picker','changed selected'].includes(fault))assert.deepEqual(events,[],fault);
    if(fault==='overwritten after close')assert.equal(w.cardOperation.status[4],'Attempted · unverified');
    else if(fault==='picker lost before close')assert.deepEqual(events,['permit 4','open 4','stage 4','abort 4']);
    else assert.ok(!events.includes('open 4'),fault);
  }
  {
    const {h,w,store,flags,picker,events}=await setup();
    const first=await h.prepare(w,store,[4]);
    flags.other=picker(4);
    await h.run(w,store,first,true);
    const restore=await h.prepare(w,store,[4],{restore:first.backup});
    flags.other.permission='prompt';
    await assert.rejects(h.run(w,store,restore,true),/Fresh file selection/);
    assert.deepEqual(events,['permit 4','open 4','stage 4','close 4']);
  }
  // Independently valid competing edits must remain distinguishable from corruption.
  for(const stage of ['grant','stream','committed','review']){
    const {w,store,flags,events,files,h,fresh}=await setup();
    const plan=await h.prepare(w,store,[4]);
    const other=sample(4);other[409]=2;seal(other);M.original(other,4);
    const compete=()=>{files[3].bytes=other.slice()};
    if(stage==='grant')flags.onGrant=compete;
    if(stage==='stream')flags.onWrite=compete;
    if(stage==='committed')flags.afterClose=compete;
    if(stage==='review')flags.afterClose=()=>{throw Error('Lost verification')};
    await assert.rejects(h.run(w,store,plan,true));
    if(stage==='grant')assert.deepEqual(events,['permit 4']);
    if(stage==='stream')assert.deepEqual(events,['permit 4','open 4','stage 4','abort 4']);
    const next=await fresh(),saved=await store.read(),history=events.slice();
    if(stage==='review'){
      const prior=await next.reconcile(saved,store);
      assert.equal(prior.observed[4],'Matches plan');
      compete();
      await assert.rejects(next.acknowledge(saved,store,prior,true),/Fresh recovery/);
    }
    const result=await next.reconcile(saved,store);
    assert.equal(result.observed[4],'Unexpected');
    await assert.rejects(next.acknowledge(saved,store,result,true),/Unresolved/);
    await assert.rejects(next.prepare(saved,store,[4]),/interrupted/);
    assert.deepEqual(files[3].bytes,other);
    assert.deepEqual(events,history);
  }
  // A valid edit to a different slot invalidates even a partial install or restore.
  for(const restore of [false,true])for(const stage of ['staged','committed']){
    const {h,w,store,files,flags,events,before}=await setup();
    const initial=await h.prepare(w,store,[1,4]);
    if(restore)await h.run(w,store,initial,true);
    const plan=restore?await h.prepare(w,store,[1,4],{restore:initial.backup}):initial;
    events.length=0;
    const other=sample(2);other[409]=2;seal(other);M.original(other,2);
    flags[stage==='staged'?'onWrite':'afterClose']=()=>{files[1].bytes=other.slice()};
    await assert.rejects(h.run(w,store,plan,true),{name:'MemoryConflict',slot:2});
    assert.deepEqual(events,['permit 1','open 1','stage 1',stage==='staged'?'abort 1':'close 1']);
    assert.equal(pack(files[0].bytes),stage==='staged'?plan.files[1]:plan.plans[1].output);
    assert.deepEqual(files[1].bytes,other);
    assert.equal(pack(files[2].bytes),before[3]);
    assert.equal(pack(files[3].bytes),plan.files[4]);
    const saved=await store.read(),review=await h.reconcile(saved,store);
    assert.equal(review.recorded[4],'Not attempted');
    assert.equal(review.observed[2],'Unexpected');
    await assert.rejects(h.acknowledge(saved,store,review,true),/Unresolved/);
  }
  // An external observer may report lost ownership even when readback matches.
  // This is a simulated signal. No browser lock supplies that guarantee.
  {
    const {w,h,observer,store,flags,files,fresh}=await setup();
    const plan=await h.prepare(w,store,[4]);
    flags.beforeClose=()=>{observer.exclusive=()=>false};
    await assert.rejects(h.run(w,store,plan,true),/Environment unqualified/);
    assert.equal(pack(files[3].bytes),plan.plans[4].output);
    const next=await fresh(),saved=await store.read(),result=await next.reconcile(saved,store);
    assert.equal(result.recorded[4],'Attempted · unverified');
    assert.equal(result.observed[4],'Matches plan');
    await assert.rejects(next.acknowledge(saved,store,result,true),/Environment unqualified/);
    assert.ok((await store.read()).cardOperation);
  }
  for(let mask=1;mask<16;mask++){
    const {h,w,store,events,files,dirs,before}=await setup();
    if(mask%2===0)dirs[0].name='private';
    const ns=slots.filter(n=>mask&1<<(n-1));
    const p=await h.prepare(w,store,ns);
    await Card.originalBackup(w,p.backup,before);
    assert.deepEqual(events,[]);
    await h.run(w,store,p,true);
    await assert.rejects(h.run(w,store,p,true));
    assert.deepEqual(events,ns.flatMap(n=>['permit ','open ','stage ','close '].map(k=>k+n)));
    for(const n of slots)assert.equal(pack(files[n-1].bytes),ns.includes(n)?p.plans[n].output:before[n]);
    const imported=(await S.merged(L.workspace(),await S.archive(w),{replace:true})).out;
    await assert.rejects(Card.originalBackup(imported,p.backup));
    const restore=await h.prepare(w,store,ns,{restore:p.backup});
    assert.notEqual(restore.backup,p.backup);
    await h.run(w,store,restore,true);
    for(const n of slots){
      assert.equal(pack(files[n-1].bytes),before[n]);
      assert.equal(files[n-1].permission,'prompt');
    }
    assert.deepEqual(events,Array(2).fill(ns).flat().flatMap(n=>['permit ','open ','stage ','close '].map(k=>k+n)));
  }
  const {w,store,h,flags,fresh,events}=await setup();
  flags.afterClose=(_,n)=>{if(n===2)throw Error('connection lost')};
  const p=await h.prepare(w,store,[1,2,4]);
  await assert.rejects(h.run(w,store,p,true));
  const next=await fresh(),reopened=await store.read(),rec=await next.reconcile(reopened,store);
  assert.deepEqual(rec.recorded,{1:'Readback verified',2:'Attempted · unverified',3:'Unselected',4:'Not attempted'});
  assert.deepEqual(rec.observed,{1:'Matches plan',2:'Matches plan',3:'Original',4:'Original'});
  await assert.rejects(next.prepare(reopened,store,[4]));
  await assert.rejects(next.acknowledge(reopened,store,rec,false));
  await next.acknowledge(reopened,store,rec,true);
  assert.ok(!events.includes('permit 4'));
  assert.equal(reopened.cardOperation,null);
  console.log('Candidate passed all 15 installation and restore selections, 15 incomplete sets, permissions, faults, interrupted restart and provenance checks');
})().catch(e=>{console.error(e.stack);process.exitCode=1});
