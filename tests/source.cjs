'use strict';
const assert=require('node:assert/strict'),M=require('../app/media'),C=require('../app/settings');
const {connect}=require('../app/source');
const {assets}=require('../tools/build-manager.cjs')();
const js=assets['app.js'];
assert.equal(js.match(/showDirectoryPicker\(/g)?.length,1);
assert.ok(js.includes("showDirectoryPicker({mode:'read',id:'sony-private'})"));
assert.doesNotMatch(js,/createWritable|requestPermission|removeEntry|showSaveFilePicker|showOpenFilePicker|navigator\.usb|\.move\(|create:\s*true/);
function card(){
  const seen=[];
  const files=M.slots.map(n=>({name:M.filename(n),kind:'file',bytes:C.synthetic(n),
    isSameEntry(other){return this===other},
    getFile(){return {name:this.name,size:this.bytes.length,arrayBuffer:()=>this.bytes.slice().buffer}}
  }));
  const dirs=M.path.map((name,i)=>({kind:'directory',name,
    getDirectoryHandle(k,opts){assert.equal(k,M.path[i+1]);assert.deepEqual(opts,{create:false});seen.push(k);return dirs[i+1]},
    getFileHandle(k,opts){
      assert.equal(i,3);assert.deepEqual(opts,{create:false});seen.push(k);
      const f=files[M.slots.map(M.filename).indexOf(k)];
      if(!f)throw new DOMException('Not found','NotFoundError');
      return f;
    }
  }));
  return {files,dirs,seen};
}
(async()=>{
  const {files,dirs,seen}=card(),source=await connect(dirs[0]);
  assert.deepEqual(seen,[...M.path.slice(1),...M.slots.map(M.filename)]);
  assert.deepEqual(source.errors,{});assert.equal(source.write,undefined);
  for(const n of M.slots)assert.deepEqual(await source.read(n),C.synthetic(n));
  await assert.rejects(source.read(5));
  files[0].bytes[409]=1;M.seal(files[0].bytes);
  await assert.rejects(source.read(1),/changed/);
  files[1]=card().files[1];await assert.rejects(source.read(2),/changed/);
  for(const name of ['DCIM','private','7M3N','root']){
    const t=card();t.dirs[0].name=name;await assert.rejects(connect(t.dirs[0]));assert.deepEqual(t.seen,[]);
  }
  for(const corrupt of [
    f=>f[1].bytes[53]++,f=>f[1].bytes[4096]++,f=>f[1].name='campro02.dat',f=>f[1].bytes=C.synthetic(3),
    f=>f[1].kind='directory',f=>f[1].isSameEntry=()=>true,f=>f[1].bytes=f[1].bytes.slice(1),
    f=>f[1].getFile=()=>{throw new DOMException('No permission','NotAllowedError')},f=>delete f[1]
  ]){
    const t=card();corrupt(t.files);
    const selected=await connect(t.dirs[0]);
    assert.deepEqual(Object.keys(selected.errors),['2']);
    await assert.rejects(selected.read(2));assert.deepEqual(await selected.read(4),C.synthetic(4));
  }
  console.log('PRIVATE folder allowlist, four guarded reads, stale handles, corruption and no physical writer passed');
})().catch(e=>{console.error(e);process.exitCode=1});
