'use strict';
// No input paths. All names and contents are generated inside a new temporary directory.
const fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
const M=require('../app/media'),S=require('../app/storage'),L=require('../app/library'),C=require('../app/settings');
const {qualificationHarness}=require('../app/candidate');
(async()=>{
  const temp=await fs.mkdtemp(path.join(os.tmpdir(),'manager-qualification-'));
  const root=path.join(temp,'fixture'),vault=path.join(temp,'independent');
  const target=n=>path.join(root,M.filename(n));
  const sentinels=['notes.txt','unused.DAT','CAMPRO04.DAT.crswap','photo-decoy.bin'];
  const w=L.workspace(),before={},trace=[];
  let saved,independent,at=0;
  try{
    await fs.mkdir(root);await fs.mkdir(vault);
    for(const name of sentinels)await fs.writeFile(path.join(root,name),'Keep '+name,{flag:'wx'});
    for(const n of M.slots){
      const b=C.synthetic(n);b.fill(0,3900,3916);b[3820]=n;M.seal(b);
      await fs.writeFile(target(n),b,{flag:'wx'});
      before[n]=M.pack(b);
      const s=C.decoded(b,n).s;
      w.drafts[n]={local:{...s,ab1:3},over:{},rid:null,exception:false};
    }
    const store={
      read:async()=>L.copy(saved),stage:S.verifySnapshot,
      async commit(data){
        assert.equal(data.version,saved?.version||0);
        data.version++;saved=L.copy(data);
        independent=path.join(vault,'verified-'+(++at)+'.json');
        await fs.writeFile(independent,JSON.stringify(await S.archive(saved)),{flag:'wx'});
      }
    };
    await store.commit(w);
    const observer={
      synthetic:true,offDevice:()=>!vault.startsWith(root),exclusive:()=>true,fileScope:()=>true,
      async sentinels(){
        for(const name of sentinels)assert.equal(await fs.readFile(path.join(root,name),'utf8'),'Keep '+name);
        return (await fs.readdir(root)).length===sentinels.length+4;
      },
      async verifiedCopy(id,files){
        const a=await S.openArchive(JSON.parse(await fs.readFile(independent,'utf8')));
        await S.verifySnapshot(a.backups.find(b=>b.id===id),files);
        return true;
      }
    };
    const files=M.slots.map(n=>({
      name:M.filename(n),kind:'file',permission:'prompt',isSameEntry(other){return other===this||other?.entry===this},
      async getFile(){
        const b=new Uint8Array(await fs.readFile(target(n)));
        return {name:this.name,size:b.length,arrayBuffer:()=>b.buffer};
      },
      queryPermission(){return this.permission},
      requestPermission(){trace.push('grant '+n);return this.permission='granted'},
      createWritable({mode,keepExistingData}){
        assert.equal(n,4);assert.equal(mode,'exclusive');assert.ok(keepExistingData);
        let pending;
        return {write(bytes){pending=bytes.slice()},abort(){pending=null},
          async close(){
            const f=await fs.open(target(n),'r+');
            try{
              assert.equal((await f.stat()).size,4608);
              await f.writeFile(pending);await f.sync();trace.push('commit '+n);
            }finally{await f.close()}
          }};
      }
    }));
    const directories=M.path.map((name,i)=>({name,kind:'directory',queryPermission:()=>'prompt',
      getDirectoryHandle:k=>directories[i+1].name===k?directories[i+1]:null,
      getFileHandle:k=>files.find(f=>f.name===k)}));
    directories[0].name='private';
    const pick=n=>({...files[n-1],entry:files[n-1]});
    const engine=await qualificationHarness(directories[0],pick,observer);
    const review=await engine.prepare(w,store,[4]);
    assert.deepEqual(trace,[]);assert.deepEqual(review.plans[4].changes.filter(([i])=>i<4096).map(c=>c[0]),[53,409]);
    await engine.run(w,store,review,true);
    for(const n of M.slots)assert.equal(M.pack(await fs.readFile(target(n))),n===4?review.plans[4].output:before[n]);
    const rollback=await engine.prepare(w,store,[4],{restore:review.backup});
    assert.notEqual(rollback.backup,review.backup);
    await engine.run(w,store,rollback,true);
    for(const n of M.slots)assert.equal(M.pack(await fs.readFile(target(n))),before[n]);
    assert.ok(files.every(f=>f.permission==='prompt'));
    assert.deepEqual(trace,['grant 4','commit 4','grant 4','commit 4']);
    assert.ok(await observer.sentinels());
    console.log('Disposable local files passed M4-only install, fresh backup, exact restore, independent archive readback and sentinel checks');
  }finally{await fs.rm(temp,{recursive:true,force:true})}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
