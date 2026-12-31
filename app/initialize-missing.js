'use strict';
// Rounds J and K only. Browser module isolated from every normal application build.
const {directory}=require('./card-directory');
const Marker=require('./marker');
const M=require('./media');
const {check,filename,slots,original,digest,equal}=M;
const existing={create:false};
const conflict='Card contents changed. Stop and inspect the card.';

async function absent(dir,name){
  try{await dir.getFileHandle(name,existing)}
  catch(e){if(e.name==='NotFoundError')return;throw e}
  throw Error(conflict);
}
async function read(handle,n,hash){
  check(handle.kind==='file'&&handle.name===filename(n),conflict);
  const f=await handle.getFile();
  check(f.name===filename(n)&&f.size===4608,'Unexpected memory file size.');
  const data=new Uint8Array(await f.arrayBuffer());
  const profile=original(data,n);
  M.requireStills(data,n);
  check(await digest(data)===hash,'Unexpected M'+n+' contents.');
  return {data,profile,modified:f.lastModified};
}
async function review(root,backup,hashes,guard,mediaHash=null){
  await guard();
  check(Array.isArray(hashes)&&hashes.length===4&&hashes.every(h=>/^[0-9a-f]{64}$/.test(h)),'Missing reference hashes.');
  const expected=hashes.slice();
  check(backup.kind==='directory'&&await root.resolve(backup)===null&&await backup.resolve(root)===null,
    'Choose the separate verified computer backup.');
  const blank=mediaHash===null?null:await require('./initialize-empty').emptyCard(root,mediaHash);
  const targets=blank?slots:slots.slice(1);
  let scope=blank?null:await directory(root);
  if(scope)check(scope.whole,'Select the whole card.');
  const source=[],refs=[],saved=[];
  const first=blank?null:await scope.memory.getFileHandle(filename(1),existing);
  for(const n of slots){
    const h=await backup.getFileHandle(filename(n),existing);
    const {data,profile}=await read(h,n,expected[n-1]);
    if(first)check(!await first.isSameEntry(h),conflict);
    refs[n]=h;source[n]=data;
    const fields=['Shooting mode','Still format','Focus mode','White balance'];
    saved.push({slot:n,hash:expected[n-1],summary:fields.map(key=>profile.fields.find(f=>f.name===key).value).join(' · ')});
  }
  const m1=first&&await read(first,1,expected[0]);
  const completed=new Map();
  async function verify(pending){
    await guard();
    if(blank)await blank.verify();
    const current=scope&&await scope.descend();
    check(await Marker.read(root)===null,'This test requires an unregistered card.');
    const permitted=new Set(first?[filename(1)]:[]);
    for(const n of [...completed.keys(),...(pending?[pending.n]:[])]){
      permitted.add(filename(n));permitted.add('._'+filename(n));
    }
    if(current)for await(const name of current.keys())check(permitted.has(name),conflict);
    for(const n of slots){
      const name=filename(n);
      const copy=await backup.getFileHandle(name,existing);
      check(await refs[n].isSameEntry(copy)&&equal((await read(copy,n,expected[n-1])).data,source[n]),'Backup changed.');
      if(!current)continue;
      const preserve=first&&n===1;
      if(!preserve&&!completed.has(n)&&pending?.n!==n){
        await absent(current,name);
        continue;
      }
      const h=await current.getFileHandle(name,existing);
      check(h.name===name&&h.kind==='file'&&await h.isSameEntry(preserve?first:completed.get(n)||pending.handle),conflict);
      if(n===pending?.n){
        check((await h.getFile()).size===0,conflict);
      }else{
        const {data,modified}=await read(h,n,expected[n-1]);
        check(equal(data,source[n])&&(!preserve||modified===m1.modified),conflict);
      }
    }
    return current;
  }
  await verify();
  let used=false;
  return {location:(blank||scope).location,saved,cancel(){used=true},
    async initializeMissing(confirmed,progress=()=>{}){
      check(!used&&confirmed===true,'A fresh confirmation is required.');
      used=true;
      if(blank){
        await verify();
        await blank.create(guard);
        scope=await directory(root);
        check(scope.whole&&scope.location===blank.location,conflict);
      }
      for(const n of targets){
        progress(n,'Checking');
        const current=await verify(),name=filename(n);
        await absent(current,name);
        // Chrome cannot atomically reserve a new path. Refuse any nonempty file,
        // alias or changed parent. Round J never opens a writable stream for M1.
        const handle=await current.getFileHandle(name,{create:true});
        const path=await root.resolve(handle);
        check(handle.kind==='file'&&handle.name===name&&path?.length===M.path.length+1&&
          path.at(-1)===name&&path.slice(0,-1).every((p,i)=>p.toUpperCase()===M.path[i]),conflict);
        for(const other of [first,...completed.values(),...refs.slice(1)].filter(Boolean))check(!await handle.isSameEntry(other),conflict);
        const pending={n,handle};
        await verify(pending);
        const stream=await handle.createWritable({mode:'exclusive',keepExistingData:true});
        try{
          await stream.write(source[n]);
          // Chrome may expose swap files during staging. Check the destination
          // directly while the stream is open, then enumerate again after close.
          const parent=await scope.descend();
          const now=await parent.getFileHandle(name,existing);
          check(await now.isSameEntry(handle)&&(await now.getFile()).size===0,conflict);
          if(first){
            const one=await parent.getFileHandle(filename(1),existing);
            check(await first.isSameEntry(one)&&(await read(one,1,expected[0])).modified===m1.modified,conflict);
          }else await blank.verify();
          check(await Marker.read(root)===null,conflict);
          await guard();
          await stream.close();
        }catch(e){try{await stream.abort()}catch{}throw e}
        completed.set(n,handle);
        await verify();
        progress(n,'Verified');
      }
      await scope.files();
      await verify();
      return [...completed.keys()];
    }};
}
module.exports={review};
