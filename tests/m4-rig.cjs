'use strict';
// The M4 browser test never takes handles from window, the workspace, a picker or a URL.
// The only writable handle is opened below from this temporary origin's private storage.
const {slots,filename,path,check,pack,unpack,seal}=require('./media');
const saved=require('./samples');
const mode=()=>sessionStorage.getItem('fault');
let files,entries;
function event(name){
  const key='event-'+name;
  sessionStorage.setItem(key,String(Number(sessionStorage.getItem(key))+1));
}
async function select(){
  const root=await navigator.storage.getDirectory();
  files=[];
  for(const n of slots){
    const name=filename(n);
    let handle;
    try{handle=await root.getFileHandle(name)}
    catch(e){
      if(e.name!=='NotFoundError'||sessionStorage.seeded)throw e;
      handle=await root.getFileHandle(name,{create:true});
      const writer=await handle.createWritable();
      await writer.write(unpack(saved[n]));await writer.close();
    }
    files.push(handle);
  }
  sessionStorage.seeded='yes';
  entries=files.map(h=>({name:h.name,kind:'file',getFile:()=>h.getFile(),
    queryPermission:async()=>mode()==='wide'?'granted':'prompt',
    isSameEntry:async other=>other===entries[files.indexOf(h)]||picked.get(other)===h}));
  const dirs=path.map((name,i)=>({name,kind:'directory',queryPermission:async()=>'prompt',
    isSameEntry:async other=>other===dirs[i],
    async getDirectoryHandle(key,o){check(o.create===false&&key===path[i+1]);return dirs[i+1]},
    async getFileHandle(key,o){check(i===3&&o.create===false);return entries.find(h=>h.name===key)}
  }));
  return dirs[0];
}
const picked=new WeakMap();
async function pick(){
  event('pick');
  if(mode()==='cancel')throw new DOMException('Selection cancelled','AbortError');
  const h=files[3];
  let permission='prompt';
  const handle={name:h.name,kind:'file',getFile:()=>h.getFile(),
    queryPermission:async()=>mode()==='revoked'&&sessionStorage['event-stage']?'denied':permission,
    async requestPermission(o){
      event('grant');check(o.mode==='readwrite');
      return permission=mode()==='deny'?'denied':'granted';
    },
    async createWritable(o){
      check(o.mode==='exclusive'&&o.keepExistingData===true&&permission==='granted');
      event('open');
      const stream=await h.createWritable(o);
      return {
        async write(b){event('stage');await stream.write(b)},
        async abort(){event('abort');await stream.abort()},
        async close(){event('close');await stream.close()}
      };
    }};
  if(mode()!=='copy')picked.set(handle,h);
  return handle;
}
async function checkpoint(step,originals,out){
  check(mode()!=='backup','Independent backup unavailable.');
  const approved=unpack(saved[4]);
  approved[439]=2;
  check(pack(seal(approved))===out,'Unexpected test output.');
  for(const n of slots)check(originals[n]===saved[n],'Wrong original.');
  if(mode()==='conflict'&&step==='staged'){
    const other=unpack(saved[1]);other[409]=1;
    const stream=await files[0].createWritable();
    await stream.write(seal(other));await stream.close();
  }
  if(mode()===step)throw Error('Test stopped at '+step);
}
module.exports={select,pick,checkpoint};
