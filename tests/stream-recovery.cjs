'use strict';
// Browser-private files only. The Node candidate sees plain test doubles.
// The test page has no local picker and never imports the experimental writer.
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const preview=require('../tools/preview.cjs'),build=require('../tools/build-manager.cjs');
const {qualificationHarness}=require('../app/candidate');
const M=require('../app/media'),C=require('../app/settings'),L=require('../app/library'),S=require('../app/storage');

function fixtures(){
  return Object.fromEntries(M.slots.map(n=>{
    const bytes=C.synthetic(n);
    bytes.fill(0,3900,3916);bytes[3820]=n;
    return [n,M.pack(M.seal(bytes))];
  }));
}
async function scenario(browser,url,stop){
  const ctx=await browser.newContext(),original=fixtures(),trace=[];
  let tab,other,interrupted=false;
  async function page(){
    const p=await ctx.newPage();
    await p.goto(url);
    await p.evaluate(async()=>{
      window.db=await window.storage.openStore('interruption');
      window.root=await navigator.storage.getDirectory();
      window.file=n=>root.getFileHandle('slot-'+n);
      window.raw=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
      window.read=async n=>btoa(String.fromCharCode(...new Uint8Array(await (await (await file(n)).getFile()).arrayBuffer())));
    });
    return p;
  }
  const store={
    read:()=>tab.evaluate(()=>db.read()),
    stage:(b,files)=>tab.evaluate(([b,f])=>db.stage(b,f),[b,files]),
    async commit(w){w.version=await tab.evaluate(async v=>{await db.commit(v);return v.version},w)}
  };
  const contents=async p=>p.evaluate(async()=>Object.fromEntries(await Promise.all(
    [1,2,3,4].map(async n=>[n,await window.read(n)]))));
  async function interrupt(phase){
    if(stop!==phase)return;
    interrupted=true;
    await tab.close();
    throw Error('Closed test tab at '+phase);
  }
  async function harness(){
    const entries=M.slots.map(n=>({
      kind:'file',name:M.filename(n),queryPermission:()=> 'prompt',
      isSameEntry(other){return other===this||other.entry===this},
      async getFile(){
        const bytes=M.unpack(await tab.evaluate(i=>window.read(i),n));
        return {name:this.name,size:bytes.length,arrayBuffer:()=>bytes.buffer};
      }
    }));
    function pick(n){
      assert.equal(n,4);
      let permission='prompt';
      return {...entries[3],entry:entries[3],queryPermission:()=>permission,
        requestPermission(){trace.push('grant');return permission='granted'},
        async createWritable(options){
          trace.push('open');
          await tab.evaluate(async opts=>{window.stream=await (await file(4)).createWritable(opts)},options);
          await interrupt('open');
          return {
            async write(bytes){
              trace.push('stage');
              await tab.evaluate(s=>stream.write(raw(s)),M.pack(bytes));
              assert.deepEqual(await contents(other),original);
              await interrupt('stage');
              if(stop==='competition'){
                const outcome=await other.evaluate(async()=>{
                  try{
                    const second=await (await file(4)).createWritable({mode:'exclusive'});
                    await second.abort();return 'opened';
                  }catch(e){return e.name}
                });
                trace.push(outcome);
              }
            },
            async close(){
              trace.push('close');
              if(stop==='closing'){
                // Dispatch close without waiting for its result. Either complete original
                // or complete planned bytes may survive. Never accept partial content.
                await tab.evaluate(()=>{window.pending=stream.close();pending.catch(()=>{})});
                await interrupt('closing');
              }
              await tab.evaluate(()=>stream.close());
              await interrupt('close');
            },
            async abort(){
              if(!tab.isClosed())await tab.evaluate(()=>stream.abort());
            }
          };
        }};
    }
    const dirs=M.path.map((name,i)=>({kind:'directory',name,queryPermission:()=> 'prompt',
      getDirectoryHandle:k=>dirs[i+1]?.name===k?dirs[i+1]:null,getFileHandle:k=>entries.find(f=>f.name===k)}));
    const observer={synthetic:true,exclusive:()=>true,offDevice:()=>true,fileScope:()=>true,sentinels:()=>true,
      async verifiedCopy(id,files){
        const saved=await other.evaluate(()=>db.read());
        await S.verifySnapshot(saved.backups.find(b=>b.id===id),files);
        return true;
      }};
    return qualificationHarness(dirs[0],pick,observer);
  }
  try{
    tab=await page();
    await tab.evaluate(async files=>{
      for(const [n,data] of Object.entries(files)){
        const handle=await root.getFileHandle('slot-'+n,{create:true});
        const w=await handle.createWritable();await w.write(raw(data));await w.close();
      }
    },original);
    other=await page();
    const w=L.workspace(),s=C.decoded(M.unpack(original[4]),4).s;
    w.drafts[4]={local:{...s,ab1:3},over:{},rid:null,exception:false};
    await store.commit(w);
    const h=await harness(),p=await h.prepare(w,store,[4]);
    const after={...original,4:p.plans[4].output};
    assert.notEqual(after[4],original[4]);
    if(stop==='competition'){
      await h.run(w,store,p,true);
      assert.deepEqual(trace,['grant','open','stage','NoModificationAllowedError','close']);
      assert.deepEqual(await contents(other),after);
      assert.equal((await store.read()).cardOperation,null);
    }else{
      await assert.rejects(h.run(w,store,p,true),/Closed test tab/);
      assert.ok(interrupted);
      const previous=trace.slice();
      await other.close();
      tab=await page();other=await page();
      const next=await harness(),saved=await store.read();
      const result=await next.reconcile(saved,store);
      assert.equal(result.recorded[4],'Attempted · unverified');
      const actual=await contents(other);
      const committed=stop==='close'||(stop==='closing'&&actual[4]===after[4]);
      assert.deepEqual(result.observed,{1:'Original',2:'Original',3:'Original',4:committed?'Matches plan':'Original'});
      assert.deepEqual(actual,committed?after:original);
      if(stop==='closing')console.log('Interrupted close observation · '+result.observed[4]);
      await assert.rejects(next.prepare(saved,store,[4]),/interrupted/);
      await assert.rejects(next.acknowledge(saved,store,result,false));
      await next.acknowledge(saved,store,result,true);
      assert.equal((await store.read()).cardOperation,null);
      assert.deepEqual(trace,previous);
    }
    console.log('Chrome private storage passed · '+stop+' · '+trace.join(' / '));
  }finally{await ctx.close()}
}
(async()=>{
  const {assets}=build();
  const pageScript=assets['app.js'].replace('load("./main")})();','window.storage=load("./storage")})();');
  assert.notEqual(pageScript,assets['app.js']);
  const server=await preview(0,[],new Set(),{'index.html':'<!doctype html><script src="/app.js"></script>','app.js':pageScript});
  let browser;
  try{
    browser=await chromium.launch({channel:'chrome'});
    for(const phase of ['open','stage','closing','close','competition'])
      await scenario(browser,'http://127.0.0.1:'+server.address().port+'/',phase);
  }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e.stack.slice(0,1100));process.exitCode=1});
