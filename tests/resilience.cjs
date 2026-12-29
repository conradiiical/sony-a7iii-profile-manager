const assert=require('node:assert/strict'),{chromium}=require('playwright'),fs=require('node:fs');
const preview=require('../tools/preview.cjs');
(async()=>{
  const requests=[],fail=new Set(),updates={},server=await preview(0,requests,fail,updates);
  const url='http://127.0.0.1:'+server.address().port+'/',browser=await chromium.launch({channel:'chrome'});
  const ctx=await browser.newContext(),p=await ctx.newPage(),errors=[];
  ctx.on('request',r=>{if(!r.url().startsWith(url)||r.method()!=='GET')errors.push(r.url())});
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(5500);
  async function ready(page){
    await page.goto(url);
    await page.waitForFunction(()=>document.querySelector('#cache')?.textContent.includes('Offline ready'));
  }
  const act=(page,a)=>page.locator('[data-a="'+a+'"]').first().click();
  const wait=async()=>{await p.waitForTimeout(90);await p.waitForFunction(()=>document.querySelector('#status').textContent.includes('Saved locally'))};
  try{
    await ready(p);
    await p.evaluate(()=>{
      const original=IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put=function(...args){
        IDBObjectStore.prototype.put=original;
        this.transaction.abort();
      };
    });
    await p.selectOption('#cell1-aperture','56');
    await p.waitForSelector('[data-a="retry"]');
    assert.equal(await p.inputValue('#cell1-aperture'),'56');
    await act(p,'retry');await wait();
    const other=await ctx.newPage();await ready(other);
    assert.equal(await other.inputValue('#cell1-aperture'),'56');
    await p.selectOption('#cell1-aperture','63');await wait();
    await other.selectOption('#cell1-aperture','50');await other.waitForSelector('[data-a="retry"]');
    assert.equal(await other.inputValue('#cell1-aperture'),'50');await other.close({runBeforeUnload:false});
    await ready(p);assert.equal(await p.inputValue('#cell1-aperture'),'63');
    await act(p,'page:settings');await p.fill('#name3','LocalMarker private <b>');await p.keyboard.press('Tab');await wait();await act(p,'confirm');
    await act(p,'page:home');await act(p,'slot:3');
    assert.match(await p.locator('.selected').innerText(),/LocalMarker private <b>/);
    assert.ok(!requests.some(x=>x.includes('Marker')));
    for(const w of [390,760,1024,1440]){
      await p.setViewportSize({width:w,height:840});
      await p.evaluate(()=>document.documentElement.style.fontSize='20px');
      assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth),'Overflow '+w);
    }
    await ready(p);await act(p,'advanced');
    const values={};
    for(let m=1;m<=4;m++){
      await p.selectOption('#gridSlot',String(m));
      await p.waitForSelector('#grid'+m+'-p10_24',{state:'attached'});
      Object.assign(values,await p.evaluate(()=>Object.fromEntries([...document.querySelectorAll('.matrix select')].map(e=>[e.id,e.value]))));
    }
    assert.equal(Object.keys(values).length,1000);await act(p,'axis:bank');
    for(let b=1;b<=10;b++){
      await p.selectOption('#inspect',String(b));
      await p.waitForSelector('#grid4-p'+b+'_24',{state:'attached'});
      const cells=await p.evaluate(()=>[...document.querySelectorAll('.matrix select')].map(e=>[e.id,e.value]));
      assert.equal(cells.length,100);
      for(const [k,v] of cells)assert.equal(v,values[k]);
    }
    // Deliberately serve a broken update on an isolated test server.
    const sw=fs.readFileSync(__dirname+'/../dist/sw.js','utf8');
    updates['sw.js']=sw.replace(/a7iii-[\da-f]+/,'a7iii-update1');
    fail.add('app.js');
    const result=await p.evaluate(async()=>{
      const reg=await navigator.serviceWorker.ready;
      return new Promise((resolve,reject)=>{
        reg.onupdatefound=()=>{
          const worker=reg.installing;
          worker.onstatechange=()=>{if(['redundant','installed'].includes(worker.state))resolve(worker.state)};
        };
        reg.update().catch(reject);
      });
    });
    assert.equal(result,'redundant');
    await ctx.setOffline(true);await ready(p);assert.equal(await p.inputValue('#cell1-aperture'),'63');
    fail.clear();await ctx.setOffline(false);
    updates['sw.js']=sw.replace(/a7iii-[\da-f]+/,'a7iii-update2');
    await p.evaluate(async()=>{
      const reg=await navigator.serviceWorker.ready;await reg.update();
      if(reg.waiting)return;
      await new Promise(resolve=>{const next=reg.installing;next.onstatechange=()=>{if(next.state==='installed')resolve()}});
    });
    await p.waitForSelector('#update:visible');await p.close();
    const q=await ctx.newPage();await ready(q);
    assert.equal(await q.inputValue('#cell1-aperture'),'63');
    await q.evaluate(async()=>{
      for(const key of await caches.keys())await (await caches.open(key)).delete(new URL('style.css',location.href));
    });
    await ready(q);
    assert.ok(await q.evaluate(async()=>!!await caches.match(new URL('style.css',location.href))));
    assert.deepEqual(errors,[]);
    console.log('Failed saves, retry, stale tab, 1000 grid values, larger type, interrupted and successful updates, cache repair passed');
  }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
