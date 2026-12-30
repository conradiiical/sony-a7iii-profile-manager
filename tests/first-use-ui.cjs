'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),fs=require('node:fs');
const S=require('../app/storage'),preview=require('../tools/preview.cjs');
(async()=>{
  const server=await preview(),url='http://127.0.0.1:'+server.address().port+'/';
  const browser=await chromium.launch({channel:'chrome'}),errors=[];
  const open=async ctx=>{
    const p=await ctx.newPage();p.setDefaultTimeout(6000);
    p.on('pageerror',e=>errors.push(e.message));
    await p.addInitScript(()=>{
      window.picks=0;
      window.showDirectoryPicker=()=>{window.picks++;throw new DOMException('Cancelled','AbortError')};
    });
    await p.goto(url);
    await p.getByText('● Offline ready').waitFor({state:'attached'});
    return p;
  };
  const store=(p,key='workspace')=>p.evaluate(key=>new Promise((resolve,reject)=>{
    const db=indexedDB.open('studio-personal');
    db.onerror=reject;db.onsuccess=()=>{
      const tx=db.result.transaction('local'),get=tx.objectStore('local').get(key);
      get.onsuccess=()=>resolve(get.result);tx.oncomplete=()=>db.result.close();
    };
  }),key);
  const act=(p,a)=>p.locator('[data-a="'+a+'"]').first().click();
  const shot=async(p,name)=>{if(process.env.MANAGER_CAPTURE)await p.screenshot({path:process.env.MANAGER_CAPTURE+name+'.png'})};
  try{
    const ctx=await browser.newContext({viewport:{width:1440,height:950}}),p=await open(ctx);
    const first=await store(p);
    assert.equal(await p.locator('dialog[open]').count(),0);
    assert.equal(await p.evaluate(()=>picks),0);
    await shot(p,'welcome');
    await act(p,'beginRead');await p.keyboard.press('Escape');
    await p.locator('[data-a="beginProfile"]').waitFor();
    await act(p,'dismissGuide');await p.locator('.quickGuide').waitFor({state:'hidden'});
    assert.deepEqual(await store(p),first);
    const other=await open(ctx);
    assert.equal(await other.locator('[data-a="beginProfile"]').count(),0);
    await other.close();
    await act(p,'page:help');await act(p,'resetTips');await act(p,'beginProfile');
    await p.selectOption('#cell1-ab1','3');
    await act(p,'storeColumn:1');await p.fill('#columnName','Sunday family');await act(p,'confirm');
    await p.locator('[data-a="downloadBackup"]').waitFor();
    await shot(p,'first-save');
    assert.equal(await p.evaluate(()=>picks),0);
    const dl=p.waitForEvent('download');await act(p,'downloadBackup');
    const path=await (await dl).path(),text=fs.readFileSync(path,'utf8');
    const saved=await S.openArchive(JSON.parse(text));
    assert.equal(saved.revisions.at(-1).name,'Sunday family');
    assert.doesNotMatch(text,/guidance-v1|backupOffer|hideCardTip/);
    await p.locator('[data-a="downloadBackup"]').waitFor({state:'hidden'});
    const local=await store(p);
    await ctx.setOffline(true);await p.reload();await p.locator('#assign1').waitFor();
    assert.equal(await p.inputValue('#cell1-ab1'),'3');
    assert.equal(await p.locator('[data-a="beginProfile"]').count(),0);
    assert.equal(await p.evaluate(()=>picks),0);
    assert.deepEqual(await store(p),local);
    const second=await open(await browser.newContext({viewport:{width:840,height:780}}));
    await act(second,'import');
    await second.setInputFiles('#bundle',{name:'copy.json',mimeType:'application/json',buffer:Buffer.from(text)});
    await act(second,'confirm');await second.locator('#mergeType').waitFor();
    assert.equal(await second.inputValue('#mergeType'),'merge');
    await second.locator('input[name="positions"][value="1"]').check();
    await act(second,'confirm');await second.getByText('Merge locally').click();
    await second.locator('#assign1').waitFor();
    assert.equal(await second.inputValue('#cell1-ab1'),'3');
    const copy=await store(second);
    assert.deepEqual(copy.revisions.at(-1).settings,saved.revisions.at(-1).settings);
    assert.equal(await store(second,'folder'),undefined);
    assert.equal((await store(second,'guidance-v1')).backupOffer,undefined);
    assert.equal(await second.evaluate(()=>picks),0);
    await second.setViewportSize({width:720,height:480});
    await act(second,'page:backups');
    await second.getByText('Download a backup',{exact:true}).waitFor();
    assert.equal(await second.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    // Only the independent throwaway workspace is damaged in this test.
    await second.evaluate(()=>new Promise((resolve,reject)=>{
      const req=indexedDB.open('studio-personal');
      req.onsuccess=()=>{
        const tx=req.result.transaction('local','readwrite');
        tx.objectStore('local').put({broken:true},'workspace');
        tx.oncomplete=()=>{req.result.close();resolve()};tx.onabort=reject;
      };
    }));
    await second.reload();
    await second.getByText('We couldn’t open your saved work').waitFor();
    assert.deepEqual(await store(second),{broken:true});
    const blocked=await (await browser.newContext()).newPage();
    await blocked.addInitScript(()=>{indexedDB.open=()=>{throw new Error('Test storage denied')}});
    await blocked.goto(url);
    await blocked.getByText('We couldn’t open your saved work').waitFor({timeout:4000});
    assert.equal(await blocked.locator('details[open]').count(),0);
    assert.deepEqual(errors,[]);
    console.log('Fresh launch, two tabs, keyboard cancel, replay, named save, offline reload and transfer to a separate Chrome workspace passed.');
  }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
