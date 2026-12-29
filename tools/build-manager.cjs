'use strict';
const fs=require('node:fs'),crypto=require('node:crypto');
process.chdir(__dirname+'/..');
const read=f=>fs.readFileSync(f,'utf8');
// The hidden tools are exercised separately in an in-memory test preview.
// Lab code is stripped from static assets, not controlled by an app preference.
function build(extended=false,lab=extended,trial=false,round=false){
if(typeof round!=='boolean'||(round&&(lab||trial)))throw Error('Invalid qualification build');
if(typeof trial!=='boolean'||(trial&&lab))throw Error('Invalid trial build');
if(typeof lab!=='boolean'||typeof extended!=='boolean'||(extended&&!lab))throw Error('Invalid build');

const files=['palette','columns','media','source','folder','settings','packages','workflow','compiler','library','storage','card',...(lab?['transaction']:[]),'art','main'];
const sources={'../editor/web/a7iii/campro':read('editor/web/a7iii/campro.js'),'../docs/factory.json':'module.exports='+read('docs/factory.json')};
for(const f of files)sources['./'+f]=read('app/'+f+'.js');
// In-memory tests only. No runtime switch, native card picker or stored user handles.
if(round||trial){
  if(round){
    sources['./batch']=read('app/batch.js');
    sources['./batch-ui']=read('app/batch-ui.js');
    sources['./destination']=read('tests/batch-rig.cjs');
    sources['./folder']=sources['./folder'].replace("window.showDirectoryPicker","require('./destination').backup");
  }else{
    sources['./pilot']=read('app/pilot.js');
    sources['./rig']=read('tests/m4-rig.cjs');
  }
  sources['./write-checks']=read('app/write-checks.js');
  const M=require('../app/media'),C=require('../app/settings'),samples={};
  for(const n of M.slots){
    const b=C.synthetic(n);
    b.fill(0,3900,3916);b[3820]=n;
    if(trial&&n===4)b[409]=3;
    samples[n]=M.pack(M.seal(b));
  }
  sources['./samples']='module.exports='+JSON.stringify(samples);
}
for(const name of Object.keys(sources)){
  const body=sources[name]
    .replace(/\/\* @round \*\/([\s\S]*?)\/\* @endRound \*\//g,(_,code)=>round?code:'')
    .replace(/\/\* @shared \*\/([\s\S]*?)\/\* @endShared \*\//g,(_,code)=>trial||round?code:'')
    .replace(/\/\* @withFolder \*\/([\s\S]*?)\/\* @endFolder \*\//g,(_,code)=>trial?'':code)
    .replace(/\/\* @normal \*\/([\s\S]*?)\/\* @defaultEnd \*\//g,(_,code)=>trial||round?'':code)
    .replace(/\/\* @trial \*\/([\s\S]*?)\/\* @done \*\//g,(_,code)=>{
      const [test,normal='']=code.split('/* @otherwise */?? ');
      return trial?test:normal;
    }).replace(/\/\* @lab \*\/([\s\S]*?)\/\* @end \*\//g,(_,test)=>lab?test:'');
  if(/\/\* @(lab|end|round|shared|withFolder|trial|done|otherwise|normal|defaultEnd)/.test(body))throw Error('Unpaired lab section '+name);
  sources[name]=body;
}
sources['./main']=sources['./main'].replace('__EXTENDED__',String(extended));
const scripts='(()=>{const cache={},modules={'+Object.entries(sources).map(([k,v])=>
  JSON.stringify(k)+':function(module,require){\n'+v+'\n}').join(',')+
  '};function load(k){if(!cache[k]){cache[k]={exports:{}};modules[k](cache[k],load)}return cache[k].exports}load("./main")})();';
if(round&&/showOpenFilePicker|showDirectoryPicker\(|serviceWorker\.register|\.\/pilot/.test(scripts))throw Error('Unexpected picker or cache');
if(!round&&/\.\/batch|\.\/destination|batch-1|batchStep/.test(scripts))throw Error('Batch code in standard build');
if(!round&&!trial&&/\.\/pilot|\.\/rig|\.\/write-checks|pilotDialog|showOpenFilePicker|selected\.createWritable/.test(scripts))throw Error('Trial in normal build');
if(!lab&&/qualificationHarness|physicalReader|Simulated SD card|Simulate install|T\.virtual|scanDemo|Demo mode|writeColumn|\.\/transaction/.test(scripts))throw Error('Non-release code in browser build');
const assets={'index.html':read('app/index.html'),'app.js':scripts,'style.css':read('app/style.css'),
  'icon.svg':read('app/icon.svg'),'manifest.webmanifest':read('app/manifest.webmanifest')};
const hash=text=>crypto.createHash('sha256').update(text).digest('hex');
const version=hash(JSON.stringify(assets)+read('app/sw.js')).slice(0,16);
assets['app.js']=scripts.replace('__BUILD_ID__',version);
const integrity=Object.fromEntries(Object.entries(assets).map(([name,body])=>[name,hash(body)]));
assets['sw.js']=read('app/sw.js').replace('VERSION',version).replace('ASSETS',JSON.stringify(integrity));
return {assets,version};
}
module.exports=build;
if(require.main===module){
const {assets,version}=build();
fs.mkdirSync('dist',{recursive:true});
for(const [k,v] of Object.entries(assets))fs.writeFileSync('dist/'+k,v);
console.log('Offline build '+version);
}
