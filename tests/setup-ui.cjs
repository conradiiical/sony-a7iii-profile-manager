'use strict';
// Exercise the entire local build with browser-private file handles only.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const build=require('../tools/build-manager.cjs'),preview=require('../tools/preview.cjs');
const M=require('../app/media'),C=require('../app/settings');
function fixture({names,files}){
  window.showOpenFilePicker=()=>{throw Error('Unexpected picker')};
  window.showDirectoryPicker=async o=>{
    const fs=await navigator.storage.getDirectory();
    if(o.id==='a7iii-backups'){
      if(window.unsafe)return (await fs.getDirectoryHandle('Card')).getDirectoryHandle('DCIM');
      return fs.getDirectoryHandle('Vault',{create:true});
    }
    window.picks=(window.picks||0)+1;
    if(o.id!=='a7iii-card'||o.mode!=='read')throw Error('Unexpected path');
    return fs.getDirectoryHandle('Card');
  };
  window.seed=async(kind='empty')=>{
    const fs=await navigator.storage.getDirectory(),card=await fs.getDirectoryHandle('Card',{create:true});
    const dir=(parent,key)=>parent.getDirectoryHandle(key,{create:true});
    const put=async(parent,key,text)=>{
      const stream=await open.call(await parent.getFileHandle(key,{create:true}));
      await stream.write(text);await stream.close();
    };
    const priv=await dir(card,'private'),sony=await dir(priv,'SONY');
    await put(await dir(priv,'M4ROOT'),'MEDIAPRO.XML',kind==='wrong'?'ILCE-7M4':'<Media systemKind="ILCE-7M3"/>');
    await put(sony,'SONYCARD.IND','');
    await put(await dir(card,'DCIM'),'image.jpg','untouched');
    if(kind==='marker')await put(card,'PROFILE-MANAGER.TXT','invalid');
    if(kind==='ambiguous')await dir(card,'PRIVATE');
    if(['partial','corrupt','unknown'].includes(kind)){
      const leaf=await dir(await dir(sony,'SETTING'),'7M3N');
      for(const n of [2,4])await put(leaf,names[n-1],Uint8Array.from(atob(files[n]),c=>c.charCodeAt(0)));
      if(kind==='corrupt')await put(leaf,names[0],'bad');
      if(kind==='unknown')await put(leaf,'unexpected','bad');
    }
  };
  window.inventory=async()=>{
    const out={};
    async function visit(parent,path){
      for await(const [k,h] of parent.entries()){
        if(h.kind==='directory'){out[path+k+'/']=null;await visit(h,path+k+'/')}
        else out[path+k]=btoa(String.fromCharCode(...new Uint8Array(await (await h.getFile()).arrayBuffer())));
      }
    }
    await visit(await (await navigator.storage.getDirectory()).getDirectoryHandle('Card'),'');return out;
  };
  window.reset=async()=>{
    await (await navigator.storage.getDirectory()).removeEntry('Card',{recursive:true});
    sessionStorage.writes='';
  };
  if(!window.FileSystemDirectoryHandle)return;
  const dp=FileSystemDirectoryHandle.prototype,lookup=dp.getDirectoryHandle;
  const query=dp.queryPermission,grant=dp.requestPermission;
  window.editRequests=0;
  dp.queryPermission=function(o){
    if(this.name==='Card'&&o.mode==='readwrite')return Promise.resolve(window.editCard?'granted':'prompt');
    if(this.name==='Vault'&&window.pauseMac)return Promise.resolve('prompt');
    return query.call(this,o);
  };
  dp.requestPermission=function(o){
    if(this.name==='Card'){
      if(!navigator.userActivation.isActive||o.mode!=='readwrite')throw Error('Unexpected request');
      window.editRequests++;
      if(window.decline)return Promise.resolve('denied');
      window.editCard=true;return Promise.resolve('granted');
    }
    if(this.name==='Vault'&&window.pauseMac){
      if(window.denyMac)return Promise.resolve('denied');
      window.pauseMac=false;
    }
    return grant.call(this,o);
  };
  dp.getDirectoryHandle=function(name,o){
    if(this.name==='Card'&&window.unmounted)throw new DOMException('Missing','NotFoundError');
    if(window.halt===name&&o?.create)throw Error('Injected conflict');
    return lookup.call(this,name,o);
  };
  // Chrome reserves .crswap. Model the transient listing while a real
  // exclusive OPFS stream is open, including its AppleDouble companion.
  const keys=dp.keys,get=dp.getFileHandle;
  let swap;
  dp.keys=async function*(){
    const seen=new Set();
    for await(const name of keys.call(this)){seen.add(name);yield name}
    if(this.name==='7M3N'&&swap){
      if(!seen.has(swap))yield swap;
      if(!seen.has('._'+swap))yield '._'+swap;
    }
  };
  dp.getFileHandle=function(k,o){
    if(swap&&k==='._'+swap){
      const bytes=new Uint8Array(4096);bytes.set([0,5,22,7,0,2,0,0]);
      return {getFile:()=>new File([bytes],k)};
    }
    return get.call(this,k,o);
  };
  const fp=FileSystemFileHandle.prototype,open=fp.createWritable;
  fp.createWritable=async function(options){
    const n=names.indexOf(this.name)+1;
    if(!n)return open.call(this,options);
    if(!options.keepExistingData||options.mode!=='exclusive')throw Error('Unexpected stream');
    const stream=await open.call(this,options);
    let leaf=await (await navigator.storage.getDirectory()).getDirectoryHandle('Card');
    for(const name of ['private','SONY','SETTING','7M3N'])leaf=await leaf.getDirectoryHandle(name);
    const temp=this.name+'.crswap';
    const side=new Uint8Array(4096);
    side.set([0,5,22,7,0,2,0,0]);
    swap=temp;
    for(const key of ['._'+this.name]){
      const metadata=await open.call(await leaf.getFileHandle(key,{create:true}));
      if(key!==temp)await metadata.write(side);
      await metadata.close();
    }
    return {write:b=>stream.write(b),abort:()=>stream.abort(),async close(){
      await stream.close();
      swap=null;
      sessionStorage.writes=(sessionStorage.writes||'')+n;
      if(window.halt===n)await new Promise(()=>{});
    }};
  };
}
(async()=>{
  const data=await require('./setup.cjs').inputs();
  const personal=process.argv.includes('--personal'),port=personal?47832:47834;
  const url='http://127.0.0.1:'+port+'/',errors=[];
  const {assets,version}=personal?build.personal(data):build.integrated(data);
  const running=process.argv.includes('--running');
  if(running){
    assert.ok(personal&&process.argv.includes('--local'));
    for(const [name,body] of Object.entries(assets)){
      const response=await fetch(url+name,{redirect:'error'});
      assert.ok(response.ok&&await response.text()===body,'Unexpected personal asset '+name);
    }
    console.log('Matched all live personal assets · '+version);
  }
  const server=running?null:await preview(port,null,new Set(),assets);
  const browser=await chromium.launch({channel:'chrome'});
  const ctx=await browser.newContext({viewport:{width:1480,height:1000}});
  ctx.on('request',r=>{if(!r.url().startsWith(url))errors.push('Unexpected request')});
  await ctx.addInitScript(fixture,{names:M.slots.map(M.filename),files:data.files});
  const p=await ctx.newPage();
  p.setDefaultTimeout(10000);p.on('pageerror',e=>errors.push(e.message));
  const act=k=>p.locator('[data-a="'+k+'"]').first().click();
  const expect=s=>p.locator('dialog[open]').filter({hasText:s}).waitFor();
  const step=s=>p.locator('dialog [data-a="confirm"]').filter({hasText:s}).click();
  const check=k=>p.locator('dialog input[name="'+k+'"]').check();
  const ready=()=>p.getByText('● Offline ready').waitFor();
  const inventory=()=>p.evaluate(()=>window.inventory());
  const reset=k=>p.evaluate(async k=>{await window.reset();await window.seed(k)},k);
  const disconnect=async()=>{
    await p.locator('.cardMenu').click();
    await p.locator('#cardChoices .activeCard .disconnectCard').click();
    await p.locator('.cardAccess.simStatus').waitFor();
  };
  const mount=async()=>{await p.locator('.cardMenu').click();await act('mountCard')};
  const connect=async()=>{await mount();await expect('Sony α7 III detected')};
  const confirm=async()=>{
    await step('Review setup');await expect('Verified Mac snapshot');
    assert.ok(await p.locator('dialog [data-a=confirm]').isDisabled());
    await check('setupConfirm');await step('Create memories');
  };
  const base='private/SONY/SETTING/7M3N/';
  try{
    await p.goto(url);await ready();await ctx.setOffline(true);await p.reload();await ready();
    if(personal){
      assert.doesNotMatch(await p.innerText('header'),/Personal · SD writer/);
      await p.locator('aside .lower #status .folderState').waitFor();
      await p.getByText('Build '+version,{exact:false}).first().waitFor();
    }
    for(const kind of ['wrong','marker','ambiguous','unknown','corrupt']){
      await p.evaluate(k=>window.seed(k),kind);
      const before=await inventory();
      await mount();await expect('Card needs attention');await act('close');
      assert.deepEqual(await inventory(),before);
      await p.evaluate(()=>window.reset());
    }
    console.log('Model, marker, alias, unknown entries and corruption blocked offline.');
    await p.evaluate(()=>window.seed());
    const initial=await inventory();
    await act('newColumn:1');
    const i=data.looks.length>1?2:0;
    for(const action of ['close','confirm']){
      await act('look:1');await act('look:1:'+i);await expect('Draft only');await act(action);
    }
    await p.waitForFunction(v=>document.querySelector('#cell1-ab1').value===String(v),data.looks[i].settings.ab1);
    await act('undo');await p.waitForFunction(()=>document.querySelector('#cell1-ab1').value==='0');await act('redo');
    const indices=data.looks.length===9?[2,4,7,8]:[i];
    for(const n of [2,3,4].slice(0,indices.length-1)){
      await act('newColumn:'+n);await act('look:'+n);await act('look:'+n+':'+indices[n-1]);
      await step('Apply to draft');
    }
    await connect();
    for(const index of indices)await expect('Draft · '+data.looks[index].name);
    await act('close');
    await act('storeColumn:1');await p.fill('#columnName','Test saved look');await act('confirm');
    await connect();
    const picks=await p.evaluate(()=>window.picks);
    await p.evaluate(()=>window.unsafe=true);
    await step('Choose backup folder');await expect('outside the selected SD card');
    await p.evaluate(()=>window.unsafe=false);
    await step('Choose backup folder');await expect('Enable automatic backup?');
    await p.evaluate(()=>{window.pauseMac=true;window.denyMac=true});
    await step('Enable backup');await expect('Allow folder access');
    await p.evaluate(()=>window.denyMac=false);
    await step('Enable backup');await expect('Test saved look');
    assert.equal(await p.evaluate(()=>window.picks),picks);
    await step('Review setup');await expect('Verified Mac snapshot');
    await expect('Create · Test saved look');
    for(const index of indices.slice(1))await expect('Create · Draft · '+data.looks[index].name);
    await act('close');
    assert.deepEqual(await inventory(),initial);
    assert.equal(await p.evaluate(()=>window.editRequests),0);
    await p.evaluate(()=>window.decline=true);
    await connect();await confirm();await expect('Sony α7 III detected');
    assert.deepEqual(await inventory(),initial);
    assert.equal(await p.evaluate(()=>window.editRequests),1);
    await act('close');await p.evaluate(()=>window.decline=false);
    console.log('Setup review used read access and declining create left the entire card unchanged.');
    console.log('Look preview, undo, connected folder verification, snapshot and cancellation passed.');
    await connect();await step('Review setup');await expect('Verified Mac snapshot');
    await p.evaluate(()=>window.seed('wrong'));
    await check('setupConfirm');await step('Create memories');await expect('Operation stopped');await act('close');
    await reset('empty');assert.deepEqual(await inventory(),initial);
    await connect();await p.evaluate(()=>window.halt='7M3N');await confirm();
    await expect('Operation stopped');await act('close');await p.reload();await ready();
    await mount();await expect('Check interrupted setup');await step('Keep verified files');
    await expect('Sony α7 III detected');await p.evaluate(()=>window.halt=2);await confirm();
    await p.waitForFunction(()=>sessionStorage.writes==='12');
    await p.reload();await ready();await mount();await expect('Check interrupted setup');
    await step('Keep verified files');await expect('Sony α7 III detected');
    await confirm();await p.locator('.sourceBar .readOnly').waitFor();
    assert.equal(await p.evaluate(()=>sessionStorage.writes),'1234');
    const full=await inventory();
    for(const [key,val] of Object.entries(initial))assert.equal(full[key],val);
    for(const n of M.slots){
      const output=full[base+M.filename(n)];
      M.original(M.unpack(output),n);
      if(n>indices.length)assert.equal(output,data.files[n]);
      else{
        const s=C.decoded(M.unpack(output),n).s;
        for(const [k,v] of Object.entries(data.looks[indices[n-1]].settings))assert.equal(s[k],v);
      }
    }
    await disconnect();
    await p.evaluate(()=>window.pauseMac=true);
    await mount();await p.locator('.sourceBar .readOnly').waitFor();
    await act('sd:remember');await expect('Reconnect your backup folder');
    await step('Reconnect backup');await p.fill('#cardName','Test card');
    await p.selectOption('#sdFrom','loose');
    await p.evaluate(()=>{window.pauseMac=true;window.denyMac=true});
    await step('Register card');await expect('Reconnect your backup folder');
    if(process.env.MANAGER_CAPTURE&&!process.argv.includes('--local'))await p.screenshot({path:process.env.MANAGER_CAPTURE+'paused-form.png'});
    await step('Reconnect backup');await expect('Allow folder access');
    assert.deepEqual(await inventory(),full);
    await p.evaluate(()=>window.denyMac=false);
    await step('Reconnect backup');await p.locator('#cardName').waitFor();
    assert.equal(await p.inputValue('#cardName'),'Test card');
    assert.equal(await p.inputValue('#sdFrom'),'loose');
    assert.deepEqual(await inventory(),full);
    await p.selectOption('#sdFrom','');await step('Register card');
    console.log('Paused and denied grants recovered the form, with unchanged card until explicit registration.');
    await p.locator('.cardMenu').filter({hasText:'Test card'}).waitFor();
    assert.ok((await inventory())['PROFILE-MANAGER.TXT']);
    await p.reload();await ready();await p.locator('.sourceBar .readOnly').waitFor();
    for(const n of M.slots){
      const selector='#cell'+n+'-mode',prior=await p.inputValue(selector);
      const alt=await p.locator(selector).evaluate(el=>Array.from(el.options).find(o=>!o.selected&&!o.disabled&&o.value!=='').value);
      await p.selectOption(selector,alt);
      await disconnect();await act('readColumn:'+n);
      await expect('Save changes before reading M'+n);
      await act('skipSave:'+n+':Read');
      await p.waitForFunction(n=>document.querySelector('[data-a="readColumn:'+n+'"]').innerText.trim()==='Loaded',n);
      assert.equal(await p.inputValue(selector),prior);
    }
    console.log('Disconnected M1–M4 resumed guarded reads and restored each shooting mode.');
    await p.locator('.cardMenu').filter({hasText:'Test card'}).waitFor();
    await p.selectOption('#cell1-gm1','2');
    await act('cardReview:1');await expect('Write M1 to Test card?');
    assert.equal(await p.locator('dialog input').count(),1);
    assert.ok(!await p.locator('dialog input[name=skipWritePrompt]').isChecked());
    assert.doesNotMatch(await p.innerText('dialog[open]'),/CAMPRO0|[a-f0-9]{8}-[a-f0-9]{4}-/i);
    if(process.env.MANAGER_CAPTURE&&!process.argv.includes('--local'))await p.screenshot({path:process.env.MANAGER_CAPTURE+'review.png'});
    const beforePause=await inventory();
    await p.evaluate(()=>window.pauseMac=true);
    await step('Write M1');await expect('Reconnect your backup folder');
    await step('Reconnect backup');await expect('Write M1 to Test card?');
    assert.equal(await p.locator('dialog input[name="destinations"]').count(),0);
    assert.deepEqual(await inventory(),beforePause);
    console.log('Loss of permission at confirmation invalidated the prepared write and retained M1 without editing the card.');
    const connector=await p.locator('.cardMenu').elementHandle();
    const cardBox=await connector.boundingBox();
    await step('Write M1');await p.locator('#notice.verified').filter({hasText:'M1 written and verified'}).waitFor();
    assert.ok(await connector.evaluate(el=>el===document.querySelector('.cardMenu')));
    assert.deepEqual(await connector.boundingBox(),cardBox);
    assert.ok(!(await p.locator('#notice').innerText()).includes('Local edits kept'));
    assert.equal(await p.locator('dialog[open]').count(),0);
    if(process.env.MANAGER_CAPTURE&&!process.argv.includes('--local'))await p.screenshot({path:process.env.MANAGER_CAPTURE+'verified.png'});
    assert.ok(await p.locator('[data-a="cardReview:1"]').isDisabled());
    await p.locator('#noticeDismiss').click();
    const written=await inventory();
    assert.notEqual(written[base+M.filename(1)],full[base+M.filename(1)]);
    for(const n of [2,3,4])assert.equal(written[base+M.filename(n)],full[base+M.filename(n)]);
    await act('page:backups');
    await p.locator('[data-a^="cardRestore:"]').last().click();
    await p.locator('dialog input[name="destinations"][value="1"]').check();await step('Prepare review');await step('Restore M1');
    await p.locator('#notice.verified').filter({hasText:'M1 restored and verified'}).waitFor();
    await p.locator('#noticeDetails').click();await expect('Local edits kept · M1.');
    await act('close');await act('page:home');
    assert.ok(await p.locator('[data-a="cardReview:1"]').isEnabled());
    assert.equal(await p.locator('#cell1-gm1').inputValue(),'2');
    assert.equal((await inventory())[base+M.filename(1)],full[base+M.filename(1)]);
    console.log('Saved and unsaved descriptions, restore reminder, retained draft and exact M1 restore passed.');
    console.log('Changed card, folder and slot interruption, Mac metadata, registration, recognition and ordinary write passed.');
    await disconnect();await reset('partial');const partial=await inventory();
    await connect();await expect('No ID');
    // The latest capture now holds the temporary edit before the restore.
    await p.selectOption('#setupSource',{index:2});await confirm();
    await p.locator('.sourceBar .readOnly').waitFor();
    if(await p.locator('dialog[open]').count())await act('close');
    const final=await inventory();
    for(const [key,val] of Object.entries(partial))assert.equal(final[key],val);
    for(const n of [1,3])assert.equal(final[base+M.filename(n)],full[base+M.filename(n)]);
    assert.equal(await p.evaluate(()=>sessionStorage.writes),'13');
    assert.ok(!final['PROFILE-MANAGER.TXT']);
    await disconnect();await reset('empty');await connect();await step('Review setup');
    await expect('Verified Mac snapshot');
    await p.evaluate(async()=>{
      const vault=await (await navigator.storage.getDirectory()).getDirectoryHandle('Vault');
      for await(const file of vault.values()){
        const writer=await file.createWritable();await writer.write('external edit');await writer.close();
      }
    });
    await check('setupConfirm');await step('Create memories');await expect('Operation stopped');
    assert.deepEqual(await inventory(),initial);
    assert.deepEqual(errors,[]);
    console.log('Reformatted identity, missing-only restore, preserved M2/M4 and photo decoy passed.');
  }catch(e){
    console.error(errors,(await p.locator('dialog').innerText().catch(()=>'' )).slice(0,460));throw e;
  }finally{await browser.close();server?.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
