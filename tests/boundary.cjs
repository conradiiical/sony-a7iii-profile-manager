const assert=require('node:assert/strict');
const {slots,path,fixture,validate,scan,filename}=require('../app/media');
const {physicalReader,qualificationHarness}=require('../app/candidate');
function tree(){
  let opens=0,requests=0;
  const files=slots.map(n=>({name:filename(n),kind:'file',bytes:fixture(n),
    isSameEntry(other){return other===this},
    getFile(){const b=this.bytes.slice();return {name:this.name,size:b.length,arrayBuffer:()=>b.buffer}},
    queryPermission(){return 'granted'},
    requestPermission(){requests++;return 'granted'},
    createWritable(){opens++;return {write:b=>this.bytes=b,close(){}}}
  }));
  const dirs=path.map((name,i)=>({kind:'directory',name,queryPermission:()=>'prompt',
    getDirectoryHandle(request,opts){assert.equal(request,path[i+1]);assert.equal(opts.create,false);return dirs[i+1]},
    getFileHandle(request,opts){assert.equal(opts.create,false);return files.find(f=>f.name===request)}
  }));
  return {files,dirs,get opens(){return opens},get requests(){return requests}};
}
(async()=>{
  assert.throws(physicalReader);
  const qualified={synthetic:true,exclusive:true,offDevice:true,fileScope:true};
  for(const mutate of [
    t=>t.dirs[0].name='DCIM',t=>t.dirs[2].name='setting',t=>t.dirs[3].queryPermission=()=>'granted',
    t=>t.files.pop(),t=>t.files[3].name='campro04.dat',t=>t.files[1].kind='directory',
    t=>t.files[1].isSameEntry=()=>true,t=>t.files[2].bytes=fixture(1),t=>t.files[0].bytes[51]++,
    t=>t.files[0].bytes=new Uint8Array(4608).fill(255),t=>t.files[0].bytes=fixture(1).slice(1)
  ]){
    const t=tree();mutate(t);
    await assert.rejects(async()=>{
      const reader=await qualificationHarness(t.dirs[0],()=>null,qualified);
      for(const n of slots)await reader.read(n);
    });assert.equal(t.opens+t.requests,0);
  }
  const t=tree(),other=tree();
  for(const [pick,q] of [[()=>other.files[3],qualified],[()=>t.files[3],{}]]){
    const r=await qualificationHarness(t.dirs[0],pick,q);
    await assert.rejects(r.permit(4));assert.equal(t.opens+t.requests,0);
  }
  const r=await qualificationHarness(t.dirs[0],()=>t.files[3],qualified);
  assert.deepEqual((await scan(r)).errors,{});
  await assert.rejects(r.write(4,fixture(4),fixture(4)));
  await r.permit(4);
  await r.write(4,fixture(4),fixture(4));assert.equal(t.opens,1);
  for(const n of slots)validate(t.files[n-1].bytes,n);
  console.log('Synthetic handle boundary passed');
})().catch(e=>{console.error(e);process.exitCode=1});
module.exports={tree};
