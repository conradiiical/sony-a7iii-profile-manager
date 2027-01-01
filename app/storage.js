'use strict';
const {check,slots,filename,validate,digest,unpack}=require('./media');
const {keys,legacyKeys,extraKeys,valid,banks,defaults}=require('./settings');
const {id,now,copy,same,flash,workspace}=require('./library');
const record=x=>x&&typeof x==='object'&&!Array.isArray(x);
const string=x=>typeof x==='string'&&x.length<8192;
const identity=x=>typeof x==='string'&&/^[\da-f-]{36}(?:-[\da-f]{16})*$/.test(x);
function shape(value,allowed){
  check(record(value)&&Object.keys(value).every(k=>allowed.includes(k)),'Unexpected record fields');
}
function list(a,test,label){check(Array.isArray(a)&&a.every(test),'Invalid '+label)}
function unique(a){check(new Set(a).size===a.length,'Duplicate references')}
const allSlots=ns=>ns.length===4&&slots.every(n=>ns.includes(n));
async function snapshot(files,label){
  const items=[];
  for(const n of slots){
    const b=unpack(files[n]);validate(b,n);
    items.push({slot:n,name:filename(n),length:b.length,hash:await digest(b),data:files[n]});
  }
  return {id:id(),date:now(),zone:Intl.DateTimeFormat().resolvedOptions().timeZone,model:'ILCE-7M3',label,items};
}
async function verifySnapshot(b,files){
  shape(b,['id','date','zone','model','label','items']);
  check(identity(b.id)&&Number.isFinite(Date.parse(b.date))&&string(b.zone)&&string(b.label)&&b.model==='ILCE-7M3'&&allSlots(b.items.map(i=>i.slot)),'Missing or invalid backup');
  for(const item of b.items){
    shape(item,['slot','name','length','hash','data']);
    const n=item.slot;
    check(item.name===filename(n)&&item.length===4608&&item.data.length===6144,'Invalid backup item');
    const bytes=unpack(item.data);validate(bytes,n);
    check(await digest(bytes)===item.hash&&(!files||files[n]===item.data),'Backup mismatch');
  }
}
function settings(s,partial=false){
  check(record(s)&&Object.entries(s).every(([k,v])=>valid(k,v)||!partial&&keys.includes(k)&&v===null),'Invalid settings');
  if(!partial)check(keys.length===Object.keys(s).length,'Incomplete settings');
}
const P=require('./packages');
function validatePackage(p){
  shape(p,['id','family','number','name','names','values']);
  check(identity(p.id)&&identity(p.family)&&Number.isInteger(p.number)&&p.number>0&&string(p.name),'Invalid package');
  list(p.names,string,'PP names');
  check(p.names.length===10&&Object.keys(p.values).length===250,'Incomplete package');
  shape(p.values,P.bankKeys);
  for(const k of P.bankKeys)check(valid(k,p.values[k])||p.values[k]===null,'Invalid PP parameter');
}
const {valid:validColor,isGradient}=require('./palette');
function validateCatalog(c){
  shape(c,['stars','recipes']);
  list(c.stars,key=>string(key)&&/^(?:(?:set|card|pp|style|trial|rev)\/[a-f0-9-]+(?:\/(?:previous|[a-f0-9-]+))?|factory|work\/current|studio|(?:builtin|starter|flash)\/\d+)(?:\/m[1-4])?(?:\/pp(?:[1-9]|10))?$/.test(key),'Library favorite');
  unique(c.stars);
  list(c.recipes,record,'Creative Style looks');
  unique(c.recipes.map(x=>x.id));
  for(const x of c.recipes){
    shape(x,['id','name','date','number','archived','settings']);
    check(identity(x.id)&&string(x.name)&&x.name.trim()&&x.name.length<=160&&string(x.date)&&Number.isFinite(Date.parse(x.date))&&
      x.number===1&&typeof x.archived==='boolean','Invalid Creative Style look');
    settings(x.settings,true);require('./recipes').validate(x.settings);
  }
}
function validateRecords(w){
  if('catalog' in w)validateCatalog(w.catalog);
  for(const p of w.packages){validatePackage(p);P.valid(p)}
  unique(w.packages.map(p=>p.id));
  if(w.workbench)validatePackage(w.workbench);
  const tabs=w.packageTabs??[];
  list(tabs,record,'package tabs');
  unique(tabs.map(t=>t.family));
  for(const t of tabs){
    shape(t,['family','color','draft','archived']);
    if('archived' in t)check(t.archived===true&&w.workbench?.family!==t.family,'Invalid archived tab');
    check(identity(t.family)&&validColor(t.color),'Invalid package tab color or identity');
    if('draft' in t){
      validatePackage(t.draft);
      check(t.draft.family===t.family&&w.workbench?.family!==t.family,'Invalid package draft');
    }else check(w.workbench?.family===t.family||w.packages.some(p=>p.family===t.family),'Missing tab package');
  }
  const profiles=new Set(),refs=new Set();
  for(const r of w.revisions){
    shape(r,['id','profile','date','name','notes','source','tags','number','settings','includePP','bundle']);
    if(r.bundle)validatePackage(r.bundle);
    if('includePP' in r)check(r.includePP===false&&!r.bundle&&['pp',...P.bankKeys].every(k=>r.settings[k]===null),'Invalid shooting-only profile');
    check(identity(r.id)&&identity(r.profile)&&!refs.has(r.id)&&Number.isInteger(r.number)&&r.number>0,'Invalid revision');
    check([r.name,r.source,r.notes,r.tags,r.date].every(string)&&r.name.trim()&&!flash.includes(r.name.trim()),'Invalid profile');
    profiles.add(r.profile);refs.add(r.id);settings(r.settings);
  }
  function drafts(ds){
    shape(ds,slots.map(String));
    for(const d of Object.values(ds)){
      shape(d,['rid','over','exception','bundle','name','local','color','readFrom']);
      if('local' in d){check(d.rid===null,'Unexpected saved profile');settings(d.local)}
      if('readFrom' in d)check(d.local&&refs.has(d.readFrom),'Missing previous setup');
      if('color' in d)check(d.local&&validColor(d.color),'Invalid draft color');
      if('name' in d)check(string(d.name),'Invalid slot name');
      if(d.bundle)validatePackage(d.bundle);
      check((d.local||refs.has(d.rid))&&typeof d.exception==='boolean','Missing pinned revision');
      settings(d.over,true);
    }
  }
  drafts(w.drafts);/* @directory */if('cards' in w)require('./registry').validate(w,{drafts,shape,unique,identity});/* @endDirectory */
  function validateSet(set,nested=false){
    shape(set,['id','name','drafts','number','draft',...(nested?[]:['previous','archived'])]);
    check(identity(set.id)&&string(set.name)&&Object.keys(set.drafts).length,'Invalid set');drafts(set.drafts);
    if('number' in set)check(Number.isSafeInteger(set.number)&&set.number>0,'Invalid version');
    if('archived' in set)check(typeof set.archived==='boolean','Invalid memory package visibility');
    if('draft' in set)check(typeof set.draft==='boolean','Invalid set status');
    if(set.previous){check(set.previous.id===set.id,'Wrong previous set');validateSet(set.previous,true)}
  }
  for(const set of w.sets)validateSet(set);
  if(w.working){
    shape(w.working,['id','outside']);
    check(w.sets.some(s=>s.id===w.working.id),'Unknown working set');drafts(w.working.outside);
  }
  for(const t of w.trials){
    shape(t,['id','name','rid','variants']);
    check(identity(t.id)&&refs.has(t.rid)&&string(t.name)&&t.variants.length>=1&&t.variants.length<=3,'Invalid comparison');
    for(const v of t.variants){shape(v,['name','settings']);check(string(v.name));settings(v.settings)}
  }
  for(const a of [w.sets,w.trials,w.backups,w.history])unique(a.map(x=>x.id));
  const p=w.prefs;
  shape(p,['names','favorites','stars','archived','collapsed','colors']);
  if('colors' in p){
    check(record(p.colors),'Invalid colors');
    for(const [pid,color] of Object.entries(p.colors))check(profiles.has(pid)&&validColor(color),'Invalid profile color');
  }
  check(p.names.length===10&&typeof p.collapsed==='boolean','Preferences');list(p.names,string,'bank labels');
  for(const a of [p.stars,p.archived])list(a,x=>profiles.has(x),'profile preferences');
  for(const [pid,favs] of Object.entries(p.favorites)){
    check(profiles.has(pid),'Missing favorite profile');list(favs,n=>banks.includes(n),'favorites');unique(favs);
  }
  for(const h of w.history){
    shape(h,['id','date','summary','backup','report']);
    check(identity(h.id)&&string(h.date)&&string(h.summary)&&identity(h.backup)&&typeof h.report==='string','Invalid history');
  }
  if(w.studio){
    shape(w.studio,['name','notes','tags','source','profile','settings','bundle','includePP','target']);
    if('target' in w.studio)check(slots.includes(w.studio.target),'Invalid destination');
    if('includePP' in w.studio)check(typeof w.studio.includePP==='boolean','Invalid inclusion mode');
    if(w.studio.bundle)validatePackage(w.studio.bundle);
    check([w.studio.name,w.studio.notes,w.studio.tags,w.studio.source].every(string)&&(!w.studio.profile||profiles.has(w.studio.profile)));
    settings(w.studio.settings);
  }
}
// Only complete pre-Round 57 records qualify. Never add keys to per-slot overrides,
// modify original backup bytes or infer the mode of a formerly unidentified import.
function upgradeMetering(w,allowMetering=true){
  function full(s){
    if(!record(s))return;
    const old=!('family' in s),required=old?legacyKeys:keys;
    const meter=allowMetering&&!('meterSize' in s)&&!('meterPoint' in s);
    if(Object.keys(s).length!==required.length-(meter?2:0)||
       !required.every(k=>meter&&(k==='meterSize'||k==='meterPoint')||Object.hasOwn(s,k)))return;
    if(meter){
      s.meterSize=s.meter==null?null:defaults.meterSize;
      s.meterPoint=s.meter==null?null:defaults.meterPoint;
    }
    if(old)for(const k of extraKeys)s[k]=k==='family'?0:null;
  }
  const drafts=ds=>Object.values(ds||{}).forEach(d=>full(d?.local));
  function state(x){
    if(!x)return;
    drafts(x.drafts);drafts(x.working?.outside);full(x.studio?.settings);
    for(const t of x.trials||[])for(const v of t.variants||[])full(v.settings);
  }
  function set(x){drafts(x?.drafts);drafts(x?.previous?.drafts)}
  state(w);
  drafts(w.cards?.loose);for(const card of w.cards?.items||[])drafts(card.drafts);
  for(const r of w.revisions||[])full(r.settings);
  for(const x of w.sets||[])set(x);
  for(const stack of [w.undo,w.redo])for(const action of stack||[]){
    state(action.state);set(action.set?.value);
  }
  for(const evidence of Object.values(w.transfers||{})){
    full(evidence.actual);full(evidence.requested);
  }
  return w;
}
const portable=['working','packages','workbench','packageTabs','revisions','sets','trials','studio','drafts','prefs','backups','history'];
function colorVersion(data){
  const hint=ds=>Object.values(ds||{}).some(d=>d.readFrom);
  if(hint(data.drafts)||hint(data.working?.outside)||data.sets.some(s=>hint(s.drafts)||hint(s.previous?.drafts))
    /* @directory */||hint(data.cards?.loose)||data.cards?.items.some(c=>hint(c.drafts))/* @endDirectory */)return data.cards?13:12;
  if(data.catalog)return data.cards?11:10;
  /* @directory */if(data.cards)return 9;/* @endDirectory */
  const hasBlend=ds=>Object.values(ds||{}).some(d=>isGradient(d.color));
  if(Object.values(data.prefs.colors||{}).some(isGradient)||data.packageTabs.some(t=>isGradient(t.color))||
    hasBlend(data.drafts)||hasBlend(data.working?.outside)||
    data.sets.some(s=>hasBlend(s.drafts)||hasBlend(s.previous?.drafts)))return 8;
  return data.packageTabs.some(t=>t.archived)?7:6;
}
async function archive(w,kind='workspace',rid){
  const data=Object.fromEntries(portable.map(k=>[k,copy(w[k])]));
  data.packageTabs??=[];
  if(kind==='workspace'&&w.catalog){
    validateCatalog(w.catalog);
    if(w.catalog.recipes.length||w.catalog.stars.length)data.catalog=copy(w.catalog);
  }
  if(kind!=='workspace'){
    const empty=workspace();
    for(const k of portable)data[k]=empty[k];
    if(kind==='backups')data.backups=copy(w.backups);
    if(kind==='profile'){
      const rev=w.revisions.find(r=>r.id===rid);check(rev);data.revisions=[copy(rev)];
      data.prefs.favorites[rev.profile]=w.prefs.favorites[rev.profile]||[];
      data.prefs.names=copy(w.prefs.names);
      if(w.prefs.colors?.[rev.profile])data.prefs.colors[rev.profile]=w.prefs.colors[rev.profile];
    }
  }
  /* @directory */if(kind==='workspace'&&w.cards)data.cards=require('./registry').portable(w);/* @endDirectory */const version=colorVersion(data);
  const payload={version,kind,model:'ILCE-7M3',data};
  const bundle={payload,sha256:await digest(payload)};
  await openArchive(bundle);
  return bundle;
}
async function openArchive(bundle){
  shape(bundle,['payload','sha256']);
  const p=bundle.payload;
  shape(p,['version','kind','model','data']);
  check([1,2,3,4,5,6,7,8,10,12/* @directory */,9,11,13/* @endDirectory */].includes(p.version)&&p.model==='ILCE-7M3'&&['workspace','profile','backups'].includes(p.kind),'Unsupported archive');
  check(await digest(p)===bundle.sha256,'Archive integrity mismatch');
  const data=copy(p.data);
  if(p.version<3)data.working=null;
  if(p.version===1){data.packages=[];data.workbench=null}
  if(p.version<5)data.packageTabs=[];
  check(Array.isArray(data.packageTabs),'Invalid package tabs');
  const fields=[...portable];
  if(p.kind==='workspace'){
    if(p.version>=10)fields.push('catalog');
    /* @directory */if([9,11,13].includes(p.version))fields.push('cards');/* @endDirectory */
  }
  shape(data,fields);check(portable.every(k=>Object.hasOwn(data,k)));
  upgradeMetering(data,p.version<6);
  validateRecords(data);
  check(Math.max(6,p.version)===colorVersion(data),'Archive version does not match package visibility or colors');
  for(const b of p.data.backups)await verifySnapshot(b);
  if(p.kind!=='workspace')check(!data.packages.length&&!data.packageTabs.length&&!data.workbench&&!p.data.sets.length&&!p.data.trials.length&&!p.data.history.length&&!p.data.studio&&
    !Object.keys(p.data.drafts).length&&(p.kind==='backups'?!p.data.revisions.length:p.data.revisions.length===1&&!p.data.backups.length));
  return data;
}
// Resolve identity collisions deterministically so a repeated merge is idempotent.
async function merged(w,bundle,{replace=false,positions=[],preferences=false}={}){
  const incoming=await openArchive(bundle),out=copy(w),map=new Map(),stats={added:0,skipped:0,separate:0};
  check(!replace||bundle.payload.kind==='workspace'&&!w.recovery&&!w.cardOperation,'Replacement blocked during recovery');
  if(replace){
    /* @directory */if(incoming.cards)out.cards=incoming.cards;else delete out.cards;/* @endDirectory */for(const k of portable)if(k!=='backups')out[k]=incoming[k];
    if(incoming.catalog)out.catalog=incoming.catalog;else delete out.catalog;
    out.undo=[];out.redo=[];
  }
  async function add(a,x){
    const original=x.id;
    let old=a.find(y=>y.id===x.id);
    if(old&&!same(x,old)){
      x.id=original+'-'+(await digest(x)).slice(0,16);
      if(x.previous)x.previous.id=x.id;
      old=a.find(y=>y.id===x.id);stats.separate++;
    }
    if(old){check(same(x,old),'Conflicting duplicate');stats.skipped++}
    else{a.push(x);stats.added++}
    return x.id;
  }
  const backupIDs=new Map();
  for(const b of incoming.backups)backupIDs.set(b.id,await add(out.backups,b));
  for(const h of incoming.history)if(backupIDs.has(h.backup))h.backup=backupIDs.get(h.backup);/* @directory */
  if(replace&&out.cards)for(const c of out.cards.items)c.history=c.history.map(id=>backupIDs.get(id));/* @endDirectory */
  if(!replace){
    const localFamilies=new Set([...out.packages.map(p=>p.family),out.workbench?.family]);
    const packageIDs=new Map(),references=new Map();
    for(const p of incoming.packages)packageIDs.set(p.id,await add(out.packages,p));
    const remapPackage=p=>{if(p&&packageIDs.has(p.id))p.id=packageIDs.get(p.id)};
    remapPackage(incoming.workbench);
    remapPackage(incoming.studio?.bundle);
    for(const r of incoming.revisions)remapPackage(r.bundle);
    // Merge independent package drafts without replacing an open local edit.
    out.packageTabs??=[];
    if(!out.workbench&&!out.packageTabs.some(t=>t.family===incoming.workbench?.family&&(t.draft||t.archived)))out.workbench=incoming.workbench;
    for(const tab of incoming.packageTabs){
      const local=out.packageTabs.find(t=>t.family===tab.family);
      if(local&&preferences)local.color=tab.color;
      const dest=local||{family:tab.family,color:tab.color};
      // Keep a local family's visibility on merge. Import the flag for new families.
      if(!local){
        if(tab.archived&&!localFamilies.has(tab.family))dest.archived=true;
        out.packageTabs.push(dest);
      }
      if(tab.draft)remapPackage(tab.draft);
      const draft=tab.draft||(incoming.workbench?.family===tab.family?incoming.workbench:null);
      if(draft&&!dest.draft&&out.workbench?.family!==tab.family&&!out.packages.some(p=>same(p,draft)))dest.draft=draft;
    }
    const oldProfiles=new Set(w.revisions.map(r=>r.profile));
    for(const r of incoming.revisions)map.set(r.id,await add(out.revisions,r));
    const fix=ds=>{for(const d of Object.values(ds)){if(!d.local)d.rid=map.get(d.rid);if(d.readFrom)d.readFrom=map.get(d.readFrom);remapPackage(d.bundle)}};
    fix(incoming.drafts);/* @directory */require('./registry').merge(out,incoming,fix,backupIDs);/* @endDirectory */
    for(const n of positions){
      if(incoming.drafts[n])out.drafts[n]=incoming.drafts[n];
      else delete out.drafts[n];
    }
    for(const set of incoming.sets){
      const active=set.id===incoming.working?.id;
      fix(set.drafts);if(set.previous)fix(set.previous.drafts);
      const original=set.id,id=await add(out.sets,set);
      references.set('set/'+original,'set/'+id);
      if(active&&positions.length===4){
        fix(incoming.working.outside);
        out.working={...incoming.working,id};
      }
    }
    for(const t of incoming.trials){t.rid=map.get(t.rid);references.set('trial/'+t.id,'trial/'+await add(out.trials,t))}
    if(incoming.catalog){
      const c=out.catalog??={recipes:[],stars:[]};
      for(const recipe of incoming.catalog.recipes)references.set('style/'+recipe.id,'style/'+await add(c.recipes,recipe));
      for(const key of incoming.catalog.stars){
        let [kind,parent,...path]=key.split('/');
        if(kind==='rev')parent=map.get(parent)||parent;
        if(kind==='pp'&&path.length)path[0]=packageIDs.get(path[0])||path[0];
        const root=parent?kind+'/'+parent:kind;
        const next=[references.get(root)||root,...path].join('/');
        if(!c.stars.includes(next))c.stars.push(next);
      }
    }
    for(const h of incoming.history)await add(out.history,h);
    if(!out.studio)out.studio=incoming.studio;
    for(const r of incoming.revisions)if(!oldProfiles.has(r.profile)||preferences){
      const color=incoming.prefs.colors?.[r.profile];
      if(color)(out.prefs.colors??={})[r.profile]=color;
      out.prefs.favorites[r.profile]=incoming.prefs.favorites[r.profile]||[];
      for(const k of ['stars','archived'])out.prefs[k]=[...new Set([...out.prefs[k].filter(p=>p!==r.profile),...incoming.prefs[k].filter(p=>p===r.profile)])];
    }
    if(preferences){out.prefs.names=incoming.prefs.names;out.prefs.collapsed=incoming.prefs.collapsed}
  }
  validateRecords(out);
  return {out,stats};
}
async function openStore(name){
  const db=await new Promise((resolve,reject)=>{
    const req=indexedDB.open('studio-'+name,1);
    req.onupgradeneeded=()=>req.result.createObjectStore('local');
    req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
  });
  function read(key='workspace'){
    return new Promise((resolve,reject)=>{
      const r=db.transaction('local').objectStore('local').get(key);
      r.onsuccess=()=>{
        try{resolve(key==='workspace'&&r.result?upgradeMetering(r.result):r.result)}
        catch(err){reject(err)}
      };
      r.onerror=()=>reject(r.error);
    });
  }
  async function commit(w,key='workspace'){
    const next=copy(w);
    if(key==='workspace')next.version++;
    await new Promise((resolve,reject)=>{
      const tx=db.transaction('local','readwrite',{durability:'strict'}),store=tx.objectStore('local');
      const req=store.get(key);
      tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||Error('Another window changed this workspace. Reopen to compare.'));
      req.onsuccess=()=>{
        if(key==='workspace'?(req.result?.version||0)!==w.version:!!req.result){tx.abort();return}
        store.put(next,key);
      };
    });
    if(key==='workspace')w.version=next.version;
  }
  async function stage(b,files){
    const key='pending-'+b.id;
    await commit(b,key);
    try{await verifySnapshot(await read(key),files)}
    finally{
      const tx=db.transaction('local','readwrite');
      tx.objectStore('local').delete(key);
    }
  }
  // Keep the private directory capability outside workspace exports and undo history.
  function setFolder(link){
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('local','readwrite',{durability:'strict'});
      tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||Error('Could not remember the backup folder.'));
      tx.objectStore('local').put(link,'folder');
    });
  }
  // Independent of workspace versioning, undo, exports and automatic folder writes.
  function updateGuidance(patch){
    const guide=require('./guidance');
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('local','readwrite'),store=tx.objectStore('local');
      let next;
      tx.onabort=()=>reject(tx.error||Error('Unable to remember tips'));
      tx.oncomplete=()=>resolve(next);
      const r=store.get(guide.key);
      r.onsuccess=()=>{
        next=guide.merge(r.result,patch);
        if(next)store.put(next,guide.key);
      };
    });
  }
  return {read,commit,stage,setFolder,updateGuidance,close:()=>db.close()};
}
async function safeguard(store,w){
  const backup=await archive(w),key='safety-'+id();
  await store.commit(backup,key);
  const proof=await store.read(key);await openArchive(proof);
  check(same(backup,proof),'Safety copy failed');
  return {key,date:now()};
}
module.exports={upgradeMetering,snapshot,verifySnapshot,validateRecords,archive,openArchive,merged,openStore,safeguard};
