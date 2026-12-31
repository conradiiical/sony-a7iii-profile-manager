'use strict';
// V13 only. No filesystem or browser entry point. Only the six fixed edits
// below can reach an injected adapter. Keep the V12 pair as read-only controls.
const {slots,original,equal,check,seal}=require('../app/media');
const {roundTrip}=require('./video-trial.cjs');

const trials={
  A:{
    1:{bytes:[[0x5be,2,3],[0x5c0,7,8]],expect:{Playback:'24p',Capture:'120 fps'}},
    3:{bytes:[[0x5c0,7,4]],expect:{Capture:'8 fps'}},
    4:{bytes:[[0x2d8,2,1]],expect:{'Focus mode':'MF'}}
  },
  B:{
    // Set both format flags and synchronize the shared and 4K rate pairs.
    // The original HD bank must remain 30p 50M.
    1:{bytes:[[0x29f,0,4],[0x2a1,1,6],[0x29d,2,3],[0x295,10,14],[0x4af,2,3],[0x4b1,11,14]],
      expect:{'File format':'XAVC S 4K','Record setting':'24p 100M','XAVC S HD':'30p 50M'}},
    2:{bytes:[[0x47b,0,1]],expect:{Proxy:'On'}},
    3:{bytes:[[0x2a5,1,0]],expect:{'Audio recording':'Off','Audio level':'Unavailable','Movie level':'31'}}
  }
};
function inspect(c,n,b,after={}){
  const {family,fields}=original(b,n),sq=c==='A';
  check(family===(sq?'S&Q':'Movie'),'Wrong video family');
  check(!fields.some(f=>['Unknown','Conflict','Inferred'].includes(f.grade)),'Unverified video field');
  const actual=new Map(fields.map(f=>[f.name,f.value]));
  const context=sq?{
    Playback:'30p',Capture:'60 fps','Exposure mode':'S · Shutter priority',
    'AF drive speed':n<=2?'Fast':'Slow','AF tracking':n<=2?'Standard':'Responsive',
    'Focus area':n===4?'Zone':'Center','Audio recording':'Off'
  }:{
    'Record setting':'30p 50M','Exposure mode':'M · Manual',SteadyShot:'On',
    Adjustment:n===1?'Auto':'Manual','Focal length':n<=2?'8 mm':'50 mm',
    'Audio recording':'On','Audio level':'31'
  };
  const expected={'File format':'XAVC S HD','Focus mode':'AF-C',Proxy:'Off','Picture Profile':'Off',...context,...after};
  for(const [name,value] of Object.entries(expected))check(actual.get(name)===value,'Unexpected M'+n+' '+name);
}
function prepareBatch(card,backup){
  check(card==='A'||card==='B','Unsupported card');
  const jobs=trials[card],baseline={},output={},preview={};
  for(const n of slots){
    const before=baseline[n]=roundTrip(backup[n],n);
    inspect(card,n,before);
    const job=jobs[n];
    if(!job)continue;
    const out=before.slice();
    for(const [i,from,to] of job.bytes){
      check(out[i]===from,'Unexpected source code');
      out[i]=to;
    }
    seal(out);
    for(let i=0;i<4096;i++){
      if(i===53)continue;
      const edit=job.bytes.find(([at])=>at===i);
      check(out[i]===(edit?edit[2]:before[i]),'Unexpected edit');
    }
    inspect(card,n,out,job.expect);
    output[n]=out;
    preview[n]=out.slice();
  }
  const [ref,control]=card==='A'?[1,2]:[3,4];
  check(equal(baseline[ref].subarray(54,4096),baseline[control].subarray(54,4096)),'V12 control differs');
  let spent=false;
  return {preview,async run({read,replace},approved){
    check(!spent,'Trial already attempted');
    spent=true;
    check(Object.keys(approved).join()===Object.keys(output).join(),'Incorrect selection');
    for(const n of slots)if(output[n])check(equal(output[n],approved[n]),'Preview differs');
    const expected={...baseline};
    async function verify(){
      for(const n of slots)check(equal(expected[n],await read(n)),'Unexpected M'+n+' readback');
    }
    await verify();
    for(const n of slots)if(output[n]){
      await replace(n,baseline[n].slice(),output[n].slice());
      expected[n]=output[n];
      await verify();
    }
  }};
}
module.exports={prepareBatch};
