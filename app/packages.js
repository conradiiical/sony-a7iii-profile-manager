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
module.exports={factory,bankKeys,isPP,values,build,valid,save,copyBank,apply,base,excluded};
