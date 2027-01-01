'use strict';
const assert=require('node:assert/strict'),M=require('../app/media'),C=require('../app/settings'),B=require('../app/compiler');
const L=require('../app/library'),A=require('../app/columns'),S=require('../app/storage');
(async()=>{
  const w=L.workspace(true),b=C.synthetic(1),original=C.decoded(b,1).s;
  assert.equal(C.keys.filter(k=>C.fields[k].wb).length,30);
  const order=[1,2,3,4,8,5,6,7,9,10,18,11,12,13,14];
  const tested={ab1:[0.5,-1.5],gm1:[-0.25,0.75],ab3:[2.5],gm3:[-1.5],
    ab2:[1.5],gm2:[-0.75],ab4:[-2.5],gm4:[1.25],ab11:[0.5],gm11:[0.5],ab14:[-0.5],gm14:[-1.75]};
  let count=0;
  for(const [key,f] of Object.entries(C.fields)){
    if(!f.wb)continue;
    const units=key.startsWith('ab')?2:4;
    const slot=order.indexOf(f.wb),part=(units===2?0x4c7:0x4f4)+3*slot;
    assert.deepEqual(C.addresses(key),[(units===2?0x199:0x1b7)+2*slot,part,part+1]);
    assert.equal(Object.keys(f.options).length,14*units+1);
    assert.equal(C.locked(key,{...original,wb:f.wb===1?3:1}),'');
    for(let t=-7*units;t<=7*units;t++){
      const value=t/units;
      assert.ok(C.valid(key,value));
      const test=b.slice();C.put(test,key,{[key]:value});
      assert.equal(C.decoded(M.seal(test),1).s[key],value);
      const raw=Buffer.from(test);
      assert.equal(raw.readInt8(f.offset),Math.trunc(value)||0);
      assert.equal(raw.readInt16LE(part),value%1*1000||0);
      assert.equal(B.eligible(key,value),true);
      if(tested[key]?.includes(value))assert.ok(C.testedShift(f.offset,value));
      count++;
    }
    for(const v of [0.5/units,-7.25,7.25,NaN,'0'])assert.ok(!C.valid(key,v));
  }
  assert.equal(C.format('ab3',2.5),'A2.5');assert.equal(C.format('gm3',-1.75),'G1.75');
  assert.equal(C.format('ab1',-7),'B7');assert.equal(C.format('gm1',7),'M7');
  const s={...original,wb:1,ab3:2.5,gm3:-1.5,ab1:-1.5,gm1:0.75};
  C.verifySave(s);
  const half=B.review(M.pack(b),1,{...original,ab1:0.5});
  const quarter=B.review(half.output,1,{...original,ab1:0.5,gm1:-0.25});
  for(const [plan,offset,pair] of [[half,0x4c7,[244,1]],[quarter,0x4f4,[6,255]]]){
    assert.deepEqual(plan.errors,[]);
    assert.deepEqual(plan.changes.filter(([i])=>i<4096),pair.map((x,j)=>[offset+j,0,x]));
    assert.ok(plan.changes.some(([i])=>i>=4096));
  }
  const plan=B.review(quarter.output,1,s);
  assert.deepEqual(plan.errors,[]);
  const raw=Buffer.from(plan.output,'base64');
  for(const [k,o,whole,part,v] of [['ab1',409,-1,1223,-500],['gm1',439,0,1268,750],['ab3',413,2,1229,500],['gm3',443,-1,1274,-500]]){
    assert.equal(plan.rows[k].state,'Change');assert.equal(raw.readInt8(o),whole);assert.equal(raw.readInt16LE(part),v);
  }
  const reset=B.review(plan.output,1,original);
  assert.deepEqual(reset.errors,[]);assert.equal(reset.output,M.pack(b));
  for(const [k,v] of [['gm3',-1.75],['ab1',-6.5],['gm1',7],['ab2',-1.5]]){
    const inferred=B.review(M.pack(b),1,{...original,[k]:v});
    assert.equal(inferred.rows[k].state,'Change');assert.equal(C.decoded(M.unpack(inferred.output),1).s[k],v);
  }
  const prior=b.slice();C.put(prior,'ab2',{ab2:-1.5});
  assert.equal(B.review(M.pack(M.seal(prior)),1,{...original,ab2:1}).rows.ab2.state,'Change');
  // Round 53 edited each slot from its own Round 52 state.
  for(const [id,ab,gm] of [[2,1.5,-0.75],[4,-2.5,1.25],[11,0.5,0.5],[14,-0.5,-1.75]]){
    const edited={...s,wb:id,['ab'+id]:ab,['gm'+id]:gm};
    C.verifySave(edited);
    const next=B.review(plan.output,1,edited);
    assert.deepEqual(next.errors,[]);
    const {s:result,file}=C.decoded(M.unpack(next.output),1);
    assert.deepEqual(result,edited);
    for(const key of ['ab'+id,'gm'+id]){
      assert.equal(next.rows[key].state,'Change');
      const f=file.fields.find(f=>f.offsets[0]===C.fields[key].offset);
      assert.equal(f.grade,'Tested');assert.match(f.note,/Round 53/);
    }
  }
  const inactive=B.review(M.pack(b),1,{...original,ab3:2,gm3:1});
  assert.equal(inactive.rows.ab3.state,'Change');assert.equal(inactive.rows.gm3.state,'Change');
  assert.equal(inactive.rows.wb.result,1);
  for(const [whole,part] of [[0,250],[1,-500],[0,1000],[7,500]]){
    const bad=Buffer.from(b);bad[413]=whole;bad.writeInt16LE(part,1229);
    assert.equal(C.decoded(M.seal(bad),1).s.ab3,null);
  }
  const legacy=b.slice();legacy[408]=legacy[1222]=0;legacy[409]=253;
  assert.equal(C.decoded(M.seal(legacy),1).s.ab1,-3);
  legacy[3900]=0;
  assert.equal(C.decoded(M.seal(legacy),1).s.ab1,null);
  w.drafts[1]=A.read(w,s);A.save(w,1,'Stored WB');
  const next=(await S.merged(L.workspace(),await S.archive(w),{replace:true})).out;
  assert.deepEqual(L.effective(next,next.drafts[1]),s);
  console.log(count+' WB positions across 15 presets, Rounds 52 and 53 split fields, reversibility, archive, legacy and manual gates passed');
})().catch(e=>{console.error(e);process.exitCode=1});
