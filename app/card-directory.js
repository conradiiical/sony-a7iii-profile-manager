'use strict';
// Personal only. The browser grant can cover a whole volume. Resolve only the
// fixed Sony path and existing slot files. Never accept a writable path from UI.
const {check,path,filename,slots}=require('./media');
const read={mode:'read'},edit={mode:'readwrite'},existing={create:false};
const denied='Card access changed. Reconnect the SD card.';
class EditDeclined extends Error{
  constructor(){super('Card unchanged. You can still read the card and save profiles on your computer.')}
}
// Only call from the final user action. Never prompt during connection,
// polling, a backup, a review, or when linking an existing ID.
async function requestEdit(root){
  try{
    if(await root.queryPermission(edit)==='granted')return;
    if(await root.requestPermission(edit)==='granted')return;
  }catch(e){
    if(!['NotAllowedError','AbortError'].includes(e.name))throw e;
  }
  await allowed(root);
  throw new EditDeclined();
}
const wrong='Select the SD card or its PRIVATE, SONY, SETTING or 7M3N folder.';
const changed='Memory folder changed. Reconnect the original SD card.';
const matches=(a,b)=>Array.isArray(a)&&a.length===b.length&&a.every((v,i)=>v===b[i]);
async function allowed(h,access=read){
  check(await h.queryPermission(access)==='granted',denied);
}
async function directory(root){
  check(root?.kind==='directory'&&root.name&&!/^(DCIM|MISC|MP_ROOT|AVCHD|BDMV|M4ROOT|AVF_INFO|[0-9]{3}[A-Z0-9_]{5})$/i.test(root.name),wrong);
  const start=path.findIndex(k=>k===root.name.toUpperCase());
  async function find(access){
    let dir=root;
    await allowed(root,access);
    const names=[];
    for(const part of path.slice(start+1)){
      // Enumerate names only along the memory path. Reject ambiguous siblings.
      let key;
      for await(const name of dir.keys()){
        if(name.toUpperCase()!==part)continue;
        check(!key,'Multiple '+part+' folders. No write is available.');
        key=name;
      }
      check(key,wrong+' Missing '+part+'.');
      dir=await dir.getDirectoryHandle(key,existing);
      check(dir.kind==='directory'&&dir.name===key,changed);
      await allowed(dir,access);
      names.push(key);
    }
    check(matches(await root.resolve(dir),names),changed);
    return {dir,names};
  }
  const base=await find();
  async function descend(access){
    const now=await find(access);
    check(matches(now.names,base.names)&&await base.dir.isSameEntry(now.dir),changed);
    return now.dir;
  }
  async function files(writing=false){
    const access=writing?edit:read;
    const dir=await descend(access),list=[];
    for(const n of slots){
      const name=filename(n),h=await dir.getFileHandle(name,existing);
      check(h.kind==='file'&&h.name===name&&matches(await root.resolve(h),[...base.names,name]),changed);
      await allowed(h,access);
      for(const other of list)check(!await other.isSameEntry(h),'Duplicate memory file.');
      list.push(h);
    }
    return list;
  }
  async function paired(binding){
    if(!binding)return;
    const dir=await descend();
    if(binding.memory)return check(await binding.memory.isSameEntry(dir),changed);
    // Earlier releases stored PRIVATE. Resolve that exact folder or its
    // unique spelling under a freshly selected card, never a byte-only match.
    if(start<0){
      const rel=await root.resolve(binding.root);
      check(rel?.length===1&&rel[0]===binding.root.name&&rel[0].toUpperCase()==='PRIVATE',changed);
      const old=await root.getDirectoryHandle(rel[0],existing);
      check(await old.isSameEntry(binding.root),changed);
    }else check(start===0&&await root.isSameEntry(binding.root),'Select the top level of the original SD card to verify the previous pairing.');
  }
  async function missing(){
    await allowed(root);
    try{
      if(base.names.length)await root.getDirectoryHandle(base.names[0],existing);
      else await root.getFileHandle(filename(1),existing);
    }catch(e){if(e.name==='NotFoundError')return;throw e}
    throw Error('The selected card is still accessible. Eject it safely in Finder and repeat the check.');
  }
  return {whole:start<0,descend,files,paired,missing,memory:base.dir,location:[root.name,...base.names].join('/')};
}
module.exports={directory,requestEdit,EditDeclined};
