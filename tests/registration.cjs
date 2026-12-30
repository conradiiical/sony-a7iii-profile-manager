'use strict';
const assert=require('node:assert/strict'),Marker=require('../app/marker'),R=require('../app/registry');
const S=require('../app/storage'),L=require('../app/library'),M=require('../app/media');
const {sample}=require('./memory-tree.cjs');
const name='PROFILE-MANAGER.TXT';
function folder(files={}){
  const state={files:{...files},creates:0,opens:0,commits:0};
  const h={name,kind:'file',isSameEntry:f=>h===f,getFile:()=>Object.assign(new Blob([state.files[name]]),{name}),
    createWritable(opts){
      state.opens++;assert.deepEqual(opts,{mode:'exclusive',keepExistingData:true});
      let data;
      return {write:t=>data=t,close(){state.commits++;state.files[name]=data},abort(){}};
    }};
  const root={keys:()=>Object.keys(state.files).values(),resolve:entry=>entry===h?[name]:null,
    getFileHandle(key,opts){
      assert.equal(key,name);
      if(opts.create){state.creates++;state.files[name]??=''}
      if(!Object.hasOwn(state.files,name))throw new DOMException('missing','NotFoundError');
      return h;
    }};
  return {root,state};
}
(async()=>{
  const ok=async()=>{},id=crypto.randomUUID(),text=Marker.encode(id);
  const {root,state}=folder({'photo.JPG':'decoy'});
  assert.equal(await Marker.read(root),null);
  const key=await Marker.create(root,ok);
  assert.equal(await Marker.read(root),key);
  assert.equal(state.files['photo.JPG'],'decoy');
  assert.equal(state.commits,1);
  for(const files of [{[name]:''},{[name]:'existing'},{[name]:text},{[name]:'a'.repeat(8192)},
    {[name.toLowerCase()]:text},{[name]:text,[name.toLowerCase()]:text},{[name]:text.replace('version 1','version 2')},
    {[name]:text.replace(id,'x'.repeat(36))}]){
    const f=folder(files);
    if(files[name]!==text||Object.keys(files).length>1)await assert.rejects(Marker.read(f.root));
    await assert.rejects(Marker.create(f.root,ok));assert.equal(f.state.opens,0);
    assert.deepEqual(f.state.files,files);
  }
  for(const failAt of [1,2,3]){
    const f=folder();let count=0;
    await assert.rejects(Marker.create(f.root,async()=>{if(++count===failAt)throw Error('unavailable')}),/unavailable/);
    assert.equal(f.state.creates,failAt===1?0:1);
    assert.equal(f.state.commits,failAt===3?1:0);
    if(failAt>1)await assert.rejects(Marker.create(f.root,ok));
  }
  const conflict=folder();
  await assert.rejects(Marker.create(conflict.root,async()=>{
    if(conflict.state.opens)conflict.state.files[name]='external';
  }));
  assert.equal(conflict.state.files[name],'external');assert.equal(conflict.state.commits,0);
  const w=L.workspace(),files=Object.fromEntries(M.slots.map(n=>[n,M.pack(sample(n))]));
  const backup=await S.snapshot(files,'Card'),hashes=await R.hashes(files);
  w.backups.push(backup);
  const draft=n=>({1:{rid:null,local:require('../app/settings').decoded(sample(n),n).s,exception:false,over:{},name:'Draft '+n}});
  for(const [i,uid] of [key,id].entries())R.add(w,{id:uid,name:'Card '+i,color:'#51c8ed',hashes,drafts:draft(i+1),backup:backup.id});
  w.drafts[1].name='Changed';R.switchTo(w,key);assert.equal(w.drafts[1].name,'Draft 1');
  assert.throws(()=>R.rename(w,key,'Card 1','#51c8ed'));
  R.switchTo(w,id);assert.equal(w.drafts[1].name,'Changed');
  w.cardPairs={[backup.id]:'private-grant'};
  const archive=await S.archive(w);
  assert.equal(archive.payload.version,9);assert.ok(!JSON.stringify(archive).includes('private-grant'));
  for(const replace of [false,true]){
    const {out}=await S.merged(L.workspace(),archive,{replace});
    assert.equal(out.cardPairs,undefined);assert.equal(R.list(out).length,2);
    R.switchTo(out,id);assert.equal(out.drafts[1].name,'Changed');
    R.forget(out,id);assert.equal(R.list(out).length,1);assert.equal(out.backups.length,1);
  }
  for(const patch of [{model:'other'},{id:'bad'},{history:['x']},{color:'url(x)'},{file:'other'},{hashes:[]}]){
    const bundle=structuredClone(archive);Object.assign(bundle.payload.data.cards.items[0],patch);
    bundle.sha256=await M.digest(bundle.payload);await assert.rejects(S.openArchive(bundle));
  }
  w.cardOperation={};assert.throws(()=>R.switchTo(w,key));assert.throws(()=>R.forget(w,id));
  const build=require('../tools/build-manager.cjs');
  for(const artifact of [build(),build.qualification({port:54003})])
    assert.doesNotMatch(artifact.assets['app.js'],/PROFILE-MANAGER\.TXT|\.\/registry|sd:remember/);
  const app=build.personal().assets['app.js'];
  assert.match(app,/sd:remember/);
  assert.doesNotMatch(app,/removeEntry|\.move\(|showSaveFilePicker/);
  assert.equal(app.split('getFileHandle(name,{create:true})').length,3);
  console.log('Marker integrity, collisions, interrupted registration, competing changes, card drafts, archive isolation and build limits passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
