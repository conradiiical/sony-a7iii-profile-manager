'use strict';
// The only writable destination is a dedicated, separately selected workspace folder.
// No caller supplies a filename, stream, bytes, card handle or arbitrary path.
const {check,digest}=require('./media'),S=require('./storage');
const pattern=/^A7III-(Local|Demo)-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.json$/;
const camera=/^(PRIVATE|DCIM|MP_ROOT|MISC|AVCHD|BDMV|M4ROOT|SONY|SETTING|7M3N|AVF_INFO|[0-9]{3}[A-Z0-9_]{5}|CAMPRO.*)$/i;
const access={mode:'readwrite'};
const permission='Allow folder access to resume backups.';
const conflict='The backup changed outside the app. Disconnect and import it or start a new backup.';
async function inspect(dir){
  check(dir?.kind==='directory'&&dir.name&&!camera.test(dir.name.trim()),'Choose a dedicated folder on your computer, away from camera media.');
  let count=0;
  for await(const [name,entry] of dir.entries()){
    if(name==='.DS_Store'&&entry.kind==='file')continue;
    check(entry.kind==='file'&&pattern.test(name),'Use an empty folder or one containing only Profile Manager backups.');
    count++;
  }
  return count;
}
async function separate(dir,source){
  check(!source||!await source.overlaps(dir),'Choose a backup folder on your computer, outside the selected SD card.');
}
async function choose(source){
  const dir=await window.showDirectoryPicker({mode:'read',id:'a7iii-backups',startIn:'documents'});
  await separate(dir,source);
  const count=await inspect(dir);
  return {dir,count};
}
async function grant(dir){
  check(await dir.requestPermission(access)==='granted',permission);
}
function message(e){
  if(e.name==='NotAllowedError'||e.name==='SecurityError')return permission;
  if(e.name==='NotFoundError')return 'The folder or file is missing. Reconnect the drive or choose a new folder.';
  if(e.name==='QuotaExceededError')return 'The drive is full. Free space and retry.';
  return e.message||'Folder unavailable. Check access and retry.';
}
async function contents(file,name){
  const data=await file.getFile();
  check(data.name===name&&data.size<100000000,conflict);
  return data.text();
}
async function update(link,space,w,fresh=false,verify){
  const {dir,name}=link;
  check(pattern.exec(name)?.[1]===space,'Invalid backup destination.');
  check(await dir.queryPermission(access)==='granted',permission);
  await inspect(dir);
  const archive=await S.archive(w),text=JSON.stringify(archive);
  check(new Blob([text]).size<100000000,'Workspace exceeds the import size limit.');
  let file;
  if(fresh){
    try{await dir.getFileHandle(name,{create:false});throw Error('File already exists. Choose the folder again.')}
    catch(e){if(e.name!=='NotFoundError')throw e}
    if(verify)await verify(dir);
    file=await dir.getFileHandle(name,{create:true});
    check(file.kind==='file'&&file.name===name&&await contents(file,name)==='',conflict);
  }else{
    file=await dir.getFileHandle(name,{create:false});
    check(file.kind==='file'&&file.name===name&&await file.isSameEntry(link.file),conflict);
    const old=await contents(file,name);
    if(old===text)return {...link,hash:await digest(old),date:new Date().toISOString()};
    check(await digest(old)===link.hash,conflict);
  }
  const stream=await file.createWritable({mode:'exclusive'});
  try{
    await stream.write(text);
    await stream.close();
  }catch(e){try{await stream.abort()}catch{}throw e}
  const saved=await contents(file,name);
  check(saved===text,'Backup verification failed. Keep your browser data and try a new folder.');
  await S.openArchive(JSON.parse(saved));
  return {...link,dir,name,file,hash:await digest(saved),date:new Date().toISOString()};
}
// Serialize folder updates across tabs. The browser commit always completes first.
function manager(db,space,notify,source=()=>null){
  const locked=fn=>navigator.locks.request('a7iii-folder-'+space,fn);
  const state={link:null,error:'',saving:false};
  async function current(w){
    check((await db.read())?.version===w.version,'Workspace changed in another tab. Reload before continuing.');
  }
  async function enable(dir,w,prepare,reader=source()){
    await separate(dir,reader);
    await inspect(dir);
    await grant(dir);
    await locked(async()=>{
      await current(w);
      check(!await db.read('folder'),'A folder is already linked. Reload to check it.');
      const name='A7III-'+space+'-'+crypto.randomUUID()+'.json';
      // Publish the grant and its proof together. Another tab must never
      // discover a half-paired folder while the card is being rechecked.
      await separate(dir,reader);
      // Use the underlying store for this capture. The normal UI commit
      // schedules a sync under this same lock, which is not reentrant.
      const proof=prepare?await prepare(db):null;
      const link=await update({dir,name},space,w,true,proof?.verify);
      if(proof)link.binding=await proof.bind(link);
      await current(w);
      await db.setFolder(link);
      const saved=await db.read('folder');
      check(saved?.name===name&&saved.hash===link.hash&&await saved.file.isSameEntry(link.file)&&
        (!proof||saved.binding?.id===link.binding.id&&await saved.binding.root.isSameEntry(link.binding.root)),
        'Could not verify the saved backup folder. Reopen Backups.');
      state.link=saved;state.error='';
    });
  }
  async function sync(w,retry=false){
    try{
      if(retry){
        await separate(state.link.dir,source());
        await grant(state.link.dir);
      }
      await locked(async()=>{
        state.link=await db.read('folder');
        state.error='';
        if(!state.link)return;
        state.saving=true;notify();
        await current(w);
        await separate(state.link.dir,source());
        const next=await update(state.link,space,w);
        await db.setFolder(next);
        state.link=next;
      });
    }catch(e){state.error=message(e)}
    finally{state.saving=false;notify()}
  }
  // Inspect the existing copy without creating a file or prompting on startup.
  async function readiness(w,reader){
    const link=state.link;
    if(!link)return {reason:'missing',message:'Set up a separate backup folder on your computer first.'};
    try{
      await locked(async()=>{
        await current(w);
        const saved=await db.read('folder');
        check(saved&&saved.name===link.name&&saved.hash===link.hash&&await link.dir.isSameEntry(saved.dir),
          'Your backup folder changed in another tab. Reload to check it.');
        if(await link.dir.queryPermission(access)!=='granted')throw new DOMException(permission,'NotAllowedError');
        await separate(link.dir,reader);
        const file=await link.dir.getFileHandle(link.name,{create:false});
        check(await file.isSameEntry(saved.file)&&await file.isSameEntry(link.file),conflict);
        check(await digest(await contents(file,link.name))===link.hash,conflict);
      });
      if(state.error)return {reason:'retry',message:state.error};
      return null;
    }catch(e){
      state.error=message(e);notify();
      return {reason:state.error===permission?'permission':'blocked',message:state.error};
    }
  }
  async function disconnect(){
    await locked(async()=>{
      const saved=await db.read('folder');
      check(!saved||saved.name===state.link?.name,'Folder changed in another tab. Reload before continuing.');
      await db.setFolder(null);
      state.link=null;state.error='';
    });
  }
  return {state,enable,sync,readiness,disconnect};
}
module.exports={choose,manager,message,grant};
