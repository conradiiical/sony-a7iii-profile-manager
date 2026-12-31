'use strict';
const assert=require('node:assert/strict');
const trial=require('../tools/video-trial.cjs');
const video=require('./video.cjs'),M=require('../app/media');
const build=require('../tools/build-manager.cjs');
const {sample}=require('./memory-tree.cjs');
function fixture(sq){
  const bytes={};
  for(const n of M.slots)bytes[n]=video(n,sq,{3820:0,381:sq?3:4,732:1,1160:sq&&n===1?2:0,787:!sq&&n===4?2:0});
  return bytes;
}
const edit=(b,changes)=>M.seal(Object.assign(b.slice(),changes));
async function exercise(sq){
  const name=sq?'sq-drive-fast':'movie-pp-off',slot=sq?2:4,key=sq?0x488:0x313;
  const card=fixture(sq),target=card[slot],control=card[slot-1],baseline=structuredClone(card);
  const compile=(b=target,c=control)=>trial.compile(name,b,c);
  const out=compile(Buffer.from(target),Buffer.from(control));
  assert.deepEqual(card,baseline);
  assert.deepEqual(out.subarray(0,53),target.subarray(0,53));
  assert.equal(out[53]===target[53],sq);
  assert.notDeepEqual(out.subarray(4096),target.subarray(4096));
  assert.deepEqual(out.subarray(54,4096),control.subarray(54,4096));
  assert.deepEqual([...out.keys()].filter(i=>i>=54&&i<4096&&out[i]!==target[i]),[key]);
  assert.deepEqual(trial.roundTrip(out,slot),out);
  assert.throws(()=>trial.compile('generic',target,control));
  assert.throws(()=>compile(control,target));
  assert.throws(()=>compile(out));
  assert.throws(()=>compile(target,edit(control,{3901:1})),/unrelated/);
  assert.throws(()=>compile(sample(slot)));
  for(const i of [0,52,53,key,2300,4096,4607]){
    const damaged=target.slice();damaged[i]^=1;
    assert.throws(()=>compile(damaged));
  }
  const invalid=[{379:0},{379:7},{1468:sq?0:1},{728:1,732:0},{705:0},{381:2},
    ...(sq?[{1470:0,1472:8},{1470:3,1472:4},{1472:9},{728:1}]:[{669:4},{671:4},{787:1},{655:3}])];
  for(const changes of invalid)assert.throws(()=>compile(edit(target,changes),edit(control,changes)),JSON.stringify(changes));
  let attempts=0;
  const read=n=>card[n].slice(),replace=(n,prior,next)=>{
    assert.equal(n,slot);assert.deepEqual(prior,card[n]);attempts++;card[n]=next;
  };
  for(const n of M.slots){
    const changed=trial.prepare(name,baseline);
    card[n]=edit(card[n],{3000:1});
    await assert.rejects(changed.run({read,replace},out),/contents/);
    card[n]=baseline[n].slice();
    await assert.rejects(changed.run({read,replace},out),/preview/);
  }
  const plan=trial.prepare(name,baseline);
  plan.preview[2000]^=1;
  await assert.rejects(plan.run({read,replace},plan.preview),/preview/);
  assert.equal(attempts,0);
  assert.equal(await plan.run({read,replace},out),sq?'S&Q':'Movie');
  await assert.rejects(plan.run({read,replace},out),/preview/);
  assert.equal(attempts,1);
  assert.deepEqual(card,{...baseline,[slot]:out});
  card[slot]=target;
  const interrupted=trial.prepare(name,baseline);
  await assert.rejects(interrupted.run({read,replace(){throw Error('Interrupted')}},out),/Interrupted/);
  await assert.rejects(interrupted.run({read,replace},out),/preview/);
  await assert.rejects(trial.prepare(name,baseline).run({read,replace(){}},out),/contents/);
  const partial=trial.prepare(name,baseline);
  await assert.rejects(partial.run({read,replace(n,prior,next){
    card[n]=prior;
    prior.set(next.subarray(0,key+1));
  }},out));
  await assert.rejects(partial.run({read,replace},out),/preview/);
  card[slot]=target;
  assert.deepEqual(card,baseline);
  assert.throws(()=>M.checkTransfer(target,out,slot),/read-only/);
}
(async()=>{
  for(const b of [build(),build.personal()])assert.doesNotMatch(b.assets['app.js'],/sq-drive-fast|movie-pp-off|video-trial/);
  for(const sq of [true,false])await exercise(sq);
  console.log('Isolated video trials passed control matching, integrity, context, stale data, partial failure, replay and release exclusion.');
})().catch(e=>{console.error(e);process.exitCode=1});
