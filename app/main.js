'use strict';
const W=require('./workflow'),buildID='__BUILD_ID__';
const M=require('./media'),C=require('./settings'),L=require('./library'),S=require('./storage'),B=require('./compiler');
const Card=require('./card');/* @round */
const Batch=require('./batch'),BatchUI=require('./batch-ui'),destination=require('./destination');
const sessions=new WeakMap();
/* @endRound *//* @trial */
const Pilot=require('./pilot');
/* @done */
/* @lab */ const T=require('./transaction'); /* @end */
const Source=require('./source'),Palette=require('./palette');
const Folder=require('./folder');
let source=null,ppClip=null,folder=null;
const G=require('./guidance');
const A=require('./columns'),extended='__EXTENDED__'==='true';
const {icon}=require('./art'),{slots,check}=M,{copy,find,effective,same}=L;
const app=document.querySelector('#app'),modal=document.querySelector('#modal'),notice=document.querySelector('#notice');
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const each=(a,f)=>a.map(f).join(''),time=s=>new Date(s).toLocaleString(),options=(pairs,value)=>each(pairs,([k,v,disabled])=>`<option value="${esc(k)}" ${String(value)===String(k)?'selected':''} ${disabled?'disabled':''}>${esc(v)}</option>`);
const btn=(a,label,cls='',disabled=false,title='')=>`<button type="button" data-a="${esc(a)}" class="${cls}" ${disabled?'disabled':''} ${title?'title="'+esc(title)+'" aria-label="'+esc(title)+'"':''}>${label}</button>`;
const select=(id,pairs,value,attr='')=>`<select id="${id}" ${attr}>${options(pairs,value)}</select>`;
const label=(text,control)=>`<label>${text}${control}</label>`;
const box=(name,value,text,checked=false,disabled=false)=>`<label class="box"><input type="checkbox" name="${name}" value="${esc(value)}" ${checked?'checked':''} ${disabled?'disabled':''}>${text}</label>`;
const input=(id,value='',attrs='')=>`<input id="${id}" value="${esc(value)}" maxlength="500" ${attrs}>`;
const value=id=>$('#'+id)?.value,checked=name=>[...modal.querySelectorAll('input[name="'+name+'"]:checked')].map(e=>e.value);
const warn=msg=>msg?`<p class="warn">${esc(msg)}</p>`:'';
const table=(head,body,cls='')=>`<div class="scroll ${cls}"><table><thead><tr>${each(head,x=>'<th>'+x+'</th>')}</tr></thead><tbody>${body}</tbody></table></div>`;
const row=(arr,cls='')=>`<tr class="${cls}">${each(arr,x=>'<td>'+x+'</td>')}</tr>`;
const detail=(title,html,open=false)=>`<details ${open?'open':''}><summary>${title}</summary>${html}</details>`;
const panel=(title,html)=>`<section class="panel"><h2>${title}</h2>${html}</section>`;
const includeBox=(on=true)=>box('includePP',1,'Include PP set and active Picture Profile',on);
const positionPairs=slots.map(n=>[n,'M'+n]),blankPair=['','Choose…'];
const nav=extended?{home:['file','Memory Manager'],library:['stack','Shooting Profiles'],sets:['grid','Memory Sets'],packages:['sliders','Picture Profiles'],trials:['compare','Compare Variations'],backups:['disk','Backups'],settings:['gear','Settings'],help:['help','Help']}:
  {home:['file','Memory Manager'],packages:['sliders','Picture Profiles'],catalog:['stack','Library'],backups:['disk','Backups'],settings:['gear','Settings'],help:['help','Help']};
let w,db,demo=false,live=false,page='home',slot=1,bank=1,tab='Shooting',orientation='slot',gridFocus=10;
let unsaved=false,busy=false,offline=false,accept=null,refresh=null,timer,queue=Promise.resolve(),filter='My profiles',search='';
let comparing=false,allFields=false,trialID,trialColumn=0;
const draft=()=>w.drafts[slot],rev=d=>d&&L.baseRevision(w,d),state=d=>d&&effective(w,d);
const missing=k=>C.fields[k]?.offset===null?'Check on camera': ['noise','long','lens0','lens1','lens2'].includes(k)?'Keep existing':'Unknown · check camera';
const fmt=(k,v)=>v==null?missing(k):k==='pp'?(v?'PP'+v:'Off'):C.format(k,v);
const keyName=k=>C.fields[k].bank?'PP'+C.fields[k].bank+' · '+C.parameters[C.fields[k].i][0]:C.fields[k].label;
const revLabel=r=>r.name+' · v'+r.number+(w.revisions.some(o=>o.id!==r.id&&o.name===r.name&&o.number===r.number)?' · '+r.id.slice(0,6):'');
const describe=d=>d?.local?'Unnamed setup':d?(d.name?d.name+' · ':'')+revLabel(rev(d)):'Unassigned';
const medium=s=>s.family?fmt('family',s.family):fmt('format',s.format);
const short=(s,p)=>[fmt('mode',s.mode).split(' · ')[0],medium(s),ppTitle(s.pp,p,s,true)].join('  /  ');
const currentProfiles=()=>A.profiles(w);
const revPairs=()=>w.revisions.slice().reverse().map(r=>[r.id,revLabel(r)]);
const pinLabel=d=>d?esc(describe(d))+'<small>'+esc(short(state(d),packageOf(d)))+'</small>':'Unassigned';
const noticeDetails=$('#noticeDetails');
function dismissNotice(){
  clearTimeout(timer);
  notice.hidden=true;
  noticeDetails.onclick=null;
}
$('#noticeDismiss').addEventListener('click',dismissNotice);
function toast(message,duration=4500,details=null,verified=false){
  clearTimeout(timer);
  notice.classList.toggle('verified',verified);
  noticeDetails.hidden=!details;
  noticeDetails.onclick=details?()=>{
    if(busy||modal.open)return;
    dismissNotice();
    dialog(esc(message),details);
  }:null;
  notice.hidden=false;
  notice.querySelector('span').textContent=message;
  timer=duration?setTimeout(dismissNotice,duration):null;
}
function cardNotice(message,details,verified=false){
  toast(message,12000,details,verified);
}
function close(){modal.close();modal.innerHTML='';accept=refresh=null}
function dialog(title,body,ok='',cb=null,disabled=false,update=null){
  accept=cb;refresh=update;
  modal.innerHTML=`<div class="bar"><h2>${title}</h2>${btn('close','×','quiet',false,'Close')}</div>
    <div class="dialogbody">${body}</div><div class="bar foot"><span role="alert" id="error"></span>${btn('close',ok?'Cancel':'Close')}${ok?btn('confirm',ok,'primary',disabled):''}</div>`;
  modal.setAttribute('aria-labelledby','questionTitle');
  modal.querySelector('h2').id='questionTitle';
  if(!modal.open)modal.showModal();
  else (modal.querySelector('[autofocus]')||modal.querySelector('button'))?.focus();
  modal.querySelector('.dialogbody').scrollTop=0;
}
function fail(e){
  if(modal.open)$('#error').textContent=e.message;
  else toast(e.message);
  if(!unsaved&&!modal.open)draw();
}
function enqueue(fn){
  queue=queue.then(fn).catch(fail);
  return queue;
}
let tips={},offer='',replay=false,reading=null;
async function remember(patch){
  const local=G.merge(tips,patch);
  try{tips=await db.updateGuidance(patch)||local}catch{tips=local}
}
async function firstSave(name){
  if(extended||demo||tips.backupOffer||folder?.state.link&&!folder.state.error)return;
  offer=name;
  await remember({backupOffer:'offered',welcome:'started'});
  draw();
}
function guides(){
  if(extended||demo||unsaved||w.recovery||w.cardOperation)return '';
  const strip=(body,actions)=>'<section class="quickGuide"><div>'+body+'</div><div class="tools">'+actions+'</div></section>';
  const intro=page==='home'&&(replay||(!source&&!tips.welcome&&G.empty(w)))?
    strip('<strong>Make your first setup</strong><small>Try a look in M1. You can edit all four slots without a card.</small>',
      btn('beginProfile','New setup','primary')+btn('beginRead','Read from card')+btn('import','Restore a backup')+btn('dismissGuide','Dismiss','quiet')):'';
  const protect=offer&&!intro?strip('<strong>'+esc(offer)+' saved in this browser</strong><small>Clearing site data can remove your work. Keep a backup on your Mac.</small>',
    btn('downloadBackup','Download a backup','primary')+btn('later','Later')):'';
  return intro+protect;
}
// Keep each progress label legible without holding up controls, writes or errors.
function progress(){
  let active=false,timer;
  return (running,failed)=>{
    if(failed){
      clearTimeout(timer);timer=undefined;active=false;
      return false;
    }
    if(running&&!active){
      clearTimeout(timer);
      timer=setTimeout(()=>{timer=undefined;status()},500);
    }
    active=running;
    return running||timer!==undefined;
  };
}
const showSaving=progress(),showBackup=progress();
let savingDraft=false;
function status(){
  const el=$('#status');
  if(!el)return;
  const backup=folder?.state,ready=!unsaved&&!busy&&!savingDraft&&!backup?.saving;
  if(el.dataset.ready!==String(ready))el.dataset.ready=String(ready);
  const saving=showSaving(savingDraft,unsaved),backing=showBackup(backup?.saving,backup?.error);
  const saved=!unsaved&&!saving&&!G.empty(w);
  const draft=unsaved?'Not saved':saving?'Saving…':saved?'Saved in browser':'No setups yet';
  const copyLabel=G.backup({...backup,saving:backing});
  const copyStatus=!extended&&folder?btn('backupStatus',icon('disk')+'<span>'+esc(copyLabel)+'</span>','folderState'+(backup.error?' paused':backing?' working':''),false,
    copyLabel+' · '+(backup.error||(backup.link?'Backup checked '+time(backup.link.date)+' in '+backup.link.dir.name:'Back up your work'))):'';
  const content='<span class="draftState'+(unsaved?' failed':saved?' saved':saving?' working':'')+'" title="'+draft+'">'+
    icon(saved?'check':unsaved?'warning':'file')+'<span>'+draft+'</span></span>'+copyStatus;
  if(el.statusMarkup!==content){
    el.innerHTML=content;
    el.statusMarkup=content;
  }
}
async function persist(){
  busy=true;status();
  try{await db.commit(w);unsaved=false}
  catch(e){unsaved=true;throw e}
  finally{busy=false;draw()}
}
async function change(label,mutate){
  check(!unsaved,'Retry the unsaved change first.');
  const next=copy(w);
  if(label)L.action(next,label,()=>mutate(next));else mutate(next);
  w=next;close();await persist();
}
async function start(isDemo){
  editInactive.clear();ppClip=null;
  if(db)db.close();
  source=null;
  demo=false;
  /* @lab */ demo=isDemo;localStorage.setItem('workspace',demo?'demo':'personal'); /* @end */
  live=false;page='home';slot=bank=1;filter='My profiles';search='';tab='Shooting';comparing=false;trialColumn=0;
  db=await S.openStore(demo?'demo':'personal');
  w=await db.read();
  const first=w===undefined;
  tips=G.preferences(await db.read(G.key).catch(()=>null));offer='';replay=false;reading=null;
  if(first)w=L.workspace(demo);
  w.working??=null;w.packages??=demo?L.starterPackages():[];w.workbench??=null;w.packageTabs??=[];expanded.clear();differences=activeOnly=false;query='';packageOrigin=null;
  if(!extended&&!w.packages.length)w.packages=L.starterPackages();
  S.validateRecords(w);if(first)await db.commit(w);
  if(!tips.welcome&&!G.empty(w))await remember({welcome:'started'});
  folder=null;
  const store=db;
  /* @withFolder */if(!extended&&navigator.locks){
    // An empty, newly initialized workspace must never replace an older folder copy.
    if(first&&await store.read('folder'))await store.setFolder(null);
    folder=Folder.manager(store,demo?'Demo':'Local',status,()=>source);
    await folder.sync(w);
  }/* @endFolder */
  db={...store,async commit(data,key){
    if(key!==undefined)return store.commit(data,key);
    savingDraft=true;status();
    try{await store.commit(data)}
    finally{savingDraft=false;status()}
    /* @withFolder */if(folder)await folder.sync(data);/* @endFolder */
  }};
  draw();
}
function heading(title,sub,actions=''){
  return `<div class="heading"><div><h1>${title}</h1><p>${sub}</p></div><div class="tools">${actions}</div></div>`;
}
/* @directory */
function editDeclined(e){
  if(!(e instanceof require('./card-directory').EditDeclined))return false;
  close();toast(e.message);
  return true;
}
// Only preflight may return to an unfinished form. Never resume a commit.
async function needsBackup(session,resume,validate){
  const issue=await folder.readiness(w,session.reader);
  if(!issue)return false;
  const link=folder.state.link;
  if(!link||issue.reason==='blocked'){
    dialog('Check your backup folder',warn(issue.message)+'<p>Your card hasn’t changed. Check the original folder before trying again.</p>'+btn('page:backups','View backups'));
    return true;
  }
  const original=validate?null:await Card.inspect(session.reader);
  const version=w.version;
  const retry=async()=>{
    const confirm=modal.querySelector('[data-a="confirm"]');
    if(confirm.disabled)return;
    confirm.disabled=true;
    try{
      await Folder.grant(link.dir);
      if(!modal.open||accept!==retry)return;
      check(w.version===version&&(await db.read()).version===version,'Your library changed. Reload before continuing.');
      if(validate)await validate();
      else{
        check(source===session.reader,'Reconnect the original card.');
        await session.verifyRoot();
        await Card.current(w,db,session.reader,original);
      }
      // Recheck destination identity and overlap after the permission prompt.
      const next=await folder.readiness(w,session.reader);
      if(next&&next.reason!=='retry')throw Error(next.message);
      await folder.sync(w);
      check(!folder.state.error&&folder.state.link?.name===link.name,folder.state.error||'Check your original backup folder.');
      if(!modal.open||accept!==retry)return;
      close();draw();await resume();
    }finally{confirm.disabled=false}
  };
  dialog(issue.reason==='permission'?'Reconnect your backup folder':'Check your backup',
    '<p>'+esc(issue.reason==='permission'?'Chrome needs your permission to use '+link.dir.name+' again.':issue.message)+
    ' Your card hasn’t changed.</p><p>You’ll return to your choices before anything is written.</p>'+
    detail('Show details',esc(link.name)), 'Reconnect backup',retry);
  return true;
}
/* @integrated */function setupTools(){
  return require('./setup-ui').tools({w,db,folder,source,step:batchStep,needsBackup,dialog,close,btn,table,row,detail,esc,fmt,box,checked,select,value,
    time,warn,change,toast,enroll:selectFolder,reopen:root=>pickSource({root}),ready:()=>offline&&!updateReady,build:buildID,modal});
}/* @endIntegrated */
// Clear the actual reader during a handoff, but publish only the final connection state.
let switchingCards=0;
function updateCardBar(){
  const bar=app.querySelector('.cardBar');
  if(bar&&!switchingCards)cardTools().updateToolbar(bar,source?accessLabel():'');
}
async function handoff(task){
  switchingCards++;
  try{return await task()}
  finally{switchingCards--;updateCardBar()}
}
function cardTools(afterConnect){
  const attach=session=>{
    source=session.reader;sessions.set(source,session);live=false;draw();
  };
  const disconnect=()=>{source=null;live=false;draw()};
  const step=async task=>{
    busy=true;status();
    for(const el of modal.querySelectorAll('button,input,select'))el.disabled=true;
    try{await task()}
    catch(e){
      if(editDeclined(e))return;
      source=null;
      if(!unsaved)w=await db.read();
      dialog('Card check stopped',warn(e.message)+'<p>Reconnect the original card. If registration was interrupted, check the ID file. No automatic retry or cleanup will run.</p>');
    }finally{busy=false;draw()}
  };
  return require('./card-ui').tools({w,session:sessions.get(source),esc,btn,dialog,close,time,change,paint:paintSwatches,
    attach,afterConnect,needsBackup,disconnect,handoff,notice:toast,redraw:draw,home:()=>{page='home';draw()},value,modal,step,folder,store:db});
}
/* @endDirectory */function accessLabel(){
  const count=4-Object.keys(source.errors).length;
  let access='Read only';
  /* @native */if(sessions.get(source)?.paired)access='Connected';
  /* @directory */access='Connected · '+(sessions.get(source)?.canEdit?'Editing allowed':'Read only');/* @endDirectory *//* @endNative */
  return access+(count<4?' · '+count+'/4':'');
}
function sourceBar(){
  const path=esc(source?.location);
  let empty='No card selected',disconnect='Disconnect card';
  /* @directory */if(destination.onePicker)return cardTools().toolbar();/* @endDirectory */
  /* @lab */ empty='Simulated SD card';disconnect='Disconnect folder and return to simulation'; /* @end */
  let controls=btn('pickSource',icon('sd')+'Select card','pickSource',!!w.recovery,'Select card or memory folder · Choose PRIVATE for narrower read access');
  if(source)controls+='<span class="location" title="'+path+'">'+path.split('/')[0]+'</span>';
  return '<div class="sourceBar">'+controls+(source?'<span class="readOnly" role="status"></span>'+
      btn('dropSource','×','quiet',false,disconnect):'<span class="simStatus" role="status">'+empty+'</span>')+'</div>';
}
/* @native */
function matchFolder(error){
  source=null;
  draw();
  batchStep('Check the PRIVATE folder',
    '<p>Chrome may have used PRIVATE in one picker and private in another. This can also mean you selected a different card or file.</p>'+
    '<p>If this is the same card, select its top level with view access only. Chrome will grant read access to the whole card. The app checks top-level names and the four Sony memory files. It never opens your photos.</p>'+
    '<p>After verification, start a fresh review. You can select the requested file directly even if Chrome switches spelling again. Cancel to reconnect PRIVATE instead.</p>',
    'Check card folder',async()=>{
      const parent=await window.showDirectoryPicker({mode:'read',id:'sony-card-check'});
      const matched=await destination.repair(parent,error);
      close();
      await pickSource(matched);
    });
}
/* @endNative */
function requestRead(n){
  if(source){
    if(page!=='home'||replay){page='home';replay=false;draw()}
    return n==='all'?readMemories():readColumn(n);
  }
  if(reading)return;
  const request={n,version:w.version};
  reading=request;
  return pickSource(request).finally(()=>{reading=null});
}
function pickSource(request){
  /* @directory */if(destination.onePicker)return handoff(()=>selectSource(request));/* @endDirectory */
  return selectSource(request);
}
async function selectSource(request,/* @native */matched=request?.root?request:null/* @endNative */){
  const target=request?.n;
  let consumed=false;
  async function resume(){
    if(!target||consumed)return;
    consumed=true;
    if(!source||(target==='all'?Object.keys(source.errors).length:source.errors[target])||w.cardOperation||w.recovery)return;
    if((await db.read()).version!==w.version)return toast('Your library changed in another tab. Reload before reading.');
    replay=false;page='home';draw();
    return target==='all'?readMemories():readColumn(target);
  }
  check(!w.recovery,'Resolve the interrupted operation in the original workspace first.');
  /* @normal */if(!window.showDirectoryPicker)return dialog('Folder access unavailable','Open this local app in desktop Chrome and choose your SD card or its PRIVATE folder.');/* @defaultEnd */
  try{
    /* @normal */const dir=await window.showDirectoryPicker({mode:'read',id:'sony-private'});/* @defaultEnd */
    /* @round *//* @native */
    const dir=matched?.root||await window.showDirectoryPicker(destination.onePicker?
      {mode:'read',id:'a7iii-card'}:{mode:'read',id:'sony-private'});
    if(target&&request.version!==w.version)return;
    /* @directory */require('./card-ui').park(sessions.get(source));
    source=null;draw();
    /* @integrated */if(await setupTools().connect(dir,matched?.remembered))return;/* @endIntegrated */
    /* @endDirectory */const session=destination.onePicker||['PRIVATE','private'].includes(dir.name)?
      await destination.open(dir,db,()=>offline&&!updateReady,buildID,matched):null;
    const selected=session?session.reader:await Source.connect(dir);
    if(session)sessions.set(selected,session);
    /* @elseNative */const session=await Batch.connect(destination),selected=session.reader;
    sessions.set(selected,session);/* @endNative *//* @endRound *//* @trial */const selected=await Pilot.select();/* @done *//* @normal */const selected=await Source.connect(dir);/* @defaultEnd */
    if(folder?.state.link)check(!await selected.overlaps(folder.state.link.dir),'Disconnect the overlapping backup folder before selecting this source.');
    /* @directory */if(!Object.keys(selected.errors).length)return await cardTools(target?resume:undefined).connect(session,matched?.remembered);
    if(matched?.remembered)return;
    if(w.cards?.active||w.cardOperation)throw Error('The four memories are incomplete. Check the card in your camera.');
    /* @endDirectory */source=selected;live=false;draw();
    const failed=Object.entries(source.errors);
    if(target&&(target==='all'?!failed.length:!source.errors[target]))return await resume();
    if(failed.length)return dialog('Read-only folder · '+(4-failed.length)+' of 4 available',
      each(failed,([n,error])=>warn('M'+n+' · '+error))+
      (failed.some(([,error])=>error==='Missing file')?'<p>Register missing slots using Camera Settings 1 → Memory on the camera.</p>':'')+
      '<p>Reconnect the card after correcting the files. Other valid slots can still be read.</p>');
    /* @native */if(session?.paired)return toast('Four memories verified · Review required before writing.');
    if(session)return toast('Four memories verified · Open Backups to verify a Mac folder.');
    /* @endNative */toast('Four memories verified · Read only');
  }catch(e){
    if(e.name==='AbortError')return;
    /* @directory */if(!matched?.remembered&&e.name!=='AbortError')return dialog('Could not connect SD card',warn(e.message)+
      '<p>Choose the original card or 7M3N. Registration needs the whole card. Check the connection before continuing.</p>');/* @endDirectory *//* @native */if(matched?.remembered)return;
    if(e instanceof destination.PathMismatch)return matchFolder(e);/* @endNative */
    dialog('Could not open folder',warn(e.name==='NotFoundError'?'Could not find the Sony memory folder.':e.message)+
      '<p>Choose the SD card or a folder along PRIVATE → SONY → SETTING → 7M3N. If Chrome blocks the card itself, open PRIVATE instead. Your previous source is unchanged.</p>');
  }
}
const suppliedLooks=()=>{ /* @integrated */return require('./local-data').looks;/* @endIntegrated */return []};
const catalog=require('./catalog-ui').create({esc,icon,btn,select,fmt,detail,draw,workspace:()=>w,
  looks:suppliedLooks,
  connected:id=>{ /* @directory */return sessions.get(source)?.reader.cardId===id;/* @endDirectory */return false},
  action:catalogAction});
const Recipes=require('./recipes');
async function catalogAction(cmd,item,recent){
  const initial=w,version=w.version;
  function ready(){
    check(w===initial&&w.version===version&&!unsaved&&!w.cardOperation&&!w.recovery,'Finish recovery or reopen the item before editing.');
  }
  const ask=(title,body,ok,go)=>dialog(title,body,ok,()=>{ready();return go()});
  const named=(title,name,go,extra='')=>{
    ask(title,label('Name',input('libName',name,'autofocus'))+extra,'Save',()=>{
      const next=value('libName').trim();
      check(next&&next.length<=160,'Enter a name up to 160 characters.');
      return go(next);
    });
    $('#libName').select();
  };
  const returnTo=(pageName,id)=>{
    if(id)recent(id);page=pageName;packageOrigin=null;allFields=false;draw();window.scrollTo(0,0);
  };
  const chooseSlot=(title,go,extra='',occupied=false)=>{
    const list=slots.filter(n=>!occupied||w.drafts[n]);
    check(list.length,'Create a shooting setup in Memory Manager first.');
    ask(title,label('Destination',select('libTarget',list.map(n=>[n,'M'+n+' · '+describe(w.drafts[n])]),item?.n||slot))+
      extra,occupied?'Preview changes':'Continue',()=>go(+value('libTarget')));
  };
  const fields=(s,keys,before)=>keys.map(k=>'<p>'+esc(C.fields[k].label)+' · '+
    (before?esc(fmt(k,before[k]))+' → ':'')+esc(fmt(k,s[k]))+(C.fields[k].wb&&!B.eligible(k,s[k])?' · Check on camera':'')+'</p>').join('');
  if(cmd==='export'||item?.type==='legacy'){
    const single=cmd==='export';
    return dialog(single?'Export shooting setup?':'Export workspace?',single?esc(item.name)+' · v'+item.r.number+' includes this saved profile and its settings.':
      'The file includes your local setups, drafts, sets and backups.','Export',()=>handleClick(single?'exportOne:'+item.r.id:'export'));
  }
  if(cmd==='snapshot'){
    const snapshot=w.backups.find(b=>b.id===item.snapshot);
    check(snapshot,'Open Backups to check this snapshot.');
    await S.verifySnapshot(snapshot);
    return dialog('Last verified settings','<p>Local backup · '+esc(time(snapshot.date))+' · Current card contents may differ.</p>'+
      each(snapshot.items,i=>{
        const {s,file}=C.decoded(M.unpack(i.data),i.slot);
        return detail('M'+i.slot+(s?'':' · '+esc(file.family)+' · Read only'),s?
          fields(s,C.keys.filter(k=>!C.fields[k].bank)):
          each(file.fields,f=>'<p>'+esc(f.name+' · '+f.value+' · '+f.grade)+' '+esc(f.note)+'</p>'));
      }));
  }
  if(item?.card){
    /* @directory */
    returnTo('backups',item.id);
    if(cmd==='backups')return cardTools().handle('history',item.card.id);
    return cardTools().handle('localManager',item.card.id);
    /* @endDirectory */
  }
  ready();
  if(cmd==='new'||cmd==='open'&&['slot','profile'].includes(item.type)){
    return chooseSlot(cmd==='new'?'Start a setup':'Assign '+esc(item.name),n=>{
      const d=cmd==='new'?A.fresh():item.d&&(!item.r||!item.edited||checked('edits').length)?copy(item.d):L.pin(item.r);
      const errors=C.saveConflicts(effective(w,d));
      check(!errors.length,errors.join(' · '));
      return protectDrafts(same(d,w.drafts[n])?[]:[n],'Replace the M'+n+' draft?','Replace draft',async()=>{
        ready();await change('Assign M'+n,x=>{x.drafts[n]=d});
        slot=n;returnTo('home',item?.id);
      });
    },item?.edited?box('edits',1,'Include this slot’s adjustments',true):'');
  }
  const {type,id,name,r,t,p,recipe}=item;
  if(cmd==='star'){
    return change(null,x=>{
      const prefs=r&&type==='profile'?x.prefs:(x.catalog??={stars:[],recipes:[]});
      const key=type==='profile'?r.profile:item.starKey;
      prefs.stars=prefs.stars.includes(key)?prefs.stars.filter(v=>v!==key):[...prefs.stars,key];
    });
  }
  if(cmd==='color'){
    const current=Palette.describe(item.color);
    const choices=Palette.choices.some(c=>c.id===current.id)?Palette.choices:[...Palette.choices,current];
    ask('Change color','<fieldset class="saveColors"><legend>'+esc(name)+'</legend><div>'+each(choices,c=>
      '<input type="radio" name="libTint" data-swatch="'+c.id+'" value="'+c.id+'" aria-label="'+esc(c.name)+'" title="'+esc(c.name)+'" '+(c.id===current.id?'checked':'')+'>')+'</div></fieldset>',
      'Apply',()=>change(type==='pp'?'Set color':null,x=>{
        const [color]=checked('libTint');
        check(Palette.valid(color),'Select a color.');
        if(type==='pp')A.updateTab(x,p.family,{color});
        else (x.prefs.colors??={})[r.profile]=color;
      }));
    return paintSwatches(modal);
  }
  if(cmd==='archive'||cmd==='restore'){
    const hide=cmd==='archive';
    if(t)return archiveMemories(t.id,hide);
    await change(type==='pp'?'Package visibility':null,x=>{
      if(type==='pp')A.setArchived(x,p.family,hide,true);
      else if(type==='profile')L.setProfileArchived(x,r.profile,hide);
      else x.catalog.recipes.find(y=>y.id===recipe.id).archived=hide;
    });
    return toast(name+(hide?' archived':' restored'));
  }
  if(cmd==='rename')return named('Rename',name,async next=>{
    await change(t||type==='pp'?'Rename '+name:null,x=>{
      const unique=(list,test)=>check(!list.some(y=>test(y)&&y.name.trim().toLowerCase()===next.toLowerCase()),'That name is in use.');
      if(t){
        unique(x.sets,y=>y.id!==t.id);
        const i=x.sets.findIndex(y=>y.id===t.id);
        x.sets[i]={...t,name:next};
      }else if(type==='pp'){
        unique([...A.packages(x),...A.tabs(x,true).map(y=>y.p)],y=>y.family!==p.family);
        A.updateTab(x,p.family,{name:next});
      }else if(recipe){
        unique(x.catalog.recipes,y=>y.id!==recipe.id);
        x.catalog.recipes.find(y=>y.id===recipe.id).name=next;
      }else L.renameProfile(x,r.profile,next);
    });
    toast(type==='pp'?'Renamed draft · Save in Picture Profiles':'Renamed to '+next);
  });
  if(t){
    if(cmd==='open')return chooseMemories(t.id,()=>returnTo('home'));
    return named('Copy memory set',W.uniqueName(w.sets,name),async next=>{
      let saved;
      await change('Copy memory set',x=>{
        const prior=x.working;
        for(const n of slots)if(t.drafts[n]&&!t.draft)C.verifySave(effective(x,t.drafts[n]),n);
        saved=W.saveSet(x,next,t.drafts,null,!!t.draft);x.working=prior;
      });
      await verifyStored(saved,'sets');recent('set/'+saved.id);toast(next+' saved');
    });
  }
  if(cmd==='open'&&recipe)return chooseSlot('Apply '+esc(name),n=>{
    const {before,after,draft,changes}=Recipes.preview(w,w.drafts[n],recipe.settings);
    if(!changes.length)return dialog('Already matches','M'+n+' already uses these settings.');
    ask('Apply to M'+n+'?',fields(after,changes,before)+(after.format===1?'<p>RAW stays selected. Choose JPEG to see the rendered look.</p>':'')+
      '<p>Only the local draft changes. Check camera support in Memory Manager before writing.</p>','Apply to draft',async()=>{
        await change('Apply '+name,x=>{x.drafts[n]=draft});slot=n;returnTo('home',id);toast('Applied to M'+n);
      });
  },'',true);
  if(cmd==='capture'||recipe){
    const settings=recipe?.settings||Recipes.capture(item.s);
    Recipes.validate(settings);
    return named('Save Creative Style recipe',W.uniqueName(w.catalog?.recipes||[],name),async next=>{
      const saved={id:L.id(),name:next,settings:copy(settings),date:L.now(),number:1,archived:false};
      await change(null,x=>{
        const list=(x.catalog??={stars:[],recipes:[]}).recipes;
        check(W.uniqueName(list,next)===next,'That look name is in use.');
        list.push(saved);
      });
      recent('style/'+saved.id);toast(next+' saved');
    },fields(settings,Object.keys(settings))+'<p>Only the listed settings are included. Custom white balance measurements stay on the camera.</p>');
  }
  if(type==='pp'||type==='bank'||id==='factory'){
    const show=()=>{bank=item.n||1;returnTo('packages',id);$('#ppname'+bank)?.focus()};
    if(cmd==='open'&&!item.older&&(type==='pp'||item.parent?.startsWith('pp/'))){
      await change('Open Picture Profiles',x=>A.activate(x,p));return show();
    }
    return named('Copy all ten Picture Profiles',A.copyName(w,p),async next=>{
      let saved;
      await change('Copy Picture Profiles',x=>{
        check(!A.packageNames(x).has(next.toLowerCase()),'That name is in use.');
        saved=P.save(x,{...p,name:next},true);A.activate(x,saved,item.color||undefined);
      });
      await verifyStored(saved,'packages');show();recent('pp/'+saved.family);
    });
  }
  const meta=item.index!=null?L.starter(item.index):r;
  return named('Save shooting setup',W.uniqueName(w.revisions,name),async next=>{
    let saved;
    await change(null,x=>{
      L.checkProfileName(x,next);C.verifySave(item.s);
      const bundle=item.d?.bundle||r?.bundle;
      saved=L.save(x,{...meta,name:next,bundle,includePP:bundle?true:meta?.includePP},item.s,null,{preserveInactive:true});
      if(item.color)(x.prefs.colors??={})[saved.profile]=item.color;
    });
    await verifyStored(saved,'revisions');recent('rev/'+saved.id);toast(next+' saved');
  });
}

let renderedHeader;
function draw(focus){
  if(!w)return;
  if(page==='studio'&&!w.studio)page='library';
  const old=document.activeElement,restore=focus||old?.id,oldA=old?.dataset?.a;
  const scroll=$('.matrix,.sheet'),pos=[scroll?.scrollLeft||0,scroll?.scrollTop||0],details=new Set([...app.querySelectorAll('details')].map((d,i)=>d.open?i+'|'+d.firstElementChild.textContent:null));
  const screens={catalog:catalog.render,home,packages,library,sets,grid,trials,backups,settings,help,studio};
  let switcher='',interrupted=w.recovery||w.cardOperation?warn('Interrupted operation. Keep your original files and review recovery before proceeding.'):'';
  /* @lab */
  switcher=btn('workspace',demo?'Demo mode':'Local workspace','badge',false,'Switch workspace · '+(demo?'Demo mode':'Local workspace'));
  if(w.recovery)interrupted='<div class="alert">Simulated installation interrupted. '+btn('recover','Review recovery')+'</div>';
  /* @end */
  /* @trial */
  switcher='<strong>M4 test · Browser files only</strong>';
  if(w.cardOperation)interrupted='<div class="alert">M4 needs verification. Reconnect the same source. '+btn('verifyM4','Review recovery','',!source)+'</div>';
  /* @done *//* @round */
  if(destination.label)switcher='<strong>'+esc(destination.label)+'</strong>';
  /* @directory */if(page==='home'&&canReview()&&!sessions.get(source)?.paired){
    const whole=sessions.get(source)?.whole;
    interrupted='<div class="quickGuide">'+(whole?
      'Keep the card inserted. Before you write, choose a backup folder on your computer. '+btn('folderPick','Choose backup folder'):
      'You can read memories here. To set up backups, select the SD card itself. '+btn('pickSource','Select whole card'))+'</div>';
  }/* @endDirectory */
  /* @directory */if(page==='home'&&sessions.get(source)?.paired)interrupted=cardTools().prompt();/* @endDirectory */if(w.cardOperation)interrupted='<div class="alert">Reconnect the same source to check progress. '+btn('batchRecovery','Review recovery','',!source)+'</div>';
  /* @integrated */if(w.cardOperation?.schema==='setup-1')interrupted='<div class="alert">Setup interrupted. Keep the card and backup. '+btn('pickSource','Check original card')+'</div>';/* @endIntegrated *//* @endRound */const header=`<header><div class="brand">${btn('collapse',icon('menu'),'quiet',false,'Toggle navigation')}<strong>α7 <b>III</b></strong><span>Profile Manager</span></div>${extended?'':sourceBar()}
   <div class="tools">${switcher}${/* @lab */extended?btn('connect',icon('camera')+(live?'Simulated card':'Connect demo'),'primary'):/* @end */''}</div></header>`;
  const layout=`<div class="layout ${extended?'':'simple'} ${w.prefs.collapsed?'mini':''}"><aside><nav>${each(Object.entries(nav),([k,[ic,title]])=>btn('page:'+k,icon(ic)+'<span>'+title+'</span>',page===k||k==='library'&&page==='studio'?'active':'',false,title))}</nav>
   <div class="lower"><div class="history">${each(['undo','redo'],k=>btn(k,icon(k), 'quiet',!w[k].length,k+' '+(w[k].at(-1)?.label||'')))}</div>
   <div id="status"></div>
   <small><span id="cache">${/* @shared *//* @native *//* @elseNative */'Test session'/* @endNative *//* @endShared *//* @offline */offline?'● Offline ready':'Preparing offline cache'/* @endOffline */}</span><br>Build ${buildID}</small></div></aside>
   <main><div id="update" class="alert" ${updateReady?'':'hidden'}>Update ready. Wait until saving finishes, close all manager tabs and installed windows, then reopen at this address. Keep site data.</div>${unsaved?'<div class="alert">Not saved. Storage failed or another window has newer data. '+btn('retry','Retry')+btn('pending','Export edits')+'</div>':''}
   ${interrupted}
   ${guides()}
   ${screens[page]()}</main></div>`;
  // A draft edit should not recreate the card controls or restart their hover styles.
  const previous=app.querySelector(':scope > .layout');
  if(previous&&header===renderedHeader){
    detachPalette($('#swatches'));
    previous.outerHTML=layout;
  }else{
    app.innerHTML=header+layout;
    renderedHeader=header;
  }
  /* @directory */updateCardBar();/* @endDirectory */
  const access=app.querySelector('header .sourceBar:not(.cardBar) .readOnly');
  if(access){
    const label=accessLabel();
    if(access.textContent!==label)access.textContent=label;
  }
  status();
  if(page==='catalog')catalog.restore();
  paintSwatches(app);
  const currentTab=$('.packageTabs [aria-selected="true"]');
  if(currentTab)currentTab.parentElement.scrollIntoView({block:'nearest',inline:'nearest'});
  if(search)for(const el of app.querySelectorAll('[data-search]'))el.hidden=!el.dataset.search.includes(search.toLowerCase());
  app.querySelectorAll('details').forEach((d,i)=>{if(details.has(i+'|'+d.firstElementChild.textContent))d.open=true});
  const viewport=$('.matrix,.sheet');
  if(viewport&&scroll&&viewport.className===scroll.className){viewport.scrollLeft=pos[0];viewport.scrollTop=pos[1]}
  const target=restore&&document.getElementById(restore)||oldA&&app.querySelector('[data-a="'+CSS.escape(oldA)+'"]');
  if(target){target.focus({preventScroll:true});if(focus)(target.closest('td')||target).scrollIntoView({block:'nearest',inline:'nearest'})}
}
function comparison(n){
  const d=w.drafts[n],encoded=w.scan?.files[n];
  if(!encoded||!d)return null;
  const s=state(d),plan=B.review(encoded,n,s),rs=Object.values(plan.rows);
  const unknown=rs.filter(r=>r.old==null||r.request==null||r.before!=='Tested').length;
  const diff=rs.filter(r=>r.old!=null&&r.request!=null&&r.before==='Tested'&&r.old!==r.request).length;
  return {plan,diff,unknown,label:!diff&&!unknown?'Compared settings match':diff+' differences · '+unknown+' unresolved'};
}
const P=require('./packages');
const packageOf=d=>!extended&&d?A.assigned(w,d):d?.bundle||rev(d)?.bundle;
const ppTitle=(n,p,s=p?.values,full=false)=>W.look(w,n,s,p,full);
const namesFor=d=>packageOf(d)?.names||W.labels(w,state(d));
const packageTitle=p=>p?p.name+(w.packages.some(v=>v.id===p.id)?' · v'+p.number:' · Local copy'):'Individual banks';
const packagePairs=()=>[...w.packages].reverse().map(p=>[p.id,packageTitle(p)]);
const expanded=new Set(),editInactive=new Set();
let differences=false,mark=true,activeOnly=false,query='',packageOrigin=null,updateReady=false;
const sections=[
  ['Exposure',['family','mode','aperture','shutter','iso','meter']],
  ['Focus & drive',['focus','videoFocus','area','drive']],
  ['Image quality',['format','raw','quality','size','aspect']],
  ['White balance',['wb','kelvin','ab','gm']],
  ['Picture Profile',['package','pp']],
  ['Creative Style',['box','style']],
  ['DRO / Auto HDR',['dr']],
  ['Picture Effect',['effect']],
  ['Recording',['record','play','fps']],
  ['Audio & proxy',['audio','level','proxy']],
  ['Stabilization',['steady','adjust','focal']]
];
function sectionKeys(i){
  const [name]=sections[i];
  return C.keys.filter(k=>i===1?['Focus','Drive'].includes(C.fields[k].group):C.fields[k].group===name);
}
function rowKey(k,s){return ['ab','gm'].includes(k)?k+s.wb:k}
function paintSwatches(root){
  for(const el of root.querySelectorAll('[data-swatch]')){
    const {start,end}=Palette.describe(el.dataset.swatch);
    el.style.setProperty('--tint',start);
    el.style.setProperty('--end',end||start);
    if(end)el.classList.add('blended');
  }
}
function colorButton(target,value,packageName='',inactiveFamily=''){
  const id=inactiveFamily?'color-'+inactiveFamily:target==='package'?'packageColor':'color'+target;
  const action=inactiveFamily?'packageTint:'+inactiveFamily:'palette:'+target;
  const label=(target==='package'?packageName+' color':'M'+target+' setup color')+' · '+Palette.describe(value).name;
  return `<button type="button" id="${id}" class="colorButton" data-a="${action}" data-swatch="${value}" aria-label="${label}" title="${label}" aria-haspopup="dialog" aria-expanded="false"><i></i></button>`;
}
function usedColors(target){
  if(target==='package')return new Set(A.tabs(w).filter(t=>t.family!==bench().family).map(t=>t.color.toLowerCase()));
  const current=rev(w.drafts[target])?.profile;
  const used=A.profiles(w).filter(r=>r.profile!==current).map(r=>A.color(w,{rid:r.id},1));
  for(const n of slots)if(n!==+target&&w.drafts[n]?.local)used.push(A.color(w,w.drafts[n],n));
  return new Set(used.map(v=>v.toLowerCase()));
}
function detachPalette(menu){
  // A redraw can detach the popover before its close event arrives.
  if(menu?.parentNode===app)app.removeChild(menu);
}
function openPalette(target){
  const trigger=$(target==='package'?'#packageColor':'#color'+target);
  if(trigger.popoverTargetElement?.matches(':popover-open'))return trigger.popoverTargetElement.hidePopover();
  const current=Palette.describe(trigger.dataset.swatch),used=usedColors(target);
  const menu=document.createElement('div');
  menu.id='swatches';menu.popover='auto';menu.setAttribute('role','dialog');
  menu.setAttribute('aria-label',target==='package'?'Set color':'M'+target+' setup color');
  const group=(name,items)=>'<h3>'+name+'</h3><div class="swatchGrid">'+each(items,({name,id})=>{
    const selected=current.id===id,taken=used.has(id);
    const hint=name+(selected?' · Selected':'')+(taken?' · In use':'');
    return `<button type="button" data-a="tint:${target}:${id}" data-swatch="${id}" class="${taken?'used':''}"
      aria-pressed="${selected}" title="${hint}" aria-label="${hint}">${selected?icon('check'):''}</button>`;
  })+'</div>';
  menu.innerHTML=group('Solid colors',Palette.solids)+group('Gradients',Palette.gradients)+
    '<div class="swatchKey"><span>'+esc(current.name)+'</span><small>In use</small></div>';
  app.append(menu);paintSwatches(menu);
  trigger.popoverTargetElement=menu;
  trigger.setAttribute('aria-expanded','true');
  menu.addEventListener('toggle',e=>{
    if(e.newState!=='closed')return;
    if(trigger.popoverTargetElement===menu){
      trigger.popoverTargetElement=null;
      trigger.setAttribute('aria-expanded','false');
    }
    detachPalette(menu);
  });
  menu.showPopover({source:trigger});
  const rect=trigger.getBoundingClientRect(),gap=8;
  menu.style.left=Math.max(gap,Math.min(innerWidth-menu.offsetWidth-gap,rect.left+rect.width/2-menu.offsetWidth/2))+'px';
  menu.style.top=Math.max(gap,Math.min(rect.bottom+gap,innerHeight-menu.offsetHeight-gap))+'px';
  const buttons=[...menu.querySelectorAll('button')];
  const caption=menu.querySelector('.swatchKey span');
  const preview=e=>{const b=e.target.closest('button');if(b)caption.textContent=Palette.describe(b.dataset.swatch).name};
  menu.addEventListener('pointerover',preview);
  menu.addEventListener('focusin',preview);
  menu.addEventListener('pointerleave',()=>caption.textContent=current.name);
  menu.addEventListener('keydown',e=>{
    const step={ArrowRight:1,ArrowLeft:-1,ArrowDown:6,ArrowUp:-6}[e.key];
    if(!step)return;
    e.preventDefault();
    buttons[(buttons.indexOf(e.target)+step+buttons.length)%buttons.length].focus();
  });
  (menu.querySelector('[aria-pressed=true]')||buttons[0]).focus({preventScroll:true});
  caption.textContent=current.name;
}
function chooseColor(target,value){
  const trigger=$(target==='package'?'#packageColor':'#color'+target);
  $('#swatches').hidePopover();trigger.focus({preventScroll:true});
  if(trigger.dataset.swatch.toLowerCase()===value)return;
  if(target==='package')return change('Set color',x=>A.activate(x,bench(),value));
  return change(null,x=>A.setColor(x,+target,value));
}
function colorSelect(id,choices,current,attrs){
  const dot=tint=>'<i aria-hidden="true"'+(tint?' data-swatch="'+esc(tint)+'"':'')+'></i>';
  const chips=tint=>Array.isArray(tint)?'<span class="slotColors" aria-hidden="true">'+each(tint,dot)+'</span>':tint?dot(tint):'';
  return `<select class="colorSelect" id="${id}" ${attrs}><button type="button"><selectedcontent></selectedcontent></button>`+
    each(choices,([key,name,tint,tag])=>`<option value="${esc(key)}" ${key===current?'selected':''} ${!key?'disabled':''}>${chips(tint)}<span>${esc(name)}</span>${tag?'<small>'+esc(tag)+'</small>':''}</option>`)+'</select>';
}
function packageSelect(ctx,p){
  if(!extended){
    const tabs=A.tabs(w,true),colors=new Map(tabs.map(t=>[t.family,t.color]));
    const hidden=new Set(tabs.filter(t=>t.archived).map(t=>t.family));
    const list=A.packages(w).filter(x=>!hidden.has(x.family)),saved=list.find(x=>x.id===p?.id);
    const match=saved&&same(p,saved);
    const label=p?(p.name+(hidden.has(p.family)?' · Archived':saved&&!match?' · Edited':!saved&&list.some(x=>x.family===p.family)?' · Earlier save':'')):'Current looks';
    return colorSelect('package'+ctx,[...(!match?[['',label,colors.get(p?.family)]]:[]),...list.map(x=>[x.id,x.name,colors.get(x.family)]),
      ...(!p||p.name!=='Factory settings'||!A.sameBank(p,C.defaults)?[['factory','Factory settings']]:[])],
      match?p.id:'','data-package="'+ctx+'" aria-label="M'+ctx+' PP set"');
  }
  const current=w.packages.find(x=>x.id===p?.id);
  const s=ctx==='studio'?w.studio.settings:state(w.drafts[ctx]);
  const modified=current&&(!same(current.names,p.names)||P.bankKeys.some(k=>s[k]!==current.values[k]));
  return select('package'+ctx,[['',packageTitle(p)+(modified?' · Edited':'')],...packagePairs().filter(([id])=>id!==p?.id||modified),
    ['edit','Edit this package…']],'','data-package="'+ctx+'" aria-label="Picture Profile set '+ctx+'"');
}
async function archiveShootingProfile(n){
  const r=rev(w.drafts[n]),latest=L.latest(w,r.profile);
  await change(null,x=>L.setProfileArchived(x,r.profile,true));
  toast(latest.name+' archived. Current assignments stay in place. Undo available.');
}
async function restoreShootingProfile(profile){
  await change(null,x=>L.setProfileArchived(x,profile,false));
  toast(L.latest(w,profile).name+' restored · Available in M1–M4');
}
function archivedShootingProfiles(){
  const profiles=A.profiles(w,true);
  archiveList('Archived shooting setups',profiles.map(r=>({
    name:r.name,color:A.color(w,{rid:r.id}),action:'restoreProfile:'+r.profile,
    note:'v'+r.number+(profiles.some(x=>x.name===r.name&&x.profile!==r.profile)?' · '+r.profile.slice(0,5):'')
  })));
}
function lookControl(n,d,s){
  if(s?.family)return btn('jumpField:'+n+':pp',esc(s.pp?ppTitle(s.pp,packageOf(d),s,true):'Picture Profile off'),'lookChoice',false,'Go to M'+n+' Picture Profile');
  const look=s?Recipes.describe(w,s,packageOf(d),Recipes.available(w,suppliedLooks())):null;
  const name=look?.name||'Choose a setup first',sub=look?.set||look?.kind||'Look';
  const hint=esc('M'+n+' look · '+name+' · '+sub);
  return `<button type="button" class="lookChoice" data-a="look:${n}" aria-controls="looks${n}" aria-expanded="false"
    title="${hint}" aria-label="${hint}" ${!d||w.cardOperation||w.recovery?'disabled':''}>
    <span>${esc(name)}<small>${esc(sub)}</small></span>▾</button>`+
    '<div class="lookMenu" id="looks'+n+'" popover="auto" role="group" aria-label="M'+n+' looks"></div>';
}
// Changing the tab or browsing another PP set is provisional until a bank is chosen.
function showLooks(n,tab,choice='current'){
  const menu=$('#looks'+n),d=w.drafts[n],s=state(d),trigger=menu.previousElementSibling;
  if(!tab&&menu.matches(':popover-open'))return menu.hidePopover();
  tab??=s.pp?'pp':'style';
  const toggle=(key,text)=>'<button type="button" data-a="lookTab:'+n+':'+key+'" aria-pressed="'+(tab===key)+'">'+text+'</button>';
  const option=(action,text,on,info='')=>btn(action,'<span aria-hidden="true">'+(on?'✓':'')+'</span><span>'+esc(text)+'</span><small>'+esc(info)+'</small>','lookOption'+(on?' on':''));
  let body='';
  if(tab==='style'){
    const supplied=suppliedLooks(),all=Recipes.available(w,supplied);
    body=option('lookOff:'+n,'Use current Creative Style',s.pp===0&&s.effect===0&&!all.some(r=>Recipes.matches(s,r)),fmt('style',s.style))+
      each(all,r=>option(supplied.includes(r)?'look:'+n+':'+supplied.indexOf(r):'customLook:'+n+':'+r.id,
        r.name,Recipes.matches(s,r),supplied.includes(r)?'Included':'My recipe'));
    if(!all.length)body+='<p>Save a Creative Style recipe from a setup in the Library.</p>';
  }else{
    const current=packageOf(d),visible=new Set(A.tabs(w).map(t=>t.family));
    const sets=A.packages(w).filter(p=>visible.has(p.family)&&!same(p,current));
    const options=[['current',(current?.name||'Slot looks')+' · Current'],...sets.map(p=>[p.id,p.name])];
    if(!current||current.name!=='Factory settings'||!A.sameBank(current,C.defaults))options.push(['factory','Factory defaults']);
    const p=choice==='current'?current:choice==='factory'?P.factory():sets.find(v=>v.id===choice);
    body=label('Picture Profile set',select('lookSet'+n,options,choice,'data-look-set="'+n+'"'))+
      option('lookOff:'+n,'Picture Profile off',s.pp===0&&!s.effect,'Keep slot banks')+
      each(C.banks,b=>option('chooseBank:'+n+':'+b,'PP'+b+' · '+(p?.names||namesFor(d))[b-1],choice==='current'&&s.pp===b));
  }
  menu.innerHTML='<div class="lookTabs">'+toggle('style','Creative Style')+toggle('pp','Picture Profile')+'</div>'+
    '<div class="lookList">'+body+'</div>'+btn('browseLooks','Browse Looks ↗','link');
  if(!menu.matches(':popover-open'))menu.showPopover({source:trigger});
  placeProfileMenu(menu);
  menu.querySelector(choice==='current'?'[aria-pressed=true]':'select').focus({preventScroll:true});
  const active=menu.querySelector('.lookOption.on');
  if(active)active.parentElement.scrollTop=Math.max(0,active.offsetTop-active.parentElement.clientHeight+active.offsetHeight);
}
async function pickLook(action,n,key){
  const d=w.drafts[n],menu=$('#looks'+n);
  check(d&&menu&&!w.cardOperation&&!w.recovery,'Finish recovery and choose a setup first.');
  if(action==='lookTab')return showLooks(n,key);
  if(action==='look'&&key===undefined)return showLooks(n);
  const choice=value('lookSet'+n);
  menu.hidePopover();menu.previousElementSibling.focus({preventScroll:true});
  /* @integrated */if(action==='look')return setupTools().looks(n,key);/* @endIntegrated */
  if(action==='customLook'){
    const r=w.catalog?.recipes.find(v=>v.id===key&&!v.archived);
    check(r,'Choose an available recipe.');
    const plan=Recipes.preview(w,d,r.settings);
    if(!plan.changes.length)return toast('M'+n+' already matches.');
    await change('M'+n+' · '+r.name,x=>{x.drafts[n]=plan.draft});
    return toast('M'+n+' · '+r.name+' applied to draft. Undo available.');
  }
  const b=action==='lookOff'?0:+key;
  check(action==='lookOff'||C.banks.includes(b),'Choose PP1–PP10.');
  const next=copy(d),s=state(d);
  if(b&&choice!=='current'){
    const p=choice==='factory'?P.factory():A.packages(w).find(v=>v.id===choice);
    check(p,'Choose a saved Picture Profile set.');
    P.apply(next,p);
  }
  L.edit(w,next,{pp:b,...(s.effect?{effect:0}:{})});
  const after=state(next);
  if(b&&after.dr===2)throw Error('Switch Auto HDR off before choosing a Picture Profile.');
  if(same(next,d))return;
  const commit=()=>change('M'+n+' · Active look',x=>{x.drafts[n]=next});
  if(d.exception&&!next.exception)return dialog('Return to '+fmt('format',after.format),diff(s,after),'Apply both',commit);
  return commit();
}
function columnHead(n){
  const d=w.drafts[n],r=rev(d),s=state(d),older=r?.profile&&L.latest(w,r.profile)!==r;
  const profiles=A.profiles(w),archived=r?.profile&&w.prefs.archived.includes(r.profile);
  const options=profiles.map(x=>[x.id,profiles.some(v=>v.profile!==x.profile&&v.name===x.name)?x.name+' · '+x.profile.slice(0,5):x.name,A.color(w,{rid:x.id},n)]);
  if(!r?.id)options.unshift(['',d?'Unnamed setup':'Select setup…',d&&A.color(w,d,n)]);
  else if(archived)options.unshift(['',r.name,A.color(w,d,n),'Archived']);
  else if(older)options.unshift([r.id,r.name+' · Earlier save',A.color(w,d,n)]);
  const archive=r?.profile?(archived?
    btn('restoreColumnProfile:'+n,'Restore','link',false,'Restore '+r.name+' from M'+n):
    btn('archiveProfile:'+n,'Archive','link',false,'Archive M'+n+' shooting setup')):'';
  const rename=r?.profile?btn('renameProfile:'+n,'Rename','link',false,'Rename M'+n+' shooting setup'):'';
  const duplicate=r?.profile?btn('copyProfile:'+n,'Create a copy','link',!!C.saveConflicts(s).length,'Create a copy of M'+n+' shooting setup'):'';
  const apply=r?.profile?btn('applyProfile:'+n,'Apply to another setup…','link',!profiles.some(x=>x.profile!==r.profile)):'';
  const history=r?.profile?btn('profileHistory:'+n,'Version history','link'):'';
  const create=btn('newColumn:'+n,d&&!r?.profile?'+ New':'+ New setup','newProfile',false,'New setup in M'+n);
  const actions=r?.profile?`<button type="button" id="profileMenu${n}" class="profileTrigger" popovertarget="profileActions${n}"
      aria-label="M${n} setup actions" title="M${n} setup actions">${icon('menu')}</button>
    <div id="profileActions${n}" class="profileActions" popover="auto" role="group" aria-label="M${n} setup actions">
      <div>M${n} · ${esc(r.name)}</div>${create}${rename}${duplicate}${apply}${history}${archive}
    </div>`:create;
  const changed=A.modified(w,d);
  const summary=s?fmt('mode',s.mode).split(' · ')[0]+' / '+medium(s):'Empty';
  return `<th class="memory m${n}${d?'':' empty'}" scope="col" ${d?'data-swatch="'+A.color(w,d,n)+'"':''}>
    <div class="coltop"><div class="slotId"><b>M${n}</b><span title="${esc(summary)}">${esc(summary)}</span></div>
    ${changed?'<small>'+(d.local?'Draft':'Edited')+'</small>':''}
    ${d?colorButton(n,A.color(w,d,n)):''}${actions}</div>
    ${colorSelect('assign'+n,options,archived?'':r?.id||'','data-assign="'+n+'" aria-label="M'+n+' shooting setup" '+(r?.profile?'title="'+esc(r.name)+(archived?' · Archived':'')+'" ':'')+(!profiles.length?'disabled':''))}
    ${lookControl(n,d,s)}${columnActions(n,d,s,changed)}</th>`;
}
function transferState(n,d,s){
  const err=source?.errors[n];let t=null;
  /* @lab */ if(!source)t=A.transfer(w,n); /* @end */
  const readBlocked=!!err||!!w.recovery||!!w.cardOperation;
  const invalid=!d||!!C.saveConflicts(s).length;
  let loaded=source?d&&source.loaded[n]&&A.sameSettings(source.loaded[n],s):t?.loaded;
  let written=false;
  /* @directory */
  const match=source&&!readBlocked&&!invalid&&require('./card-ui').slotMatch(source,n,s);
  loaded||=match;
  written=!!(match&&sessions.get(source)?.paired&&canReview());
  /* @endDirectory */
  return {err:err||(mismatch(n,s)&&!unrecognized(n)?'This build needs conversion templates to change M'+n+' from '+(source.videos?.[n]?.family||'Photo')+' to '+fmt('family',s.family)+'.':''),t,readBlocked,invalid,loaded,written};
}
function columnActions(n,d,s,changed){
  const {err,t,readBlocked,invalid,loaded,written}=transferState(n,d,s);
  const saved=d&&!changed&&!unsaved;
  const save=saved?btn('storeColumn:'+n,icon('check')+'Saved','saveColumn synced',true,'M'+n+' setup saved in library'):
    btn('storeColumn:'+n,'Save','saveColumn',invalid||unsaved,'Save M'+n+' setup');
  const protectedSlot=unrecognized(n)?source.videos[n]:null;
  if(protectedSlot)return '<div class="cardActions">'+save+
    btn('readColumn:'+n,'View '+esc(protectedSlot.family),'',readBlocked,'View read-only M'+n)+
    btn('cardReview:'+n,'Write','',true,'M'+n+' is read-only')+'</div>'+warn(err);
  const read=btn('readColumn:'+n,loaded?icon('check')+'Loaded':icon('readCard')+'Read',loaded?'synced':'',
    readBlocked/* @directory */||!!loaded/* @endDirectory */,
    /* @directory */loaded?'M'+n+' loaded · Matches the last verified card settings':/* @endDirectory */'Read M'+n+(loaded?' again':''));
/* @lab */
  const write=t?.current?btn('writeColumn:'+n,icon('check')+'Current','synced',true,'M'+n+' matches the simulated file'):
    t?.differences?btn('checkColumn:'+n,'Review ('+t.differences.length+')','partial',false,'M'+n+' written with differences'):
    btn('writeColumn:'+n,icon('writeCard')+'Write','',!!source||!d||!!w.recovery||!!C.saveConflicts(s).length,
      source?'Write M'+n+' · Physical writing disabled':'Write M'+n);
  return '<div class="cardActions">'+save+read+write+'</div>'+warn(err)+
    (t?.differences?'<small class="retained">Written with differences</small>':'');
/* @end */
  /* @native */if(sessions.get(source)?.paired){
    const blocked=invalid||!canReview()||mismatch(n,s);
    const write=/* @directory */written?btn('cardReview:'+n,icon('check')+'Written','synced',true,'M'+n+' writable settings match the last verified card file'):
      /* @endDirectory */btn('cardReview:'+n,icon('writeCard')+'Write','',blocked,
        sessions.get(source).onePicker?'Write M'+n+' only':'Review changes for M'+n+' before writing');
    return '<div class="cardActions">'+save+read+write+'</div>'+warn(err);
  }
  /* @endNative */const review=btn('cardReview:'+n,'Review','',invalid||!canReview(),
    'Review M'+n+' · '+(canReview()?'No physical writes':'Connect four valid memories first'));
  return '<div class="cardActions">'+save+read+review+'</div>'+warn(err);
}
function memoryHead(n){
  if(!extended)return columnHead(n);
  const d=w.drafts[n],r=rev(d),s=state(d),p=packageOf(d);
  const update=d&&L.latest(w,r.profile)!==r;
  const newer=p&&w.packages.some(v=>v.family===p.family&&v.number>p.number);
  const stats=w.scan&&(w.scan.errors[n]||comparison(n)?.label||'No draft');
  return `<th scope="col" class="memory m${n} ${slot===n?'selected':''}">
    <button class="cap" data-a="slot:${n}" aria-pressed="${slot===n}"><span><b class="chip">M${n}</b>${s?esc(fmt('mode',s.mode).split(' · ')[0])+' / '+medium(s):'Empty'}</span>
    <strong>${esc(d?.name||r?.name||'Unassigned')}</strong>
    <small>${s?esc(ppTitle(s.pp,p,s)):'Choose a shooting setup'}</small></button>
    ${s?btn('menu:'+n,'•••','quiet pin',false,'M'+n+' actions'):''}
    ${update?btn('upgrade:'+n,'Update available','link'):''}${newer?btn('upgradePP:'+n,'New set version','link'):''}
    ${stats?btn('compare:'+n,(live?'':'History · ')+esc(stats),'scan'):''}</th>`;
}
/* @lab */
function workspaceGuide(filled){
  if(demo)return '<div class="guide">Exploring examples · Demo and Local save separately in this browser. '+btn('workspace','Build my first set →','link')+'</div>';
  if(!filled.length)return '<div class="guide">Start with M1. Choose a scenario, format and look. Save and assign, then try A/S pair. '+btn('workspace','Explore examples','link')+'</div>';
  const set=W.current(w);
  return set&&setInfo(set).draft?warn('Draft set · Repair any conflicts and use Update set → Save ready set to enable simulation.'):'';
}
/* @end */
function emptySlot(n){
  return '<div class="start">'+(currentProfiles().length?btn('assignEmpty:'+n,'Assign profile','empty'):'')+
    btn('first:'+n,'Start from scenario',currentProfiles().length?'link':'empty')+
    btn('blank:'+n,'Create blank','link')+btn('importFor:'+n,'Import profile','link')+'</div>';
}
function firstProfile(n){
  slot=n;draw();
  function refreshStart(){
    const s=L.starter(+value('scenario')).settings;
    $('#startLook').innerHTML=label('Active look',select('initialPP',[0,...C.banks].map(b=>[b,ppTitle(b,null,s,true)]),s.pp));
  }
  dialog('Start M'+n,label('Scenario',select('scenario',L.starters.map(([name],i)=>[i,name]),0))+
    label('File format',select('initialFormat',Object.entries(C.fields.format.options),0))+'<div id="startLook"></div>'+
    '<p>These are starting points for testing. Review settings before assigning.</p>','Edit M'+n,()=>{
      const t=L.starter(+value('scenario'));
      Object.assign(t.settings,{pp:+value('initialPP'),format:+value('initialFormat')});
      return begin(t,false,n);
    },false,el=>{if(el.id==='scenario')refreshStart()});
  refreshStart();
}
function previewAlias(b,name){
  draw();
  const affected=ds=>Object.entries(ds).filter(([,d])=>!packageOf(d)).map(([n])=>'M'+n).join(', ');
  const sets=w.sets.flatMap(s=>[s,s.previous].filter(Boolean)).map(s=>[setName(s),affected(s.drafts)]).filter(([,ns])=>ns);
  const next={prefs:{names:[...w.prefs.names]}};next.prefs.names[b-1]=name;
  const list=w.revisions.filter(r=>!r.bundle&&r.includePP!==false);
  const trials=w.trials.filter(t=>!find(w,t.rid)?.bundle).map(t=>t.name);
  dialog('Change shared PP'+b+' label?', '<p>Unpackaged looks only. Named packages and local copies keep their labels. Parameters stay unchanged.</p>'+
    '<p>Current slots · '+(affected(w.drafts)||'None')+(w.studio&&!w.studio.bundle?' · Editor draft':'')+'</p>'+
    (trials.length?'<p>Comparisons · '+esc(trials.join(', '))+'</p>':'')+
    table(['Set','Affected slots'],each(sets,([title,ns])=>row([esc(title),ns])))+
    table(['Revision','Current','Proposed'],each(list,r=>row([esc(revLabel(r)),esc(ppTitle(b,null,r.settings,true)),esc(W.look(next,b,r.settings,null,true))]))),
    'Change shared label',()=>change(null,x=>x.prefs.names[b-1]=name));
}
function jumpTo(i,n=slot,key){
  query='';activeOnly=differences=false;slot=n;page='home';expanded.add(i);draw();
  const target=document.getElementById(key?'cell'+n+'-'+key:'band'+i);
  if(target){target.focus({preventScroll:true});target.scrollIntoView({block:'center',inline:'nearest'})}
}
function quickLooks(n,s,r,p){
  const favs=w.prefs.favorites[r.profile]||[],active=s.pp;
  return '<div class="quick">'+(active?'<small>'+esc(W.tone(active,s))+(ppTitle(active,p,s).endsWith('Check name')?' · Check name':'')+'</small>'+
    btn('favorite:'+n+':'+active,favs.includes(active)?'★':'☆','link',false,'Toggle favorite PP'+active):'')+
    each(favs,b=>btn('quick:'+n+':'+b,'PP'+b,'quiet'+(active===b?' accent':''),!!s.effect,ppTitle(b,p,s,true)))+'</div>';
}
// These are local editing permissions only. Camera transfer checks are independent.
function storedSection(k){
  const f=C.fields[k];
  if(f.style||f.box!=null)return 5;
  if(f.wb||k==='priority'||k==='kelvin')return 3;
  if(f.effect)return 7;
  if(['dro','hdr'].includes(k))return 6;
  if(['raw','quality','size','noise','manualCrop'].includes(k))return 2;
  if(['aperture','shutter','low','high','threshold','meterFace','meterSize','meterPoint'].includes(k))return 0;
}
function storedReason(k,s){
  const f=C.fields[k];
  if(f.wb&&f.wb!==s.wb)return 'Stored white balance';
  if(k==='priority'&&s.wb!==1)return 'Stored AWB priority';
  if(k==='kelvin'&&s.wb!==14)return 'Choose Temperature / Filter for white balance';
  if(k==='manualCrop'&&s.crop)return 'Stored manual crop';
  return C.locked(k,s);
}
function unavailableChoice(k,v,s){
  return k==='play'&&v===0&&s.fps===8||k==='fps'&&v===8&&s.play===0||
    k==='drive'&&(v===1||v>=6)||k==='dr'&&v===2&&(s.format!==0||!!s.pp||s.drive!==0)||
    k==='effect'&&v===10&&s.drive!==0||k==='drive'&&v>0&&(s.dr===2||s.effect===10);
}
// Basic follows the active camera settings even when Advanced editing is unlocked.
function basicAvailable(k,s){
  const key=k==='package'?'pp':rowKey(k,s);
  const field=C.fields[key];
  if(key==='family')return true;
  if(!field||storedReason(key,s))return false;
  return Object.keys(field.options).some(v=>+v!==s[key]&&!unavailableChoice(key,+v,s));
}
const unavailable='<td class="vacant" aria-label="Unavailable"></td>';
function editorLock(k,s,ctx){
  if(k==='family'&&ctx.startsWith('cell'))return '';
  if(!C.applies(k,s))return C.locked(k,s);
  if(extended||!ctx.startsWith('cell'))return C.locked(k,s);
  const i=storedSection(k);
  if(i==null)return C.locked(k,s);
  if(C.monochrome(k,s))return 'Monochrome';
  if(expanded.has(i)&&editInactive.has(i))return;
  return storedReason(k,s);
}
const advancedMark='<span class="advancedMark" role="img" aria-label="Advanced only" title="Advanced only">+</span>';
function sectionBand(i,open){
  const name=sections[i][0];
  const mode=(text,on)=>`<button data-a="section${text}:${i}" type="button" aria-pressed="${on}">${text}</button>`;
  const controls=i===4?'<b>Picture Profile</b>':
    btn('expand:'+i,(open?'⌄':'›')+' &nbsp; '+name,'quiet')+
    `<div class="sectionMode" role="group" aria-label="${esc(name)} view">${mode('Basic',!open)}${mode('Advanced',open)}</div>`+
    (open?'<span class="modeKey">'+advancedMark+' Advanced only</span>'+inactiveToggle(i):'');
  return `<tr id="band${i}" tabindex="-1" class="band"><th colspan="5"><div>${controls}</div></th></tr>`;
}
// Different columns can show different WB presets, named styles or boxes in Basic.
// Mark the row when all columns agree, otherwise mark just the advanced cells.
function visibility(open,states,inBasic){
  if(!open||extended)return {header:'',cell:()=>''};
  const basic=states.map(s=>typeof inBasic==='function'?s&&inBasic(s):inBasic);
  if(!basic.some(Boolean))return {header:advancedMark,cell:()=>''};
  return {header:'',cell:n=>basic[n-1]?'':advancedMark};
}
function inactiveToggle(i){
  if(!sectionKeys(i).some(k=>storedSection(k)===i))return '';
  return `<label class="box inactiveToggle"><input id="inactive${i}" name="inactive" value="${i}" type="checkbox" ${editInactive.has(i)?'checked':''} aria-label="${esc(sections[i][0])} · Edit inactive settings">Edit inactive settings</label>`;
}
function styleSelector(n,s,d,open){
  const selected=C.styleChoice(s),base=P.base(rev(d),d),changed=selected!==C.styleChoice(base);
  const options=C.fields.style.order.map(id=>['style'+id,fmt('style',id)]);
  for(let i=0;i<6;i++){
    const base=s['base'+i];
    if(open||base!=null||selected==='box'+i)options.push(['box'+i,'Box '+(i+1)+' · '+fmt('style',base),base==null]);
  }
  if(!selected)options.unshift(['','Unknown · check camera',true]);
  const reason=C.locked('box',s);
  const target=s.effect?'effect':'pp';
  const reset=changed&&!reason&&C.styleChoice(base)?btn('resetStyle:'+n,'↶','link',false,'Reset M'+n+' Creative Style'):'';
  return '<div class="field '+(changed?'changed':'')+'">'+select('cell'+n+'-creative',options,selected,
    'data-creative="'+n+'" aria-label="M'+n+' Creative Style" '+(reason?'disabled':''))+reset+'</div>'+
    (reason?btn('jumpField:'+n+':'+target,esc(reason),'link styleHint'):
      open&&selected?btn('jumpField:'+n+':'+(s.box===255?selected+'_0':'base'+s.box),'Go to adjustments ↓','link styleHint'):'');
}
function styleRows(open,states,ds){
  const row=(title,cell,marker='')=>'<tr><th scope="row"><div><span>'+esc(title)+'</span>'+marker+'</div></th>'+each(slots,n=>ds[n]&&!states[n-1].family?cell(n,states[n-1],ds[n]):'<td class="vacant">—</td>')+'</tr>';
  const canSelect=s=>basicAvailable('box',s);
  if(!open&&!states.some(s=>s&&canSelect(s)))return '';
  const selector=visibility(open,states,canSelect);
  let html=row('Creative Style',(n,s,d)=>!open&&!canSelect(s)?unavailable:
    '<td>'+selector.cell(n)+styleSelector(n,s,d,open)+'</td>',selector.header);
  function settingsRow(title,key){
    const ks=states.map(s=>s&&key(s));
    if(!ks.some(k=>C.fields[k]))return '';
    const level=visibility(open,states,s=>!storedReason(key(s),s));
    return row(title,(n,s,d)=>{
      const k=ks[n-1];
      if(!C.fields[k])return unavailable;
      const active=open&&!storedReason(k,s);
      return '<td class="'+(active?'activeStyle':editorLock(k,s,'cell'+n)?'inactive':'')+'">'+
        level.cell(n)+control(k,s,d,'cell'+n,true)+(active?'<small>Active</small>':'')+'</td>';
    },level.header);
  }
  if(open){
    for(const k of sectionKeys(5)){
      if(k==='box'||k==='style')continue;
      html+=settingsRow(C.fields[k].label,()=>k);
    }
  }else{
    const current=s=>canSelect(s)?C.styleChoice(s):'';
    html+=settingsRow('Base style',s=>current(s).startsWith('box')?'base'+s.box:null);
    for(const [i,title] of ['Contrast','Saturation','Sharpness'].entries()){
      html+=settingsRow(title,s=>{
        const k=current(s)+'_'+i;
        return C.fields[k]&&!C.monochrome(k,s)?k:null;
      });
    }
  }
  return html;
}
function memoryControls(states,filled,view){
  const active=W.current(w),locked=!!(w.cardOperation||w.recovery||unsaved);
  const complete=filled.length===slots.length;
  const controls=slots.map(n=>transferState(n,w.drafts[n],states[n-1]));
  const invalid=filled.some(n=>controls[n-1].invalid);
  const saved=active&&!active.draft&&!unsaved&&slots.every(n=>same(active.drafts[n],w.drafts[n]));
  const loaded=!!source&&controls.every(c=>c.loaded&&!c.readBlocked);
  const written=controls.every(c=>c.written);
  let writable=false;
  /* @directory */writable=!!(sessions.get(source)?.paired&&sessions.get(source).onePicker&&canReview());/* @endDirectory */
  const archived=w.sets.filter(t=>t.archived).length;
  const menu=active||archived?`<button type="button" class="profileTrigger" id="memoryMenu" popovertarget="memoryActions"
      aria-label="Memory set actions" title="Memory set actions" ${locked?'disabled':''}>${icon('menu')}</button>
    <div id="memoryActions" class="profileActions" popover="auto" role="group" aria-label="Memory set actions">
      <div>${active?esc(active.name):'Memory sets'}</div>
      ${active?btn('renameMemories','Rename','link')+btn('copyMemories','Create a copy','link',!filled.length||invalid)+
        btn('archiveMemories','Archive','link'):''}
      ${archived?btn('archivedMemories','Archived ('+archived+')','link'):''}
    </div>`:'<span>M1–M4</span>';
  const sets=w.sets.filter(t=>!t.archived).sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true,sensitivity:'base'}));
  const choices=[['','Memory set'],['new','＋ New set…'],
    ...sets.map(t=>[t.id,t.name+(Object.keys(t.drafts).length<4?' · '+Object.keys(t.drafts).length+'/4':'')+(t.draft?' · Draft':''),
      slots.map(n=>t.drafts[n]?A.color(w,t.drafts[n],n):null)])];
  const button=(action,text,done,match,disabled,hint,style='')=>
    btn(action,match?icon('check')+done:text,style+(match?' synced':''),locked||!!match||disabled,hint);
  const incompatible=slots.some(n=>unrecognized(n)||mismatch(n,states[n-1]));
  if(incompatible)writable=false;
  const why=incompatible?'Check memory types and conversion templates':!complete?'Assign all four memories first':invalid?'Resolve the highlighted settings first':
    !writable?'Connect a writable card and set up backups':'Write changed slots to the card';
  return '<div class="setStripe" aria-hidden="true">'+each(slots,n=>'<i data-swatch="'+A.color(w,w.drafts[n],n)+'"></i>')+'</div>'+
    '<div class="setHeading"><h1>Memory Manager</h1>'+menu+'</div>'+
    '<div class="setPicker">'+icon('stack')+colorSelect('memorySet',choices,active?.id||'',
      'aria-label="Memory set" title="'+esc(active?setName(active):'Choose a memory set')+'" '+(locked?'disabled':''))+'</div>'+
    '<div class="cardActions setActions">'+
    button('storeMemories','Save','Saved',saved,!filled.length||invalid,saved?'Memory set saved':'Save assigned slots as a memory set','saveColumn')+
    button('readAll',icon('readCard')+'Read all','Loaded',loaded,controls.some(c=>c.readBlocked),loaded?'All four memories match the card':'Read all four memories from the card')+
    button('writeAll',icon('writeCard')+'Write all','Written',written,!writable||!complete||invalid,written?'All writable settings match the card':why)+'</div>'+
    '<div class="switch" role="group" aria-label="All sections">'+
    view('basic','Basic',!sections.some((_,i)=>i!==4&&expanded.has(i)))+
    view('advancedAll','Advanced',sections.every((_,i)=>i===4||expanded.has(i)))+'</div>'+
    (w.prefs.archived.length?btn('archivedProfiles','Archived ('+A.profiles(w,true).length+')','link'):'');
}
// A reader owns a verified snapshot. Closing or switching cards discards
// the view. Inspecting codes never changes a draft.
const unrecognized=n=>source?.videos?.[n]&&!['Movie','S&Q'].includes(source.videos[n].family);
const mismatch=(n,s)=>source&&!source.errors[n]&&s&&!require('./conversion').available(n,s.family)&&s.family!==({Movie:1,'S&Q':4}[source.videos?.[n]?.family]??0);
const showInspector=new WeakSet(),rawVideo=new WeakSet();
const hasVideo=()=>!!source?.videos&&Object.keys(source.videos).length>0;
function videoSheet(){
  const profiles=slots.map(n=>source.videos[n]);
  const rows=require('../editor/web/a7iii/campro').videoRows(profiles);
  const heads=each(slots,n=>{
    const item=source.videos[n],problem=source.errors[n];
    const text=name=>item?.fields.find(f=>f.name===name)?.value;
    const caption=problem||(!item?'Open Memory Manager to edit':
      [text('File format'),text('Record setting')||text('Playback')].filter(Boolean).join(' · ')||'Check the type codes');
    return '<th scope="col" id="videoHead'+n+'" tabindex="-1" class="memory videoHead"><div class="coltop"><b>M'+n+'</b>'+
      '<small>'+(problem?'Check file':item?'Read only':'Photo')+'</small></div><strong>'+
      esc(problem?'Unavailable':item?.family||'Stills')+'</strong><small>'+esc(caption)+'</small>'+
      (item&&!problem?btn('readColumn:'+n,'Recheck','link',!!(w.cardOperation||w.recovery),'Recheck M'+n):'')+'</th>';
  });
  let last='';
  const body=each(rows,r=>{
    const band=r.group===last?'':'<tr class="sheetGroup"><th colspan="5">'+esc(r.group)+'</th></tr>';
    last=r.group;
    return band+'<tr><th scope="row">'+esc(r.name)+'</th>'+each(r.cells,(f)=>{
      if(!f)return '<td class="vacant">—</td>';
      const raw=f.offsets.map(i=>'0x'+i.toString(16).padStart(4,'0').toUpperCase()).join(' / ')+' · '+f.raw;
      const note=[f.grade==='Observed'?'':f.grade,f.note].filter(Boolean).join(' · ');
      return '<td data-grade="'+f.grade+'"><span>'+esc(f.value)+'</span>'+
        (note?'<small>'+esc(note)+'</small>':'')+'<code>'+esc(raw)+'</code></td>';
    })+'</tr>';
  });
  return '<div class="sheet videoSheet"><table aria-label="Read-only card settings"><thead><tr><th class="corner">'+
    '<h1>Video settings</h1>'+btn('showDrafts','Memory Manager →','link')+
    '<label class="box"><input type="checkbox" id="videoRaw" '+(rawVideo.has(source)?'checked':'')+'> Show codes</label></th>'+heads+
    '</tr></thead><tbody>'+body+'</tbody></table></div>';
}

function home(){
  if(!extended&&hasVideo()&&showInspector.has(source))return videoSheet();
  const ds=w.drafts,states=slots.map(n=>state(ds[n])),filled=slots.filter(n=>ds[n]);
  const labels={assign:'Shooting setup',package:'PP set',pp:'Active Picture Profile',ab:'Amber / Blue',gm:'Green / Magenta'};
  const active=states[slot-1];
  const canPair=extended&&(active&&!C.conflicts(active).length||w.revisions.some(r=>!C.conflicts(P.base(r,{})).length));
  function different(k){
    const values=filled.map(n=>{
      const s=states[n-1],d=ds[n];
      if(k==='package')return JSON.stringify(packageOf(d));
      if(k==='pp')return ppTitle(s.pp,packageOf(d),s,true);
      if(k==='assign')return d.rid;
      return s[rowKey(k,s)];
    });
    return new Set(values).size>1;
  }
  function line(k,level,basicOnly=false){
    const varies=different(k);
    if(differences&&!varies&&k!=='assign')return '';
    const f=C.fields[k],title=labels[k]||(f.bank?C.parameters[f.i][0]:f.label);
    const copyable=extended&&(f||k==='ab'||k==='gm')&&filled.length>1;
    return `<tr class="${mark&&varies?'distinct':''}"><th scope="row"><div><span>${f?.bank?'<span class="ppIndex">PP'+f.bank+'</span> ':''}${esc(title)}</span>${level?.header||''}${copyable?btn('copyRow:'+k,'⇉','lineCopy',false,'Copy '+title):''}</div></th>${each(slots,n=>{
      const s=states[n-1],d=ds[n],r=rev(d);
      if(k==='assign')return '<td>'+(s?select('assign'+n,[[r.id,revLabel(r)],...currentProfiles().filter(x=>x.id!==r.id).map(x=>[x.id,revLabel(x)]),['choose','All revisions…']],r.id,'data-assign="'+n+'" aria-label="M'+n+' shooting setup"'):emptySlot(n))+'</td>';
      if(!s)return '<td class="vacant">—</td>';
      if(C.fields[rowKey(k,s)]&&!C.applies(rowKey(k,s),s))return unavailable;
      if(basicOnly&&!basicAvailable(k,s))return unavailable;
      if(k==='package')return '<td>'+packageSelect(n,packageOf(d))+
        (!extended&&packageOf(d)&&!s.pp&&!s.effect?'<small>Choose PP1–PP10 to use this set.</small>':'')+'</td>';
      const key=rowKey(k,s),reason=C.fields[key]&&editorLock(key,s,'cell'+n);
      const mp=k==='size'&&s.crop?C.mp({...s,crop:0,manualCrop:0})+' MP full · '+C.mp({...s,crop:0,manualCrop:1})+' MP APS-C':'';
      const preset=f?.wb||(k==='kelvin'?14:k==='priority'?1:null);
      const activeWB=preset&&preset===s.wb;
      const i=C.fields[key]&&storedSection(key);
      const activeOption=!extended&&i!=null&&editInactive.has(i)&&!storedReason(key,s);
      return '<td class="'+(activeWB?'activeWB':activeOption?'activeOption':reason?'inactive':'')+'">'+(level?.cell?.(n)||'')+(C.fields[key]?control(key,s,d,'cell'+n,true,basicOnly):'—')+
        (k==='fps'?'<small>'+esc(C.sqDuration(s))+' · no audio</small>':'')+
        (k==='record'&&C.proxyLocked(s)?'<small>Proxy off for this format</small>':'')+
        (k==='pp'&&C.logWarning(s)?'<small>'+esc(C.logWarning(s))+'</small>':'')+
        (k==='effect'&&s.effect?'<small>Turn off this effect to use Creative Style, DRO or a Picture Profile.</small>':'')+(activeWB?'<small class="wbActive">Active</small>':'')+(extended&&k==='pp'?quickLooks(n,s,r,packageOf(d)):'')+(mp?'<small>'+mp+'</small>':'')+(k==='format'&&d.exception?'<small>Temporary · JPEG only</small>':'')+'</td>';
    })}</tr>`;
  }
  const rows=each([0,8,1,2,10,9,3,4,5,6,7],i=>{
    const [name,basic]=sections[i];
    if(!extended&&(i===5||i===6||i===7)&&!states.some(s=>s&&!s.family))return '';
    if(!extended&&i>=8&&!states.some(s=>s&&basic.some(k=>C.applies(k,s))))return '';
    const fixed=!extended&&i===4;
    const open=!fixed&&(expanded.has(i)||!!query);
    const divider=i===0?'Shooting settings':i===3?'Look settings':'';
    const band=extended?'':(divider?'<tr class="sheetGroup"><th colspan="5">'+divider+'</th></tr>':'')+sectionBand(i,open);
    if(!extended&&i===5)return band+styleRows(open,states,ds);
    const basicOnly=!extended&&!open;
    const wbExpanded=i===3&&open;
    const keys=wbExpanded?sectionKeys(i):fixed?basic:[...basic,...sectionKeys(i).filter(k=>!basic.includes(k))];
    const shown=k=>{
      const f=C.fields[k];
      if(f&&!extended&&!states.some(s=>s&&C.applies(k,s)))return false;
      if(!open&&!basic.includes(k))return false;
      if(basicOnly&&!filled.some(n=>basicAvailable(k,states[n-1])))return false;
      if(activeOnly&&!filled.some(n=>{
        const s=states[n-1],key=rowKey(k,s);
        return !C.fields[key]||(!C.locked(key,s)&&(!f?.bank||s.pp===f.bank));
      }))return false;
      if(f?.wb&&activeOnly&&!filled.some(n=>states[n-1].wb===f.wb))return false;
      const text=[name,labels[k],f&&keyName(k),k==='pp'?'active picture profile':k==='wb'?'awb':'',
        f?.bank&&'PP'+f.bank].join(' ').toLowerCase();
      return query.toLowerCase().trim().split(/\s+/).every(q=>text.includes(q));
    };
    const visible=keys.filter(shown),changed=keys.filter(different);
    const hidden=changed.filter(k=>!visible.includes(k)&&!(C.fields[k]?.wb&&visible.includes(k.slice(0,2))&&filled.every(n=>states[n-1].wb===C.fields[k].wb)));
    let contents=each(visible.filter(k=>!C.fields[k]?.bank),k=>{
      const inBasic=filled.length?s=>basic.some(b=>rowKey(b,s)===k)&&basicAvailable(k,s):basic.includes(k);
      return line(k,visibility(open,states,inBasic),basicOnly);
    });
    if(i===4&&open)contents+=each(C.banks,b=>{
      const ks=visible.filter(k=>C.fields[k]?.bank===b);
      if(!ks.length)return '';
      const params=each(ks,k=>line(k));
      const labelsDiffer=new Set(filled.map(n=>ppTitle(b,packageOf(ds[n]),states[n-1],true))).size>1;
      return params||labelsDiffer?'<tr class="subbank"><th>PP'+b+'</th>'+each(slots,n=>'<td>'+(ds[n]?btn('rename:'+n+':'+b,esc(ppTitle(b,packageOf(ds[n]),states[n-1],true))+' ✎','link'):'—')+'</td>')+'</tr>'+params:'';
    });
    if((query||fixed)&&!contents)return '';
    if(wbExpanded&&!extended)contents='<tr class="wbNote"><th>Stored presets</th><td colspan="4">Check Edit inactive settings to adjust other presets without changing white balance. Amber / Blue steps by 0.5 and Green / Magenta by 0.25. All shifts save locally. Review includes only verified changes.</td></tr>'+contents;
    if(!extended)return band+contents;
    const count=hidden.length?btn('reveal:'+i,hidden.length+' hidden difference'+(hidden.length===1?'':'s'),'link'):'';
    return `<tr id="band${i}" tabindex="-1" class="band"><th colspan="5"><div>${btn('expand:'+i,(open?'⌄':'›')+' &nbsp; '+name,'quiet')}${count}${i===4?btn('advanced','Compare banks','link',!active)+btn('openPackages','Package editor ↗','link'):''}${btn('copyPart:'+i,'Copy section','quiet',filled.length<2)}</div></th></tr>${contents}`;
  });
  const advanced=expanded.size===sections.length;
  const warnings=each(filled,n=>{
    const s=states[n-1],errors=C.saveConflicts(s);
    return errors.length?warn('M'+n+' · '+errors.join(' · '))+(s.iso===0&&s.low!=null&&s.high!=null&&s.low>s.high?btn('jumpField:'+n+':low','Edit M'+n+' ISO limits'):'')+(C.jpegNeeded(s)&&s.format!==0?btn('exception:'+n,'Review temporary JPEG only · M'+n):''):'';
  });
  if(!extended){
    const view=(action,label,on)=>`<button type="button" data-a="${action}" aria-pressed="${on}" class="${on?'on':''}">${label}</button>`;
    const corner=memoryControls(states,filled,view);
    const examples=/* @lab */demo?'<div class="quickGuide">Exploring examples '+btn('workspace','Switch to my workspace','link')+'</div>':/* @end */'';
    return (hasVideo()?'<div class="videoSwitch">'+btn('showVideo','View card settings')+'</div>':'')+
      examples+warnings+'<div class="sheet"><table><thead><tr><th class="corner">'+corner+'</th>'+each(slots,memoryHead)+
      '</tr></thead><tbody>'+rows+'</tbody></table></div>';
  }
  /* @lab */
  return heading('Memory Manager',workingLine()+(w.scan?' · '+(live?'Simulated card · ':'Historical scan · ')+time(w.scan.date):''),
    btn('pair','A/S pair','',!canPair)+btn('load',icon('down')+'Load set','',!w.sets.length)+
    (W.current(w)?btn('replaceSet:'+w.working.id,'Update set','primary'):'')+btn('saveSet',icon('up')+(W.current(w)?'Save as':'Save set'),'',!filled.length))+
    workspaceGuide(filled)+
    (live?'<div class="bar connected">Simulated files only<div class="tools">'+btn('scan','Rescan')+btn('disconnect','Disconnect')+btn('review','Review installation','primary',!!w.recovery||Object.keys(w.scan.errors).length>0)+'</div></div>':'')+
    (live&&w.scan.errors[4]?warn('M4 · '+w.scan.errors[4]+' · All installs and restores blocked. Rescan to end this diagnostic.')+registration(w.scan.errors[4]):'')+
    (comparing?comparePanel():'')+
    warnings+
    `<div class="bar sheetbar"><div class="switch">${btn('basic','Basic',!expanded.size?'on':'')+btn('advancedAll','Advanced',advanced?'on':'')}</div>
    ${input('findSetting',query,'type="search" placeholder="Find setting or PP…" aria-label="Find setting"')+select('jumpSection',[['','Jump to…'],...sections.map(([name],i)=>[i,name])],'','aria-label="Jump to section"')+select('scope',[[0,'All stored settings'],[1,'Active settings']],+activeOnly,'aria-label="Settings shown"')}
    ${box('highlight',1,'Highlight differences',mark)+box('onlyDiff',1,'Differences only',differences)}
    <div class="tools">${btn('slotTools','M'+slot+' actions','',!active)+btn('saveDraft','Save M'+slot+' profile','',!active)}</div></div>
    <div class="sheet"><table><thead><tr><th class="corner">${icon('sliders')}<br>Settings<small>${filled.length} of 4 assigned</small></th>${each(slots,memoryHead)}</tr></thead>
    <tbody>${line('assign')}${rows||'<tr><td colspan="5">No matching rows. Clear search or filters.</td></tr>'}</tbody></table></div>`;
  /* @end */
}
function slotTools(){
  const d=draft(),r=rev(d),s=state(d),p=packageOf(d);
  const fav=w.prefs.favorites[r.profile]||[];
  dialog('M'+slot+' · '+esc(r.name),'<div class="tools">'+btn('saveDraft','Save setup')+btn('selectRev','Assign revision')+btn('copyGroups','Copy settings')+btn('advanced','Compare banks')+btn('clear','Unassign')+'</div>'+
    '<h3>'+esc(packageTitle(p))+'</h3><div class="tools">'+btn('fromSlot','Edit this package')+btn('restoreBanks','Reset to package')+btn('look:0','PP Off','',!!s.effect)+'</div>'+
    each([...C.banks].sort((a,b)=>Number(fav.includes(b))-Number(fav.includes(a))),b=>'<div class="look">'+btn('fav:'+b,icon('star',fav.includes(b)),'quiet '+(fav.includes(b)?'accent':''),false,'Favorite PP'+b)+
      btn('look:'+b,esc(ppTitle(b,p,s,true))+(s.pp===b?' · Active':''),'lookbtn',!!s.effect)+btn('rename:'+slot+':'+b,'Rename','link')+'</div>')+
    '<h3>Overrides</h3>'+overridePanel(d));
}
function copyRows(k,index){
  const ns=slots.filter(n=>w.drafts[n]);
  const shift=k==='ab'||k==='gm';
  const ks=k?[k]:sectionKeys(index);
  dialog(k?'Copy '+(shift?(k==='ab'?'Amber / Blue':'Green / Magenta'):esc(keyName(k))):'Copy '+sections[index][0],label('Source',select('rowSource',ns.map(n=>[n,'M'+n+' · '+describe(w.drafts[n])]),ns.includes(slot)?slot:ns[0]))+
    '<h3>Destinations</h3>'+each(ns,n=>box('dest',n,'M'+n+' · '+esc(describe(w.drafts[n]))))+
    '<p>Copies stored values, including inactive controls. Missing values stay unchanged.</p>','Preview',()=>{
    const from=+value('rowSource'),dest=checked('dest').map(Number),changes={};
    check(dest.length&&!dest.includes(from),'Choose separate destinations');
    const s=state(w.drafts[from]),entries=Object.fromEntries(ks.map(key=>rowKey(key,s)).filter(key=>C.valid(key,s[key])).map(key=>[key,s[key]]));
    check(Object.keys(entries).length,'No supported values');
    for(const n of dest){
      const d=copy(w.drafts[n]);
      if(index===4){
        const source=packageOf(w.drafts[from]);
        d.bundle=source?copy(source):P.build('Slot copy',W.labels(w,s),s);
        d.bundle.values=P.values(s);
      }
      changes[n]=L.edit(w,d,shift?{[rowKey(k,state(d))]:s[rowKey(k,s)]}:entries);
    }
    stage('Copy from M'+from,changes);
  });
}
const factoryDraft=P.factory;
function bench(){return w.workbench||(extended?w.packages.at(-1):A.tabs(w).at(-1)?.p)||factoryDraft()}
function packageSaveButton(dirty,invalid){
  return !dirty&&!unsaved?btn('savePackage',icon('check')+'Saved','synced',true):
    btn('savePackage','Save','primary',invalid||unsaved);
}
function tabBar(p,errors,all){
  const list=all.filter(t=>!t.archived);
  const count=all.length-list.length;
  const tabs=each(list,({family,color,p:item,dirty})=>{
    const on=family===p.family,name=esc(item.name.trim()||'Untitled set');
    const menu=on?`<div id="packageActions" class="profileActions" popover="auto" role="group" aria-label="${name} actions">
      <div>${name}</div>${btn('renamePackage','Edit name')+btn('copyPackage','Create a copy','',!!errors.length)+btn('archivePackage','Archive')}
    </div>`:'';
    return `<div class="packageTab" data-swatch="${color}">
      ${colorButton('package',color,name,on?'':family)}
      <button type="button" role="tab" id="tab-${family}" data-a="packageTab:${family}" aria-controls="lookPanel"
        aria-selected="${on}" tabindex="${on?0:-1}" title="${name}"><span>${name}</span>${dirty?'<small>Draft</small>':''}</button>
      <button type="button" class="profileTrigger" data-a="packageMenu:${family}" ${on?'popovertarget="packageActions"':''}
        title="${name} actions" aria-label="${name} actions">${icon('menu')}</button>${menu}
    </div>`;
  });
  const archived=count?btn('archivedPackages','Archived ('+count+')','quiet'):'';
  if(!list.length)return panel('No open sets','<div class="tools">'+btn('newPackage','+ New set','primary')+archived+'</div>');
  return '<div class="tabStrip"><div class="packageTabs" role="tablist" aria-label="Picture Profile sets">'+tabs+'</div>'+
    btn('newPackage','+','addTab',false,'New set')+archived+'</div>'+
    '<section class="lookPanel" id="lookPanel" role="tabpanel" aria-labelledby="tab-'+p.family+'">';
}
function renamePackage(){
  const p=bench();
  dialog('Edit set name',label('Set name',input('renamePackageName',p.name,'autofocus')),'Apply',async()=>{
    const name=value('renamePackageName').trim();
    check(name,'Enter a set name.');
    if(name===p.name)return close();
    const taken=x=>x.family!==p.family&&x.name.trim().toLowerCase()===name.toLowerCase();
    check(!A.packages(w).some(taken)&&!A.tabs(w,true).some(t=>taken(t.p)),'That set name is already in use. Check Archived for hidden sets.');
    await editPackage('Rename set',draft=>draft.name=name);
    $('#tab-'+p.family)?.focus({preventScroll:true});
  });
  $('#renamePackageName').select();
}
async function archivePackage(){
  const p=bench();
  await change('Archive set',x=>A.setArchived(x,p.family,true));
  toast((p.name.trim()||'Package')+' archived. Your drafts are safe. Undo available.');
}
function archiveList(title,entries){
  dialog(title,each(entries,({name,color,action,note})=>
    '<div class="archiveItem"><i aria-hidden="true" data-swatch="'+color+'"></i>'+
      '<span>'+esc(name)+(note?' <small>'+esc(note)+'</small>':'')+'</span>'+
      btn(action,'Restore','',false,'Restore '+name)+'</div>'));
  paintSwatches(modal);
}
function archivedPackages(){
  archiveList('Archived sets',A.tabs(w,true).filter(t=>t.archived).map(({p,dirty,color,family})=>({
    name:p.name.trim()||'Untitled set',color,action:'restorePackage:'+family,note:dirty?'Draft':''
  })));
}
async function restorePackage(family){
  await change('Restore set',x=>A.setArchived(x,family,false));
  $('#tab-'+family)?.focus({preventScroll:true});
  toast('Set restored');
}
async function openTab(family){
  const tabs=A.tabs(w),item=tabs.find(t=>t.family===family);
  if(family)check(item,'Unknown package');
  let next=item?.p;
  if(!next){
    next=factoryDraft();
    const used=A.packageNames(w);
    next.name='New set';
    for(let i=2;used.has(next.name.toLowerCase());i++)next.name='New set '+i;
  }
  if(!item||bench().family!==family)await change(item?'Switch set':'New set',x=>A.activate(x,next));
  $('#tab-'+next.family)?.focus({preventScroll:true});
}
function copyPackage(){
  const p=bench();
  dialog('Create a copy',label('Set name',input('copyName',A.copyName(w,p),'autofocus'))+
    '<p>Copy all ten looks, their names, the tab color and your current edits into a new tab.</p>','Save',async()=>{
      const name=value('copyName');
      let saved;
      await change(null,x=>{saved=A.duplicatePackage(x,p,name)});
      await verifyStored(saved,'packages');
      $('#tab-'+saved.family)?.focus({preventScroll:true});
      toast(saved.name+' saved');
    });
  $('#copyName').select();
}
function ppActions(p){
  const source=ppClip?.family===p.family?ppClip.from:null;
  const copied=ppClip?'Copied from '+esc(ppClip.name.trim()||'Untitled set')+' · PP'+ppClip.from:'';
  return '<tr class="ppActions"><th scope="row">'+(ppClip?'<small class="clipSource" role="status" title="'+copied+'">'+copied+'</small>'+btn('clearPP','Clear copy','quiet'):'Parameters')+'</th>'+
    each(C.banks,b=>{
      const isSource=b===source;
      const name=ppClip?.pasted.get(p.family+':'+b);
      const pasted=name&&name===p.names[b-1]&&C.bankKeys(b).every((k,i)=>p.values[k]===ppClip.values[i]);
      const copy=btn('copyPP:'+b,isSource?'✓ Copied':ppClip?'Copy':'Copy parameters',isSource?'copied':'',false,'Copy parameters from PP'+b);
      const paste=ppClip&&!isSource?btn('pastePP:'+b,pasted?'✓ Pasted':'Paste',pasted?'pasted':'paste',false,
        pasted?'Pasted into PP'+b+' · Paste again':'Paste parameters into PP'+b):'';
      return '<td><div class="ppButtons">'+copy+paste+'</div></td>';
    })+'</tr>';
}
function packages(){
  const tabs=extended?[]:A.tabs(w,true);
  if(!extended&&!tabs.some(t=>!t.archived))return tabBar(null,[],tabs);
  const p=bench(),s={...C.defaults,...p.values},errors=C.conflicts(s);
  const exists=w.packages.some(x=>x.family===p.family);
  const choices=[['','Editing draft'],['factory','Factory reference'],...packagePairs()];
  const header=['Parameter',...C.banks.map(b=>`<div class="bar"><b>PP${b}</b>${btn('factory:'+b,'↶','quiet',false,'Reset PP'+b+' to Sony values')}</div>${input('ppname'+b,p.names[b-1],'data-bank-name="'+b+'" aria-label="Name PP'+b+'"')}<small>${esc(W.tone(b,s))}${ppTitle(b,p,s).endsWith('Check name')?' · Check name':''}</small>`)];
  const body=each(C.parameters,([name],i)=>{
    const group={0:'Tone',4:'Knee',9:'Color',12:'Color depth',18:'Detail'}[i];
    return '<tr><th>'+(group?'<small class="accent">'+group+'</small>':'')+name+'</th>'+each(C.banks,b=>'<td>'+control(C.pk(b,i),s,null,'package',true)+'</td>')+'</tr>';
  });
  if(!extended){
    const active=tabs.find(t=>t.family===p.family);
    header[0]='<h1>Picture Profiles</h1>'+packageSaveButton(active.dirty,!!errors.length||!p.name.trim());
    return tabBar(p,errors,tabs)+warn(errors.join(' · '))+table(header,body+ppActions(p),'matrix packageGrid')+'</section>';
  }
  return heading('Picture Profiles','Build ten named looks together. White balance and exposure stay with the shooting setup.',
    (packageOrigin?btn('returnPackage','Return to '+originLabel())+btn('localPackage','Apply only to '+originLabel(),'',!!errors.length):'')+
    btn('newPackage','New set')+btn('duplicatePackage','Duplicate as copy')+btn('savePackage',exists?'Save new version':'Save set','primary',!!errors.length))+
    '<div class="bar packbar"><div class="tools">'+label('Version ',select('packageVersion',choices,w.workbench&&!same(w.workbench,w.packages.find(x=>x.id===p.id))?'':exists?p.id:'factory'))+
    label('Set name ',input('packName',p.name))+'</div><div class="tools">'+btn('comparePackage','Compare versions')+btn('copyBank','Copy parameters')+'</div></div>'+
    warn(errors.join(' · '))+'<div class="tools banknav">'+each(C.banks,b=>btn('jump:'+b,'PP'+b,'quiet'))+'<small>↶ resets one bank to its Sony values</small></div>'+
    table(header,body,'matrix packageGrid');
}
function editPackage(label,fn){
  const next=copy(bench());fn(next);
  return change(label,x=>x.workbench=next);
}
const originLabel=()=>packageOrigin==='studio'?'profile':'M'+packageOrigin;
function returnPackage(){
  if(packageOrigin==='studio'){page='studio';draw();return}
  return jumpTo(4,+packageOrigin,'pp');
}
function openSlotPackage(ctx){
  const t=ctx==='studio'?w.studio:null,d=t?null:w.drafts[ctx],s=t?t.settings:state(d);
  const p=t?t.bundle:packageOf(d);
  const source=p?{...copy(p),values:P.values(s)}:P.build((t||rev(d)).name+' looks',W.labels(w,s),s);
  return switchPackage(source,ctx);
}
function switchPackage(p,origin=null){
  const go=async()=>{packageOrigin=origin;page='packages';await change('Open package',x=>x.workbench=copy(p))};
  if(same(w.workbench,p))return go();
  if(w.workbench&&!w.packages.some(v=>same(v,w.workbench))){
    draw();return dialog('Replace the editing draft?','The current set has unsaved edits. Saved versions and memory assignments stay unchanged.','Continue',go);
  }
  return go();
}
function applyPackage(ctx,id,local=null){
  draw();
  if(id==='edit')return openSlotPackage(ctx);
  const p=local||w.packages.find(x=>x.id===id);if(!p)return;
  const studio=ctx==='studio',n=+ctx;
  const s=studio?w.studio.settings:state(w.drafts[n]),after={...s,...p.values},errors=C.conflicts(after);
  const prior=studio?w.studio.bundle:packageOf(w.drafts[n]);
  dialog('Apply '+esc(packageTitle(p))+' to '+(studio?'profile':'M'+n)+'?',
    '<p>Replace all ten banks and their names. Keep '+esc(ppTitle(s.pp,p,after,true))+' selected. Exposure and white balance stay unchanged.</p>'+
    warn(errors.join(' · '))+table(['Bank','Current name','Set name'],each(C.banks,b=>row(['PP'+b,esc(ppTitle(b,prior,s,true)),esc(ppTitle(b,p,after,true))])))+
    detail('Parameter changes',diff(s,after)),'Apply package',()=>{
      if(!studio)slot=n;
      return change('Apply package '+ctx,x=>{
        if(studio){x.studio.bundle=copy(p);x.studio.settings=after;x.studio.includePP=true}
        else P.apply(x.drafts[n],p);
      }).then(()=>{if(local)returnPackage()});
    },errors.length>0);
}
function comparePackage(){
  const p=bench();
  function render(id){
    const source=w.packages.find(x=>x.id===id)||factoryDraft();
    const rows=each(C.banks,b=>{
      const changes=C.bankKeys(b).filter(k=>source.values[k]!==p.values[k]);
      const n=b-1;
      return (source.names[n]!==p.names[n]?row(['PP'+b,'Name',esc(source.names[n]),esc(p.names[n])]):'')+
        each(changes,k=>row(['PP'+b,esc(C.parameters[C.fields[k].i][0]),esc(fmt(k,source.values[k])),esc(fmt(k,p.values[k]))]));
    });
    return rows?table(['Bank','Parameter','Reference','Draft'],rows):'<p>All ten names and 250 parameters match.</p>';
  }
  const id=w.packages.find(v=>v.id===p.id)?.id||'factory';
  dialog('Compare with '+esc(p.name),label('Reference ',select('comparePackage',[['factory','Factory reference'],...packagePairs()],id))+
    '<div id="ppdiff">'+render(id)+'</div>','',null,false,el=>$('#ppdiff').innerHTML=render(el.value));
}
function copyBank(){
  dialog('Copy Picture Profile parameters',label('Source package',select('sourcePackage',[['','Current draft'],['factory','Factory reference'],...packagePairs()],''))+
    label('From ',select('bankFrom',C.banks.map(b=>[b,'PP'+b]),1))+label('To this draft ',select('bankTo',C.banks.map(b=>[b,'PP'+b]),2))+
    box('allParams',1,'Whole bank, including its name')+'<div class="checks">'+each(C.parameters,([name],i)=>box('indices',i,name))+'</div>',
    'Preview',()=>{
      const source=value('sourcePackage'),from=+value('bankFrom'),to=+value('bankTo');
      const p=bench(),next=copy(p);
      P.copyBank(next,source==='factory'?factoryDraft():w.packages.find(v=>v.id===source)||p,from,to,checked('allParams').length?C.parameters.map((_,i)=>i):checked('indices').map(Number));
      const after={...C.defaults,...next.values},problems=C.conflicts(after);
      dialog('PP'+from+' → PP'+to+' · '+esc(next.names[to-1]),warn(problems.join(' · '))+diff({...C.defaults,...p.values},after),
        'Apply to draft',()=>change('Copy PP'+from+' to PP'+to,x=>x.workbench=next),!!problems.length);
    });
}
function packageAction(a,n,more){
  const p=bench();
  switch(a){
    case 'jump':$('#ppname'+n).scrollIntoView({block:'nearest',inline:'center'});return;
    case 'comparePackage':return comparePackage();
    case 'copyBank':return copyBank();
    case 'newPackage':return extended?switchPackage({...factoryDraft(),name:'New set'}):openTab();
    case 'duplicatePackage':return switchPackage(P.build(p.name+' copy',p.names,p.values),packageOrigin);
    case 'fromSlot':return openSlotPackage(slot);
    case 'savePackage':{
      if(!extended&&A.packages(w).some(x=>same(x,p))){
        C.verifySave(p.values);
        return verifyStored(p,'packages').then(()=>toast('Already saved'));
      }
      if(!extended)check(!A.packages(w).some(x=>x.family!==p.family&&x.name.toLowerCase()===p.name.trim().toLowerCase())&&
        !A.tabs(w,true).some(t=>t.archived&&t.p.name.trim().toLowerCase()===p.name.trim().toLowerCase()),'Choose a different set name. Check Archived for hidden sets.');
      const commit=async()=>{
        await change(null,x=>{x.workbench=copy(P.save(x,p))});
        await verifyStored(w.workbench,'packages');
        ppClip=null;await firstSave(bench().name);draw();toast('Set saved');
      };
      if(!extended&&A.packages(w).some(x=>x.family===p.family&&x.number>p.number))
        return dialog('Update the saved set?','This draft comes from an earlier save. Existing memory columns will keep their current looks.','Save set',commit);
      return commit();
    }
    case 'factory':return dialog('Reset PP'+n+'?', '<p>Restore all 25 parameters from the A7 III reset reference and keep its name.</p>'+diff({...C.defaults,...p.values},{...C.defaults,...p.values,...Object.fromEntries(C.bankKeys(n).map(k=>[k,C.defaults[k]]))}),
      'Reset bank',()=>editPackage('Reset PP'+n,next=>{for(const k of C.bankKeys(n))next.values[k]=C.defaults[k]}));
    case 'rename':{
      const d=w.drafts[n],old=packageOf(d),b=+more;
      dialog('Rename M'+n+' · PP'+b,label('Local name',input('renamePP',namesFor(d)[b-1])),'Rename',()=>{
        const name=value('renamePP').trim();
        return change('Rename M'+n+' PP'+b,x=>{
          const target=x.drafts[n];target.bundle??=copy(old||P.build('Slot copy',namesFor(d),rev(d).settings));
          target.bundle.names[b-1]=name;
        });
      });return;
    }
    case 'upgradePP':{
      const current=packageOf(w.drafts[n]);
      const newest=w.packages.filter(v=>v.family===current.family).sort((a,b)=>b.number-a.number)[0];
      return applyPackage(n,newest.id);
    }
    case 'restoreBanks':{
      const d=draft(),old=packageOf(d),source=w.packages.find(v=>v.id===old?.id);
      return dialog('Reset M'+slot+' banks?', 'Discard local bank edits and names. The active bank number stays unchanged.','Reset banks',()=>change('Reset M'+slot+' banks',x=>{
        const target=x.drafts[slot];
        if(source)P.apply(target,source);
        else{delete target.bundle;for(const k of P.bankKeys)delete target.over[k]}
      }));
    }
  }
}
function control(k,s,d,ctx,compact=false,basicOnly=false){
  const f=C.fields[k],reason=editorLock(k,s,ctx),over=d&&Object.hasOwn(d.over,k),base=d&&P.base(rev(d),d)[k];
  const owner=d?packageOf(d):ctx==='studio'?w.studio.bundle:ctx==='package'?bench():ctx==='trial'?find(w,trial().rid)?.bundle:null;
  const id=ctx+'-'+k,caption=esc(keyName(k)),manual=k!=='family'&&!B.eligible(k,s[k]);
  const sizes=v=>C.mp({...s,size:v,crop:0,manualCrop:0})+' MP full frame · '+C.mp({...s,size:v,crop:0,manualCrop:1})+' MP APS-C';
  const pairs=(f.order||Object.keys(f.options).map(Number).sort((a,b)=>a-b)).map(v=>[v,k==='pp'?ppTitle(v,owner,s,extended||!ctx.startsWith('cell')):k==='size'?fmt(k,v)+' · '+(s.crop?'Auto':C.mp({...s,size:v})+' MP'):fmt(k,v),
    unavailableChoice(k,v,s)]).filter(([v,,disabled])=>!basicOnly||!disabled||s[k]===v);
  if(s[k]==null)pairs.unshift(['',missing(k),true]);
  const stored=!extended&&ctx.startsWith('cell')&&expanded.has(storedSection(k))&&storedReason(k,s);
  const why=stored&&C.monochrome(k,s)?'Saturation unavailable for monochrome styles':
    stored&&reason?'Enable Edit inactive settings in '+sections[storedSection(k)][0]:reason;
  const hint=reason||(!compact&&k==='size'?s.crop?sizes(s.size):C.mp(s)+' MP':k==='manualCrop'&&s.crop?'Remembered until Shooting is Manual':!compact&&manual?'Verify manually':'');
  const title=[k==='family'?'Choose a memory type. The card changes only when you write.':f.offset===null?'Manual only · this value cannot be read from the memory file':'',(ctx.startsWith('cell')?'M'+ctx.slice(4)+' · ':'')+(f.bank?ppTitle(f.bank,owner,s)+' · '+C.parameters[f.i][0]:keyName(k)),why,over?'Inherited '+fmt(k,base):'',manual?'Check mapping at review':C.inferred(s.family,k,s[k])?'Inferred from the mapped pattern. Check on camera.':''].filter(Boolean).join(' · ');
  return `<div class="field ${over?'changed':''}"><label for="${id}">${compact?'':caption}</label>
  ${select(id,pairs,s[k]??'',`data-field="${k}" data-ctx="${ctx}" title="${esc(title)}" aria-label="${esc(title)}" ${reason?'disabled':''}`)}
  ${over&&(!stored||!reason)?btn('reset:'+ctx+':'+k,'↶ '+esc(fmt(k,base)),'link',false,'Reset inherited '+title):''}
  ${manual&&!reason&&ctx.startsWith('cell')&&s[k]!=null?'<small class="manualOnly" title="'+esc(B.manual[k]||'Set this value on the camera.')+'">Manual</small>':''}
  ${reason&&!stored&&ctx.startsWith('cell')?'<div class="lock">'+btn('jumpField:'+ctx.slice(4)+':'+W.controller(k,s),'?','quiet',false,reason)+'<span>'+esc(reason)+' · Go to setting</span></div>':''}
  ${hint&&!ctx.startsWith('cell')?'<small>'+esc(hint)+'</small>':''}</div>`;
}
function editGroups(s,d,ctx,groups){
  return each(groups,g=>{
    const visible=C.keys.filter(k=>{
      const f=C.fields[k];
      if(f.group!==g||f.bank||f.wb&&f.wb!==s.wb)return false;
      if(f.style&&(s.box!==255||s.style!==f.style)||f.box!=null&&s.box!==f.box)return false;
      return true;
    });
    return `<div class="section"><h3>${g}</h3><div class="fields">${each(visible,k=>control(k,s,d,ctx))}</div>
      ${g==='Creative Style'&&(s.pp||s.effect)?'<small>The camera displays Standard while locked. Stored values stay intact.</small>':''}
      ${g==='DRO / Auto HDR'?'<small>Auto HDR and Rich-tone Mono require JPEG only, Single drive and PP Off.</small>':''}</div>`;
  });
}
function editor(s,d,ctx){
  const tabs=['Shooting','Color',...(d?['Overrides']:['Picture Profiles'])];
  const current=tabs.includes(tab)?tab:'Shooting';
  const errors=C.conflicts(s);
  const toolbar=`<div class="tabs">${each(tabs,k=>btn('tab:'+k,k,current===k?'on':''))}${btn('copyGroups','Copy settings','link')}</div>`;
  const conflict=warn(errors.join(' · '))+(d&&C.jpegNeeded(s)&&s.format!==0?btn('exception','Review temporary JPEG only'):'')+
    (d?.exception?'<p class="accent">Temporary JPEG only · '+(s.effect?'Picture Effect':'Auto HDR')+' requires it. Returns to '+fmt('format',d.over.format??rev(d).settings.format)+'.</p>':'');
  if(current==='Overrides')return toolbar+conflict+overridePanel(d);
  if(current==='Picture Profiles')return toolbar+conflict+label('Inspect bank',select('inspect',C.banks.map(n=>[n,ppTitle(n,w.studio.bundle,s,true)]),bank))+
    '<div class="fields">'+each(C.bankKeys(bank),k=>control(k,s,d,ctx))+'</div>';
  return toolbar+conflict+editGroups(s,d,ctx,current==='Shooting'?C.groups.slice(0,4):['White balance','Picture Profile','Creative Style','DRO / Auto HDR','Picture Effect']);
}
function overridePanel(d){
  const ks=Object.keys(d.over);
  return ks.length?table(['Setting','Assigned','Override',''],each(ks,k=>row([esc(keyName(k)),esc(fmt(k,P.base(rev(d),d)[k])),esc(fmt(k,d.over[k])),btn('reset:slot:'+k,'Reset','link')])))+
    btn('resetAll','Reset all overrides')+btn('resetShooting','Reset shooting'):'<p>No overrides on this revision.</p>';
}
function diff(a,b,all=false){
  const ks=C.keys.filter(k=>all||a[k]!==b[k]);
  return ks.length?table(['Setting','Before','Proposed','Availability'],each(ks,k=>row([esc(keyName(k)),esc(fmt(k,a[k])),esc(fmt(k,b[k])),esc(C.locked(k,b)||'Available')],a[k]!==b[k]?'changed':''))):'<small>Same settings</small>';
}
/* @lab */
function comparePanel(){
  const data=comparison(slot),d=draft(),n=slot;
  if(!w.scan)return '';
  if(!w.scan.files[n])return panel('M'+n,warn('M'+n+' · '+w.scan.errors[n])+registration(w.scan.errors[n]));
  const action=btn('importSlot','Copy reading to library','',!live)+btn('compare:'+n,'Close');
  if(!data)return panel('M'+n+' · no draft',action);
  const {plan}=data;
  return panel('M'+slot+' · '+(live?'Simulated comparison':'Historical comparison'),
    '<small>Counts include stored settings and inactive banks. Unresolved means the reading or request lacks a tested comparison.</small><div class="bar">'+data.label+'<div class="tools">'+btn('allFields',allFields?'Differences':'All settings')+action+'</div></div>'+
    table(['Setting','Reading','Draft','Reading evidence','Draft status'],each(C.keys.filter(k=>allFields||plan.rows[k].old!==plan.rows[k].request),k=>{
      const r=plan.rows[k];return row([esc(keyName(k))+(Object.hasOwn(d.over,k)?' · override':''),esc(fmt(k,r.old)),esc(fmt(k,r.request)),esc(r.before),esc(C.locked(k,state(d))||(r.state==='Manual'?'Manual check':r.state==='Change'?'Proposed change':r.state))]);
    })));
}
/* @end */
function library(){
  const modes=['My profiles','Starters','Archived','Versions'],archived=w.prefs.archived;
  const list=filter==='Starters'?[...L.starters.map((_,i)=>({...L.starter(i),index:i})),...L.flash.map(name=>({name,flash:true}))]:
    w.revisions.filter(r=>filter==='Versions'||L.latest(w,r.profile)===r&&archived.includes(r.profile)===(filter==='Archived'))
      .sort((a,b)=>Number(w.prefs.stars.includes(b.profile))-Number(w.prefs.stars.includes(a.profile)));
  return heading('Shooting Profiles','Save a complete shooting setup and its ten looks.',btn('new','+ New setup','primary')+(w.studio?btn('resume','Resume edit'):'')+btn('import','Import archive'))+
    `<div class="bar"><div class="tabs">${each(modes,k=>btn('filter:'+k,k,filter===k?'on':''))}</div>${input('search',search,'type="search" placeholder="Search names, notes or tags" aria-label="Search profiles"')}</div>
    <div class="collection">${each(list,r=>{
      const saved=!!r.id,star=w.prefs.stars.includes(r.profile);
      const tag=esc([r.name,r.tags,r.notes,r.source].join(' ').toLowerCase());
      return `<section class="panel item" data-search="${tag}"><div class="bar"><h2>${esc(r.name)}</h2>
      ${saved?btn('star:'+r.profile,icon('star',star),'quiet '+(star?'accent':''),false,'Favorite profile'):''}</div>${r.flash?'<p>Planned · Flash testing pending</p><button disabled>Unavailable</button>':
      `<p>${esc(r.includePP===false?'Shooting only · Keep destination PP':short(r.settings,r.bundle))}</p><small>${saved?'v'+r.number+' · ':''}${esc(r.tags)} · ${fmt('wb',r.settings.wb)} WB</small><p>${esc(r.notes)}</p>
      <div class="tools">${saved?btn('edit:'+r.id,'Edit')+btn('assignRev:'+r.id,'Assign')+btn('view:'+r.id,'Details')+btn('duplicate:'+r.id,'Duplicate'):
      btn('starter:'+r.index,'View starter')+btn('take:'+r.index,'Copy to library')}</div>`}</section>`;
    })}</div>${!list.length?'<p>No profiles here yet. Browse Starters or create a new setup.</p>':''}
    ${filter==='Starters'?panel('Research references',research()+btn('lamp','Copy Lamplight study')):''}`;
}
function starterEvidence(i){
  const t=L.starter(i),base=L.starter(1);
  const purposes=['Neutral control','Warm midtones','Fine edges','Everyday monochrome','Softer contrast','Open shade','Mixed lamps','Gentle portraits','Stronger color','Deeper monochrome'];
  return '<h3>Scenario adaptations · untested</h3><p>'+esc(fmt('wb',t.settings.wb))+' WB · '+esc(short(t.settings,t.bundle))+
    '. White balance belongs to the whole scenario. To try a different WB, duplicate the complete profile.</p>'+
    each(C.banks,n=>{
      const ks=C.bankKeys(n).filter(k=>base.settings[k]!==t.settings[k]);
      const summary=ks.length?'Lower detail to reduce harsh edges in low light. Check texture and noise in camera.':'Keep the shared baseline until a controlled test supports a change.';
      return detail(esc(ppTitle(n,null,t.settings,true))+' · '+purposes[n-1]+' · '+ks.length+' changes','<p>'+summary+'</p>'+
        table(['Parameter','Base','Scenario'],each(C.bankKeys(n),k=>row([esc(keyName(k)),fmt(k,base.settings[k]),fmt(k,t.settings[k])],ks.includes(k)?'changed':''))));
    });
}
function research(){
  return '<p>Unverified studies for stills. Compare the published original against a neutral control in fixed light before tuning a copy. These banks use scenario WB, so a published fixed-WB look requires its own variation. No filter is assumed.</p>'+
    each(L.references,x=>'<p>'+esc(x)+'</p>')+
    '<small>PP1 uses the Still reference. PP2, 6, 8 and 9 explore warmth and color. PP3 tests detail, PP4 and 10 monochrome, PP5 cinema and PP7 the historical tone study. Low-light scenarios reduce detail by one step except PP1 and PP7. No bank has inherited camera verification.</small>';
}
function studio(){
  const t=w.studio;
  if(!t)return library();
  return heading('Profile editor',esc(short(t.settings,t.bundle)),btn('page:library','Back to library')+btn('saveStudio',t.target?'Save and assign to M'+t.target:t.profile?'Save revision':'Save setup','primary',!!C.conflicts(t.settings).length))+
    panel('Profile details','<div class="fields">'+each(['name','tags','notes','source'],k=>label(k[0].toUpperCase()+k.slice(1),input('meta-'+k,t[k],'data-meta="'+k+'"')) )+'</div>')+
    '<div class="bar packbar">'+label('PP set ',packageSelect('studio',t.bundle))+includeBox(t.includePP!==false)+'</div><section class="panel">'+editor(t.settings,null,'studio')+'</section>';
}
function sets(){
  return heading('Memory Sets','Load all or part of a set into local drafts.',btn('saveSet','Save current set','primary',!Object.keys(w.drafts).length))+
    (w.sets.length?each(w.sets,s=>{
      const {problems,draft}=setInfo(s);
      return panel(esc(setName(s))+(draft?' · Draft':' · Ready')+(W.current(w)===s?' · Working set':''),
        warn(problems.join(' · '))+'<div class="cards">'+each(slots,n=>'<div><b>M'+n+'</b> '+setSummary(s.drafts[n])+'</div>')+'</div><div class="tools">'+
        btn('load:'+s.id,draft?'Open for repair':'Load or remap')+btn('replaceSet:'+s.id,'Update set')+
        (s.previous?btn('previous:'+s.id,'Restore v'+(s.previous.number||1)):'')+'</div>');
    }):panel('Build a set from your drafts','Assign one or more memories, then save the arrangement here. '+btn('page:home','Open Memory Manager')));
}
function grid(){
  const bySlot=orientation==='slot',columns=bySlot?C.banks:slots;
  const active=state(draft());
  const head=['Parameter',...columns.map(x=>{
    const n=bySlot?slot:x,b=bySlot?x:bank,d=w.drafts[n],s=state(d);
    return (bySlot?esc(ppTitle(b,packageOf(d),s,true)):'M'+n+' · '+esc(rev(d)?.name||'Empty'))+
      '<small>'+(s?s.pp===b?'● Active':bySlot?'Stored':esc(ppTitle(b,packageOf(d),s,true)):'Unassigned')+'</small>';
  })];
  const matrix=table(head,each(C.parameters,([label],i)=>{
    const group={0:'Tone',4:'Knee',9:'Color',12:'Color depth',18:'Detail'}[i];
    return '<tr><th>'+(group?'<small class="accent">'+group+'</small>':'')+label+'</th>'+each(columns,x=>{
      const n=bySlot?slot:x,b=bySlot?x:bank,d=w.drafts[n],k=C.pk(b,i);
      return '<td class="'+(!bySlot&&new Set(slots.filter(x=>w.drafts[x]).map(x=>state(w.drafts[x])[k])).size>1?'varies':'')+'">'+(d?control(k,state(d),d,'grid'+n,true):btn('assignEmpty:'+n,'Assign','link'))+'</td>';
    })+'</tr>';
  }),'matrix');
  return heading('Compare banks','Inspecting a bank never activates it. Review checks the file evidence for each value.',
    btn('gridCopy','Copy parameters')+btn('page:home','Return to M'+slot))+
    '<div class="bar"><div class="tabs">'+btn('axis:slot','By memory slot',bySlot?'on':'')+btn('axis:bank','By Picture Profile',bySlot?'':'on')+
    '</div><div class="tools">'+label('Memory ',select('gridSlot',positionPairs,slot))+label('Inspect ',select('inspect',C.banks.map(b=>[b,ppTitle(b,packageOf(draft()),active,true)]),bank))+
    (active?'<span>Active</span>'+control('pp',active,draft(),'grid'+slot,true):'Unassigned')+'</div></div>'+
    each(slots,n=>w.drafts[n]&&C.conflicts(state(w.drafts[n])).length?warn('M'+n+' · '+C.conflicts(state(w.drafts[n])).join(' · ')):'')+matrix+
    detail('Compare all bank assignments',table(['Look',...slots.map(n=>'M'+n)],each(C.banks,b=>row([btn('inspectBank:'+b,'PP'+b,'link'),...slots.map(n=>{
      const s=state(w.drafts[n]);return s?esc(ppTitle(b,packageOf(w.drafts[n]),state(w.drafts[n]),true))+' · '+(s.pp===b?'Active · ':'')+fmt(C.pk(b,1),s[C.pk(b,1)])+' / '+fmt(C.pk(b,9),s[C.pk(b,9)]):'Empty';
    })]))));
}
const trial=()=>w.trials.find(t=>t.id===trialID)||w.trials[0];
function trials(){
  const t=trial(),head=heading('Compare Variations','Keep a reference and edit up to three independent copies.',btn('newTrial','+ New comparison','primary',!w.revisions.length));
  if(!t)return head+panel('Start with a saved revision','<p>Choose a setup and create a trial for each look. Only settings are compared.</p>'+btn('page:library','Browse profiles'));
  if(!t.variants[trialColumn])trialColumn=0;
  const r=find(w,t.rid),v=t.variants[trialColumn],reference=P.base(r,{}),ks=C.keys.filter(k=>allFields||t.variants.some(a=>a.settings[k]!==reference[k]));
  const shooting=ks.some(k=>C.groups.slice(0,4).includes(C.fields[k].group)&&t.variants.some(a=>a.settings[k]!==r.settings[k]));
  return head+`<div class="tools">${label('Comparison ',select('trialSelect',w.trials.map(x=>[x.id,x.name]),t.id))}
    ${btn('allFields',allFields?'Only differences':'All settings')+btn('stageTrials','Stage variations')+btn('prefer','Save preferred copy')}</div>`+
    (shooting?warn('Shooting settings differ. Review exposure and format before staging.'):'')+
    table(['Setting',esc(r.name+' · v'+r.number),...t.variants.map(a=>esc(a.name))],each(ks,k=>row([esc(keyName(k)),esc(fmt(k,reference[k])),...t.variants.map(a=>esc(fmt(k,a.settings[k])))])))+
    (!ks.length?'<p>No differences yet.</p>':'')+
    panel('Trial editor','<div class="tools">'+label('Edit ',select('variant',t.variants.map((a,i)=>[i,a.name]),trialColumn))+label('Label ',input('trialLabel',v.name))+label('Inspect bank ',select('inspect',C.banks.map(b=>[b,ppTitle(b,r.bundle,v.settings,true)]),bank))+'</div>'+
      warn(C.conflicts(v.settings).join(' · '))+editGroups(v.settings,null,'trial',['White balance','Picture Profile'])+
      '<div class="fields">'+each(C.bankKeys(bank),k=>control(k,v.settings,null,'trial'))+'</div>'+detail('Shooting and other color settings',editGroups(v.settings,null,'trial',C.groups.filter(g=>!['White balance','Picture Profile'].includes(g)))));
}
function folderPanel(){
  /* @trial */return '';/* @done */if(extended)return '';
  const {link,error}=folder?.state||{},space=demo?'Demo':'Local';
  const supported=folder&&typeof window.showDirectoryPicker==='function';
  let actions='';
  if(link)actions=btn('folderSync',error?'Reconnect and retry':'Back up now',error?'primary':'')+btn('folderOff','Disconnect backup folder');
  else if(supported){
    /* @directory */if(!sessions.get(source)?.whole||!canReview())actions=btn('pickSource',source?'Select whole card':'Connect SD card');
    else /* @endDirectory */actions=btn('folderPick',/* @native */destination.onePicker?'Choose backup folder':'Verify Mac folder'/* @elseNative */'Choose folder'/* @endNative */,'primary');
  }
  return '<section class="panel folderPanel"><div class="bar"><h2>Automatic folder backup</h2><div class="tools">'+actions+'</div></div>'+
    (link?'<div class="folderFile">'+icon('file')+'<div><strong>'+esc(link.dir.name)+'</strong>'+detail('Show details',esc(link.name))+
      '<small>Last checked '+esc(time(link.date))+' · '+space+' workspace</small></div></div>':
      '<p>Save a copy of your workspace outside the browser. Keep this folder off memory cards.</p>')+
    /* @directory */(link?.binding&&!error&&sessions.get(source)?.whole&&sessions.get(source).paired&&canReview()?
      detail('Optional backup check','<p>Check that your saved workspace stays readable when the card is out. Start with the card connected.</p>'+
        btn('folderCheck','Check backup without card')):'')+/* @endDirectory */
    /* @native */(link?.binding?(error?'':'<p>Backup verified. '+(destination.onePicker?(sessions.get(source)?.paired?'This card is connected.':'Connect a card to review changes.'):'Select PRIVATE again before each new write.')+'</p>'):
      '<p>'+(destination.onePicker?
        (sessions.get(source)?.whole?'Leave the card inserted. Choose an empty folder in Documents or another location on your computer. We’ll check that it’s outside the selected card and read back the saved copy.':
        'Select the SD card itself in the sidebar of the folder picker. Choosing only a Sony folder lets you read memories, but we need the whole card to check where your backup will go.'):
        'To set up automatic backups, connect the card first.')+'</p>')+
    /* @endNative */(error?warn('Backup paused · '+error+' Your edits are still saved in this browser.'):
      !supported?warn('Use desktop Chrome for automatic backups. Export workspace is still available.'):'')+
    '<p>The automatic copy includes your profiles, drafts, looks and memory snapshots. Anyone who can open that folder can read it.</p>'+
    '<small>To recover after clearing browser data, open the same workspace and choose Restore a backup. Select your backup file and review the import before reconnecting.</small></section>';
}
/* @native */
async function setupCardBackup(){
  const session=sessions.get(source);
  if(destination.onePicker){
    if(!session||!canReview())return dialog('Connect SD card first','<p>Choose the SD card itself so we can check the backup folder.</p>');
    check(session.whole,'Choose the SD card itself so we can check that your backup is outside it.');
    return selectFolder({
      reader:session.reader,
      prepare:store=>session.enroll(w,store),
      resume:async()=>{
        source=null;
        const next=await session.reopen();
        check(next.paired&&next.marker===session.marker,'Reconnect your original card.');
        await Card.current(w,db,session.reader,await Card.inspect(next.reader));
        await cardTools().connect(next);
        if(source)toast('Backup verified. Your card is connected.');
      }
    });
  }
  if(!session||!canReview())return dialog('Select PRIVATE first',
    '<p>Insert '+(destination.personal?'your α7 III':'the disposable')+' card in the Mac reader. Select PRIVATE with view access only. Check all four slots, then return to Backups.</p>');
  batchStep('Check folder spelling',
    '<p>Before ejecting, choose CAMPRO01.DAT in PRIVATE → SONY → SETTING → 7M3N. This checks that Chrome can match the file to the selected folder. No edit permission is requested.</p>',
    'Check M1',async()=>{
      await session.checkPath();
      await snapshotBeforeRemoval(session);
    });
}
async function snapshotBeforeRemoval(session){
  const enrollment=await session.enroll(w,db);
  source=null;draw();
  batchStep('Eject the card in Finder',
    /* @integrated */(enrollment.setup?'<p>Existing memories and setup templates saved locally. ':/* @endIntegrated */'<p>All four originals are saved in this browser. '/* @integrated */)/* @endIntegrated */+'</p>'+detail('Show details',esc(enrollment.backup))+
    '<p>Eject the SD card in Finder. Wait until it disappears, then take it out of the reader. Leave it out until the backup check finishes. Chrome must still have permission to view the folder.</p>'+
    box('removed',1,'The card is out. My Chrome profile and backup folder are on this Mac.'),
    'Check separation',async()=>{
      await enrollment.verify();
      batchStep('Choose a folder on this Mac',
        '<p>Choose a dedicated empty folder on the internal drive. The manager will save a workspace backup and verify the original files again.</p>',
        'Choose Mac folder',()=>selectFolder({prepare:()=>enrollment}));
    },'removed');
}
/* @endNative */async function selectFolder(/* @native */enrollment/* @endNative */){
  let picked;
  try{picked=await Folder.choose(/* @native */enrollment.reader||/* @endNative */source)}
  catch(e){
    /* @directory */if(destination.onePicker){
      if(e.name==='AbortError'){close();return enrollment.cancel?.()}
      return dialog('Choose another backup folder',warn(Folder.message(e))+
        '<p>Use a dedicated folder on your computer, such as a new folder in Documents. Your card hasn’t changed.</p>',
        'Choose backup folder',()=>selectFolder(enrollment));
    }/* @endDirectory */
    if(e.name==='AbortError'){/* @native */throw e;/* @endNative */return}
    throw Error(Folder.message(e));
  }
  const {dir,count}=picked;
  dialog('Enable automatic backup?', '<p>Save '+(demo?'the demo':'your')+' workspace in <strong>'+esc(dir.name)+'</strong> after each change. Chrome may ask for permission to edit this folder.</p>'+
    '<p>Keep this folder on your computer. Chrome can’t always tell which drive you chose.</p>'+
    (count?warn('This folder contains '+count+' existing backup'+(count===1?'':'s')+'. A new file will be created. To restore a previous workspace first, cancel and choose Restore a backup.'):'')+
    '<p>Anyone with access to the folder can read the backup. If the folder syncs to the cloud, the backup will too.</p>',
    count?'Start new backup':'Enable backup',async()=>{
      busy=true;status();
      const confirm=modal.querySelector('[data-a="confirm"]');
      confirm.disabled=true;$('#error').textContent='';
      try{
        await folder.enable(dir,w/* @native */,enrollment.prepare,enrollment.reader/* @endNative */);/* @native */
        /* @directory */if(destination.onePicker){
          close();
          return await enrollment.resume();
        }/* @endDirectory */
        return dialog('Backup verified','<p>All four originals matched in the Mac folder while the card was out. Reinsert the same card and select PRIVATE again.</p>');
        /* @endNative */close();toast('Folder backup verified')}
      catch(e){throw Error(Folder.message(e))}
      finally{confirm.disabled=false;busy=false;draw()}
    });
}
function settings(){
  return heading('Settings','Workspace preferences stay on this computer.')+(extended?panel('Default Picture Setup names',
    '<p>Fallback labels for unpackaged profiles. Named packages and local copies retain their own labels.</p><div class="fields">'+each(C.banks,b=>label('PP'+b,input('name'+b,w.prefs.names[b-1],'data-name="'+b+'"')))+'</div>'):panel('Setup colors','<p>Select the circle beside a memory number or a set name in Picture Profiles. PP set and shooting setup colors are independent. A saved setup keeps the same color everywhere you load it. Only the local workspace and its exports contain that color.</p>'))+
    panel('Backups and setup',btn('page:backups','Manage backups')+btn('resetTips','Show setup tips again'))+panel('Workspace',/* @lab */btn('workspace',demo?'Open personal workspace':'Open demo workspace')+/* @end */btn('export','Export workspace')+btn('import','Import archive')+
      '<p>Keep your backup on your computer, away from camera media. To move your library, export it here and restore it in the other browser.</p>');
}
function registration(reason){
  return reason==='Missing file'?'<p>For a confirmed missing memory, safely eject, insert in the camera and choose Select Media. Set up stills, then MENU → Camera Settings 1 → Memory. Select only the missing M position, avoiding internal 1 and 2. Press the center wheel. Wait for saving to finish. Recheck all four memories before proceeding.</p>':'';
}
function help(){
  if(!extended)return heading('Help','Profile Manager · Build '+buildID)+
    panel('Getting started','<p>Your work stays in this Chrome profile at this address. Clearing site data can remove it. To move to another computer, download a backup here and restore it there. Reconnect folders on the new computer.</p><div class="tools">'+btn('resetTips','Show setup tips again')+btn('page:backups','Set up backups')+btn('beginRead','Read from card')+btn('import','Restore a backup')+'</div>')+
    panel('Create a setup','<p>Choose a saved shooting setup or click New setup in an empty column. For a named setup, open the three-line menu next to the color to start a new setup, rename, copy, archive or restore. Column actions stay at the top as you scroll. New setups start in aperture priority with JPEG and the factory looks switched off. Click the color circle on a setup or set to choose one of 12 colors or 12 gradients. A check marks your selection. Dots mark colors already in use. Colors are saved locally and travel with your workspace export.</p>'+
      '<p>Basic shows only settings you can change in each memory. Blank cells keep the columns aligned. Choose Advanced in a section to see stored values. A blue + marks a setting that only appears in Advanced. A + in one memory applies to that column. Choose Edit inactive settings to adjust stored alternatives. All basic and All advanced switch all sections together.</p>'+
      '<p>The app keeps your working changes locally as you edit. Save updates the local library. Rename changes the name across all versions and slots without saving edits. Create a copy saves a named setup and its current edits under a new name in the same column. Archive hides a saved shooting setup from new assignments. Existing columns keep their settings. Choose Archived in Memory Manager to restore it. Saving checks the Sony file structure in memory and verifies the saved record against local storage. The final slot is checked again at write time. These checks do not test camera recall. Other columns keep their own settings until you select the saved setup again. Undo can recover a replaced draft.</p>')+
    panel('Update a shooting setup','<p>Read a memory, then click Save. For an unnamed setup, choose Save as new or Update existing setup. For a named setup, Save creates a version. To send its settings to a different setup, open the three-line menu and choose Apply to another setup.</p>'+
      '<p>Check the changes before updating. Only the current column switches to the new version. Open Version history in its menu to compare earlier saves and restore one as a new version. Write is a separate step.</p>')+
    panel('Memory sets','<p>Save in the top left keeps the assigned columns together. New set starts four fresh setups. The menu beside Memory Manager lets you rename, copy, archive or restore sets. Choosing a set only changes your local drafts.</p>'+
      '<p>Read all checks all four memories before loading them. Basic and Advanced apply to every section.</p>'+
      /* @directory */'<p>Write all needs four assigned setups. Check the card name and changed slots before confirming. Matching slots stay untouched.</p>'+/* @endDirectory */'')+
    panel('Choose a look','<p>Choose the look below the setup name. Creative Style recipes include white balance and dynamic range settings. In Picture Profile, choose a set and then a numbered look. Only the selected slot changes. Choose Photo, Movie or S&amp;Q under Memory type. Read loads the current card settings and replaces your draft. With conversion templates installed, choose the new type, edit its settings and click Write. Review the type change before confirming.</p><p>Each Picture Profiles tab has its own color and ten looks. Use + for factory values or Create a copy for an independent tab. Copy parameters under a PP, then paste into one or more columns on any tab. A check mark confirms each paste. Copy another look at any time or choose Clear copy. Archive hides a tab from the editor and new assignments. Open Archived to restore it, including draft edits. Drafts stay with each tab. Choose Save, then pick it in Memory Manager and choose an active look, or Off. Changing a PP set in the table preserves the active number, exposure and white balance. Existing setups keep their saved looks until you select a set again.</p>')+
    /* @native */(destination.onePicker?panel('Connect SD card','<p>Open My cards and choose + Connect SD card. Once connected, hover over the card name for its folder path. Click the name to switch cards. Backups → Advanced card manager has offline profiles, names, colors and backup history.</p><p>Choose the top level of your card for registration'+
      /* @integrated */' and to set up missing memories on a camera-formatted card'+/* @endIntegrated */
      '. Connecting asks for view access. If Chrome already allows edits, the header shows Editing allowed. When you change the card, Chrome may ask for edit access to your entire selection. Select 7M3N to limit access to existing memories. Disconnecting doesn’t revoke Chrome permissions. For first-time backup setup, choose the whole card, then a folder on your Mac. Leave the card inserted. Read loads just that slot. If reading would replace unsaved edits, you can save them first, discard them or cancel. Write replaces only that column’s slot, including the active Picture Profile. You can skip future write prompts by checking Don’t show this message again. To bring them back, go to Settings and select Show setup tips again. Remember this card adds an ID file after confirmation. Verify recall after safe ejection.</p>'):/* @endNative */panel('Select a source','<p>Choose Select card. Open PRIVATE for narrower access, or select the card itself, SONY, SETTING or 7M3N. Chrome can read the whole folder you select. The manager follows only the remaining memory path and opens CAMPRO01–04.DAT. It never searches photo folders. Use Read in a column to load it into this local workspace. The folder stays connected across pages until you disconnect or reload. Review compares a draft with its original and lists manual steps. Backups can capture all four originals without editing the card. /* @native */For writing, select PRIVATE, then choose Verify Mac folder under Backups. Reconnect PRIVATE and select the named files when asked. Check the results in camera after safe ejection./* @elseNative */Physical writes are disabled./* @endNative */</p>')/* @native */)/* @endNative */+
/* @lab */
    panel('Rehearse with a simulated card','<p>Read loads one simulated memory. A single exact match across all modeled settings restores a saved name. Otherwise, save the loaded settings under a new name. Missing values are left alone.</p>'+
      '<p>Loaded means the column was read from that simulated memory. Current means every modeled setting matches. Review lists differences after a partial write. Editing a setting brings the actions back.</p><p>Write reviews one column against the simulation. Only verified changes are included. Check manual steps and the active bank before confirming. Backups retains the four original simulated files. No physical card, camera or photo is accessed.</p>')+
/* @end */
    panel('Offline workspaces','<p>Under Backups choose a dedicated computer folder or export your workspace manually before clearing site data. Restore a folder copy with Import archive. To apply an update, wait for Saved locally, close every manager tab and window, then reopen at the same address.</p>'+/* @lab */btn('workspace',demo?'Use Local workspace':'Explore demo')+/* @end */btn('export','Export workspace'));
/* @lab */
  return heading('Help','The simulated reader only changes training data in this browser.')+
    panel('Your first set · Build '+buildID,'<p>Demo has examples. Local starts empty. Each saves separately on this computer. In Local, choose Start from scenario under M1, select Indoor Family, JPEG and a look. Save and assign to M1. Use A/S pair for M2, then save both as a set. Omitted slots stay untouched on load.</p>'+btn('workspace',demo?'Build my first set':'Explore examples')+btn('page:home','Memory Manager')+btn('export','Export workspace'))+
    panel('Quick start','<ol><li>Edit M1–M4 in the same row. Expand one section or choose Advanced for all controls. Orange values are local edits.</li><li>In Picture Profiles, name the ten banks and save a package. Pick that package and the active look separately in any column. Use the slot menu to save a modified copy.</li><li>Save or assign a shooting setup with its looks included by default. Uncheck the package option to keep the destination looks on assignment.</li><li>Save a set or make a new library version. Assignments stay pinned until you update them.</li><li>Connect demo, scan the imitation files and compare the differences. Review a simulated installation and its manual steps.</li><li>Use Backups to rehearse recovery. Export a workspace to keep a portable copy.</li></ol>')+
    panel('Future camera checks','<p>Physical access is disabled. Future qualification is restricted to desktop Chrome on macOS using a card reader. Never select a camera, USB cable, media folder or photo. Only PRIVATE would be selected for reading.</p>'+registration('Missing file')+
      '<p>Before recall, note the RAW format, compression and white balance. With the mode dial on 1 or 2 select the intended M slot. Inspect shooting mode, exposure, file format, WB, PP and any omitted values. Check shutter manually and confirm lens compatibility. Switch memories, restart and check again. Return to P/A/S/M and confirm the RAW setup.</p>')+
    panel('Offline use','<p>Start the local preview server for first use, updates or cache loss. Open from the same loopback address in Chrome. Wait for Offline ready. If Chrome offers Install, a standalone window can use the same workspace. Clearing site data removes profiles and local backups. Export a workspace before changing browser or address.</p>')+panel('Starting points',research());/* @end */

}

function assignmentPreview(changes){
  return each(slots,n=>{
    const d=changes[n],old=w.drafts[n];
    return d?detail('M'+n+' · '+esc(describe(old))+' → '+esc(describe(d)),
      pinLabel(d)+warn(C.conflicts(state(d)).join(' · '))+diff(old?state(old):{},state(d))):
      '<p>M'+n+' · '+esc(describe(old))+' · Leave unchanged</p>';
  });
}
function stage(title,changes,extra='',track=null,repair=false){
  const invalid=Object.values(changes).some(d=>C.conflicts(state(d)).length);
  dialog(title,extra+assignmentPreview(changes)+warn(invalid&&!repair?'Resolve the conflicts in the editor before staging.':''),
    repair?'Open for repair':'Apply to drafts',async()=>{
      page='home';slot=+Object.keys(changes)[0];comparing=false;
      await change(title+' M'+Object.keys(changes).join(', M'),x=>{
        if(track)W.track(x,track);
        Object.assign(x.drafts,copy(changes));
      });
    },invalid&&!repair);
}
function assign(rid,ns=[slot]){
  const r=find(w,rid);check(r,'Choose a revision');
  let choices={},changes={},blocked=false,include=r.includePP!==false;
  function preview(){
    blocked=false;changes={};
    const html=(r.includePP===false?'<p>Shooting settings only</p>':includeBox(include))+
      '<p>'+(include?'Load '+esc(packageTitle(r.bundle))+' · '+esc(ppTitle(r.settings.pp,r.bundle,r.settings,true)):'Keep each destination’s ten banks, names and active PP. Empty positions start at factory settings with PP Off.')+'</p>'+each(ns,n=>{
      const old=w.drafts[n],base=rev(old),picks=choices[n]||{},update=base?.profile===r.profile;
      const a=L.assignment(w,old,r,picks,include);changes[n]=a.result;
      const raw={...P.base(r,a.result),...a.result.over};
      const exception=C.jpegNeeded(raw)&&raw.format!==0;
      if(exception&&picks.jpeg==='yes')a.result.exception=true;
      const errors=C.conflicts(state(a.result));
      for(const k of Object.keys(a.result.over)){
        const reason=C.locked(k,state(a.result));
        if(reason&&old&&!C.locked(k,state(old))&&!(C.fields[k].bank&&C.fields[k].bank!==state(a.result).pp))
          errors.push(keyName(k)+' · '+reason+'. Choose the profile value or change the related setting.');
      }
      if(a.pending.length||errors.length)blocked=true;
      const overrides=Object.keys(old?.over||{}).filter(k=>old.over[k]!==r.settings[k]&&(!P.isPP(k)||include&&picks.bundle!=='new'));
      return '<h3>M'+n+' · '+esc(describe(old))+' → '+esc(describe(a.result))+'</h3><p>'+esc(packageTitle(packageOf(a.result)))+' · '+esc(ppTitle(state(a.result).pp,packageOf(a.result),state(a.result),true))+'</p>'+
        (update&&include&&old.bundle?label('Local package ',select('pick'+n+'bundle',[['keep','Keep slot package'],['new','Load saved package']],picks.bundle||'keep','data-pick="'+n+':bundle"')):'')+
        (overrides.length?table(['Override','Assigned','Slot','New setup','Keep'],each(overrides,k=>{
          const conflict=update&&base.settings[k]!==r.settings[k];
          const inactive=C.locked(k,{...state(a.result),[k]:old.over[k]});
          const unavailable=!!inactive&&!C.locked(k,state(old))&&k!=='effect'&&!C.fields[k].bank;
          return row([esc(keyName(k)),esc(fmt(k,base.settings[k])),esc(fmt(k,old.over[k])),esc(fmt(k,r.settings[k])),
            select('pick'+n+k,[...(conflict?[blankPair]:[]),['new','Profile'],['keep',unavailable?inactive:'Slot',unavailable]],picks[k]??(conflict?'':update?'keep':'new'),'data-pick="'+n+':'+k+'"')]);
        })):'')+
          (exception?label('JPEG-only recipe · no RAW file ',select('jpeg'+n,[['no','Resolve format conflict'],['yes','Accept temporary JPEG only']],a.result.exception?'yes':'no','data-pick="'+n+':jpeg"')):'')+
          (old&&state(old).format!==0&&state(a.result).format===0?warn('M'+n+' will capture no RAW file.'):'')+
          warn(errors.join(' · '))+detail('Proposed changes',diff(old?state(old):{},state(a.result)));
    });
    return html;
  }
  dialog('Assign profile revision',preview(),'Apply to drafts',async()=>{
    slot=ns[0];page='home';comparing=false;
    await change('Assign M'+ns.join(', M'),x=>Object.assign(x.drafts,copy(changes)));
  },blocked,el=>{
    if(el.name==='includePP'){include=el.checked;$('.dialogbody').innerHTML=preview();$('[data-a="confirm"]').disabled=blocked;return}
    if(!el.dataset.pick)return;
    const [n,k]=el.dataset.pick.split(':');(choices[n]??={})[k]=el.value;
    $('.dialogbody').innerHTML=preview();$('[data-a="confirm"]').disabled=blocked;$('#'+el.id)?.focus();
  });
}
function chooseRev(rid,update=false){
  dialog('Choose assignments',label('Revision',select('revision',revPairs(),rid))+
    '<div class="tools">'+each(slots,n=>box('positions',n,'M'+n+' · '+esc(describe(w.drafts[n])),update&&n===slot))+'</div>',
    'Compare',()=>{const ns=checked('positions').map(Number);check(ns.length,'Choose at least one memory');assign(value('revision'),ns)});
}
function pair(){
  const origin=slot,current=draft(),first=slots.find(n=>n!==slot&&!w.drafts[n])||slots.find(n=>n!==slot);
  const options=[...(current?[['current','Current M'+slot+' draft · '+describe(current),!!C.conflicts(state(current)).length]]:[]),
    ...revPairs().map(([id,name])=>[id,'Saved · '+name,!!C.conflicts(P.base(find(w,id),{})).length])];
  dialog('Create A/S pair',label('Start from ',select('revision',options,options.find(v=>!v[2])[0]))+includeBox()+
    '<p>Uncheck to keep each destination’s own looks. Shooting-only revisions always keep the destination looks.</p>'+
    '<div class="fields">'+label('Aperture priority',select('pairA',positionPairs,origin))+label('Shutter priority',select('pairS',positionPairs,first))+'</div>',
    'Preview pair',()=>{
      const id=value('revision'),a=+value('pairA'),s=+value('pairS');
      check(a&&s&&a!==s,'Choose two distinct positions');
      const src=id==='current'?current:L.pin(find(w,id)),base=state(src);
      const include=checked('includePP').length&&(id==='current'||rev(src).includePP!==false);
      const make=()=>Object.fromEntries([a,s].map(n=>[n,W.pairDraft(w,src,n,include,n===s?3:2,+value('pairSpeed'),value('pairName'+n))]));
      const preview=()=>{
        const changes=make(),errors=W.issues(w,changes);
        $('#pairSummary').innerHTML=table(['Position','Format','Active look','Aperture','Shutter'],each([a,s],n=>{
          const d=changes[n],v=state(d);
          return row(['M'+n+' · '+(n===s?'S':'A'),fmt('format',v.format),esc(ppTitle(v.pp,packageOf(d),v,true)),n===a?fmt('aperture',v.aperture):'Auto',n===s?fmt('shutter',v.shutter):'Auto']);
        }))+warn('M'+s+' · Check '+fmt('shutter',+value('pairSpeed'))+' after recall.')+
          warn(errors.join(' · '))+assignmentPreview(changes);
        $('[data-a="confirm"]').disabled=!!errors.length;
      };
      dialog('A/S pair · review both memories','<div class="fields">'+each([a,s],n=>label('M'+n+' name',input('pairName'+n,(src.name||rev(src).name)+(n===s?' · S':' · A'))))+
        label('S shutter',select('pairSpeed',Object.entries(C.fields.shutter.options),base.shutter))+'</div><div id="pairSummary"></div>',
        'Stage both',async()=>{
          const changes=make();check(!W.issues(w,changes).length,'Resolve the highlighted conflicts.');
          slot=a;page='home';await change('A/S pair M'+a+' M'+s,x=>Object.assign(x.drafts,changes));
        },false,preview);
      preview();
    });
}
function setName(s){
  return s.name+' · v'+(s.number||1)+(w.sets.some(x=>x.name===s.name&&x.id!==s.id)?' · '+s.id.slice(0,6):'');
}
function setInfo(s){
  const problems=W.issues(w,s.drafts);
  return {problems,draft:!!s.draft||!!problems.length};
}
function workingLine(){
  const s=W.current(w),dirty=W.dirty(w),active=s&&setInfo(s);
  const label=s?esc(setName(s))+' · '+(active.draft?'Draft set · ':'')+(dirty.length?dirty.length+' changed '+(dirty.length===1?'slot':'slots')+' ('+dirty.map(n=>'M'+n).join(', ')+')':'No draft changes'):'Local drafts';
  return label;
}
function setSummary(d){
  if(!d)return 'Leave unchanged';
  const s=state(d),p=packageOf(d),v=w.packages.find(x=>x.id===p?.id);
  const edited=p&&v&&(!same(p.names,v.names)||P.bankKeys.some(k=>v.values[k]!==s[k]));
  return pinLabel(d)+'<small>'+esc([s.mode===3?'':fmt('aperture',s.aperture),[3,4].includes(s.mode)?fmt('shutter',s.shutter):'',
    fmt('wb',s.wb)+' WB',packageTitle(p)].filter(Boolean).join(' · '))+'</small>'+
    (d.bundle||Object.keys(d.over).length||d.exception||edited?'<small class="accent">'+
       [d.bundle?'Slot package':'',edited?'Edited banks':'',Object.keys(d.over).length?Object.keys(d.over).length+' overrides':'',d.exception?'JPEG only':''].filter(Boolean).join(' · ')+'</small>':'');
}
// The compact editor shares named sets, version history and Undo with the full worksheet.
function renameMemories(){
  const active=W.current(w);
  dialog('Rename memory set',label('Set name',input('memoryName',active.name,'autofocus')),'Rename',async()=>{
    const name=value('memoryName').trim();
    check(name,'Enter a set name.');
    if(name===active.name)return close();
    check(!w.sets.some(t=>t.id!==active.id&&t.name.toLowerCase()===name.toLowerCase()),
      'That name is taken. Check archived sets too.');
    await change('Rename memory set',x=>{
      const i=x.sets.findIndex(t=>t.id===active.id);
      x.sets[i]={...x.sets[i],name};
    });
    toast('Renamed to '+name);
  });
  $('#memoryName').select();
}
async function archiveMemories(id,hide){
  const set=w.sets.find(t=>t.id===id);
  check(set&&!w.cardOperation&&!w.recovery,'Choose an available memory set.');
  await change(hide?'Archive memory set':'Restore memory set',x=>{
    const i=x.sets.findIndex(t=>t.id===id);
    const next={...x.sets[i]};
    if(hide)next.archived=true;
    else delete next.archived;
    x.sets[i]=next;
    if(hide&&x.working?.id===id)x.working=null;
  });
  toast(set.name+(hide?' archived. M1–M4 stay as they are.':' restored to the set list.'));
}
function archivedMemories(){
  archiveList('Archived memory sets',w.sets.filter(t=>t.archived).sort((a,b)=>a.name.localeCompare(b.name)).map(t=>({
    name:t.name,action:'restoreMemories:'+t.id,note:Object.keys(t.drafts).map(n=>'M'+n).join(', '),
    color:A.color(w,Object.values(t.drafts)[0],Number(Object.keys(t.drafts)[0]))
  })));
}
function saveMemories(action='save'){
  const current=action==='save'?W.current(w):null;
  const fresh=action==='new';
  const ns=slots.filter(n=>fresh||w.drafts[n]);
  check(ns.length&&!w.cardOperation&&!w.recovery,'Assign a memory first.');
  const save=async name=>{
    await change(fresh?'New memory set':current?'Update memory set':'Save memory set',x=>{
      if(fresh){
        x.drafts=Object.fromEntries(slots.map(n=>[n,A.fresh()]));
        x.transfers={};
      }
      for(const n of ns)C.verifySave(L.effective(x,x.drafts[n]),n);
      W.saveSet(x,name,x.drafts,current?W.current(x):null,false);
    });
    const saved=W.current(w);
    await verifyStored(saved,'sets');
    toast('Saved '+saved.name+' · '+ns.map(n=>'M'+n).join(', '));
    await firstSave(saved.name);
  };
  if(current)return save(current.name);
  const lost=fresh?unsavedSlots(slots):[];
  const copying=action==='copy';
  const suggested=copying?W.uniqueName(w.sets,W.current(w).name):'';
  dialog(fresh?'New memory set':copying?'Create a copy':'Save memory set',label('Set name',input('memoryName',suggested,'autofocus placeholder="Family weekend"'))+
    (fresh?'<p>Start M1–M4 with four fresh setups. Your saved sets and card stay unchanged.</p>':
      '<p>Save '+ns.map(n=>'M'+n).join(', ')+' together in your library. Your card stays unchanged.</p>')+
    (lost.length?warn('This replaces unsaved edits in '+lost.map(n=>'M'+n).join(', ')+'. Cancel to save them first.'):''),
    fresh?'Create set':'Save set',()=>save(value('memoryName').trim()));
}
function unsavedSlots(ns,edited=n=>A.modified(w,w.drafts[n])){
  const dirty=W.dirty(w),active=W.current(w);
  return ns.filter(n=>dirty.includes(n)||(!active?.drafts[n]&&edited(n)));
}
function protectDrafts(ns,title,action,go,edited){
  const lost=unsavedSlots(ns,edited);
  if(!lost.length)return go();
  dialog(title,'<p>This will replace unsaved edits in '+lost.map(n=>'M'+n).join(', ')+
    '. Cancel to save them first. Saved setups and sets stay in your library.</p>',action,go);
}
function chooseMemories(id,onOpen){
  draw(); // Keep the active selection if the user cancels.
  if(id==='new')return saveMemories('new');
  const next=w.sets.find(t=>t.id===id);
  check(next&&!next.archived&&!w.recovery&&!w.cardOperation,'Choose an available memory set.');
  const changed=slots.filter(n=>next.drafts[n]&&!same(next.drafts[n],w.drafts[n]));
  return protectDrafts(changed,'Load '+esc(next.name)+'?','Load set',async()=>{
    await change('Load memory set',x=>{
      Object.assign(x.drafts,copy(next.drafts));
      W.track(x,next);
    });
    if(!extended)catalog.remember('set/'+id);onOpen?.();
    const skipped=slots.filter(n=>!next.drafts[n]);
    toast('Loaded '+next.name+(skipped.length?' · Kept '+skipped.map(n=>'M'+n).join(', '):''));
  });
}
function saveSet(id,pending=null){
  const existing=w.sets.find(t=>t.id===id);
  const members=()=>existing?Object.fromEntries(slots.flatMap(n=>{
    const v=value('member'+n);
    return v==='remove'?[]:[[n,v==='keep'?existing.drafts[n]:w.drafts[n]]];
  })):Object.fromEntries(checked('members').map(n=>[n,w.drafts[n]]));
  function refreshSave(){
    const ds=members(),errors=W.issues(w,ds);
    $('#setWarnings').innerHTML=warn(errors.join(' · '))+(errors.length?'<small>Save for repair. Installation stays blocked until the set is ready.</small>':'');
    $('[data-a="confirm"]').disabled=!!errors.length||!Object.keys(ds).length;
    $('[data-a="draftSet"]').disabled=!Object.keys(ds).length;
  }
  function request(asDraft){
    const name=value('setname').trim(),ds=members();
    check(name&&Object.keys(ds).length,'Name the set and select at least one memory.');
    const matches=w.sets.filter(s=>s.id!==id&&s.name.toLowerCase()===name.toLowerCase());
    if(matches.length){
      const fresh=W.uniqueName(w.sets,name);
      return dialog('A set already has this name',label('Save as ',select('duplicateSet',[['copy','Save a copy · '+fresh],...matches.map(s=>[s.id,'Update existing · '+setName(s)])],'copy')),
        'Continue',()=>{
          const target=w.sets.find(t=>t.id===value('duplicateSet'));
          if(target)return saveSet(target.id,pending);
          commit(fresh,ds,asDraft,null);
        });
    }
    if(!existing)return commit(name,ds,asDraft,null);
    dialog('Review set update',table(['Slot','Saved','After update'],each(slots,n=>row(['M'+n,setSummary(existing.drafts[n]),setSummary(ds[n])])) )+
      each(slots,n=>existing.drafts[n]&&ds[n]?detail('M'+n+' settings',diff(state(existing.drafts[n]),state(ds[n]))):'')+
      '<p>The previous version remains available. Undo also restores this update.</p>',
      asDraft?'Save draft':'Save ready set',()=>commit(name,ds,asDraft,existing));
  }
  async function commit(name,ds,asDraft,target){
    await change(target?'Update set':'Save set',x=>W.saveSet(x,name,ds,target,asDraft));
    if(!unsaved&&pending)return loadSet(pending.id,pending.map);
    toast('Saved '+setName(W.current(w)));
  }
  dialog(existing?'Update '+esc(setName(existing)):'Save memory set',label('Set name',input('setname',existing?.name||''))+
    each(slots,n=>{
      const d=w.drafts[n],old=existing?.drafts[n];
      return existing?label('M'+n+' · '+esc(describe(d))+' ',select('member'+n,[['keep','Keep saved',!old],['replace','Replace with draft',!d],['remove',old?'Remove':'Leave out']],old?(d?'replace':'keep'):'remove')):
        box('members',n,'M'+n+' · '+esc(describe(d)),!!d,!d);
    })+'<div id="setWarnings"></div>'+btn('draftSet','Save draft')+'<small>Draft sets can be reopened for repair. Ready sets pass the settings checks for review.</small>',
    'Save ready set',()=>request(false),false,refreshSave);
  $('[data-a="draftSet"]').onclick=e=>{e.stopPropagation();enqueue(()=>request(true))};
  refreshSave();
}
function loadSet(id,originalMap={}){
  const set=w.sets.find(t=>t.id===id);
  if(!set)return dialog('Load memory set',w.sets.length?each(w.sets,s=>btn('load:'+s.id,esc(setName(s))+(setInfo(s).draft?' · Draft':''))):'Save your first memory set to load it here.');
  const ns=Object.keys(set.drafts),{problems,draft:repair}=setInfo(set);
  const mapping=()=>Object.fromEntries(ns.map(n=>[n,+value('map'+n)]));
  dialog('Load '+esc(setName(set)),warn(problems.join(' · '))+
    '<p>Only listed memories are replaced. Save current drafts first to keep this arrangement.</p>'+btn('beforeLoad','Save current drafts')+
    each(ns,n=>label('Saved M'+n+' · '+esc(describe(set.drafts[n]))+' → ',select('map'+n,positionPairs,originalMap[n]||n))),
    repair?'Review for repair':'Review changes',()=>{
      const changes=L.remap(w,set,mapping(),repair);
      stage('Load set',changes,warn(W.issues(w,changes).join(' · ')),set,repair);
    });
  $('[data-a="beforeLoad"]').onclick=e=>{e.stopPropagation();enqueue(()=>saveSet(null,{id,map:mapping()}))};
}
function saveDraft(){
  const d=draft(),r=rev(d),s=state(d);
  dialog('Save M'+slot+' as a profile',label('Name',input('saveName',r.name))+
    label('Save as',select('saveType',[['new','Separate profile'],['version','New revision']], 'new'))+includeBox()+
    '<p>Assigned slots stay pinned. Any temporary JPEG choice becomes the saved format.</p>'+diff(r.settings,s),
    'Save',()=>{const name=value('saveName'),profile=value('saveType')==='version'?r.profile:null;const includePP=!!checked('includePP').length;return change(null,x=>L.save(x,{...r,name,bundle:packageOf(d),includePP},s,profile))},!!C.conflicts(s).length);
}
function groupCopy(){
  const studio=page==='studio',before=studio?w.studio.settings:state(draft());
  dialog('Copy settings to '+esc(studio?w.studio.name:'M'+slot),label('Saved source',select('source',revPairs(),null))+
    '<div class="checks">'+each(C.groups,g=>box('groups',g,g))+'</div>'+
    '<p>Picture Profile copies the active bank and its selector. Add other banks below.</p>'+
    box('allbanks',1,'All ten banks')+'<div class="checks">'+each(C.banks,b=>box('extra',b,'PP'+b))+'</div>',
    'Preview',()=>{
      const r=find(w,value('source')),groups=checked('groups');check(r&&groups.length,'Choose a source and group');
      const extras=checked('allbanks').length?C.banks:checked('extra').map(Number);
      const omitted=[];
      const eligibleKeys=C.keys.filter(k=>{
        const f=C.fields[k];
        return groups.includes(f.group)&&(!f.bank||f.bank===r.settings.pp||extras.includes(f.bank));
      });
      const values={};
      for(const k of eligibleKeys)if(C.valid(k,r.settings[k]))values[k]=r.settings[k];else omitted.push(keyName(k));
      check(Object.keys(values).length,'No available values');
      const after={...before,...values},errors=C.conflicts(after);
      if(groups.includes('Creative Style')&&(after.pp||after.effect))errors.push('Turn PP and effects off first, or copy compatible selectors.');
      if(groups.includes('Picture Profile')&&after.effect)errors.push('Turn Picture Effect off first.');
      const d=studio?null:L.edit(w,copy(draft()),values);
      dialog('Copy from '+esc(r.name)+' v'+r.number+' to '+esc(studio?w.studio.name:'M'+slot),
        warn(errors.join(' · '))+warn(omitted.length?'Unavailable · keep destination values for '+omitted.join(', '):'')+'<p>Active selection · '+esc(ppTitle(after.pp,studio?w.studio.bundle:packageOf(d),after,true))+'</p>'+diff(before,studio?after:state(d))+
        '<small>Unavailable file mappings remain manual requests.</small>', 'Apply copy',()=>change('Copy settings',x=>{
          if(studio)x.studio.settings=after;else x.drafts[slot]=d;
        }),!!errors.length);
    });
}
function gridCopy(){
  dialog('Copy PP parameters',label('Source',select('fromSlot',positionPairs,slot))+label('Bank',select('fromBank',C.banks.map(n=>[n,'PP'+n]),bank))+
    '<h3>Destinations</h3><div class="checks">'+each(slots,n=>box('dest',n,'M'+n,false,!w.drafts[n]))+'</div>'+
    box('whole',1,'Whole bank · 25 controls')+'<div class="checks">'+each(C.parameters,([name],i)=>box('params',i,name))+'</div>',
    'Preview',()=>{
      const n=+value('fromSlot'),b=+value('fromBank'),dest=checked('dest').map(Number);
      const ks=checked('whole').length?C.bankKeys(b):checked('params').map(i=>C.pk(b,i));
      check(w.drafts[n]&&dest.length&&!dest.includes(n)&&ks.length,'Select a populated source, controls and different destinations');
      const values=L.subset(state(w.drafts[n]),ks),changes={};
      for(const target of dest)changes[target]=L.edit(w,copy(w.drafts[target]),values);
      const problems=x=>C.conflicts(state(changes[x]));
      dialog('Copy '+esc(ppTitle(b,packageOf(w.drafts[n]),state(w.drafts[n]),true))+' from M'+n,each(dest,x=>box('include',x,'Apply to M'+x,true)+warn(problems(x).join(' · '))+diff(state(w.drafts[x]),state(changes[x]))),
        'Apply to drafts',()=>{
          const selected=checked('include').map(Number);
          check(selected.length&&!selected.some(x=>problems(x).length),'Keep only compatible destinations');
          return change('Copy PP'+b+' to M'+selected.join(', M'),x=>{for(const i of selected)x.drafts[i]=changes[i]});
        });
    });
}
function chooseStyle(n,choice){
  const s=state(w.drafts[n]);
  check(!C.locked('box',s),'Turn off Picture Profile and Picture Effect first');
  const edits=C.selectStyle(s,choice);
  return change('M'+n+' · Creative Style',x=>L.edit(x,x.drafts[n],edits));
}
function editValue(ctx,k,v,reset=false){
  const studio=ctx==='studio',variant=ctx==='trial',n=/^(grid|cell)/.test(ctx)?+ctx.slice(4):slot,d=w.drafts[n],t=trial();
  const s=studio?w.studio.settings:variant?t.variants[trialColumn].settings:state(d);
  check(reset||C.valid(k,v)&&!editorLock(k,s,ctx),'Unavailable value. Check related settings.');
  if(ctx.startsWith('cell'))slot=n;
  if(ctx.startsWith('grid')){slot=n;bank=C.fields[k].bank||bank;gridFocus=C.fields[k].i??gridFocus}
  // Changing the setup type is local. Keep common edits, fill only newly
  // relevant empty fields. Conversion happens only during a verified write.
  const edits=k==='family'&&!studio&&!variant?C.typeEdits(s,v):{[k]:v};
  const next=studio||variant?null:L.edit(w,copy(d),edits);
  const commit=()=>change((studio?'Editor':variant?'Variation':'M'+n)+' · '+keyName(k),x=>{
    if(studio)x.studio.settings[k]=v;
    else if(variant)x.trials.find(v=>v.id===t.id).variants[trialColumn].settings[k]=v;
    else x.drafts[n]=next;
  });
  if(d?.exception&&next&&!next.exception){
    draw();return dialog('Return to '+fmt('format',state(next).format),diff(s,state(next)),'Apply both',commit);
  }
  return commit();
}
function resetAll(shooting){
  const next=copy(draft());
  for(const k of Object.keys(next.over))if(!shooting||C.groups.slice(0,4).includes(C.fields[k].group))L.edit(w,next,{[k]:P.base(rev(next),next)[k]});
  dialog('Reset M'+slot,diff(state(draft()),state(next)),'Reset',()=>change('Reset M'+slot,x=>x.drafts[slot]=next));
}
function viewProfile(r){
  const archived=w.prefs.archived.includes(r.profile);
  dialog(esc(r.name)+' · v'+r.number,'<p>'+esc(r.notes)+'</p><p>'+esc(r.source)+'</p><div class="tools">'+btn('assignRev:'+r.id,'Assign')+btn('exportOne:'+r.id,'Export profile')+
    btn('archive:'+r.profile,archived?'Unarchive':'Archive')+btn('compareRev:'+r.id,'Compare versions')+'</div>'+detail('All settings',diff({},r.settings,true)));
}
async function begin(r,duplicate=false,target=null){
  const t={name:r?.name||'Untitled',notes:r?.notes||'',source:r?.source||'',tags:r?.tags||'',profile:duplicate?null:r?.profile||null,settings:copy(r?P.base(r,{}):L.blank()),bundle:copy(r?.bundle||null),includePP:r?.includePP!==false};
  if(duplicate)t.name+=' copy';
  if(target){t.target=target;t.profile=null;t.name=W.uniqueName(w.revisions,t.name)}
  const go=async()=>{page='studio';tab='Shooting';await change('Open editor',x=>x.studio=t)};
  if(w.studio)return dialog('Replace current edit?','Your existing editor draft can be recovered with Undo.','Open profile',go);
  return go();
}
function newTrial(){
  dialog('New comparison',label('Name',input('trialName','Look comparison'))+label('Reference',select('trialRef',revPairs(),null))+
    label('Total columns',select('trialCount',[[2,2],[3,3],[4,4]],3)), 'Create',()=>{
      const r=find(w,value('trialRef')),count=+value('trialCount'),name=value('trialName');
      trialID=L.id();trialColumn=0;allFields=false;bank=r.settings.pp||1;
      return change('New comparison',x=>x.trials.push({id:trialID,rid:r.id,name,variants:Array.from({length:count-1},(_,i)=>({name:'Trial '+(i+1),settings:copy(P.base(r,{}))}))}));
    });
}
function stageTrials(){
  const t=trial(),r=find(w,t.rid),reference=P.base(r,{});
  const variants=[{name:'Reference',settings:reference},...t.variants];
  dialog('Stage variations',each(variants,(v,i)=>label(esc(v.name),select('choose'+i,[['','Leave out'],...positionPairs],'')))+
    box('retainTrial',1,'Keep local slot overrides and package edits')+
    '<small>Start every column from '+esc(revLabel(r))+'. Local edits are excluded unless selected.</small>',
    'Compare',()=>{
      const changes={},names={},extra=[],keep=checked('retainTrial').length;
      for(const [i,v] of variants.entries()){
        const n=+value('choose'+i);if(!n)continue;
        check(!changes[n],'Choose distinct destinations');
        changes[n]=W.trialDraft(w,r,v.settings,w.drafts[n],keep);
        names[n]=v.name;
        const final=state(changes[n]);
        for(const k of C.keys)if(final[k]!==v.settings[k])extra.push(row(['M'+n,esc(keyName(k)),esc(fmt(k,v.settings[k])),esc(fmt(k,final[k]))]));
      }
      const ns=Object.keys(changes);check(ns.length,'Choose at least one destination');
      const states=ns.map(n=>state(changes[n]));
      const keys=C.keys.filter(k=>states.some(s=>s[k]!==reference[k]));
      const summary='<h3>Final settings against saved reference</h3>'+
        (keys.length?table(['Setting','Reference',...ns.map(n=>'M'+n+' · '+esc(names[n]))],
          each(keys,k=>row([esc(keyName(k)),esc(fmt(k,reference[k])),...states.map(s=>esc(fmt(k,s[k])))]))):'<p>No differences</p>')+
        (extra.length?warn('Destination edits changed the comparison. Check these overrides before applying.')+
          table(['Slot','Local override','Trial','Final'],extra.join('')):'');
      stage('Stage variations',changes,summary);
    });
}

function checklist(plans,status=null){
  const ns=slots.filter(n=>plans[n]),rest=slots.filter(n=>!plans[n]);
  const manual=ns.filter(n=>W.manualKeys(plans[n]).length);
  const order=[...manual.sort((a,b)=>Number(W.manualKeys(plans[b]).includes('shutter'))-Number(W.manualKeys(plans[a]).includes('shutter'))),...ns.filter(n=>!manual.includes(n))];
  return '<section class="checklist"><h3 class="accent">'+(manual.length?'Camera check needed':'No outstanding manual changes')+'</h3>'+
    each(order,n=>{
      const p=plans[n],keys=W.manualKeys(p),changed=C.keys.filter(k=>p.rows[k]?.state==='Change');
      const steps=keys.map(k=>{
        const r=p.rows[k];
        return (k==='shutter'?'Set ':'Set '+keyName(k)+' ')+fmt(k,r.request)+' on camera. File retains '+fmt(k,r.result)+'.';
      });
      const included=p.included||[],kept=C.banks.filter(b=>!included.includes(b));
      const info=p.included?'<small>'+(included.length?'Active look · '+esc(p.look)+' · Include '+included.map(b=>'PP'+b).join(', ')+(kept.length?' · Other looks unchanged':''):'Picture Profile off · Saved looks stay on the card')+'</small>':'';
      const outcome=status?status[n]:p.errors.length?'Blocked':p.changes.length?'Planned':keys.length?'No writable changes':Object.values(p.rows).some(r=>r.state==='Unknown')?'All specified values match · some readings unknown':'File already matches requested active values';
      return '<div class="checkline"><strong>M'+n+' · '+esc(p.name||p.draft&&'Profile'||'Restore')+'</strong>'+
        (steps.length?'<b class="accent">'+esc(steps[0])+'</b>':'')+
        (steps.length>1?detail((steps.length-1)+' more camera checks','<ol>'+each(steps.slice(1),s=>'<li>'+esc(s)+'</li>')+'</ol>'):'')+
        '<small>'+esc(p.draft&&p.setName==='Local draft'?
          (A.modified(w,p.draft)?'Unsaved draft · ':'')+short(state(p.draft),packageOf(p.draft)):
          p.setName&&Number.isFinite(Date.parse(p.setName))?time(p.setName):p.setName||'Snapshot')+' · '+esc(outcome)+'</small>'+
        (changed.length?detail('See '+changed.length+(changed.length===1?' change':' changes'),each(changed,k=>'<p>'+esc(keyName(k)+' · '+fmt(k,p.rows[k].old)+' → '+fmt(k,p.rows[k].result))+'</p>')):'')+info+
        warn(p.errors.join(' · '))+'</div>';
    })+(rest.length?'<p>Untouched · '+rest.map(n=>'M'+n).join(', ')+'</p>':'')+'</section>';
}
/* @lab */
function historyEntry(h){
  let body='';
  try{
    const {pending,targets,sets,status,plans}=JSON.parse(h.report);
    body=pending?'<p>'+esc(sets.join(', '))+' · '+esc(targets.map(n=>'M'+n).join(', '))+' · No files changed</p>':
      checklist(plans,status);
  }catch{body=warn('Summary unavailable. Inspect the technical report.')}
  return '<article><h3>'+esc(h.summary)+' · '+time(h.date)+'</h3>'+body+
    detail('Technical report','<p>Backup '+esc(h.backup)+'</p><pre>'+esc(h.report)+'</pre>')+'</article>';
}
function labBackups(){
  return heading('Backups','Manage workspace copies and simulated memory snapshots.',
    btn('export','Export workspace','primary')+btn('exportAll','Export all snapshots')+btn('import','Import archive'))+
    folderPanel()+panel('Simulation history',(w.recovery?'<h3>Interrupted · recorded progress</h3>'+checklist(w.recovery.plans,w.recovery.status):'')+
      (each([...w.history].reverse(),historyEntry)||'No simulated installations yet.'))+
    panel('Memory snapshots · '+w.backups.length,'<p>Each snapshot contains four simulated memories. Keep exports on your computer, away from camera media.</p>'+
      each([...w.backups].reverse(),b=>`<div class="bar itemline"><div>${esc(b.label)}<small>${esc(w.recovery?.backup===b.id?'Interrupted · review recovery':w.history.find(h=>h.backup===b.id)?.summary||'Snapshot · no linked history')} · All four slots</small><small>${time(b.date)} · ${b.id.slice(0,8)} · 18 KiB of memory data</small></div>
      <div class="tools">${btn('restore:'+b.id,'Restore slots','',!!source)+btn('remove:'+b.id,T.protectedBackup(w,b.id)?'Protected':'Remove','',T.protectedBackup(w,b.id))}</div></div>`))+
    panel('Pre-replacement workspaces',each(w.safety,b=>btn('safety:'+b.key,'Preview '+time(b.date)))||'No replacements yet.');
}
/* @end */
function canReview(){
  return !!source&&!Object.keys(source.errors).length&&!w.recovery&&!w.cardOperation;
}
function backups(){
  /* @lab */ return labBackups(); /* @end */
  const originals=w.backups.filter(b=>Object.hasOwn(w.originals||{},b.id)).reverse();
  const ready=canReview();
  return heading('Backups','Your library and the original files from the selected memory folder.'
    /* @directory */,btn('sd:manage','Advanced card manager')/* @endDirectory */)+
    panel('Your library','<p>Download a copy before clearing site data or moving to another computer. Restore it before linking a new folder.</p>'+btn('export','Download a backup')+btn('import','Restore a backup'))+
    folderPanel()+
    /* @integrated */detail('Setup snapshots · Included in workspace exports',each(w.backups.filter(b=>w.setupReceipts?.[b.id]).reverse(),b=>'<p>'+esc(time(b.date))+' · '+esc(b.label)+'</p>')||'No setup snapshots yet.')+
    /* @endIntegrated */'<section class="panel"><div class="bar"><h2>Camera originals · '+originals.length+'</h2><div class="tools">'+
    btn('cardBackup','Back up M1–M4','',!ready)+btn('exportOriginals','Export originals','',!originals.length)+'</div></div>'+
    '<p>'+(ready?'All four memories were found. Each backup rechecks the files.':'Connect a card or folder with four valid memories to make a backup or review a restore.')+
    ' Original files are saved in this browser and included in workspace backups. Keep exports off camera media.</p>'+
    each(originals,b=>'<div class="bar itemline"><div>'+esc(b.label)+'<small>'+esc(time(b.date))+' · All four memories</small>'+detail('Show details',esc(b.id))+'</div>'+
      /* @native */(sessions.get(source)?.paired&&!sessions.get(source).owns(w,b.id)?
        '<small>Previous or unpaired capture · Export only</small>':
        btn('cardRestore:'+b.id,'Review restore','',!ready))/* @elseNative */btn('cardRestore:'+b.id,'Review restore','',!ready)/* @endNative */+'</div>')+
    (originals.length<w.backups.length?'<small>Other archived snapshots remain in your workspace export. Imported snapshots cannot authorize a restore.</small>':'')+
    '</section>'+panel('Pre-replacement workspaces',each(w.safety,b=>btn('safety:'+b.key,'Preview '+time(b.date)))||'No replacements yet.');
}
async function exportOriginals(){
  const originals=[];
  for(const b of w.backups)if(Object.hasOwn(w.originals||{},b.id))originals.push(await Card.originalBackup(w,b.id));
  check(originals.length,'Capture the four original files first.');
  download(await S.archive({...w,backups:originals},'backups'));
}
function memoryWarning(plan){
  return plan.backup?warn('Before writing or restoring, close other apps editing these memories. Changes made during a save can be overwritten without warning.'):'';
}
function stopCardReview(e,title){
  source=null;draw();
  if(e instanceof M.MemoryConflict)
    return dialog(title+' · M'+e.slot+' changed',warn('No card files were written. Your drafts are unchanged.')+
      '<p>Close other memory editors and select the card again. Save any drafts you want to keep before reloading M'+e.slot+'. Then start a new review.</p>');
  dialog(title,warn(e.message)+'<p>Check the files and reconnect the card for a new review. No card files were written.</p>');
}
/* @round */
async function batchRun(fn){
  accept=refresh=null;
  busy=true;app.inert=true;status();
  for(const button of modal.querySelectorAll('button,input'))button.disabled=true;
  try{await fn()}
  catch(e){
    /* @directory */if(editDeclined(e))return;/* @endDirectory */
    source=null;
    const saved=await db.read().catch(()=>null);
    if(saved)w=saved;
    /* @native */if(e instanceof destination.PathMismatch)return matchFolder(e);/* @endNative */
    const progress=w.cardOperation;
    dialog('Operation stopped',warn(e.name==='QuotaExceededError'?'Storage is full. Check the SD card and the Mac backup drive.':e.name==='AbortError'?'Selection cancelled. No automatic retry will run.':e.message)+
      (progress?.schema==='batch-1'?'<p>Last recorded · Verify these against the files before continuing.</p>'+
        each(slots,n=>'<p>M'+n+' · '+esc(progress.status?.[n])+'</p>')+detail('Show details',esc(progress.backup)):'')+
      '<p>Check Backups and reconnect the same destination. No automatic retry or rollback will run.</p>');
  }finally{app.inert=false;busy=false;draw()}
}
function batchStep(title,body,action,fn,required){
  dialog(title,body,action,()=>batchRun(fn),!!required,required?()=>{modal.querySelector('[data-a="confirm"]').disabled=![].concat(required).every(name=>checked(name).length)}:null);
}
function batchUI(){
  check(sessions.has(source),'Reconnect the destination.');
  return BatchUI.workflow(sessions.get(source),w,db,folder,{step:batchStep,/* @directory */needsBackup,
    run:(fn,n)=>{
      dismissNotice();
      const progress=setTimeout(()=>toast('Checking '+(n?'M'+n:'M1–M4')+'… Leave the card in the reader.',0),350);
      return batchRun(fn).finally(()=>{
        clearTimeout(progress);
        if(timer===null)dismissNotice();
      });
    },
    skipPrompt:async()=>G.preferences(await db.read(G.key).catch(()=>null)).skipWritePrompt===true,
    rememberPrompt:()=>remember({skipWritePrompt:true}),toast,
    complete:(message,details,verified)=>{
      close();page='home';cardNotice(message,details,verified);
    },/* @endDirectory */dialog,report,box,checked,detail,esc,warn,table,row,disconnect:()=>{source=null},reconnect:fresh=>{source=fresh.reader;sessions.set(source,fresh)}});
}
/* @endRound */function chooseReview(n,restore){
  check(canReview(),'Reconnect the card with all four memories.');
  /* @round *//* @native */if(sessions.get(source)?.paired)/* @endNative */return batchUI().choose(n,restore);/* @endRound */const selected=restore?w.backups.find(b=>b.id===restore):null;
  const s=restore?null:state(w.drafts[n]);
  const choices=restore?label('Restore to original slot',select('restoreSlot',positionPairs,1)):
    '<p><strong>'+esc(describe(w.drafts[n]))+'</strong> · '+(s.pp?'Active PP'+s.pp:'Picture Profile off')+'</p>'+
    detail('Include additional Picture Profiles',each(C.banks.filter(b=>b!==s.pp),b=>box('extraPP',b,'PP'+b)));
  dialog(restore?'Review restore · '+esc(time(selected.date)):'Review M'+n,
    '<p>'+esc(source.location)+' · Read only</p>'+choices+
    '<p>For a proposed change, the app saves and verifies all four originals in this browser. A connected backup folder receives the updated workspace. The selected memory files stay unchanged.</p>',
    'Preview changes',()=>cardTask(restore?Number(value('restoreSlot')):n,restore,checked('extraPP').map(Number)));
}
async function cardTask(n,restore,extra){
  check(canReview(),'Connect a card or folder with four valid memories first.');
  const reader=source;
  busy=true;status();
  try{
    if(n===undefined){
      await Card.backUp(w,db,reader);
      return toast('Verified M1–M4 originals in this browser.');
    }
    const plan=await Card.review(w,db,reader,[n],{restore,extras:{[n]:extra}});
    const p=plan.plans[n];
    const result=plan.backup?'Verified M1–M4 backup':
      p.errors.length?'Blocked · no backup created':'No changes · no new backup needed';
    /* @trial */
    if(!extra.length&&Pilot.eligible(reader,plan))return await pilotDialog(reader,plan);
    /* @done */dialog((restore?'Restore preview':'Change preview')+' · M'+n,
      '<p>'+result+'</p>'+detail('File details',esc(reader.location)+'/'+M.filename(n)+' · '+esc(plan.backup))+
      warn('Read only. Physical writes and restores are disabled.')+memoryWarning(plan)+
      (folder?.state.error?warn('Automatic folder backup paused. Check Backups before continuing.'):'')+
      report(plan)+detail('Original SHA-256','<small>'+esc(p.before)+'</small>'),
      plan.backup?'Recheck originals':'',async()=>{
        try{
          check(source===reader,'Source changed.');
          await Card.current(w,db,reader,plan.files);
          await Card.originalBackup(await db.read(),plan.backup,plan.files);
          dialog('Originals verified','All four files still match the backup. No card files were written.');
        }catch(e){
          stopCardReview(e,'Review stopped');
        }
      });
  }catch(e){
    stopCardReview(e,'Review stopped');
  }finally{busy=false;draw()}
}
/* @trial */
function pilotStep(title,body,action,fn){
  dialog(title,body,action,async()=>{
    // Consume the action before the first await. A second click cannot confirm a later step.
    accept=null;
    busy=true;status();
    for(const button of modal.querySelectorAll('button'))button.disabled=true;
    try{await fn()}
    catch(e){
      source=null;
      dialog('M4 test stopped',warn(e.message)+
        '<p>Reconnect and check the four memories. No automatic retry or restore will run.</p>');
    }finally{busy=false;draw()}
  });
}
async function pilotDialog(reader,plan){
  const trial=await Pilot.prepare(w,db,reader,plan);
  const summary='<p><strong>M4 · Auto white balance</strong></p>'+
    '<p>Amber stays at A3. Green/Magenta moves from 0 to M2. M1–M3 stay unchanged.</p>'+
    '<p>Verified M1–M4 backup · '+esc(plan.backup.slice(0,8))+'</p>';
  const confirm=()=>pilotStep('Write M4 only?',summary+memoryWarning(plan)+
    '<p>Test file · '+esc(reader.location)+'/CAMPRO04.DAT</p>','Write M4 only',async()=>{
      await trial.commit(true);
      source=null;
      dialog('M4 verified','<p>Auto WB · A3 · M2. All four files were reopened and checked. M1–M3 match the backup.</p>'+
        '<p>The test source is disconnected. Reconnect to read the saved memory.</p>');
    });
  const grant=()=>pilotStep('Allow editing CAMPRO04.DAT?',summary+
    '<p>Only the selected M4 file can receive permission. You can still cancel before writing.</p>',
    'Allow M4 only',async()=>{await trial.grant();confirm()});
  pilotStep('Review M4 test',summary+report(plan),'Select CAMPRO04.DAT',async()=>{await trial.pick();grant()});
}
async function pilotRecovery(){
  const reader=source,review=await Pilot.inspectRecovery(w,db,reader);
  const body=each(review.observed,(v,i)=>'<p>M'+(i+1)+' · '+esc(v)+'</p>')+
    '<p>Review only. No files will be changed.</p>';
  if(review.observed.includes('Unexpected'))return dialog('Unexpected memory contents',body);
  pilotStep('Review interrupted M4 test',body,'Acknowledge readback',async()=>{
    await Pilot.acknowledge(w,db,reader,review);
    source=null;dialog('Recovery reviewed','No files were written during recovery.');
  });
}
/* @done */function download(bundle){
  const url=URL.createObjectURL(new Blob([JSON.stringify(bundle)],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download='a7iii-'+bundle.payload.kind+'-'+Date.now()+'.json';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
async function previewImport(bundle){
  const data=await S.openArchive(bundle),full=bundle.payload.kind==='workspace';
  const {stats}=await S.merged(w,bundle);
  const form=full?label('Action',select('mergeType',[['merge','Merge'],['replace','Replace workspace',!!w.recovery]],'merge'))+
    '<h3>Use incoming assignments on merge</h3>'+each(slots,n=>box('positions',n,'M'+n+' · '+esc(describe(w.drafts[n]))+' → '+esc(data.drafts[n]?L.baseRevision(data,data.drafts[n]).name:'Unassigned')))+
    box('prefs',1,'Use incoming preferences and names')+each(C.banks,n=>data.prefs.names[n-1]!==w.prefs.names[n-1]?'<p>PP'+n+' · '+esc(w.prefs.names[n-1])+' → '+esc(data.prefs.names[n-1])+'</p>':''):'';
  dialog('Import '+esc(bundle.payload.kind),'<p>Merge · '+stats.added+' added, '+stats.skipped+' identical, '+stats.separate+' identity conflicts. Conflicting records stay separate.</p>'+form,
    'Review import',async()=>{
      const replace=value('mergeType')==='replace',positions=checked('positions').map(Number);
      const {out}=await S.merged(w,bundle,{replace,positions,preferences:!!checked('prefs').length});
      dialog(replace?'Replace current workspace?':'Confirm merge',warn(replace?'All current profiles, packages, preferences, drafts and sets will be replaced. A verified recovery copy will be kept. Memory backups remain.':'')+
        '<p>'+out.packages.length+' packages · '+out.revisions.length+' revisions · '+out.sets.length+' sets · '+out.trials.length+' comparisons · '+out.backups.length+' snapshots</p>'+
        each(slots,n=>'<p>M'+n+' · '+esc(out.drafts[n]?L.baseRevision(out,out.drafts[n]).name:'Unassigned')+'</p>'),
        replace?'Back up and replace':'Merge locally',async()=>{
          if(replace)out.safety.push(await S.safeguard(db,w));
          /* @directory */check(!w.cardOperation,'Resolve the interrupted operation before importing.');source=null;require('./card-ui').clear();/* @endDirectory */await db.commit(out);w=out;if(replace)catalog.clear();ppClip=null;live=false;page='home';close();replay=false;offer='';await remember({welcome:'started'});draw();toast('Local import complete');
        });
    });
}
/* @lab */
function connect(){
  dialog('Simulated card','<p>Only synthetic files in this browser are available. No connected device is accessed. The future physical workflow requires Chrome on macOS, a qualified reader and a read-only PRIVATE selection.</p>'+
    '<p>PRIVATE/SONY/SETTING/7M3N/ · CAMPRO01.DAT through CAMPRO04.DAT</p>'+label('Simulate a read',select('diagnostic',[[0,'All four memories'],[1,'Missing M4'],[2,'Damaged M4'],[3,'M4 access denied']],0)),
    'Scan demo files',()=>scanDemo(value('diagnostic')));
}
async function scanDemo(diagnostic='0'){
  const reader=T.virtual(w,db),read=reader.read;
  if(+diagnostic)reader.read=async n=>{
    if(n!==4)return read(n);
    if(+diagnostic===1)throw new DOMException('Missing file','NotFoundError');
    if(+diagnostic===2){const bytes=await read(n);bytes[420]^=1;return bytes}
    throw Error('Access denied. Check read permission.');
  };
  const data=await M.scan(reader);
  page=extended?'home':'backups';live=true;comparing=false;
  await change(null,x=>x.scan={...data,date:L.now()});
}
function targets(source){
  check(live,'Connect the simulated card first');
  check(!Object.keys(w.scan.errors).length,'All four memories must validate before installation or restore.');
  if(!source&&W.current(w)&&setInfo(W.current(w)).draft)return dialog('Draft set','Resolve conflicts and choose Update set → Save ready set before installing.');
  const b=w.backups.find(b=>b.id===source);
  dialog(source?'Restore from '+time(b.date):'Choose memories',
    '<p>Only selected slots change. The app will back up all four original files before confirmation.</p>'+
    each(slots,n=>box('targets',n,'M'+n+' · '+(source?'Restore original':esc(describe(w.drafts[n]))),false,!source&&!w.drafts[n])+
      (!source&&w.drafts[n]?detail('Extra banks for M'+n,'<div class="checks">'+each(C.banks,k=>box('banks'+n,k,esc(ppTitle(k,packageOf(w.drafts[n]),state(w.drafts[n]),true)),state(w.drafts[n]).pp===k,state(w.drafts[n]).pp===k))+'</div>'):''))+
    label('Training scenario',select('fault',[[0,'Normal'],...slots.map(n=>[n,'Interrupt before M'+n+' readback'])],0)),
    'Prepare review',()=>{
      const extras=Object.fromEntries(slots.map(n=>[n,checked('banks'+n).map(Number)]));
      return prepare(checked('targets').map(Number),{source,extras},+value('fault'));
    });
}
/* @end */
function report(plan,status,diagnostic=''){
  return checklist(plan.plans,status)+detail('Show details',diagnostic+each(slots,n=>{
    const p=plan.plans[n];if(!p)return '<p>M'+n+' · Leave unchanged</p>';
    const ks=Object.keys(p.rows),d=p.draft,manual=W.manualKeys(p),changed=ks.filter(k=>p.rows[k].state==='Change');
    const group=items=>table(['Setting','Current','Assigned','Requested','Result','Decision'],each(items,k=>{
      const r=p.rows[k];return row([esc(keyName(k))+(d&&Object.hasOwn(d.over,k)?' · override':''),esc(fmt(k,r.old)),d?esc(fmt(k,P.base(rev(d),d)[k])):'—',esc(fmt(k,r.request)),esc(fmt(k,r.result)),esc(r.state+' · '+r.note)]);
    }));
    return '<h3>M'+n+' · '+M.filename(n)+' · '+p.changes.length+' changed bytes</h3><small>Planned SHA-256 · '+esc(p.sha256)+'</small>'+warn(p.errors.join(' · '))+
      (d?'<p>'+pinLabel(d)+(d.exception?' · Temporary JPEG only. No RAW file. Underlying format '+fmt('format',d.over.format??rev(d).settings.format):'')+'</p>':'')+
      (ks.length?detail('Verified mappings · '+changed.length,group(changed),true)+detail('Manual checks · '+manual.length,group(manual),!!manual.length)+detail('All requests and retained values',group(ks)):'')+
      detail('Exact byte changes',table(['Offset','Original','Planned'],each(p.changes,([i,a,b])=>row(['0x'+i.toString(16),a,b]))));
  }));
}
/* @lab */
async function prepare(ns,options={},fault=0){
  check(!source,'Read-only folder selected. Disconnect to rehearse a simulated write.');
  const reader=T.virtual(w,db,fault);
  let plan;
  try{plan=await T.prepare(w,db,reader,ns,options)}
  catch(e){w=await db.read();draw();throw e}
  const label=plan.changed.map(n=>'M'+n).join(', ');
  dialog('Review simulated '+plan.kind.toLowerCase()+(plan.targets.length===1?' · M'+plan.targets[0]:''),
    (extended||ns.length>1?'<p>PRIVATE/SONY/SETTING/7M3N/ · Runs in numerical order. Earlier changes can remain if a later step fails.</p>':'<p>Simulation only · No physical SD card will be changed.</p>')+
    (plan.backup?'<p>Verified backup · All four slots · '+plan.backup+'</p>':warn(plan.targets.some(n=>plan.plans[n].errors.length)?'Blocked. Resolve the conflicts below.':'No verified changes to apply.'))+
    memoryWarning(plan)+report(plan)+(plan.backup?box('confirm',1,'I confirm the simulated destination, changes and manual steps.'):''),
    plan.backup?'Simulate '+plan.kind.toLowerCase()+' to '+label:'',async()=>{
      check(checked('confirm').length,'Confirm the destination and omissions first.');
      modal.querySelector('[data-a="confirm"]').disabled=true;
      try{
        const status=await T.run(w,db,reader,plan,true);
        draw();dialog('Simulated readback complete',report(plan,status)+
          '<p>All four slots backed up · '+plan.backup+'. Camera recall is untested.</p>');
      }catch(e){
        w=await db.read();live=false;draw();
        const reason=e instanceof M.MemoryConflict?e.message+' No further slots will be attempted. Check all four memories before trying again.':e.message;
        dialog('Simulation stopped',warn(reason)+(w.recovery?btn('recover','Review recovery'):'Start a new review.'));
      }
    });
}
async function recover(){
  const r=w.recovery;check(r,'Nothing to recover');
  let info;
  try{info=await T.reconcile(w,T.virtual(w,db))}
  catch(e){return dialog('Recovery unavailable',warn(e.message)+'Export your workspace before investigating.')}
  dialog('Review interrupted simulation','<p>Backup '+r.backup+'. No automatic retries. These are new, read-only observations.</p>'+
    table(['Memory','Recorded progress','Current reading'],each(slots,n=>row(['M'+n,esc(r.status[n]),esc(info.status[n])])) )+
    '<div class="tools">'+btn('keep','Keep current state')+btn('replay','Review remaining','',!info.retry.length)+btn('rollback','Restore selected originals','',!info.valid)+'</div>'+
    each(Object.values(info.errors),registration));
}
/* @end */
function replaceColumn(n,title,getDraft){
  const go=async()=>{
    const next=await getDraft();
    slot=n;
    await change(title+' · M'+n,x=>{x.drafts[n]=next});
    if(!tips.welcome||replay){replay=false;await remember({welcome:'started'});draw()}
  };
  if(A.modified(w,w.drafts[n])&&!same(W.current(w)?.drafts[n],w.drafts[n])){
    draw();
    return dialog('Replace the M'+n+' draft?','This column has unsaved setup changes. Other columns and saved setups stay unchanged.',title,go);
  }
  return go();
}
// Include names and settings that have no camera offset in the local integrity check.
async function verifyStored(record,collection){
  const stored=(await db.read())[collection].find(item=>item.id===record.id);
  check(stored&&await M.digest(stored)===await M.digest(record),'Local checksum failed. Reopen the workspace and verify this save.');
  if(!extended)catalog.remember(collection==='sets'?'set/'+record.id:collection==='packages'?'pp/'+record.family:'rev/'+record.id);
}
function profileFields(n,placeholder,compact=false){
  const current=Palette.describe(A.color(w,w.drafts[n],n)),used=usedColors(n);
  const choices=Palette.choices.some(c=>c.id===current.id)?Palette.choices:[...Palette.choices,current];
  const colors='<fieldset class="saveColors"><legend>Setup color</legend><div>'+each(choices,({id,name})=>{
      const hint=esc(name+(used.has(id)?' · In use':''));
      return `<input type="radio" name="profileColor" data-swatch="${id}" value="${id}" title="${hint}" aria-label="${hint}" ${id===current.id?'checked':''}>`;
    })+'</div></fieldset>';
  return label('Setup name',input('columnName','','placeholder="'+placeholder+'" autofocus'))+
    (compact?detail('Change setup color',colors):colors);
}
async function saveColumn(n,name,asCopy=false){
  let saved;
  const [tint]=checked('profileColor');
  await change((asCopy?'Copy':'Save')+' M'+n+' profile',x=>{
    if(tint&&x.drafts[n].local)A.setColor(x,n,tint);
    saved=A.save(x,n,name,{asCopy});
  });
  await verifyStored(saved,'revisions');
  await firstSave(saved.name);
  return saved;
}
function renameShootingProfile(n){
  const {profile}=rev(w.drafts[n]);
  const assigned=slots.filter(i=>rev(w.drafts[i])?.profile===profile).map(i=>'M'+i).join(', ');
  dialog('Rename shooting setup',label('Setup name',input('renameProfileName',L.latest(w,profile).name,'autofocus'))+
    '<p>This name applies to all saved versions and to '+assigned+'. Settings and unsaved edits stay as they are.</p>',
    'Rename',async()=>{
      const name=value('renameProfileName').trim();
      await change(null,x=>L.renameProfile(x,profile,name));
      await verifyStored(L.latest(w,profile),'revisions');
      $('#assign'+n)?.focus({preventScroll:true});
      toast('Setup name saved · '+name);
    });
  $('#renameProfileName').select();
}
function copyShootingProfile(n){
  dialog('Create a copy',label('Setup name',input('copyName',A.profileCopyName(w,n),'autofocus'))+
    '<p>Save the settings currently in M'+n+', including edits, color, Picture Profile set and active look. Only M'+n+' will switch to the new setup. The original stays unchanged.</p>',
    'Save',async()=>{
      const saved=await saveColumn(n,value('copyName'),true);
      $('#assign'+n)?.focus({preventScroll:true});
      toast(saved.name+' saved · M'+n);
    });
  $('#copyName').select();
}
function revisionPreview(plan){
  const {n,meta,settings,changed,kept,restoreId,labelsChanged,errors}=plan;
  const verb=restoreId?'Restore':'Update';
  const count=changed.length,old=meta.settings;
  const summary=count?count+' setting'+(count===1?'':'s')+' will change.':'The settings match.';
  const values=(s,k)=>esc(fmt(k,s[k]));
  const details=count?table(['Setting','Saved · v'+meta.number,restoreId?'Selected version':'From M'+n],
    each(changed,k=>row([esc(keyName(k)),values(old,k),values(settings,k)])),'revisionChanges'):'';
  const retained=kept.length?detail('Keeping '+kept.length+' saved values missing from M'+n,
    table(['Setting','Kept'],each(kept,k=>row([esc(keyName(k)),values(old,k)])))):'';
  const action=verb+' '+esc(meta.name)+' as v'+(meta.number+1)+' and load it in M'+n+'?';
  return '<p><strong>'+summary+'</strong></p>'+details+retained+
    (labelsChanged?'<p>The Picture Profile set and its labels will also return to this version.</p>':'')+
    (!restoreId&&(meta.includePP===false||rev(w.drafts[n]).includePP===false&&!w.drafts[n].bundle)?
      '<p>This update excludes Picture Profiles.</p>':'')+
    (errors.length?warn(errors.join(' · ')):count||labelsChanged?
      '<p>'+action+'</p><small>Earlier versions, other slots, saved memory sets and the SD card stay unchanged.</small>':'');
}
async function saveRevision(plan){
  let saved;
  await change((plan.restoreId?'Restore ':'Update ')+plan.meta.name,x=>{saved=A.commitRevision(x,plan)});
  await verifyStored(saved,'revisions');
  $('#assign'+plan.n)?.focus({preventScroll:true});
  toast(saved.name+' · v'+saved.number+' saved and loaded in M'+plan.n);
}
function revisionDialog(n,history=false,saveNew=null){
  const d=w.drafts[n],r=rev(d),previous=d.readFrom&&find(w,d.readFrom)?.profile;
  const latest=r.profile&&L.latest(w,r.profile);
  const list=history?A.versions(w,r.profile):A.profiles(w).filter(t=>t.profile!==r.profile)
    .sort((a,b)=>Number(b.profile===previous)-Number(a.profile===previous)||a.name.localeCompare(b.name));
  const choices=list.map(t=>{
    const sameName=list.some(x=>x!==t&&(history?x.number===t.number:x.name===t.name));
    const name=history?'v'+t.number+' · '+time(t.date):t.name;
    const badge=history?[t===latest?'Latest':'',t===r?'In M'+n:''].filter(Boolean).join(' · '):
      t.profile===previous?'Previously in M'+n:'v'+t.number;
    return [t.id,name+(sameName?' · '+t.id.slice(0,6):''),A.color(w,{rid:t.id},n),badge];
  });
  if(!history)choices.unshift(['','Choose a saved setup…']);
  const picker=colorSelect('revisionTarget',choices,history?(list[1]||latest).id:'',
    'aria-label="'+(history?'Saved version':'Setup to update')+'"');
  const tabs=saveNew&&list.length?'<div class="revisionTabs">'+
    '<label><input type="radio" name="saveMode" value="new" checked>Save as new</label>'+
    '<label><input type="radio" name="saveMode" value="update">Update existing setup</label></div>':'';
  const form=saveNew?'<div id="newSetup">'+profileFields(n,'e.g. Indoor family')+'</div>':'';
  const body=tabs+form+'<div id="reviseSetup" '+(saveNew?'hidden':'')+'>'+
    label(history?'Compare with the latest save · v'+latest.number:'Setup to update',picker)+
    (history?'':'<small>Use the settings from M'+n+'. Keep the selected setup’s name, color, notes and Picture Profile labels.</small>')+
    '<div id="revisionPreview" aria-live="polite"></div></div>';
  const title=history?'Version history · '+esc(r.name):saveNew?'Save M'+n+' setup':'Apply M'+n+' to another setup';
  let plan;
  function update(){
    const fresh=!!saveNew&&(!list.length||checked('saveMode')[0]==='new');
    const confirm=modal.querySelector('[data-a="confirm"]'),id=value('revisionTarget');
    if(saveNew)$('#newSetup').hidden=!fresh;
    $('#reviseSetup').hidden=fresh;
    plan=!fresh&&id?A.revisionPlan(w,n,history?latest.id:id,history?id:null):null;
    $('#revisionPreview').innerHTML=plan?revisionPreview(plan):'';
    confirm.textContent=fresh?'Save setup':history?'Restore as new version':'Update setup';
    confirm.disabled=!fresh&&(!plan||!!plan.errors.length||!plan.changed.length&&!plan.labelsChanged);
  }
  dialog(title,body,'Save setup',()=>{
    if(plan){
      check(value('revisionTarget')===(plan.restoreId||plan.targetId),'Review the selected setup again.');
      return saveRevision(plan);
    }
    if(saveNew&&!$('#newSetup').hidden)return saveNew();
  },true,update);
  update();paintSwatches(modal);
}
function storeColumn(n){
  const d=w.drafts[n],r=rev(d);
  if(!A.modified(w,d))return;
  const commit=async name=>{
    await saveColumn(n,name);
    toast('Saved '+rev(w.drafts[n]).name+' · M'+n+(w.prefs.archived.includes(r.profile)?' · Still archived':''));
  };
  if(d.local){
    return revisionDialog(n,false,()=>commit(value('columnName')));
  }
  if(L.latest(w,r.profile)!==r)return dialog('Update '+esc(r.name)+'?','Another column or session saved newer settings. Use this column as the latest save? Other assignments stay unchanged.','Save setup',()=>commit());
  return commit();
}
async function readMemories(){
  check(canReview(),'Connect a card with all four memories.');
  const reader=source,workspace=w;
  let files,settings;
  try{
    files=await Card.inspect(reader);
    settings=Object.fromEntries(slots.map(n=>[n,C.decoded(M.unpack(files[n]),n).s]));
  }catch(e){return stopCardReview(e,'Read stopped')}
  const readable=slots.filter(n=>settings[n]);
  const actions=Object.fromEntries(readable.map(n=>[n,A.readAction(w,w.drafts[n],settings[n])]));
  const changed=readable.filter(n=>actions[n]!=='keep');
  return protectDrafts(changed,'Read all four memories?','Read all',async()=>{
    check(source===reader&&w===workspace&&canReview(),'The card or workspace changed. Read again.');
    try{await Card.current(w,db,reader,files)}
    catch(e){close();return stopCardReview(e,'Read stopped')}
    if(changed.length)await change('Read all memories',x=>{
      for(const n of changed)x.drafts[n]=A.read(x,settings[n],x.drafts[n]);
      x.transfers={};
    });
    for(const n of readable)reader.loaded[n]=settings[n];
    if(slots.some(unrecognized)){
      showInspector.delete(reader);
      close();draw();
      const notes=each(readable,n=>whiteBalanceNotes(n,settings[n]));
      return cardNotice(readable.length?'Recognized memories loaded. Unknown types were skipped.':'Card checked. Your drafts are unchanged.',notes||null,!notes);
    }
    close();draw();
    const notes=each(readable,n=>whiteBalanceNotes(n,settings[n]));
    if(notes)return cardNotice('M1–M4 loaded. Check white balance on your camera.',notes);
    cardNotice('M1–M4 loaded from the card.',null,true);
  },n=>actions[n]==='confirm');
}
function whiteBalanceNotes(n,actual){
  const unverified=Object.values(C.fields).filter(f=>f.wb&&actual[f.key]==null);
  return each(unverified,f=>'<p>M'+n+' · '+esc(f.label)+' · '+esc(fmt(f.key,actual[f.key]))+'</p>');
}
async function readColumn(n,replace=false){
  check(!w.recovery&&!w.cardOperation,'Resolve the interrupted operation first.');
  let bytes;
  let reader=source;
  /* @lab */ reader??=T.virtual(w,db); /* @end */
  check(reader,'Choose the card or its memory folder.');
  try{bytes=await reader.read(n)}
  catch(e){
    if(!source)throw e;
    if(e instanceof M.MemoryConflict)return stopCardReview(e,'Read stopped');
    delete source.loaded[n];source.errors[n]='Reconnect the card';close();draw();
    return dialog('M'+n+' unavailable',warn(e.message)+'<p>The column is unchanged. Check the card and reconnect it.</p>');
  }
  const actual=C.decoded(bytes,n).s;
  if(!actual||showInspector.has(reader)){
    check(reader===source&&source?.videos?.[n],'Reconnect this memory for a read-only preview.');
    showInspector.add(reader);close();draw();
    const title=$('#videoHead'+n);
    toast('M'+n+' checked · The file matches this view.');
    title?.focus({preventScroll:true});
    title?.closest('.sheet')?.scrollTo(0,0);
    title?.scrollIntoView({block:'nearest',inline:'nearest'});
    return;
  }
  const action=A.readAction(w,w.drafts[n],actual);
  if(!replace&&action==='confirm')return confirmTransfer(n,false);
  const keep=action==='keep',next=keep?w.drafts[n]:A.read(w,actual,w.drafts[n]);
  slot=n;
  if(!keep||!source)await change('Read memory · M'+n,x=>{
    if(!keep){if(extended)x.working=null;x.drafts[n]=next}
    if(source){if(x.transfers)delete x.transfers[n]}
    /* @lab */ else (x.transfers??={})[n]={kind:'read',file:x.card[n],actual}; /* @end */
  });
  if(source===reader&&source){
    source.loaded[n]=actual;
    const notes=whiteBalanceNotes(n,actual);
    draw();
    if(notes)return cardNotice('M'+n+' loaded. Check white balance on your camera.',notes);
  }
  toast('M'+n+' · '+(keep?'Already matches the card.':next.local?(A.profiles(w).length?'Loaded. Save as new or update an existing setup.':'Loaded. Save to give it a name.'):'Matched '+rev(next).name));
}
function confirmTransfer(n,write){
  const d=w.drafts[n],r=rev(d);
  // Re-read the slot after the decision so a removed or changed card cannot replace a draft.
  let proceed=()=>readColumn(n,true);
  /* @lab */ if(write)proceed=()=>writeColumn(n); /* @end */
  const op=write?'Write':'Read',old=!d.local&&L.latest(w,r.profile)!==r;
  const errors=C.saveConflicts(state(d));
  dialog('Save changes before '+(write?'writing':'reading')+' M'+n+'?',
    (/* @lab */write?'<p>Writing without saving keeps the draft. You’ll review the simulated write next. Cancelling that review won’t undo a local save.</p>':/* @end */
      '<p>Reading M'+n+' replaces your unsaved edits in this column. The card won’t change.</p>')+
    (d.local?profileFields(n,'Required only to save',!write):
      '<p>Saving updates <strong>'+esc(r.name)+'</strong> in your library.</p>')+
    (old?warn('Saving will replace a newer version with the settings in this column.'):'')+
    warn(errors.join(' · ')),'Save and '+op.toLowerCase(),async()=>{
      const name=d.local?value('columnName'):r.name;
      await saveColumn(n,name);
      await proceed();
    },!!errors.length);
  if(d.local)paintSwatches(modal);
  modal.querySelector('[data-a="confirm"]').insertAdjacentHTML('beforebegin',btn('skipSave:'+n+':'+op,op+' without saving'));
}
/* @lab */
function transferDetails(n){
  const t=A.transfer(w,n);check(t?.differences,'Check the current memory again.');
  const {requested,actual}=w.transfers[n];
  dialog('M'+n+' · Written with differences','<p>Readback verified the simulated file. These settings were retained or require manual adjustment. Inactive banks may be included.</p>'+
    table(['Setting','Requested','On simulated card'],each(t.differences,k=>row([esc(keyName(k)),esc(fmt(k,requested[k])),esc(fmt(k,actual[k]))]))));
}
async function writeColumn(n){
  check(!source,'Physical card writing is disabled.');
  check(!w.recovery,'Resolve the interrupted operation in the original workspace first.');
  const scan=await M.scan(T.virtual(w,db));
  const problems=Object.entries(scan.errors);
  if(problems.length)return dialog('Simulation blocked',each(problems,([k,v])=>warn('M'+k+' · '+v)+registration(v)));
  const actual=C.decoded(M.unpack(scan.files[n]),n).s;
  check(actual,'This memory type is unknown.');
  await change(null,x=>{
    x.working=null;x.scan={...scan,date:L.now()};
    (x.transfers??={})[n]={kind:'scan',file:scan.files[n],actual};
  });
  live=true;
  if(A.transfer(w,n)?.current)return toast('M'+n+' already matches the simulated file.');
  return prepare([n]);
}
/* @end */
async function handleClick(action){
  const [a,arg,more]=action.split(':'),n=+arg,d=draft(),r=rev(d),item=find(w,arg);
  if(!extended&&!unsaved&&!modal.open&&page==='home'){
    if(a==='browseLooks'){catalog.browseLooks();return handleClick('page:catalog')}
    if(['look','lookTab','customLook','lookOff','chooseBank'].includes(a))return pickLook(a,n,more);
  }
  if(a==='close'){close();if(page==='backups')draw();return}
  if(a==='confirm')return accept?.();
  if(a==='retry')return persist();
  if(a==='pending')return S.archive(w).then(download);
  if(unsaved)throw Error('Retry or export unsaved edits before continuing.');
  if(modal.open)close();
  switch(a){
    /* @round */case 'batchRecovery':return batchUI().recover();/* @endRound *//* @trial */
    case 'verifyM4':return pilotRecovery();
    /* @done */case 'palette':return openPalette(arg);
    case 'tint':return chooseColor(arg,more);
    case 'folderPick':return /* @native */setupCardBackup()/* @elseNative */selectFolder()/* @endNative */;
    /* @directory */case 'folderCheck':{
      const session=sessions.get(source);
      check(session?.paired&&session.whole&&canReview(),'Connect the whole card first.');
      const verify=await session.checkWithoutCard(w,folder);
      return dialog('Check your backup without the card',
        '<p>Eject the card in Finder. Wait for it to disappear, then remove it from the reader. Keep this window open.</p>',
        'Check backup',async()=>{
          await verify();
          source=null;close();draw();toast('Backup verified with the card out.');
        });
    }/* @endDirectory */
    case 'folderSync':
      return folder.sync(w,true).then(()=>{draw();if(!folder.state.error&&folder.state.link)toast('Folder backup verified')});
    case 'folderOff':
      /* @native */check(!w.cardOperation,'Finish recovery before disconnecting its backup.');/* @endNative */return dialog('Disconnect backup folder?', '<p>Automatic copies will stop. The existing file will stay on your computer and edits will still save in this browser.</p>',
        'Disconnect',async()=>{
          await folder.disconnect();
          /* @directory */const session=sessions.get(source);
          if(session){session.paired=false;delete session.reader.pairId}/* @endDirectory */
          close();draw();
        });
    /* @directory */case 'mountCard':return pickSource();case 'sd':return cardTools().handle(arg,more);/* @endDirectory */case 'pickSource':return pickSource();
    case 'dropSource':source=null;live=false;break;
    case 'packageTab':return openTab(arg);
    case 'packageTint':await openTab(arg);return openPalette('package');
    case 'packageMenu':
      await openTab(arg);
      return $('#packageActions').togglePopover({source:$('#packageActions').previousElementSibling});
    case 'renamePackage':return renamePackage();
    case 'archiveProfile':return archiveShootingProfile(n);
    case 'archivedProfiles':return archivedShootingProfiles();
    case 'restoreProfile':return restoreShootingProfile(arg);
    case 'restoreColumnProfile':return restoreShootingProfile(rev(w.drafts[n]).profile);
    case 'archivePackage':return archivePackage();
    case 'archivedPackages':return archivedPackages();
    case 'restorePackage':return restorePackage(arg);
    case 'copyPackage':return copyPackage();
    case 'copyPP':
      ppClip={...P.capture(bench(),n),pasted:new Map()};
      draw();toast('PP'+n+' copied · Paste into any other look or tab.');return;
    case 'clearPP':ppClip=null;draw();return;
    case 'pastePP':{
      check(ppClip,'Copy parameters first.');
      const p=bench(),next=copy(p);
      P.paste(next,ppClip,n);
      ppClip.pasted.set(p.family+':'+n,next.names[n-1]);
      if(same(next,p)){draw();return toast('PP'+n+' already matches.')}
      return change('Paste into PP'+n,x=>x.workbench=next)
        .then(()=>toast('Pasted into PP'+n+' · '+next.names[n-1]+' · Undo available'));
    }
    case 'returnPackage':return returnPackage();
    case 'localPackage':return applyPackage(packageOrigin,null,copy(bench()));
    case 'backupStatus':page='backups';break;
    case 'dismissGuide':replay=false;await remember({welcome:'dismissed'});break;
    case 'resetTips':await remember(null);page='home';replay=true;break;
    case 'later':offer='';await remember({backupOffer:'later'});break;
    case 'downloadBackup':{
      const bundle=await S.archive(w);
      await S.openArchive(bundle);download(bundle);
      offer='';await remember({backupOffer:'download'});
      toast('Check Downloads for your backup. Keep it on your Mac.');break;
    }
    case 'beginRead':return dialog('Which memory would you like to read?',
      '<p>Choose the slot to load into the editor. Reading leaves the card unchanged.</p>'+
      /* @directory */(!source?'<p>Choose the whole card to register it later, or 7M3N to read just the memory folder. Reading only needs view access.</p>':'')+/* @endDirectory */
      '<div class="tools">'+
      each(slots,i=>btn('readColumn:'+i,'Read M'+i))+'</div>');
    case 'beginProfile':return replaceColumn(slots.find(i=>!w.drafts[i])||slot,'New setup',A.fresh);
    case 'newColumn':return replaceColumn(n,'New setup',A.fresh);
    case 'renameMemories':return renameMemories();
    case 'copyMemories':return saveMemories('copy');
    case 'archiveMemories':return archiveMemories(W.current(w).id,true);
    case 'archivedMemories':return archivedMemories();
    case 'restoreMemories':return archiveMemories(arg,false);
    case 'storeMemories':return saveMemories();
    case 'showVideo':case 'showDrafts':
      if(hasVideo()){
        if(a==='showVideo')showInspector.add(source);else showInspector.delete(source);
        draw();$('.sheet')?.scrollTo(0,0);
      }
      return;
    case 'readAll':return requestRead('all');
    /* @directory */case 'writeAll':
      check(canReview()&&sessions.get(source)?.paired&&sessions.get(source).onePicker,'Reconnect the card first.');
      check(slots.every(i=>w.drafts[i])&&!W.issues(w,w.drafts).length,'Check the four assignments first.');
      check(!slots.some(unrecognized),'Check unknown memory types before writing.');
      return batchUI().writeAll();
    /* @endDirectory */
    case 'storeColumn':return storeColumn(n);
    case 'renameProfile':return renameShootingProfile(n);
    case 'copyProfile':return copyShootingProfile(n);
    case 'applyProfile':return revisionDialog(n);
    case 'profileHistory':return revisionDialog(n,true);
    case 'readColumn':
      /* @lab */ return readColumn(n); /* @end */
      return requestRead(n);
    case 'skipSave':
      /* @lab */ if(more==='Write')return writeColumn(n); /* @end */
      return readColumn(n,true);
    /* @lab */
    case 'writeColumn':
      check(!w.recovery&&!source,'Disconnect the folder and finish recovery first.');
      return A.modified(w,w.drafts[n])?confirmTransfer(n,true):writeColumn(n);
    case 'checkColumn':return transferDetails(n);
/* @end */
    case 'cardReview':return chooseReview(n);
    case 'exportOriginals':return exportOriginals();
    case 'cardBackup':return cardTask();
    case 'cardRestore':return chooseReview(null,arg);
    case 'openPackages':packageOrigin=null;page='packages';window.scrollTo(0,0);break;
    case 'cat':return catalog.handle(arg,more);
    case 'page':if(page==='catalog')catalog.preserve();packageOrigin=null;page=arg;allFields=false;window.scrollTo(0,0);break;
    case 'slot':slot=n;comparing=false;tab='Shooting';break;
    case 'compare':comparing=slot!==n||!comparing;slot=n;allFields=false;break;
    case 'collapse':return change(null,x=>x.prefs.collapsed=!x.prefs.collapsed);
    case 'undo':case 'redo':return change(null,x=>L.undo(x,a==='redo'));
    case 'tab':tab=arg;break;
    case 'basic':query='';expanded.clear();editInactive.clear();break;
    case 'resetStyle':return chooseStyle(n,C.styleChoice(P.base(rev(w.drafts[n]),w.drafts[n])));
    case 'reveal':return jumpTo(n);
    case 'jumpField':return jumpTo(sections.findIndex((_,i)=>sectionKeys(i).includes(more)),n,more);
    case 'quick':return editValue('cell'+n,'pp',+more);
    case 'favorite':slot=n;return handleClick('fav:'+more);
    case 'advancedAll':sections.forEach((_,i)=>expanded.add(i));break;
    case 'sectionBasic':expanded.delete(n);editInactive.delete(n);break;
    case 'sectionAdvanced':expanded.add(n);break;
    case 'expand':if(expanded.has(n)){expanded.delete(n);editInactive.delete(n)}else expanded.add(n);break;
    case 'menu':slot=n;draw();return slotTools();
    case 'slotTools':return slotTools();
    case 'upgrade':slot=n;return chooseRev(L.latest(w,rev(draft()).profile).id,true);
    case 'copyRow':return copyRows(arg);
    case 'copyPart':return copyRows(null,n);
    case 'comparePackage':case 'jump':case 'newPackage':case 'duplicatePackage':case 'copyBank':case 'savePackage':case 'factory':
    case 'fromSlot':case 'rename':case 'upgradePP':case 'restoreBanks':return packageAction(a,n,more);
    case 'look':return editValue('slot','pp',n);
    case 'fav':return change(null,x=>{const f=x.prefs.favorites[r.profile]??=[];x.prefs.favorites[r.profile]=f.includes(n)?f.filter(i=>i!==n):[...f,n]});
    case 'archive':return change(null,x=>L.setProfileArchived(x,arg,!x.prefs.archived.includes(arg)));
    case 'star':return change(null,x=>{
      const f=x.prefs.stars;x.prefs.stars=f.includes(arg)?f.filter(i=>i!==arg):[...f,arg];
    });
    case 'advanced':page='grid';bank=state(d)?.pp||1;break;
    case 'axis':orientation=arg;draw('grid'+slot+'-'+C.pk(bank,gridFocus));return;
    case 'inspectBank':bank=n;orientation='bank';break;
    case 'gridCopy':return gridCopy();
    case 'copyGroups':return groupCopy();
    case 'reset':{const target=w.drafts[/^(grid|cell)/.test(arg)?+arg.slice(4):slot];return editValue(arg,more,P.base(rev(target),target)[more],true)}
    case 'resetAll':case 'resetShooting':return resetAll(a==='resetShooting');
    case 'exception':slot=n||slot;return dialog('JPEG only on M'+slot,'This memory will capture no RAW file. Restore the underlying format when the last JPEG-only feature is removed. Other conflicts still apply.','Accept exception',()=>change('JPEG exception M'+slot,x=>x.drafts[slot].exception=true));
    case 'saveDraft':return saveDraft();
    case 'previous':{
      const s=w.sets.find(t=>t.id===arg),old=s.previous;
      return dialog('Restore '+esc(old.name)+' · v'+(old.number||1)+'?',assignmentPreview(old.drafts)+'<p>Restores the saved set as a new version. Live drafts stay unchanged.</p>',
        'Restore version',()=>change('Restore set',x=>W.saveSet(x,old.name,old.drafts,s,setInfo(old).draft)));
    }
    case 'saveSet':case 'replaceSet':return saveSet(arg);
    case 'load':return loadSet(arg);
    case 'pair':if(w.revisions.length)return pair();break;
    case 'selectRev':return chooseRev(d?.rid);
    case 'first':return firstProfile(n);
    case 'blank':slot=n;return begin(null,false,n);
    case 'assignEmpty':slot=n;return w.revisions.length?chooseRev(undefined,true):firstProfile(n);
    case 'assignRev':return chooseRev(arg);
    case 'update':return chooseRev(L.latest(w,r.profile).id,true);
    case 'clear':return dialog('Unassign M'+slot+'?','Only this local draft is removed.','Unassign',()=>change('Unassign M'+slot,x=>delete x.drafts[slot]));
    case 'filter':filter=arg;search='';break;
    case 'view':return viewProfile(item);
    case 'compareRev':return dialog('Compare revisions',select('other',revPairs(),arg)+'<div id="diff"></div>','',null,false,el=>$('#diff').innerHTML=diff(item.settings,find(w,el.value).settings));
    case 'starter':{
      const t=L.starter(n);return dialog(esc(t.name),'<p>'+esc(t.notes)+'</p>'+starterEvidence(n)+research()+detail('All requested settings',diff({},t.settings,true)),'Copy to library',()=>handleClick('take:'+n));
    }
    case 'take':case 'lamp':{
      const t=a==='lamp'?L.lamplight():L.starter(n);t.name=W.uniqueName(w.revisions,t.name);filter='My profiles';return change(null,x=>L.save(x,t,t.settings));
    }
    case 'new':case 'edit':case 'duplicate':return begin(item,a==='duplicate');
    case 'resume':page='studio';break;
    case 'saveStudio':{
      const t=w.studio;check(t.name.trim(),'Enter a name');check(!C.conflicts(t.settings).length,'Resolve conflicts first.');
      function save(){
        page=t.target?'home':'library';filter='My profiles';
        if(t.target)slot=t.target;
        return change('Save editor draft',x=>{
          const saved=L.save(x,t,t.settings,t.profile);
          if(t.target)x.drafts[t.target]=L.assignment(x,x.drafts[t.target],saved).result;
          x.studio=null;
        });
      }
      if(t.target&&w.drafts[t.target])return dialog('Replace M'+t.target+'?',pinLabel(w.drafts[t.target]),'Replace assignment',save);
      return save();
    }
    case 'newTrial':return newTrial();
    case 'allFields':allFields=!allFields;break;
    case 'stageTrials':return stageTrials();
    case 'prefer':{
      const v=trial().variants[trialColumn];return dialog('Save preferred variation',label('Setup name',input('preferred',v.name)),'Save copy',()=>{
        const name=value('preferred');return change(null,x=>L.save(x,{name,bundle:find(w,trial().rid).bundle,source:'Variation · '+trial().name},v.settings));
      });
    }
/* @lab */
    case 'workspace':return dialog('Switch workspace','<p>Demo contains four example assignments. Local starts empty. Switching disconnects the SD card source. Each workspace remembers its own backup folder.</p>',demo?'Open personal workspace':'Open demo workspace',async()=>{close();await start(!demo)});
    case 'connect':if(!extended)return live?dialog('Simulated reader',btn('scan','Rescan')+btn('disconnect','Disconnect')):connect();
      return live?dialog('Simulated reader',btn('scan','Rescan')+btn('disconnect','Disconnect')+btn('review','Review installation','',!!w.recovery)):connect();
    case 'scan':return scanDemo();
    case 'disconnect':live=false;break;
    case 'importSlot':{
      const s=C.decoded(M.unpack(w.scan.files[slot]),slot).s;
      check(s,'Choose a recognized memory type.');
      return dialog('Import M'+slot+' into library',label('Name',input('importName','Training M'+slot))+'<p>Only modeled settings transfer. Unmapped settings stay unspecified.</p>','Import copy',()=>{
        const name=value('importName');return change(null,x=>L.save(x,{name,source:'Simulated scan · M'+slot+' · '+w.scan.date+' · mixed field confidence'},s));
      });
    }
    case 'review':return targets();
    case 'restore':if(!extended&&!live)return scanDemo().then(()=>targets(arg));return targets(arg);
    case 'recover':return recover();
    case 'keep':return dialog('Keep current state?','Close this recovery record. Its backup remains available.','Keep',()=>change(null,x=>T.finish(x,'Interrupted · kept current files')));
    case 'rollback':case 'replay':return (async()=>{
      const info=await T.reconcile(w,T.virtual(w,db));
      await scanDemo();
      if(a==='rollback')return targets(w.recovery.backup);
      return prepare(info.retry,{retry:true});
    })();
    case 'remove':return dialog('Remove local snapshot?',esc(w.backups.find(b=>b.id===arg).label)+' · '+arg+'<p>This removes the local restore point only. Exported copies remain.</p>','Remove snapshot',()=>change(null,x=>T.remove(x,[arg])));
/* @end */
    case 'exportOne':case 'export':case 'exportAll':{
      const bundle=await S.archive(w,a==='exportOne'?'profile':a==='exportAll'?'backups':'workspace',arg);
      await S.openArchive(bundle);download(bundle);toast('Check Downloads for your backup.');
      if(a==='export'&&offer){offer='';await remember({backupOffer:'download'});draw()}
      return;
    }
    case 'safety':return db.read(arg).then(previewImport);
    case 'importFor':case 'import':return dialog('Import a local archive','<p>Select a manager JSON export from your computer. No camera files or photos.</p><input type="file" accept=".json,application/json" id="bundle">','Validate archive',async()=>{
      const file=$('#bundle').files[0];check(file&&/\.json$/i.test(file.name)&&file.size<100000000,'Choose a JSON archive under 100 MB');
      const bundle=JSON.parse(await file.text());
      if(a==='importFor'){
        const data=await S.openArchive(bundle);
        check(bundle.payload.kind==='profile'&&data.revisions.length===1,'Choose a single shooting setup export.');
        slot=n;return begin(data.revisions[0],false,n);
      }
      await previewImport(bundle);
    });
  }
  draw();
}
// A blur saves and redraws the grid. Keep a pointer's target alive until its click is queued.
const editingName=()=>!extended&&page==='packages'&&document.activeElement?.matches('[data-bank-name]');
app.addEventListener('mousedown',e=>{
  if(e.button===0&&editingName()&&e.target.closest('button[data-a]'))e.preventDefault();
});
document.addEventListener('click',e=>{
  const button=e.target.closest('button[data-a]');
  if(button?.classList.contains('colorButton')||button?.dataset.a.startsWith('packageMenu:'))e.preventDefault();
  const actions=button?.closest('.profileActions');
  if(actions){
    actions.hidePopover();
    actions.previousElementSibling.focus({preventScroll:true});
  }
  if((button?.dataset.a.startsWith('readColumn:')||button?.dataset.a==='readAll')&&(reading||e.detail>1))return;
  /* @directory */if((button?.dataset.a.startsWith('cardReview:')||button?.dataset.a==='writeAll')&&sessions.get(source)?.onePicker){
    // A queued click must never follow a switch to another card or a newer draft.
    if(button.disabled||app.inert||modal.open||e.detail>1)return;
    const origin=source,workspace=w,action=button.dataset.a;
    enqueue(()=>{
      if(source===origin&&w===workspace&&!modal.open&&app.querySelector('[data-a="'+CSS.escape(action)+'"]:enabled'))return handleClick(action);
    });
    return;
  }/* @endDirectory */
  if(button&&editingName())document.activeElement.blur();
  /* @shared */
  if(button?.dataset.a==='confirm'){
    const callback=accept;
    if(!button.disabled&&callback)enqueue(()=>modal.open&&accept===callback&&callback());
    return;
  }
  /* @endShared */if(button&&!button.disabled){const a=button.dataset.a;enqueue(()=>handleClick(a))}
});
/* @shared */
modal.addEventListener('cancel',e=>{if(busy)e.preventDefault();else close()});
/* @endShared */modal.addEventListener('input',()=>{if(!busy&&$('#error'))$('#error').textContent=''});
modal.addEventListener('change',e=>{if(refresh)enqueue(()=>refresh(e.target))});
app.addEventListener('input',e=>{
  if(e.target.id==='libQuery')return catalog.filter('libQuery',e.target.value);
  if(editingName()){
    // A name is committed on blur. Compare the current text without moving focus.
    const draft=copy(bench());
    draft.names[+e.target.dataset.bankName-1]=e.target.value;
    const dirty=!A.packages(w).some(saved=>same(saved,draft));
    $('[data-a="savePackage"]').outerHTML=packageSaveButton(dirty,!draft.name.trim()||!!$('.lookPanel .warn'));
  }
  if(e.target.id==='findSetting'){
    const pos=e.target.selectionStart;query=e.target.value;draw();
    $('#findSetting').setSelectionRange(pos,pos);$('.sheet').scrollTop=0;
  }
  if(e.target.id==='search'){
    search=e.target.value;
    for(const el of app.querySelectorAll('[data-search]'))el.hidden=!el.dataset.search.includes(search.toLowerCase());
  }
});
app.addEventListener('change',e=>{
  const {id,value:v,dataset:data,name,checked:on}=e.target;
  if(id==='videoRaw'&&source){
    if(on)rawVideo.add(source);else rawVideo.delete(source);
    return;
  }
  enqueue(()=>{
    if(id==='libType'||id==='libSort')return catalog.filter(id,v);
    if(name==='inactive'){
      if(on)editInactive.add(+v);else editInactive.delete(+v);
      draw();return;
    }
    if(data.lookSet)return showLooks(+data.lookSet,'pp',v);
    if(id==='memorySet')return chooseMemories(v);
    if(data.creative)return chooseStyle(+data.creative,v);
    if(name==='highlight'){mark=on;draw();return}
    if(name==='onlyDiff'){differences=on;draw();return}
    if(name==='includePP')return change('Include PP set',x=>x.studio.includePP=on);
    if(!extended&&data.assign)return replaceColumn(+data.assign,'Load setup',()=>{
      const r=find(w,v),n=+data.assign;
      return r.includePP===false?L.assignment(w,w.drafts[n],r,{},false).result:L.pin(r);
    });
    if(!extended&&data.package){
      const p=v==='factory'?P.factory():w.packages.find(x=>x.id===v);
      if(p)return change('Choose PP set M'+data.package,x=>A.selectPackage(x,+data.package,p));
      return;
    }
    if(data.assign){slot=+data.assign;draw();return v==='choose'?chooseRev(undefined,true):assign(v)}
    if(data.package)return applyPackage(data.package,v);
    if(id==='packageVersion')return v&&switchPackage(v==='factory'?factoryDraft():w.packages.find(x=>x.id===v),packageOrigin);
    if(id==='packName')return editPackage('Rename set',p=>p.name=v);
    if(data.bankName)return editPackage('Name PP'+data.bankName,p=>p.names[+data.bankName-1]=v);
    if(data.ctx==='package')return editPackage('Edit '+data.field,p=>{
      check(C.valid(data.field,+v)&&!C.locked(data.field,{...C.defaults,...p.values}),'Parameter unavailable');
      p.values[data.field]=+v;
    });
    if(data.field)return editValue(data.ctx,data.field,+v);
    if(data.meta)return change('Edit profile '+data.meta,x=>x.studio[data.meta]=v);
    if(data.name)return previewAlias(+data.name,v.trim().slice(0,45));
    switch(id){

      case 'scope':activeOnly=v==='1';break;
      case 'jumpSection':if(v!=='')return jumpTo(+v);break;
      case 'gridSlot':slot=+v;break;
      case 'inspect':bank=+v;break;
      case 'trialSelect':trialID=v;trialColumn=0;break;
      case 'variant':trialColumn=+v;break;
      case 'trialLabel':return change('Rename trial',x=>x.trials.find(t=>t.id===trial().id).variants[trialColumn].name=v);
    }
    draw();
  });
});
function placeProfileMenu(menu){
  const trigger=menu.previousElementSibling.getBoundingClientRect();
  if(menu.id!=='cardChoices'){
    const width=parseFloat(getComputedStyle(menu).width)||198;
    const right=trigger.right+(menu.classList.contains('lookMenu')?(width-trigger.width)/2:0);
    menu.style.right=Math.max(8,Math.min(innerWidth-right,innerWidth-width-8))+'px';
  }
  menu.style.setProperty('--menu-top',trigger.bottom+6+'px');
}
app.addEventListener('beforetoggle',e=>{
  if(e.newState!=='open'||!e.target.matches('.profileActions'))return;
  placeProfileMenu(e.target);
  /* @directory */if(e.target.id==='cardChoices')e.target.textContent='Checking cards…';/* @endDirectory */
},true);
function followProfileMenu(){
  const menu=$('.profileActions:popover-open,.lookMenu:popover-open');
  if(menu)placeProfileMenu(menu);
}
window.addEventListener('resize',followProfileMenu);
document.addEventListener('scroll',followProfileMenu,true);
app.addEventListener('toggle',e=>{
  if(e.target.matches('.lookMenu')){
    e.target.previousElementSibling?.setAttribute('aria-expanded',String(e.newState==='open'));return;
  }
  if(e.newState==='open'&&e.target.matches('.plannedVideo details')){
    e.target.scrollIntoView({block:'nearest'});return;
  }
  if(e.newState!=='open'||!e.target.matches('.profileActions:popover-open'))return;
  /* @directory */if(e.target.id==='cardChoices')return enqueue(()=>cardTools().quick(e.target));/* @endDirectory */
  e.target.querySelector('button:enabled')?.focus({preventScroll:true});
},true);
document.addEventListener('keydown',e=>{
  if(page==='catalog'&&e.key==='Escape'&&!modal.open&&!$('.profileActions:popover-open')&&$('.libPane'))return catalog.handle('close');
  const actions=e.target.closest('.profileActions,.lookMenu');
  if(actions&&e.target.matches('select'))return;
  if(actions&&['ArrowDown','ArrowUp','Home','End'].includes(e.key)){
    e.preventDefault();
    const items=[...actions.querySelectorAll('button:enabled')],i=items.indexOf(e.target);
    const next=e.key==='Home'?0:e.key==='End'?items.length-1:(i+(e.key==='ArrowUp'?-1:1)+items.length)%items.length;
    return items[next]?.focus();
  }
  if(e.key==='Enter'&&modal.open&&['memoryName','copyName','renameProfileName','renamePackageName'].includes(e.target.id)){
    e.preventDefault();return enqueue(()=>handleClick('confirm'));
  }
  if(e.target.matches('.packageTabs [role=tab]')&&['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){
    e.preventDefault();
    const list=A.tabs(w),i=list.findIndex(t=>t.family===bench().family);
    const next=e.key==='Home'?0:e.key==='End'?list.length-1:(i+(e.key==='ArrowLeft'?-1:1)+list.length)%list.length;
    return enqueue(()=>openTab(list[next].family));
  }
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'&&!modal.open&&!e.target.matches('input,textarea,[contenteditable]')){
    e.preventDefault();const dir=e.shiftKey?'redo':'undo';if(w[dir].length)enqueue(()=>handleClick(dir));
  }
});
window.addEventListener('focus',()=>enqueue(async()=>{
  if(!db||!w||busy||modal.open)return;
  const raw=await db.read(G.key).catch(()=>undefined);
  if(raw&&!same(tips,G.preferences(raw))){tips=G.preferences(raw);if(tips.backupOffer==='later'||tips.backupOffer==='download')offer='';draw()}
}));
window.addEventListener('beforeunload',e=>{if(unsaved||busy||folder?.state.saving){e.preventDefault();e.returnValue=true}});
(async()=>{
  try{
    let examples=false;
    /* @lab */ examples=localStorage.getItem('workspace')!=='personal'; /* @end */
    await start(examples);/* @native */
    if(destination.onePicker)window.addEventListener('focus',()=>enqueue(async()=>{
      const session=sessions.get(source);
      if(!session?.onePicker||busy)return;
      try{
        /* @directory */const previous=session.canEdit;
        await session.refreshAccess();
        if(previous!==session.canEdit)draw();/* @endDirectory */
        if(modal.open||!canReview())return;
        await Card.inspect(source);
      }catch{
        if(modal.open)return;
        source=null;draw();toast('SD card removed or changed. Your drafts are safe. Connect again.');
      }
    }));
    if(destination.onePicker&&!w.cardOperation&&folder?.state.link?.binding/* @directory */&&(folder.state.link.binding.lastRoot||folder.state.link.binding.memory)&&w.cards?.active/* @endDirectory */){
      const root=/* @directory */folder.state.link.binding.lastRoot||/* @endDirectory */folder.state.link.binding.root;
      if(await root.queryPermission({mode:'read'}).catch(()=>'denied')==='granted')
        await enqueue(()=>pickSource({root,remembered:true}));
    }/* @endNative */
    /* @offline */if('serviceWorker' in navigator){
      await navigator.serviceWorker.register('./sw.js');
      const registration=await navigator.serviceWorker.ready;
      const ready=()=>{updateReady=true;if($('#update'))$('#update').hidden=false};
      const watch=()=>{
        const worker=registration.installing;
        worker?.addEventListener('statechange',()=>{if(worker.state==='installed'&&registration.active)ready()});
      };
      if(registration.waiting)ready();
      registration.addEventListener('updatefound',watch);watch();
      const channel=new MessageChannel();
      channel.port1.onmessage=e=>{
        offline=e.data===true;
        const state=$('#cache');
        if(state)state.textContent=offline?'● Offline ready':'Reconnect to repair cache';
      };
      registration.active.postMessage('verify',[channel.port2]);
    }/* @endOffline */
  }catch(e){
    if(!app.querySelector('main')){
      app.innerHTML='<main><h1>We couldn’t open your saved work</h1><p>Keep your site data. Check that Chrome can save data for this site, then reopen the app. If you have a backup, you can restore it in a separate Chrome profile.</p>'+detail('Show details',esc(e.message))+'</main>';
    }else fail(e);
  }
})();
