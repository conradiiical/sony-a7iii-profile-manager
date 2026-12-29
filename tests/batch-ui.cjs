'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const build=require('../tools/build-manager.cjs'),preview=require('../tools/preview.cjs'),M=require('../app/media');
for(const args of [[],[false,true],[true,true],[false,false,true]]){
  assert.doesNotMatch(build(...args).assets['app.js'],/\.\/batch|\.\/destination|batchStep|batch-1|showOpenFilePicker/);
}
const {assets}=build(false,false,false,true);
assert.doesNotMatch(assets['app.js'],/showDirectoryPicker\(|showOpenFilePicker|serviceWorker\.register|removeEntry|\.move\(/);
assert.throws(()=>build(false,true,false,true));
assert.throws(()=>build(false,false,true,true));
(async()=>{
  const server=await preview(0,[],new Set(),assets),url='http://127.0.0.1:'+server.address().port+'/';
  const browser=await chromium.launch({channel:'chrome'}),errors=[];
  const ctx=await browser.newContext({viewport:{width:1440,height:960},serviceWorkers:'block'});
  ctx.on('request',r=>{if(!r.url().startsWith(url)||r.method()!=='GET')errors.push(r.url())});
  ctx.on('page',p=>{
    p.setDefaultTimeout(9000);
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(['warning','error'].includes(m.type()))errors.push(m.text())});
  });
  await ctx.addInitScript(()=>{window.showDirectoryPicker=window.showOpenFilePicker=()=>{throw Error('Native picker')}});
  let p=await ctx.newPage();
  const act=a=>p.locator('[data-a="'+a+'"]').first().click();
  const expect=re=>p.locator('dialog[open]').filter({hasText:re}).waitFor();
  const step=t=>p.locator('dialog [data-a="confirm"]').filter({hasText:t}).click();
  const check=(k,n=1)=>p.locator('dialog input[name="'+k+'"][value="'+n+'"]').check();
  const fault=s=>p.evaluate(s=>sessionStorage.fault=s,s);
  const trace=()=>p.evaluate(()=>sessionStorage.trace||'');
  const connect=async()=>{await act('pickSource');await p.locator('.location').waitFor()};
  const capture=async name=>{
    if(process.env.BATCH_CAPTURE)await p.screenshot({path:process.env.BATCH_CAPTURE+'/batch-'+name+'.png'});
  };
  const files=async()=>p.evaluate(async names=>{
    let d=await navigator.storage.getDirectory();
    for(const k of names.path)d=await d.getDirectoryHandle(k);
    return Promise.all(names.files.map(async f=>[...new Uint8Array(await (await (await d.getFileHandle(f)).getFile()).arrayBuffer())]));
  },{path:M.path,files:M.slots.map(M.filename)});
  // Independent of the writer and its model of the card. Read the entire generated tree.
  const controls=seed=>p.evaluate(async({seed,path,files})=>{
    const root=await navigator.storage.getDirectory();
    let dir=root;
    for(const part of path)dir=await dir.getDirectoryHandle(part);
    if(seed){
      const other=await root.getDirectoryHandle('Other',{create:true});
      const media=await root.getDirectoryHandle('DCIM',{create:true});
      for(const [parent,name] of [[media,'test.JPG'],[other,files[0]],[dir,'notes.txt'],
        [dir,'._'+files[3]],[dir,files[1]+'.crswap'],[dir,'extra.DAT']]){
        const h=await parent.getFileHandle(name,{create:true}),stream=await h.createWritable();
        await stream.write(Uint8Array.of(255,216,255,224,0,1,2,3,4));await stream.close();
      }
    }
    const snapshot=[];
    async function walk(d,prefix){
      for await(const [name,h] of d.entries()){
        if(!prefix&&name==='Vault')continue;
        if(h.kind==='directory')await walk(h,prefix+name+'/');
        else if(prefix!==path.join('/')+'/'||!files.includes(name)){
          const f=await h.getFile();
          snapshot.push([prefix+name,f.lastModified,...new Uint8Array(await f.arrayBuffer())]);
        }
      }
    }
    await walk(root,'');return snapshot.sort();
  },{seed,path:M.path,files:M.slots.map(M.filename)});
  const approve=async(ns,kind='Write')=>{
    for(const n of ns){
      await step('Select '+M.filename(n));
      await step('Allow M'+n+' only');
    }
    const title=kind+' '+ns.map(n=>'M'+n).join(', ');
    await expect(title);
    assert.ok(await p.locator('dialog [data-a="confirm"]').isDisabled());
    await check('approved');await capture(kind+ns.join(''));
    await step(title);
  };
  try{
    await p.goto(url);
    await p.getByText('Round A · Browser files only').waitFor();
    await act('page:backups');await act('folderPick');await step('Enable backup');
    await p.locator('.folderFile').waitFor();await act('page:home');
    await connect();
    const neighbors=await controls(true);assert.equal(neighbors.length,6);
    const before=await files(),expected=structuredClone(before);
    for(const n of [1,2,4]){
      await act('readColumn:'+n);await p.selectOption('#cell'+n+'-gm1','2');
      const b=Uint8Array.from(before[n-1]);b[439]=2;expected[n-1]=[...M.seal(b)];
    }
    const review=async()=>{
      await act('cardReview:1');await check('destinations',2);await check('destinations',4);
      await step('Prepare review');await expect('Select CAMPRO01.DAT');
    };
    await review();await capture('review');await step('Select CAMPRO01.DAT');await step('Allow M1 only');
    await expect('Select CAMPRO02.DAT');await p.keyboard.press('Escape');
    await p.locator('dialog[open]').waitFor({state:'hidden'});
    assert.equal(await trace(),'pick1 grant1 ');assert.deepEqual(await files(),before);
    await review();await fault('hang2');await approve([1,2,4]);
    await p.waitForFunction(()=>sessionStorage.trace.includes('halt2'));
    assert.deepEqual(await files(),[expected[0],expected[1],before[2],before[3]]);
    assert.deepEqual(await controls(),neighbors);
    await p.close();p=await ctx.newPage();await p.goto(url);
    await connect();await act('batchRecovery');await expect('Matches plan');
    await capture('recovery');
    const recovery=await p.innerText('dialog');
    for(const s of ['Readback verified','Attempted · unverified','Unselected','Not attempted','remaining changes · M4'])assert.ok(recovery.includes(s),s);
    assert.equal(await trace(),'');
    await check('resolution','remaining');await step('Continue');await approve([4]);
    await expect('Readback verified');assert.deepEqual(await files(),expected);
    assert.equal(await trace(),'pick4 grant4 open4 close4 ');
    await act('close');await connect();await act('page:backups');
    await p.locator('[data-a^="cardRestore:"]').last().click();
    for(const n of M.slots)await check('destinations',n);
    await step('Prepare review');await approve([1,2,4],'Restore');
    await expect('Readback verified');assert.deepEqual(await files(),before);
    assert.ok(!(await trace()).includes('grant3'));
    await capture('complete');
    assert.deepEqual(await controls(),neighbors);
    await act('close');await act('page:home');
    for(const scenario of ['wrong','deny2','full1']){
      await connect();await fault(scenario);await review();
      if(scenario==='full1')await approve([1,2,4]);
      else{
        await step('Select CAMPRO01.DAT');
        if(scenario==='deny2'){
          await step('Allow M1 only');await step('Select CAMPRO02.DAT');await step('Allow M2 only');
        }
      }
      await expect('Operation stopped');
      assert.deepEqual(await files(),before);assert.deepEqual(await controls(),neighbors);
      await act('close');
    }
    assert.match(await trace(),/open1 abort1 $/);
    await fault('');await connect();await act('batchRecovery');await expect('Keep the current files');
    await check('resolution','keep');await step('Continue');await step('Keep files');await expect('Recovery closed');
    await act('close');await connect();
    await act('readColumn:3');await p.selectOption('#cell3-gm1','2');
    const b=Uint8Array.from(before[2]);b[439]=2;expected[2]=[...M.seal(b)];
    await act('cardReview:1');
    for(const n of [2,3,4])await check('destinations',n);
    await step('Prepare review');await approve(M.slots);
    await expect('Readback verified');assert.deepEqual(await files(),expected);
    assert.deepEqual(await controls(),neighbors);
    await capture('four');
    assert.deepEqual(errors,[]);
    console.log('Round A Chrome passed · cancel, interrupted close, fresh tab, scoped retry, verified restore, skipped M3, denial, full drive, keep, four slots, six unchanged controls, no native access');
  }catch(e){
    console.error(errors,await trace(),(await p.innerText('dialog').catch(()=>'' )).slice(0,470),await p.locator('#notice').textContent());
    throw e;
  }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
