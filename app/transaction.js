'use strict';
const M=require('./media'),L=require('./library'),S=require('./storage'),B=require('./compiler');
const {slots,check,scan,pack,unpack,validate,digest}=M;
const {now,id,same,copy}=L;
const W=require('./workflow');
const approved=new WeakMap();
const validSet=ns=>ns.length>0&&ns.every(n=>slots.includes(n))&&new Set(ns).size===ns.length;
const lookup=(w,id)=>w.backups.find(b=>b.id===id);
const restored=(b,n)=>b.items.find(i=>i.slot===n).data;
function virtual(w,store,fault=0,trace=[]){
  let granted=null,last=0;
  return {
    async read(n){
      M.filename(n);trace.push('read '+n);
      if(!Object.hasOwn(w.card,n))throw new DOMException('Missing file','NotFoundError');
      if(fault===n&&last===n)throw Error('Simulated interruption before M'+n+' readback');
      return unpack(w.card[n]);
    },
    async permit(n){M.filename(n);trace.push('permit '+n);granted=n},
    async write(n,before,out){
      check(granted===n,'Missing training permission');granted=null;
      if(w.card[n]!==pack(before))throw new M.MemoryConflict(n);
      validate(out,n);trace.push('write '+n);w.card[n]=pack(out);last=n;
      await store.commit(w);
    }
  };
}
function protectedBackup(w,id){
  return !!w.recovery&&(w.recovery.backup===id||w.recovery.source===id||w.recovery.prior?.includes(id));
}
function remove(w,ids){
  check(ids.length&&ids.every(i=>lookup(w,i)&&!protectedBackup(w,i)),'Snapshot is protected or missing');
  w.backups=w.backups.filter(b=>!ids.includes(b.id));
}
async function current(w,store,reader,expected){
  check(same(await store.read(),w),'Stale workspace. Reopen and rescan.');
  const result=await scan(reader);
  check(!Object.keys(result.errors).length,'Four valid memories required');
  M.compareFiles(result.files,expected);
}
async function reconcile(w,reader){
  const r=w.recovery;check(r,'No interrupted operation');
  const b=lookup(w,r.backup);await S.verifySnapshot(b);
  check(await digest(r.plans)===r.hash,'Recovery record is damaged');
  const {files,errors}=await scan(reader),status={},retry=[];
  for(const n of slots){
    const p=r.plans[n];
    if(p){validate(unpack(p.output),n);check(p.sha256===await digest(unpack(p.output)),'Invalid approved output')}
    status[n]=errors[n]?'Unavailable · '+errors[n]:p&&p.output===files[n]?'Matches plan':
      restored(b,n)===files[n]?'Original':'Unexpected file';
    if(status[n]==='Original'&&p&&p.output!==files[n]&&r.status[n]!=='Readback verified')retry.push(n);
  }
  const valid=!Object.keys(errors).length;
  if(slots.some(n=>r.status[n]==='Readback verified'&&status[n]!=='Matches plan'))retry.length=0;
  return {files,errors,status,retry:valid&&!Object.values(status).includes('Unexpected file')?retry:[],valid};
}
async function prepare(w,store,reader,ns,options={}){
  check(validSet(ns),'Select one or more distinct memories');
  const {source,extras={},retry=false}=options;
  check(!w.recovery||source||retry,'Resolve recovery first');
  check(w.scan&& !Object.keys(w.scan.errors).length,'Scan all four files first');
  const set=W.current(w);
  if(!source&&!retry&&set)check(!set.draft&&!W.issues(w,set.drafts).length,'Save a ready set before installation.');
  const files=w.scan.files;
  await current(w,store,reader,files);
  const backup=source&&lookup(w,source);
  if(source)await S.verifySnapshot(backup);
  if(retry){
    const rec=await reconcile(w,reader);
    check(ns.every(n=>rec.retry.includes(n)),'Retry unavailable');
  }
  const plans={},targets=slots.filter(n=>ns.includes(n));
  for(const n of targets){
    if(source){
      const output=restored(backup,n);
      plans[n]={n,rows:{},errors:[],output,changes:B.delta(unpack(files[n]),unpack(output))};
    }else if(retry)plans[n]=copy(w.recovery.plans[n]);
    else{
      const d=w.drafts[n];check(d,'Unassigned M'+n);
      plans[n]=B.review(files[n],n,L.effective(w,d),extras[n]);
      const s=L.effective(w,d);
      plans[n].draft=copy(d);
      plans[n].name=d.name||L.baseRevision(w,d).name;
      plans[n].included=[...new Set([s.pp,...(extras[n]||[])].filter(Boolean))];
      plans[n].look=W.look(w,s.pp,s,d.bundle||L.baseRevision(w,d).bundle,true);
      plans[n].setName=set&&set.drafts[n]?set.name+' · v'+(set.number||1)+(W.dirty(w).includes(n)?' + edits':''):'Local drafts';
    }
  }
  for(const n of targets)M.checkTransfer(unpack(files[n]),unpack(plans[n].output),n);
  for(const n of targets)plans[n].sha256=await digest(unpack(plans[n].output));
  const changed=targets.filter(n=>plans[n].changes.length);
  const plan={plans,targets,changed,files:copy(files),source:source||null,kind:source?'Restore':retry?'Retry':'Install'};
  if(targets.some(n=>plans[n].errors.length)||!changed.length)return plan;
  const b=await S.snapshot(files,plan.kind+' · '+changed.map(n=>'M'+n).join(', '));
  // On persistent stores, verify a separate staging record before publishing it in history.
  if(store.stage)await store.stage(b,files);
  const staged=copy(w);staged.backups.push(b);
  // Persist the no-write outcome even when the user closes the tab during review.
  staged.history.push({id:id(),date:b.date,backup:b.id,summary:'Backup created · no '+plan.kind.toLowerCase(),
    report:JSON.stringify({pending:true,targets,sets:[...new Set(targets.map(n=>plans[n].setName||'Snapshot'))]})});
  await store.commit(staged);
  const reread=await store.read();
  await S.verifySnapshot(lookup(reread,b.id),files);
  check(same(reread,staged),'Snapshot did not persist');
  Object.assign(w,reread);plan.backup=b.id;
  await current(w,store,reader,files);
  approved.set(plan,{reader,version:w.version,hash:await digest(plan)});
  return plan;
}
function cancel(plan){approved.delete(plan)}
function finish(w,text){
  const r=w.recovery;check(r,'Missing operation record');
  w.history.push({id:r.id,date:now(),backup:r.backup,summary:text,report:JSON.stringify({status:r.status,plans:r.plans})});
  w.recovery=null;
}
async function run(w,store,reader,plan,confirmed){
  const token=approved.get(plan);cancel(plan);
  check(token&&confirmed===true&&token.reader===reader&&token.version===w.version&&token.hash===await digest(plan),'New review required');
  const p=copy(plan),expected=copy(p.files);
  await current(w,store,reader,expected);
  await S.verifySnapshot(lookup(w,p.backup),expected);
  const prior=w.recovery?[...(w.recovery.prior||[]),w.recovery.backup,w.recovery.source].filter(Boolean):[];
  if(w.recovery)finish(w,'Continued in another review');
  const status={};
  for(const n of slots)status[n]=!p.targets.includes(n)?'Unselected':p.changed.includes(n)?'Not attempted':'No change';
  w.history=w.history.filter(h=>h.backup!==p.backup);
  w.recovery={id:id(),date:now(),backup:p.backup,source:p.source,plans:p.plans,hash:await digest(p.plans),status,prior};
  await store.commit(w);
  for(const n of p.changed){
    await current(w,store,reader,expected);
    M.checkTransfer(unpack(expected[n]),unpack(p.plans[n].output),n);
    await reader.permit(n);
    await current(w,store,reader,expected);
    status[n]='Attempted · unverified';
    await store.commit(w);
    await current(w,store,reader,expected);
    const out=unpack(p.plans[n].output);
    validate(out,n);
    await reader.write(n,unpack(expected[n]),out);
    const readback=await reader.read(n);
    if(!M.equal(readback,out))throw new M.MemoryConflict(n);
    validate(readback,n);
    expected[n]=pack(out);
    await current(w,store,reader,expected);
    status[n]='Readback verified';
    await store.commit(w);
  }
  await current(w,store,reader,expected);
  // Record only verified readbacks, never proposed changes or imported history.
  for(const n of p.changed){
    const rows=Object.entries(p.plans[n].rows);
    if(!rows.length){if(w.transfers)delete w.transfers[n];continue}
    (w.transfers??={})[n]={kind:'write',file:expected[n],
      actual:Object.fromEntries(rows.map(([k,r])=>[k,r.result])),
      requested:Object.fromEntries(rows.map(([k,r])=>[k,r.request]))};
  }
  w.scan={date:now(),files:expected,errors:{}};
  finish(w,p.kind+' · '+p.changed.map(n=>'M'+n).join(', ')+' verified in simulation');
  await store.commit(w);
  return status;
}
module.exports={virtual,protectedBackup,remove,reconcile,prepare,cancel,finish,run};
