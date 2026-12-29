'use strict';
// Origin-private storage only. All four handles and the backup folder originate here.
const M=require('./media'),saved=require('./samples');
const {check,slots,filename,path}=M;
const fault=()=>sessionStorage.fault;
const log=s=>sessionStorage.trace=(sessionStorage.trace||'')+s+' ';
const label='Round A · Browser files only';
const identity=async()=>fault()==='swap'?'other-fixture':'local-fixture';
async function backup(){
  return (await navigator.storage.getDirectory()).getDirectoryHandle('Vault',{create:true});
}
let files;
async function select(){
  const store=await navigator.storage.getDirectory(),tree=[];
  let dir=store;
  for(const name of path){
    dir=await dir.getDirectoryHandle(name,{create:true});
    dir.queryPermission=async()=>'prompt';
    tree.push(dir);
  }
  for(const [i,d] of tree.slice(0,-1).entries()){
    d.getDirectoryHandle=async(name,opt)=>{
      check(opt.create===false&&name===path[i+1]);return tree[i+1];
    };
  }
  const lookup=dir.getFileHandle.bind(dir),records=new Map(),nodes=new Map();
  files=new Map();
  for(const n of slots){
    const name=filename(n);
    let h;
    try{h=await lookup(name)}
    catch(e){
      if(e.name!=='NotFoundError'||sessionStorage.seeded)throw e;
      h=await lookup(name,{create:true});
      const writer=await h.createWritable();
      await writer.write(M.unpack(saved[n]));await writer.close();
    }
    files.set(n,h);
    const ref={kind:'file',name,getFile:()=>h.getFile(),queryPermission:async()=>'prompt',
      isSameEntry:async other=>other===ref||records.get(other)===h};
    nodes.set(name,ref);
  }
  dir.getFileHandle=async(name,opt)=>{check(!opt.create&&nodes.has(name));return nodes.get(name)};
  sessionStorage.seeded='true';
  pick.register=(key,h)=>records.set(key,h);
  return tree[0];
}
async function pick(n){
  log('pick'+n);
  if(fault()==='cancel')throw new DOMException('Selection cancelled','AbortError');
  const h=files.get(n);
  let permission='prompt';
  const picked={kind:'file',name:h.name,getFile:()=>h.getFile(),queryPermission:async()=>permission,
    async requestPermission(o){
      check(o.mode==='readwrite');log('grant'+n);
      return permission=fault()==='deny'+n?'denied':'granted';
    },
    async createWritable(options){
      check(permission==='granted'&&options.keepExistingData===true&&options.mode==='exclusive');
      log('open'+n);
      const writer=await h.createWritable(options);
      return {
        async write(b){
          if(fault()==='full'+n)throw new DOMException('Drive full','QuotaExceededError');
          await writer.write(b);
        },
        async abort(){log('abort'+n);await writer.abort()},
        async close(){await writer.close();log('close'+n)}
      };
    }};
  if(fault()!=='wrong')pick.register(picked,h);
  return picked;
}
async function checkpoint(step,n,expected,evidence){
  const vault=await backup();
  check(await vault.resolve(evidence.file)!==null);
  if(fault()===step+n)throw Error('Interrupted '+step+' M'+n);
  if(fault()==='hang'+n&&step==='committed'){
    log('halt'+n);
    await new Promise(()=>{});
  }
  return true;
}
module.exports={label,select,identity,backup,pick,checkpoint};
