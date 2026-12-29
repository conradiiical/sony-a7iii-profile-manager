'use strict';
const fs=require('node:fs'),crypto=require('node:crypto');
process.chdir(__dirname+'/..');
const read=f=>fs.readFileSync(f,'utf8');
// The hidden tools are exercised separately in an in-memory test preview.
// Lab code is stripped from static assets, not controlled by an app preference.
function build(extended=false,lab=extended){
if(typeof lab!=='boolean'||typeof extended!=='boolean'||(extended&&!lab))throw Error('Invalid build');

const files=['palette','columns','media','source','folder','settings','packages','workflow','compiler','library','storage','card',...(lab?['transaction']:[]),'art','main'];
const sources={'../editor/web/a7iii/campro':read('editor/web/a7iii/campro.js'),'../docs/factory.json':'module.exports='+read('docs/factory.json')};
for(const f of files)sources['./'+f]=read('app/'+f+'.js');
for(const name of Object.keys(sources)){
  const body=sources[name].replace(/\/\* @lab \*\/([\s\S]*?)\/\* @end \*\//g,(_,test)=>lab?test:'');
  if(/\/\* @(lab|end)/.test(body))throw Error('Unpaired lab section '+name);
  sources[name]=body;
}
sources['./main']=sources['./main'].replace('__EXTENDED__',String(extended));
const scripts='(()=>{const cache={},modules={'+Object.entries(sources).map(([k,v])=>
  JSON.stringify(k)+':function(module,require){\n'+v+'\n}').join(',')+
  '};function load(k){if(!cache[k]){cache[k]={exports:{}};modules[k](cache[k],load)}return cache[k].exports}load("./main")})();';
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
