'use strict';
// A session can read only the four fixed names. Never enumerate a directory or create an entry.
const {path,slots,filename,check,validate,original,digest}=require('./media');

async function connect(root){
  let dir=root;
  // Chrome on macOS returned lowercase for the selected root on an ExFAT card.
  // Only the read-only picker accepts this alias. Keep all descendant checks exact.
  check(dir?.kind==='directory'&&(dir.name===path[0]||dir.name==='private'),'Select the PRIVATE folder on the card.');
  for(const name of path.slice(1)){
    dir=await dir.getDirectoryHandle(name,{create:false});
    check(dir.kind==='directory'&&dir.name===name,'Expected '+path.join('/'));
  }
  const entries={},errors={};
  async function load(n){
    const name=filename(n);
    const handle=await dir.getFileHandle(name,{create:false});
    check(handle.kind==='file'&&handle.name===name,'Unexpected entry');
    const file=await handle.getFile();
    check(file.name===name&&file.size===4608,'Wrong name or file size');
    const bytes=new Uint8Array(await file.arrayBuffer());
    let verify=original;
    /* @lab */ verify=validate; /* @end */
    verify(bytes,n);
    return {handle,bytes,hash:await digest(bytes)};
  }
  for(const n of slots){
    try{
      const {handle,hash}=await load(n);
      for(const entry of Object.values(entries))check(!await handle.isSameEntry(entry.handle),'Duplicate file');
      entries[n]={handle,hash};
    }catch(e){
      errors[n]=e.name==='NotFoundError'?'Missing file':e.name==='NotAllowedError'?'Read permission denied':e.message||'Unreadable file';
    }
  }
  return {errors,loaded:{},async overlaps(dir){
    // Never grant backup access inside or above the connected PRIVATE tree.
    return await root.resolve(dir)!==null||await dir.resolve(root)!==null;
  },async read(n){
    check(entries[n]&&!errors[n],'Select PRIVATE again to check this slot.');
    const {handle,bytes,hash}=await load(n);
    check(await handle.isSameEntry(entries[n].handle)&&hash===entries[n].hash,'File changed. Select PRIVATE again.');
    return bytes;
  }};
}
module.exports={connect};
