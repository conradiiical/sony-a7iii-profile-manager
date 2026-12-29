'use strict';
const assert=require('node:assert/strict'),M=require('../app/media'),C=require('../app/settings'),B=require('../app/compiler');
const L=require('../app/library'),A=require('../app/columns'),S=require('../app/storage');
(async()=>{
  const w=L.workspace(true),b=C.synthetic(1),original=C.decoded(b,1).s;
  assert.equal(C.keys.filter(k=>C.fields[k].wb).length,30);
  let count=0;
  for(const [key,f] of Object.entries(C.fields)){
    if(!f.wb)continue;
    const units=key.startsWith('ab')?2:4;
    assert.equal(Object.keys(f.options).length,14*units+1);
    assert.equal(C.locked(key,{...original,wb:f.wb===1?3:1}),'');
    for(let t=-7*units;t<=7*units;t++){
      const value=t/units;
      assert.ok(C.valid(key,value));
      const test=b.slice();C.put(test,key,{[key]:value});
      assert.equal(C.decoded(M.seal(test),1).s[key],value);
      if(value%1||Math.abs(value)>3)assert.equal(B.eligible(key,value),false);
      count++;
    }
    for(const v of [0.5/units,-7.25,7.25,NaN,'0'])assert.ok(!C.valid(key,v));
  }
  assert.equal(C.format('ab3',2.5),'A2.5');assert.equal(C.format('gm3',-1.75),'G1.75');
  assert.equal(C.format('ab1',-7),'B7');assert.equal(C.format('gm1',7),'M7');
  const s={...original,wb:1,ab3:2.5,gm3:-1.75,ab1:-6.5,gm1:7};
  C.verifySave(s);
  const plan=B.review(M.pack(b),1,s);
  for(const k of ['ab3','gm3','ab1','gm1'])assert.equal(plan.rows[k].state,'Manual');
  assert.deepEqual(plan.changes,[]);
  const inactive=B.review(M.pack(b),1,{...original,ab3:2,gm3:1});
  assert.equal(inactive.rows.ab3.state,'Change');assert.equal(inactive.rows.gm3.state,'Change');
  assert.equal(inactive.rows.wb.result,1);
  const bad=b.slice();bad[414]=3;
  assert.equal(C.decoded(M.seal(bad),1).s.ab3,null);
  const legacy=b.slice();legacy[410]=0;legacy[409]=253;
  assert.equal(C.decoded(M.seal(legacy),1).s.ab1,-3);
  w.drafts[1]=A.read(w,s);A.save(w,1,'Stored WB');
  const next=(await S.merged(L.workspace(),await S.archive(w),{replace:true})).out;
  assert.deepEqual(L.effective(next,next.drafts[1]),s);
  console.log(count+' WB positions across 15 presets, inferred scratch pairs, archive, legacy and manual gates passed');
})().catch(e=>{console.error(e);process.exitCode=1});
