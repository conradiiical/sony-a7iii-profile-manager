const assert = require('node:assert/strict');
const {parseProfile} = require('../editor/web/a7iii/campro.js');
const fields = require('../docs/fields.json');

// Artificial test bytes only. Never use these as a camera template.
function synthetic(slot) {
  const b=Buffer.alloc(4608);
  b.write('SONY ILCE-7M3',0);
  b.write('20000101_120000',18);
  b.write('CAMPRO0'+slot+'.DAT',38);
  b[0x17d]=slot;
  b[0x197]=slot;
  for(let i=0;i<30;i++){b[408+2*i]=1;b[1222+3*i]=2}
  if(slot===2)b.writeInt16LE(500,0x4c7);
  b[0x313]=slot;
  b[0x32f]=5;
  b[0x529]=8;
  b.writeUInt16LE(400,330);
  for (const [a,z,seed] of [[21,33,52],[54,1112,0]]) {
    b[a===21?52:53]=b.subarray(a,z).reduce((s,v,i)=>s+v*2**(i%8),seed)&255;
  }
  for(let i=0;i<128;i++){
    const row=b.subarray(32*i,32*i+32).reduce((s,x)=>s-x,65535);
    let stride=65535;
    for(let j=i;j<4096;j+=10)stride-=b[j];
    b.writeUInt16LE(row,4096+i*2);
    b.writeUInt16LE(stride,4352+i*2);
  }
  return b;
}
module.exports=synthetic;
if(require.main===module){
  for (let slot=1;slot<=4;slot++){
    const b=synthetic(slot), saved=Buffer.from(b), p=parseProfile(b,slot);
    assert.deepEqual(b,saved);
    assert.equal(p.slot,slot);
    assert.equal(p.fields.length,383);
    assert.deepEqual(p.issues,[]);
    assert.equal(p.fields[0].value[0],' PASM'[slot]);
    assert.deepEqual(p.fields.map(({group,name,offsets})=>({group,name,offsets})),fields);
    for(let i=1;i<=10;i++)assert.equal(p.fields.filter(f=>f.group==='Picture Profile · PP'+i).length,25);
    assert.throws(()=>parseProfile(b.subarray(0,4096)));
    assert.throws(()=>parseProfile(b,5-slot));
    if(slot===2)assert.equal(p.fields.find(f=>f.offsets[0]===409).value,'A0.5');
    for(const k of [52,53,0x17d,0x529,0x4c7,4095,4096,4607]){
      const bad=Buffer.from(b);bad[k]^=1;
      assert.ok(parseProfile(bad).issues.length);
    }
    b[0]=0;assert.throws(()=>parseProfile(b));
  }
  console.log('Four slots, 383 rows, 250 PP fields and rejection tests passed.');
}
