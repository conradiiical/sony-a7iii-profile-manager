'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const M=require('../app/media'),{sample}=require('./memory-tree.cjs');
const {launch}=require('../tools/initialize-trial.cjs');
// Only browser-private scratch files. No physical directory capability.
async function exercise(samples){
  const hashes=await Promise.all(samples.map(b=>M.digest(b)));
  const browser=await chromium.launch({channel:'chrome'});
  const {origin,server}=await launch(hashes);
  try{
    for(const cancel of [true,false]){
      const p=await browser.newPage();
      p.on('pageerror',e=>console.error(e));
      await p.goto(origin);
      await p.evaluate(async({names,bytes})=>{
        const base=await navigator.storage.getDirectory();
        const card=await base.getDirectoryHandle('Untitled',{create:true});
        const mac=await base.getDirectoryHandle('Originals',{create:true});
        let dir=card;
        for(const d of ['private','SONY','SETTING','7M3N'])dir=await dir.getDirectoryHandle(d,{create:true});
        for(const [i,name] of names.entries())for(const dest of i?[mac]:[mac,dir]){
          const s=await (await dest.getFileHandle(name,{create:true})).createWritable();
          await s.write(Uint8Array.from(bytes[i]));await s.close();
        }
        window.showDirectoryPicker=async opts=>{
          if(opts.mode==='read'&&opts.id==='round-j-backup')return mac;
          if(opts.mode==='readwrite'&&opts.id==='round-j-card')return card;
          throw Error('Unexpected request');
        };
        window.snapshot=async()=>{
          const result={};
          for await(const key of dir.keys()){
            const f=await (await dir.getFileHandle(key)).getFile();
            result[key]=[f.lastModified,[...new Uint8Array(await f.arrayBuffer())]];
          }
          return result;
        };
      },{names:M.slots.map(M.filename),bytes:samples.map(b=>[...b])});
      const before=await p.evaluate(()=>window.snapshot());
      await p.click('#backup');await p.click('#card');
      await p.waitForFunction(()=>/Review ready|Stopped/.test(document.querySelector('#status').textContent));
      assert.match(await p.textContent('#status'),/^Review ready/);
      await p.click(cancel?'#cancel':'#commit');
      await p.waitForFunction(()=>/Cancelled|Readback verified|Stopped/.test(document.querySelector('#status').textContent));
      assert.match(await p.textContent('#status'),cancel?/^Cancelled/:/^Readback verified/);
      const after=await p.evaluate(()=>window.snapshot());
      if(cancel)assert.deepEqual(before,after);
      else{
        assert.deepEqual(Object.keys(after).sort(),M.slots.map(M.filename));
        assert.deepEqual(before[M.filename(1)],after[M.filename(1)]);
        for(const n of M.slots)assert.deepEqual(after[M.filename(n)][1],[...samples[n-1]]);
      }
      await p.close();
    }
    console.log('Chrome private storage passed review, cancel, creation, preserved M1 and exact readback.');
  }finally{server.close();await browser.close()}
}
module.exports=exercise;
if(require.main===module)exercise(M.slots.map(sample)).catch(e=>{console.error(e);process.exitCode=1});
