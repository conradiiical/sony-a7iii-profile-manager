'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const build=require('../tools/build-manager.cjs'),preview=require('../tools/preview.cjs');
const M=require('../app/media'),C=require('../app/settings');
const names=M.slots.map(M.filename);
const before=M.slots.map(n=>{
  const b=C.synthetic(n);
  b.fill(0,3900,3916);b[3820]=n;
  return [...M.seal(b)];
});
const expected=before.map(a=>{const b=new Uint8Array(a);b[439]=2;return [...M.seal(b)]});
// Replace the picker boundary in the automation context only. Real OPFS handles
// exercise isSameEntry, resolve, structured clone, exclusive streams and readback.
function fixtures({names,path,before,personal}){
  if(personal){
    window.showOpenFilePicker=()=>{throw Error('Unexpected file picker')};
    window.showDirectoryPicker=async o=>{
      const fs=await navigator.storage.getDirectory();
      if(o.id==='a7iii-backups'){
        if(o.mode!=='read'||o.startIn!=='documents')throw Error('Unexpected backup picker');
        const card=await fs.getDirectoryHandle('Untitled');
        if(window.pick==='cancel'){window.pick='cancelled';throw new DOMException('Cancelled','AbortError')}
        if(window.pick==='root')return card;
        if(window.pick==='parent')return fs;
        if(window.pick==='nested')return card.getDirectoryHandle('Empty');
        return fs.getDirectoryHandle('Vault',{create:true});
      }
      if(o.id!=='a7iii-card'||o.mode!=='read')throw Error('Unexpected directory picker');
      const volume=sessionStorage.volume||'Untitled';
      const root=await fs.getDirectoryHandle(volume,{create:true});
      if(!localStorage[volume]){
        let dir=root;
        for(const name of ['private',...path.slice(1)])dir=await dir.getDirectoryHandle(name,{create:true});
        const seed=async(d,name,data)=>{
          const stream=await open.call(await d.getFileHandle(name,{create:true}));
          await stream.write(data);await stream.close();
        };
        for(const [i,name] of names.entries())await seed(dir,name,Uint8Array.from(before[i]));
        await seed(dir,'CAMPRO05.DAT','decoy');
        await root.getDirectoryHandle('Empty',{create:true});
        await seed(await root.getDirectoryHandle('DCIM',{create:true}),'photo.JPG','untouched');
        localStorage[volume]='1';
      }
      sessionStorage.picks=String(Number(sessionStorage.picks||0)+1);
      return window.narrow?root.getDirectoryHandle('private'):root;
    };
    if(!window.FileSystemDirectoryHandle)return;
    const proto=FileSystemDirectoryHandle.prototype,lookup=proto.getDirectoryHandle;
    const query=proto.queryPermission,request=proto.requestPermission;
    const isCard=h=>['Untitled','Card B'].includes(h.name);
    window.requests=[];
    proto.queryPermission=function(o){
      if(isCard(this)&&o.mode==='readwrite')return Promise.resolve(localStorage['edit'+this.name]||'prompt');
      return query.call(this,o);
    };
    proto.requestPermission=async function(o){
      if(!isCard(this))return request.call(this,o);
      if(!navigator.userActivation.isActive||o.mode!=='readwrite')throw Error('Unexpected edit request');
      window.requests.push(this.name);
      if(window.decline)return 'denied';
      return localStorage['edit'+this.name]='granted';
    };
    proto.getDirectoryHandle=async function(k,opt){
      if(this.name==='Untitled'&&window.unmounted)throw new DOMException('Gone','NotFoundError');
      return lookup.call(this,k,opt);
    };
    const fp=FileSystemFileHandle.prototype,open=fp.createWritable;
    fp.createWritable=async function(opts){
      if(localStorage.Untitled&&names.includes(this.name)){
        if(opts?.mode!=='exclusive'||!opts.keepExistingData)throw Error('Wrong stream');
        const stream=await open.call(this,opts),n=names.indexOf(this.name)+1;
        return {write:b=>stream.write(b),abort:()=>stream.abort(),async close(){
          await stream.close();sessionStorage.trace=(sessionStorage.trace||'')+'close'+n+' ';
          if(sessionStorage.fault==='halt'+n)await new Promise(()=>{});
        }};
      }
      return open.call(this,opts);
    };
    return;
  }
  const trace=t=>sessionStorage.trace=(sessionStorage.trace||'')+t+' ';
  const fault=()=>sessionStorage.fault;
  const guard=x=>{if(!x)throw Error('Unexpected capability')};
  let lookup;
  const roots={};
  window.showDirectoryPicker=async options=>{
    const store=await navigator.storage.getDirectory();
    guard(options.mode==='read');
    if(options.id==='a7iii-backups'){
      if(fault()==='cancelFolder')throw new DOMException('Cancel','AbortError');
      return store.getDirectoryHandle('Vault',{create:true});
    }
    if(options.id==='sony-card-check'){
      trace('parent');
      if(fault()==='alias'){
        // Model the single ExFAT listing over two distinct OPFS paths.
        store.queryPermission=async o=>o.mode==='read'?'granted':'prompt';
        store.keys=async function*(){yield 'DCIM';yield 'PRIVATE'};
        store.getDirectoryHandle=async(k,o)=>{guard(o.create===false&&Object.hasOwn(roots,k));return roots[k]};
        lookup=roots.private.lookup;
        return store;
      }
      const wrong=await store.getDirectoryHandle('Elsewhere',{create:true});
      wrong.queryPermission=async o=>o.mode==='read'?'granted':'prompt';
      return wrong;
    }
    guard(options.id==='sony-private');
    let dir=store;
    const tree=[];
    const first=fault()==='seedLower'?'private':path[0];
    for(const name of [first,...path.slice(1)]){
      dir=await dir.getDirectoryHandle(name,{create:true});
      dir.queryPermission=async o=>o.mode==='read'?'granted':fault()==='broad'?'granted':'prompt';
      tree.push(dir);
    }
    for(const [i,d] of tree.slice(0,-1).entries()){
      d.getDirectoryHandle=async(name,opt)=>{
        guard(opt.create===false&&name===path[i+1]);
        if(window.unmounted)throw new DOMException('Gone',fault()==='io'?'NotReadableError':'NotFoundError');
        return tree[i+1];
      };
    }
    const localLookup=dir.getFileHandle.bind(dir);
    lookup=localLookup;
    if(!localStorage['seeded'+first]){
      for(const [i,name] of names.entries()){
        const h=await lookup(name,{create:true}),s=await h.createWritable();
        await s.write(Uint8Array.from(before[i]));await s.close();
      }
      localStorage['seeded'+first]='1';
    }
    dir.getFileHandle=async(name,opt)=>{
      guard(names.includes(name)&&opt.create===false);
      const h=await localLookup(name);
      h.queryPermission=async()=>fault()==='derived'?'granted':'prompt';
      h.createWritable=h.requestPermission=()=>{throw Error('Unexpected folder-derived access')};
      return h;
    };
    roots[first]=tree[0];
    tree[0].lookup=lookup;
    return tree[0];
  };
  window.showOpenFilePicker=async o=>{
    const name=o.types[0].description,n=names.indexOf(name)+1;
    guard(n&&o.multiple===false&&o.startIn.name===path.at(-1));
    trace('pick'+n);
    if(fault()==='cancel')throw new DOMException('Cancel','AbortError');
    if(fault()==='alias')return [await roots.private.lookup(name)];
    if(fault()==='flip')return [await roots.PRIVATE.lookup(name)];
    if(fault()==='outside')return [await (await navigator.storage.getDirectory()).getFileHandle(name,{create:true})];
    const selected=fault()==='mixed'&&n%2===0?roots.PRIVATE.lookup:lookup;
    const h=await selected(name),open=h.createWritable.bind(h),key='grant'+n;
    h.queryPermission=async()=>localStorage[key]||'prompt';
    h.requestPermission=async a=>{
      guard(a.mode==='readwrite'&&!localStorage[key]);trace(key);
      return localStorage[key]='granted';
    };
    h.createWritable=async a=>{
      guard(a.mode==='exclusive'&&a.keepExistingData&&localStorage[key]==='granted');
      trace('open'+n);
      const stream=await open(a);
      return {write:b=>stream.write(b),abort:()=>stream.abort(),async close(){
        await stream.close();trace('close'+n);
        if(fault()==='halt'+n)await new Promise(()=>{});
      }};
    };
    return [h];
  };
}
(async()=>{
  const personal=process.argv.includes('--personal'),directory=personal||process.argv.includes('--directory');
  const assets={},server=await preview(personal?47832:directory?47833:0,[],new Set(),assets),port=server.address().port;
  Object.assign(assets,(personal?build.personal(null,await require("./conversion.cjs").inputs()):directory?build.directoryTrial():build.qualification({port})).assets);
  const url='http://127.0.0.1:'+port+'/';
  const browser=await chromium.launch({channel:'chrome'}),errors=[];
  const config=JSON.parse(assets['app.js'].match(/module.exports=(\{"origin":[^\n]+\})/)[1]);
  const ctx=await browser.newContext({viewport:{width:1440,height:960}});
  ctx.on('request',r=>{if(!r.url().startsWith(url)||r.method()!=='GET')errors.push(r.url())});
  ctx.on('page',p=>{
    p.setDefaultTimeout(6500);
    p.on('pageerror',e=>errors.push(e.message));
  });
  await ctx.addInitScript(fixtures,{names,path:M.path,before,personal:directory});
  let p=await ctx.newPage();
  // Other Chrome versions can still exercise the isolated fixture. Never
  // change the candidate or expose native pickers when modeling the platform.
  await p.goto(url);
  const host=await p.evaluate(()=>navigator.userAgentData.getHighEntropyValues(['platformVersion','fullVersionList']));
  const actual=host.platform==='macOS'&&host.platformVersion===config.os&&
    host.fullVersionList.some(v=>v.brand==='Google Chrome'&&v.version===config.chrome);
  if(directory||personal){
    assert.equal(config.personal,true);
    assert.equal(actual,true,'Personal test requires the qualified Mac and Chrome versions');
    if(personal){
      await p.locator('aside .lower #status .folderState').waitFor();
      assert.doesNotMatch(await p.innerText('header'),/Personal · SD writer/);
    }else await p.getByText('SD card trial',{exact:true}).waitFor();
  }
  if(!actual)await ctx.addInitScript(({os,chrome})=>{
    navigator.userAgentData.getHighEntropyValues=async()=>({platform:'macOS',platformVersion:os,
      mobile:false,fullVersionList:[{brand:'Google Chrome',version:chrome}]});
  },config);
  console.log('Qualification platform',actual?'matched':'modeled for fixture only',host.platform,host.platformVersion,browser.version());
  const act=a=>p.locator('[data-a="'+a+'"]').first().click();
  const expect=re=>p.locator('dialog[open]').filter({hasText:re}).waitFor();
  const step=t=>p.locator('dialog [data-a="confirm"]').filter({hasText:t}).click();
  const check=(k,n=1)=>p.locator('dialog input[name="'+k+'"][value="'+n+'"]').check();
  const fault=s=>p.evaluate(s=>sessionStorage.fault=s,s);
  const trace=()=>p.evaluate(()=>sessionStorage.trace||'');
  const mount=async()=>{
    if(!directory)return act('pickSource');
    assert.equal(await p.locator('header .pickSource').count(),0);
    await p.locator('.cardMenu').click();await act('mountCard');
  };
  const connect=async()=>{await mount();await p.locator('.sourceBar .readOnly').waitFor()};
  const capture=async name=>{
    if(process.env.C_CAPTURE)await p.screenshot({path:process.env.C_CAPTURE+'/candidate-'+name+'.png'});
  };
  const ready=()=>p.getByText('● Offline ready').waitFor();
  const files=()=>p.evaluate(async({names,path})=>{
    let d=await navigator.storage.getDirectory();
    for(const k of path)d=await d.getDirectoryHandle(k);
    return Promise.all(names.map(async f=>[...new Uint8Array(await (await (await d.getFileHandle(f)).getFile()).arrayBuffer())]));
  },{names,path:directory?['Untitled','private',...M.path.slice(1)]:M.path});
  const disabled=async()=>assert.ok(await p.locator('dialog [data-a="confirm"]').isDisabled());
  const review=async()=>{
    await act('cardReview:1');
    for(const n of [2,3,4])await check('destinations',n);
    await disabled();await check('reader');await step('Prepare review');
  };
  const allow=async(ns,retained,action='Write')=>{
    for(const n of ns){
      await step('Select '+M.filename(n));
      if(retained.includes(n))await capture('retained');
      await step((retained.includes(n)?'Use M':'Allow M')+n+' only');
    }
    const title=action+' '+ns.map(n=>'M'+n).join(', ');
    await expect(title);await disabled();await check('approved');await capture(action+ns.join(''));
    await step(title);
  };
  try{
    await ready();await ctx.setOffline(true);
    await p.reload();await ready();
    if(directory){
      const status=s=>p.locator('.sourceBar').getByText(s,{exact:true}).waitFor();
      const requests=()=>p.evaluate(()=>window.requests);
      await status('No card connected');
      const initialStatus=await p.locator('.cardAccess').boundingBox();
      const prompt=async()=>{
        await act('cardReview:1');await expect('Write M1 to Family?');
        assert.equal(await p.locator('dialog input').count(),1);
        assert.ok(!await p.locator('dialog input[name=skipWritePrompt]').isChecked());
      };
      await p.evaluate(()=>window.narrow=true);
      await connect();await act('page:backups');
      await p.getByText('Select whole card',{exact:true}).waitFor();
      assert.equal(await p.locator('[data-a=folderPick]').count(),0);
      await p.evaluate(()=>window.narrow=false);
      await connect();
      await p.locator("[data-a=folderPick]").waitFor();
      const initialPicks=await p.evaluate(()=>sessionStorage.picks);
      await act('page:home');await p.getByText('Choose backup folder',{exact:true}).waitFor();
      await status('Connected · Read only');
      await capture('connected');
      for(const pick of ['root','parent','nested']){
        await p.evaluate(k=>window.pick=k,pick);
        await act('folderPick');await expect('outside the selected SD card');await act('close');
      }
      assert.deepEqual(await p.evaluate(async()=>{
        const card=await (await navigator.storage.getDirectory()).getDirectoryHandle('Untitled');
        return Array.fromAsync((await card.getDirectoryHandle('Empty')).keys());
      }),[]);
      await p.evaluate(()=>window.pick='cancel');await act('folderPick');
      await p.waitForFunction(()=>window.pick==='cancelled');await p.evaluate(()=>window.pick='ok');await act('folderPick');await expect('Enable automatic backup?');
      await act('close');
      await act('folderPick');await expect('Enable automatic backup?');
      await p.evaluate(()=>window.unmounted=true);
      await step('Enable backup');await p.locator('dialog #error:not(:empty)').waitFor();
      assert.deepEqual(await p.evaluate(async()=>Array.fromAsync((await (await navigator.storage.getDirectory()).getDirectoryHandle('Vault')).keys())),[]);
      await p.evaluate(()=>window.unmounted=false);await act('close');
      await act('folderPick');await step('Enable backup');
      await p.getByText('Remember this card',{exact:true}).first().waitFor();
      assert.equal(await p.evaluate(()=>sessionStorage.picks),initialPicks);
      await act('page:backups');await capture('paired');
      await status('Connected · Read only');
      assert.deepEqual(await requests(),[]);
      assert.deepEqual(await files(),before);
      await p.getByText('Optional backup check').click();await act('folderCheck');
      await step('Check backup');await expect('still accessible');
      await p.evaluate(()=>window.unmounted=true);
      await step('Check backup');await p.locator('dialog').waitFor({state:'hidden'});
      assert.equal(await p.locator('.sourceBar .readOnly').count(),0);
      await p.evaluate(()=>window.unmounted=false);
      console.log('Optional check rejected a mounted card and read the linked copy after simulated removal.');
      console.log('Connected pairing passed. Subfolder, card, parent, nested folder, cancellation and card removal guarded.');
      if(personal){
        // Model a verified pre-registration pairing in this disposable context.
        await p.evaluate(async()=>{
          const volume=await (await navigator.storage.getDirectory()).getDirectoryHandle('Untitled');
          const root=await volume.getDirectoryHandle('private');
          await new Promise((resolve,reject)=>{
            const req=indexedDB.open('studio-personal');
            req.onsuccess=()=>{
              const tx=req.result.transaction('local','readwrite'),store=tx.objectStore('local');
              const get=store.get('folder');
              get.onsuccess=()=>{
                const link=get.result;
                delete link.binding.memory;
                link.binding.root=root;
                store.put(link,'folder');
              };
              tx.oncomplete=()=>{req.result.close();resolve()};
              tx.onabort=()=>reject(tx.error);
            };
            req.onerror=()=>reject(req.error);
          });
        });
        await p.reload();await ready();
        assert.equal(await p.locator('.sourceBar .readOnly').count(),0);
        console.log('Previous PRIVATE pairing retained without auto-selecting a card.');
      }
      await act('page:home');await connect();
      const marker=volume=>p.evaluate(async volume=>{
        const root=await (await navigator.storage.getDirectory()).getDirectoryHandle(volume);
        return (await (await root.getFileHandle('PROFILE-MANAGER.TXT')).getFile()).text();
      },volume);
      const register=async name=>{
        await act('sd:remember');await p.fill('#cardName',name);
        await step('Register card');await p.locator('.cardMenu').filter({hasText:name}).waitFor();
      };
      await act('sd:remember');await capture('register');await act('close');
      await assert.rejects(marker('Untitled'));
      assert.deepEqual(await requests(),[]);
      await p.evaluate(()=>window.decline=true);
      await act('sd:remember');await p.fill('#cardName','Family');
      await step('Register card');await expectDeclined();
      async function expectDeclined(){
        await p.locator('dialog').waitFor({state:'hidden'});
        await p.locator('#notice').filter({hasText:'still read'}).waitFor();
        await status('Connected · Read only');
      }
      await assert.rejects(marker('Untitled'));assert.deepEqual(await files(),before);
      assert.deepEqual(await requests(),['Untitled']);
      await p.evaluate(()=>window.decline=false);
      await register('Family');await status('Connected · Editing allowed');const first=await marker('Untitled');
      assert.ok(!first.includes('Family')&&first.includes('Card ID '));
      for(const n of M.slots)await p.selectOption('#cell'+n+'-gm1','2')
      const pickCount=await p.evaluate(()=>sessionStorage.picks);
      await p.evaluate(()=>{delete localStorage.editUntitled;window.requests=[];window.dispatchEvent(new Event('focus'))});
      await status('Connected · Read only');
      await prompt();await check('skipWritePrompt');await act('close');assert.deepEqual(await files(),before);
      assert.deepEqual(await requests(),[]);
      await prompt();await check('skipWritePrompt');await p.evaluate(()=>window.decline=true);
      await step('Write M1');await expectDeclined();
      assert.deepEqual(await files(),before);assert.deepEqual(await requests(),['Untitled']);
      assert.equal(await p.evaluate(()=>sessionStorage.picks),pickCount);
      await p.evaluate(()=>window.decline=false);
      console.log('View-only connect and backup, cancellation, registration denial, grant, revocation and column write denial passed.');
      const checkRead=async(n,matched)=>{
        const read=p.locator('[data-a="readColumn:'+n+'"]');
        assert.equal(await read.innerText(),matched?'Loaded':'Read');
        assert.equal(await read.isDisabled(),matched);
        assert.equal(await read.evaluate(el=>el.classList.contains('synced')),matched);
      };
      const verified=async n=>{
        const notice=p.locator('#notice').filter({hasText:'M'+n+' written and verified'});
        await notice.waitFor();
        assert.equal(await notice.evaluate(el=>el.classList.contains('verified')),n!==3);
        if(n===3){
          assert.match(await notice.innerText(),/Check the manual settings/);
          assert.equal(await p.locator('#cell3-ev ~ .manualOnly').innerText(),'Manual');
        }
        assert.ok((await notice.boundingBox()).y>p.viewportSize().height/2);
        assert.equal(await p.locator('.quickGuide.outcome').count(),0);
        const written=p.locator('[data-a="cardReview:'+n+'"]');
        assert.equal(await written.innerText(),'Written');
        assert.ok(await written.evaluate(el=>el.classList.contains('synced')));
        assert.ok(await written.isDisabled());await checkRead(n,true);
        assert.equal(await p.locator('dialog[open]').count(),0);
        assert.deepEqual(await files(),expected.slice(0,n).concat(before.slice(n)));
        if(n===1){
          await p.locator('#noticeDetails').click();await expect('Readback verified');await act('close');
        }else await p.locator('#noticeDismiss').click();
        assert.ok(await notice.isHidden());
      };
      assert.equal(await p.locator('#cell1-ev').count(),0);
      await act('expand:0');await p.selectOption('#cell1-ev','0');
      await prompt();await expect('Set the exposure compensation dial to 0 EV.');
      assert.equal(await p.locator('dialog .cameraSteps li').innerText(),'M1 — Set the exposure compensation dial to 0 EV.');
      await act('close');await act('undo');
      for(const n of M.slots)await p.selectOption('#cell'+n+'-ev','0');
      await act('writeAll');await expect('Write all four memories to Family?');
      const instructions=p.locator('dialog .cameraSteps li');
      assert.deepEqual(await instructions.allInnerTexts(),['M1–M4 — Set the exposure compensation dial to 0 EV.']);
      await act('close');
      await p.selectOption('#cell2-ev','3');
      await act('writeAll');await expect('Write all four memories to Family?');
      assert.deepEqual(await instructions.allInnerTexts(),[
        'M1, M3, M4 — Set the exposure compensation dial to 0 EV.',
        'M2 — Set the exposure compensation dial to 1 EV.'
      ]);
      await act('close');
      for(let i=0;i<5;i++)await act('undo');
      assert.deepEqual(await files(),before);
      await prompt();assert.equal(await p.locator('dialog .cameraSteps').count(),0);
      await check('skipWritePrompt');await step('Write M1');await verified(1);
      const write1=p.locator('[data-a="cardReview:1"]');
      await p.selectOption('#cell1-gm1','0');await write1.filter({hasText:/^Write$/}).waitFor();
      assert.ok(await write1.isEnabled());await checkRead(1,false);
      await act('undo');await write1.filter({hasText:'Written'}).waitFor();
      assert.ok(await write1.isDisabled());await checkRead(1,true);
      assert.equal(await p.locator('dialog[open]').count(),0);
      if(personal)await p.selectOption('#cell2-family','1');
      await fault('halt2');await act('cardReview:2');
      if(personal)await step('Write M2');
      await p.waitForFunction(()=>sessionStorage.trace?.includes('close2'));
      if(personal){
        const partial=await files();
        const movie=Uint8Array.from(partial[1]);
        M.original(movie,2);assert.equal(C.decoded(movie,2).s.family,1);
        assert.deepEqual([partial[0],...partial.slice(2)],[expected[0],...before.slice(2)]);
      }else assert.deepEqual(await files(),expected.slice(0,2).concat(before.slice(2)));
      await p.close();p=await ctx.newPage();await p.goto(url);await ready();await connect();
      await fault('');
      await act('batchRecovery');await check('resolution','restore');await check('undoSlots',2);
      await step('Continue');await step('Restore M2');
      await p.locator('#notice.verified').filter({hasText:'M2 restored and verified'}).waitFor();
      await p.locator('#noticeDismiss').click();await act('page:home');
      assert.ok(await p.locator('[data-a="cardReview:2"]').isEnabled());
      await checkRead(1,true);await checkRead(2,false);
      assert.deepEqual(await files(),expected.slice(0,1).concat(before.slice(1)));
      if(personal)await p.selectOption('#cell2-family','0');
      for(const n of [2,3,4]){
        if(n===3){
          if(!await p.locator('#cell3-ev').count())await act('expand:0');
          await p.selectOption('#cell3-ev','0');
        }
        await act('cardReview:'+n);await verified(n);
      }
      console.log('One-click writes survived reload, isolated M1–M4 and kept interrupted recovery explicit.');
      await act('page:backups');
      await p.locator('[data-a^="cardRestore:"]').last().click();
      for(const n of M.slots)await check('destinations',n);
      await p.evaluate(()=>{delete localStorage.editUntitled;window.requests=[]});
      await step('Prepare review');await expect('Restore M1, M2, M3, M4');
      assert.deepEqual(await requests(),[]);
      await step('Restore M1, M2, M3, M4');
      await p.locator('#notice.verified').filter({hasText:'Local edits kept'}).waitFor();
      await p.locator('#noticeDetails').click();await expect('Local edits kept · M1, M2, M3, M4.');await act('close');
      assert.deepEqual(await files(),before);
      assert.deepEqual(await requests(),['Untitled']);
      await status('Connected · Editing allowed');
      await capture('edit-granted');
      // The corner operates on packages and complete cards. Per-slot consent
      // must not silently approve a four-slot write.
      const control=async(a,text,disabled)=>{
        const button=p.locator('.corner [data-a="'+a+'"]');
        await button.filter({hasText:new RegExp('^'+text+'$')}).waitFor();
        assert.equal(await button.isDisabled(),disabled);
      };
      const savePackage=async name=>{
        await p.fill('#memoryName',name);await step('Save set');
        await control('storeMemories','Saved',true);
      };
      await act('readAll');await expect('Read all four memories?');await act('close');
      for(const n of M.slots)assert.equal(await p.inputValue('#cell'+n+'-gm1'),'2');
      await act('storeMemories');await savePackage('Studio');
      await act('readAll');await control('readAll','Loaded',true);
      await control('writeAll','Written',true);
      for(const n of M.slots)assert.equal(await p.inputValue('#cell'+n+'-gm1'),'0');
      await act('undo');await control('storeMemories','Saved',true);
      await act('redo');await control('storeMemories','Save',false);
      await p.click('#memoryMenu');await act('copyMemories');await savePackage('Originals');
      await p.selectOption('#memorySet',{label:'Studio'});await control('writeAll','Write all',false);
      assert.deepEqual(await files(),before);
      await act('writeAll');await expect('Write all four memories to Family?');
      assert.equal(await p.locator('dialog .cameraSteps li').innerText(),'M3 — Set the exposure compensation dial to 0 EV.');
      await act('close');
      assert.deepEqual(await files(),before);
      await act('writeAll');await step('Write all four');
      await control('writeAll','Written',true);await control('readAll','Loaded',true);
      assert.deepEqual(await files(),expected);
      await p.selectOption('#memorySet',{label:'Originals'});await control('writeAll','Write all',false);
      await act('writeAll');await step('Write all four');await control('writeAll','Written',true);
      assert.deepEqual(await files(),before);
      await p.selectOption('#memorySet',{label:'Studio'});await control('writeAll','Write all',false);
      if(personal){
        // The card still holds Photo. A user who already skipped ordinary prompts
        // can change type directly, cancel, and write without re-reading Photo.
        const family=(n,v)=>p.selectOption('#cell'+n+'-family',String(v));
        const converted=async(n,v)=>{
          await p.locator('[data-a="cardReview:'+n+'"]').filter({hasText:'Written'}).waitFor();
          const bytes=Uint8Array.from((await files())[n-1]);
          M.original(bytes,n);
          assert.equal(C.decoded(bytes,n).s.family,v);
          await checkRead(n,true);
        };
        await family(1,1);
        assert.equal(await p.getByText(/Read M1 to edit/).count(),0);
        await act('cardReview:1');await expect('Photo → Movie');
        await act('close');assert.deepEqual(await files(),before);
        await act('cardReview:1');await step('Write M1');await converted(1,1);
        assert.deepEqual((await files()).slice(1),before.slice(1));
        await act('page:backups');
        const snapshot=await p.locator('[data-a^="cardRestore:"]').first().getAttribute('data-a');
        await act('page:home');
        await family(1,4);await family(2,1);await family(3,4);
        await act('writeAll');await expect('Movie → S&Q');await step('Write all four');
        for(const n of M.slots)await converted(n,[4,1,4,0][n-1]);
        await family(1,0);await family(2,0);await family(3,1);
        await act('writeAll');await step('Write M1, M2, M3');
        for(const n of M.slots)await converted(n,[0,0,1,0][n-1]);
        await act('page:backups');await act(snapshot);
        for(const n of M.slots)await check('destinations',n);
        await step('Prepare review');await step('Restore M1');
        await p.locator('#notice').filter({hasText:'restored and verified'}).waitFor();
        assert.deepEqual(await files(),before);
        await act('page:home');await checkRead(1,false);
        console.log('Photo, Movie and S&Q single-slot and mixed Write all conversions verified.');
      }
      console.log('Package save, recall, Read all, Undo, cancellation and verified Write all in both directions passed.');
      assert.deepEqual(await p.evaluate(async()=>{
        const root=await (await navigator.storage.getDirectory()).getDirectoryHandle('Untitled');
        let d=root;
        for(const k of ['private','SONY','SETTING','7M3N'])d=await d.getDirectoryHandle(k);
        const read=async(dir,name)=>(await (await dir.getFileHandle(name)).getFile()).text();
        return [sessionStorage.picks,await read(d,'CAMPRO05.DAT'),await read(await root.getDirectoryHandle('DCIM'),'photo.JPG')];
      }),['1','decoy','untouched']);
      assert.deepEqual(errors,[]);
      await p.evaluate(()=>delete localStorage.editUntitled);
      await p.reload();await ready();await p.locator('.sourceBar .readOnly').waitFor();
      await status('Connected · Read only');assert.deepEqual(await requests(),[]);
      assert.equal(await p.evaluate(()=>sessionStorage.picks),'1');
      await act('page:home');
      await p.evaluate(()=>sessionStorage.volume='Card B');await connect();await register('Sports');
      assert.doesNotMatch(await p.innerText('header'),/7M3N/);
      assert.equal(await p.locator('.cardMenu').getAttribute('title'),'Card B/private/SONY/SETTING/7M3N');
      const second=await marker('Card B');assert.notEqual(second,first);
      assert.notEqual(await p.inputValue('#cell1-gm1'),'2');
      await p.selectOption('#cell1-gm1','1');
      const previousPicks=await p.evaluate(()=>sessionStorage.picks),previousGrants=await requests();
      const trigger=p.locator('.cardMenu'),indicator=p.locator('.cardAccess');
      const anchor=await trigger.boundingBox(),accessBox=await indicator.boundingBox();
      assert.deepEqual(accessBox,initialStatus);
      assert.ok(accessBox.x>anchor.x+anchor.width);
      assert.equal(anchor.x+anchor.width/2,p.viewportSize().width/2);
      let positions;
      const switchCard=async name=>{
        await trigger.click();
        const menu=p.locator('#cardChoices');
        await menu.locator('.activeCard').waitFor();
        const activeName=await menu.locator('.activeCard strong').innerText();
        assert.equal(await menu.getByRole('button',{name:'Disconnect '+activeName,exact:true}).count(),1);
        assert.equal(await p.locator('header [data-a="dropSource"]').count(),1);
        const popup=await menu.boundingBox();
        assert.equal(popup.x+popup.width/2,p.viewportSize().width/2);
        const rows=await menu.locator('strong').evaluateAll(items=>items.map(el=>[el.textContent,el.getBoundingClientRect().y]));
        assert.deepEqual(rows.map(row=>row[0]),['Family','Sports']);
        if(positions)assert.deepEqual(rows,positions);
        positions=rows;
        await menu.getByRole('button',{name,exact:true}).click();
        await trigger.filter({hasText:name}).waitFor();
        assert.deepEqual(await trigger.boundingBox(),anchor);
        assert.deepEqual(await indicator.boundingBox(),accessBox);
      };
      await switchCard('Family');assert.equal(await p.inputValue('#cell1-gm1'),'2');
      await checkRead(1,false);
      await switchCard('Sports');assert.equal(await p.inputValue('#cell1-gm1'),'1');
      // The 1-step shift is writable. Both status buttons must notice this edit.
      await checkRead(1,false);
      assert.equal(await p.locator('[data-a="cardReview:1"]').innerText(),'Write');
      assert.equal(await p.evaluate(()=>sessionStorage.picks),previousPicks);
      assert.deepEqual(await requests(),previousGrants);
      await act('page:backups');
      assert.equal(await p.locator('[data-a^="cardRestore:"]').count(),1);
      assert.equal(await p.locator('.cardShelf').count(),0);
      await act('sd:manage');await expect('Advanced card manager');
      await capture('my-cards');
      await p.locator('[data-a^="sd:edit:"]').last().click();
      await p.fill('#cardName','Outdoors');await step('Save');
      await p.locator('.cardMenu').filter({hasText:'Outdoors'}).waitFor();
      assert.equal(await marker('Card B'),second);
      const picks=await p.evaluate(()=>sessionStorage.picks);
      await p.reload();await ready();await p.locator('.sourceBar .readOnly').waitFor();
      await p.locator('.cardMenu').filter({hasText:'Outdoors'}).waitFor();
      assert.equal(await p.evaluate(()=>sessionStorage.picks),picks);
      await p.evaluate(()=>sessionStorage.volume='Untitled');await mount();
      await p.locator('.cardMenu').filter({hasText:'Family'}).waitFor();
      await act('page:home');assert.equal(await p.inputValue('#cell1-gm1'),'2');
      await act('page:backups');await act('sd:manage');await p.locator('dialog [data-a^="sd:offline:"]').click();
      await step('Edit offline');await p.locator('.cardMenu').filter({hasText:'Outdoors · Offline'}).waitFor();
      assert.equal(await p.inputValue('#cell1-gm1'),'1');
      assert.equal(await p.locator('.sourceBar .readOnly').count(),0);
      assert.equal(await marker('Untitled'),first);
      const putMarker=async text=>p.evaluate(async text=>{
        const root=await (await navigator.storage.getDirectory()).getDirectoryHandle('Untitled');
        const file=await root.getFileHandle('PROFILE-MANAGER.TXT');
        const writer=await file.createWritable();await writer.write(text);await writer.close();
      },text);
      await act('page:settings');await act('resetTips');await connect();await prompt();await putMarker(second);
      await step('Write M1');await expect('Card identifier changed');
      await act('close');assert.deepEqual(await files(),before);
      await putMarker(first);
      await p.evaluate(async changes=>{
        let dir=await navigator.storage.getDirectory();
        for(const n of ['Untitled','private','SONY','SETTING','7M3N'])dir=await dir.getDirectoryHandle(n);
        const h=await dir.getFileHandle('CAMPRO01.DAT'),writer=await h.createWritable({mode:'exclusive',keepExistingData:true});
        await writer.write(Uint8Array.from(changes));await writer.close();
      },expected[0]);
      await mount();await expect('Review card identity');
      await p.click('#asCopy');await p.locator('.sourceBar .readOnly').waitFor();
      assert.equal(await p.locator('.cardMenu').textContent(),'Untitled ▾');
      await mount();await expect('Review card identity');await step('Same card');
      await p.locator('.cardMenu').filter({hasText:'Family'}).waitFor();
      await act('page:backups');await act('sd:manage');await p.locator('dialog [data-a^="sd:forget:"]').first().click();
      await step('Forget locally');await p.locator('.sourceBar .readOnly').waitFor({state:'hidden'});
      await p.evaluate(()=>{delete localStorage.editUntitled;window.requests=[]});
      await act('page:home');await connect();await act('sd:remember');await p.fill('#cardName','Relinked');await step('Link card');
      await p.locator('.cardMenu').filter({hasText:'Relinked'}).waitFor();
      assert.equal(await marker('Untitled'),first);
      await status('Connected · Read only');assert.deepEqual(await requests(),[]);
      await putMarker('Foreign marker');await mount();await expect('Unexpected PROFILE-MANAGER.TXT');
      assert.equal(await marker('Untitled'),'Foreign marker');
      assert.deepEqual(errors,[]);
      console.log('Directory trial passed registration, restore, recovery, restart, unchanged decoys, offline drafts and two-card isolation.');
      return;
    }
    await act('page:backups');
    await act('folderPick');await expect('Select PRIVATE first');await act('close');
    await fault('seedLower');await connect();
    await fault('alias');await connect();await act('folderPick');await step('Check M1');
    await expect('Check the PRIVATE folder');await step('Check card folder');
    await p.locator('dialog[open]').waitFor({state:'hidden'});
    await fault('flip');
    await act('folderPick');await step('Check M1');await expect('Eject the card');
    assert.equal(await trace(),'pick1 parent pick1 ');await act('close');
    await p.evaluate(()=>sessionStorage.trace='');
    await fault('outside');await connect();await act('folderPick');await step('Check M1');
    await expect('Check the PRIVATE folder');await step('Check card folder');
    await expect('Operation stopped');await act('close');assert.equal(await trace(),'pick1 parent ');
    await fault('');await p.evaluate(()=>sessionStorage.trace='');
    for(const scenario of ['present','io','cancelFolder','']){
      await connect();await act('folderPick');await step('Check M1');await expect('Eject the card');await disabled();
      assert.equal(await trace(),'pick1 ');await p.evaluate(()=>sessionStorage.trace='');
      await fault(scenario);await p.evaluate(out=>window.unmounted=out,scenario!=='present');
      await check('removed');await step('Check separation');
      if(!scenario||scenario==='cancelFolder')await step('Choose Mac folder');
      if(!scenario)break;
      await expect('Operation stopped');await act('close');
      await p.evaluate(()=>window.unmounted=false);
      assert.equal(await trace(),'');
    }
    await step('Enable backup');await expect('Backup verified');await capture('paired');await act('close');
    await p.evaluate(()=>window.unmounted=false);
    await act('page:home');await connect();
    for(const n of M.slots){await act('readColumn:'+n);await p.selectOption('#cell'+n+'-gm1','2')}
    await p.evaluate(async()=>{
      const cache=await caches.open((await caches.keys()).find(k=>k.startsWith('a7iii-')));
      window.spare=await cache.match('icon.svg');
      await cache.delete('icon.svg');
    });
    await review();await expect('Offline copy unavailable');
    await act('close');assert.equal(await trace(),'');
    await p.evaluate(async()=>{
      const cache=await caches.open((await caches.keys()).find(k=>k.startsWith('a7iii-')));
      await cache.put('icon.svg',window.spare);
    });
    await connect();
    for(const scenario of ['broad','derived','cancel']){
      await fault(scenario);await review();
      if(scenario==='cancel')await step('Select '+names[0]);
      await expect('Operation stopped');
      await expect(({broad:'folder edit access',derived:'folder-derived',cancel:'Selection cancelled'})[scenario]);
      await act('close');assert.deepEqual(await files(),before);
      await fault('');await connect();
    }
    assert.equal(await trace(),'pick1 ');
    // The first selection triggers reconciliation. On the next review,
    // alternate paths for every slot, stopping at the final confirmation.
    await fault('alias');await review();await step('Select '+names[0]);
    await expect('Check the PRIVATE folder');await step('Check card folder');
    await p.locator('dialog[open]').waitFor({state:'hidden'});
    await fault('mixed');await review();
    for(const n of M.slots){
      await step('Select '+M.filename(n));await step('Allow M'+n+' only');
    }
    await expect('Write M1, M2, M3, M4');await disabled();await act('close');
    assert.equal(await trace(),'pick1 pick1 parent pick1 grant1 pick2 grant2 pick3 grant3 pick4 grant4 ');
    await p.evaluate(()=>{for(let i=1;i<=4;i++)localStorage.removeItem('grant'+i);sessionStorage.trace=''});
    await fault('');await connect();
    await fault('halt2');await review();await allow(M.slots,[]);
    await p.waitForFunction(()=>sessionStorage.trace.includes('close2'));
    assert.deepEqual(await files(),expected.slice(0,2).concat(before.slice(2)));
    await p.close();p=await ctx.newPage();await p.goto(url);await ready();
    await connect();await act('batchRecovery');await expect('remaining changes · M3, M4');
    assert.equal(await trace(),'');await capture('restart');
    await check('resolution','remaining');await disabled();await check('reader');await step('Continue');
    await allow([3,4],[3,4]);await expect('Readback verified');
    assert.equal(await trace(),'pick3 pick4 open3 close3 open4 close4 ');
    assert.deepEqual(await files(),expected);
    await act('close');await connect();await act('page:backups');
    assert.ok(await p.getByText('Previous or unpaired capture',{exact:false}).count()>=3);
    await p.locator('[data-a^="cardRestore:"]').last().click();
    for(const n of M.slots)await check('destinations',n);
    await check('reader');await step('Prepare review');await allow(M.slots,M.slots,'Restore');
    await expect('Readback verified');assert.deepEqual(await files(),before);
    assert.ok(!(await trace()).includes('grant'));assert.deepEqual(errors,[]);
    console.log(personal?'Personal':'Round C','Chrome passed · offline setup, removal checks, permissions, cancellation, interrupted M2, retained M3/M4, verified restore. Generated browser files only.');
  }catch(e){
    console.error(errors,await trace(),(await p.locator('dialog').innerText({timeout:300}).catch(()=>'' )).slice(0,470),await p.locator('#notice').textContent({timeout:300}).catch(()=>''));
    throw e;
  }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
