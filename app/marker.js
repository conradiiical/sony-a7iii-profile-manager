'use strict';
// The one permitted extra file. Never take a path, ID or file contents from UI.
const {check}=require('./media');
const name='PROFILE-MANAGER.TXT';
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const invalid='Unexpected PROFILE-MANAGER.TXT. Leave it untouched and check the card.';
const changed='Card identifier changed. Reconnect the original SD card.';
const intro=[
  'Sony Profile Manager',
  'Keep this file to help the app recognize your card.',
  'Deleting it does not erase photos or camera settings.',
  'Formatting erases this file, photographs and M1-M4.',
  'Back up photos and settings before formatting.',
  '', 'Format version 1','Card ID '
].join('\n');
function encode(id){
  check(typeof id==='string'&&uuid.test(id),invalid);
  return intro+id+'\n';
}
async function lookup(root){
  let found=false;
  for await(const key of root.keys()){
    if(key.toUpperCase()!==name)continue;
    check(!found&&key===name,invalid);
    found=true;
  }
  if(!found){
    // A case-insensitive alias or a racing creation must also block creation.
    try{await root.getFileHandle(name,{create:false})}
    catch(e){if(e.name==='NotFoundError')return null;throw e}
    throw Error(invalid);
  }
  const h=await root.getFileHandle(name,{create:false});
  const path=await root.resolve(h);
  check(h.kind==='file'&&h.name===name&&path?.length===1&&path[0]===name,invalid);
  return h;
}
async function read(root){
  const h=await lookup(root);
  if(!h)return null;
  const file=await h.getFile();
  check(file.name===name&&file.size===intro.length+37,invalid);
  const text=await file.text(),id=text.slice(intro.length,-1);
  check(text===encode(id),invalid);
  return id;
}
async function create(root,verify){
  const id=crypto.randomUUID(),text=encode(id);
  await verify();
  check(await lookup(root)===null,invalid);
  const h=await root.getFileHandle(name,{create:true});
  const empty=async()=>{
    const current=await lookup(root);
    check(current&&await current.isSameEntry(h)&&(await current.getFile()).size===0,invalid);
  };
  await empty();
  const stream=await h.createWritable({mode:'exclusive',keepExistingData:true});
  try{
    await empty();
    await stream.write(text);
    await verify();
    await empty();
    await stream.close();
  }catch(e){try{await stream.abort()}catch{}throw e}
  check(await read(root)===id&&await h.isSameEntry(await lookup(root)),changed);
  await verify();
  return id;
}
module.exports={read,create,encode,uuid,changed};
