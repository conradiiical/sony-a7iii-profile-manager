'use strict';
const assert=require('node:assert/strict');
const {PathMismatch,repair,checkSample}=require('../app/private-path');
const {scopedPicker}=require('../app/qualified-picker');
const {tree}=require('./memory-tree.cjs');
const M=require('../app/media');
const queryPermission=o=>o.mode==='read'?'granted':'prompt';
function fixture(reverse=false){
  const upper=tree(),lower=tree(),paths=new Map(),roots=new Map();
  const parent={kind:'directory',queryPermission,names:['DCIM','PRIVATE','MISC'],
    resolve:h=>paths.get(h)||null,keys(){return this.names.values()},
    getDirectoryHandle(k,opts){
      assert.deepEqual(opts,{create:false});
      assert.ok(['PRIVATE','private'].includes(k));
      return roots.get(k);
    }};
  for(const t of [upper,lower]){
    const root=t.dirs[0],name=t===upper?'PRIVATE':'private';
    roots.set(name,root);paths.set(root,[name]);
    Object.assign(root,{name,queryPermission,isSameEntry:h=>h===root,
      resolve:h=>paths.get(h)?.[0]===name?paths.get(h).slice(1):null});
    t.root=root;
    t.pick=n=>{
      const file=t.picker(n);
      paths.set(file,[name,...M.path.slice(1),file.name]);
      return file;
    };
  }
  return {parent,roots,paths,a:reverse?lower:upper,b:reverse?upper:lower};
}
(async()=>{
  for(const reverse of [false,true]){
    const {a,b,parent}=fixture(reverse);
    parent.names[1]=a.root.name;
    const reconnect=await repair(parent,new PathMismatch(a.root,b.root));
    assert.equal(reconnect.root,a.root);
    await reconnect.verify(b.root);
    await assert.rejects(reconnect.verify(fixture(reverse).b.root));
    for(const n of M.slots){
      const file=b.pick(n);
      const picker=scopedPicker((k,o)=>{
        if(k==='directory')return a.root;
        assert.equal(o.startIn,a.dirs[3]);return [file];
      });
      await picker.select();
      const error=await picker.pick(n).catch(e=>e);
      assert.ok(error instanceof PathMismatch);
      const matched=await repair(parent,error);
      assert.equal(matched.root,b.root);await matched.verify(a.root);
      await checkSample(matched.root,b.pick(n),n);
      await assert.rejects(checkSample(matched.root,a.pick(n),n));
      const picks=[a.pick(n),b.pick(n),a.pick(n),fixture().a.pick(n)];
      const retries=scopedPicker(k=>k==='directory'?matched.root:[picks.shift()],matched);
      await retries.select();
      for(const t of [a,b,a]){
        const fresh=await retries.pick(n);
        assert.ok(t.files[n-1].isSameEntry(fresh));
        if(t===a)assert.ok((await matched.reference(fresh,n)).isSameEntry(fresh));
      }
      await assert.rejects(retries.pick(n));
      await assert.rejects(matched.reference(a.pick(n),n%4+1));
    }
    assert.deepEqual([...a.events,...b.events],[]);
  }
  for(const mutate of [
    t=>t.parent.names.push('private'),t=>t.parent.names=['Private'],t=>t.parent.names=[],
    t=>t.parent.queryPermission=()=> 'granted',t=>t.b.root.queryPermission=()=> 'prompt',
    t=>t.b.dirs[1].name='sony',t=>t.a.files[0].permission='granted',
    t=>t.b.files[1].bytes[409]++,t=>{t.b.files[3].bytes[409]++;M.seal(t.b.files[3].bytes)},
    t=>t.paths.set(t.a.root,['OTHER','PRIVATE']),t=>t.paths.delete(t.b.root),
    t=>t.roots.set('private',fixture().b.root),t=>t.b.root.isSameEntry=()=>false
  ]){
    const t=fixture(),error=new PathMismatch(t.a.root,t.b.root);
    const match=await repair(t.parent,error);
    mutate(t);
    await assert.rejects(match.verify(t.b.root));
    await assert.rejects(match.reference(t.b.pick(1),1));
    await assert.rejects(repair(t.parent,error));
    assert.deepEqual([...t.a.events,...t.b.events],[]);
  }
  const {parent,a,b,paths}=fixture();
  for(const file of [fixture().b.pick(1),a.pick(1),b.pick(2),b.pick(1)]){
    if(paths.get(file)?.[0]==='private'&&file.name===M.filename(1))paths.get(file)[1]='sony';
    await assert.rejects(repair(parent,new PathMismatch(a.root,file,1)));
  }
  const clone=fixture().b.pick(1);
  paths.set(clone,['private',...M.path.slice(1),clone.name]);
  await assert.rejects(repair(parent,new PathMismatch(a.root,clone,1)));
  parent.keys=()=>assert.fail('Unrelated parent must not be listed');
  parent.resolve=()=>null;
  await assert.rejects(repair(parent,new PathMismatch(a.root,b.root)),/Could not verify/);
  console.log('Both PRIVATE spellings, four picker paths, paired reconnect, decoys and changing access passed');
})().catch(e=>{console.error(e);process.exitCode=1});
