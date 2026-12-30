'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),preview=require('./lab-preview.cjs');
const S=require('../app/storage');
(async()=>{
  const server=await preview(),url='http://127.0.0.1:'+server.address().port+'/',browser=await chromium.launch({channel:'chrome'});
  const ctx=await browser.newContext({viewport:{width:1440,height:925}}),errors=[];
  const p=await ctx.newPage();
  p.setDefaultTimeout(6500);
  ctx.on('request',r=>{if(!r.url().startsWith(url)||r.method()!=='GET')errors.push(r.url())});
  p.on('pageerror',e=>errors.push(e.message));
  const wait=async()=>{await p.waitForTimeout(130);await p.waitForFunction(()=>document.querySelector('#status')?.dataset.ready==='true')};
  const act=async a=>{await p.locator('[data-a="'+a+'"]').first().click();await wait()};
  const pick=async(id,v)=>{await p.selectOption('#'+id,v);await wait()};
  const shot=async name=>{if(process.env.MANAGER_CAPTURE)await p.screenshot({path:process.env.MANAGER_CAPTURE+name+'.png'})};
  const snapshot=async()=>p.evaluate(async()=>{
    const dir=await navigator.storage.getDirectory().then(root=>root.getDirectoryHandle('My profiles'));
    const names=[];for await(const f of dir.keys())names.push(f);
    if(names.length!==1)throw Error('Expected exactly one file');
    return (await (await dir.getFileHandle(names[0])).getFile()).text();
  });
  try{
    // Replace only the picker. Chrome supplies real serializable directory and file handles
    // on an isolated test filesystem. The real SD source picker is never invoked.
    await p.addInitScript(()=>{
      window.pickName='My profiles';
      window.showDirectoryPicker=async opts=>{
        if(opts.mode!=='read'||opts.id!=='a7iii-backups')throw Error('Unexpected picker');
        if(!pickName)throw new DOMException('Cancel','AbortError');
        return (await navigator.storage.getDirectory()).getDirectoryHandle(pickName,{create:true});
      };
    });
    await p.goto(url);await p.waitForFunction(()=>navigator.serviceWorker.controller);
    await act('page:backups');await shot('off');
    await p.evaluate(()=>window.pickName='');await act('folderPick');assert.ok(!await p.isVisible('dialog'));
    await p.evaluate(()=>window.pickName='PRIVATE');await act('folderPick');
    assert.match(await p.innerText('#notice'),/dedicated/);
    await p.evaluate(()=>window.pickName='My profiles');await act('folderPick');
    assert.match(await p.innerText('dialog'),/Save the demo workspace in My profiles after each change/);await act('confirm');
    await p.waitForSelector('.folderFile');assert.doesNotMatch(await p.innerText('.folderFile'),/A7III-Demo-/);
    await p.locator('.folderFile summary').click();assert.match(await p.innerText('.folderFile'),/A7III-Demo-/);
    await S.openArchive(JSON.parse(await snapshot()));
    await p.waitForSelector('#notice',{state:'hidden'});await shot('active');
    await act('folderSync');assert.match(await p.innerText('#notice'),/verified/);
    await act('page:home');await pick('cell1-aperture','50');await act('storeColumn:1');
    await act('writeColumn:1');await p.waitForSelector('dialog');
    assert.match(await p.innerText('dialog'),/Verified backup/);await act('close');
    const saved=await snapshot(),data=await S.openArchive(JSON.parse(saved));
    assert.equal(data.revisions.at(-1).settings.aperture,50);assert.equal(data.backups.length,1);
    assert.equal(data.history.length,1);assert.ok(!saved.includes('My profiles'));
    await ctx.setOffline(true);await p.reload();await p.waitForSelector('.folderState');
    await pick('cell1-aperture','56');const edited=await snapshot();
    assert.equal(JSON.parse(edited).payload.data.drafts[1].over.aperture,56);
    await act('workspace');await act('confirm');await act('page:settings');await p.getByText('Manage backups').click();
    assert.ok(await p.isVisible('[data-a=folderPick]'));assert.equal(await snapshot(),edited);
    await act('workspace');await act('confirm');await p.waitForSelector('.folderState');
    await p.evaluate(async()=>{
      const dir=await (await navigator.storage.getDirectory()).getDirectoryHandle('My profiles');
      for await(const file of dir.values()){
        const s=await file.createWritable();await s.write('changed elsewhere');await s.close();
      }
    });
    await pick('cell1-aperture','63');assert.equal(await snapshot(),'changed elsewhere');
    await p.waitForSelector('.folderState.paused');await act('page:backups');await shot('paused');
    await act('folderOff');await act('confirm');await act('page:home');await pick('cell1-aperture','71');
    assert.equal(await snapshot(),'changed elsewhere');
    // Wipe only the isolated test site's storage. Reimport the saved bytes from outside the browser.
    await ctx.setOffline(false);await p.goto('about:blank');
    const client=await ctx.newCDPSession(p);
    await client.send('Storage.clearDataForOrigin',{origin:url,storageTypes:'all'});
    await p.goto(url);await p.waitForSelector('#assign1');
    assert.equal(await p.inputValue('#cell1-aperture'),'40');
    assert.equal(await p.innerText('.folderState'),'Browser only');
    await act('page:backups');await act('import');
    await p.setInputFiles('#bundle',{name:'workspace.json',mimeType:'application/json',buffer:Buffer.from(edited)});
    await act('confirm');await pick('mergeType','replace');await act('confirm');await act('confirm');
    await p.waitForSelector('#cell1-aperture');assert.equal(await p.inputValue('#cell1-aperture'),'56');
    await act('page:backups');assert.match(await p.innerText('main'),/Memory snapshots · 1/);
    assert.equal(await p.innerText('.folderState'),'Browser only');assert.deepEqual(errors,[]);
    console.log('Automatic JSON backup, simulated snapshots, reload, offline edits, workspace isolation, external changes, disconnect and recovery after clearing test data passed');
  }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
