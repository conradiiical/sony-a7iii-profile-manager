'use strict';
// Both pickers are replaced with browser-private handles before any interaction.
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const M=require('../app/media'),{sample}=require('./memory-tree.cjs');
const {launch}=require('../tools/initialize-trial.cjs');
async function exercise(samples,xml='<System systemKind="ILCE-7M3"/>',cases=[
  'cancel','partial','wrong model','wrong layout','changed XML','metadata','unexpected sibling','conflict','changed copy','interrupted','complete','lowercase']){
  const hashes=await Promise.all(samples.map(b=>M.digest(b)));
  const browser=await chromium.launch({channel:'chrome'});
  const {origin,server}=await launch(hashes,await M.digest(new TextEncoder().encode(xml)));
  try{
    for(const test of cases){
      const p=await browser.newPage();
      p.setDefaultTimeout(8000);
      await p.goto(origin);
      await p.evaluate(async({test,xml,names,bytes})=>{
        const base=await navigator.storage.getDirectory();
        const mkdir=(d,key)=>d.getDirectoryHandle(key,{create:true});
        const card=await mkdir(base,'Untitled'),mac=await mkdir(base,'Mac');
        const priv=await mkdir(card,test==='lowercase'?'private':'PRIVATE');
        const sony=await mkdir(priv,'SONY'),media=await mkdir(priv,'M4ROOT');
        const seed=async(d,name,data)=>{
          const w=await (await d.getFileHandle(name,{create:true})).createWritable();
          await w.write(data);await w.close();
        };
        await seed(media,'MEDIAPRO.XML',test==='wrong model'?'unknown':xml);
        await seed(sony,'SONYCARD.IND','');
        await mkdir(card,'AVF_INFO');
        if(test==='partial')await mkdir(sony,'SETTING');
        if(test==='wrong layout')await mkdir(card,'DCIM');
        for(const [i,name] of names.entries())await seed(mac,name,Uint8Array.from(bytes[i]));
        window.showDirectoryPicker=async opts=>{
          if(opts.mode==='read'&&opts.id==='round-k-backup')return mac;
          if(opts.mode==='readwrite'&&opts.id==='round-k-card')return card;
          throw Error('Unexpected request');
        };
        window.mutate=async()=>{
          if(test==='changed XML')await seed(media,'MEDIAPRO.XML',xml+' ');
          if(test==='conflict')await seed(await mkdir(sony,'SETTING'),'keep','preserve');
          if(test==='changed copy')await seed(mac,names[3],'invalid');
          if(['metadata','unexpected sibling'].includes(test)){
            const original=FileSystemDirectoryHandle.prototype.getDirectoryHandle;
            FileSystemDirectoryHandle.prototype.getDirectoryHandle=async function(k,o){
              const h=await original.call(this,k,o);
              if(o?.create){
                const data=new Uint8Array(4096);
                if(test==='metadata')data.set([0,5,22,7,0,2,0,0]);
                await seed(this,'._'+k,data);
              }
              return h;
            };
          }
          if(test==='interrupted'){
            const original=FileSystemDirectoryHandle.prototype.getDirectoryHandle;
            FileSystemDirectoryHandle.prototype.getDirectoryHandle=function(k,o){
              if(k==='7M3N'&&o?.create)throw Error('Interruption');
              return original.call(this,k,o);
            };
          }
        };
        window.snapshot=async()=>{
          const result={};
          async function visit(dir,prefix){
            for await(const [key,handle] of dir.entries()){
              if(handle.kind==='directory'){
                result[prefix+key+'/']=null;
                await visit(handle,prefix+key+'/');
              }else result[prefix+key]=[...new Uint8Array(await (await handle.getFile()).arrayBuffer())];
            }
          }
          await visit(card,'');return result;
        };
      },{test,xml,names:M.slots.map(M.filename),bytes:samples.map(b=>[...b])});
      const initial=await p.evaluate(()=>window.snapshot());
      await p.click('#backup');await p.click('#card');
      await p.waitForFunction(()=>/Review ready|Stopped/.test(document.querySelector('#status').textContent));
      assert.deepEqual(await p.evaluate(()=>window.snapshot()),initial);
      if(['partial','wrong model','wrong layout'].includes(test)){
        assert.match(await p.textContent('#status'),/^Stopped/);
      }else{
        assert.match(await p.textContent('#status'),/^Review ready/);
        await p.evaluate(()=>window.mutate());
        const expected=await p.evaluate(()=>window.snapshot());
        const ok=['complete','lowercase','metadata'].includes(test);
        await p.click(test==='cancel'?'#cancel':'#commit');
        await p.waitForFunction(()=>/Cancelled|Readback verified|Stopped/.test(document.querySelector('#status').textContent));
        assert.match(await p.textContent('#status'),ok?/^Readback verified/:test==='cancel'?/^Cancelled/:/^Stopped/);
        const folder=(test==='lowercase'?'private':'PRIVATE')+'/SONY/SETTING/';
        if(ok||test==='interrupted'||test==='unexpected sibling')expected[folder]=null;
        if(['metadata','unexpected sibling'].includes(test)){
          const side=Array(4096).fill(0);
          if(ok)side.splice(0,8,0,5,22,7,0,2,0,0);
          expected['PRIVATE/SONY/._SETTING']=side;
          if(ok)expected[folder+'._7M3N']=side;
        }
        if(ok){
          expected[folder+'7M3N/']=null;
          for(const n of M.slots)expected[folder+'7M3N/'+M.filename(n)]=[...samples[n-1]];
        }
        assert.deepEqual(await p.evaluate(()=>window.snapshot()),expected);
      }
      await p.close();
      console.log('Round K private Chrome passed',test);
    }
  }finally{server.close();await browser.close()}
}
module.exports=exercise;
if(require.main===module)exercise(M.slots.map(sample)).catch(e=>{console.error(e);process.exitCode=1});
