'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const build=require('../tools/build-manager.cjs'),compile=build.qualification;
const port=51150,start=Date.now()-5000,end=start+3600000;
for(const bad of [{port:0},{port:47831},{port:47832},{port:47833},{port:47834},{port:65536},{port:'5000'},{mode:'other'},
  {start:Date.now()+60000},{end:start},{end:start+8*3600000+1},{end:NaN}]){
  assert.throws(()=>compile({port,start,end,...bad}),/Invalid qualification/);
}
for(const args of [[],[true,true],[false,true],[false,false,true],[false,false,false,true]]){
  const app=build(...args).assets['app.js'];
  assert.doesNotMatch(app,/\.\/qualification|showOpenFilePicker|Verify Mac folder|Disposable card trial|verifyShell/);
}
const candidate=compile({port,start,end});
assert.deepEqual(candidate,compile({port,start,end}));
assert.notEqual(candidate.version,compile({port,start,end,mode:'standalone'}).version);
const code=candidate.assets['app.js'];
assert.doesNotMatch(code.replace('menu.remove();',''),/removeEntry|\.remove\(|\.move\(|showSaveFilePicker|navigator\.usb|sessionStorage|\.\/samples|XMLHttpRequest|WebSocket/);
assert.match(code,/showOpenFilePicker\(options\)/);
assert.equal(code.split('.createWritable(').length,3);
const config=JSON.parse(code.match(/module.exports=(\{"origin":[^\n]+\})/)[1]);
const local=require('node:module').createRequire(require.resolve('../app/standalone'));
const adapter=fs.readFileSync('app/standalone.js','utf8');
const candidateDir=build.directoryTrial();
assert.equal(candidateDir.version,build.directoryTrial().version);
assert.match(candidateDir.assets['app.js'],/a7iii-card/);
const personal=build.personal();
assert.match(personal.assets['app.js'],/async function directory\(root\)/);
assert.deepEqual(personal,build.personal());
assert.notEqual(personal.version,candidate.version);
const fixed=JSON.parse(personal.assets['app.js'].match(/module.exports=(\{"origin":[^\n]+\})/)[1]);
assert.equal(fixed.origin,'http://127.0.0.1:47832');
assert.equal(fixed.personal,true);
assert.equal(fixed.regular,true);
assert.equal(fixed.onePicker,true);
function trial(modify,settings=config){
  const ua={platform:'macOS',mobile:false,platformVersion:config.os,fullVersionList:[{brand:'Google Chrome',version:config.chrome}]};
  const w={isSecureContext:true,showOpenFilePicker(){},showDirectoryPicker(){}};w.top=w;
  const context={ua,window:w,location:{origin:'http://127.0.0.1:'+port},module:{},
    matchMedia:q=>({matches:q==='(display-mode: browser)'}),
    navigator:{locks:{},serviceWorker:{controller:{}},userAgentData:{getHighEntropyValues:async()=>ua}},
    require:k=>k==='./qualification'?settings:local(k),Date:{now:()=>start}};
  modify(context);
  vm.runInNewContext(adapter,context);
  return context.module.exports.environment();
}
(async()=>{
  await trial(()=>{});
  await trial(c=>{c.location.origin=fixed.origin;c.Date.now=()=>end+1},fixed);
  await assert.rejects(trial(()=>{},fixed),/disabled/);
  for(const bad of [
    c=>c.window.top={},c=>c.window.isSecureContext=false,c=>delete c.window.showOpenFilePicker,
    c=>delete c.window.showDirectoryPicker,c=>c.matchMedia=()=>({matches:false}),
    c=>c.location.origin='http://127.0.0.1:47831',c=>c.location.origin='https://example.invalid',
    c=>delete c.navigator.serviceWorker.controller,c=>delete c.navigator.locks,c=>delete c.navigator.userAgentData,
    c=>c.ua.platform='Windows',c=>c.ua.platformVersion='other',c=>c.ua.mobile=true,
    c=>c.ua.fullVersionList[0].version='other',c=>c.ua.fullVersionList[0].brand='Chromium',
  ]){
    await assert.rejects(trial(c=>{c.location.origin=fixed.origin;bad(c)},fixed),/disabled/);
    await assert.rejects(trial(bad),/disabled|expired/);
  }
  for(const now of [start-1,end])await assert.rejects(trial(c=>c.Date.now=()=>now),/expired/);
  console.log('Personal and Round C environment, time bounds, deterministic assets, release isolation and capability checks passed');
})().catch(e=>{console.error(e);process.exitCode=1});
