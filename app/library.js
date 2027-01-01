'use strict';
const {check,slots,pack}=require('./media');
const {defaults,keys,fields,banks,pk,bankKeys,jpegNeeded,conflicts,saveConflicts,valid,/* @lab */synthetic/* @end */}=require('./settings');
const settings=require('./settings');
const P=require('./packages');
const id=()=>crypto.randomUUID(),now=()=>new Date().toISOString();
const copy=structuredClone;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const names=['Natural','Vintage Warm','Sharp & Clean','Everyday Mono','Soft Cinema','Open Shade','Lamplight','Warm Portrait','Deep Color','Silver'];
const references=[
  'Sony ILCE-7M3 · PP2 Still and the local ten-bank reset reference. helpguide.sony.net/ilc/1720/v1/en/contents/TP0001661955.html',
  'Warm and saturated color targets · veresdenialex.com/8-free-sony-film-simulations. Published Gold and Ektar require their own fixed WB. Values here are independent experiments.',
  'Soft cinema target · veresdenialex.com/post/replicating-s-cinetone-in-older-sony-cameras. Check the example’s fractional WB before use.',
  'Monochrome reference · veresdenialex.com/post/my-favorite-film-simulations. Our contrast study uses the camera’s B&W mode.',
  'Lamplight · A7 III Round 51. M4, JPEG, f/4, Auto ISO, AWB A3 M2. Only that historical file was recalled. Verify shutter manually.'
];
const starters=[
  ['Indoor Family','Window light and mixed lamps. Watch hand motion and skin tones.',2,1,2,40,125],
  ['Sunny Family','Bright sun. Protect highlights on faces.',2,2,1,56,250],
  ['Cloudy Family','Soft light in open shade. Check the warmth of skin.',2,3,6,40,160],
  ['Outdoor Sports','Daylight action. Check that ISO stays low enough.',3,2,3,40,1000],
  ['Indoor Sports','Artificial light. Watch for flicker and high ISO.',3,1,3,40,500],
  ['Portraits','Posed subjects. Check focus on the nearest eye.',2,1,8,28,160],
  ['Golden Hour','Backlight at sunset. Watch red channel clipping.',2,2,2,40,250],
  ['Travel','Changing light. Check exposure when entering shade.',2,1,9,56,250],
  ['Street Photography','Moving subjects. Check shutter after recall.',3,1,4,40,320],
  ['Night Photography','Available light. Balance motion against noise.',2,1,7,28,125]
];
const flash=['Indoor Bounce Flash','Outdoor Fill Flash'];
const recipes=[
  [5,6,0,0,0,0],[5,3,2,-4,-1,2],[5,6,0,1,2,0],[5,9,1,0,1,0],[6,5,2,-3,-2,0],
  [5,3,1,2,0,1],[5,3,3,-8,-3,0],[5,6,1,-2,-1,1],[5,3,-2,5,0,0],[5,9,-5,0,2,0]
];
function blank(){return {...defaults}}
function starter(i){
  check(Number.isInteger(i)&&!!starters[i],'Unavailable starter');
  const [name,notes,mode,wb,pp,aperture,shutter]=starters[i];
  const s={...blank(),mode,wb,pp,aperture,shutter};
  for(const n of banks){
    const [gamma,color,black,sat,detail,phase]=recipes[n-1];
    const adjust=[0,4,9].includes(i)&&![1,7].includes(n)?-1:0;
    const changes={0:black,1:gamma,9:color,10:sat,11:phase,18:detail+adjust};
    if(n===7)Object.assign(changes,{2:0,3:4});
    for(const [j,v] of Object.entries(changes))s[pk(n,j)]=v;
  }
  return {name,notes,tags:'Starter, '+(mode===2?'Aperture':'Shutter'),source:'A7 III study · '+name,settings:s};
}
const baseline=[starter(0).settings,starter(1).settings];
function tone(b,s){
  return [9,1].map(i=>{const k=settings.pk(b,i);return settings.valid(k,s?.[k])?settings.format(k,s[k]):'Unknown'}).join(' / ');
}
function alias(w,b,s,p){
  const name=p?.names[b-1]??w.prefs.names[b-1];
  if(p||name!==names[b-1])return name;
  if(baseline.some(v=>settings.bankKeys(b).every(k=>s?.[k]===v[k])))return name;
  return '';
}
const labels=(w,s)=>settings.banks.map(b=>alias(w,b,s)||tone(b,s));
function lamplight(){
  const s={...starter(9).settings,mode:4,aperture:40,shutter:40,format:0,high:29,pp:7,ab1:3,gm1:2};
  return {name:'Lamplight study',settings:s,source:references[4],notes:'Reconstruction with draft defaults outside the reference controls. Check shutter manually.',tags:'Night'};
}
function save(w,meta,settings,profile=null,{preserveInactive=false}={}){
  check(meta.name.trim()&&!flash.includes(meta.name.trim()),'Choose a setup name');
  const stored=meta.includePP===false?P.excluded(settings):copy(settings);
  const problems=preserveInactive?saveConflicts(stored):conflicts(stored);check(!problems.length,problems.join(' · '));
  const r={id:id(),profile:profile||id(),number:1+(latest(w,profile)?.number||0),
    name:meta.name.trim(),tags:meta.tags||'',notes:meta.notes||'',source:meta.source||'',date:now(),settings:stored};
  if(meta.includePP===false)r.includePP=false;
  else if(meta.bundle)r.bundle={...copy(meta.bundle),values:P.values(stored)};
  w.revisions.push(r);
  w.prefs.favorites[r.profile]??=[];
  return r;
}
const find=(w,rid)=>w.revisions.find(r=>r.id===rid);
// Unsaved columns have no library identity. Their working values still use the normal edit path.
const baseRevision=(w,d)=>d.local?{name:'Unnamed profile',settings:d.local}:find(w,d.rid);
const latest=(w,p)=>w.revisions.reduce((best,r)=>r.profile===p&&(!best||best.number<r.number)?r:best,null);
const pin=r=>({rid:r.id,over:{},exception:false});
function effective(w,d){
  const r=baseRevision(w,d);check(r,'Missing revision '+d.rid);
  const s={...P.base(r,d),...d.over};
  if(d.exception&&jpegNeeded(s))s.format=0;
  return s;
}
function edit(w,d,values){
  const r=baseRevision(w,d);
  const base=P.base(r,d);
  if('record' in values&&settings.proxyLocked({...base,...d.over,...values}))values={...values,proxy:0};
  const box=values.box??d.over.box??base.box;
  if(box!=null&&box!==255&&(Object.hasOwn(values,'box')||Object.hasOwn(values,'base'+box))){
    const key='base'+box;
    values={...values,style:values[key]??d.over[key]??base[key]};
  }
  for(const [k,v] of Object.entries(values)){
    if(v===base[k])delete d.over[k];
    else{check(valid(k,v),'Invalid '+k);d.over[k]=v}
  }
  const s={...P.base(r,d),...d.over};
  if(!jpegNeeded(s)||s.format===0)d.exception=false;
  return d;
}
function assignment(w,d,r,choices={},include=true){
  const result=pin(r),pending=[];
  if(!d&&(!include||r.includePP===false)){
    result.bundle=P.factory();
    edit(w,result,{pp:0});
  }
  if(d){
    const base=baseRevision(w,d),update=base.profile===r.profile;
    const retain=!include||r.includePP===false;
    if(retain){
      const prior=effective(w,d),bundle=d.bundle||base.bundle;
      result.bundle=bundle?copy(bundle):P.build('Slot copy',labels(w,prior),prior);
      result.bundle.values=P.values(prior);
      check(prior.pp!=null,'Choose an active bank or Off before retaining this slot');
      edit(w,result,{pp:prior.pp});
    }else if(update&&d.bundle&&choices.bundle!=='new')result.bundle=copy(d.bundle);
    for(const [k,v] of Object.entries(d.over)){
      if(P.isPP(k)&&(retain||choices.bundle==='new'))continue;
      if(v===P.base(r,result)[k])continue;
      if(update&&r.settings[k]!==base.settings[k]&&!choices[k])pending.push(k);
      if(choices[k]==='keep'||update&&r.settings[k]===base.settings[k]&&choices[k]!=='new')edit(w,result,{[k]:v});
    }
    if(update&&d.exception&&jpegNeeded(effective(w,result))&&effective(w,result).format!==0&&choices.jpeg!=='no')result.exception=true;
  }
  return {result,pending};
}
function remembered(w){return copy({drafts:w.drafts,studio:w.studio,trials:w.trials,workbench:w.workbench??null,packageTabs:w.packageTabs??[],working:w.working??null})}
function pushUndo(w,record){
  w.undo=[...w.undo.slice(-49),record];w.redo=[];
}
function checkProfileName(w,name,except=null){
  check(name,'Name this setup.');
  check(!flash.includes(name),'Choose a different setup name.');
  const existing=w.revisions.find(x=>x.profile!==except&&x.name.trim().toLowerCase()===name.toLowerCase());
  if(existing)throw Error(w.prefs.archived.includes(existing.profile)?
    'That name belongs to an archived shooting setup. Restore it from Archived or choose another name.':
    'That setup name is already in use. Choose another.');
}
// A name is shared by every save of the profile. Leave pinned settings and draft edits alone.
function swapNames(w,{profile,name,exceptions=[]}){
  const current=latest(w,profile);
  check(current,'Shooting setup is no longer available.');
  const previous={profile,name:current.name,exceptions:[]},restore=new Map(exceptions);
  for(const r of w.revisions)if(r.profile===profile){
    if(r.name!==previous.name)previous.exceptions.push([r.id,r.name]);
    r.name=restore.get(r.id)??name;
  }
  return previous;
}
function renameProfile(w,profile,name){
  name=name.trim();
  if(latest(w,profile)?.name===name)return;
  checkProfileName(w,name,profile);
  const rename=swapNames(w,{profile,name});
  pushUndo(w,{label:'Rename shooting profile',rename});
}
// Visibility is independent of pinned versions, working edits and package history.
function setProfileArchived(w,profile,archived){
  check(latest(w,profile)&&w.prefs.archived.includes(profile)!==archived,'Shooting setup is no longer available.');
  pushUndo(w,{label:archived?'Archive shooting profile':'Restore shooting profile',archiveProfile:profile});
  toggleProfile(w,profile);
}
function toggleProfile(w,profile){
  const ids=w.prefs.archived;
  w.prefs.archived=ids.includes(profile)?ids.filter(id=>id!==profile):[...ids,profile];
}
function action(w,label,change){
  const before=remembered(w),sets=w.sets.slice();
  change();
  // Set saves replace one immutable entry. Avoid cloning the whole library into every undo step.
  const updated=w.sets.find((s,i)=>sets[i]!==s);
  if(!updated&&same(remembered(w),before))return;
  const record={label,state:before};
  if(updated)record.set={id:updated.id,value:sets.find(s=>s.id===updated.id)};
  pushUndo(w,record);
}
function undo(w,forward=false){
  const from=forward?w.redo:w.undo,to=forward?w.undo:w.redo;
  const entry=from.pop();check(entry,'No history');
  if(entry.rename){
    to.push({...entry,rename:swapNames(w,entry.rename)});return;
  }
  if(entry.archiveProfile){
    toggleProfile(w,entry.archiveProfile);to.push(entry);return;
  }
  const reverse={label:entry.label,state:remembered(w)};
  if(entry.set){
    const {id,value}=entry.set,i=w.sets.findIndex(s=>s.id===id);
    reverse.set={id,value:w.sets[i]};
    if(value&&i<0)w.sets.push(value);
    else if(value)w.sets[i]=value;
    else if(i>=0)w.sets.splice(i,1);
  }
  to.push(reverse);Object.assign(w,entry.state);
}
function setOf(w,name,ns){
  check(name.trim()&&ns.length&&new Set(ns).size===ns.length,'Choose a name and distinct slots');
  const drafts={};
  for(const n of ns){check(slots.includes(n)&&w.drafts[n],'Missing assignment');effective(w,w.drafts[n]);drafts[n]=copy(w.drafts[n])}
  return {id:id(),name:name.trim(),drafts};
}
function remap(w,set,map,repair=false){
  const out={};
  for(const [from,d] of Object.entries(set.drafts)){
    const n=map[from];check(slots.includes(n)&&!out[n],'Choose a distinct position for each assignment');
    const problems=conflicts(effective(w,d));check(repair||!problems.length,problems.join(' · '));out[n]=copy(d);
  }
  return out;
}
function selectedSettings(s,groups,extra=[]){
  const selected=keys.filter(k=>groups.includes(fields[k].group)&&!fields[k].bank);
  if(groups.includes('Picture Profile'))for(const n of new Set([s.pp,...extra]))if(n)selected.push(...bankKeys(n));
  return subset(s,selected);
}
function subset(s,selected){
  return Object.fromEntries(selected.map(k=>{check(valid(k,s[k]),'Unavailable · '+fields[k].label);return [k,s[k]]}));
}
function starterPackages(){
  return [[1,'Everyday Film'],[0,'Indoor Film']].map(([i,name])=>P.build(name,names,starter(i).settings));
}
function workspace(demo=false){
  const w={working:null,packages:[],packageTabs:[],workbench:null,revisions:[],sets:[],drafts:{},trials:[],studio:null,prefs:{colors:{},names:[...names],favorites:{},stars:[],archived:[],collapsed:false},
    undo:[],redo:[],backups:[],history:[],safety:[],recovery:null,scan:null,
    version:0};
  /* @lab */
  w.card=Object.fromEntries(slots.map(n=>[n,pack(synthetic(n))]));
  if(demo){
    w.packages=starterPackages();
    for(const [i,index] of [0,1,3,9].entries()){
      const item=starter(index),r=save(w,item,item.settings);
      w.prefs.favorites[r.profile]=[...new Set([item.settings.pp,1,2,4])];
      w.drafts[i+1]=pin(r);
    }
    w.sets.push(setOf(w,'Everyday collection',slots));
  }
  /* @end */
  return w;
}
module.exports={renameProfile,checkProfileName,setProfileArchived,starterPackages,baseRevision,labels,tone,alias,blank,id,now,copy,same,names,references,starters,flash,starter,lamplight,save,find,latest,pin,effective,edit,assignment,action,undo,setOf,remap,selectedSettings,subset,workspace};
