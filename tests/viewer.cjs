const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const synthetic=require('./decoder.cjs');
const url=require('node:url').pathToFileURL(require('node:path').resolve(__dirname,'../viewer.html')).href;
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const p=await browser.newPage();
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('request',r=>{if(r.url()!==url)errors.push(r.url())});
    p.on('download',()=>errors.push('download'));
    await p.goto(url);
    const files=[1,2,3,4].map(i=>({name:'CAMPRO0'+i+'.DAT',mimeType:'application/octet-stream',buffer:synthetic(i)}));
    await p.setInputFiles('#input',files);
    await p.waitForSelector('#r379',{timeout:4000});
    assert.match(await p.innerText('#head'),/Auto · 0 \/ 0/);
    assert.match(await p.innerText('#head'),/Daylight · 0 \/ 0/);
    await p.selectOption('#filter','diff');
    assert.ok(await p.locator('.changed').count());
    await p.click('#next');
    await p.check('#raw');
    await p.check('#factory');
    await p.selectOption('#filter','all');
    await p.fill('#query','Gamma');
    assert.ok(await p.locator('.factory-value').count());
    await p.setInputFiles('#input',files[3]);
    await p.waitForFunction(()=>document.querySelectorAll('#head select').length===1);
    await p.setInputFiles('#input',[files[1],files[1]]);
    await p.waitForSelector('#msg:not(:empty)');
    assert.deepEqual(errors,[]);
    console.log('Offline viewer passed with no external requests.');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
