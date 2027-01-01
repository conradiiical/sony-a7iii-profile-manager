'use strict';
// Read-only planning. No file handles, permissions or streams are exposed by this module.
const M=require('./media'),C=require('./settings'),B=require('./compiler');
const S=require('./storage'),L=require('./library'),W=require('./workflow');
const {check,slots,pack,unpack,original,digest}=M;
const {same,copy}=L;

async function inspect(reader){
  const files={};
  for(const n of slots){
    const b=await reader.read(n);
    original(b,n);
    files[n]=pack(b);
  }
  return files;
}
async function current(w,store,reader,files){
  M.compareFiles(await inspect(reader),files);
  check(same(w,await store.read()),'Workspace changed. Reload and review again.');
}
async function originalBackup(w,id,files){
  const b=w.backups.find(x=>x.id===id);
  check(b&&w.originals?.[id]===await digest(b),'Only original files captured in this workspace can be reviewed for restore.');
  await S.verifySnapshot(b,files);
  for(const item of b.items)original(unpack(item.data),item.slot);
  return b;
}
// Receipts live only in the local database. A workspace import never grants restore eligibility.
async function capture(w,store,reader,files,label){
  await current(w,store,reader,files);
  const b=await S.snapshot(files,label);
  await S.verifySnapshot(b,files);
  await store.stage(b,files);
  const next=copy(w);
  next.backups.push(b);
  (next.originals??={})[b.id]=await digest(b);
  /* @native */if(reader.pairId)(next.cardPairs??={})[b.id]=reader.pairId;/* @directory */
  if(reader.cardId){
    const card=require('./registry').find(next,reader.cardId);
    check(card&&next.cards.active===reader.cardId,'Reconnect the selected card.');
    card.history.push(b.id);
  }/* @endDirectory *//* @endNative */
  await store.commit(next);
  const saved=await store.read();
  check(same(next,saved),'Snapshot persistence failed.');
  await originalBackup(saved,b.id,files);
  Object.assign(w,saved);
  await current(w,store,reader,files);
  return b.id;
}
async function backUp(w,store,reader){
  return capture(w,store,reader,await inspect(reader),'Camera originals · M1–M4');
}
async function review(w,store,reader,targets,{restore=null,extras={}}={}){
  check(!w.recovery&&!w.cardOperation,'Resolve the interrupted operation first.');
  check(targets.length&&new Set(targets).size===targets.length&&targets.every(n=>slots.includes(n)),'Select distinct M1–M4 slots.');
  const files=await inspect(reader),plans={},changed=[];
  const backup=restore?await originalBackup(w,restore):null;
  for(const n of slots.filter(i=>targets.includes(i))){
    let p;
    if(backup){
      const output=backup.items.find(i=>i.slot===n).data;
      p={n,rows:{},errors:[],output,changes:B.delta(unpack(files[n]),unpack(output)),name:'Restore M'+n,setName:backup.date};
    }else{
      const d=w.drafts[n];
      check(d,'No profile assigned to M'+n);
      const s=L.effective(w,d),additional=extras[n]||[];
      p=require('./conversion').review(files[n],n,s,additional);
      p.draft=copy(d);
      p.name=d.name||L.baseRevision(w,d).name||'Unnamed profile';
      p.included=[...new Set([s.pp,...additional].filter(Boolean))];
      p.look=W.look(w,s.pp,s,d.bundle||L.baseRevision(w,d).bundle,true);
      p.setName='Local draft';
    }
    original(unpack(p.output),n);
    require('./conversion').checkOutput(files[n],n,p,backup);
    p.sha256=await digest(unpack(p.output));
    p.before=await digest(unpack(files[n]));
    plans[n]=p;
    if(p.changes.length)changed.push(n);
  }
  const plan={plans,targets:[...targets],changed,files,restore,kind:restore?'Restore':'Install'};
  if(!changed.length||targets.some(n=>plans[n].errors.length)){
    await current(w,store,reader,files);
    return plan;
  }
  plan.backup=await capture(w,store,reader,files,plan.kind+' review · '+changed.map(n=>'M'+n).join(', '));
  plan.version=w.version;
  return plan;
}
module.exports={inspect,current,originalBackup,backUp,review};
