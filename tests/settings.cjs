const assert=require('node:assert/strict');
const M=require('../app/media'),L=require('../app/library'),C=require('../app/settings'),B=require('../app/compiler');
const map=require('../docs/fields.json'),w=L.workspace(true);
const base=C.synthetic(1),initial=C.decoded(base,1).s;
const offsets=new Set();
for(const code of [32,33,255]){
  const b=base.slice();b[0x279]=code;
  const {s,file}=C.decoded(M.seal(b),1);
  assert.equal(s.high,code===255?null:code);
  assert.equal(file.fields.find(f=>f.offsets[0]===0x279).grade,code===255?'Unknown':'Tested');
  assert.deepEqual(C.conflicts(s),[]);
  assert.equal(B.eligible('high',s.high),code!==255);
  assert.deepEqual(L.save(w,{name:'Test '+code},s).settings,s);
}
assert.ok(C.conflicts({...initial,iso:0,low:29,high:17}).length);
// A fixed f/4.5 lens in A mode. The Auto ISO threshold is independent of stored shutter time.
{
  const src=C.synthetic(2),before=C.decoded(src,2).s;
  const settings={...before,aperture:45,high:32,threshold:6};
  C.verifySave(settings);
  const plan=B.review(M.pack(src),2,settings);
  assert.deepEqual(plan.errors,[]);
  assert.deepEqual(plan.changes.filter(([i])=>i>=54&&i<4096),[
    [330,144,194],[633,29,32],[1179,7,6]
  ]);
  const b=M.unpack(plan.output),{s,file}=C.decoded(b,2);
  assert.deepEqual(s,settings);
  assert.deepEqual([...b.slice(330,332)],[0xc2,1]);
  for(const [key,value] of [['aperture','ƒ/4.5'],['high','12800'],['threshold','1/60 s']]){
    const f=file.fields.find(f=>f.offsets[0]===C.fields[key].offset);
    assert.deepEqual([f.value,f.grade,plan.rows[key].state],[value,'Tested','Change']);
  }
  assert.equal(B.review(plan.output,2,s).output,plan.output);
  assert.equal(B.review(plan.output,2,before).output,M.pack(src));
  for(const [mode,iso,expected] of [[1,0,['high','threshold']],[3,0,['high']],[4,0,['aperture','high']],[2,11,['aperture']]]){
    const r=B.review(M.pack(src),2,{...settings,mode,iso});
    assert.deepEqual(r.errors,[]);
    for(const k of ['aperture','high','threshold'])assert.equal(r.rows[k].state,expected.includes(k)?'Change':'Retained');
  }
  assert.equal(B.eligible('shutter',60),true);
  assert.equal(B.eligible('aperture',50),false);
  assert.equal(B.eligible('threshold',0),false);
  const unknown=src.slice();unknown[1179]=255;M.seal(unknown);
  const keep=B.review(M.pack(unknown),2,settings);
  assert.equal(keep.rows.threshold.state,'Manual');
  assert.equal(M.unpack(keep.output)[1179],255);
}
// Round 56. Change one metering setting at a time and retain the inactive value.
const m1=M.pack(base);
const m2=B.review(m1,1,{...initial,meterFace:0});
assert.deepEqual(m2.errors,[]);
assert.deepEqual(m2.changes.filter(([i])=>i>=54&&i<4096),[[0x73f,2,1]]);
assert.equal(M.unpack(m2.output)[53],base[53]);
assert.equal(B.review(m2.output,1,initial).output,m1);
for(const meter of [1,3,6]){
  for(const meterFace of [0,1]){
    const s={...initial,meter,meterFace};
    C.verifySave(s);
    const plan=B.review(m2.output,1,s);
    assert.deepEqual(plan.errors,[]);
    const out=M.unpack(plan.output),r=C.decoded(out,1);
    assert.equal(r.s.meter,meter);
    assert.equal(out[0x1d9],meter);
    assert.equal(r.s.meterFace,meter===1?meterFace:0);
    assert.equal(out[0x73f],r.s.meterFace+1);
    assert.equal(r.file.fields.find(f=>f.name==='Metering').grade,'Tested');
    assert.equal(r.file.fields.find(f=>f.name==='Metering').value,C.format('meter',meter));
    assert.equal(!!C.locked('meterFace',s),meter!==1);
    assert.equal(r.file.fields.at(-1).note.includes('inactive'),meter!==1);
    if(meter!==1&&meterFace)assert.equal(plan.rows.meterFace.state,'Retained');
  }
}
for(const [at,v] of [[0x1d9,2],[0x1d9,7],[0x73f,0],[0x73f,3],[0x73f,255]]){
  const b=base.slice();b[3900]=0;b[at]=v;M.seal(b);
  const key=at===0x1d9?'meter':'meterFace';
  assert.equal(C.decoded(b,1).s[key],null);
  const plan=B.review(M.pack(b),1,{...initial,meterFace:0});
  assert.equal(plan.rows[key].state,'Manual');
  assert.equal(plan.output,M.pack(b));
}
const training=base.slice();training[0x73f]=0;
assert.equal(B.review(M.pack(M.seal(training)),1,initial).output,m1);
// Round 57. Mirror changes to the active setting, without moving the focus point.
let prior=m2.output;
for(const [meter,meterSize,meterPoint,at] of [[4,2,1,473],[4,3,1,1488],[4,3,2,1492],[5,3,2,473]]){
  const s={...initial,meterFace:0,meter,meterSize,meterPoint};
  C.verifySave(s);
  const plan=B.review(prior,1,s);
  assert.deepEqual(plan.errors,[]);
  assert.deepEqual(plan.changes.filter(([i])=>i>=54&&i<4096).map(([i])=>i),[at]);
  const b=M.unpack(plan.output),r=C.decoded(b,1);
  assert.deepEqual(r.s,s);
  assert.deepEqual([b[473],b[1488],b[1492]],[meter,meterSize,meterPoint]);
  for(const k of ['meterSize','meterPoint']){
    const field=r.file.fields.find(x=>x.offsets[0]===C.fields[k].offset);
    assert.equal(field.value,C.format(k,s[k]));
    assert.equal(field.grade,'Tested');
    assert.equal(field.note.includes('inactive'),meter!==4);
    assert.equal(!!C.locked(k,s),meter!==4);
  }
  prior=plan.output;
}
const retained=B.review(prior,1,{...initial,meter:5,meterFace:0});
assert.equal(retained.output,prior);
assert.equal(retained.rows.meterPoint.state,'Retained');
assert.equal(retained.rows.meterSize.state,'Retained');
for(const [key,v] of [['meterSize',0],['meterSize',4],['meterPoint',0],['meterPoint',3]]){
  const b=base.slice();b[3900]=0;b[C.fields[key].offset]=v;M.seal(b);
  assert.equal(C.decoded(b,1).s[key],null);
  const plan=B.review(M.pack(b),1,{...initial,meter:4});
  assert.equal(plan.rows[key].state,'Manual');
  assert.ok(plan.errors.some(e=>e.includes('Review linked settings')));
  assert.equal(M.unpack(plan.output)[C.fields[key].offset],v);
}
const oldTraining=base.slice();
oldTraining[1488]=oldTraining[1492]=0;
const legacySpot=B.review(M.pack(M.seal(oldTraining)),1,{...initial,meter:4,meterSize:3,meterPoint:2});
assert.deepEqual(legacySpot.errors,[]);
assert.equal(legacySpot.rows.meterPoint.result,2);
assert.equal(legacySpot.rows.meterSize.result,3);
const areaOffsets=[479,1679,1687],sizes=[499,1701,1703];
const focusPlan=B.review(M.pack(base),1,{...initial,area:4,high:33});
assert.deepEqual(focusPlan.errors,[]);
assert.deepEqual(focusPlan.changes.filter(([i])=>i>53&&i<4096).map(([i])=>i),[479,633,1679,1687]);
const focused=M.unpack(focusPlan.output),decoded=C.decoded(focused,1);
assert.equal(decoded.s.area,4);
assert.equal(decoded.s.high,33);
assert.equal(C.format('area',4),'Flexible Spot: M');
assert.equal(C.format('high',33),'16000');
assert.deepEqual(areaOffsets.map(i=>focused[i]),[4,4,4]);
assert.equal(focused[477],1);
assert.ok(!C.addresses('area').includes(477));
const large=B.review(focusPlan.output,1,{...decoded.s,area:42});
assert.deepEqual(large.errors,[]);
assert.deepEqual(large.changes.filter(([i])=>i>=54&&i<4096).map(([i])=>i),sizes);
for(const [key,label] of [[11,'Zone'],[12,'Expand Flexible Spot'],[42,'Flexible Spot: L'],[4,'Flexible Spot: M'],[40,'Flexible Spot: S']]){
  const s={...decoded.s,area:key},plan=B.review(large.output,1,s);
  C.verifySave(s);
  assert.deepEqual(plan.errors,[]);
  assert.equal(plan.rows.area.state,key===42?'Matched':'Change');
  const b=M.unpack(plan.output);
  assert.equal(b[477],1);
  assert.deepEqual(sizes.map(i=>b[i]),Array(3).fill(key===40?0:key===4?1:2));
  if(key===40){
    assert.equal(B.review(plan.output,1,decoded.s).output,focusPlan.output);
  }
  const {file,s:read}=C.decoded(b,1);
  assert.equal(read.area,key);
  assert.equal(file.fields.find(f=>f.name==='Focus area').value,label);
  assert.equal(file.fields.find(f=>f.name==='Focus area').grade,'Tested');
}
const legacy=focused.slice();
for(const at of [...sizes,3915])legacy[at]=0;
assert.equal(C.decoded(M.seal(legacy),1).s.area,4);
const upgrade=B.review(M.pack(legacy),1,{...decoded.s,area:40});
assert.deepEqual(upgrade.errors,[]);
assert.equal(C.decoded(M.unpack(upgrade.output),1).s.area,40);
legacy[3900]=0;
assert.equal(C.decoded(M.seal(legacy),1).s.area,40);
// Coordinates must never become settings, affect matching or follow a size change.
const moved=Buffer.from(focused);
moved[3900]=moved[3915]=0;
for(const i of [0x709,0x70f,0x715]){
  moved.writeUInt16LE(4700,i);
  moved.writeUInt16LE(1727,i+3);
}
const atPoint=C.decoded(M.seal(moved),1);
assert.deepEqual(atPoint.s,decoded.s);
assert.equal(atPoint.file.fields.find(f=>f.name.startsWith('Stored focus point')).value,'4700, 1727');
assert.equal(atPoint.file.fields.find(f=>f.name.startsWith('Stored focus point')).grade,'Tested');
const changed=B.review(M.pack(moved),1,{...decoded.s,area:40});
assert.deepEqual(changed.errors,[]);
assert.deepEqual(changed.changes.filter(([i])=>i>=54&&i<4096).map(([i])=>i),sizes);
for(const i of atPoint.file.fields.find(f=>f.name.startsWith('Stored focus point')).offsets)assert.ok(!C.keys.some(k=>C.addresses(k).includes(i)));
moved.writeUInt16LE(3200,0x709);
assert.equal(C.decoded(M.seal(moved),1).file.fields.find(f=>f.name.startsWith('Stored focus point')).grade,'Unknown');
for(const codes of [[0,1,0],[3,3,3]]){
  const b=focused.slice();
  sizes.forEach((i,k)=>b[i]=codes[k]);
  assert.equal(C.decoded(M.seal(b),1).s.area,null);
  assert.equal(B.review(M.pack(b),1,decoded.s).rows.area.state,'Manual');
  areaOffsets.forEach(i=>b[i]=11);
  assert.equal(C.decoded(M.seal(b),1).s.area,11);
  assert.equal(B.review(M.pack(b),1,decoded.s).rows.area.state,'Manual');
}
assert.equal(B.review(focusPlan.output,1,initial).output,M.pack(base));
for(const codes of [[4,4,1],[40,40,40],[42,42,42]]){
  const mixed=base.slice();
  areaOffsets.forEach((i,k)=>mixed[i]=codes[k]);
  assert.equal(C.decoded(M.seal(mixed),1).s.area,null);
  assert.equal(B.review(M.pack(mixed),1,{...initial,area:4}).rows.area.state,'Manual');
}
for(const k of C.keys){
  const f=C.fields[k];
  for(const o of C.addresses(k)){assert.ok(!offsets.has(o),k);offsets.add(o)}
  if(f.bank)assert.ok(map.some(x=>x.group.endsWith('PP'+f.bank)&&x.offsets[0]===f.offset));
  if(!f.bank)continue;
  const values=Object.keys(f.options).map(Number);
  for(const v of values){
    const b=base.slice();C.put(b,k,{[k]:v});
    assert.equal(C.decoded(M.seal(b),1).s[k],v,k);
    assert.equal(b[f.offset],v&255);
  }
  assert.ok(!C.valid(k,Math.max(...values)+1));
}
for(const n of M.slots){
  const b=C.synthetic(n),{s}=C.decoded(b,n);
  const out=B.review(M.pack(b),n,{...s,ab1:3,drive:3});
  assert.equal(out.rows.drive.state,'Change');assert.deepEqual(out.errors,[]);
  assert.deepEqual(out.changes.filter(([i])=>i>53&&i<4096),[[391,0,1],[397,0,1],[409,0,3],[734,0,1]]);
  assert.equal(B.review(M.pack(b),n,{...s,drive:3}).rows.drive.result,3);
  assert.deepEqual(B.review(w.card[n],n,L.effective(w,w.drafts[n])).errors,[]);
}
for(const format of [0,1,2])for(const other of [0,1,2]){
  const s={...C.defaults,format};s.format=other;
  assert.equal(!!C.locked('raw',s),other===0);
  assert.equal(!!C.locked('quality',s),other===1);
  assert.equal(!!C.locked('effect',s),other!==0);
}
for(const invalid of [{effect:1},{high:17,low:29},{format:0,dr:2},{format:0,effect:10},{p7_1:5}]){
  assert.ok(C.conflicts({...C.defaults,...invalid}).length);
}
assert.ok(C.locked('style',{...C.defaults,pp:1}));assert.ok(C.locked('p1_20',C.defaults));
assert.ok(C.locked('p1_7',C.defaults));assert.equal(C.mp(C.defaults),'24');
assert.equal(C.mp({...C.defaults,crop:0,manualCrop:1,aspect:2}),'8.7');
const d=L.pin(w.revisions[0]);L.edit(w,d,{effect:1,pp:0});d.exception=true;
assert.equal(L.effective(w,d).format,0);
L.edit(w,d,{effect:0});assert.equal(L.effective(w,d).format,2);
const source={...C.defaults,pp:7};
for(const g of C.groups)assert.ok(Object.keys(L.selectedSettings(source,[g])).length);
assert.equal(Object.keys(L.selectedSettings(source,['Picture Profile'],[1,3])).length,76);
assert.equal(Object.keys(L.selectedSettings(C.defaults,['Picture Profile'])).length,1);
assert.equal(Object.keys(L.selectedSettings(source,['Picture Profile'],C.banks)).length,251);
assert.throws(()=>L.subset({pp:null},['pp']));
for(let v=0;v<51;v++)L.action(w,'Test',()=>L.edit(w,w.drafts[2],{p2_10:v-25}));
assert.equal(w.undo.length,50);L.undo(w);assert.equal(w.drafts[2].over.p2_10,24);
L.undo(w,true);L.undo(w);L.action(w,'New',()=>L.edit(w,w.drafts[2],{p2_10:3}));
assert.equal(w.redo.length,0);
console.log(C.keys.length+' settings, all PP choices, dependencies, omissions, preservation and history passed');
