'use strict';
const assert=require('node:assert/strict'),M=require('../app/media');
const {review}=require('../app/initialize-missing'),{sample}=require('./memory-tree.cjs');
function fixture(){
  const log=[],flags={};
  function dir(name,parent){
    const entries=new Map();
    const d={kind:'directory',name,parent,entries,keys:()=>entries.keys(),queryPermission:()=>flags.denied?'denied':'granted',
      resolve(h){const parts=[];while(h&&h!==d){parts.unshift(h.name);h=h.parent}return h?parts:null},
      isSameEntry:h=>h===d,
      getDirectoryHandle(key,opts){assert.deepEqual(opts,{create:false});return entries.get(key)},
      getFileHandle(key,opts){
        if(opts.create){
          assert.equal(d,leaf);assert.ok(M.slots.slice(1).map(M.filename).includes(key));
          log.push('create '+key);if(flags.race)file(d,key,sample(2));
          if(!entries.has(key))file(d,key,new Uint8Array());
        }
        if(!entries.has(key))throw new DOMException('Missing','NotFoundError');
        return entries.get(key);
      }};
    parent?.entries.set(name,d);return d;
  }
  function file(parent,name,data){
    const h={name,kind:'file',parent,data,queryPermission:()=>flags.denied?'denied':'granted',isSameEntry:x=>x===h,
      getFile:()=>({name,size:h.data.length,lastModified:1,arrayBuffer:()=>h.data.slice().buffer}),
      createWritable(opts){
        assert.deepEqual(opts,{mode:'exclusive',keepExistingData:true});
        assert.equal(parent,leaf);assert.notEqual(name,M.filename(1));log.push('stream '+name);
        let staged;
        return {write(b){staged=b.slice();flags.onwrite?.(h)},abort(){log.push('abort')},
          close(){h.data=staged;log.push('close '+name);flags.onclose?.(h)}};
      }};
    parent.entries.set(name,h);return h;
  }
  const root=dir('Untitled'),backup=dir('Mac'),leaf=M.path.reduce((p,k)=>dir(k,p),root);
  const one=file(leaf,M.filename(1),sample(1));
  for(const n of M.slots)file(backup,M.filename(n),sample(n));
  const prepare=async()=>review(root,backup,await Promise.all(M.slots.map(n=>M.digest(sample(n)))),async()=>assert.ok(!flags.expired));
  return {root,leaf,backup,one,log,flags,prepare,file};
}
(async()=>{
  for(const fault of ['existing','alias','wrong source','marker','wrong slot','denied','extra']){
    const {root,leaf,backup,one,file,flags,prepare,log}=fixture();
    if(fault==='existing')file(leaf,M.filename(4),sample(4));
    if(fault==='alias')file(leaf,M.filename(2).toLowerCase(),sample(2));
    if(fault==='wrong source')backup.entries.get(M.filename(3)).data[53]++;
    if(fault==='marker')file(root,'PROFILE-MANAGER.TXT',sample(1));
    if(fault==='wrong slot')one.data=sample(2);
    if(fault==='denied')flags.denied=true;
    if(fault==='extra')file(leaf,'other',sample(4));
    await assert.rejects(prepare);assert.deepEqual(log,[]);
  }
  for(const fault of ['cancel','no consent','expired','new M3','M1 changed','backup','race','full','disconnect','readback','success']){
    const {leaf,backup,one,file,log,flags,prepare}=fixture(),p=await prepare();
    assert.deepEqual(log,[]);
    if(fault==='cancel')p.cancel();
    if(fault==='expired')flags.expired=true;
    if(fault==='new M3')file(leaf,M.filename(3),sample(3));
    if(fault==='M1 changed')one.data[401]++;
    if(fault==='backup')backup.entries.get(M.filename(4)).data[53]++;
    if(fault==='race')flags.race=true;
    if(fault==='full')flags.onwrite=()=>{throw Error('Disk full')};
    if(fault==='disconnect')flags.onwrite=()=>{flags.denied=true};
    if(fault==='readback')flags.onclose=h=>h.data[53]++;
    if(fault==='success'){
      assert.deepEqual(await p.initializeMissing(true),[2,3,4]);
      for(const n of M.slots)assert.deepEqual(leaf.entries.get(M.filename(n)).data,sample(n));
      await assert.rejects(()=>p.initializeMissing(true));
    }else{
      await assert.rejects(()=>p.initializeMissing(fault!=='no consent'));
      if(['full','disconnect'].includes(fault))assert.equal(log.at(-1),'abort');
      else if(fault==='race')assert.deepEqual(log,['create CAMPRO02.DAT']);
      else if(fault==='readback')assert.equal(log.at(-1),'close CAMPRO02.DAT');
      else assert.deepEqual(log,[]);
      assert.ok(!leaf.entries.has(M.filename(4)));
    }
    if(fault!=='M1 changed')assert.deepEqual(one.data,sample(1));
  }
  for(const build of [require('../tools/build-manager.cjs'),require('../tools/build-manager.cjs').personal,require('../tools/build-manager.cjs').directoryTrial]){
    assert.doesNotMatch(build().assets['app.js'],/initializeMissing|round-j-backup/);
  }
  console.log('Round J partial-card checks, cancellation, conflicts, abort, readback and isolation passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
