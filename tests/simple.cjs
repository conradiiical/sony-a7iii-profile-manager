'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),preview=require('../tools/preview.cjs');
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
    const r=indexedDB.open('studio-personal');r.onsuccess=()=>{const q=r.result.transaction('local').objectStore('local').get('workspace');q.onsuccess=()=>{resolve(q.result);r.result.close()}};
  }));
  const ok=()=>act('confirm'),selected=id=>p.innerText('#'+id+' option:checked');
  const tint=async(n,color)=>{await p.fill('#color'+n,color);await wait()};
  const confirmWrite=async()=>{await p.check('dialog input[name=confirm]');await ok();await p.waitForSelector('dialog:has-text("Simulated readback complete")');await act('close')};
  p.on('console',m=>{if(['warning','error'].includes(m.type()))errors.push(m.text())});
  try{
    await p.goto(url);await p.waitForFunction(()=>navigator.serviceWorker.controller);await ctx.setOffline(true);
    assert.equal(p.url(),url);assert.match(await p.title(),/Profile Manager/);
    assert.deepEqual(await p.locator('nav button').allTextContents(),['Memory Manager','Picture Profiles','Backups','Settings','Help']);
    assert.equal(await p.locator('.memory').count(),4);
    assert.equal(await p.locator('.memory svg,.art,[data-a^="menu:"],[data-a=saveSet],[data-a=pair],[data-a=advanced]').count(),0);
    // The arrow describes data flow relative to the card. Keep labels available to screen readers.
    for(const width of [1100,1440]){
      await p.setViewportSize({width,height:980});
      for(let n=1;n<=4;n++)for(const action of ['read','write']){
        const label=(action==='read'?'Read':'Write')+' M'+n;
        const button=p.getByRole('button',{name:label,exact:true});
        assert.equal(await button.getAttribute('data-a'),action+'Column:'+n);
        const svg=button.locator('svg[aria-hidden="true"]');
        assert.ok(await svg.isVisible(),label);
        const shape=await svg.locator('path').getAttribute('d');
        assert.ok(require('../app/art').icon(action+'Card').includes('d="'+shape+'"'),label);
        assert.ok(await button.evaluate(el=>el.scrollWidth<=el.clientWidth),label);
      }
    }
    await act('advancedAll');
    assert.equal(await p.locator('.sheet select[data-field*="_"][data-field^=p]').count(),0);
    assert.equal(await p.locator('#cell4-high').count(),1);
    await act('basic');await act('workspace');await ok();
    const initial=await db();assert.equal(await p.locator('.empty').count(),4);
    await act('newColumn:1');assert.equal(await p.inputValue('#cell1-format'),'0');
    await tint(1,'#ff8800');await pick('cell1-aperture',50);
    await pick('package1',initial.packages[0].id);await pick('cell1-pp',4);
    await act('storeColumn:1');await p.fill('#columnName','Sun <warm>');await ok();
    const r=(await db()).revisions[0];assert.equal(r.name,'Sun <warm>');
    assert.equal(await selected('assign1'),r.name);await pick('assign2',r.id);
    assert.equal(await p.inputValue('#color2'),'#ff8800');await tint(2,'#2377ab');
    assert.equal(await p.inputValue('#color1'),'#2377ab');
    await pick('cell1-ab1',3);await act('storeColumn:1');
    const next=(await db()).revisions[1];assert.equal(next.profile,r.profile);assert.equal(next.settings.ab1,3);
    assert.equal(await p.inputValue('#cell2-ab1'),'0');
    await pick('assign2',next.id);assert.equal(await p.inputValue('#cell2-ab1'),'3');
    await pick('cell2-ab1',-2);await act('newColumn:2');await act('close');assert.equal(await p.inputValue('#cell2-ab1'),'-2');
    await act('undo');assert.equal(await p.inputValue('#cell2-ab1'),'3');
    await act('page:packages');assert.equal(await p.locator('.packageGrid [data-field]').count(),250);
    await act('newPackage');await fill('packName','Weekend');await fill('ppname2','Warm light');
    await pick('package-p2_10',-3);await act('savePackage');
    const pkg=(await db()).packages.at(-1);
    await act('page:home');await pick('package2',pkg.id);
    assert.equal(await p.inputValue('#cell2-pp'),'4');await pick('cell2-pp',2);
    assert.match(await selected('cell2-pp'),/Warm light/);assert.equal(await p.inputValue('#cell2-ab1'),'3');
    await act('page:packages');await fill('ppname2','Amber');await act('savePackage');await act('page:home');
    assert.match(await selected('cell2-pp'),/Warm light/);
    await pick('package2',(await db()).packages.at(-1).id);assert.match(await selected('cell2-pp'),/Amber/);
    await p.reload();await p.waitForSelector('#cell1-pp');
    assert.equal(await p.inputValue('#color1'),'#2377ab');assert.match(await selected('cell2-pp'),/Amber/);
    assert.deepEqual((await db()).card,initial.card);
    await act('readColumn:4');assert.match(await selected('assign4'),/Unnamed/);
    await act('storeColumn:4');await p.fill('#columnName','Window');await ok();
    await act('readColumn:4');assert.equal(await selected('assign4'),'Window');
    await pick('cell4-ab1',3);await act('writeColumn:4');assert.match(await p.innerText('dialog'),/Untouched · M1, M2, M3/);
    await act('close');assert.deepEqual((await db()).card,initial.card);
    await act('writeColumn:4');await confirmWrite();
    const changed=await db();assert.notEqual(changed.card[4],initial.card[4]);
    for(const n of [1,2,3])assert.equal(changed.card[n],initial.card[n]);
    assert.equal(changed.backups.length,2);
    await act('readColumn:4');await ok();assert.match(await selected('assign4'),/Unnamed/);
    assert.equal(await p.inputValue('#cell4-ab1'),'3');
    await p.reload();await p.waitForSelector('#cell4-ab1');
    await act('page:backups');assert.match(await p.innerText('main'),/Backup created · no install/);
    await act('restore:'+changed.backups[1].id);await p.check('dialog input[name=targets][value="4"]');await ok();await confirmWrite();
    assert.deepEqual((await db()).card,initial.card);await act('page:home');
    await act('readColumn:4');await ok();assert.equal(await selected('assign4'),'Window');
    for(const n of [1,2,3]){
      await act('readColumn:'+n);
      if(await p.isVisible('dialog[open]'))await ok();
      assert.match(await selected('assign'+n),/Unnamed/);
      await pick('cell'+n+'-ab1',3);
      const prior=(await db()).card;
      await act('writeColumn:'+n);await confirmWrite();
      const after=(await db()).card;
      for(const k of [1,2,3,4])assert.equal(after[k]!==prior[k],n===k);
    }
    await act('page:backups');
    const download=p.waitForEvent('download');await act('export');const file=await download;
    await act('import');await p.setInputFiles('#bundle',{name:'desktop.json',mimeType:'application/json',buffer:require('node:fs').readFileSync(await file.path())});
    await ok();await pick('mergeType','replace');await ok();await ok();
    assert.match(await selected('assign1'),/Unnamed/);assert.equal(await p.inputValue('#cell1-ab1'),'3');
    await act('page:settings');await act('page:help');assert.match(await p.innerText('main'),/Create a profile/);
    assert.deepEqual(errors,[]);
    console.log('Simplified desktop UI passed · four columns, profile colors, all ten looks, offline persistence, match, cancel, four single-slot writes, M4 restore and export/import');
  }catch(e){
    console.error(step,e.stack.slice(0,520),errors,(await p.locator('#notice').innerText()).slice(0,140),(await p.locator('dialog').innerText()).slice(0,165));process.exitCode=1;
  }finally{await browser.close();server.close()}
})();
