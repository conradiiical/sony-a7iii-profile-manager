const assert=require('node:assert/strict'),{chromium}=require('playwright');
const preview=require('../tools/preview.cjs');
(async()=>{
  const requests=[],server=await preview(0,requests),url='http://127.0.0.1:'+server.address().port+'/';
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const ctx=await browser.newContext(),p=await ctx.newPage(),errors=[];
    console.log(browser.version());
    p.on('pageerror',e=>errors.push(e.message));
    ctx.on('request',r=>{if(!r.url().startsWith(url))errors.push(r.url())});
    await p.goto(url);
    await p.evaluate(()=>navigator.serviceWorker.ready);
    await p.waitForFunction(()=>navigator.serviceWorker.controller);
    await ctx.setOffline(true);
    await p.close();
    const again=await ctx.newPage();
    await again.goto(url);
    await again.waitForSelector('#app');
    assert.match(await again.locator('#app').innerText(),/Profile Manager|Memory Manager/);
    assert.deepEqual(errors,[]);
    assert.ok(requests.every(f=>/^\/(index\.html|app\.js|sw\.js|manifest\.webmanifest|icon\.svg|style\.css)?$/.test(f)));
    console.log('Offline shell pass',new Set(requests));
  }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
