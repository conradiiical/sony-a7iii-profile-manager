'use strict';
// Integrated candidate. Inspect only the known hierarchy. Never open DCIM.
const M=require('./media'),Marker=require('./marker');
const {check,slots,filename,path,pack,unpack,original,digest}=M;
const read={mode:'read'},edit={mode:'readwrite'},existing={create:false};
const conflict='The card changed. Stop and inspect it before starting a new review.';
const unsupported='Select the whole card formatted by a Sony α7 III. The expected camera structure was not found.';
async function names(dir,access=read){
  check(dir.kind==='directory'&&await dir.queryPermission(access)==='granted','Allow folder access and reconnect.');
  const entries=new Map();
  for await(const name of dir.keys()){
    const key=name.toUpperCase();
    check(!entries.has(key),'Ambiguous folder or file spelling. Leave the card untouched.');
    entries.set(key,name);
  }
  return entries;
}
async function child(parent,key,keys){
  const actual=keys.get(key);
  check(actual,unsupported);
  const dir=await parent.getDirectoryHandle(actual,existing);
  check(dir.name===actual&&dir.kind==='directory',conflict);
  return dir;
}
async function companion(dir,key){
  const f=await (await dir.getFileHandle(key,existing)).getFile();
  check(f.size===4096&&new DataView(await f.arrayBuffer()).getUint32(0)===0x00051607,'Unknown metadata. Inspect the card first.');
}
async function absent(dir,key,folder=false){
  try{
    if(folder)await dir.getDirectoryHandle(key,existing);
    else await dir.getFileHandle(key,existing);
  }catch(e){if(e.name==='NotFoundError')return;throw e}
  throw Error(conflict);
}
async function inspect(root,pending=null,staging=false,access=read){
  check(root?.name&&!/^(DCIM|MISC|MP_ROOT|AVCHD|BDMV|M4ROOT|AVF_INFO|[0-9]{3}[A-Z0-9_]{5})$/i.test(root.name),unsupported);
  const top=await names(root,access),priv=await child(root,'PRIVATE',top),inside=await names(priv,access);
  const media=await child(priv,'M4ROOT',inside);
  check((await names(media,access)).get('MEDIAPRO.XML')==='MEDIAPRO.XML',unsupported);
  const xml=await media.getFileHandle('MEDIAPRO.XML',existing),f=await xml.getFile();
  check(f.size>0&&f.size<16384,unsupported);
  const bytes=new Uint8Array(await f.arrayBuffer());
  check(/\bsystemKind="ILCE-7M3"/.test(new TextDecoder().decode(bytes)),'Unsupported camera. Choose a Sony α7 III card.');
  const marker=await Marker.read(root),sony=await child(priv,'SONY',inside);
  const sentinel=await sony.getFileHandle('SONYCARD.IND',existing);
  check((await sentinel.getFile()).size===0,unsupported);
  const chain=[priv,sony],files={},refs={},modified={};
  let dir=sony;
  for(const key of path.slice(2)){
    const entries=await names(dir,access);
    for(const name of entries.values()){
      if(dir===sony&&name==='SONYCARD.IND'||name===key)continue;
      check(name==='._'+key&&entries.has(key),'Unexpected item in the Sony settings path. Check the card first.');
      await companion(dir,name);
    }
    if(!entries.has(key)){await absent(dir,key,true);break}
    dir=await child(dir,key,entries);
    chain.push(dir);
  }
  const relative=chain.map(h=>h.name);
  check(JSON.stringify(await root.resolve(dir))===JSON.stringify(relative),conflict);
  if(chain.length===4){
    const entries=await names(dir,access);
    for(const key of entries.values()){
      if(slots.some(n=>key===filename(n)))continue;
      if(staging&&pending){
        const temporary=filename(pending)+'.crswap';
        if(key===temporary)continue;
        if(key==='._'+temporary&&entries.get(temporary.toUpperCase())===temporary){await companion(dir,key);continue}
      }
      check(slots.some(n=>key==='._'+filename(n)&&entries.has(filename(n))),'Unexpected entry in 7M3N. Inspect the card before setup.');
      await companion(dir,key);
    }
    for(const n of slots){
      const key=filename(n);
      if(!entries.has(key)){await absent(dir,key);continue}
      const h=await dir.getFileHandle(key,existing);
      check(h.kind==='file'&&h.name===key&&JSON.stringify(await root.resolve(h))===JSON.stringify([...relative,key]),conflict);
      for(const other of Object.values(refs))check(!await h.isSameEntry(other),conflict);
      refs[n]=h;
      const file=await h.getFile();
      check(file.name===key,conflict);
      if(pending===n){check(file.size===0,conflict);continue}
      check(file.size===4608,'M'+n+' is incomplete or damaged. Keep your backup and recover this slot on camera.');
      const data=new Uint8Array(await file.arrayBuffer());
      original(data,n);
      files[n]=pack(data);modified[n]=file.lastModified;
    }
  }
  const missing=slots.filter(n=>!files[n]);
  const identity=await digest([root.name,priv.name,await digest(bytes),marker]);
  return {root,chain,xml,sentinel,marker,dir,identity,files,refs,modified,missing,
    kind:!missing.length?'complete':missing.length===4?'empty':'partial'};
}
async function same(base,current,expected,depth){
  check(current.identity===base.identity&&current.chain.length===depth&&
    await base.xml.isSameEntry(current.xml)&&await base.sentinel.isSameEntry(current.sentinel),conflict);
  for(const [i,dir] of base.chain.entries())check(await dir.isSameEntry(current.chain[i]),conflict);
  for(const n of slots){
    check(current.files[n]===expected[n],conflict);
    if(base.files[n])check(await base.refs[n].isSameEntry(current.refs[n])&&base.modified[n]===current.modified[n],conflict);
  }
}
async function unchanged(base,writing=false){
  await same(base,await inspect(base.root,null,false,writing?edit:read),base.files,base.chain.length);
}
async function createMissing(base,files,guard,progress){
  const {root}=base,chain=base.chain.slice(),expected={...base.files},created={};
  check(base.missing.length);
  // Freeze the proposed contents across asynchronous directory creation.
  files={...files};
  async function verify(pending,staging=false){
    await guard();
    const now=await inspect(root,pending,staging,edit);
    await same(base,now,expected,chain.length);
    for(const [i,dir] of chain.entries())check(await dir.isSameEntry(now.chain[i]),conflict);
    for(const [n,h] of Object.entries(created))check(await h.isSameEntry(now.refs[n]),conflict);
    return now.dir;
  }
  for(const n of slots){
    const bytes=unpack(files[n]);
    original(bytes,n);
    if(base.missing.includes(n))M.requireStills(bytes,n);
    check(base.missing.includes(n)||files[n]===expected[n],conflict);
  }
  while(chain.length<4){
    const parent=await verify(),key=path[chain.length];
    await absent(parent,key,true);
    const dir=await parent.getDirectoryHandle(key,{create:true});
    check(dir.name===key&&(await names(dir,edit)).size===0,conflict);
    chain.push(dir);
  }
  for(const n of base.missing){
    await progress(n,'Checking');
    const dir=await verify(),key=filename(n);
    await absent(dir,key);
    // Chrome has no atomic create-if-absent. Check for races before staging
    // and before close. Never open an original or remove anything on failure.
    const h=created[n]=await dir.getFileHandle(key,{create:true});
    await verify(n);
    const stream=await h.createWritable({mode:'exclusive',keepExistingData:true});
    try{
      await stream.write(unpack(files[n]));
      await verify(n,true);
      await stream.close();
    }catch(e){try{await stream.abort()}catch{}throw e}
    expected[n]=files[n];
    await verify();
    await progress(n,'Verified');
  }
  await verify();
  M.compareFiles(expected,files);
}
module.exports={inspect,unchanged,createMissing};
