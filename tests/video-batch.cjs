'use strict';
const assert=require('node:assert/strict'),M=require('../app/media'),video=require('./video.cjs');
const {prepareBatch}=require('../tools/video-batch.cjs'),build=require('../tools/build-manager.cjs');
function fixture(card){
  const sq=card==='A',result={};
  for(const n of M.slots){
    const area=sq&&n!==4?2:11;
    result[n]=video(n,sq,{3820:0,1199:2,381:sq?3:4,1160:sq&&n<=2?2:0,732:sq&&n<=2?1:0,
      477:area,479:area,1679:area,1687:area,787:0,736:31,1165:n===1?0:1,1169:n===1?0:1,
      1167:n<=2?0:22,1171:n<=2?0:22});
    if(sq)result[n]=M.seal(Object.assign(result[n],{1165:0,1169:0,1167:0,1171:0}));
  }
  return result;
}
async function run(card){
  const sq=card==='A',control=sq?2:4,original=fixture(card),source=structuredClone(original);
  const expected=sq?{1:{1470:3,1472:8},3:{1472:4},4:{728:1}}:
    {1:{661:14,669:3,671:4,673:6,1199:3,1201:14},2:{1147:1},3:{677:0}};
  const plan=()=>prepareBatch(card,source),p=plan();
  assert.deepEqual(Object.keys(p.preview),Object.keys(expected));
  const approved={};
  for(const [n,fields] of Object.entries(expected)){
    const b=approved[n]=M.seal(Object.assign(source[n].slice(),fields));
    assert.deepEqual(b,p.preview[n]);
    M.original(b,+n);assert.throws(()=>M.checkTransfer(source[n],b,+n),/read-only/);
  }
  assert.deepEqual(source,original);
  assert.throws(()=>prepareBatch(sq?'B':'A',source));
  for(const [n,i] of [[control,3500],[1,379],[3,1468],[4,479],[2,1147],[1,sq?1472:1199],[control,787]]){
    const bad=structuredClone(source);bad[n][i]^=1;M.seal(bad[n]);
    assert.throws(()=>prepareBatch(card,bad));
  }
  for(const n of M.slots){
    const bad=structuredClone(source);bad[n][4607]^=1;
    assert.throws(()=>prepareBatch(card,bad));
  }
  const live=structuredClone(source),read=n=>live[n],writes=[];
  const replace=(n,b,out)=>{assert.deepEqual(b,live[n]);writes.push(n);live[n]=out;};
  const changed=structuredClone(approved);changed[1][54]^=1;
  for(const invalid of [changed,{}, {...approved,[control]:source[control]}])
    await assert.rejects(plan().run({read,replace},invalid));
  live[control][3400]^=1;
  await assert.rejects(plan().run({read,replace},approved),/readback/);
  live[control]=source[control].slice();assert.equal(writes.length,0);
  for(const fault of ['partial','conflict','interrupt']){
    const t=plan(),attempts=[];
    await assert.rejects(t.run({read,replace(n,b,out){
      attempts.push(n);
      if(fault==='interrupt')throw Error('cancel');
      if(fault==='partial')live[n].set(out.subarray(0,2000));
      else{live[n]=out;live[control][3901]^=1;}
    }},approved),/readback|cancel/);
    assert.deepEqual(attempts,[1]);
    await assert.rejects(t.run({read,replace},approved),/attempted/);
    Object.assign(live,structuredClone(source));
  }
  await p.run({read,replace},approved);
  assert.deepEqual(writes,Object.keys(expected).map(Number));
  assert.deepEqual(live,{...original,...approved});
  await assert.rejects(p.run({read,replace},approved),/attempted/);
  assert.throws(()=>prepareBatch(card,live));
}
(async()=>{
  for(const b of [build(),build.personal()])assert.doesNotMatch(b.assets['app.js'],/prepareBatch|V12 control differs|video-batch/);
  for(const card of 'AB')await run(card);
  console.log('Six isolated V13 edits, two protected controls, batch faults, stale inputs and build isolation passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
