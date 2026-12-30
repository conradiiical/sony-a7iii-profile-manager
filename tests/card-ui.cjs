'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const M=require('../app/media'),C=require('../app/settings'),S=require('../app/storage');
const preview=require('../tools/preview.cjs');
(async()=>{
  const server=await preview(),url='http://127.0.0.1:'+server.address().port+'/';
  const browser=await chromium.launch({channel:'chrome'}),ctx=await browser.newContext({viewport:{width:1440,height:960}});
  const errors=[],p=await ctx.newPage();
  p.setDefaultTimeout(5000);
  ctx.on('request',r=>{if(!r.url().startsWith(url)||r.method()!=='GET')errors.push(r.url())});
  p.on('pageerror',e=>errors.push(e.message));
  const button=a=>p.locator('[data-a="'+a+'"]').first();
  const act=async a=>button(a).click();
  const check=async pattern=>p.getByText(pattern).first().waitFor({state:'visible'});
  const mode=async name=>p.evaluate(name=>window.mode=name,name);
  const files=M.slots.map(n=>{
    const b=C.synthetic(n);b.fill(0,3900,3916);b[3820]=n;
    C.put(b,'p9_1',{p9_1:11});C.put(b,'p9_9',{p9_9:11});
    return [...M.seal(b)];
  });
  try{
    const changed=files.map((bytes,i)=>{
      const other=Uint8Array.from(bytes);other[409]=2;M.seal(other);M.original(other,i+1);
      assert.notDeepEqual([...other],bytes);
      return [...other];
    });
    await p.addInitScript(({files,training,changed})=>{
      localStorage.setItem('workspace','demo');
      window.mode='cancel';window.unsafe=[];
      const deny=()=>{unsafe.push('unexpected operation');throw Error('Forbidden')};
      window.showDirectoryPicker=async opts=>{
        if(opts.id==='a7iii-backups'&&opts.mode==='read')
          return (await navigator.storage.getDirectory()).getDirectoryHandle('Library',{create:true});
        if(opts.mode!=='read'||opts.id!=='sony-private')return deny();
        if(mode==='cancel')throw new DOMException('Cancelled','AbortError');
        const entries=files.map((b,i)=>({name:'CAMPRO0'+(i+1)+'.DAT',kind:'file',
          isSameEntry(f){return f===this},requestPermission:deny,createWritable:deny,
          getFile(){
            const bytes=mode==='training'?training[i]:mode==='edit'+(i+1)?changed[i]:b;
            if(mode==='gone')throw new DOMException('Missing','NotFoundError');
            return {name:this.name,size:bytes.length,arrayBuffer:()=>Uint8Array.from(bytes).buffer};
          }}));
        const dirs=[mode==='normal'?'private':'PRIVATE','SONY','SETTING','7M3N'].map((name,i)=>({kind:'directory',name,
          queryPermission:()=> 'prompt',requestPermission:deny,entries:deny,removeEntry:deny,resolve:async()=>null,
          getDirectoryHandle(k,o){if(o.create!==false||k!==dirs[i+1].name)return deny();return dirs[i+1]},
          getFileHandle(k,o){
            const file=entries.find(f=>f.name===k);
            if(o.create!==false||!file)return deny();
            if(mode==='partial'&&k==='CAMPRO02.DAT')throw new DOMException('Missing','NotFoundError');
            return file;
          }}));
        if(mode==='root')return {name:'Untitled',kind:'directory',queryPermission:()=> 'prompt',
          getDirectoryHandle(k,o){if(k!=='PRIVATE'||o.create!==false)return deny();return dirs[0]},
          entries:deny,requestPermission:deny};
        if(mode==='media')return {name:'DCIM',kind:'directory',getDirectoryHandle:deny};
        return dirs.find(d=>d.name===mode)||dirs[0];
      };
    },{files,changed,training:M.slots.map(n=>[...C.synthetic(n)])});
    await p.goto(url);await check(/Offline ready/);await ctx.setOffline(true);
    await check(/No card selected/);assert.equal(await p.locator('.sheet .memory.empty').count(),4);
    assert.equal(await p.locator('[data-a="workspace"],[data-a^="writeColumn"]').count(),0);
    await act('readColumn:4');assert.equal(await p.locator('.sheet .memory.empty').count(),4);
    await mode('root');await act('readColumn:1');
    await p.waitForFunction(()=>document.querySelector('[data-a="readColumn:1"]').innerText.trim()==='Loaded');
    await p.selectOption('#cell1-ab1','3');
    await act('readColumn:1');await check(/Save changes before reading M1/);
    await p.getByRole('button',{name:'Cancel',exact:true}).click();
    assert.equal(await p.inputValue('#cell1-ab1'),'3');
    await act('readColumn:1');await act('skipSave:1:Read');
    await p.waitForFunction(()=>document.querySelector('[data-a="readColumn:1"]').innerText.trim()==='Loaded');
    assert.equal(await p.locator('.sheet .memory.empty').count(),3);
    await act('dropSource');await check(/No card selected/);
    for(const start of ['root','SONY','SETTING','7M3N']){
      await mode(start);await act('pickSource');await check(/Four memories verified/);
      const path='Untitled/PRIVATE/SONY/SETTING/7M3N';
      assert.equal(await p.innerText('.location'),start==='root'?'Untitled':start);
      assert.equal(await p.getAttribute('.location','title'),start==='root'?path:path.slice(path.indexOf(start)));
      await act('readColumn:1');
      await check(/Already matches the card/);
      assert.equal(await p.locator('dialog[open]').count(),0);
      await p.waitForFunction(()=>document.querySelector('[data-a="readColumn:1"]')?.innerText.trim()==='Loaded');
      await act('dropSource');await check(/No card selected/);
    }
    await mode('media');await act('pickSource');await check(/Choose the card or a folder/);await act('close');
    await mode('training');await act('pickSource');await check(/Training data cannot/);await act('close');
    await mode('partial');await act('pickSource');await check(/M2 · Missing file/);await act('close');
    await act('page:backups');assert.ok(await button('cardBackup').isDisabled());
    await mode('normal');await act('pickSource');await check(/Four memories verified/);
    await act('cardBackup');await check(/Camera originals · 1/);
    await act('page:home');await act('readColumn:4');await p.waitForSelector('#cell4-ab1');
    await p.selectOption('#cell4-ab1','3');await act('cardReview:4');
    await p.getByText('Include additional Picture Profiles').click();
    await p.check('[name=extraPP][value="9"]');
    await act('confirm');await check(/Blocked · no backup/);
    assert.doesNotMatch(await p.innerText('dialog'),/overwritten without warning/);await act('close');
    await act('cardReview:4');await act('confirm');await check(/Verified M1–M4 backup/);
    assert.match(await p.innerText('dialog'),/overwritten without warning/);
    assert.match(await p.innerText('dialog'),/Untouched · M1, M2, M3/);
    assert.equal(await p.locator('dialog [data-a=confirm]').innerText(),'Recheck originals');
    await act('confirm');await check(/Originals verified/);
    await act('close');await act('page:backups');await check(/Camera originals · 2/);
    const download=p.waitForEvent('download');await act('exportOriginals');
    const bundle=JSON.parse(require('node:fs').readFileSync(await (await download).path(),'utf8'));
    const data=await S.openArchive(bundle);
    assert.equal(data.backups.length,2);
    for(const b of data.backups)for(const item of b.items)assert.deepEqual([...M.unpack(item.data)],files[item.slot-1]);
    await p.reload();await check(/No card selected/);await act('page:backups');await check(/Camera originals · 2/);
    assert.ok(await p.getByText('Review restore').first().isDisabled());
    await mode('normal');await act('pickSource');await check(/Four memories verified/);
    await p.getByText('Review restore').first().click();await p.selectOption('#restoreSlot','4');
    await act('confirm');await check(/No changes · no new backup/);await act('close');
    await mode('gone');await act('cardBackup');await check(/Review stopped/);await act('close');
    await check(/No card selected/);await check(/Camera originals · 2/);
    await act('folderPick');await act('confirm');await check(/Last checked/);
    const saved=await p.evaluate(async()=>{
      const d=await (await navigator.storage.getDirectory()).getDirectoryHandle('Library');
      for await(const file of d.values())return (await file.getFile()).text();
    });
    const backup=JSON.parse(saved);const external=await S.openArchive(backup);
    assert.deepEqual(external.backups,data.backups);
    assert.equal(external.originals,undefined);
    await act('folderOff');await act('confirm');await button('folderPick').waitFor();
    // Change a non-target during an M4 review, then change M4 during a restore preview.
    await mode('normal');await act('pickSource');await check(/Four memories verified/);
    await act('page:home');await act('cardReview:4');await act('confirm');await check(/Verified M1–M4 backup/);
    await mode('edit2');await act('confirm');await check(/Review stopped · M2 changed/);
    assert.match(await p.innerText('dialog'),/No card files were written/);
    assert.equal(await p.locator('dialog [data-a=confirm]').count(),0);
    await act('close');await check(/No card selected/);
    assert.equal(await p.inputValue('#cell4-ab1'),'3');
    assert.ok(await button('cardReview:4').isDisabled());
    await mode('edit4');await act('pickSource');await check(/Four memories verified/);
    await act('page:backups');await p.getByText('Review restore').first().click();
    await p.selectOption('#restoreSlot','4');await act('confirm');await check(/Restore preview · M4/);
    assert.match(await p.innerText('dialog'),/overwritten without warning/);
    await mode('normal');await act('confirm');await check(/Review stopped · M4 changed/);
    await act('close');await check(/No card selected/);
    await mode('normal');await act('pickSource');await check(/Four memories verified/);
    await act('page:home');await mode('edit3');await act('readColumn:3');
    await check(/Read stopped · M3 changed/);await act('close');await check(/No card selected/);
    assert.deepEqual(await p.evaluate(()=>unsafe),[]);
    const other=await browser.newPage();
    other.setDefaultTimeout(5000);
    await other.goto(url);await other.click('[data-a="page:backups"]');await other.click('[data-a="import"]');
    await other.setInputFiles('#bundle',{name:'library.json',mimeType:'application/json',buffer:Buffer.from(saved)});
    for(let i=0;i<3;i++)await other.click('dialog [data-a="confirm"]');
    await other.waitForSelector('dialog',{state:'hidden'});
    await other.click('[data-a="page:backups"]');
    await other.getByText(/Imported snapshots cannot/).waitFor();
    assert.equal(await other.locator('[data-a^="cardRestore"]').count(),0);
    assert.deepEqual(errors,[]);
    console.log('Release passed offline card preview, inactive PP isolation, training refusal, four-file backup, export, reimport isolation, restore preview, M2/M3/M4 conflict stops and disconnection');
  }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
