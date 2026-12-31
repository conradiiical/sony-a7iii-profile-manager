'use strict';
// A session can read only the four fixed names. Never enumerate a directory or create an entry.
const {MemoryConflict,path,slots,filename,check,validate,original,digest}=require('./media');

// Chrome can report PRIVATE as private. Keep every descendant exact.
// A path starting below PRIVATE cannot establish the names of its ancestors.
const media=/^(DCIM|MISC|MP_ROOT|AVCHD|BDMV|M4ROOT|AVF_INFO|[0-9]{3}[A-Z0-9_]{5}|CAMPRO.*)$/i;
async function readOnly(dir){
  check(dir.kind==='directory'&&['prompt','denied'].includes(await dir.queryPermission({mode:'readwrite'})),
    'Choose a folder without existing write access. Check site permissions in Chrome.');
}
async function connect(root/* @native */,scope/* @endNative */){
  check(root?.kind==='directory'&&typeof root.name==='string'&&root.name.trim()&&
    !media.test(root.name.trim())&&!/[\/\x00-\x1f]/.test(root.name)&&!['.','..'].includes(root.name),
    'Choose the card or a folder on the PRIVATE memory path.');
  const start=path.findIndex(k=>root.name===k||root.name===k.toLowerCase());
  const location=/* @native */scope?scope.location:/* @endNative */start<0?[root.name,...path].join('/') : path.slice(start).join('/');
  const remaining=path.slice(start+1);
  async function descend(){/* @native */if(scope)return scope.descend();/* @endNative */
    let dir=root;
    await readOnly(dir);
    for(const name of remaining){
      try{dir=await dir.getDirectoryHandle(name,{create:false})}
      catch(e){
        if(name!==path[0]||e.name!=='NotFoundError')throw e;
        dir=await dir.getDirectoryHandle('private',{create:false});
      }
      check(dir.kind==='directory'&&(dir.name===name||name===path[0]&&dir.name==='private'),'Expected '+path.join('/'));
      await readOnly(dir);
    }
    return dir;
  }
  const originalDir=await descend();
  const entries={},errors={},videos={};
  async function load(n,dir){
    const name=filename(n);
    const handle=await dir.getFileHandle(name,{create:false});
    check(handle.kind==='file'&&handle.name===name,'Unexpected entry');
    const file=await handle.getFile();
    check(file.name===name&&file.size===4608,'Wrong name or file size');
    const bytes=new Uint8Array(await file.arrayBuffer());
    let verify=original;
    /* @lab */ verify=validate; /* @end */
    const {family,fields}=verify(bytes,n);
    return {handle,bytes,family,fields,hash:await digest(bytes),modified:file.lastModified};
  }
  for(const n of slots){
    try{
      const {handle,bytes,hash,modified,family,fields}=await load(n,originalDir);
      for(const entry of Object.values(entries))check(!await handle.isSameEntry(entry.handle),'Duplicate file');
      if(family!=='Stills')videos[n]={family,fields};
      entries[n]={handle,hash,modified/* @directory */,baseline:require('./media').pack(bytes)/* @endDirectory */};
    }catch(e){
      errors[n]=e.name==='NotFoundError'?'Missing file':e.name==='NotAllowedError'?'Read permission denied':e.message||'Unreadable file';
    }
  }
  return {location,errors,videos,loaded:{},
    /* @directory */// Display only. All reads and writes still recheck the original handles and bytes.
    baseline:n=>entries[n]?.baseline,/* @endDirectory */
    async overlaps(dir){
    // Never grant backup access inside or above the whole selected tree.
    return await root.resolve(dir)!==null||await dir.resolve(root)!==null;
  },async read(n){
    check(entries[n]&&!errors[n],'Reconnect the card to check this slot.');
    const dir=await descend();
    check(dir===originalDir||await dir.isSameEntry(originalDir),'Folder changed. Reconnect the card.');
    const {handle,bytes,hash,modified}=await load(n,dir);
    const original=entries[n];
    if(!await handle.isSameEntry(original.handle)||hash!==original.hash||modified!==original.modified)
      throw new MemoryConflict(n);
    return bytes;
  }};
}
module.exports={connect};
