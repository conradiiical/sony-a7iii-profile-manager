'use strict';
// Separate, short-lived test page. Only SHA-256 references reach the bundle.
// The operator selects the independent originals again in the browser.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const M=require('../app/media'),preview=require('./preview.cjs');
function page(full){
  const round=full?'K':'J',title=full?'Initialize all four memories':'Initialize missing memories';
  return `<!doctype html><html lang="en"><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; base-uri 'none'; form-action 'none'">
<title>Round ${round} · ${title}</title><link rel="stylesheet" href="/style.css">
<main><small>α7 III &nbsp; / &nbsp; DISPOSABLE CARD TRIAL &nbsp; / &nbsp; ROUND ${round}</small>
<h1>${title}</h1>
<p>${full?'Create SETTING and 7M3N under PRIVATE/SONY, then M1–M4. Only use the freshly formatted disposable card.':'Keep M1 unchanged. Create M2, M3 and M4 from verified Mac originals.'}</p>
<p>Close other editors. Chrome requests edit access to the selected card. Keep it connected through verification. An interruption can leave empty or partially completed slots. No automatic retries or cleanup.</p>
<button id="backup">Select Mac originals</button> <button id="card" disabled>Review SD card</button>
<p role="status" id="status">Start with the folder containing all four Mac copies.</p>
<section id="review" hidden><h2 id="destination"></h2><div id="slots"></div>
<button id="cancel">Cancel</button> <button id="commit">${full?'Create folders and M1–M4':'Create M2, M3 and M4'}</button></section>
</main><script src="/app.js"></script></html>`;
}
const css=`body{background:#131518;color:#f1f2f3;font:16px/1.5 system-ui}
main{max-width:760px;margin:6vh auto;padding:32px}small,#status{color:#ffb37a}h1{margin:.4em 0}
button{background:#343940;color:white;font:inherit;font-weight:600;padding:10px 18px;border:0;border-radius:6px;cursor:pointer}
button:disabled{opacity:.45;cursor:default}#commit{background:#ffad68;color:#17191d}
p{max-width:72ch}#slots p{border-top:1px solid #3d4146;padding-top:10px}code{display:block;color:#b6c5d0;font-size:13px;overflow-wrap:anywhere}`;
function ui({origin,end,hashes,mediaHash}){
  const full=mediaHash!==null,trial=full?'round-k':'round-j';
  const get=id=>document.getElementById(id);
  const status=text=>get('status').textContent=text;
  const guard=async()=>{
    if(location.origin!==origin||window!==top||!isSecureContext||Date.now()>=end||
       navigator.serviceWorker?.controller||!navigator.locks)throw Error('Trial scope changed or expired.');
  };
  let originals,plan;
  function lock(){for(const b of document.querySelectorAll('button'))b.disabled=true}
  function stop(e){lock();status('Stopped. '+e.message+' Inspect the card before any further action.')}
  get('backup').onclick=async()=>{
    lock();
    try{
      await guard();
      originals=await showDirectoryPicker({id:trial+'-backup',mode:'read'});
      status('Mac folder selected · '+originals.name+'. Now select the entire disposable SD card.');
      get('card').disabled=false;
    }catch(e){stop(e)}
  };
  get('card').onclick=async()=>{
    lock();
    try{
      await guard();
      const root=await showDirectoryPicker({id:trial+'-card',mode:'readwrite'});
      status(full?'Checking the formatted card and four Mac originals…':'Verifying M1, the empty positions and the Mac originals…');
      plan=await load('./initialize-missing').review(root,originals,hashes,guard,mediaHash);
      get('destination').textContent=plan.location;
      for(const entry of plan.saved){
        const p=document.createElement('p'),code=document.createElement('code');
        p.textContent=(!full&&entry.slot===1?'Preserve M1':'Create M'+entry.slot)+' · '+entry.summary;
        code.textContent=entry.hash;p.append(code);get('slots').append(p);
      }
      status(full?'Review ready. Sony α7 III layout verified. No folders or memories created yet.':'Review ready. M1 matches its backup. M2–M4 are absent. No card files created yet.');
      get('review').hidden=false;
      get('cancel').disabled=get('commit').disabled=false;
    }catch(e){stop(e)}
  };
  get('cancel').onclick=()=>{lock();plan.cancel();status('Cancelled. No files created.')};
  get('commit').onclick=async()=>{
    lock();
    try{
      await navigator.locks.request(trial,{ifAvailable:true},async owned=>{
        if(!owned)throw Error('Another review is active.');
        await plan.initializeMissing(true,(slot,message)=>status(message+' · M'+slot));
      });
      status(full?'Readback verified. Created both folders and verified M1–M4.':'Readback verified. M1 unchanged. Created and verified M2, M3 and M4.');
    }catch(e){stop(e)}
  };
}
function hashesFrom(folder){
  const dir=fs.realpathSync(folder);
  if(fs.statSync(dir).dev!==fs.statSync(__dirname).dev)throw Error('Use independent Mac originals.');
  return M.slots.map(n=>{
    const f=path.join(dir,M.filename(n));
    if(!fs.lstatSync(f).isFile()||fs.statSync(f).size!==4608)throw Error('Unexpected source.');
    const b=fs.readFileSync(f);M.original(b,n);
    return crypto.createHash('sha256').update(b).digest('hex');
  });
}
async function launch(hashes,mediaHash=null){
  if(mediaHash!==null&&!/^[0-9a-f]{64}$/.test(mediaHash))throw Error('Missing formatted card fingerprint.');
  if(hashes.length!==4||hashes.some(h=>!/^[a-f0-9]{64}$/.test(h)))throw Error('Invalid trial.');
  const modules=['media','card-directory','marker','initialize-missing'].map(k=>['./'+k,'app/'+k+'.js']);
  if(mediaHash!==null)modules.push(['./initialize-empty','app/initialize-empty.js']);
  modules.push(['../editor/web/a7iii/campro','editor/web/a7iii/campro.js']);
  const source=modules.map(([id,file])=>JSON.stringify(id)+':function(module,require){\n'+
    fs.readFileSync(path.join(__dirname,'..',file),'utf8')+'\n}').join(',');
  const assets={},server=await preview(0,null,new Set(),assets);
  const origin='http://127.0.0.1:'+server.address().port,end=Date.now()+1800000;
  const script='(()=>{const cache={},modules={'+source+
    '};function load(k){if(!cache[k]){cache[k]={exports:{}};modules[k](cache[k],load)}return cache[k].exports}('+
    ui.toString()+')('+JSON.stringify({origin,end,hashes,mediaHash})+')})();';
  Object.assign(assets,{'app.js':script,'index.html':page(mediaHash!==null),'style.css':css});
  const timer=setTimeout(()=>server.close(),end-Date.now());
  server.on('close',()=>clearTimeout(timer));
  return {server,origin};
}
module.exports={launch,hashesFrom};
if(require.main===module){
  const full=process.argv[2]==='--round-k';
  if(full?process.argv.length!==5:process.argv.length!==4||process.argv[2]!=='--round-j')
    throw Error('Specify the round, Mac originals and (for K) the reviewed XML digest.');
  launch(hashesFrom(process.argv[3]),full?process.argv[4]:null)
    .then(({origin})=>console.log('Round '+(full?'K':'J')+' trial · '+origin));
}
