'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),preview=require('../tools/preview.cjs');
const fixture=require('./catalog-fixture.cjs'),S=require('../app/storage');
(async()=>{
  const cardsMode=process.argv.includes('--cards');
  const assets=cardsMode?require('../tools/build-manager.cjs').personal(await require('./setup.cjs').inputs()).assets:{};
  const {w}=await fixture(),server=await preview(cardsMode?47832:0,[],new Set(),assets),browser=await chromium.launch({channel:'chrome'});
  const ctx=await browser.newContext({viewport:{width:1440,height:920}}),p=await ctx.newPage(),errors=[];
  p.setDefaultTimeout(3800);
  const l=s=>p.locator(s),click=a=>l('[data-a="'+a+'"]').first().click(),cat=a=>click('cat:'+a);
  const shot=async label=>{if(process.env.LIB_QA)await p.screenshot({path:process.env.LIB_QA+'/'+label+'.png'})};
  const store=async next=>p.evaluate(next=>new Promise((ok,no)=>{
    const q=indexedDB.open('studio-personal');q.onerror=no;q.onsuccess=()=>{
      const db=q.result,t=db.transaction('local',next?'readwrite':'readonly'),s=t.objectStore('local');
      const req=next?s.put(next,'workspace'):s.get('workspace');t.oncomplete=()=>{ok(req.result);db.close()};t.onabort=no;
    };
  }),next);
  p.on('pageerror',e=>errors.push(e.message));
  try{
    await p.addInitScript(()=>{window.picks=0;window.showDirectoryPicker=window.showOpenFilePicker=()=>{window.picks++;throw Error('unexpected picker')}});
    await p.goto('http://127.0.0.1:'+server.address().port+'/');
    await p.waitForFunction(()=>navigator.serviceWorker.controller);
    await ctx.setOffline(true);await click('page:catalog');await l('.libWelcome').waitFor();await shot('empty');
    if(cardsMode){
      const big=await fixture(true);big.w.cards=big.cards;
      big.w.sets[0].name='A '.repeat(65)+'<img src=bad>';
      await store(big.w);await p.reload();await l('[data-a="page:catalog"]').waitFor();
      const stats=await p.evaluate(()=>{
        const click=a=>document.querySelector('[data-a="'+a+'"]').click();
        const tick=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
        return (async()=>{
          let t=performance.now();click('page:catalog');await tick();const open=performance.now()-t;
          t=performance.now();document.querySelector('.libTwist').click();await tick();const expand=performance.now()-t;
          const times=[];
          for(const term of ['portrait 45','PP10','travel','family','portrait','PP2','']){
            const input=document.querySelector('#libQuery');
            t=performance.now();input.value=term;input.dispatchEvent(new Event('input',{bubbles:true}));await tick();
            times.push(Math.round(performance.now()-t));
          }
          return {open:Math.round(open),expand:Math.round(expand),search:times,median:[...times].sort((a,b)=>a-b)[3]};
        })();
      });
      console.log('Large workspace, Chrome milliseconds',JSON.stringify(stats));
      const card='card/'+big.cards.active;
      await p.selectOption('#libType','card');await cat('select:'+card);await shot('card');
      await cat('snapshot:'+card);await l('#modal').getByText('Last verified settings').waitFor();await click('close');
      await cat('select:card/'+big.cards.items[1].id);assert.match(await l('.libPane').innerText(),/unavailable/);
      await p.selectOption('#libType','style');await l('.libPick').getByText('Test daylight').click();
      await l('[popovertarget="libMenu"]').click();await l('#libMenu').getByText('Create a copy').click();
      await l('#libName').fill('Custom daylight');await click('confirm');await l('#modal').waitFor({state:'hidden'});
      const full=await store();assert.equal((await S.archive(full)).payload.version,11);
      assert.equal(full.catalog.recipes[0].settings.ab1,3);
      assert.deepEqual(full.drafts,big.w.drafts);
      await p.selectOption('#libType','card');await cat('select:'+card);await cat('open:'+card);
      await l('#modal').getByText('Advanced card manager').waitFor();
      assert.equal(await p.evaluate(()=>window.picks),0);assert.deepEqual(errors,[]);
      console.log('Offline synthetic pack copy, linked and missing card evidence, management handoff and zero picker calls passed.');
      return;
    }
    await cat('starters');await cat('select:starter/0');await cat('open:starter/0');
    await l('#libName').fill('From starter');await click('confirm');await l('#modal').waitFor({state:'hidden'});
    assert.equal((await store()).revisions.at(-1).name,'From starter');
    await store(w);await p.reload();await click('page:catalog');await l('.libPage').waitFor();
    const before=await store(),family='set/'+w.sets[0].id;
    await cat('toggle:'+family);await cat('select:'+family+'/m1');
    await l('.libPane').getByText(/Using v3/).waitFor();await shot('list');
    const query=l('#libQuery');
    await query.fill('Vintage Warm');await p.selectOption('#libType','bank');
    const ids=()=>l('.libPick').evaluateAll(els=>els.map(el=>el.dataset.a));
    const list=await ids();assert.equal(list.length,3);
    await cat('view:grid');assert.deepEqual(await ids(),list);
    await cat('reset');await shot('grid');
    for(const width of [1100,1180,1280,1440,1680]){
      await p.setViewportSize({width,height:900});
      for(const view of ['grid','list']){
        await cat('view:'+view);
        await cat('select:'+family);
        assert.equal(await p.evaluate(()=>document.body.scrollWidth>innerWidth),false);
        await shot(view+width);
        await click('collapse');await shot(view+width+'-compact');await click('collapse');
        await p.keyboard.press('Escape');await l('.libPane').waitFor({state:'detached'});
      }
    }
    assert.deepEqual((await S.archive(await store())).payload,(await S.archive(before)).payload);
    console.log('Offline List, Grid, filters, inspector, slot versions and five desktop widths passed.');
    const menu=async a=>{await l('[popovertarget="libMenu"]').click();await cat(a)};
    const confirm=async()=>{await click('confirm');await l('#modal').waitFor({state:'hidden'})};
    const save=async name=>{await l('#libName').fill(name);await confirm()};
    const travel='set/'+w.sets[1].id;
    await cat('select:'+travel);await cat('star:'+travel);
    await menu('copy:'+travel);await save('Independent');
    const copied=await store();
    assert.deepEqual(copied.sets.at(-1).drafts,w.sets[1].drafts);
    assert.deepEqual(copied.drafts,w.drafts);assert.deepEqual(copied.working,w.working);
    await menu('rename:'+travel);await save('Travel II');
    await menu('archive:'+travel);await menu('restore:'+travel);
    assert.deepEqual((await store()).working,w.working);
    await cat('open:'+travel);await l('#modal').getByText('Cancel',{exact:true}).click();
    assert.deepEqual((await store()).drafts,w.drafts);
    await cat('open:'+travel);await confirm();await l('.libPage').waitFor({state:'detached'});
    const opened=await store();
    assert.deepEqual(opened.drafts,{...w.drafts,...w.sets[1].drafts});
    await click('undo');await click('redo');await click('undo');await click('page:catalog');
    assert.deepEqual((await store()).drafts,w.drafts);
    await cat('tab:favorites');await cat('select:'+travel);await cat('tab:recent');await cat('select:'+travel);
    await cat('tab:all');await p.selectOption('#libType','pp');
    const indoor='pp/'+w.packages[1].family;
    await cat('select:'+indoor);await cat('inspect:'+indoor+'/pp10');
    assert.equal(await l('.libPane > section .libFact').count(),25);
    await cat('back');await menu('color:'+indoor);await l('.saveColors input').last().check();await confirm();
    await cat('inspect:'+indoor+'/pp10');await cat('open:'+indoor+'/pp10');
    await l('#ppname10').waitFor();assert.equal(await l('#ppname10').inputValue(),'After dark');
    await click('page:catalog');await cat('reset');
    await cat('select:'+family);await cat('inspect:'+family+'/m1');await cat('inspect:rev/'+w.revisions[2].id);
    await cat('open:rev/'+w.revisions[2].id);await p.selectOption('#libTarget','4');await confirm();
    await click('page:catalog');assert.equal((await store()).drafts[4].rid,w.revisions[2].id);
    const target=await store();
    target.drafts[2].over={pp:0,effect:0,style:1,box:255,wb:1,ab1:0.5,gm1:-0.25,dr:0};
    await store(target);await p.reload();await click('page:catalog');await p.selectOption('#libType','work');
    await cat('select:work/current');await cat('inspect:work/current/m2');await menu('capture:work/current/m2');
    await save('My <look>');const custom=(await store()).catalog.recipes[0];
    assert.equal(custom.settings.gm1,-0.25);
    await p.reload();await click('page:catalog');await p.selectOption('#libType','style');
    const style='style/'+custom.id;
    await cat('select:'+style);await menu('archive:'+style);await menu('restore:'+style);
    await cat('open:'+style);await p.selectOption('#libTarget','1');await click('confirm');await shot('apply');await confirm();
    await click('page:catalog');assert.equal((await store()).drafts[1].over.gm1,-0.25);
    await click('undo');await cat('reset');assert.deepEqual((await store()).drafts,target.drafts);
    console.log('Copy, archive, restore, rename, color, pinned assignment, cancel, partial load, PP10, custom look, favorites, recent, undo and reload passed.');
    await p.selectOption('#libType','set');await query.fill('not in library');await l('.libWelcome').getByText('No matching items').waitFor();
    await query.fill('Travel II');await l('.libPick').first().focus();await p.keyboard.press('Enter');
    await l('#libTitle').waitFor();await p.keyboard.press('Escape');
    await l('.libPane').waitFor({state:'detached'});
    // The active look is part of one draft. Previewing another set is not an edit.
    await cat('reset');await cat('view:grid');await cat('category:looks');
    assert.equal(await l('.libGroup').count(),1);
    await l('.libGroup').getByText('Picture Profile sets',{exact:true}).waitFor();
    await l('.libGroup').getByText('Creative Style recipes',{exact:true}).waitFor();
    await shot('looks-grid');
    await cat('category:profile');await l('.libGroup').getByText('Templates',{exact:true}).waitFor();
    await l('.libGroup').getByText('My setups',{exact:true}).waitFor();
    await cat('category:card');await l('.libBackups').click();await l('.libPage').waitFor({state:'detached'});
    await click('page:home');
    const start=await store();
    assert.equal(await l('.lookChoice').count(),4);
    const tops=await l('.lookChoice').evaluateAll(nodes=>nodes.map(node=>node.getBoundingClientRect().top));
    assert.ok(Math.max(...tops)-Math.min(...tops)<1);
    await click('look:1');await l('#lookSet1').selectOption(w.packages[0].id);
    await l('#looks1 [data-a="chooseBank:1:3"]').waitFor();
    await p.keyboard.press('Escape');
    assert.deepEqual((await store()).drafts,start.drafts);
    await click('look:1');await l('#lookSet1').selectOption(w.packages[0].id);
    await click('chooseBank:1:3');await l('#cell1-pp').filter({hasText:'PP3'}).waitFor();
    await p.waitForFunction(()=>document.querySelector('#cell1-pp').value==='3');
    const picked=await store();
    assert.equal(picked.drafts[1].bundle.id,w.packages[0].id);
    assert.equal(picked.drafts[1].over.iso,start.drafts[1].over.iso);
    for(const n of [2,3,4])assert.deepEqual(picked.drafts[n],start.drafts[n]);
    assert.deepEqual(picked.sets,start.sets);assert.deepEqual(picked.packages,start.packages);
    await click('undo');await click('look:1');await click('lookTab:1:style');
    await click('customLook:1:'+custom.id);
    await l('.m1 .lookChoice').filter({hasText:custom.name}).waitFor();
    assert.equal((await store()).drafts[1].over.gm1,-0.25);
    await p.reload();await l('.m1 .lookChoice').filter({hasText:custom.name}).waitFor();
    await click('look:1');await shot('memory-looks');
    await click('browseLooks');await l('.libGroup').getByText(custom.name,{exact:true}).waitFor();
    await cat('select:'+style);await l('.libPane').getByText(/Same settings/).first().waitFor();
    await click('page:home');await click('undo');
    assert.deepEqual((await store()).drafts,start.drafts);
    await l('#cell1-family').selectOption('1');
    await l('#cell1-record').waitFor();
    assert.equal(await l('#cell1-format').count(),0);
    await click('undo');await l('#cell1-format').waitFor();
    assert.deepEqual((await store()).drafts,start.drafts);await shot('video');
    console.log('Offline category navigation, provisional PP selection, exact single-slot changes, recipe reload, Undo and local video setup passed.');
    assert.deepEqual(errors,[]);assert.equal(await p.evaluate(()=>window.picks),0);
  }catch(e){console.error(errors,await l('#notice,#modal[open]').allInnerTexts());await shot('failure');throw e}
  finally{await browser.close();server.close()}
})();
