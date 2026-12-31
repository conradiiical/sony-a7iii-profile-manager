'use strict';
const {focusReading,spotKeys}=require('../editor/web/a7iii/campro');
const {check,validate,seal,unpack,pack}=require('./media');
const {monochrome,testedShift,fields,keys,valid,locked,conflicts,addresses,decoded,put,pk}=require('./settings');
const manual={
  high:'ISO → ISO AUTO → maximum. Code 32 is inferred.',
  threshold:'ISO AUTO Min. SS → choose the requested threshold. Standard is unmapped.',
  drive:'Drive Mode → select the rate manually. Continuous speed is unresolved.',
  shutter:'Set shutter after recall. Round 51 did not establish shutter recall.',
  ev:'Check the physical exposure compensation dial.',
  eyePriority:'Face/Eye AF Set. → check priority in AF.',
  eye:'Face/Eye AF Set. → check subject detection on camera.'
};
function eligible(k,v){
  const f=fields[k];
  if(v==null||f.manual||f.offset===null)return false;
  if(k==='high'&&v===32||k==='threshold'&&[0,6].includes(v))return false;
  if(f.wb&&!Number.isInteger(v))return testedShift(f.offset,v);
  if(f.wb&&Math.abs(v)>3)return false;
  if(k==='aperture'&&v!==40)return false;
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
  // Each style and box has separate storage. Keep the camera's processing and monochrome restrictions.
  if((f.style||f.box!=null)&&!s.pp&&!s.effect&&!monochrome(k,s))return;
  return locked(k,s);
}
function review(encoded,n,s,extras=[]){
  const bytes=unpack(encoded),{s:current,file}=decoded(bytes,n);
  // Never compute a trial patch or reseal video bytes, even for previews.
  if(!current)return {n,rows:{},errors:['M'+n+' · '+file.family+' is read-only. Choose a stills memory.'],changes:[],output:encoded};
  const included=new Set([s.pp,...extras].filter(Boolean));
  check([...included].every(b=>Number.isInteger(b)&&b>=1&&b<=10),'Invalid Picture Profile selection');
  const errors=conflicts(s,included),rows={},trial=bytes.slice(),owners={};
  if(![0,1,2].includes(current.format)||current.mode==null||current.pp==null||current.effect==null)errors.push('Unknown shooting or processing selector. Register a supported stills memory.');
  for(const bank of included)if(current[pk(bank,1)]==null||current[pk(bank,9)]==null)errors.push('Unknown PP'+bank+' Gamma or Color Mode.');
  const before=confidence(file);
  for(const k of keys){
    const f=fields[k],request=s[k],old=current[k],diff=request!==old;
    const reason=transferLock(k,s);
    const row=rows[k]={old,request,state:'Matched',note:reason};
    if(!valid(k,request)){row.state='Unknown';row.note='No supported source value';continue}
    if(!diff)continue;
    if(f.bank&&!included.has(f.bank)||reason){
      row.state='Retained';row.note=reason||'Bank outside selection';continue;
    }
    if(k==='area'&&spotKeys.includes(request)){
      const {size}=focusReading(bytes);
      if(![0,1,2].includes(size)){
        row.state='Manual';row.note='Stored Flexible Spot sizes are unknown or disagree. Check on camera.';continue;
      }
    }
    // Clearing or replacing an inferred remainder would also change unverified bytes.
    if(f.wb&&(!eligible(k,request)||(old!=null&&!Number.isInteger(old)&&!testedShift(f.offset,old)))){
      row.state='Manual';row.note='WB shift encoding unverified. Set this preset on camera.';continue;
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
    if((k==='dr'?s.dr:!s.crop)&&rows[child].state==='Change'){
      put(trial,k,s);rows[k].state='Change';
    }
  }
  const grade=confidence(validate(seal(trial),n));
  for(const k of keys){
    const r=rows[k],o=fields[k].offset;
    r.grade=grade[o]||'Unknown';r.before=before[o]||'Unknown';
    if(r.state!=='Change')continue;
    if(r.grade!=='Tested'){
      r.state='Manual';r.note='Mapping '+r.grade.toLowerCase()+'. Check '+fields[k].label+' manually.';
    }
  }
  const output=bytes.slice();
  for(const k of keys)if(rows[k].state==='Change'){
    for(const at of addresses(k)){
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
  check(after,'Expected a stills output.');
  for(const k of keys){
    const row=rows[k];
    row.result=after[k];
    if(row.state==='Change'&&(after[k]!==s[k]||transferLock(k,after)))errors.push('Dependency unresolved · '+fields[k].label);
    if(row.state!=='Change'&&after[k]!==current[k]&&!(k==='hdr'&&s.dr===2||k==='dro'&&s.dr===1))
      errors.push('Unexpected change · '+fields[k].label);
  }
  if(!after.crop&&output[1494]!==output[1861])errors.push('Manual crop mismatch');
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
  errors.push(...conflicts(after,[...included]));
  const changes=delta(bytes,output);
  for(const [i] of changes)check(i===53||i>=4096||owners[i],'Unowned byte');
  return {n,rows,errors:[...new Set(errors)],changes,output:pack(output)};
}
module.exports={review,delta,eligible,manual};
