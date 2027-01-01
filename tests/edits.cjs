const {chromium}=require('playwright'),assert=require('node:assert/strict'),preview=require('./extended-preview.cjs');
(async()=>{
  const server=await preview(),url='http://127.0.0.1:'+server.address().port+'/',browser=await chromium.launch({channel:'chrome'});
  const p=await browser.newPage(),errors=[];
  p.setDefaultTimeout(4500);p.on('pageerror',e=>errors.push(e.message));
  const wait=async()=>{await p.waitForTimeout(80);await p.waitForFunction(()=>document.querySelector('#status').dataset.ready==='true')};
  const act=async a=>{await p.locator('[data-a="'+a+'"]').first().click();await wait()};
  const pick=async(k,v)=>{await p.selectOption('#'+k,String(v));await wait()};
  const check=async(name,v)=>p.check('dialog input[name="'+name+'"][value="'+v+'"]');
  const db=()=>p.evaluate(()=>new Promise(resolve=>{
    const r=indexedDB.open('studio-demo');r.onsuccess=()=>{const q=r.result.transaction('local').objectStore('local').get('workspace');q.onsuccess=()=>{resolve(q.result);r.result.close()}};
  }));
  try{
    await p.goto(url);await p.waitForSelector('#cell1-mode');
    const original=await db();
    await act('collapse');await act('collapse');
    await pick('cell1-pp',0);await pick('cell1-format',0);
    await pick('cell1-effect',2);await pick('cell1-format',2);
    await act('exception:1');await act('close');assert.equal((await db()).drafts[1].exception,false);
    await act('exception:1');await act('confirm');assert.equal(await p.inputValue('#cell1-format'),'0');
    await p.reload();await p.waitForSelector('#cell1-format');
    assert.equal(await p.inputValue('#cell1-format'),'0');
    await pick('cell1-effect',0);await act('close');assert.equal(await p.inputValue('#cell1-effect'),'2');
    await pick('cell1-effect',0);await act('confirm');
    assert.equal(await p.inputValue('#cell1-format'),'2');
    await act('menu:1');await act('resetAll');await act('confirm');
    assert.deepEqual((await db()).drafts[1],original.drafts[1]);
    await pick('cell1-focus',2);await act('expand:0');await pick('cell1-high',35);
    await pick('assign1',original.drafts[2].rid);await pick('pick1focus','keep');await act('close');
    assert.equal((await db()).drafts[1].rid,original.drafts[1].rid);
    await pick('assign1',original.drafts[2].rid);await pick('pick1focus','keep');await act('confirm');
    assert.deepEqual((await db()).drafts[1].over,{focus:2});
    await act('page:library');await act('edit:'+original.drafts[2].rid);await pick('studio-focus',4);await act('saveStudio');
    await act('page:home');await act('upgrade:1');await check('positions',2);await act('confirm');
    assert.ok(await p.locator('dialog [data-a="confirm"]').isDisabled());
    await pick('pick1focus','keep');await act('confirm');
    const next=await db();
    assert.equal(next.drafts[1].rid,next.drafts[2].rid);assert.deepEqual(next.drafts[1].over,{focus:2});
    assert.equal(next.drafts[2].over.focus,undefined);
    await act('menu:1');await act('copyGroups');await pick('source',original.drafts[1].rid);
    await check('groups','Image quality');await check('groups','Picture Profile');await act('confirm');
    assert.match(await p.locator('dialog').innerText(),/Unavailable/);
    await act('confirm');assert.equal((await db()).drafts[1].over.pp,2);
    await act('undo');await pick('cell1-pp',4);await act('connect');await act('confirm');
    await act('review');await check('targets',1);await act('confirm');
    assert.match(await p.locator('dialog').innerText(),/Include PP4/);assert.match(await p.locator('dialog').innerText(),/Set Aperture f\/5.6 on camera/);await act('close');
    assert.deepEqual((await db()).card,original.card);
    await act('slot:3');await act('compare:3');await act('importSlot');await act('confirm');
    assert.equal((await db()).revisions.at(-1).name,'Training M3');
    await act('disconnect');
    for(let diagnostic=1;diagnostic<=3;diagnostic++){
      await act('connect');await pick('diagnostic',diagnostic);await act('confirm');
      assert.ok(await p.locator('[data-a="review"]').isDisabled());
      assert.equal((await p.locator('main').innerText()).includes('Select Media'),diagnostic===1);
      await act('disconnect');
    }
    await act('page:help');await act('page:sets');
    assert.deepEqual(errors,[]);
    console.log('JPEG exception, cancellation, format return, override reset, selective reassignment, competing revision, group copy, manual aperture reminder and scan import passed');
  }catch(e){console.error(e.message,errors,(await p.locator('body').innerText()).slice(-420));process.exitCode=1}
  finally{await browser.close();server.close()}
})();
