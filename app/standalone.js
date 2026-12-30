'use strict';
// Scoped local builds only. This module has no server, device ID or grant store.
// Only the user can identify the physical reader. A path cannot identify a volume.
const {check,slots,path,filename,original,unpack,digest,compareFiles}=require('./media');
const Card=require('./card'),Batch=require('./batch'),S=require('./storage'),L=require('./library');
const {resolveFour,verifiedState}=require('./write-checks');
const {scopedPicker}=require('./qualified-picker');
const {PathMismatch,repair,checkSample}=require('./private-path');
const config=require('./qualification');
const personal=config.personal===true;
const onePicker=personal&&config.onePicker===true;
const label=config.regular?'Personal · SD writer':/* @integrated */config.integrated?'Card setup · Trial':/* @endIntegrated */onePicker?'SD card trial':'Disposable card trial';
const blocked=personal?'Writing disabled. Use a Chrome '+config.chrome+' tab on macOS '+config.os+' at '+config.origin+'.':'Writing disabled. Use the approved local Chrome session on your Mac.';
const guidance=onePicker?'Choose a backup folder on your computer in Backups.':'Open Backups to verify a separate Mac folder. Reconnect PRIVATE on the same card afterward.';
const permission='Remove this site’s folder edit access in Chrome. Reconnect PRIVATE with view access only.';
const readOnly={mode:'read'};
async function environment(){
  check(window===window.top&&window.isSecureContext&&location.origin===config.origin&&
    matchMedia('(display-mode: '+config.mode+')').matches&&navigator.locks&&navigator.serviceWorker?.controller&&
    typeof window.showOpenFilePicker==='function'&&typeof window.showDirectoryPicker==='function'&&
    navigator.userAgentData?.getHighEntropyValues,blocked);
  const ua=await navigator.userAgentData.getHighEntropyValues(['platformVersion','fullVersionList']);
  check(!ua.mobile&&ua.platform==='macOS'&&ua.platformVersion===config.os&&
    ua.fullVersionList?.some(item=>item.brand==='Google Chrome'&&item.version===config.chrome),blocked);
  if(config.regular===true){
    check(onePicker&&config.origin==='http://127.0.0.1:47832'&&config.mode==='browser',blocked);
    return;
  }
  /* @integrated */if(config.integrated){
    check(config.origin==='http://127.0.0.1:47834'&&config.mode==='browser'&&Date.now()>=config.start&&Date.now()<config.end,'Session expired. Restart the personal trial and reload.');
    return;
  }/* @endIntegrated */
  if(personal)check(onePicker&&config.origin==='http://127.0.0.1:47833'&&config.mode==='browser',blocked);
  else check(Date.now()>=config.start&&Date.now()<config.end,'This qualification session expired. Keep your backups.');
}
async function missing(root){
  // A lost grant, I/O error or wrong child name is insufficient. This child
  // was just resolved and read successfully during the four-file snapshot.
  check(await root.queryPermission(readOnly)==='granted','Read permission lost. Reconnect PRIVATE and start over.');
  try{await root.getDirectoryHandle(path[1],{create:false})}
  catch(e){if(e.name==='NotFoundError')return;throw e}
  throw Error('The selected card is still accessible. Eject it safely in Finder and repeat the check.');
}
async function enrollment(root,reader,w,store,scope,verifyRoot){
  await environment();
  if(onePicker){
    check(scope?.whole,'Select the top level of the SD card first.');
    await verifyRoot();
  }
  check(!w.cardOperation&&!w.recovery&&!await store.read('folder'),'Disconnect the previous backup folder first.');
  let files,backup,verify=Card.originalBackup;
  /* @integrated */const setup=scope?.setup;
  if(setup){
    files=setup.files;
    verify=require('./setup').receipt;
    backup=await require('./setup').capture(w,store,setup.base,files);
  }else /* @endIntegrated */{
    if(scope)await scope.files();else await resolveFour(root);
    files=await Card.inspect(reader);
    backup=await Card.backUp(w,store,reader);
  }
  await verify(w,backup,files);
  const version=w.version;
  async function validate(dir){
    await environment();
    check(w.version===version,'Workspace changed. Reconnect the card and start again.');
    await verifiedState(w,store);
    if(onePicker){
      check(!await root.isSameEntry(dir)&&await root.resolve(dir)===null&&await dir.resolve(root)===null,
        'Choose a folder on your computer outside the SD card.');
      await verifyRoot();
      /* @integrated */if(setup)await require('./setup-media').unchanged(setup.base);
      else /* @endIntegrated */await Card.current(w,store,reader,files);
    }else await missing(root);
    await verify(await store.read(),backup,files);
  }
  return {backup,verify:validate,async bind(link){
    await validate(link.dir);
    check(await link.dir.queryPermission({mode:'readwrite'})==='granted',guidance);
    const file=await link.dir.getFileHandle(link.name,{create:false});
    check(await file.isSameEntry(link.file),guidance);
    const saved=await file.getFile();
    check(saved.name===link.name&&saved.size<100000000,guidance);
    const text=await saved.text();
    check(await digest(text)===link.hash&&text===JSON.stringify(await S.archive(w)),guidance);
    const archive=await S.openArchive(JSON.parse(text));
    await S.verifySnapshot(archive.backups.find(b=>b.id===backup),files);
    await validate(link.dir);
    // This is a directory relationship, not a physical drive identifier.
    return {root,/* @integrated */...(setup?{setup:true}:{}),/* @endIntegrated */...(scope?{memory:scope.memory}:{}),
      method:onePicker?'outside-card':'removed',id:L.id(),backup,name:link.name,date:L.now()};
  }};
}
// Re-check the controlling worker and its entire shell before each new review
// and again at confirmation. A cached initial readiness flag is insufficient.
async function verifyShell(ready,build){
  const message='Offline copy unavailable or out of date. Reconnect and reopen the approved build.';
  const worker=navigator.serviceWorker.controller;
  check(ready()&&worker,message);
  const channel=new MessageChannel();
  const ok=await new Promise(resolve=>{
    const timeout=setTimeout(()=>resolve(false),5000);
    channel.port1.onmessage=e=>{clearTimeout(timeout);resolve(e.data===true)};
    worker.postMessage('verify-a7iii-'+build,[channel.port2]);
  }).finally(()=>channel.port1.close());
  check(ok&&worker===navigator.serviceWorker.controller&&ready(),message);
}
async function open(root,store,ready,build,match){
  const scope=onePicker?await require('./card-directory').directory(root):null;
  const picker=scope?{select:()=>root,pick:async n=>(await scope.files())[n-1]}:scopedPicker((kind,options)=>kind==='directory'?root:window.showOpenFilePicker(options),match);
  const initial=(await store.read('folder'))?.binding;
  const bindingId=initial?.id||L.id();
  let id=bindingId,marker=null,cardId=null;
  /* @directory */
  const Marker=require('./marker'),Access=require('./card-directory');
  marker=scope.whole?await Marker.read(root):null;
  const pending=(await store.read()).cardOperation;
  const oncePrefix=bindingId+':once:'+await digest([scope.location,marker])+':';
  const resume=pending?.identity?.startsWith(oncePrefix);
  cardId=match?.once||resume?null:marker;
  id=cardId?bindingId+':card:'+cardId:resume?pending.identity:oncePrefix+(match?.token||L.id());
  // An interrupted pre-registration write belongs to the original PRIVATE
  // handle only. Never extend that identity to a new review or a marked card.
  const legacy=config.regular&&initial&&!initial.memory&&pending?.schema==='batch-1'&&pending.identity===bindingId;
  if(legacy){
    check(scope.whole&&!marker,'Select the entire original unregistered card for recovery.');
    id=bindingId;
  }
  if(pending)check(pending.identity===id,'Reconnect the card with the interrupted write to finish recovery.');
  /* @endDirectory */
  const owns=(w,backup)=>!!initial&&((!scope&&initial.backup===backup)||w.cardPairs?.[backup]===id);
  async function verifyRoot(){
    /* @directory */
    if(legacy)await scope.paired(initial);else await scope.descend();
    if(scope.whole)check(await Marker.read(root)===marker,Marker.changed);
    return;
    /* @endDirectory */
    if(match)return match.verify(initial?.root);
    if(!initial||await root.isSameEntry(initial.root))return;
    if(initial.root.name!==root.name&&['PRIVATE','private'].includes(initial.root.name))
      throw new PathMismatch(root,initial.root);
    throw Error('This PRIVATE folder differs from the paired folder. Reconnect the original card.');
  }
  const available=async()=>{
    await environment();
    check(ready(),'Wait for Offline ready. Close other Manager windows and finish any pending update first.');
    if(!scope)check(await root.queryPermission({mode:'readwrite'})==='prompt'&&
      await root.queryPermission(readOnly)==='granted',permission);
    const link=await store.read('folder'),pair=link?.binding;
    check(initial&&pair?.id===bindingId&&link.name===pair.name&&pair.backup===initial.backup&&
      await initial.root.isSameEntry(pair.root),guidance);
    await verifyRoot();
    check(await root.resolve(link.dir)===null&&await link.dir.resolve(root)===null,guidance);
    return link;
  };
  let approved=false,fingerprint;
  const session=await Batch.connect({
    scope,select:picker.select,
    alternateReference:match?.reference,
    async identity(selected){
      check(root===selected,blocked);
      await verifyRoot();
      return id;
    },
    async preflight(readerConfirmed,w,restore){
      /* @directory */check((w.cards?.active??null)===cardId,'Select the connected card’s drafts first.');/* @endDirectory */
      check(scope||readerConfirmed,'Confirm the card is in the Mac reader before continuing.');
      await available();
      check(!restore||owns(w,restore),'Only originals from this paired card session can be restored.');
      await verifyShell(ready,build);
      approved=true;
    },
    async pick(n){
      check(approved,blocked);
      await available();
      return picker.pick(n);
    },
    async checkpoint(step,n,expected,backup,plan){
      check(approved,blocked);
      const link=await available();
      if(scope&&step!=='review')await scope.files(true);
      if(step==='confirmed')await verifyShell(ready,build);
      check(link.name===backup.name&&link.hash===backup.hash&&await link.file.isSameEntry(backup.file),guidance);
      const w=await store.read();
      await (/* @integrated */link.binding.setup?require("./setup").receipt:/* @endIntegrated */Card.originalBackup)(w,link.binding.backup);
      check(owns(w,plan.backup)&&(!plan.restore||owns(w,plan.restore)),guidance);
      const stamp=await digest(plan);
      if(step==='review')fingerprint=stamp;
      check(fingerprint===stamp,'The approved plan changed.');
      const actual={...plan.files};
      for(const i of slots){
        const p=plan.plans[i];
        if(!p)continue;
        const bytes=unpack(p.output);
        original(bytes,i);
        check(!p.errors.length&&p.before===await digest(unpack(plan.files[i]))&&
          p.sha256===await digest(bytes),'Invalid reviewed output for '+filename(i));
        if(step==='final'||n&&(i<n||i===n&&step==='committed'))actual[i]=p.output;
      }
      // Before confirmation, picking any slot still requires ALL originals.
      compareFiles(expected,['ready','before','opened','staged','committed','final'].includes(step)?actual:plan.files);
      return true;
    }
  });
  session.checkPath=async()=>{
    await environment();
    const file=await picker.pick(1);
    await verifyRoot();
    if(match&&await root.resolve(file)===null){
      const ref=await match.reference(file,1);
      check(await ref.isSameEntry(file),'M1 changed.');
    }else await checkSample(root,file,1);
    await session.reader.read(1);
  };
  session.enroll=async(w,db)=>{
    await environment();
    await verifyShell(ready,build);
    return enrollment(root,session.reader,w,db,scope,verifyRoot);
  };
  session.owns=owns;
  if(initial)session.reader.pairId=id;
  session.personal=personal;
  session.onePicker=onePicker;
  /* @directory */
  Object.assign(session,{marker,cardId,whole:scope.whole,identity:id,verifyRoot,reopen:()=>open(root,store,ready,build)});
  session.refreshAccess=async()=>{
    check(await root.queryPermission(readOnly)==='granted','Reconnect the SD card to read it.');
    session.canEdit=await root.queryPermission({mode:'readwrite'})==='granted';
  };
  await session.refreshAccess();
  session.requestEdit=async()=>{
    try{await Access.requestEdit(root)}
    finally{await session.refreshAccess()}
    check(session.canEdit,'Card edit permission changed. Review again.');
    await verifyRoot();
  };
  // Optional read-only check. It grants no restore rights and never changes
  // the pairing, even if the check is cancelled or removal is ambiguous.
  session.checkWithoutCard=async(w,folder)=>{
    check(scope.whole&&!w.recovery&&!w.cardOperation,guidance);
    const link=await available();
    await Card.inspect(session.reader);
    const hash=await digest(JSON.stringify(await S.archive(w)));
    async function verifyArchive(){
      const issue=await folder.readiness(w);
      check(!issue,issue?.message);
      const saved=folder.state.link;
      check(saved.binding?.id===bindingId&&saved.name===link.name&&saved.hash===hash&&
        await saved.file.isSameEntry(link.file),'Back up your latest edits before checking again.');
    }
    await verifyArchive();
    return async()=>{
      await scope.missing();
      await verifyArchive();
      await scope.missing();
    };
  };
  // Persist only a user-authorized location beside the backup pairing, never
  // in workspace data. Recheck ID and file digests on every later connection.
  session.rememberLocation=async folder=>{
    if(!initial||!cardId)return;
    await navigator.locks.request('a7iii-folder-Local',async()=>{
      await verifyRoot();
      const saved=await store.read('folder');
      check(saved?.binding?.id===bindingId&&saved.name===folder.state.link?.name,guidance);
      const updated={...saved,binding:{...saved.binding,lastRoot:root}};
      await store.setFolder(updated);
      folder.state.link=updated;
    });
  };
  const raw=session.reader.read;
  session.reader.read=async n=>{
    if(scope.whole)check(await Marker.read(root)===marker,Marker.changed);
    return raw(n);
  };
  session.asCopy=async()=>{
    await verifyRoot();
    const fresh=await open(root,store,ready,build,{once:true});
    check(fresh.marker===marker,Marker.changed);
    return fresh;
  };
  session.refresh=async()=>{
    const fresh=await open(root,store,ready,build,{once:!cardId,token:id.slice(oncePrefix.length)});
    check(fresh.identity===id&&fresh.marker===marker,Marker.changed);
    fresh.reader.cardId=session.reader.cardId;fresh.once=session.once;
    return fresh;
  };
  session.register=async(w,folder)=>navigator.locks.request('a7iii-memory-write',{ifAvailable:true},async lock=>{
    check(lock&&scope.whole&&!w.cardOperation&&!w.recovery,'Finish recovery and select the entire card first.');
    await available();
    if(!marker)await session.requestEdit();
    await verifyShell(ready,build);
    const files=await Card.inspect(session.reader);
    const backup=await Card.backUp(w,store,session.reader);
    const verify=async()=>{
      await environment();
      await verifiedState(w,store);
      await scope.files(!marker);
      const actual={};
      for(const n of slots)actual[n]=require('./media').pack(await raw(n));
      compareFiles(files,actual);
      await Batch.proof(w,store,session.reader,folder,{backup,files});
      await verifyShell(ready,build);
    };
    await available();
    await verify();
    const key=marker||await Marker.create(root,verify);
    const fresh=await open(root,store,ready,build);
    check(fresh.cardId===key&&fresh.paired,Marker.changed);
    compareFiles(files,await Card.inspect(fresh.reader));
    return {fresh,files,backup};
  });
  /* @endDirectory */
  session.paired=!!initial;
  return session;
}
module.exports={/* @integrated */verifyShell,enrollment,/* @endIntegrated */personal,onePicker,label,open,environment,PathMismatch,repair};
