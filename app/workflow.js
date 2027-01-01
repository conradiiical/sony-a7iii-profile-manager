'use strict';
const C=require('./settings'),L=require('./library'),P=require('./packages');
const {slots,check}=require('./media');
const {copy}=L;
const {tone,alias,labels}=L;
function look(w,b,s,p,full=false){
  if(!b)return b===0?'Off':'Unspecified';
  const name=alias(w,b,s,p),mode=tone(b,s);
  const warning=/\b(mono|monochrome|b&w|black (and|&) white)\b/i.test(name)&&s?.[C.pk(b,9)]!==9;
  return 'PP'+b+' · '+(name||mode)+(name&&name!==mode&&(full||warning)?' · '+mode:'')+(warning?' · Check name':'');
}
function uniqueName(items,name){
  let candidate=name.trim(),i=2;
  while(items.some(r=>r.name.toLowerCase()===candidate.toLowerCase()))candidate=name.trim()+' ('+(i++)+')';
  return candidate;
}
function trialDraft(w,r,settings,old,keep){
  // Always start at the pinned revision, including for the reference itself.
  const d=L.edit(w,L.pin(r),settings);
  if(old&&keep){
    if(old.bundle)d.bundle=copy(old.bundle);
    L.edit(w,d,old.over);
    d.exception=old.exception&&C.jpegNeeded(L.effective(w,d));
  }
  return d;
}
function pairDraft(w,src,target,include,mode,shutter,name){
  const d=copy(src);
  if(!include){
    const old=w.drafts[target],prior=old&&L.effective(w,old);
    const p=old&&(old.bundle||L.find(w,old.rid).bundle);
    d.bundle=prior?{...(p?copy(p):P.build('Slot copy',labels(w,prior),prior)),values:P.values(prior)}:P.factory();
    for(const k of P.bankKeys)delete d.over[k];
    L.edit(w,d,{pp:prior?prior.pp:0});
  }
  if(name?.trim())d.name=name.trim();else delete d.name;
  return L.edit(w,d,mode===3?{mode,shutter}:{mode});
}
function issues(w,drafts){
  return Object.entries(drafts).flatMap(([n,d])=>C.saveConflicts(L.effective(w,d)).map(msg=>'M'+n+' · '+msg));
}
const current=w=>w.sets.find(t=>t.id===w.working?.id);
function dirty(w){
  const set=current(w);
  if(!set)return [];
  return slots.filter(n=>!L.same(w.drafts[n],set.drafts[n]||w.working.outside[n]));
}
function track(w,set){
  w.working={id:set.id,outside:Object.fromEntries(slots.filter(n=>!set.drafts[n]&&w.drafts[n]).map(n=>[n,copy(w.drafts[n])]))};
}
function saveSet(w,name,drafts,existing,asDraft){
  name=name.trim();
  check(name&&Object.keys(drafts).length,'Name your set and include at least one position.');
  check(!w.sets.some(s=>s.id!==existing?.id&&s.name.toLowerCase()===name.toLowerCase()),'Choose a different set name.');
  const problems=issues(w,drafts);
  check(asDraft||!problems.length,problems.join(' · '));
  const next={id:existing?.id||L.id(),name,drafts:copy(drafts),number:(existing?(existing.number||1):0)+1,draft:asDraft};
  if(existing){
    const {previous,archived,...last}=existing;
    if(archived)next.archived=true;
    next.previous=copy(last);
    w.sets[w.sets.findIndex(s=>s.id===existing.id)]=next;
  }else w.sets.push(next);
  track(w,next);
  return next;
}
function controller(k,s){
  const f=C.fields[k],b=f.bank;
  if(k==='level')return 'audio';
  if(k==='proxy')return 'record';
  if(k==='slow')return s.iso===0?'mode':'iso';
  if(['speed','track'].includes(k))return 'videoFocus';
  if(k==='adjust'||k==='focal')return s.steady===2?'adjust':'steady';
  if(['aperture','shutter'].includes(k))return 'mode';
  if(k==='threshold'&&s.iso===0)return 'mode';
  if(['low','high','threshold'].includes(k))return 'iso';
  if(['meterFace','meterSize','meterPoint'].includes(k))return 'meter';
  if(f.wb||['priority','kelvin'].includes(k))return 'wb';
  if(['quality','raw','size','noise'].includes(k))return 'format';
  if(f.group==='Picture Effect')return s.format!==0?'format':s.pp?'pp':'effect';
  if(s.effect)return 'effect';
  if(f.group==='Creative Style')return s.pp?'pp':f.style&&s.box===255?'style':f.box!=null&&s.box===f.box?'base'+s.box:'box';
  if(k==='hdr'&&s.format!==0)return 'format';
  if(k==='dro'||k==='hdr')return 'dr';
  if(b){
    const i=f.i,key=j=>C.pk(b,j);
    return key(i>=20?19:i>=10?9:i===7&&s[key(8)]===5?8:i>=7?4:i>=5&&s[key(1)]<5?4:1);
  }
  return null;
}
const manualKeys=plan=>['shutter',...C.keys.filter(k=>k!=='shutter')].filter(k=>plan.rows[k]?.state==='Manual');
module.exports={look,labels,tone,uniqueName,trialDraft,pairDraft,issues,current,dirty,track,saveSet,controller,manualKeys};
