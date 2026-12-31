'use strict';
// Only the isolated M4 test build loads this module. The fixture owns all handles.
const M=require('./media'),L=require('./library'),C=require('./settings'),Card=require('./card');
const {check,slots,digest,pack,unpack}=M,{copy}=L;
const {resolveFour,bytes,persist,conclude,verifiedState}=require('./write-checks');
const access={mode:'readwrite'};
const roots=new WeakMap(),used=new WeakSet();
const rig=require('./rig');
async function select(){
  const root=await rig.select();
  const source=await require('./source').connect(root);
  roots.set(source,root);
  return source;
}
// Reconstruct the only allowed output from the destination. Never accept arbitrary plan bytes.
function eligible(reader,plan){
  const p=plan.plans[4];
  if(!roots.has(reader)||!plan.backup||plan.restore||plan.kind!=='Install'||
    !L.same(plan.targets,[4])||!L.same(plan.changed,[4])||p.errors.length||p.included.length)return false;
  const original=unpack(plan.files[4]),s=C.decoded(original,4).s;
  if(!s||!L.same(reader.loaded[4],s)||s.wb!==1||s.ab1!==3||s.gm1!==0||s.pp!==0||s.effect!==0)return false;
  const row=p.rows.gm1;
  if(row.state!=='Change'||row.grade!=='Tested'||row.request!==2||
    Object.entries(p.rows).some(([k,r])=>k!=='gm1'&&r.request!==r.old))return false;
  if(original[439]!==0)return false;
  original[439]=2;
  return pack(M.seal(original))===p.output;
}
async function prepare(w,store,reader,plan){
  check(eligible(reader,plan),'Only the M4 Auto WB test is allowed.');
  const root=roots.get(reader),handles=await resolveFour(root),p=plan.plans[4];
  const fingerprint=await digest(plan);
  const expected=copy(plan.files),out=unpack(p.output);
  M.original(out,4);
  check(await digest(out)===p.sha256,'Output changed.');
  let selected,stage='review';
  function advance(from,to){
    check(stage===from,'Start a new review.');
    stage=to;
  }
  async function verify(step,permission,after=false){
    check(fingerprint===await digest(plan)&&(!w.cardOperation?w.version===plan.version:
      w.cardOperation.backup===plan.backup&&w.version===plan.version+1),'Review changed.');
    await Card.originalBackup(w,plan.backup,plan.files);
    await rig.checkpoint(step,copy(plan.files),p.output);
    const resolved=await resolveFour(root);
    for(const n of slots){
      if(!await handles[n-1].isSameEntry(resolved[n-1]))throw new M.MemoryConflict(n);
    }
    if(permission){
      check(selected&&!resolved.includes(selected)&&!handles.includes(selected)&&
        selected.kind==='file'&&selected.name===M.filename(4)&&await resolved[3].isSameEntry(selected),
        'Choose the existing CAMPRO04.DAT from this memory folder.');
      check(await selected.queryPermission(access)===permission,'File permission changed.');
    }
    // The original session detects even timestamp-only changes. Reopen after replacement.
    const fresh=after?await require('./source').connect(root):reader;
    await Card.current(w,store,fresh,expected);
    if(permission&&pack(await bytes(selected,4))!==expected[4])throw new M.MemoryConflict(4);
  }
  await verify('review');
  return {
    async pick(){
      advance('review','picking');
      selected=await rig.pick();
      check(selected&&!used.has(selected),'Select M4 again.');
      used.add(selected);
      await verify('picked','prompt');
      stage='picked';
    },
    async grant(){
      advance('picked','granting');
      await verify('permission','prompt');
      check(await selected.requestPermission(access)==='granted','Permission denied.');
      await verify('granted','granted');
      stage='granted';
    },
    async commit(confirmed){
      advance('granted','consumed');
      check(confirmed===true&&!w.cardOperation&&!w.recovery,'New confirmation required.');
      await verify('confirmed','granted');
      const next=copy(w);
      const data={id:L.id(),date:L.now(),backup:plan.backup,outputs:{4:p.output},
        status:{1:'Unselected',2:'Unselected',3:'Unselected',4:'Attempted · unverified'}};
      next.cardOperation={...data,hash:await digest(data)};
      await persist(w,store,next);
      await verify('before','granted');
      const stream=await selected.createWritable({keepExistingData:true,mode:'exclusive'});
      try{
        await verify('opened','granted');
        await stream.write(out);
        await verify('staged','granted');
        await stream.close();
      }catch(e){try{await stream.abort()}catch{}throw e}
      expected[4]=p.output;
      await verify('committed','granted',true);
      await verify('complete','granted',true);
      const done=copy(w);
      done.cardOperation.status[4]='Readback verified';
      const {hash,...receipt}=done.cardOperation;
      done.cardOperation.hash=await digest(receipt);
      await conclude(done,store,'Verified');
      Object.assign(w,done);
    }
  };
}
async function inspectRecovery(w,store,reader){
  await verifiedState(w,store);
  const {hash,...data}=w.cardOperation;
  check(hash===await digest(data)&&roots.has(reader),'Check the original workspace and source.');
  const b=await Card.originalBackup(w,data.backup);
  const files=await Card.inspect(reader);
  const observed=slots.map(n=>{
    const prior=b.items.find(i=>i.slot===n).data;
    return files[n]===prior?'Original':n===4&&files[n]===data.outputs[4]?'Matches plan':'Unexpected';
  });
  return {hash,observed};
}
async function acknowledge(w,store,reader,review){
  check(!review.observed.includes('Unexpected')&&L.same(review,await inspectRecovery(w,store,reader)),
    'Unresolved changes. Reconnect and review again.');
  await conclude(w,store,'Reviewed · '+review.observed[3]);
}
module.exports={select,eligible,prepare,inspectRecovery,acknowledge};
