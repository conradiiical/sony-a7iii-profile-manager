'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const M=require('../app/media'),video=require('./video.cjs'),{sample}=require('./memory-tree.cjs');
const url=require('node:url').pathToFileURL(require('node:path').resolve(__dirname,'../viewer.html')).href;
const preview=require('../tools/preview.cjs');
// No native directory handles or write methods. The picker accepts read access only.
function picker(files){
  window.attempts=[];
  window.showDirectoryPicker=async({mode})=>{
    window.attempts.push(mode);
    if(mode!=='read')throw Error('Read only');
    const handles=files.map((data,i)=>{
      const name='CAMPRO0'+(i+1)+'.DAT';
      const file=new File([Uint8Array.from(data)],name);
      return {name,kind:'file',getFile:()=>file,queryPermission:()=> 'granted',isSameEntry(other){return this===other}};
    });
    return {kind:'directory',name:'7M3N',queryPermission:({mode})=>mode==='read'?'granted':'prompt',
      isSameEntry(other){return this===other},resolve(other){return other===this?[]:[other.name]},
      getFileHandle(name,opts){
        if(opts.create!==false)throw Error('Unexpected create');
        return handles.find(f=>f.name===name);
      }};
  };
}
async function drafts(p){
  return p.evaluate(()=>new Promise((ok,no)=>{
    const q=indexedDB.open('studio-personal');
    q.onerror=no;q.onsuccess=()=>{
      const db=q.result,t=db.transaction('local'),r=t.objectStore('local').get('workspace');
      t.oncomplete=()=>{ok(r.result.drafts);db.close()};t.onabort=no;
    };
  }));
}
module.exports={picker,drafts,url};
if(require.main===module)(async()=>{
  const server=await preview(),browser=await chromium.launch({channel:'chrome'}),errors=[];
  const ctx=await browser.newContext({viewport:{width:1280,height:850}}),p=await ctx.newPage();
  const files=[sample(1),video(2),video(3,true),video(4,false,{379:255})];
  const click=a=>p.locator('[data-a="'+a+'"]').first().click();
  p.setDefaultTimeout(5000);
  p.on('pageerror',e=>errors.push(e.message));
  try{
    await p.addInitScript(picker,files.map(b=>[...b]));
    await p.goto('http://127.0.0.1:'+server.address().port+'/');
    await p.getByText('● Offline ready').waitFor({state:'attached'});
    await ctx.setOffline(true);
    const before=await drafts(p);
    await click('pickSource');await click('showVideo');await p.locator('.videoSheet').waitFor();
    assert.deepEqual(await p.locator('.videoHead strong').allTextContents(),['Stills','Movie','S&Q','Unknown']);
    assert.equal(await p.locator('.videoSheet tbody :is(input,select,button)').count(),0);
    await p.check('#videoRaw');assert.ok(await p.locator('.videoSheet code').first().isVisible());
    await click('readColumn:2');
    await p.waitForFunction(()=>document.activeElement.id==='videoHead2');
    assert.ok(await p.isChecked('#videoRaw'));
    await click('showDrafts');
    assert.ok(await p.locator('[data-a="cardReview:4"]').isDisabled());
    assert.ok(await p.locator('[data-a="writeAll"]').isDisabled());
    await click('readColumn:3');await p.locator('#cell3-play').waitFor();
    assert.equal(await p.inputValue('#cell3-fps'),'7');
    await click('readAll');await p.locator('#cell2-record').waitFor();
    const after=await drafts(p);
    assert.ok(after[1]);
    assert.equal(after[2].local.family,1);
    assert.equal(after[3].local.family,4);
    assert.deepEqual(after[4],before[4]);
    await p.selectOption('#cell2-record','6');
    await p.waitForFunction(()=>document.querySelector('#cell2-proxy')===null);
    await p.selectOption('#cell3-fps','8');
    await p.getByText('4× duration · no audio').waitFor();
    assert.equal(await p.locator('#cell3-play option[value="0"]').count(),0);
    assert.equal(await p.locator('#cell3-audio,#cell2-drive,#cell3-format').count(),0);
    await click('advancedAll');await p.locator('#cell3-track').waitFor();
    assert.equal(await p.inputValue('#cell2-record'),'6');
    assert.equal(await p.inputValue('#cell3-fps'),'8');
    assert.deepEqual(await p.evaluate(()=>window.attempts),['read']);
    await click('dropSource');await p.locator('.videoSheet').waitFor({state:'detached'});
    await ctx.setOffline(false);await p.goto(url);
    await p.setInputFiles('#input',files.map((b,i)=>({name:M.filename(i+1),mimeType:'application/octet-stream',buffer:Buffer.from(b)})));
    await p.getByText('Memory type',{exact:true}).waitFor();
    assert.match(await p.innerText('#body'),/Capture/);
    assert.match(await p.innerText('#body'),/Shooting mode/);
    assert.deepEqual(errors,[]);
    console.log('Offline mixed card, video edits, unavailable options and standalone mixed comparison passed.');
  }catch(e){console.error(errors,await p.locator('dialog[open]').allTextContents());throw e}
  finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
