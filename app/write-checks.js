'use strict';
// Shared file checks and durable receipts. No permission requests or stream creation.
const {check,slots,path,filename,original,digest}=require('./media'),L=require('./library');
const {same,copy}=L,access={mode:'readwrite'};
async function resolveFour(root){
  let dir=root;
  const entries=[];
  for(const [index,name] of path.entries()){
    if(index)dir=await dir.getDirectoryHandle(name,{create:false});
    check(dir.kind==='directory'&&(dir.name===name||(!index&&dir.name==='private')),'Wrong directory');
    check(await dir.queryPermission(access)==='prompt','Unqualified directory permissions. Remove folder edit access in Chrome and reselect PRIVATE read-only.');
  }
  for(const n of slots){
    const f=await dir.getFileHandle(filename(n),{create:false});
    check(f.kind==='file'&&f.name===filename(n),'Wrong file');
    // In the observed permission test only the separately picked file has a grant.
    check(await f.queryPermission(access)==='prompt','Unexpected folder-derived file permission. Remove this site’s file access and reconnect PRIVATE.');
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

module.exports={resolveFour,bytes,verifiedState,persist,record,conclude};
