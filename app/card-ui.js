'use strict';
const R=require('./registry'),Card=require('./card'),Palette=require('./palette');
const {check,slots,unpack}=require('./media'),{decoded}=require('./settings');
const {copy,now}=require('./library'),A=require('./columns');
// Only keep registered card locations the user opened in this tab. Never reuse
// a prepared review, a write session or an unregistered card as a shortcut.
const available=new Map();
// Each connection, card switch and verified write creates a new reader.
// Cache only its last comparison per column, never a plan the writer can commit.
const comparisons=new WeakMap();
function slotMatch(reader,n,settings){
  if(!reader?.baseline||!settings)return false;
  if(!comparisons.has(reader))comparisons.set(reader,{});
  const cache=comparisons.get(reader),last=cache[n];
  if(last&&A.sameSettings(last.settings,settings))return last.match;
  let match=false;
  try{
    const plan=require('./compiler').review(reader.baseline(n),n,settings);
    // Manual camera adjustments belong in the report, independent of file status.
    match=!plan.errors.length&&!plan.changes.length;
  }catch{ /* Leave the normal checked action available for an unsupported file. */ }
  cache[n]={settings,match};
  return match;
}
function readStills(w,files,ns,drafts){
  for(const n of ns){
    const {s}=decoded(unpack(files[n]),n);
    if(s)drafts[n]=A.read(w,s,drafts[n]);
  }
  return drafts;
}
const names=new Intl.Collator('en',{sensitivity:'base',numeric:true});
const byName=(a,b)=>names.compare(a.name,b.name)||a.id.localeCompare(b.id);
function park(session){
  const id=session?.reader.cardId;
  if(id&&session.whole&&session.cardId===id)available.set(id,session.reopen);
}
function clear(){available.clear()}
function tools({w,session,handoff,esc,btn,dialog,close,time,change,paint,attach,afterConnect,needsBackup,disconnect,notice,home,value,modal,step,folder,store,redraw}){
  const current=R.active(w),locked=!!(w.cardOperation||w.recovery);
  const connected=c=>c&&session?.reader.cardId===c.id;
  const dot=c=>'<i class="cardDot" data-swatch="'+esc(c.color)+'"></i>';
  const title=c=>dot(c)+'<strong>'+esc(c.name)+'</strong>';
  const named=session?.reader.cardId&&R.find(w,session.reader.cardId);
  const remember=session?.paired&&session.whole&&!named&&!locked&&!Object.keys(session.reader.errors).length&&
    !R.find(w,session.marker);
  const rememberBtn=()=>btn('sd:remember',session.marker?'Link this card':'Remember this card','primary');
  const location=session?.reader.location;
  const cardName=location?.split('/')[0];
  function toolbar(){
    return '<div class="sourceBar cardBar"><span class="cardAccess" role="status"></span>'+
      '<button type="button" class="cardMenu" popovertarget="cardChoices"></button>'+
      '<div id="cardChoices" class="profileActions cardChoices" popover="auto" role="group" aria-label="My cards"></div></div>';
  }
  function updateToolbar(bar,access){
    const trigger=bar.querySelector('.cardMenu'),indicator=bar.querySelector('.cardAccess');
    const c=named||(!session&&current);
    const label=c?title(c)+(named?'':' · Offline'):cardName?'<strong>'+esc(cardName)+'</strong>':'My cards';
    if(trigger.cardLabel!==label){
      trigger.innerHTML=label+'<span class="cardArrow" aria-hidden="true"> ▾</span>';
      trigger.cardLabel=label;
      trigger.setAttribute('aria-label','My cards'+(c||cardName?' · '+(c?.name||cardName):''));
      paint(trigger);
    }
    if(trigger.title!==(location||'My cards'))trigger.title=location||'My cards';
    const text=access||'No card connected';
    if(indicator.textContent!==text)indicator.textContent=text;
    indicator.classList.toggle('readOnly',!!access);
    indicator.classList.toggle('simStatus',!access);
  }
  async function reopen(id){
    const open=available.get(id);
    check(open&&R.find(w,id),'Connect this card again with +.');
    const next=await open();
    check(next.cardId===id&&next.whole,'Card changed. Connect it again with +.');
    await next.verifyRoot();
    if(folder?.state.link)check(!await next.reader.overlaps(folder.state.link.dir),'Disconnect the overlapping backup folder first.');
    return next;
  }
  async function checkCards(){
    if(locked)return;
    await Promise.all([...available.keys()].map(async id=>{
      try{
        if(named?.id===id){available.delete(id);return}
        const next=await reopen(id);
        await Card.inspect(next.reader);
      }catch{available.delete(id)}
    }));
  }
  async function quick(menu){
    const trigger=menu.previousElementSibling;
    let active=session;
    await checkCards();
    if(session&&!locked){
      const previous=session.canEdit;
      try{
        await session.refreshAccess();
        if(previous!==session.canEdit)redraw();
        await session.verifyRoot();
        if(named)await Card.inspect(session.reader);
      }catch{
        active=null;
        disconnect();notice('Card disconnected. Your drafts are safe.');
      }
    }
    if(!menu.matches(':popover-open'))return;
    const cards=R.list(w).filter(c=>(active&&connected(c))||(!locked&&available.has(c.id)));
    if(active&&!named)cards.push({name:cardName,id:''});
    const choices=cards.sort(byName).map(c=>{
      const label=c.id?title(c):'<strong>'+esc(c.name)+'</strong>';
      if(!c.id||connected(c))return '<div class="activeCard" title="'+esc(location)+'" aria-current="true">'+label+
        '<span>Active</span>'+btn('dropSource','×','disconnectCard',false,'Disconnect '+c.name)+'</div>';
      return btn('sd:switch:'+c.id,label);
    }).join('');
    menu.innerHTML=(choices||'<div>No connected cards</div>')+
      btn('mountCard','<span aria-hidden="true">+</span> Connect SD card','addCard',!!w.recovery);
    paint(menu);
    if(document.activeElement===trigger)menu.querySelector(':scope > button:enabled')?.focus({preventScroll:true});
  }
  async function switchCard(id){
    let next;
    try{next=await reopen(id);await Card.inspect(next.reader)}
    catch{
      available.delete(id);
      return notice('This card is unavailable or has changed. Use + to reconnect it.');
    }
    await connect(next);
  }
  function prompt(){
    if(!session||locked)return '';
    if(!session.whole)return '<div class="alert">Use once · Select the whole SD card to remember it. '+btn('pickSource','Select card')+'</div>';
    if(session.once||!remember)return '';
    return '<div class="alert cardHint"><span>'+(session.marker?'Found a card ID. Link it locally or use once.':'Using this card once. Registration adds one ID file to the card.')+'</span><div class="tools">'+btn('sd:once','Use once')+rememberBtn()+'</div></div>';
  }
  function panel(){
    return '<section class="panel cardShelf"><div class="bar"><h2>My cards</h2><div class="tools">'+
      (remember?rememberBtn():'')+btn('pickSource','Connect SD card','',!!w.recovery)+'</div></div>'+
      '<p>Reading and backups only need view access. Choose the whole card for registration or 7M3N for just the memories.</p>'+
      (session?'<div class="bar cardLine"><span>'+esc(session.reader.location)+' · '+(named?'Connected':'Use once')+'</span>'+btn('dropSource','Disconnect card')+'</div>':'')+
      [...R.list(w)].sort(byName).map(c=>'<div class="bar cardLine"><div>'+title(c)+
        '<small>α7 III · '+(R.list(w).some(x=>x!==c&&x.name===c.name)?esc(c.id.slice(0,8))+' · ':'')+(connected(c)?'Connected':!locked&&available.has(c.id)?'Available':current===c?'Editing offline':'Offline')+' · '+esc(time(c.seen))+'</small></div>'+
        '<div class="tools">'+btn('sd:history:'+c.id,'Backups ('+c.history.length+')')+
        (available.has(c.id)&&!locked?btn('sd:disconnect:'+c.id,'Disconnect'):'')+
        (current!==c?btn('sd:offline:'+c.id,'Edit offline','',locked):'')+
        btn('sd:edit:'+c.id,'Name & color','',locked)+btn('sd:forget:'+c.id,'Forget','quiet',locked)+'</div></div>').join('')+
      (!R.list(w).length?'<p>Remember a card after verifying your Mac backup folder. Nicknames and colors stay in your workspace.</p>':'')+
      (current?btn('sd:loose','Open unassigned drafts','',locked):'')+
      '<p>Offline edits stay local. Connecting a card never applies a draft automatically.</p></section>';
  }
  async function form(c,draft){
    if(!c&&await needsBackup(session,()=>form(c,draft)))return;
    const color=draft?.color||c?.color||Palette.solids[R.list(w).length%Palette.solids.length].id;
    const choices=Palette.choices.map(({id,name})=>'<label title="'+name+'"><input type="radio" aria-label="'+name+'" name="cardColor" value="'+id+'" '+(id===color?'checked':'')+'><i class="cardDot" data-swatch="'+id+'"></i></label>').join('');
    const options=R.list(w).map(x=>'<option value="'+x.id+'">Copy drafts from '+esc(x.name)+'</option>').join('');
    dialog(c?'Name & color':session.marker?'Link existing card':'Remember this card',
      (c?'':session.marker?'<p>This card already has an ID. Linking saves its name here and leaves the card unchanged.</p>':
      '<p>We’ll add one small ID file to '+esc(session.reader.location.split('/')[0])+'. It contains a random ID and recovery instructions. Leave it on this card. Chrome may ask to edit the selected card.</p><details><summary>Show details</summary>PROFILE-MANAGER.TXT in the top level of this card</details>')+
      '<label>Card name<input id="cardName" maxlength="48" placeholder="Family · 64 GB" value="'+esc(draft?.name||c?.name||'')+'"></label>'+
      '<fieldset class="cardColors"><legend>Color</legend>'+choices+'</fieldset>'+
      (c?'':'<label>Start with<select id="sdFrom"><option value="">'+(Object.keys(session.reader.videos||{}).length?'Read stills only · Video stays read-only':'Read M1–M4 from this card')+'</option><option value="loose">Copy unassigned drafts</option>'+options+'</select></label><p>Switching cards preserves drafts and starts a new undo history. Formatting removes the ID and camera memories.</p>'),
      c?'Save':session.marker?'Link card':'Register card',async()=>{
        const name=value('cardName').trim(),color=modal.querySelector('[name=cardColor]:checked')?.value;
        R.rename(copy(w),c?.id,name,color);
        if(c)return change(null,x=>R.rename(x,c.id,name,color));
        const from=value('sdFrom');
        if(await needsBackup(session,()=>form(null,{name,color,from})))return;
        const template=from==='loose'?w.drafts:from?R.find(w,from).drafts:null;
        check(R.list(w).length<500,'Card list is full. Forget an unused card first.');
        check(remember,'Connect the whole SD card first.');
        await step(async()=>{
          const {fresh,backup,files}=await session.register(w,folder);
          const hashes=await R.hashes(files),id=fresh.cardId;
          const drafts=template||readStills(w,files,slots,{});
          await change(null,x=>{
            R.add(x,{id,name,color,hashes,drafts,backup});
            x.cardPairs[backup]=fresh.identity;
          });
          fresh.reader.cardId=id;
          attach(fresh);
          try{await fresh.rememberLocation(folder)}
          catch{return notice('Card saved. Reconnect manually on the next visit.')}
          notice(folder.state.error?'Card saved locally. Check the backup folder.':'Card registered · '+name);
        });
      });
    if(draft)modal.querySelector('#sdFrom').value=draft.from;
    paint(modal);
  }
  async function connect(next,remembered){
    const id=next.cardId,c=R.find(w,id);
    if(w.cardOperation){
      check(next.identity===w.cardOperation.identity&&(w.cards?.active??null)===id,'Reconnect the original card for recovery.');
      next.reader.cardId=id;
      attach(next);return;
    }
    if(!c){
      if(remembered)return;
      if(current)await change(null,x=>R.switchTo(x,null));
      // An unknown marker has no authority in this workspace.
      if(id)next=await next.asCopy();
      attach(next);return afterConnect?.();
    }
    if(remembered&&id!==w.cards?.active)return;
    const files=await Card.inspect(next.reader),hashes=await R.hashes(files);
    const changed=slots.filter(n=>hashes[n-1]!==c.hashes[n-1]);
    const accept=(read=false)=>handoff(async()=>{
      await next.verifyRoot();
      await Card.current(w,store,next.reader,files);
      if(session&&session!==next){park(session);disconnect()}
      await change(null,x=>{
        R.switchTo(x,id);
        const card=R.active(x);
        card.seen=now();card.hashes=hashes;
        if(read)readStills(x,files,changed,x.drafts);
      });
      available.delete(id);
      next.reader.cardId=id;attach(next);
      if(!remembered)try{await next.rememberLocation(folder)}
      catch{notice('Connect this card manually on the next visit.')}
      return afterConnect?.();
    });
    if(!changed.length)return accept();
    if(remembered)return notice('Card settings changed. Connect the card to review the differences.');
    const message='<p>'+esc(c.name)+' · '+changed.map(n=>'M'+n).join(', ')+' differ from the last verified settings. A copied ID can also cause this. Check the physical card.</p>';
    dialog('Review card identity',message+
      '<div class="tools">'+(afterConnect?'':'<button type="button" id="readChanged">Read changed slots</button>')+'<button type="button" id="asCopy">Use once as a copy</button></div>'+
      (afterConnect?'<p>Confirm the card to continue reading your selection. No files will be written.</p>':
        '<p>Continue with the same card to keep its saved drafts. No files will be written.</p>'),afterConnect?'Same card · continue':'Same card · keep drafts',()=>accept());
    if(!afterConnect)modal.querySelector('#readChanged').onclick=()=>dialog('Replace changed drafts?',message+
      '<p>This replaces the listed local drafts with camera settings.</p>','Read changes',()=>step(()=>accept(true)));
    modal.querySelector('#asCopy').onclick=()=>step(()=>handoff(async()=>{
      const temp=await next.asCopy();
      if(session){park(session);disconnect()}
      available.delete(id);
      if(current)await change(null,x=>R.switchTo(x,null));
      close();attach(temp);await afterConnect?.();
    }));
  }
  async function handle(action,id){
    const c=R.find(w,id);
    if(action==='manage'||action==='localManager'){if(action==='manage')await checkCards();dialog('Advanced card manager',panel());paint(modal);return}
    if(action==='history'){
      dialog('Backups · '+esc(c.name),'<p>Only verified local captures from this card can be restored. Imported history is for reference.</p>'+
        c.history.slice().reverse().map(key=>{
          const b=w.backups.find(item=>item.id===key);
          return '<div class="bar cardLine">'+esc(time(b.date))+(connected(c)&&session.owns(w,key)&&!locked?
            btn('cardRestore:'+key,'Review restore'):'<small>Archive</small>')+'</div>';
        }).join('')+btn('page:backups','All backups'));
      return;
    }
    check(!locked,'Finish recovery first.');
    if(action==='switch')return switchCard(id);
    if(action==='disconnect'){available.delete(id);return handle('manage')}
    if(action==='once'){check(session);session.once=true;redraw();return}
    if(action==='remember'){check(remember);return form(null)}
    if(action==='edit'&&c)return form(c);
    if(action==='forget'&&c)return dialog('Forget '+esc(c.name)+'?',
      '<p>Remove its name, color and local drafts. The card ID file, library and archived backups stay intact.</p>','Forget locally',async()=>{
        available.delete(id);
        if(connected(c))disconnect();
        await change(null,x=>R.forget(x,id));
      });
    if(action==='offline'||action==='loose'){
      const switchNow=async()=>{
        available.delete(id);disconnect();await change(null,x=>R.switchTo(x,c?.id||null));home();
      };
      if(session)return dialog('Disconnect the current card?','<p>Switching keeps your drafts and starts a new undo history. Offline edits stay on this Mac.</p>','Edit offline',switchNow);
      return switchNow();
    }
  }
  return {toolbar,updateToolbar,quick,prompt,connect,handle};
}
module.exports={tools,park,clear,slotMatch};
