'use strict';
const {check}=require('./media');
const C=require('./settings');
const bankKeys=C.banks.flatMap(C.bankKeys);
const isPP=k=>k==='pp'||!!C.fields[k]?.bank;
const values=s=>Object.fromEntries(bankKeys.map(k=>[k,s[k]]));
const copy=structuredClone;
function factory(){
  return build('Factory settings',C.banks.map(b=>[9,1].map(i=>C.format(C.pk(b,i),C.defaults[C.pk(b,i)])).join(' / ')),C.defaults);
}
function build(name,names,s){
  return {id:crypto.randomUUID(),family:crypto.randomUUID(),number:1,name,names:[...names],values:values(s)};
}
function valid(p){
  check(p.name.trim()&&p.names.length===10,'Name the package and supply ten banks');
  check(bankKeys.every(k=>C.valid(k,p.values[k])),'Complete all PP parameters before saving');
  const errors=C.conflicts({...C.defaults,...p.values});
  check(!errors.length,errors.join(' · '));
}
function save(w,draft,duplicate=false){
  valid(draft);
  C.verifySave(draft.values);
  const p=build(draft.name.trim(),draft.names,draft.values);
  if(!duplicate){
    p.family=draft.family;
    p.number=1+Math.max(0,...w.packages.filter(v=>v.family===p.family).map(v=>v.number));
  }
  w.packages.push(p);
  return p;
}
// Number copies in the destination, without accumulating parenthesized suffixes.
function numberedName(name,used){
  const suffix=/\s+\((\d+)\)$/.exec(name);
  const base=suffix?name.slice(0,suffix.index).trimEnd():name;
  const previous=Number(suffix?.[1]);
  const first=Number.isSafeInteger(previous)&&previous>1&&previous<1e9?previous+1:2;
  for(let i=first;;i++){
    const end=' ('+i+')',candidate=base.slice(0,500-end.length).trimEnd()+end;
    if(!used.has(candidate.toLowerCase()))return candidate;
  }
}
// Capture the label alongside the values so later edits cannot alter a pending paste.
function capture(p,from){
  check(C.banks.includes(from),'Choose a source PP.');
  const values=C.bankKeys(from).map(k=>p.values[k]);
  check(values.every((v,i)=>C.valid(C.pk(from,i),v)),'Complete PP'+from+' before copying.');
  const errors=C.conflicts({...C.defaults,...p.values},[from]);
  check(!errors.length,errors.join(' · '));
  return {family:p.family,name:p.name,from,look:p.names[from-1].trim()||'PP'+from,values};
}
function paste(p,clip,to){
  check(C.banks.includes(to)&&clip?.values.length===C.parameters.length,'Copy a PP first.');
  const keys=C.bankKeys(to);
  check(keys.every((k,i)=>C.valid(k,clip.values[i])),'Invalid copied parameters.');
  const used=new Set(p.names.filter((_,i)=>i!==to-1).map(name=>name.trim().toLowerCase()));
  const name=numberedName(clip.look,used);
  keys.forEach((k,i)=>p.values[k]=clip.values[i]);
  p.names[to-1]=name;
}
function copyBank(p,source,from,to,indices){
  check(C.banks.includes(from)&&C.banks.includes(to)&&indices.length,'Choose banks and parameters');
  const values=copy(source.values);
  for(const i of indices){
    const k=C.pk(from,i);
    check(C.valid(k,values[k]),'Unavailable parameter');
    p.values[C.pk(to,i)]=values[k];
  }
  if(indices.length===25)p.names[to-1]=source.names[from-1];
}
function apply(d,p){
  valid(p);
  d.bundle=copy(p);
  for(const k of bankKeys)delete d.over[k];
}
function base(r,d){
  const settings=r.includePP===false?{...r.settings,...values(C.defaults),pp:0}:r.settings;
  return d.bundle?{...settings,...d.bundle.values}:settings;
}
function excluded(s){
  const result=copy(s);
  for(const k of ['pp',...bankKeys])result[k]=null;
  return result;
}
module.exports={factory,bankKeys,isPP,values,build,valid,save,numberedName,capture,paste,copyBank,apply,base,excluded};
