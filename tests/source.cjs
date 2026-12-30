'use strict';
const assert=require('node:assert/strict'),M=require('../app/media'),C=require('../app/settings');
const {connect}=require('../app/source');
const {assets}=require('../tools/build-manager.cjs')();
const js=assets['app.js'];
const lab=require('../tools/build-manager.cjs')(false,true).assets['app.js'];
assert.doesNotMatch(js,/qualificationHarness|Simulated SD|Demo mode|scanDemo|simulate install|T\.virtual|w\.card=|writeColumn|requestPermission\(\{mode:'readwrite'/i);
assert.match(lab,/Simulated SD card/);
assert.doesNotMatch(lab,/qualificationHarness|physicalReader/);
assert.ok(!js.includes(require('node:fs').readFileSync(__dirname+'/../app/transaction.js','utf8')));
for(const n of M.slots)assert.throws(()=>M.original(C.synthetic(n),n),/Training/);

// The compiled app has one isolated JSON backup writer. Keep every other writer out.
const folder=require('node:fs').readFileSync(__dirname+'/../app/folder.js','utf8');
assert.ok(js.includes(folder));
const outside=js.replace(folder,'');
assert.equal(outside.match(/showDirectoryPicker\(/g)?.length,1);
assert.ok(outside.includes("showDirectoryPicker({mode:'read',id:'sony-private'})"));
assert.doesNotMatch(outside,/createWritable|requestPermission|create:\s*true/);
assert.doesNotMatch(js,/removeEntry|showSaveFilePicker|showOpenFilePicker|navigator\.usb|\.move\(|\.remove\(\{recursive/);
for(const call of ['showDirectoryPicker','createWritable','requestPermission','create:true'])assert.equal(folder.split(call).length,2);
assert.ok(folder.includes("showDirectoryPicker({mode:'read',id:'a7iii-backups',startIn:'documents'})"));
assert.ok(folder.includes("file.createWritable({mode:'exclusive'})"));
assert.ok(folder.includes("dir.getFileHandle(name,{create:true})"));
assert.doesNotMatch(folder,/getDirectoryHandle|\.DAT|\.write\((?!text\))/i);
function card(){
  const seen=[];
  const files=M.slots.map(n=>({name:M.filename(n),kind:'file',bytes:C.synthetic(n),
    isSameEntry(other){return this===other},
    getFile(){return {name:this.name,lastModified:this.modified,size:this.bytes.length,arrayBuffer:()=>this.bytes.slice().buffer}}
  }));
  const dirs=M.path.map((name,i)=>({kind:'directory',name,queryPermission:()=> 'prompt',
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
  const touched=card();
  touched.files[2].modified=100;
  const unchangedBytes=await connect(touched.dirs[0]);
  touched.files[2].modified=102;
  await assert.rejects(unchangedBytes.read(3),{name:'MemoryConflict',slot:3});
  const lower=card();lower.dirs[0].name='private';
  const observed=await connect(lower.dirs[0]);
  assert.deepEqual(observed.errors,{});
  assert.deepEqual(lower.seen,[...M.path.slice(1),...M.slots.map(M.filename)]);
  for(const n of M.slots)assert.deepEqual(await observed.read(n),C.synthetic(n));
  for(const i of [1,2,3]){
    const t=card();t.dirs[0].name='private';t.dirs[i].name=M.path[i].toLowerCase();
    await assert.rejects(connect(t.dirs[0]),/Expected/);
    assert.deepEqual(t.seen,M.path.slice(1,i+1));
  }
  for(const name of ['DCIM','dcim','100MSDCF','AVCHD','M4ROOT','private/','..','']){
    const t=card();t.dirs[0].name=name;await assert.rejects(connect(t.dirs[0]));assert.deepEqual(t.seen,[]);
  }
  for(const i of [0,1,2,3]){
    for(const lower of [false,true]){
      const t=card(),root=t.dirs[i];if(lower)root.name=root.name.toLowerCase();
      const connected=await connect(root);
      assert.equal(connected.location,M.path.slice(i).join('/'));
      assert.deepEqual(t.seen,[...M.path.slice(i+1),...M.slots.map(M.filename)]);
      await connected.read(4);
      root.queryPermission=()=> 'granted';
      await assert.rejects(connected.read(4),/existing write/);
    }
  }
  for(const name of ['Untitled','FAMILY SD','α7']){
    const t=card(),requests=[];
    const volume={name,kind:'directory',queryPermission:()=> 'prompt',resolve:d=>d===t.dirs[3]?M.path:null,
      getDirectoryHandle(k,o){requests.push(k);assert.deepEqual(o,{create:false});return t.dirs[0]}};
    const connected=await connect(volume);
    assert.equal(connected.location,[name,...M.path].join('/'));
    assert.deepEqual(requests,['PRIVATE']);
    assert.equal(await connected.overlaps(t.dirs[3]),true);
    assert.equal(await connected.overlaps({resolve:()=>null}),false);
    await connected.read(4);
    assert.deepEqual(requests,['PRIVATE','PRIVATE']);
    t.dirs[3]={...t.dirs[3],isSameEntry:()=>false};
    await assert.rejects(connected.read(4),/Folder changed/);
  }
  for(const fault of ['lower','NotFoundError','NotAllowedError','NotReadableError']){
    const t=card(),requests=[];
    t.dirs[0].name='private';
    const volume={name:'SD',kind:'directory',queryPermission:()=> 'prompt',
      getDirectoryHandle(k,o){
        requests.push(k);assert.deepEqual(o,{create:false});
        if(k==='PRIVATE'&&fault!=='lower')throw new DOMException('Stop',fault);
        return t.dirs[0];
      }};
    if(fault==='lower'||fault==='NotFoundError')assert.deepEqual((await connect(volume)).errors,{});
    else await assert.rejects(connect(volume),{name:fault});
    assert.deepEqual(requests,fault==='NotFoundError'?['PRIVATE','private']:['PRIVATE']);
  }
  for(const name of ['Private','private-copy','ROOT','Pictures']){
    const requested=[];
    await assert.rejects(connect({kind:'directory',name,queryPermission:()=> 'prompt',
      getDirectoryHandle(k,o){requested.push(k);assert.equal(o.create,false);throw Error('Missing PRIVATE')}}),/Missing PRIVATE/);
    assert.deepEqual(requested,['PRIVATE']);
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
  console.log('PRIVATE folder allowlist, four guarded reads, stale handles, corruption and isolated workspace JSON writer passed');
})().catch(e=>{console.error(e);process.exitCode=1});
