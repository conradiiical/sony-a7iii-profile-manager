'use strict';
// V11/V12 qualification only. No path, file handles, arbitrary edits or browser
// entry point. Return bytes for independent verification before a separate trial.
const M=require('../app/media');
const {check,equal,original,seal}=M;
const cases=new Map([
  ['sq-drive-fast',{slot:2,reference:1,family:'S&Q',at:0x0488,from:0,to:2,
    name:'AF drive speed',old:'Slow',next:'Fast',
    context:{'Focus mode':'AF-C','AF tracking':'Standard','Focus area':'Center',
      'Exposure mode':'S · Shutter priority',Playback:'30p',Capture:'60 fps'}}],
  ['movie-pp-off',{slot:4,reference:3,family:'Movie',at:0x0313,from:2,to:0,
    name:'Picture Profile',old:'PP2',next:'Off',
    context:{'Focus mode':'AF-C','Exposure mode':'M · Manual','File format':'XAVC S HD','Record setting':'30p 50M',
      'SteadyShot':'On',Adjustment:'Manual','Focal length':'50 mm'}}]
]);

// Rebuild the integrity block even on the control. Buffer.slice() may alias
// the original, so always construct a byte copy before sealing.
function roundTrip(input,slot){
  original(input,slot);
  const out=seal(Uint8Array.from(input));
  check(equal(input,out),'No-op changed bytes');
  original(out,slot);
  return out;
}
function inspect(b,n,spec,value){
  const {family,fields}=original(b,n);
  check(family===spec.family,'Unexpected video family');
  check(!fields.some(f=>['Conflict','Unknown','Inferred'].includes(f.grade)),'Unverified video setting');
  const readings=new Map(fields.map(f=>[f.name,f.value]));
  for(const [key,expected] of Object.entries({...spec.context,[spec.name]:value}))
    check(readings.get(key)===expected,'Unexpected '+key);
}
// Require the adjacent camera control to establish the entire expected
// settings region. Neither its slot header nor its timestamp can transfer.
function compile(trial,target,reference){
  const spec=cases.get(trial);
  check(spec,'Unsupported video trial');
  const {slot,at,from,to}=spec;
  const out=roundTrip(target,slot);
  inspect(target,slot,spec,spec.old);
  inspect(reference,spec.reference,spec,spec.next);
  check(out[at]===from&&reference[at]===to,'Unexpected transition');
  out[at]=to;
  check(equal(out.subarray(54,4096),reference.subarray(54,4096)),'Control has unrelated differences');
  seal(out);
  check(equal(out.subarray(0,53),target.subarray(0,53)),'Header changed');
  inspect(out,slot,spec,spec.next);
  for(let i=54;i<4096;i++)check(out[i]===(i===at?to:target[i]),'Unexpected setting change');
  return out;
}
// Gate an isolated test adapter on all four verified originals, with one
// attempt only. A stream fault leaves the backup intact and requires review.
function prepare(trial,backup){
  const spec=cases.get(trial);
  check(spec,'Unsupported video trial');
  const {slot,reference}=spec;
  const baseline=Object.fromEntries(M.slots.map(n=>[n,roundTrip(backup[n],n)]));
  const output=compile(trial,baseline[slot],baseline[reference]);
  let used=false;
  async function verify(read,after){
    for(const n of M.slots){
      const b=await read(n);
      original(b,n);
      check(equal(b,after&&n===slot?output:baseline[n]),'Unexpected M'+n+' contents');
    }
  }
  return {slot,preview:output.slice(),async run({read,replace},approved){
    check(!used&&equal(output,approved),'New verified preview required');
    used=true;
    await verify(read,false);
    await replace(slot,baseline[slot].slice(),output.slice());
    await verify(read,true);
    return spec.family;
  }};
}
module.exports={roundTrip,compile,prepare};
