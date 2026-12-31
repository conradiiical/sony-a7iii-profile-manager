'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),preview=require('./lab-preview.cjs');
const C=require('../app/settings'),M=require('../app/media');
(async()=>{
  const server=await preview(),url='http://127.0.0.1:'+server.address().port+'/',browser=await chromium.launch({channel:'chrome'});
  const ctx=await browser.newContext({viewport:{width:1440,height:960}}),p=await ctx.newPage(),errors=[];
  p.setDefaultTimeout(5000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',msg=>{if(['warning','error'].includes(msg.type()))errors.push(msg.text())});
  ctx.on('request',r=>{if(!r.url().startsWith(url))errors.push(r.url())});
  const wait=async()=>{await p.waitForTimeout(130);await p.waitForFunction(()=>document.querySelector('#status')?.dataset.ready==='true')};
  const btn=a=>p.locator('[data-a="'+a+'"]').first();
  const act=async a=>{await btn(a).click();await wait()};
  const pick=async(id,v)=>{await p.selectOption('#'+id,String(v));await wait()};
  const capture=async name=>{if(process.env.MANAGER_CAPTURE)await p.screenshot({path:process.env.MANAGER_CAPTURE+name+'.png'})};
  try{
    await p.addInitScript(files=>{
      window.attempts=[];window.selection='ok';
      window.showDirectoryPicker=async opts=>{
        attempts.push(opts);
        if(selection==='cancel')throw new DOMException('Cancel','AbortError');
        const handles=files.map((bytes,i)=>({kind:'file',name:'CAMPRO0'+(i+1)+'.DAT',isSameEntry(other){return other===this},
          getFile(){
            if(selection==='removed')throw new DOMException('File unavailable','NotFoundError');
            return {name:this.name,size:bytes.length,arrayBuffer:()=>Uint8Array.from(bytes).buffer};
          }
        }));
        const dirs=[selection==='wrong'?'DCIM':'PRIVATE','SONY','SETTING','7M3N'].map((name,i)=>({kind:'directory',name,
          queryPermission:()=> 'prompt',getDirectoryHandle:()=>dirs[i+1],
          getFileHandle:key=>{
            if(key==='CAMPRO02.DAT'&&selection==='partial')throw new DOMException('Missing','NotFoundError');
            return handles.find(f=>f.name===key);
          }
        }));
        return dirs[0];
      };
    },M.slots.map(n=>{const b=C.synthetic(n);b[0x279]=33;
      if(n===2){b[330]=194;b[331]=1;b[633]=32;b[1179]=6;}
      for(const o of [479,1679,1687])b[o]=4;b[413]=2;b[443]=255;b[409]=255;
      for(const [off,v] of [[0x4c7,-500],[0x4f4,750],[0x4cd,500],[0x4fa,-500]])new DataView(b.buffer).setInt16(off,v,true);
      return [...M.seal(b)]}));
    await p.goto(url);await p.waitForSelector('#assign1');await p.waitForFunction(()=>navigator.serviceWorker.controller);
    await ctx.setOffline(true);
    await act('advancedAll');
    assert.equal(await p.locator('#cell1-ab3 option').count(),29);
    assert.equal(await p.locator('#cell1-gm3 option').count(),57);
    assert.equal(await p.locator('[data-ctx=cell1][data-field^=ab]').count(),15);
    assert.equal(await p.inputValue('#cell1-wb'),'1');
    assert.ok(await p.isDisabled('#cell1-ab3'));
    await p.check('#inactive3');await wait();
    assert.ok(await p.isEnabled('#cell1-ab3'));
    await pick('cell1-ab3',2.5);await pick('cell1-gm3',-1.75);
    assert.equal(await p.inputValue('#cell1-wb'),'1');
    await p.locator('#cell1-ab3').evaluate(el=>el.scrollIntoView({block:'center'}));await capture('advanced');
    await act('storeColumn:1');assert.match(await p.innerText('#notice'),/saved/i);
    await p.reload();await p.waitForSelector('#cell1-wb');
    await pick('cell1-wb',3);
    assert.equal(await p.inputValue('#cell1-ab3'),'2.5');assert.equal(await p.inputValue('#cell1-gm3'),'-1.75');
    await pick('cell1-wb',1);
    const mode=v=>p.evaluate(v=>window.selection=v,v);
    await mode('wrong');await act('pickSource');assert.match(await p.innerText('dialog'),/PRIVATE/);await act('close');
    await mode('partial');await act('pickSource');assert.match(await p.innerText('dialog'),/M2 · Missing/);await act('close');
    assert.ok(await btn('readColumn:2').isDisabled());
    await mode('ok');await act('pickSource');await mode('cancel');await act('pickSource');
    for(const page of ['packages','backups','settings','help','home']){
      await act('page:'+page);
      assert.equal(await p.innerText('.location'),'PRIVATE');
      assert.equal(await p.getAttribute('.location','title'),'PRIVATE/SONY/SETTING/7M3N');
      assert.match(await p.innerText('.readOnly'),/Read only/);
    }
    assert.ok((await p.evaluate(()=>attempts)).every(o=>o.mode==='read'));
    for(const n of M.slots)assert.ok(await btn('writeColumn:'+n).isDisabled());
    await act('readColumn:2');await act('advancedAll');
    for(const [k,text] of [['aperture','f/4.5'],['high','12800'],['threshold','1/60']]){
      assert.equal(await p.innerText('#cell2-'+k+' option:checked'),text);
      assert.ok(await p.isEnabled('#cell2-'+k));
    }
    assert.ok(await btn('writeColumn:2').isDisabled());
    await act('undo'); // Restore the PP-enabled draft for the inactive Creative Style checks below.
    await act('readColumn:4');assert.equal(await btn('readColumn:4').innerText(),'Loaded');
    assert.ok(await btn('storeColumn:4').isEnabled());
    assert.equal(await p.innerText('#cell4-area option:checked'),'Flexible Spot: M');
    assert.deepEqual(await p.locator('#cell4-area option').allTextContents(),['Wide','Zone','Center','Flexible Spot: S','Flexible Spot: M','Flexible Spot: L','Expand Flexible Spot']);
    await act('advancedAll');
    assert.equal(await p.innerText('#cell4-high option:checked'),'16000');
    for(const k of ['eyePriority','eye','ev']){
      assert.equal(await p.inputValue('#cell4-'+k),'');
      assert.equal(await p.innerText('#cell4-'+k+' option:checked'),'Check on camera');
    }
    assert.equal(await p.innerText('#cell4-meterFace option:checked'),'On');
    await pick('cell4-meterFace',0);
    await pick('cell4-meter',6);
    assert.equal(await p.innerText('#cell4-meter option:checked'),'Highlight');
    assert.ok(await p.isDisabled('#cell4-meterFace'));
    assert.equal(await p.innerText('#cell4-meterFace option:checked'),'Off');
    await pick('cell4-meter',1);
    assert.ok(await p.isEnabled('#cell4-meterFace'));
    assert.equal(await p.inputValue('#cell4-meterFace'),'0');
    await pick('cell4-meterFace',1);
    assert.ok(await p.isDisabled('#cell4-meterSize'));
    await pick('cell4-meter',4);
    assert.ok(await p.isDisabled('#cell4-meterFace'));
    assert.equal(await p.innerText('#cell4-meterSize option:checked'),'Standard');
    await pick('cell4-meterSize',3);
    await pick('cell4-meterPoint',2);
    await pick('cell4-meter',5);
    assert.equal(await p.innerText('#cell4-meter option:checked'),'Entire Screen Avg.');
    assert.ok(await p.isDisabled('#cell4-meterPoint'));
    assert.ok(await p.isDisabled('#cell4-meterSize'));
    assert.equal(await p.innerText('#cell4-meterSize option:checked'),'Large');
    assert.equal(await p.innerText('#cell4-meterPoint option:checked'),'Focus Point Link');
    await pick('cell4-meter',4);
    assert.equal(await p.inputValue('#cell4-meterPoint'),'2');
    assert.ok(await btn('writeColumn:4').isDisabled());
    await act('basic');
    await act('expand:3');assert.equal(await p.inputValue('#cell4-ab3'),'2.5');
    assert.equal(await p.inputValue('#cell4-ab1'),'-1.5');
    assert.equal(await p.inputValue('#cell4-gm1'),'0.75');
    assert.equal(await p.inputValue('#cell4-gm3'),'-1.5');
    await p.locator('.sheet').evaluate(el=>el.scrollTop=el.scrollHeight);assert.ok(await p.evaluate(()=>document.querySelector('#notice').getBoundingClientRect().top>document.querySelector('header').getBoundingClientRect().bottom));
    await capture('source');
    await mode('removed');await act('readColumn:3');assert.match(await p.innerText('dialog'),/unavailable/);await act('close');
    await act('dropSource');assert.match(await p.innerText('.sourceBar'),/Simulated/);
    await mode('ok');await act('pickSource');await p.reload();await p.waitForSelector('#assign4');
    assert.equal(await p.locator('.location').count(),0);
    assert.match(await p.innerText('.sourceBar'),/Simulated/);
    assert.equal(await p.inputValue('#cell4-wb'),'1');
    assert.deepEqual(await p.locator('#cell1-focus option').allTextContents(),[
      'Single-shot AF (AF-S)','Continuous AF (AF-C)','Automatic AF (AF-A)','Direct manual focus (DMF)']);
    await act('basic');await pick('cell1-pp',0);
    const choices=await p.locator('#cell1-creative option').allTextContents();
    assert.equal(choices.length,19);
    assert.deepEqual(choices.slice(0,13),C.fields.style.order.map(v=>C.format('style',v)));
    for(let i=1;i<=6;i++)assert.ok(choices[12+i].startsWith('Box '+i+' · '));
    await pick('cell1-creative','style2');
    await pick('cell1-style2_0',3);
    assert.equal(await p.locator('#cell1-style1_0').count(),0);
    await pick('cell1-creative','box0');
    await pick('cell1-base0',2);await pick('cell1-box0_0',-3);
    await pick('cell1-base0',6);
    assert.equal(await p.locator('#cell1-box0_1').count(),0);
    await p.locator('#cell1-creative').evaluate(el=>el.scrollIntoView({block:'center'}));await capture('basic-styles');
    await act('expand:5');
    assert.ok(await p.isDisabled('#cell1-style2_0'));
    assert.ok(await p.isDisabled('#cell1-base1'));
    assert.equal(await p.locator('td.activeStyle #cell1-box0_0').count(),1);
    assert.equal(await p.locator('td:has(#cell1-box0_0)>.advancedMark').count(),0);
    assert.equal(await p.locator('td:has(#cell2-box0_0)>.advancedMark').count(),1);
    await p.check('#inactive5');await wait();
    assert.ok(await p.isDisabled('#cell1-box0_1'));
    assert.ok(await p.isEnabled('#cell1-style2_0'));
    await pick('cell1-style2_1',2);await pick('cell1-base1',3);
    assert.equal(await p.inputValue('#cell1-creative'),'box0');
    assert.equal(await p.inputValue('#cell1-base0'),'6');
    assert.equal(await p.inputValue('#cell1-style2_0'),'3');
    assert.equal(await p.inputValue('#cell1-box0_0'),'-3');
    assert.ok(await p.isDisabled('#cell2-creative'));
    assert.ok(await p.isEnabled('#cell2-style1_0'));
    await pick('cell1-creative','style2');
    await p.locator('#band5').evaluate(el=>el.scrollIntoView({block:'center'}));await capture('active-styles');
    await act('advancedAll');
    assert.ok(await p.isDisabled('#cell1-ab3'));
    for(const [index,key] of [[0,'meterSize'],[2,'manualCrop'],[6,'hdr'],[7,'toy']]){
      assert.ok(await p.isDisabled('#cell1-'+key),key);
      await p.check('#inactive'+index);await wait();
      assert.ok(await p.isEnabled('#cell1-'+key),key);
    }
    assert.ok(!await p.isChecked('#inactive3'));
    assert.equal(await p.locator('option').filter({hasText:'Unspecified'}).count(),0);
    await act('storeColumn:1');assert.match(await p.innerText('#notice'),/saved/i);
    await p.reload();await p.waitForSelector('#cell1-creative');
    assert.equal(await p.inputValue('#cell1-creative'),'style2');
    assert.equal(await p.inputValue('#cell1-style2_1'),'2');
    await act('expand:5');
    assert.ok(!await p.isChecked('#inactive5'));
    assert.ok(await p.isDisabled('#cell1-box0_0'));
    assert.equal(await p.inputValue('#cell1-box0_0'),'-3');
    assert.equal(await p.inputValue('#cell1-base1'),'3');
    assert.deepEqual(errors,[]);
    console.log('Folder picker, partial scan, cancellation, read-only controls, removal, offline WB and source isolation passed');
  }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
