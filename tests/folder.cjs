'use strict';
const fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
const L=require('../app/library'),S=require('../app/storage'),F=require('../app/folder');
if(!navigator.locks)Object.defineProperty(navigator,'locks',{value:{request:(_,fn)=>fn()}});
(async()=>{
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'workspace-test-')),filePath=name=>path.join(root,name);
  const w=L.workspace(true);
  w.catalog={stars:['factory'],recipes:[]};
  let link=null,permission='granted',opens=0,requests=0,mode='',overlap=false;
  const db={read:async key=>key==='folder'?link:w,setFolder:async next=>{link=next}};
  const manager=F.manager(db,'Demo',()=>{},()=>({overlaps:async()=>overlap}));
  const dir={kind:'directory',name:'Workspaces',
    async *entries(){for(const name of await fs.readdir(root))yield [name,{kind:'file'}]},
    requestPermission(opts){requests++;assert.equal(opts.mode,'readwrite');return permission},
    queryPermission(){return permission},
    async getFileHandle(name,{create}){
      assert.match(name,/^A7III-Demo-[0-9a-f-]{36}\.json$/);
      const dest=filePath(name);
      if(create)await fs.writeFile(dest,'',{flag:'wx'});
      else try{await fs.access(dest)}catch{throw new DOMException('Missing','NotFoundError')}
      return {kind:'file',name,isSameEntry:async other=>mode!=='replaced'&&other.name===name,
        getFile:async()=>new File([await fs.readFile(dest)],name),
        async createWritable(options){
          opens++;assert.equal(options.mode,'exclusive');
          let text;
          return {
            async write(next){if(mode==='full')throw new DOMException('Full','QuotaExceededError');text=next},
            async close(){await fs.writeFile(dest,mode==='damage'?'bad':text)},async abort(){}
          };
        }};
    }};
  const {state}=manager;
  try{
    for(const name of ['PRIVATE','private','SONY','SETTING','DCIM','7M3N','100MSDCF','AVCHD','M4ROOT']){
      await assert.rejects(manager.enable({...dir,name},w),/dedicated/);
    }
    for(const name of ['PRIVATE','DCIM','CAMPRO01.DAT','portrait.JPG','unrelated.json']){
      await assert.rejects(manager.enable({...dir,async *entries(){yield [name,{kind:'file'}]}},w),/empty/);
    }
    overlap=true;await assert.rejects(manager.enable(dir,w),/outside the selected SD card/);overlap=false;
    assert.equal(requests+opens,0);
    permission='denied';await assert.rejects(manager.enable(dir,w),/Allow/);
    assert.deepEqual(await fs.readdir(root),[]);
    permission='granted';
    // Permission can return after the card or destination changed.
    const moved={...dir,requestPermission(){overlap=true;return 'granted'}};
    await assert.rejects(manager.enable(moved,w),/outside the selected SD card/);
    overlap=false;
    await assert.rejects(manager.enable(dir,w,async()=>({
      verify(){throw Error('card changed')}
    })),/card changed/);
    assert.equal(link,null);assert.equal(opens,0);assert.deepEqual(await fs.readdir(root),[]);
    permission='granted';await manager.enable(dir,w);assert.equal(opens,1);
    const dest=filePath(link.name),load=()=>fs.readFile(dest,'utf8'),initial=await load();
    await S.openArchive(JSON.parse(initial));
    await manager.sync(w);assert.equal(opens,1);
    permission='prompt';w.prefs.collapsed=true;w.backups.push(await S.snapshot(w.card,'Test'));
    await manager.sync(w);assert.match(state.error,/Allow/);assert.equal(requests,3);
    assert.equal(await load(),initial);
    permission='granted';await manager.sync(w,true);assert.equal(state.error,'');
    const saved=await load(),restored=await S.openArchive(JSON.parse(saved));
    assert.equal(restored.prefs.collapsed,true);assert.deepEqual(restored.backups,w.backups);
    assert.deepEqual(restored.packages,w.packages);
    w.prefs.collapsed=false;
    await manager.sync({...w,version:9});assert.match(state.error,/another tab/);
    mode='replaced';await manager.sync(w);assert.match(state.error,/outside/);assert.equal(opens,2);
    mode='full';await manager.sync(w);assert.match(state.error,/full/);assert.equal(await load(),saved);
    mode='damage';await manager.sync(w);assert.match(state.error,/verification/);
    mode='';await manager.sync(w);assert.match(state.error,/outside/);assert.equal(await load(),'bad');
    await manager.disconnect();await manager.enable(dir,w);
    assert.equal(await load(),'bad');assert.equal((await fs.readdir(root)).length,2);
    const other=filePath(link.name);
    await fs.unlink(other);await manager.sync(w);assert.match(state.error,/missing/);
    await manager.disconnect();await manager.sync(w);assert.deepEqual(await fs.readdir(root),[path.basename(dest)]);
    await assert.rejects(manager.enable(dir,w,async()=>({
      async verify(){},async bind(){throw Error('card changed after backup')}
    })),/changed after backup/);
    assert.equal(link,null);assert.equal(state.link,null);
    assert.equal(await load(),'bad');
    console.log('Temporary disk JSON export, re-import, camera exclusions, permissions, stale state, failed writes, interference and disconnect passed');
  }finally{
    for(const name of await fs.readdir(root))if(/^A7III-Demo-[0-9a-f-]{36}\.json$/.test(name))await fs.unlink(filePath(name));
    await fs.rmdir(root);
  }
})().catch(e=>{console.error(e);process.exitCode=1});
