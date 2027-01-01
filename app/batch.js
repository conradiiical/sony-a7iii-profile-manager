'use strict';
// The application supplies a scoped destination. The compiler or an original snapshot supplies the bytes.
const M=require('./media'),Card=require('./card'),L=require('./library'),C=require('./settings');
const S=require('./storage'),Source=require('./source');
const {resolveFour,bytes,verifiedState,persist,record,conclude}=require('./write-checks');
const {slots,check,filename,pack,unpack,digest}=M,{copy,same}=L;
const access={mode:'readwrite'},used=new WeakSet();
const ordered=ns=>{
  const result=slots.filter(n=>ns.includes(n));
  check(result.length&&result.length===ns.length,'Select distinct M1–M4 slots.');
  return result;
};
function initial(plan){
  return Object.fromEntries(slots.map(n=>[n,!plan.targets.includes(n)?'Unselected':
    plan.changed.includes(n)?'Not attempted':'No change']));
}
// Sync can fail after a successful browser commit. Reopen the independent copy,
// including on an unchanged sync, instead of trusting either the toast or link.
async function proof(w,store,reader,folder,plan,verify=Card.originalBackup){
  const link=folder?.state.link,saved=await store.read('folder');
  check(link&&saved&&!folder.state.saving&&!folder.state.error&&saved.name===link.name&&
    saved.hash===link.hash&&await saved.dir.isSameEntry(link.dir),
    'Connect a working computer backup folder in Backups and review again.');
  check(!await reader.overlaps(link.dir)&&await link.dir.queryPermission(access)==='granted',
    'Use a separate computer backup folder with permission.');
  const file=await link.dir.getFileHandle(link.name,{create:false});
  check(file.kind==='file'&&file.name===link.name&&await file.isSameEntry(saved.file)&&
    await file.isSameEntry(link.file),'Backup destination changed.');
  const data=await file.getFile();
  check(data.name===link.name&&data.size<100000000,'Invalid backup file.');
  const text=await data.text();
  check(await digest(text)===link.hash&&text===JSON.stringify(await S.archive(w)),
    'The backup is stale or changed. Check Backups before continuing.');
  await verify(w,plan.backup,plan.files);
  if(plan.restore)await Card.originalBackup(w,plan.restore);
  return {file,name:link.name,hash:link.hash};
}
async function pending(w,store){
  await verifiedState(w,store);
  check(w.cardOperation?.schema==='batch-1','This recovery record needs manual review.');
  const {hash,...op}=w.cardOperation;
  check(hash===await digest(op),'Damaged progress record. Keep your exports.');
  const backup=await Card.originalBackup(w,op.backup);
  const files=Object.fromEntries(backup.items.map(i=>[i.slot,i.data]));
  for(const n of ordered(op.changed)){
    const p=op.plans[n],output=unpack(p.output);
    M.original(output,n);
    check(p.n===n&&!p.errors.length&&p.sha256===await digest(output)&&
      p.before===await digest(unpack(files[n])),'Invalid approved output.');
  }
  return {op,files};
}
async function connect(destination){
  const root=await destination.select(),scope=destination.scope;
  const readSource=()=>Source.connect(root,scope);
  const resolve=()=>scope?scope.files():resolveFour(root);
  const reader=await readSource();
  const identity=await destination.identity(root);
  check(typeof identity==='string'&&identity.trim(),'Destination identity unavailable.');
  const identify=async()=>check(identity===await destination.identity(root),'Destination changed. Reconnect.');
  async function inspect(w,store){
    const {op,files}=await pending(w,store);
    await identify();
    const states={},current={},remaining=[],restore=[];
    let safe=op.identity===identity;
    for(const n of slots){
      try{
        const data=current[n]=pack(await reader.read(n));
        if(data===files[n]){
          states[n]='Original';
          if(op.changed.includes(n)){
            if(op.status[n]==='Readback verified')safe=false;
            else remaining.push(n);
          }
        }else if(op.changed.includes(n)&&data===op.plans[n].output){
          states[n]='Matches plan';restore.push(n);
        }else{states[n]='Unexpected valid file';safe=false}
      }catch(e){states[n]='Unavailable · '+(reader.errors[n]||e.message);safe=false}
    }
    await verifiedState(w,store);
    return {states,current,status:op.status,backup:op.backup,id:op.id,safe,
      remaining:safe?remaining:[],restore:safe?restore:[]};
  }
  async function recheck(w,store,view){
    const fresh=await inspect(w,store);
    check(fresh.safe&&same(view,fresh),'Reconcile all four files on the original destination again.');
    await Card.current(w,store,reader,fresh.current);
    return fresh;
  }
  async function keep(w,store,view,confirmed){
    check(confirmed===true,'Confirm the observed files first.');
    await recheck(w,store,view);
    await conclude(w,store,'Kept after comparison');
  }
  async function prepare(w,store,folder,targets,options={}){
    const ns=ordered(targets),{view,action,restore,extras}=options;
    if(destination.preflight)await destination.preflight(options.readerConfirmed===true,w,restore);
    const previous=w.cardOperation?.id;
    check(!previous||view,'Review the interrupted operation first.');
    check(!w.recovery,'Resolve the pending operation.');
    await identify();
    const handles=await resolve();
    let plan;
    if(view){
      const fresh=await recheck(w,store,view);
      check(['remaining','restore'].includes(action)&&ns.every(n=>fresh[action].includes(n)),'Ineligible recovery selection.');
      const plans={},files=fresh.current,undo=action==='restore';
      const backup=await Card.backUp(w,store,reader);
      await recheck(w,store,view);
      for(const n of ns){
        const p=copy(w.cardOperation.plans[n]);
        plans[n]=undo?{n,output:originalData(w,view.backup,n),sha256:p.before,before:p.sha256,
          changes:p.changes.map(([i,a,b])=>[i,b,a]),rows:{},errors:[],name:'Restore original M'+n}:p;
      }
      plan={plans,files,targets:ns,changed:ns,backup,version:w.version,
        kind:undo?'Restore':'Retry',restore:undo?view.backup:w.cardOperation.restore};
    }else plan=await Card.review(w,store,reader,ns,{restore,extras});
    if(!plan.backup)return {plan};
    // A recovery record may predate the video guard. Check before any picker.
    const snapshot=plan.restore?await Card.originalBackup(w,plan.restore):null;
    for(const n of plan.changed)require('./conversion').checkOutput(plan.files[n],n,plan.plans[n],snapshot);
    // Expose a display copy only. A mutated review cannot supply the writer's bytes.
    const display=copy(plan),fingerprint=await digest(plan),expected=copy(plan.files),picked=new Map();
    let phase='pick',index=0,baseline=reader,anchor,version=w.version;
    const id=L.id();
    function advance(from,to){
      check(phase===from,'Start a new review.');
      phase=to;
    }
    async function verify(step,n,after=false){
      check(w.version===version&&(w.cardOperation?.id===(phase==='active'?id:previous))&&
        fingerprint===await digest(display),'Review changed. Start again.');
      await identify();
      const evidence=await proof(w,store,reader,folder,plan);
      if(!anchor)anchor=evidence;
      check(anchor.name===evidence.name&&anchor.hash===evidence.hash&&await anchor.file.isSameEntry(evidence.file),
        'Backup changed. Review again.');
      check(await destination.checkpoint(step,n,copy(expected),evidence,copy(plan))===true,
        'Independent checks failed. Stop and compare.');
      const resolved=await resolve();
      for(const i of slots){
        if(!await handles[i-1].isSameEntry(resolved[i-1]))throw new M.MemoryConflict(i);
        const pick=picked.get(i);
        if(pick){
          const h=pick.handle;
          const message='Choose the existing '+filename(i)+' in the reviewed folder.';
          check(!handles.includes(h)&&!resolved.includes(h)&&h.kind==='file'&&h.name===filename(i),message);
          if(!await resolved[i-1].isSameEntry(h)){
            // A paired session can independently resolve the other spelling.
            // Keep the actual picker handle for all grants and writes.
            check(destination.alternateReference,message);
            const ref=await destination.alternateReference(h,i);
            check(ref!==h&&ref.kind==='file'&&ref.name===filename(i)&&await ref.isSameEntry(h),message);
          }
          check(await h.queryPermission(access)===pick.permission,'File permission changed.');
          if(pack(await bytes(h,i))!==expected[i])throw new M.MemoryConflict(i);
        }
        if(after&&i!==n)await baseline.read(i);
      }
      if(after)baseline=await readSource();
      await Card.current(w,store,baseline,expected);
      await identify();
      if(n&&picked.has(n)){
        const {handle,permission}=picked.get(n);
        check(await handle.queryPermission(access)===permission,'File permission changed.');
        if(pack(await bytes(handle,n))!==expected[n])throw new M.MemoryConflict(n);
      }
    }
    await verify('review');
    async function pick(n){
      advance('pick','selecting');
      check(n===plan.changed[index],'Wrong slot.');
      const handle=await destination.pick(n);
      check(handle&&!used.has(handle),'Select a fresh file handle.');
      used.add(handle);
      // A browser grant can outlive a review. Only accept it on a fresh,
      // separately picked file. verify() also checks the read-only tree.
      const permission=await handle.queryPermission(access);
      check(permission==='prompt'||permission==='granted','Editing denied. Check Chrome site permissions and review again.');
      picked.set(n,{handle,permission});
      await verify('picked',n);
      phase='grant';
      return permission;
    }
    async function grant(n,acknowledged=false){
      advance('grant','granting');
      check(n===plan.changed[index],'Wrong slot.');
      const entry=picked.get(n);
      await verify('permission',n);
      if(entry.permission==='granted'){
        check(acknowledged===true,'Confirm use of the existing file permission.');
      }else check(await entry.handle.requestPermission(access)==='granted','Permission denied.');
      entry.permission='granted';
      await verify('granted',n);
      phase=++index===plan.changed.length?'confirm':'pick';
    }
    async function run(){
      await verify('confirmed');
      const next=copy(w);
      if(previous){
        await pending(w,store);
        (next.cardLog??=[]).push({...next.cardOperation,outcome:'Reviewed again',ended:L.now()});
      }
      const plans=copy(plan.plans);
      for(const p of Object.values(plans))delete p.draft;
      const receipt={id,schema:'batch-1',identity,date:L.now(),backup:plan.backup,restore:plan.restore||null,
        previous:previous||null,kind:plan.kind,targets:ns,changed:plan.changed,plans,status:initial(plan)};
      next.cardOperation={...copy(receipt),hash:await digest(receipt)};
      await persist(w,store,next);
      phase='active';version++;
      for(const n of plan.changed){
        const out=unpack(plan.plans[n].output);
        M.original(out,n);
        require('./conversion').checkOutput(expected[n],n,plan.plans[n],snapshot);
        await verify('ready',n);
        await record(w,store,op=>op.status[n]='Attempted · unverified');version++;
        await verify('before',n);
        const stream=await picked.get(n).handle.createWritable({mode:'exclusive',keepExistingData:true});
        try{
          await verify('opened',n);
          await stream.write(out);
          await verify('staged',n);
          await stream.close();
        }catch(e){try{await stream.abort()}catch{}throw e}
        expected[n]=plan.plans[n].output;
        await verify('committed',n,true);
        C.decoded(await baseline.read(n),n);
        await record(w,store,op=>op.status[n]='Readback verified');version++;
      }
      await verify('final');
      const status=copy(w.cardOperation.status);
      /* @directory */if(reader.cardId){
        const next=copy(w),registry=require('./registry'),card=registry.active(next);
        check(card?.id===reader.cardId,'Active card changed.');
        card.hashes=await registry.hashes(expected);
        card.seen=L.now();
        await persist(w,store,next);
      }/* @endDirectory */await conclude(w,store,'Readback verified');
      return status;
    }
    async function commit(confirmed){
      advance('confirm','consumed');
      check(confirmed===true,'New confirmation required.');
      return navigator.locks.request('a7iii-memory-write',{ifAvailable:true},async lock=>{
        check(lock,'Another operation is in progress.');
        return run();
      });
    }
    return {plan:display,pick,grant,commit};
  }
  return {reader,prepare,inspect,keep,requiresReader:!!destination.preflight&&!scope};
}
function originalData(w,id,n){
  return w.backups.find(b=>b.id===id).items.find(i=>i.slot===n).data;
}
module.exports={connect,proof};
