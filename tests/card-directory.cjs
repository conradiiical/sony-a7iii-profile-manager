'use strict';
const assert=require('node:assert/strict'),{tree}=require('./memory-tree.cjs');
const {directory,requestEdit,EditDeclined}=require('../app/card-directory'),M=require('../app/media');
function fixture(lower){
  const {dirs,files}=tree();
  if(lower)dirs[0].name='private';
  dirs.unshift({name:'Untitled',kind:'directory'});
  for(const h of [...dirs,...files]){
    h.queryPermission=()=> 'granted';
    h.isSameEntry=x=>x===h;
  }
  for(const [i,d] of dirs.entries()){
    d.keys=()=>['DCIM','other',dirs[i+1]?.name].filter(Boolean).values();
    d.getDirectoryHandle=(name,opts)=>{
      assert.deepEqual(opts,{create:false});assert.equal(name,dirs[i+1].name);return dirs[i+1];
    };
    d.resolve=x=>dirs.includes(x)?dirs.slice(i+1,dirs.indexOf(x)+1).map(f=>f.name):
      files.includes(x)?[...dirs.slice(i+1).map(f=>f.name),x.name]:null;
  }
  return {dirs,files};
}
(async()=>{
  {
    const {dirs,files}=fixture(true),root=dirs[0];
    let permission='prompt',requests=0;
    for(const h of [...dirs,...files])h.queryPermission=({mode})=>mode==='read'?'granted':permission;
    root.requestPermission=async o=>{assert.equal(o.mode,'readwrite');requests++;return 'denied'};
    const scope=await directory(root);
    assert.deepEqual(await scope.files(),files);
    await assert.rejects(scope.files(true),/access changed/);
    assert.equal(requests,0);
    await assert.rejects(requestEdit(root),EditDeclined);
    root.requestPermission=async()=>{throw new DOMException('Cancelled','AbortError')};
    await assert.rejects(requestEdit(root),EditDeclined);
    assert.deepEqual(await scope.files(),files);
    permission='granted';
    await requestEdit(root);
    assert.equal(requests,1);
    assert.deepEqual(await scope.files(true),files);
    files[2].queryPermission=({mode})=>mode==='read'?'granted':'denied';
    await assert.rejects(scope.files(true),/access changed/);
    assert.deepEqual(await scope.files(),files);
  }
  for(const lower of [false,true]){
    const {dirs,files}=fixture(lower);
    for(const root of dirs){
      const scope=await directory(root);
      assert.deepEqual(await scope.files(),files);
      await scope.paired({memory:dirs.at(-1)});
      await assert.rejects(scope.paired({memory:fixture(lower).dirs.at(-1)}));
      await assert.rejects(scope.missing(),/still accessible/);
    }
    const scope=await directory(dirs[0]);
    await scope.paired({root:dirs[1]});
    dirs[0].keys=()=>['PRIVATE','private'].values();
    await assert.rejects(scope.files(),/Multiple/);
  }
  for(const mutate of [
    (d,f)=>f[0].name='photo.jpg',(d,f)=>f[2].queryPermission=()=> 'prompt',
    d=>d[1].queryPermission=()=> 'denied',d=>d[0].resolve=()=>null,
    d=>d[3].keys=()=>[].values(),d=>d[4].isSameEntry=()=>false,
    (d,f)=>f[0].isSameEntry=()=>true
  ]){
    const {dirs,files}=fixture(false),scope=await directory(dirs[0]);
    mutate(dirs,files);
    await assert.rejects(scope.files());
  }
  await assert.rejects(directory({kind:'directory',name:'DCIM'}),/Select/);
  assert.equal(M.slots.length,4);
  console.log('Directory trial passed all entry levels, both spellings, lost grants, aliases, decoys and changed paths.');
})().catch(e=>{console.error(e);process.exitCode=1});
