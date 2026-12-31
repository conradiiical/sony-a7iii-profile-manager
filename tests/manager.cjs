'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),preview=require('./extended-preview.cjs');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
(async()=>{
  const server=await preview(),url='http://127.0.0.1:'+server.address().port+'/';
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'a7iii-browser-'));
  const launch=()=>chromium.launchPersistentContext(root,{channel:'chrome',headless:true,viewport:{width:1440,height:980}});
  let ctx=await launch(),p=ctx.pages()[0],errors=[],step;
  function watch(){
    p.setDefaultTimeout(4500);
    ctx.on('request',r=>{if(!r.url().startsWith(url))errors.push('External request '+r.url())});
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  }
  const action=a=>'[data-a="'+a+'"]',wait=async()=>{await p.waitForTimeout(80);await p.waitForFunction(()=>!document.querySelector('#status')?.textContent.includes('Saving'))};
  const click=async a=>{step=a;await p.locator(action(a)).first().click();await wait()};
  const pick=async (id,v)=>{step=id+'='+v;await p.selectOption('#'+id,String(v));await wait()};
  const checked=async(name,v)=>{await p.check('dialog input[name="'+name+'"][value="'+v+'"]')};
  const db=()=>p.evaluate(async()=>new Promise((resolve,reject)=>{
    const r=indexedDB.open('studio-demo');r.onsuccess=()=>{const q=r.result.transaction('local').objectStore('local').get('workspace');q.onsuccess=()=>{resolve(q.result);r.result.close()}};r.onerror=()=>reject(r.error);
  }));
  const accept=async()=>{await click('confirm');await p.waitForTimeout(100)};
  try{
    watch();await p.goto(url);await p.waitForSelector('header');
    await p.evaluate(()=>navigator.serviceWorker.ready);await p.waitForFunction(()=>navigator.serviceWorker.controller);
    await ctx.setOffline(true);
    const initial=await db();assert.equal(await p.locator('.memory').count(),4);
    await click('slot:2');await pick('cell2-pp',4);await pick('cell2-aperture',40);
    assert.equal((await db()).drafts[2].over.pp,4);assert.deepEqual((await db()).drafts[1],initial.drafts[1]);
    await click('advanced');await pick('grid2-p3_10',-3);await click('axis:bank');
    assert.equal(await p.inputValue('#grid2-p3_10'),'-3');
    await p.keyboard.press('Meta+z');await wait();assert.equal(await p.inputValue('#grid2-p3_10'),'1');
    await click('redo');await click('gridCopy');await checked('dest',1);await checked('dest',4);await checked('params',10);
    await accept();await accept();
    assert.equal((await db()).drafts[1].over.p3_10,-3);
    await click('undo');assert.deepEqual((await db()).drafts[1],initial.drafts[1]);
    await click('page:home');await click('saveSet');await p.fill('#setname','Training pair');await accept();
    assert.equal((await db()).sets.length,2);
    await click('load');await p.locator('#modal button[data-a^="load:"]').first().click();await pick('map1',2);await pick('map2',1);
    await accept();await accept();assert.equal((await db()).drafts[1].rid,initial.drafts[2].rid);
    await click('undo');await click('pair');await pick('pairA',3);await pick('pairS',4);await accept();await accept();
    assert.equal((await db()).drafts[4].over.mode,3);await click('undo');
    await click('page:library');await click('filter:Starters');await click('take:2');
    assert.equal((await db()).revisions.length,5);
    await click('new');await p.fill('#meta-name','Test family');await p.keyboard.press('Tab');await wait();
    await click('tab:Color');await pick('studio-ab1',3);await click('saveStudio');
    const saved=(await db()).revisions.at(-1);assert.equal(saved.name,'Test family');assert.equal(saved.settings.ab1,3);
    await click('edit:'+saved.id);await pick('studio-mode',3);await click('saveStudio');
    assert.equal((await db()).revisions.at(-1).number,2);
    await click('page:trials');await click('newTrial');await accept();await pick('trial-gm1',2);
    await click('stageTrials');await pick('choose1',3);await accept();await accept();
    assert.equal((await db()).drafts[3].over.gm1,2);await click('undo');
    await click('connect');await accept();await click('compare:2');await click('allFields');
    assert.ok(await p.locator('main tbody tr').count()>350);
    assert.match(await p.locator('main tbody tr').filter({hasText:'Auto ISO maximum'}).first().innerText(),/Proposed change/);await click('compare:2');
    await click('slot:2');await pick('cell2-pp',1);
    await click('review');for(const n of [1,2,4])await checked('targets',n);
    await pick('fault',2);await accept();await checked('confirm',1);await accept();
    await p.waitForSelector(action('recover'));
    const broken=await db();assert.equal(broken.recovery.status[2],'Attempted · unverified');
    assert.equal(broken.card[4],initial.card[4]);
    await ctx.close();
    ctx=await launch();p=ctx.pages()[0];watch();await ctx.setOffline(true);
    await p.goto(url);await p.waitForSelector(action('recover'));
    assert.deepEqual((await db()).card,broken.card);assert.match(await p.locator('main').innerText(),/Historical scan/);
    await click('recover');await click('replay');await checked('confirm',1);await accept();
    assert.equal((await db()).recovery,null);await click('close');
    await click('page:backups');await click('restore:'+broken.backups[0].id);await checked('targets',2);await accept();await checked('confirm',1);await accept();await click('close');
    assert.equal((await db()).card[2],initial.card[2]);
    assert.match(await p.innerText('main'),/Restore · M2 verified/);
    assert.match(await p.innerText('main'),/Attempted · unverified/);
    const dl=p.waitForEvent('download');await click('export');const file=await dl;
    const data=fs.readFileSync(await file.path());assert.ok(data.length>4608*12);
    await click('import');await p.setInputFiles('#bundle',{name:'transfer.json',mimeType:'application/json',buffer:data});
    await accept();await pick('mergeType','replace');await accept();await accept();
    assert.equal((await db()).safety.length,1);
    await click('workspace');await accept();assert.equal(await p.locator('.empty').count(),4);
    await p.reload();await p.waitForSelector('.empty');
    for(const width of [390,720,1024,1440]){
      await p.setViewportSize({width,height:850});
      assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
    }
    assert.deepEqual(errors,[]);
    console.log('Chrome workflows passed including offline restart, interruption, export and replacement');
  }catch(e){
    console.error(step,e.message.slice(0,500),errors,await p.locator('.warn').allTextContents());
    console.error((await p.locator('body').innerText()).slice(-700));process.exitCode=1;
  }finally{
    await ctx.close();server.close();fs.rmSync(root,{recursive:true,force:true});
  }
})();
