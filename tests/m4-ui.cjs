'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const build=require('../tools/build-manager.cjs'),preview=require('../tools/preview.cjs');
const M=require('../app/media');
for(const args of [[],[false,true],[true,true]]){
  const js=build(...args).assets['app.js'];
  assert.doesNotMatch(js,/pilotDialog|\.\/pilot|\.\/rig|\.\/write-checks|showOpenFilePicker|Write M4 only|\.\/samples/);
}
const {assets}=build(false,false,true);
assert.doesNotMatch(assets['app.js'],/sony-private|showOpenFilePicker|serviceWorker\.register/);
assert.throws(()=>build(false,true,true));
(async()=>{
  const server=await preview(0,[],new Set(),assets),url='http://127.0.0.1:'+server.address().port+'/';
  const browser=await chromium.launch({channel:'chrome'});
  const errors=[];
  async function run(fault){
    const ctx=await browser.newContext({viewport:{width:1440,height:960},serviceWorkers:'block'});
    const p=await ctx.newPage();
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(['warning','error'].includes(m.type()))errors.push(m.text())});
    ctx.on('request',r=>{if(!r.url().startsWith(url)||r.method()!=='GET')errors.push(r.url())});
    p.setDefaultTimeout(5000);
    await p.addInitScript(()=>{
      window.showDirectoryPicker=window.showOpenFilePicker=()=>{throw Error('Unexpected native picker')};
    });
    const button=a=>p.locator('[data-a="'+a+'"]').first(),act=a=>button(a).click();
    const expect=async re=>p.locator('dialog[open]').filter({hasText:re}).waitFor();
    const step=async label=>{
      const b=p.locator('dialog [data-a="confirm"]');
      await b.filter({hasText:label}).click();
    };
    const stats=()=>p.evaluate(()=>Object.fromEntries(['pick','grant','open','stage','close','abort'].map(k=>[k,+sessionStorage.getItem('event-'+k)])));
    const capture=async name=>{
      if(process.env.M4_SCREENSHOTS)await p.screenshot({path:process.env.M4_SCREENSHOTS+'/m4-'+name+'.png'});
    };
    const contents=async()=>p.evaluate(async()=>{
      const d=await navigator.storage.getDirectory(),result=[];
      for(let i=1;i<=4;i++){
        const h=await d.getFileHandle('CAMPRO0'+i+'.DAT');
        result.push([...new Uint8Array(await (await h.getFile()).arrayBuffer())]);
      }
      return result;
    });
    try{
      await p.goto(url);
      await p.getByText('M4 test · Browser files only').waitFor();
      assert.equal(p.url(),url);assert.match(await p.title(),/Profile Manager/);
      assert.doesNotMatch(await p.innerText('body'),/Cannot open|Unhandled Runtime Error|Internal Server Error/);
      await act('pickSource');await p.getByText(/Four memories verified/).waitFor();
      const before=await contents(),expected=structuredClone(before);
      const n=fault.startsWith('other')?Number(fault.at(-1)):4;
      await act('readColumn:'+n);
      await p.selectOption('#cell'+n+'-gm1','2');
      if(fault==='extra')await p.selectOption('#cell4-ab1','0');
      await p.evaluate(v=>sessionStorage.fault=v,fault);
      await act('cardReview:'+n);await step('Preview changes');
      if(n!==4||fault==='extra'){
        await expect(/Recheck originals/);await act('close');
      }else if(fault==='backup'||fault==='wide'){
        await expect(/Review stopped/);
      }else{
        await expect(/Review M4 test/);
        await step('Select CAMPRO04.DAT');
        if(!['cancel','copy'].includes(fault)){
          await expect(/Allow editing CAMPRO04/);
          await step('Allow M4 only');
          if(fault!=='deny'){
            await expect(/Write M4 only/);
            if(fault==='ok')await capture('confirmation');
            if(fault==='dismiss')await act('close');
            else{
              if(fault==='ok')await button('confirm').evaluate(b=>{b.click();b.click()});
              else await step('Write M4 only');
              if(fault==='ok'){
                await expect(/M4 verified/);await capture('verified');
                await act('close');
              }
            }
          }
        }
        if(!['dismiss','ok'].includes(fault)){
          await expect(/M4 test stopped/);await act('close');
        }
      }
      if(['ok','committed'].includes(fault)){
        const b=Uint8Array.from(before[3]);b[439]=2;expected[3]=[...M.seal(b)];
      }
      if(fault==='conflict'){
        const b=Uint8Array.from(before[0]);b[409]=1;expected[0]=[...M.seal(b)];
      }
      const aborted=['staged','revoked','conflict'].includes(fault);
      if(aborted||['committed','ok'].includes(fault)){
        await p.reload();await act('pickSource');
        if(fault!=='ok'){
          await act('verifyM4');await expect(fault==='committed'?/M4 · Matches plan/:/M4 · Original/);
          if(fault==='conflict'){
            await expect(/M1 · Unexpected/);
            assert.equal(await button('confirm').count(),0);
            await act('close');assert.ok(await button('cardReview:4').isDisabled());
          }else{
            await step('Acknowledge readback');await expect(/Recovery reviewed/);
          }
        }else{
          await act('readColumn:4');
          await p.waitForFunction(()=>document.querySelector('#cell4-gm1')?.value==='2');
          assert.equal(await p.inputValue('#cell4-ab1'),'3');
        }
      }
      assert.deepEqual(await contents(),expected);
      const calls=await stats();
      assert.equal(calls.open,aborted||['ok','committed'].includes(fault)?1:0);
      assert.equal(calls.close,['ok','committed'].includes(fault)?1:0);
      assert.equal(calls.abort,aborted?1:0);
      assert.equal(calls.grant,n!==4||['wide','extra','cancel','backup','copy'].includes(fault)?0:1);
      console.log('M4 UI passed',fault);
    }catch(e){console.error(fault,errors,(await p.innerText('body')).slice(-650));throw e}
    finally{await ctx.close()}
  }
  try{
    for(const f of ['ok','dismiss','other1','other2','other3','extra','backup','copy','cancel','deny','wide','staged','committed','revoked','conflict'])await run(f);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
