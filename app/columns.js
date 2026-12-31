'use strict';
const C=require('./settings'),L=require('./library'),P=require('./packages');
const {check}=require('./media');
const {copy,baseRevision,effective}=L;
const {valid:validColor}=require('./palette');
// Keep the original defaults for older profiles without explicit assignments.
const palette=['#ed9759','#57b5ac','#78a3ef','#bd93e3','#db7892','#d3ad47'];
const profiles=(w,archived=false)=>w.revisions.filter(r=>L.latest(w,r.profile)===r&&w.prefs.archived.includes(r.profile)===archived);
const packages=w=>w.packages.filter(p=>!w.packages.some(x=>p.family===x.family&&x.number>p.number));
const sameBank=(p,s)=>P.bankKeys.every(k=>p.values[k]===s[k]);
const sameSettings=(a,b)=>C.keys.every(k=>a[k]===b[k]);
// One tab per package family. The active editor lives in workbench, with other drafts parked here.
function tabs(w,includeArchived=false){
  const latest=new Map();
  for(const p of w.packages)if(!latest.has(p.family)||latest.get(p.family).number<p.number)latest.set(p.family,p);
  const meta=new Map((w.packageTabs||[]).map(t=>[t.family,t]));
  const ids=new Set([...meta.keys(),...latest.keys()]);
  if(w.workbench)ids.add(w.workbench.family);
  const list=[];
  for(const family of ids){
    const saved=latest.get(family),entry=meta.get(family);
    const p=w.workbench?.family===family?w.workbench:entry?.draft||saved;
    if(!p)continue;
    list.push({family,color:entry?.color||palette[list.length%palette.length],p,dirty:!L.same(p,saved),archived:!!entry?.archived});
  }
  return includeArchived?list:list.filter(t=>!t.archived);
}
function packageNames(w){
  return new Set([...tabs(w,true).map(t=>t.p),...packages(w)].map(p=>p.name.trim().toLowerCase()));
}
function copyName(w,p){
  return P.numberedName(p.name.trim()||'New set',packageNames(w));
}
function duplicatePackage(w,source,name){
  name=name.trim();
  check(name,'Name the copy.');
  check(!packageNames(w).has(name.toLowerCase()),'That name is already in use. Choose another.');
  const original=tabs(w).find(t=>t.family===source.family);
  check(original,'Choose a source tab.');
  // Activate a new family so the source, including an unsaved draft, stays in its own tab.
  const saved=P.save(w,{...source,name},true);
  activate(w,saved,original.color);
  return saved;
}
function storeTabs(w,list,active){
  w.packageTabs=list.map(({family,color,p,dirty,archived})=>({
    family,color,...(archived?{archived:true}:{}),
    ...(dirty&&family!==active?.family?{draft:copy(p)}:{})
  }));
  w.workbench=active?copy(active.p):null;
}
function activate(w,selected,tint){
  const list=tabs(w,true);
  let active=list.find(t=>t.family===selected.family);
  check(!active?.archived,'Restore this PP set before editing.');
  if(!active){
    active={family:selected.family,p:selected,color:palette[list.length%palette.length]};
    list.push(active);
  }
  if(tint!==undefined){
    check(validColor(tint),'Invalid set color');
    active.color=tint;
  }
  storeTabs(w,list,active);
}
function updateTab(w,family,{name,color}){
  const list=tabs(w,true),tab=list.find(t=>t.family===family);
  check(tab,'Open an available tab.');
  if(name){tab.p={...tab.p,name};tab.dirty=true}
  if(color)tab.color=color;
  storeTabs(w,list,list.find(t=>t.family===w.workbench?.family));
}
function setArchived(w,family,archived,keepActive=false){
  const list=tabs(w,true),tab=list.find(t=>t.family===family);
  check(tab&&tab.archived!==archived,'PP set is no longer available.');
  tab.archived=archived;
  const index=list.indexOf(tab);
  const next=list.slice(index+1).find(t=>!t.archived)||list.slice(0,index).reverse().find(t=>!t.archived);
  const current=list.find(t=>t.family===w.workbench?.family);
  storeTabs(w,list,keepActive&&current!==tab?current:archived?next:tab);
}
function color(w,d,n){
  if(!d||d.local)return d?.color||palette[n-1];
  const pid=baseRevision(w,d).profile;
  return w.prefs.colors?.[pid]||palette[[...new Set(w.revisions.map(r=>r.profile))].indexOf(pid)%palette.length];
}
function setColor(w,n,value){
  check(validColor(value),'Invalid profile color');
  const d=w.drafts[n];
  if(d.local)d.color=value;
  else (w.prefs.colors??={})[baseRevision(w,d).profile]=value;
}
function assigned(w,d){
  const s=effective(w,d),p=d.bundle||baseRevision(w,d).bundle;
  if(p)return sameBank(p,s)?p:{...p,values:P.values(s)};
  return w.packages.find(pkg=>sameBank(pkg,s))||null;
}
function modified(w,d){
  if(!d)return false;
  const r=baseRevision(w,d);
  return !!(d.local||d.exception||Object.keys(d.over).length||d.bundle&&!L.same(d.bundle,r.bundle));
}
function fresh(){
  const local={...L.blank(),format:0,pp:0};
  return {local,rid:null,over:{},exception:false,bundle:P.factory()};
}
// An unnamed card reading can be saved, but that alone is not an edit.
// Compare the incoming settings before replacing any local overrides or labels.
function readAction(w,d,actual){
  if(!d)return 'load';
  if(sameSettings(effective(w,d),actual))return 'keep';
  if(!d.local)return modified(w,d)?'confirm':'load';
  if(d.color||d.name||d.exception||Object.keys(d.over).length)return 'confirm';
  if(d.bundle){
    // New columns get a factory package with freshly generated IDs.
    const factory=P.factory();
    if(d.bundle.name!==factory.name||!L.same(d.bundle.names,factory.names)||
      !sameBank(d.bundle,factory.values)||w.packages.some(p=>p.family===d.bundle.family))return 'confirm';
  }
  return 'load';
}
function read(w,s){
  check(s,'Only stills memories can become shooting setups.');
  // Match the full decoded vector, including Off, inactive banks and explicitly unknown values.
  const hits=profiles(w).filter(r=>r.includePP!==false&&sameSettings(r.settings,s));
  if(hits.length===1)return L.pin(hits[0]);
  return {local:copy(s),rid:null,over:{},exception:false};
}
function profileCopyName(w,n){
  const source=baseRevision(w,w.drafts[n]);
  check(source.profile,'Choose a saved shooting setup.');
  return P.numberedName(source.name,new Set(w.revisions.map(r=>r.name.trim().toLowerCase())));
}
function save(w,n,name,{asCopy=false}={}){
  const d=w.drafts[n],r=baseRevision(w,d),s=effective(w,d),p=assigned(w,d);
  const tint=color(w,d,n);
  if(asCopy)check(r.profile,'Choose a saved shooting setup.');
  name=(name??(asCopy?'':r.name)).trim();
  if(d.local||asCopy)L.checkProfileName(w,name);
  const bundle=p||P.build('Current looks',L.labels(w,s),s);
  C.verifySave(s,n);
  const next=L.save(w,{...r,name,bundle,includePP:true},s,asCopy?null:r.profile||null,{preserveInactive:true});
  if(asCopy)w.prefs.favorites[next.profile]=copy(w.prefs.favorites[r.profile]||[]);
  w.drafts[n]=L.pin(next);
  setColor(w,n,tint);
  return next;
}
function selectPackage(w,n,p){
  const d=w.drafts[n];
  P.apply(d,p);
  // The existing active number (including Off) and all shooting settings survive a swap.
}
/* @lab */
// Transfer evidence stays with the local simulated card, outside exports and undo history.
function transfer(w,n){
  const last=w.transfers?.[n],d=w.drafts[n];
  if(!d||!last||w.recovery||last.file!==w.card[n])return null;
  const s=effective(w,d);
  if(sameSettings(last.actual,s))return {loaded:last.kind==='read',current:true};
  if(last.kind==='write'&&sameSettings(last.requested,s))
    return {differences:C.keys.filter(k=>last.actual[k]!==s[k])};
  return null;
}
/* @end */
module.exports={updateTab,profileCopyName,setArchived,packageNames,copyName,duplicatePackage,sameSettings,/* @lab */transfer,/* @end */profiles,packages,tabs,activate,color,setColor,assigned,modified,fresh,readAction,read,save,selectPackage,sameBank};
