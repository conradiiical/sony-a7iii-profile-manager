'use strict';
// For the isolated trial only. Chrome can construct distinct handles for two
// spellings on the same volume. Never infer equivalence from names or bytes.
const {check,path,slots,filename,equal}=require('./media');
const {resolveFour,bytes}=require('./write-checks');
const variants=['PRIVATE','private'];
const refused='Could not verify one PRIVATE folder. Reopen the original card and select PRIVATE again.';
const exact=(a,b)=>Array.isArray(a)&&a.length===b.length&&a.every((v,i)=>v===b[i]);
class PathMismatch extends Error{
  constructor(root,other,n){
    super('Chrome could not match the selected path to PRIVATE.');
    this.root=root;
    this.other=other;
    this.slot=n;
  }
}
async function readonly(dir){
  check(dir?.kind==='directory'&&await dir.queryPermission({mode:'read'})==='granted'&&
    await dir.queryPermission({mode:'readwrite'})==='prompt',refused);
}
async function checkSample(root,file,n){
  const files=await resolveFour(root);
  check(file.kind==='file'&&file.name===filename(n)&&
    exact(await root.resolve(file),[...path.slice(1),filename(n)])&&
    await files[n-1].isSameEntry(file)&&equal(await bytes(files[n-1],n),await bytes(file,n)),refused);
  return files[n-1];
}
// Re-check the parent and both paths while the session is active. No parent
// handle or file selection goes into the persisted backup binding.
function verifier(parent,left,right){
  return async function verify(paired){
    await readonly(parent);
    for(const dir of [left,right]){
      await readonly(dir);
      check(exact(await parent.resolve(dir),[dir.name]),refused);
    }
    let count=0;
    for await(const key of parent.keys()){
      if(key.toLowerCase()!=='private')continue;
      check(variants.includes(key)&&++count===1,refused);
    }
    check(count===1,refused);
    const lists=[];
    for(const dir of [left,right]){
      const fresh=await parent.getDirectoryHandle(dir.name,{create:false});
      check(fresh.name===dir.name&&await fresh.isSameEntry(dir),refused);
      if(paired?.name===dir.name)check(await fresh.isSameEntry(paired),refused);
      lists.push(await resolveFour(fresh));
    }
    if(paired)check(variants.includes(paired.name),refused);
    for(const n of slots){
      const [a,b]=lists.map(list=>list[n-1]);
      check(equal(await bytes(a,n),await bytes(b,n)),refused);
    }
  };
}
async function repair(parent,error){
  check(error instanceof PathMismatch,refused);
  const {root,other,slot}=error;
  await readonly(parent);
  check(variants.includes(root.name)&&exact(await parent.resolve(root),[root.name]),refused);
  const opposite=variants.find(name=>name!==root.name);
  const tail=slot?[...path.slice(1),filename(slot)]:[];
  check(exact(await parent.resolve(other),[opposite,...tail]),refused);
  // Only a separately selected file needs a new root. Reconnection keeps
  // the user's selected PRIVATE handle and checks it against the old one.
  const alternate=slot?await parent.getDirectoryHandle(opposite,{create:false}):other;
  check(alternate.name===opposite,refused);
  const verify=verifier(parent,root,alternate);
  await verify();
  if(slot)await checkSample(alternate,other,slot);
  // Chrome can alternate spelling again on the next native picker. Keep
  // both verified paths in this session, never a previously picked file.
  const primary=slot?alternate:root;
  const secondary=slot?root:alternate;
  async function reference(file,n){
    await verify();
    const relative=await parent.resolve(file);
    check(exact(relative,[secondary.name,...path.slice(1),filename(n)]),refused);
    return checkSample(secondary,file,n);
  }
  return {root:primary,verify,reference};
}
module.exports={PathMismatch,repair,checkSample};
