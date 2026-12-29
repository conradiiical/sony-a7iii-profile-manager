'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),preview=require('./extended-preview.cjs');
(async()=>{
  const server=await preview(),url='http://127.0.0.1:'+server.address().port+'/',browser=await chromium.launch({channel:'chrome'});
  const ctx=await browser.newContext({viewport:{width:1440,height:980}}),p=await ctx.newPage(),errors=[];
  let step;
  p.setDefaultTimeout(7000);
  p.on('pageerror',e=>errors.push(e.message));
  ctx.on('request',r=>{if(!r.url().startsWith(url))errors.push(r.url())});
  const wait=async()=>{await p.waitForTimeout(80);await p.waitForFunction(()=>document.querySelector('#status')?.textContent.includes('Saved locally'))};
  const act=async a=>{step=a;await p.locator('[data-a="'+a+'"]').first().click();await wait()};
  const pick=async(id,v)=>{step=id;await p.selectOption('#'+id,String(v));await wait()};
  const fill=async(id,v)=>{step=id;await p.fill('#'+id,v);await p.keyboard.press('Tab');await wait()};
  const db=()=>p.evaluate(()=>new Promise(resolve=>{
    const r=indexedDB.open('studio-demo');r.onsuccess=()=>{const q=r.result.transaction('local').objectStore('local').get('workspace');q.onsuccess=()=>{resolve(q.result);r.result.close()}};
  }));
  const optOut=async()=>{
    const c=p.locator('dialog input[name=includePP]');assert.ok(await c.isChecked());await c.uncheck();await wait();
  };
  try{
    await p.goto(url);await p.waitForFunction(()=>navigator.serviceWorker.controller);await ctx.setOffline(true);
    const initial=await db();
    await act('expand:0');assert.equal(await p.locator('[id$="-high"]').count(),4);
    await act('basic');await act('advancedAll');
    assert.equal(await p.locator('.sheet select[data-field^="p"][data-field*="_"]').count(),1000);
    await p.locator('#cell4-p10_24').scrollIntoViewIfNeeded();
    assert.ok(await p.evaluate(()=>Math.abs(document.querySelector('.memory').getBoundingClientRect().top-document.querySelector('.sheet').getBoundingClientRect().top)<3));
    await act('basic');await p.check('[name=onlyDiff]');await wait();
    assert.equal(await p.locator('#cell1-iso').count(),0);
    await p.uncheck('[name=onlyDiff]');await wait();
    await act('copyRow:aperture');await p.check('dialog [name=dest][value="2"]');await act('confirm');await act('confirm');
    assert.equal(await p.inputValue('#cell2-aperture'),'40');await act('undo');
    await act('advanced');
    const values={};
    for(let m=1;m<=4;m++){
      await p.selectOption('#gridSlot',String(m));
      await p.waitForSelector('#grid'+m+'-p10_24',{state:'attached'});
      Object.assign(values,await p.evaluate(()=>Object.fromEntries([...document.querySelectorAll('.matrix select')].map(e=>[e.id,e.value]))));
    }
    assert.equal(Object.keys(values).length,1000);await act('axis:bank');
    for(let b=1;b<=10;b++){
      await p.selectOption('#inspect',String(b));
      await p.waitForSelector('#grid4-p'+b+'_24',{state:'attached'});
      const cells=await p.evaluate(()=>[...document.querySelectorAll('.matrix select')].map(e=>[e.id,e.value]));
      assert.equal(cells.length,100);
      for(const [k,v] of cells)assert.equal(v,values[k]);
    }
    await act('page:packages');await act('newPackage');
    assert.equal(await p.locator('.packageGrid select').count(),250);
    await fill('packName','Test film');await fill('ppname2','Sun <warm>');await pick('package-p2_10',-3);
    await act('copyBank');await pick('bankFrom',2);await pick('bankTo',3);await p.check('dialog [name=allParams]');
    await act('confirm');await act('confirm');assert.equal(await p.inputValue('#ppname3'),'Sun <warm>');
    await act('factory:3');await act('confirm');assert.equal(await p.inputValue('#package-p3_10'),'0');
    await act('savePackage');const v1=(await db()).packages.at(-1);assert.equal(v1.name,'Test film');
    await act('page:home');await pick('package1',v1.id);await act('confirm');
    assert.match(await p.locator('.m1').innerText(),/Sun <warm>/);
    await act('page:packages');await fill('ppname2','Night');await act('savePackage');
    const v2=(await db()).packages.at(-1);assert.equal(v2.number,2);
    await act('comparePackage');await pick('comparePackage',v1.id);
    assert.match(await p.locator('#ppdiff').innerText(),/Sun <warm>/);await act('close');
    await act('page:home');assert.match(await p.locator('.m1').innerText(),/Sun <warm>/);
    await act('upgradePP:1');await act('confirm');assert.match(await p.locator('.m1').innerText(),/Night/);
    await act('menu:1');await act('rename:1:2');await fill('renamePP','Late night');await act('confirm');
    await act('expand:4');await pick('cell1-p2_10',-5);await act('basic');
    await act('saveDraft');assert.ok(await p.isChecked('dialog [name=includePP]'));await act('confirm');
    const saved=await db(),r=saved.revisions.at(-1);assert.equal(r.settings.p2_10,-5);assert.equal(r.bundle.names[1],'Late night');
    assert.deepEqual(saved.packages.at(-1),v2);
    for(const n of [2,3,4])assert.deepEqual(saved.drafts[n],initial.drafts[n]);
    await act('saveDraft');await optOut();await act('confirm');
    const plain=(await db()).revisions.at(-1);assert.equal(plain.settings.pp,null);assert.equal(plain.bundle,undefined);
    await pick('assign2',r.id);await optOut();await act('confirm');
    assert.equal(await p.inputValue('#cell2-pp'),'1');
    await pick('assign3',r.id);assert.ok(await p.isChecked('dialog [name=includePP]'));await act('confirm');
    await pick('assign3',plain.id);await act('confirm');
    await p.reload();await p.waitForSelector('#cell3-pp');
    assert.match(await p.locator('.m3').innerText(),/Late night/);assert.equal(await p.inputValue('#cell3-pp'),'2');
    await act('page:packages');await act('duplicatePackage');await act('savePackage');
    assert.notEqual((await db()).packages.at(-1).family,v2.family);
    assert.deepEqual((await db()).card,initial.card);assert.deepEqual(errors,[]);
    console.log('Four aligned memories, filters, row copy, package editor, factory reset, pinned versions, local edits and offline save/load modes passed');
  }catch(e){console.error(step,e.message.slice(0,520),errors,(await p.locator('#notice').innerText()).slice(0,180));process.exitCode=1}
  finally{await browser.close();server.close()}
})();
