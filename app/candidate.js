'use strict';
// Excluded from both browser bundles. No live qualification provider or activation switch.
const M=require('./media'),Card=require('./card'),L=require('./library');
const {check,slots,path,filename,original,equal,digest,pack,unpack}=M;
const {same,copy}=L;
const access={mode:'readwrite'};
function physicalReader(){throw Error('Physical reader unavailable · qualification required')}

async function resolveFour(root){
  let dir=root;
  const entries=[];
  for(const [index,name] of path.entries()){
    if(index)dir=await dir.getDirectoryHandle(name,{create:false});
    check(dir.kind==='directory'&&(dir.name===name||(!index&&dir.name==='private')),'Wrong directory');
    check(await dir.queryPermission(access)==='prompt','Unqualified directory permissions');
  }
  for(const n of slots){
    const f=await dir.getFileHandle(filename(n),{create:false});
    check(f.kind==='file'&&f.name===filename(n),'Wrong file');
    // In the observed permission test only the separately picked file has a grant.
    check(await f.queryPermission(access)==='prompt','Unexpected folder-derived file permission');
    for(const other of entries)check(!await f.isSameEntry(other),'Duplicate handle');
    entries.push(f);
  }
  return entries;
}
async function bytes(handle,n){
  const file=await handle.getFile();
  check(file.name===filename(n)&&file.size===4608,'Wrong file or size');
  const b=new Uint8Array(await file.arrayBuffer());
  original(b,n);
  return b;
}
async function verifiedState(w,store){
  check(same(w,await store.read()),'Workspace changed. Stop and review.');
}
async function persist(w,store,next){
  await store.commit(next);
  await verifiedState(next,store);
  Object.assign(w,next);
}
async function record(w,store,update){
  const next=copy(w);
  update(next.cardOperation);
  const {hash,...data}=next.cardOperation;
  next.cardOperation.hash=await digest(data);
  await persist(w,store,next);
}
async function conclude(w,store,outcome){
  const next=copy(w);
  (next.cardLog??=[]).push({...next.cardOperation,outcome,ended:L.now()});
  next.cardOperation=null;
  await persist(w,store,next);
}

// Run against Node test doubles only. The release has no permission or write entry point.
// The injected observer must attest the environment and compare unrelated files independently.
async function qualificationHarness(root,pick,observer){
  check(typeof window==='undefined'&&typeof process!=='undefined'&&process.release.name==='node'&&
    root?.constructor===Object&&observer?.synthetic===true,'Disposable test doubles only');
  const handles=await resolveFour(root),approvals=new WeakMap(),used=new WeakSet();
  let busy=false;
  async function guard(){
    check(await observer.exclusive()===true&&await observer.offDevice()===true&&
      await observer.fileScope()===true&&await observer.sentinels()===true,'Environment unqualified');
  }
  async function resolve(){
    const found=await resolveFour(root);
    for(const n of slots){
      const f=found[n-1];
      check(f.constructor===Object,'Invalid destination');
      if(!await handles[n-1].isSameEntry(f))throw new M.MemoryConflict(n);
    }
    return found;
  }
  const reader={async read(n){
    filename(n);
    return bytes((await resolve())[n-1],n);
  }};
  async function prepare(w,store,targets,options){
    await guard();
    await resolve();
    const plan=await Card.review(w,store,reader,targets,options);
    if(plan.backup){
      await guard();
      await resolve();
      check(await observer.verifiedCopy(plan.backup,copy(plan.files))===true,'Independent backup required');
      approvals.set(plan,await digest(plan));
    }
    return plan;
  }
  async function installOne(n,output,w,store,expected,plan){
    const validateScope=async()=>{
      await guard();
      await resolve();
      check(await observer.verifiedCopy(plan.backup,copy(plan.files))===true,'Backup no longer available');
    };
    // Retain only this operation's picker handle. Resolving the same entry through
    // PRIVATE on macOS does not transfer its permission to the directory handle.
    await validateScope();
    const selected=await pick(n);
    check(selected?.constructor===Object&&!handles.includes(selected)&&!used.has(selected),'Fresh file selection required');
    used.add(selected);
    const recheck=async(permission,planned)=>{
      await validateScope();
      await Card.current(w,store,reader,expected);
      const resolved=(await resolve())[n-1];
      check(selected!==resolved&&selected.kind==='file'&&selected.name===filename(n)&&
        await resolved.isSameEntry(selected),'File selection mismatch');
      check(await selected.queryPermission(access)===permission,'File permission changed');
      // Check the picked target last, with no further permission or storage waits before close.
      const before=unpack(planned);
      if(!equal(await bytes(resolved,n),before)||!equal(await bytes(selected,n),before))
        throw new M.MemoryConflict(n);
    };
    await recheck('prompt',expected[n]);
    check(await selected.requestPermission(access)==='granted','Permission denied');
    await recheck('granted',expected[n]);
    await record(w,store,r=>r.status[n]='Attempted · unverified');
    await recheck('granted',expected[n]);
    const writer=await selected.createWritable({keepExistingData:true,mode:'exclusive'});
    try{
      await recheck('granted',expected[n]);
      await writer.write(unpack(output));
      await recheck('granted',expected[n]);
      await writer.close();
    }catch(e){try{await writer.abort()}catch{}throw e}
    expected[n]=output;
    await recheck('granted',output);
    await record(w,store,r=>r.status[n]='Readback verified');
  }
  async function run(w,store,plan,confirmed){
    const authorization=approvals.get(plan);
    approvals.delete(plan);
    check(!busy&&confirmed===true&&authorization&&!w.cardOperation,'New review required');
    busy=true;
    try{
      const p=copy(plan);
      check(p.version===w.version&&authorization===await digest(p),'Review changed');
      const expected=copy(p.files);
      await guard();
      await Card.current(w,store,reader,expected);
      await Card.originalBackup(w,p.backup,expected);
      if(p.restore)await Card.originalBackup(w,p.restore);
      check(await observer.verifiedCopy(p.backup,copy(expected))===true,'Independent backup required');
      const outputs={},status={};
      for(const n of slots){
        status[n]=p.changed.includes(n)?'Not attempted':p.targets.includes(n)?'No change':'Unselected';
        if(!p.changed.includes(n))continue;
        const {output,sha256}=p.plans[n];
        original(unpack(output),n);
        check(sha256===await digest(unpack(output)),'Changed output');
        outputs[n]=output;
      }
      const next=copy(w);
      const data={id:L.id(),date:L.now(),backup:p.backup,restore:p.restore,status,outputs};
      next.cardOperation={...data,hash:await digest(data)};
      await persist(w,store,next);
      for(const n of p.changed){
        await Card.current(w,store,reader,expected);
        await installOne(n,outputs[n],w,store,expected,p);
      }
      await guard();
      await Card.current(w,store,reader,expected);
      await conclude(w,store,'Verified');
      return w.cardLog.at(-1).status;
    }finally{busy=false}
  }
  async function reconcile(w,store){
    await verifiedState(w,store);
    check(!busy&&w.cardOperation,'No interrupted operation');
    const {hash,...data}=w.cardOperation;
    check(hash===await digest(data),'Damaged operation record');
    const b=await Card.originalBackup(w,data.backup);
    const observed={};
    for(const n of slots){
      const before=b.items.find(i=>i.slot===n).data;
      try{
        const actual=pack(await reader.read(n));
        observed[n]=actual===before?'Original':actual===data.outputs[n]?'Matches plan':'Unexpected';
      }catch{observed[n]='Unavailable'}
    }
    return {hash,recorded:copy(data.status),observed};
  }
  async function acknowledge(w,store,review,confirmed){
    check(confirmed===true&&same(await reconcile(w,store),review),'Fresh recovery review required');
    check(Object.values(review.observed).every(v=>['Original','Matches plan'].includes(v)),'Unresolved card state');
    await guard();
    await record(w,store,r=>{r.observed=copy(review.observed)});
    await conclude(w,store,'Reviewed · no automatic retry');
  }
  return {...reader,prepare,cancel:plan=>approvals.delete(plan),run,reconcile,acknowledge};
}
module.exports={physicalReader,qualificationHarness};
