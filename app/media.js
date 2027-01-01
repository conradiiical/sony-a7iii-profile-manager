'use strict';
const {parseProfile,memoryFamily}=require('../editor/web/a7iii/campro');
const slots=[1,2,3,4], path=['PRIVATE','SONY','SETTING','7M3N'];
function check(condition,message='Invalid data'){if(!condition)throw Error(message)}
function filename(slot){check(slots.includes(slot),'Invalid position');return 'CAMPRO0'+slot+'.DAT'}
class MemoryConflict extends Error{
  constructor(n){
    super('M'+n+' changed since the last check.');
    this.name='MemoryConflict';
    this.slot=n;
  }
}
function compareFiles(actual,expected){
  for(const n of slots)if(!Object.hasOwn(actual,n)||actual[n]!==expected[n])throw new MemoryConflict(n);
}
function equal(a,b){return a.length===b.length&&a.every((v,i)=>v===b[i])}
function validate(bytes,slot){
  filename(slot);
  check(bytes instanceof Uint8Array,'Expected bytes');
  const file=parseProfile(bytes,slot);
  check(!file.issues.length,'Invalid M'+slot+' · '+file.issues.join(', '));
  return file;
}
// Initialization still requires a confirmed stills template.
const still=bytes=>memoryFamily(bytes)==='Stills';
function requireStills(bytes,n){
  check(still(bytes),'M'+n+' · '+memoryFamily(bytes)+' is read-only. Choose a stills memory.');
}
function checkTransfer(before,after,n){
  if(equal(before,after))return;
  const type=memoryFamily(before);
  check(type===memoryFamily(after)&&['Stills','Movie','S&Q'].includes(type),'M'+n+' · incompatible or read-only memory type.');
  if(type==='Stills')return;
  const C=require('./settings'),allowed=new Set([53]);
  // A restore can reactivate a retained format bank. Only mapped video bytes
  // from the same family can change, including when resuming an older plan.
  for(const bytes of [before,after]){
    const {s}=C.decoded(bytes,n),issues=C.videoErrors(bytes,s);
    check(!issues.length,'M'+n+' · read-only · '+issues.join(', '));
    for(const k of C.keys)if(C.applies(k,s)&&!C.fields[k].manual&&s[k]!=null)
      for(const i of C.addresses(k,s))allowed.add(i);
  }
  for(let i=0;i<4096;i++)check(before[i]===after[i]||allowed.has(i),'M'+n+' · read-only video byte '+i);
}
// A checksum proves consistency, not provenance. Never treat known training data as originals.
function original(bytes,n){
  const parsed=validate(bytes,n);
  check(String.fromCharCode(...bytes.subarray(3900,3913))!=='TRAINING ONLY','Training data cannot be used as a camera original');
  return parsed;
}
// Only the payload checksum and the trailer change. Keep the original timestamp intact.
function seal(bytes){
  let sum=0;
  for(let j=54;j<1112;j++)sum+=bytes[j]<<((j-54)%8);
  bytes[53]=sum&255;
  for(let k=0;k<256;k++){
    let word=65535;
    for(let j=k<128?k*32:k-128;j<(k<128?32*(k+1):4096);j+=k<128?1:10)word-=bytes[j];
    bytes[4096+2*k]=word&255;
    bytes[4097+2*k]=word>>8;
  }
  return bytes;
}
function fixture(slot){
  const b=new Uint8Array(4608);
  const text=(at,s)=>b.set(new TextEncoder().encode(s),at);
  text(0,'SONY ILCE-7M3'); text(18,'20000101_120000'); text(38,filename(slot)); text(3900,'TRAINING ONLY '+slot);
  b[52]=52;
  for(let i=21;i<33;i++)b[52]+=b[i]<<((i-21)%8);
  return seal(b);
}
const pack=b=>btoa(String.fromCharCode(...b));
const unpack=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function digest(value){
  const bytes=value instanceof Uint8Array?value:new TextEncoder().encode(JSON.stringify(value));
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
}
async function scan(reader){
  const files={},errors={};
  for(const n of slots){
    try{const bytes=await reader.read(n);validate(bytes,n); files[n]=pack(bytes)}
    catch(e){errors[n]=e.name==='NotFoundError'?'Missing file':e.message||'Access denied'}
  }
  return {files,errors};
}
module.exports={still,requireStills,checkTransfer,MemoryConflict,compareFiles,check,slots,path,filename,equal,validate,original,seal,fixture,pack,unpack,digest,scan};
