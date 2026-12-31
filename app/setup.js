'use strict';
const M=require('./media'),Media=require('./setup-media'),L=require('./library'),C=require('./settings');
const B=require('./compiler'),S=require('./storage'),Card=require('./card'),Batch=require('./batch');
const {check,slots,unpack,digest,original}=M;
const {verifiedState,persist,record,conclude}=require('./write-checks');
const schema='setup-1';
const changed='Setup changed. Reconnect and start a new review.';
async function templates(data){
  for(const n of slots){
    const b=unpack(data.files[n]);
    original(b,n);
    check(M.still(b)&&await digest(b)===data.hashes[n],'Invalid built-in stills template.');
  }
}
function previewLook(w,n,look,input){
  M.requireStills(unpack(input),n);
  const draft=structuredClone(w.drafts[n]),before=L.effective(w,draft);
  L.edit(w,draft,look.settings);
  const after=L.effective(w,draft);
  for(const k of C.keys)check(after[k]===(look.settings[k]??before[k]),'Resolve the temporary JPEG format override before applying a look.');
  C.verifySave(after,n);
  const plan=B.review(input,n,after);
  const unmet=Object.keys(look.settings).filter(k=>plan.rows[k].result!==after[k]);
  return {draft,before,after,unmet,errors:[...new Set([...C.saveConflicts(after),...plan.errors])]};
}
// Derive descriptions from the current draft. An edited recipe never carries
// an old label into review, and a saved profile keeps its own name.
function draftName(w,n,data){
  const d=w.drafts[n];
  if(!d.local)return L.baseRevision(w,d).name;
  const s=L.effective(w,d);
  const matches=data.looks.filter(look=>Object.entries(look.settings).every(([k,v])=>s[k]===v));
  const fmt=k=>C.fields[k]?C.format(k,s[k]):'Unknown';
  const key=C.styleChoice(s);
  const style=s.box===255?fmt('style'):fmt('box')+' · '+fmt('base'+s.box);
  const adjustments=['Contrast','Saturation','Sharpness'].map((label,i)=>{
    const k=key+'_'+i;
    return s[k]!=null&&!C.monochrome(k,s)?label+' '+fmt(k):'';
  }).filter(Boolean);
  const look=matches.length===1?matches[0].name:s.pp?fmt('pp'):s.effect?fmt('effect'):
    [style,...adjustments].join(' · ');
  const wb=s.wb===14?fmt('kelvin'):fmt('wb');
  const shifts=['ab'+s.wb,'gm'+s.wb].filter(k=>s[k]!=null&&s[k]!==0).map(fmt);
  return ['Draft',look,fmt('mode').split(' · ')[0],fmt('format'),'WB '+[wb,...shifts].join(' ')].join(' · ');
}
async function plan(w,base,data,restore=null,all=false){
  await templates(data);
  check(!w.cardOperation&&!w.recovery&&base.missing.length,'Resolve recovery or connect an incomplete card.');
  const backup=restore?await Card.originalBackup(w,restore):null;
  const files={...base.files},plans={};
  for(const n of base.missing){
    const d=!backup&&w.drafts[n];
    const input=backup?backup.items.find(i=>i.slot===n).data:data.files[n];
    const output=unpack(input);
    check(M.still(output),'M'+n+' needs a stills source.');
    const s=d&&L.effective(w,d);
    const p=d?B.review(input,n,s,all?C.banks:[]):{rows:{},output:input,errors:[]};
    if(d)p.errors.push(...C.saveConflicts(s));
    files[n]=p.output;
    original(unpack(files[n]),n);
    p.hash=await digest(unpack(files[n]));
    p.name=backup?'Backup · '+backup.date:d?draftName(w,n,data):'Built-in stills template';
    plans[n]=p;
  }
  return {plans,files,restore,all,version:w.version};
}
// Mixed snapshots carry their own local receipt. They never become camera
// originals, paired restore records or card IDs, even after export and import.
async function receipt(w,id,files){
  const b=w.backups.find(v=>v.id===id);
  check(b&&w.setupReceipts?.[id]===await digest(b),'Missing setup snapshot.');
  await S.verifySnapshot(b,files);
  return b;
}
async function capture(w,store,base,files){
  await verifiedState(w,store);
  await Media.unchanged(base);
  const label='Setup · Proposed '+base.missing.map(n=>'M'+n).join(', ')+' · Preserve all other slots';
  const b=await S.snapshot(files,label);
  await store.stage(b,files);
  const next=structuredClone(w);
  next.backups.push(b);
  (next.setupReceipts??={})[b.id]=await digest(b);
  await persist(w,store,next);
  await receipt(w,b.id,files);
  return b.id;
}
const reader=root=>({overlaps:async dir=>await root.resolve(dir)!==null||await dir.resolve(root)!==null});
async function prepare(w,store,folder,base,data,review,gate){
  const {root}=base;
  const binding=folder.state.link?.binding;
  check(binding&&review.version===w.version,changed);
  await gate();
  const fresh=await plan(w,base,data,review.restore,review.all);
  check(L.same(fresh,review)&&Object.values(fresh.plans).every(p=>!p.errors.length),'Resolve the profile conflicts and review again.');
  const {files}=fresh,backup=await capture(w,store,base,files);
  const proof=async()=>{
    await verifiedState(w,store);
    const link=await store.read('folder');
    check(link?.binding?.id===binding.id&&link.name===binding.name&&link.binding.backup===binding.backup,changed);
    await Batch.proof(w,store,reader(root),folder,{files,backup},receipt);
  };
  await proof();
  const version=w.version;
  let used=false;
  return {backup,async commit(confirmed,notify){
    check(confirmed===true&&!used&&version===w.version&&!w.cardOperation&&!w.recovery,changed);
    used=true;
    return navigator.locks.request('a7iii-memory-write',{ifAvailable:true},async lock=>{
      check(lock,'Another write is in progress.');
      await gate();
      await proof();
      await Media.unchanged(base,true);
      const op={schema,id:L.id(),identity:base.identity,backup,missing:base.missing.slice(),status:{},started:L.now()};
      const next=structuredClone(w);
      next.cardOperation={...op,hash:await digest(op)};
      await persist(w,store,next);
      const guard=async()=>{
        await gate();await proof();
        check(w.cardOperation?.id===op.id,changed);
      };
      await Media.createMissing(base,files,guard,async(n,status)=>{
        await record(w,store,r=>{r.status[n]=status});
        notify(n,status);
      });
      await guard();
      // Only a separate, fresh capture of four real entries earns an original
      // receipt. It cannot overwrite any paired card across sessions.
      const scope=await require('./card-directory').directory(root);
      const actual=await require('./source').connect(root,scope);
      M.compareFiles(await Card.inspect(actual),files);
      const result=await Card.backUp(w,store,actual);
      await Batch.proof(w,store,actual,folder,{files,backup:result});
      await guard();
      const final=await Media.inspect(root);
      check(final.identity===base.identity,changed);
      M.compareFiles(final.files,files);
      await conclude(w,store,'All four memories verified');
      return files;
    });
  }};
}
async function recover(w,store,base,finish=false){
  await verifiedState(w,store);
  const {hash,...op}=w.cardOperation;
  check(op.schema===schema&&op.identity===base.identity&&await digest(op)===hash,'Reconnect the same card. Check the local setup record.');
  const b=await receipt(w,op.backup);
  const states={};
  for(const {slot:n,data} of b.items){
    const exists=!!base.files[n],target=op.missing.includes(n);
    check(exists?data===base.files[n]:target&&op.status[n]!=='Verified','M'+n+' differs from the setup record. Inspect the original card and backup first.');
    states[n]=!exists?'Still missing':target?'Matches reviewed file':'Original unchanged';
  }
  if(finish)await navigator.locks.request('a7iii-memory-write',{ifAvailable:true},async lock=>{
    check(lock,changed);
    await verifiedState(w,store);await Media.unchanged(base);
    await conclude(w,store,base.missing.length?'Stopped · missing slots require new review':'Verified after interruption');
  });
  return states;
}
module.exports={draftName,schema,previewLook,templates,plan,receipt,capture,reader,prepare,recover};
