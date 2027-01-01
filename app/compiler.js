'use strict';
const {focusReading,spotKeys,ranges}=require('../editor/web/a7iii/campro');
const {check,validate,seal,unpack,pack}=require('./media');
const {monochrome,applies,extraKeys,fields,keys,valid,locked,conflicts,addresses,decoded,put,pk}=require('./settings');
const manual={
  threshold:'ISO AUTO Min. SS → choose the requested threshold. Standard is unmapped.',
  drive:'Drive Mode → select the rate manually. Confirm this drive setting on the camera.',
  shutter:'Set shutter after recall. This command is outside the mapped range.',
  ev:'Check the physical exposure compensation dial.',
  eyePriority:'Face/Eye AF Set. → check priority in AF.',
  eye:'Face/Eye AF Set. → check subject detection on camera.'
};
function eligible(k,v){
  const f=fields[k];
  if(!valid(k,v)||f.manual||f.offset===null)return false;
  if(k==='threshold'&&v===0)return false;
  if(k==='drive'&&(v===1||v>=6))return false;
  if(k==='aperture'&&![40,45].includes(v))return false;
  return true;
}
function confidence(file){
  const map={};
  for(const f of file.fields)for(const o of f.offsets)map[o]??=f.grade;
  return map;
}
function delta(a,b){return [...a.keys()].filter(i=>a[i]!==b[i]).map(i=>[i,a[i],b[i]])}
function transferLock(k,s){
  const f=fields[k];
  if(!applies(k,s))return 'Other memory type';
  if(k==='proxy'&&s.proxy===0)return '';
  // Each style and box has separate storage. Keep the camera's processing and monochrome restrictions.
  if((f.style||f.box!=null)&&!s.pp&&!s.effect&&!monochrome(k,s))return;
  return locked(k,s);
}
function review(encoded,n,s,extras=[]){
  const bytes=unpack(encoded),{s:current,file}=decoded(bytes,n);
  if(!current||s.family!==current.family)return {n,rows:{},errors:['M'+n+' · '+file.family+' is read-only for this setup. Read M'+n+' first or choose a matching memory type.'],changes:[],output:encoded};
  const included=new Set([s.pp,...extras].filter(Boolean));
  check([...included].every(b=>Number.isInteger(b)&&b>=1&&b<=10),'Invalid Picture Profile selection');
  const errors=conflicts(s,included),rows={},trial=bytes.slice(),owners={};
  if(current.mode==null||current.pp==null||!s.family&&(current.format==null||current.effect==null))
    errors.push('Unknown shooting or processing selector. Re-register the memory in camera.');
  if(s.family){
    errors.push(...require('./settings').videoErrors(bytes,current));
    if(current.record!==s.record&&s.family===1&&s.proxy==null)errors.push('Check proxy recording before changing format.');
  }
  for(const bank of included)if(current[pk(bank,1)]==null||current[pk(bank,9)]==null)errors.push('Unknown PP'+bank+' Gamma or Color Mode.');
  const before=confidence(file);
  for(const k of keys){
    const f=fields[k],request=s[k],old=current[k],diff=request!==old;
    const reason=transferLock(k,s);
    const row=rows[k]={old,request,state:'Matched',note:reason};
    if(!applies(k,s)){row.state='Retained';continue}
    if(request!=null&&!valid(k,request))errors.push('Invalid value · '+f.label);
    if(!valid(k,request)){row.state='Unknown';row.note='No supported source value';continue}
    if(!diff)continue;
    if(f.bank&&!included.has(f.bank)||reason){
      row.state='Retained';row.note=reason||'Bank outside selection';continue;
    }
    if(k==='area'&&spotKeys.includes(request)){
      const size=s.family?(ranges.size.every(i=>bytes[i]===bytes[499])?bytes[499]:null):focusReading(bytes).size;
      if(![0,1,2].includes(size)){
        row.state='Manual';row.note='Stored Flexible Spot sizes are unknown or disagree. Check on camera.';continue;
      }
    }
    if(k==='drive'&&(old===1||old>=6)&&request!==0&&bytes[391]!==bytes[734]){
      row.state='Manual';row.note='Continuous speed copies disagree. Check on camera.';continue;
    }
    // Older training files left this newly mapped byte empty. Unknown camera values stay untouched.
    const emptyTrainingFace=k==='meterFace'&&bytes[0x73f]===0&&String.fromCharCode(...bytes.subarray(3900,3913))==='TRAINING ONLY';
    if(['meterFace','meterSize','meterPoint'].includes(k)&&current.meter==null){
      row.state='Manual';row.note='Check the existing metering mode before changing its options.';continue;
    }
    if(!eligible(k,request)||(old==null&&!emptyTrainingFace)){
      row.state='Manual';row.note=manual[k]||'Unknown or unverified value. Check '+f.label+' on camera.';continue;
    }
    row.state='Change';put(trial,k,s);
  }
  // Coupled selector bytes follow the active level or crop flag.
  for(const [k,child] of [['dr',s.dr===1?'dro':'hdr'],['crop','manualCrop']]){
    if((k==='dr'?s.dr:s.crop===0)&&rows[child].state==='Change'){
      put(trial,k,s);rows[k].state='Change';
    }
  }
  const grade=confidence(validate(seal(trial),n));
  for(const k of keys){
    const r=rows[k],o=fields[k].offset;
    r.grade=grade[o]||'Unknown';r.before=before[o]||'Unknown';
    if(r.state!=='Change')continue;
    const f=fields[k];
    // The viewer grades individual examples. V14–26 also exercised whole layouts.
    if(s.family||extraKeys.includes(k)||f.bank||f.wb||f.style||f.box!=null||
       ['wb','kelvin','box','style','pp','iso','high','low','threshold','shutter','drive','dr','dro','hdr'].includes(k)){
      if(r.grade!=='Tested')r.grade='Mapped';
    }else if(r.grade!=='Tested'){
      r.state='Manual';r.note='Mapping '+r.grade.toLowerCase()+'. Check '+fields[k].label+' manually.';
    }
  }
  const output=bytes.slice();
  for(const k of keys)if(rows[k].state==='Change'){
    for(const at of addresses(k,s)){
      if(owners[at])errors.push('Overlapping settings at '+at);
      owners[at]=k;
      output[at]=trial[at];
    }
  }
  // Pre-size training fixtures interpret zero as M. Mark an explicit Small only in that simulator format.
  if(rows.area.state==='Change'&&s.area===spotKeys[0]&&focusReading(bytes).legacyTraining){
    output[3915]=1;
    owners[3915]='area';
  }
  seal(output);
  const {s:after}=decoded(output,n);
  check(after,'Unexpected memory type.');
  for(const k of keys){
    const row=rows[k];
    row.result=after[k];
    if(row.state==='Change'&&(after[k]!==s[k]||transferLock(k,after)))errors.push('Dependency unresolved · '+fields[k].label);
    if(row.state!=='Change'&&after[k]!==current[k]&&!(k==='hdr'&&s.dr===2||k==='dro'&&s.dr===1))
      errors.push('Unexpected change · '+fields[k].label);
  }
  if(after.crop===0&&output[1494]!==output[1861])errors.push('Manual crop mismatch');
  // A verified box selector must never get ahead of an unverified base style.
  if(after.box!=null&&after.box!==255&&!after.pp&&!after.effect){
    const base='base'+after.box;
    if(['style','box',base,'pp','effect'].some(k=>rows[k].state==='Change')&&
       (after.style==null||after.style!==after[base]||after[base]!==s[base]))
      errors.push('Check Box '+(after.box+1)+' and its base style together on camera.');
  }
  // Keep Spot and its two dependent choices together when any of them is unresolved.
  for(const pair of [['meter','meterSize','meterPoint'],['dr','dro','hdr'],['crop','manualCrop'],['format','effect','pp','dr'],['wb','priority','ab'+s.wb,'gm'+s.wb,'kelvin'],
    ['iso','low','high'],...Array.from(included,b=>[pk(b,1),pk(b,9)])]){
    if(pair.some(k=>rows[k]?.state==='Change')&&pair.some(k=>['Manual','Unknown'].includes(rows[k]?.state)&&!locked(k,s)))
      errors.push('Review linked settings · '+pair.map(k=>fields[k]?.label).join(', '));
  }
  if(after.family)errors.push(...require('./settings').videoErrors(output,after));
  errors.push(...conflicts(after,[...included]));
  if(errors.length)return {n,rows,errors:[...new Set(errors)],changes:[],output:encoded};
  const changes=delta(bytes,output);
  for(const [i] of changes)check(i===53||i>=4096||owners[i],'Unowned byte');
  return {n,rows,errors:[...new Set(errors)],changes,output:pack(output)};
}
module.exports={review,delta,eligible,manual};
