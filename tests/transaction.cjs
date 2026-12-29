const assert=require('node:assert/strict');
const T=require('../app/transaction'),L=require('../app/library'),S=require('../app/storage'),M=require('../app/media'),C=require('../app/settings');
const A=require('../app/columns');
const {copy}=L,{slots,pack,unpack}=M;
function expected(encoded){
  // Independent training oracle for the AWB A3-only change.
  const b=Buffer.from(encoded,'base64');b[409]=3;
  b[53]=b.subarray(54,1112).reduce((sum,n,i)=>sum+n*2**(i%8),0)&255;
  for(let i=0;i<256;i++){
    const values=i<128?b.subarray(i*32,i*32+32):b.subarray(i-128,4096).filter((_,j)=>j%10===0);
    b.writeUInt16LE(values.reduce((s,x)=>s-x,65535),4096+2*i);
  }
  return b.toString('base64');
}
async function sandbox(fault=0){
  const w=L.workspace(),trace=[];
  for(const n of slots){
    const s=C.decoded(unpack(w.card[n]),n).s;
    w.drafts[n]=L.pin(L.save(w,{name:'Test '+n},{...s,ab1:3,drive:3}));
  }
  const before=copy(w.card);
  let persisted;
  const store={
    async commit(data){assert.equal(data.version,persisted?.version||0);data.version++;persisted=copy(data)},
    async read(){return copy(persisted)}
  };
  const reader=T.virtual(w,store,fault,trace);
  w.scan=await M.scan(reader);await store.commit(w);
  return {w,store,reader,before,trace,writes:()=>trace.filter(x=>x.startsWith('write')),permits:()=>trace.filter(x=>x.startsWith('permit'))};
}
(async()=>{
  for(let mask=1;mask<16;mask++){
    const ns=slots.filter(n=>mask&(1<<(n-1)));
    const {w,store,reader,before,writes,permits}=await sandbox();
    const plan=await T.prepare(w,store,reader,ns);
    assert.equal(w.backups.length,1);await S.verifySnapshot(w.backups[0],before);
    assert.equal(permits().length,0);
    await T.run(w,store,reader,plan,true);
    assert.deepEqual(permits(),ns.map(n=>'permit '+n));assert.deepEqual(writes(),ns.map(n=>'write '+n));
    for(const n of slots)assert.equal(w.card[n],ns.includes(n)?expected(before[n]):before[n]);
    const first=ns[0],prior=copy(w.card);
    assert.deepEqual(A.transfer(w,first),{differences:['drive']});
    assert.ok(!A.transfer(w,first).current);
    const restore=await T.prepare(w,store,reader,[first],{source:w.backups[0].id});
    await T.run(w,store,reader,restore,true);
    assert.deepEqual(w.card,{...prior,[first]:before[first]});
    assert.equal(A.transfer(w,first),null);
    await S.verifySnapshot(w.backups[1],prior);
  }
  for(const fault of ['empty','unassigned','invalid','cancel','copied','usb','stale','swapped','permission','damaged','quota','denied','progress','mutated','no-op']){
    const {w,store,reader,permits,writes}=await sandbox();
    if(fault==='invalid')delete w.card[3];
    if(fault==='unassigned')delete w.drafts[1];
    if(fault==='no-op')w.drafts[1].over.ab1=0;
    await store.commit(w);
    if(fault==='quota')store.commit=async()=>{throw Error('Quota')};
    if(fault==='damaged'){
      const read=store.read;
      store.read=async()=>{const a=await read();if(a.backups.length)a.backups[0].items[0].data='';return a};
    }
    await assert.rejects(async()=>{
      const plan=await T.prepare(w,store,reader,fault==='empty'?[]:[1]);
      if(fault==='cancel')T.cancel(plan);
      if(fault==='stale')await store.commit(w);
      if(fault==='swapped'){w.card[2]=w.card[3];await store.commit(w)}
      if(fault==='progress')store.commit=async()=>{throw Error('Interrupted commit')};
      if(fault==='permission')reader.permit=async()=>{throw Error('Access lost')};
      if(fault==='mutated')plan.targets.push(2);
      await T.run(w,store,fault==='copied'?T.virtual(w,store):reader,plan,!['usb','denied'].includes(fault));
    },fault);
    assert.equal(permits().length+writes().length,0,fault);
  }
  for(const fault of ['open','commit','readback','corrupt','unexpected','missing','concurrent','swapped']){
    const {w,store,reader,before,writes}=await sandbox(fault==='readback'?2:0);
    const plan=await T.prepare(w,store,reader,[1,2,4]);
    const write=reader.write;
    reader.write=async(n,b,out)=>{
      if(n===2&&['open','commit'].includes(fault))throw Error(fault);
      await write(n,b,out);
      if(n!==2)return;
      if(fault==='corrupt')w.card[2]=pack(unpack(w.card[2]).fill(0,1024));
      if(fault==='unexpected'){const b=unpack(w.card[2]);b[3000]++;w.card[2]=pack(M.seal(b))}
      if(fault==='missing')delete w.card[2];
      if(fault==='concurrent')w.card[4]=expected(w.card[4]);
      if(fault==='swapped')w.card[1]=before[1];
      await store.commit(w);
    };
    await assert.rejects(T.run(w,store,reader,plan,true));
    const reopened=await store.read(),fresh=T.virtual(reopened,store);
    assert.deepEqual(reopened.recovery.status,{1:'Readback verified',2:'Attempted · unverified',3:'Unselected',4:'Not attempted'});
    assert.throws(()=>T.remove(reopened,[plan.backup]));
    assert.ok(!writes().includes('write 4'));
    const rec=await T.reconcile(reopened,fresh);
    if(fault==='readback'){
      assert.equal(rec.status[2],'Matches plan');assert.deepEqual(rec.retry,[4]);
      reopened.scan=await M.scan(fresh);await store.commit(reopened);
      const retry=await T.prepare(reopened,store,fresh,rec.retry,{retry:true});
      await T.run(reopened,store,fresh,retry,true);assert.equal(reopened.recovery,null);
      T.remove(reopened,[plan.backup]);assert.equal(reopened.backups.length,1);
    }
    if(fault==='open')assert.deepEqual(rec.retry,[2,4]);
    if(['unexpected','missing','corrupt'].includes(fault))assert.deepEqual(rec.retry,[]);
  }
  console.log('15 selections, 15 restores, 15 blocked paths and 8 interruption cases passed');
})().catch(e=>{console.error(e.stack.slice(0,700));process.exitCode=1});
