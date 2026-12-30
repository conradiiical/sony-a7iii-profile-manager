'use strict';
// Round K qualification only. Require a separately observed, camera-formatted
// starting layout. A matching XML fingerprint alone cannot identify hardware.
const {check,digest,path}=require('./media');
const Marker=require('./marker');
const existing={create:false};
const changed='Expected the reviewed, freshly formatted Sony card. Stop and inspect it.';
async function names(dir){
  const keys=new Map();
  for await(const name of dir.keys()){
    const key=name.toUpperCase();
    check(!keys.has(key),changed);
    keys.set(key,name);
  }
  return keys;
}
async function child(dir,key){
  const name=(await names(dir)).get(key);
  check(name,changed);
  const h=await dir.getDirectoryHandle(name,existing);
  check(h.name===name&&h.kind==='directory',changed);
  return h;
}
async function emptyCard(root,hash){
  check(root.kind==='directory'&&/^[0-9a-f]{64}$/.test(hash),changed);
  const priv=await child(root,'PRIVATE'),sony=await child(priv,'SONY');
  const xml=await (await child(priv,'M4ROOT')).getFileHandle('MEDIAPRO.XML',existing);
  const chain=[priv,sony];
  async function verify(){
    check(await root.queryPermission({mode:'readwrite'})==='granted',changed);
    const top=await names(root);
    check(!top.has('DCIM')&&await Marker.read(root)===null,changed);
    for(const key of top.keys())check(['PRIVATE','AVF_INFO','.SPOTLIGHT-V100','.FSEVENTSD'].includes(key),changed);
    let current=root;
    for(const [index,prior] of chain.entries()){
      current=await child(current,path[index]);
      check(await prior.isSameEntry(current)&&await current.queryPermission({mode:'readwrite'})==='granted',changed);
      const resolved=await root.resolve(current);
      check(resolved?.length===index+1&&resolved.every((part,i)=>part===chain[i].name),changed);
    }
    const info=await (await child(priv,'M4ROOT')).getFileHandle('MEDIAPRO.XML',existing);
    check(await xml.isSameEntry(info),changed);
    const f=await info.getFile();
    check(f.size>0&&f.size<16384,changed);
    const bytes=new Uint8Array(await f.arrayBuffer());
    check(await digest(bytes)===hash&&new TextDecoder().decode(bytes).includes('systemKind="ILCE-7M3"'),changed);
    const sentinel=await sony.getFileHandle('SONYCARD.IND',existing);
    check((await sentinel.getFile()).size===0,changed);
    for(let i=1;i<chain.length&&i<3;i++){
      const permitted=new Set(i===1?['SONYCARD.IND']:[]);
      if(chain[i+1])permitted.add(path[i+1]);
      for await(const key of chain[i].keys()){
        if(permitted.has(key))continue;
        // Only tolerate a Mac metadata companion for a folder just created.
        check(chain[i+1]&&key==='._'+path[i+1],changed);
        const side=await (await chain[i].getFileHandle(key,existing)).getFile();
        check(side.size===4096&&new DataView(await side.arrayBuffer()).getUint32(0)===0x00051607,changed);
      }
    }
    return current;
  }
  await verify();
  return {location:[root.name,priv.name,sony.name,...path.slice(2)].join('/'),verify,
    async create(guard){
      check(chain.length===2,changed);
      for(const key of ['SETTING','7M3N']){
        await guard();
        const parent=await verify();
        try{await parent.getDirectoryHandle(key,existing);throw Error(changed)}
        catch(e){if(e.name!=='NotFoundError')throw e}
        const dir=await parent.getDirectoryHandle(key,{create:true});
        check(dir.name===key&&dir.kind==='directory'&&(await names(dir)).size===0,changed);
        chain.push(dir);
        await verify();
      }
    }};
}
module.exports={emptyCard};
