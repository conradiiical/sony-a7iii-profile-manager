const {chromium}=require('playwright'), assert=require('node:assert/strict'),path=require('path');
const url=require('url').pathToFileURL(path.resolve(__dirname,'../../../private/Camset A7 III.html')).href;
(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
const page=await browser.newPage({viewport:{width:1280,height:850}});
page.setDefaultTimeout(3000);
const errors=[];
page.on('pageerror',e=>{console.error(e);errors.push(e)});
page.on('request',r=>{if(r.url()!==url)errors.push(r.url())});
await page.goto(url);
await page.screenshot({path:path.join(__dirname,'../../../private/check.png')});
const get=fn=>page.evaluate(fn);
assert.equal(await get(()=>profiles.length),228);
assert.deepEqual(await get(()=>profiles.slice(224).map(p=>[p.fields[14].value,...p.fields.slice(380,382).map(f=>f.value),p.fields[380].note])),[
 ['Spot','Standard','Center',''],['Spot','Large','Center',''],['Spot','Large','Focus Point Link',''],
 ['Entire Screen Avg.','Large','Focus Point Link','Stored · inactive']]);
assert.equal(await get(()=>profiles.slice(0,224).every(p=>p.fields[380].value==='Standard'&&p.fields[381].value==='Center')),true);
assert.deepEqual(await get(()=>profiles.slice(220,224).map(p=>{
 const m=p.fields[14],f=p.fields.at(-1);
 return [m.value,m.grade,f.value,f.grade,f.note];
})),[
 ['Multi','Tested','On','Tested',''],['Multi','Tested','Off','Tested',''],
 ['Center','Tested','Off','Tested','Stored · inactive'],['Highlight','Tested','Off','Tested','Stored · inactive']]);
assert.equal(await get(()=>profiles.slice(0,220).every(p=>p.fields.at(-1).value==='On')),true);
assert.deepEqual(await get(()=>profiles.slice(216,220).map(p=>[p.fields[8].value,p.fields[8].grade,p.fields[10].value,p.fields[55].value])),[
 ['Flexible Spot: S','Tested','Cloudy','3200, 2400'],['Flexible Spot: S','Tested','Cloudy','4700, 2400'],
 ['Flexible Spot: S','Tested','Cloudy','4700, 1727'],['Flexible Spot: M','Tested','Cloudy','3200, 2400']]);
assert.deepEqual(await get(()=>profiles.slice(212,216).map(p=>[p.fields[8].value,p.fields[8].grade,p.fields[10].value])),[
 ['Flexible Spot: S','Tested','Auto'],['Flexible Spot: L','Tested','Shade'],
 ['Expand Flexible Spot','Tested','Custom 1'],['Zone','Tested','C.Temp./Filter']]);
assert.deepEqual(await get(()=>[85,86,89,90,105,106].map(i=>profiles[215].fields[i].value)),['A3','M1','B1','M2','B2','G3']);
assert.deepEqual(await get(()=>profiles.slice(208,212).map((p,i)=>{
 const start=[85,89,105,12][i];
 return [p.fields[10].value,...p.fields.slice(start,start+2).map(f=>f.value),p.fields[5].value,p.fields[8].value];
})),[
 ['Daylight','A1.5','G0.75','16000','Flexible Spot: M'],
 ['Shade','B2.5','M1.25','16000','Flexible Spot: M'],
 ['Custom 1','A0.5','M0.5','16000','Flexible Spot: M'],
 ['C.Temp./Filter','B0.5','G1.75','16000','Flexible Spot: M']]);
assert.deepEqual(await get(()=>[85,86,89,90,105,106].map(i=>profiles[211].fields[i].value)),['A3','M1','B1','M2','B2','G3']);
await page.click('[data-set="Round 52"]');
assert.deepEqual(await get(()=>profiles.slice(204,208).map(p=>[83,84,87,88].map(k=>p.fields[k].value))),[
 ['0','0','0','0'],['A0.5','0','0','0'],['A0.5','G0.25','0','0'],['B1.5','M0.75','A2.5','G1.5']]);
await page.selectOption('#filter','diff');
assert.equal(await page.locator('tbody tr[id]').count(),4);
await page.click('[data-set="Round 50"]');
const info=await get(()=>profiles.map(p=>p.fields.map(f=>f.value)));
assert.deepEqual(info.slice(16,20).map(a=>a[2]),['1/125 s','30 s','1/125 s','1/2 s']);
assert.deepEqual(info.slice(4).map(a=>a[0][0]).join(''),'MMMMMMMMAAAAMASP'+'M'.repeat(208));
assert.deepEqual(info.slice(12,16).map(a=>a.slice(4,7)),[['100','6400','1/125 s'],['400','6400','1/125 s'],['100','25600','1/125 s'],['100','6400','1/1000 s']]);
assert.deepEqual(info.slice(4,8).map(a=>a[3]),['100','400','1600','6400']);
assert.deepEqual(info.slice(16,20).map(a=>a[1]),['ƒ/4','ƒ/4','ƒ/2.8','ƒ/2.8']);
assert.deepEqual(info.slice(0,4).map(a=>a[55]),[3800,3200,3800,3800].map(v=>v+', 2400'));
assert.equal(await get(()=>profiles.slice(0,44).every(p=>p.fields[11].value==='5600 K' && p.fields[11].note.includes('inactive') && p.fields[11].grade==='Inferred')),true);
assert.deepEqual(info.slice(200,204).map((a,i)=>[a[129],a[208+25*i],a[209+25*i]]),[
 ['PP4','ITU709(800%)','Black & White'],['PP5','HLG','709'],['PP6','HLG1','BT.2020'],['PP7','HLG3','709']]);
assert.equal(await get(()=>profiles.slice(200,204).every((p,i)=>{
 const prev=profiles[199+i].bytes.slice();
 prev[0x313]=4+i;prev[0x329+2*i]=[10,16,13,15][i];prev[0x399+2*i]=[9,21,22,21][i];
 return p.bytes.slice(54,4096).every((v,j)=>v===prev[j+54]) &&
 [129,208+25*i,209+25*i].every(k=>p.fields[k].grade==='Tested');
})),true);
await page.selectOption('#filter','diff');
assert.equal(await page.locator('tbody tr[id]').count(),7);
await page.click('[data-set="Round 49"]');
assert.deepEqual(info.slice(196,200).map(a=>[a[129],a[308],a[333],a[358]]),[
 ['PP8','Movie','S-Log3','HLG2'],['PP8','Cine3','S-Log3','HLG2'],
 ['PP9','Cine4','Cine3','HLG2'],['PP10','Cine4','Cine3','ITU709']]);
assert.equal(await get(()=>profiles.slice(196,200).every((p,i)=>{
 const j=[305,305,330,355][i];
 const prev=profiles[i+195].bytes;
 const diff=Array.from({length:4042},(_,k)=>k+54).filter(k=>p.bytes[k]!==prev[k]);
 return diff.length===[23,4,27,26][i]&&diff.every(k=>k===0x313||(k>=0x523&&k<=0x5b7&&k%2)) &&
 p.fields.slice(j,j+25).every((f,k)=>f.grade===(k===3?(i===1||i===2?'Tested':'Supported'):i===0&&[10,11].includes(k)?'Inferred':'Pattern'));
})),true);
assert.equal(await get(()=>profiles[199].fields.slice(305,380).every((f,k)=>f.raw!==profiles[195].fields[k+305].raw)
 && profiles[198].fields[308].grade==='Tested' && profiles[198].fields[333].grade==='Tested'),true);
for(let i=0;i<4;i++){
 const start=[305,305,330,355][i];
 assert.deepEqual(info[196+i].slice(start,start+25),['+9','+12','−7',['Movie','Cine3','Cine3','ITU709'][i],'Pro','Wide','−5',
 i===0||i===3?'Auto':'Manual','95%','Low',i?'85%':'95%',i?'−3':'+5','+1','−2','+3','−4','+5','−6','+4','Manual','−1','Type5','6','3','2']);
}
await page.selectOption('#filter','diff');
assert.equal(await page.locator('tbody tr[id]').count(),55);
await page.click('[data-set="Round 48"]');
assert.deepEqual(info.slice(192,196).map(a=>a[129]),['PP7','PP8','PP9','PP10']);
assert.equal(await get(()=>profiles.slice(192,196).every((p,i)=>{
 const prev=profiles[191+i].bytes;
 const diff=Array.from({length:4042},(_,j)=>j+54).filter(j=>prev[j]!==p.bytes[j]);
 return p.fields[129].grade==='Tested' && (i===0?diff.length===46:
 diff.join()===[[],[0x313,0x55f],[0x313,0x52b,0x55b],[0x313,0x52d,0x551,0x557,0x593]][i].join());
})),true);
for(let k=0;k<10;k++){
 const g=['Movie','Still','ITU709','ITU709','Cine1','Cine2','S-Log2','S-Log3','S-Log3','HLG2'][k];
 const c=['Movie','Still','Pro','ITU709 Matrix','Cinema','Cinema','S-Gamut','S-Gamut3.Cine','S-Gamut3','BT.2020'][k];
 assert.deepEqual(info[195].slice(130+k*25,155+k*25),['0','0','0',g,c,'Middle','0',k===9?'Manual':'Auto','100%','Mid',k===9?'100%':'95%',[0,2,3].includes(k)?'0':'+5',...Array(6).fill('0'),[6,7,8].includes(k)?'−7':'0','Auto','0','Type3','7','0','0']);
}
assert.equal(await get(()=>profiles[195].fields[362].note.includes('Knee off')&&profiles[192].fields[358].grade==='Inferred'),true);
await page.check('#factory');
assert.equal(await page.locator('.factory-value').count(),250);
await page.selectOption('#filter','diff');
assert.equal(await page.locator('tbody tr[id]').count(),8);
assert.equal(await page.locator('.factory-value').count(),7);
await page.uncheck('#factory');
await page.click('[data-set="Round 47"]');
assert.deepEqual(info.slice(188,192).map((a,i)=>{
 const j=i<2?180:280;
 return [a[129],a[j+3],a[j+4],a[j+10],...a.slice(j+18,j+25)];
}),[
 ['PP3','Still','ITU709 Matrix','95%','0','Auto','0','Type3','7','0','0'],
 ['PP3','Still','ITU709 Matrix','95%','+6','Manual','+2','Type1','1','5','3'],
 ['PP7','Cine2','Cinema','95%','−6','Manual','−2','Type5','6','2','1'],
 ['PP7','Cine2','Cinema','95%','0','Auto','−2','Type5','6','2','1']]);
assert.equal(await get(()=>profiles.every((p,i)=>{
 let prior=1;
 for(let j=54;j<1078;j++)prior+=p.bytes[j]<<((j-54)%8);
 const predicted=p.fields.slice(305,380);
 return !p.issues.length && ((prior&255)===p.bytes[53])===(i<189||i===212) && // Round 54 M1 also matches the older partial sum.
 predicted.length===75 && new Set(predicted.map(f=>f.offsets[0])).size===75 &&
 predicted.every((f,k)=>['Tested','Supported','Inferred','Pattern'].includes(f.grade)&&f.offsets[0]===
 0x523+6*[0,10,11,1,9,2,3,4,5,6,7,8,12,13,14,15,16,17,18,19,20,21,22,23,24][k%25]+2*Math.floor(k/25));
})),true);
assert.equal(await get(()=>profiles.slice(188,192).every((p,i)=>{
 const j=i<2?180:280;
 return [3,4,10,11,18,19].every(k=>p.fields[j+k].grade==='Tested') &&
 p.fields.slice(j+20,j+25).every(f=>i===0||i===3?f.note.includes('inactive Detail'):!f.note&&f.grade==='Tested');
})),true);
await page.selectOption('#filter','diff');
assert.equal(await page.locator('tbody tr[id]').count(),28);
await page.click('[data-set="Round 46"]');
assert.deepEqual(info.slice(184,188).map((a,i)=>a.slice(i<2?183:283,i<2?198:298)),[
 ['Movie','Movie','Wide','0','Auto','90%','Low','95%','0',...Array(6).fill('0')],
 ['Movie','Movie','Narrow','+6','Manual','90%','Low','80%','−4','+1','+2','+3','+4','+5','+6'],
 ['Movie','Movie','Middle','0','Manual','100%','Mid','100%','+4',...Array(6).fill('0')],
 ['Movie','Movie','Wide','−6','Auto','100%','High','100%','+4','−1','−2','−3','−4','−5','−7']]);
assert.equal(await get(()=>profiles.slice(184,188).every((p,i)=>{
 const start=i<2?180:280;
 return !p.issues.length && p.fields.slice(start,start+18).every((f,k)=>{
   const inactive=(i===0||i===3)?[10,11]:[8,9];
   return inactive.includes(k)?f.note.includes('inactive Knee'):!f.note&&f.grade==='Tested';
 }) && p.fields.slice(130,148).slice(5).every(f=>f.grade==='Inferred'&&f.note.includes('not selected'));
})),true);
assert.deepEqual(await get(()=>{
 const b=profiles[184].bytes.slice();
 b[0x35f]=1;b[0x37b]=12;b[0x3c1]=8;
 return [188,190,192].map(i=>{const f=parseProfile(b).fields[i];return [f.value,f.grade]});
}),[['92.5%','Inferred'],['105%','Inferred'],['Code 8','Unknown']]);
await page.selectOption('#filter','diff');
assert.equal(await page.locator('tbody tr[id]').count(),25);
await page.click('[data-set="Round 45"]');
assert.deepEqual(info.slice(180,184).map((a,i)=>[a[129],...a.slice(i<2?180:280,i<2?185:285)]),[
 ['PP3','0','0','0','ITU709','Pro'],['PP3','+3','+5','−3','Cine1','Pro'],
 ['PP7','0','0','0','Movie','Movie'],['PP7','+3','+5','−3','Movie','Still']]);
assert.equal(await get(()=>{
 const b=profiles[179].bytes.slice();
 return profiles.slice(180,184).every((p,i)=>{
 const delta=[{0x313:3},{0x319:3,0x327:6,0x3a5:5,0x3b3:253},{0x313:7,0x32f:4,0x39f:5},{0x321:3,0x39f:6,0x3ad:5,0x3bb:253}][i];
 for(const [offset,value] of Object.entries(delta))b[offset]=value;
 const start=i<2?180:280;
 return p.bytes.slice(54,4096).every((v,j)=>v===b[j+54]) && p.fields[129].grade==='Tested' &&
 p.fields.slice(start,start+5).every((f,k)=>!f.note&&f.grade===(k<3||(i>=2&&(k===3||i===2))?'Tested':'Supported')) &&
 p.fields.slice(205,280).every(f=>f.grade==='Inferred');
 });
}),true);
await page.selectOption('#filter','diff');
assert.deepEqual(await page.locator('tbody tr[id] th').allTextContents(),['Picture Profile','Black Level','Saturation','Color Phase','Gamma','Black Level','Saturation','Color Phase','Gamma','Color Mode']);
await page.click('[data-set="Round 44"]');
assert.deepEqual(info.slice(176,180).map(a=>a.slice(129,133).concat(a.slice(155,158))),[
 ['PP1','−5','−5','−5','0','0','0'],['PP1','0','0','0','0','0','0'],
 ['PP2','0','0','0','0','0','0'],['PP2','0','0','0','+5','+5','+5']]);
assert.equal(await get(()=>profiles.slice(176,180).every((p,i)=>{
 const b=profiles[172].bytes.slice();b[0x313]=i<2?1:2;
 for(const o of [0x315,0x3a1,0x3af]){b[o]=i===0?251:0;b[o+2]=i===3?5:0}
 return p.bytes.slice(54,4096).every((v,j)=>v===b[j+54]) &&
 p.fields.slice(130,305).every((f,k)=>f.offsets[0]===[0x315,0x3a1,0x3af,0x323,0x393,0x331,0x33f,0x34d,0x35b,0x369,0x377,0x385,0x3bd,0x3cb,0x3d9,0x3e7,0x3f5,0x403,0x411,0x41f,0x42d,0x43b,0x449,0x457,0x465][k%25]+2*Math.floor(k/25)) &&
 p.fields.slice(130,133).every(f=>f.grade==='Tested') &&
 p.fields.slice(155,158).every(f=>f.grade==='Supported');
})),true);
await page.selectOption('#filter','diff');
assert.deepEqual(await page.locator('tbody tr[id] th').allTextContents(),['Picture Profile',...Array(2).fill(['Black Level','Saturation','Color Phase']).flat()]);
await page.click('[data-set="Round 43"]');
const pp43=[['0','0','0'],['+5','0','0'],['0','+5','0'],['0','0','+5']];
assert.deepEqual(info.slice(172,176).map(a=>a.slice(130,133)),pp43);
assert.deepEqual(info[170].slice(130,133),['−5','−1','+1']);
assert.deepEqual(info[0].slice(130,133),['−2','+2','+1']);
assert.equal(await get(()=>profiles.slice(172,176).every((p,i)=>{
 const b=profiles[170].bytes.slice();
 const offsets=[0x315,0x3a1,0x3af]; offsets.forEach((off,k)=>b[off]=i===k+1?5:0);
 return p.bytes.slice(54,4096).every((v,j)=>v===b[j+54]) &&
 p.fields.slice(130,133).every((f,k)=>f.grade==='Tested'&&f.offsets[0]===offsets[k]&&!f.note);
}) && profiles[171].fields.slice(130,133).every(f=>f.note.includes('not selected'))),true);
assert.deepEqual(await get(()=>[251,127].map(n=>{
 const b=profiles[172].bytes.slice(); b[0x315]=b[0x3a1]=b[0x3af]=n;
 return parseProfile(b).fields.slice(130,133).map(f=>[f.value,f.grade]);
})),[Array(3).fill(['−5','Tested']),Array(3).fill(['Code 127','Unknown'])]);
await page.selectOption('#filter','diff');
assert.deepEqual(await page.locator('tbody tr[id] th').allTextContents(),['Black Level','Saturation','Color Phase']);
assert.deepEqual(await page.locator('tbody td').allTextContents(),[0,1,2].flatMap(k=>pp43.map(a=>a[k])));
await page.click('[data-set="Round 42"]');
assert.deepEqual(info.slice(0,4).map(a=>a[129]),['PP1','PP7','PP1','PP1']);
assert(info.slice(4,168).every(a=>a[129]==='Off'));
assert.deepEqual(info.slice(168,172).map(a=>[a[125],a[126],a[129]]),[
 ['Toy Camera','Magenta','Off'],['Off','Magenta','Off'],['Off','Magenta','PP1'],['Off','Magenta','PP2']]);
assert.equal(await get(()=>profiles.slice(168,172).every((p,i)=>{
 const b=profiles[167].bytes.slice(); b[0x2af]=i===0?1:0;b[0x2b1]=4;b[0x313]=[0,0,1,2][i];
 return p.bytes.slice(54,4096).every((v,j)=>v===b[j+54]) &&
 p.fields[126].grade==='Tested'&&p.fields[129].grade==='Tested'&&p.fields[129].offsets[0]===0x313 &&
 p.fields[17].value==='Vivid' && (p.fields[17].display==='Standard')===(i!==1);
})),true);
assert.deepEqual(await get(()=>[3,4,5,6,7,8,9,10,11].map(n=>{
 const b=profiles[169].bytes.slice();b[0x313]=n;
 const f=parseProfile(b).fields[129];return [f.value,f.grade];
})),[3,4,5,6,7,8,9,10,11].map(n=>[n===11?'Code 11':'PP'+n,n===11?'Unknown':'Tested']));
await page.selectOption('#filter','diff');
assert.deepEqual(await page.locator('tbody tr[id] th').allTextContents(),['Picture Effect','Picture Profile']);
await page.click('[data-set="Round 41"]');
assert.deepEqual(info.slice(164,168).map(a=>a.slice(125,129)),[
 ['Toy Camera','Warm','Black & White','Blue'],['Toy Camera','Green','Black & White','Blue'],
 ['Partial Color','Green','Black & White','Green'],['Partial Color','Green','Black & White','Yellow']]);
assert.equal(await get(()=>profiles.slice(164,168).every((p,i)=>{
 const b=profiles[163].bytes.slice();
 [[1,2,1,2],[1,3,1,2],[6,3,1,1],[6,3,1,3]][i].forEach((v,j)=>b[0x2af+j*2]=v);
 return p.bytes.slice(54,4096).every((v,j)=>v===b[j+54]) &&
 p.fields.slice(125,129).every((f,k)=>f.grade==='Tested' &&
 (!k||f.note===(k===(i<2?1:3)?'Active':'Stored · inactive')));
})),true);
await page.selectOption('#filter','diff');
assert.deepEqual(await page.locator('tbody tr[id] th').allTextContents(),['Picture Effect','Toy Camera','Partial Color']);
await page.click('[data-set="Round 40"]');
assert(info.slice(0,160).every(a=>a.slice(126,129).join()==='Normal,Color,Red'));
assert.deepEqual(info.slice(160,164).map(a=>a.slice(125,129)),[
 ['Rich-tone Mono.','Normal','Color','Red'],['Toy Camera','Cool','Color','Red'],
 ['Posterization','Cool','Black & White','Red'],['Partial Color','Cool','Black & White','Blue']]);
assert.equal(await get(()=>profiles.slice(160,164).every((p,i)=>{
 const b=profiles[152].bytes.slice();
 [[10,0,0,0],[1,1,0,0],[3,1,1,0],[6,1,1,2]][i].forEach((v,j)=>b[0x2af+j*2]=v);
 return p.bytes.slice(54,4096).every((v,j)=>v===b[j+54]) &&
 p.fields[17].display==='Standard' && p.fields.slice(125,129).every((f,k)=>
 f.grade==='Tested'&&f.offsets[0]===0x2af+2*k&&(!k||f.note===(k===i?'Active':'Stored · inactive')));
})),true);
assert.deepEqual(await get(()=>[[126,2],[126,3],[126,4],[128,1],[128,3],[127,2]].map(([k,n])=>{
 const b=profiles[160].bytes.slice(); b[0x2af+2*(k-125)]=n;
 const f=parseProfile(b).fields[k];return [f.value,f.grade];
})),['Warm','Green','Magenta','Green','Yellow','Code 2'].map((v,i)=>[v,i===5?'Unknown':'Tested']));
await page.selectOption('#filter','diff');
assert.deepEqual(await page.locator('tbody tr[id] th').allTextContents(),['Picture Effect','Toy Camera','Posterization','Partial Color']);
await page.click('[data-set="Round 39"]');
assert.deepEqual(info.slice(156,160).map(a=>a[125]),['Toy Camera','Posterization','Soft High-key','Partial Color']);
assert.equal(await get(()=>profiles.slice(156,160).every((p,i)=>{
 const b=profiles[152].bytes.slice(); b[0x2af]=[1,3,5,6][i];
 return p.bytes.slice(54,4096).every((v,j)=>v===b[j+54]) &&
 p.fields[125].grade==='Tested' && p.fields[17].value==='Vivid' && p.fields[17].display==='Standard';
})),true);
const style39=page.locator('tbody tr[id]').filter({has:page.locator('th',{hasText:'Creative Style'})}).locator('td[data-locked="yes"]');
assert.equal(await style39.count(),4);
assert((await style39.allTextContents()).every(t=>t.startsWith('Standard')&&t.includes('Stored: Vivid')));
await page.selectOption('#filter','diff');
assert.deepEqual(await page.locator('tbody tr[id] th').allTextContents(),['Picture Effect']);
await page.click('[data-set="Round 38"]');
assert(info.slice(0,152).every(a=>a[125]==='Off'));
assert.deepEqual(info.slice(152,156).map(a=>a[125]),['Off','Pop Color','Retro Photo','High Contrast Mono.']);
assert.equal(await get(()=>profiles.slice(152,156).every((p,i)=>{
 const b=profiles[151].bytes.slice(); b[0x2af]=[0,2,4,7][i];
 return p.bytes.slice(54,4096).every((v,j)=>v===b[j+54]) &&
 p.fields[125].grade==='Tested' && p.fields[17].value==='Vivid' &&
 [17,21,22,23,56,125].every(k=>p.fields[k].note.includes('locked')===(i!==0));
})),true);
assert.deepEqual(await get(()=>[1,3,5,6,10,8,9,99].map(code=>{
 const b=profiles[152].bytes.slice(); b[0x2af]=code;
 const f=parseProfile(b).fields[125];return [f.value,f.grade];
})),['Toy Camera','Posterization','Soft High-key','Partial Color','Rich-tone Mono.','Code 8','Code 9','Code 99'].map((v,i)=>[v,i>=5?'Unknown':'Tested']));
await page.selectOption('#filter','diff');
assert.deepEqual(await page.locator('tbody tr[id] th').allTextContents(),['Picture Effect']);
await page.click('[data-set="Round 37"]');
assert.deepEqual(info.slice(148,152).map(a=>[a[56],a[57],a[124]]),[
 ['Off','Lv5','6.0 EV'],['HDR 3.0 EV','Auto','3.0 EV'],['DRO Lv3','Lv3','3.0 EV'],['Off','Lv3','3.0 EV']]);
assert.equal(await get(()=>profiles.slice(148,152).every((p,i)=>{
 const b=profiles[144].bytes.slice();
 [[13,6,0,0],[7,1,1,7],[7,4,4,0],[7,4,0,0]][i].forEach((v,k)=>b[514+2*k]=v);
 return p.bytes.slice(54,4096).every((v,j)=>v===b[j+54]) &&
 [56,57,124].every(k=>p.fields[k].grade==='Tested');
})),true);
await page.selectOption('#filter','diff');
assert.deepEqual(await page.locator('tbody tr[id] th').allTextContents(),['DRO/Auto HDR','Remembered DRO','Remembered HDR']);
await page.click('[data-set="Round 36"]');
assert.deepEqual(info.slice(144,148).map(a=>[a[56],a[124]]),[
 ['Off','—'],['HDR Auto','Auto'],['HDR 1.0 EV','1.0 EV'],['HDR 6.0 EV','6.0 EV']]);
assert.equal(await get(()=>profiles.slice(144,148).every((p,i)=>{
 const b=profiles[140].bytes.slice(); b[514]=b[520]=[0,1,3,13][i]; b[518]=i?6:0;
 return p.bytes.slice(54,4096).every((v,j)=>v===b[j+54]) &&
 [56,124].every(k=>p.fields[k].grade==='Tested');
})),true);
assert.deepEqual(await get(()=>[5,7,9,11,99].map(code=>{
 const b=profiles[147].bytes.slice(); b[514]=b[520]=code;
 const f=parseProfile(b).fields;return [f[56].value,f[56].grade,f[124].grade];
})),[2,3,4,5].map(n=>['HDR '+n+'.0 EV',...(n===3?['Tested','Tested']:['Inferred','Inferred'])]).concat([['Code 99','Unknown','Unknown']]));
await page.selectOption('#filter','diff');
assert.deepEqual(await page.locator('tbody tr[id] th').allTextContents(),['DRO/Auto HDR','Remembered HDR']);
await page.click('[data-set="Round 35"]');
const lens35=[['Auto','Auto','Auto'],['Off','Auto','Auto'],['Auto','Off','Auto'],['Auto','Auto','Off']];
assert(info.slice(0,140).every(a=>a.slice(121,124).every(v=>v==='Auto')));
assert.deepEqual(info.slice(140,144).map(a=>a.slice(121,124)),lens35);
assert.equal(await get(()=>profiles.slice(140,144).every((p,i)=>{
 const b=profiles[138].bytes.slice();
 if(i)b[[0x5d8,0x5da,0x5dc][i-1]]=1;
 return p.bytes.slice(54,4096).every((v,j)=>v===b[j+54]) &&
 p.fields.slice(121,124).every((f,k)=>f.grade==='Tested'&&f.offsets[0]===[0x5d8,0x5da,0x5dc][k]);
})),true);
await page.selectOption('#filter','diff');
assert.deepEqual(await page.locator('tbody tr[id] th').allTextContents(),['Shading Comp.','Chro. Aber. Comp.','Distortion Comp.']);
assert.deepEqual(await page.locator('tbody td').allTextContents(),[0,1,2].flatMap(k=>lens35.map(a=>a[k])));
await page.click('[data-set="Round 34"]');
assert(info.slice(0,136).every(a=>a[120]==='sRGB'));
assert.deepEqual(info.slice(136,140).map(a=>[a[115],a[120]]),[
 ['M: 5.1M','sRGB'],['M: 5.1M','AdobeRGB'],['L: 24M','sRGB'],['L: 24M','AdobeRGB']]);
assert.equal(await get(()=>profiles.slice(136,140).every((p,i)=>{
 const b=profiles[i<2?135:128].bytes.slice(); b[0x1fa]=i<2?1:0; b[0x282]=i%2;
 return p.bytes.slice(54,4096).every((v,j)=>v===b[j+54]) &&
 p.fields[115].grade==='Tested' && p.fields[120].grade==='Tested' && p.fields[120].offsets[0]===0x282;
})),true);
await page.selectOption('#filter','diff');
assert.deepEqual(await page.locator('tbody tr[id] th').allTextContents(),['JPEG image size','Aspect ratio','Shooting','Shoot.: Manual','Color Space']);
await page.click('[data-set="Round 33"]');
assert.deepEqual(info.slice(132,136).map(a=>a.slice(115,117)),[
 ['M: 6.0M','3:2'],['S: 2.6M','3:2'],['L: 8.7M','16:9'],['S: 2.2M','16:9']]);
assert.equal(await get(()=>profiles.slice(132,136).every((p,i)=>{
 const b=profiles[130].bytes.slice(); b[0x1fa]=[1,2,0,2][i]; b[0x1fc]=i<2?1:2;
 return p.bytes.slice(54,4096).every((v,j)=>v===b[j+54]) &&
 p.fields[115].grade==='Tested' && p.fields[118].value==='Manual' && p.fields[119].value==='On';
})),true);
await page.selectOption('#filter','diff');
assert.deepEqual(await page.locator('tbody tr[id] th').allTextContents(),['JPEG image size','Aspect ratio']);
await page.click('[data-set="Round 32"]');
assert(info.slice(0,128).every(a=>a[118]==='Auto'&&a[119]==='Off'));
assert.deepEqual(info.slice(128,132).map(a=>[a[115],a[118],a[119]]),[
 ['L: 24M','Manual','Off'],['L: 24M','Auto','Off'],['L: 10M','Manual','On'],['L: 24M','Auto','On']]);
assert.equal(await get(()=>profiles.slice(128,132).every((p,i)=>{
 const b=profiles[127].bytes.slice(); b[0x5d6]=[0,2,1,2][i]; b[0x745]=i>1?1:0;
 return p.bytes.slice(54,4096).every((v,j)=>v===b[j+54]) &&
 [115,118,119].every(k=>p.fields[k].grade==='Tested');
})),true);
assert.deepEqual(await get(()=>[1,2].flatMap(r=>[0,1,2].map(n=>{
 const b=profiles[130].bytes.slice(); b[0x1fa]=n;b[0x1fc]=r;
 const f=parseProfile(b).fields[115];return [f.value,f.grade];
}))),[['L: 10M','Tested'],['M: 6.0M','Tested'],['S: 2.6M','Tested'],
 ['L: 8.7M','Tested'],['M: 5.1M','Tested'],['S: 2.2M','Tested']]);
await page.selectOption('#filter','diff');
assert.deepEqual(await page.locator('tbody tr[id] th').allTextContents(),['JPEG image size','Shooting','Shoot.: Manual']);
await page.click('[data-set="Round 31"]');
assert.deepEqual(info.slice(124,128).map(a=>a.slice(115,117)),[
 ['L: 20M','16:9'],['M: 8.7M','16:9'],['S: 5.1M','16:9'],['L: 24M','3:2']]);
assert.equal(await get(()=>profiles.slice(124,128).every((p,i)=>{
 const b=profiles[123].bytes.slice(); b[0x1fa]=[0,1,2,0][i]; b[0x1fc]=i===3?1:2;
 return p.bytes.slice(54,4096).every((v,j)=>v===b[j+54]) &&
 p.fields.slice(115,117).every(f=>f.grade==='Tested') &&
 p.fields[117].value==='2400 / 2400 / 2400' && p.fields[117].grade==='Unknown';
})),true);
await page.selectOption('#filter','diff');
assert.deepEqual(await page.locator('tbody tr[id] th').allTextContents(),['JPEG image size','Aspect ratio']);
await page.click('[data-set="Round 30"]');
const prior30='1234 / 1301 / 1884';
assert(info.slice(0,120).every(a=>a[115]==='L: 24M'&&a[116]==='3:2'&&a[117]===prior30));
assert.deepEqual(info.slice(120,124).map(a=>a.slice(115,118)),[
 ['L: 24M','3:2',prior30],['M: 10M','3:2',prior30],['S: 6.0M','3:2',prior30],
 ['L: 20M','16:9','2400 / 2400 / 2400']]);
assert.equal(await get(()=>profiles.slice(120,124).every((p,i)=>{
 const b=profiles[114].bytes.slice(); b[0x1fa]=[0,1,2,0][i];
 if(i===3){b[0x1fc]=2;for(const j of [0x71e,0x724,0x72a])b.set([96,9],j)}
 return p.bytes.slice(54,4096).every((v,j)=>v===b[j+54]);
})),true);
assert.deepEqual(await get(()=>[1,2,99].map(n=>{
 const b=profiles[123].bytes.slice(); b[0x1fa]=n;
 const f=parseProfile(b).fields[115];return [f.value,f.grade];
})),[['M: 8.7M','Tested'],['S: 5.1M','Tested'],['Code 99','Unknown']]);
await page.selectOption('#filter','diff');
assert.deepEqual(await page.locator('tbody tr[id] th').allTextContents(),['JPEG image size','Aspect ratio','Unidentified values']);
await page.click('[data-set="Round 29"]');
const raw29=[['RAW + JPEG','Compressed'],['RAW','Compressed'],['RAW','Uncompressed'],['RAW + JPEG','Uncompressed']];
assert.deepEqual(info.slice(116,120).map(a=>[a[15],a[114]]),raw29);
assert.equal(await get(()=>profiles.slice(0,116).every(p=>p.fields[114].value==='Uncompressed' &&
 Boolean(p.fields[114].note)===(p.bytes[0x200]===0)) && profiles.slice(116,120).every((p,i)=>
 [15,114].every(k=>p.fields[k].grade==='Tested') && p.fields[114].offsets[0]===0x685 &&
 p.fields[16].value==='Extra Fine' && Boolean(p.fields[16].note)===(i===1||i===2) &&
 p.bytes.slice(54,4096).every((v,j)=>v===({0x685:[0,0,1,1][i],0x200:[2,1,1,2][i]}[j+54]??profiles[115].bytes[j+54])))),true);
await page.selectOption('#filter','diff');
assert.deepEqual(await page.locator('tbody tr[id] th').allTextContents(),['Still format','RAW file type']);
assert.deepEqual(await page.locator('tbody td').allTextContents(),[0,1].flatMap(k=>raw29.map(a=>a[k])));
await page.click('[data-set="Round 28"]');
const jpeg28=[['JPEG','Standard'],['JPEG','Fine'],['JPEG','Extra Fine'],['RAW + JPEG','Extra Fine']];
assert.deepEqual(info.slice(112,116).map(a=>a.slice(15,17)),jpeg28);
assert.equal(await get(()=>profiles[1].fields[15].grade==='Tested' && profiles.slice(112,116).every((p,i)=>
 p.fields.slice(15,17).every(f=>f.grade==='Tested') &&
 p.bytes.slice(54,4096).every((v,j)=>v===({0x1fe:[0,1,2,2][i],0x200:[0,0,0,2][i]}[j+54]??profiles[109].bytes[j+54])))),true);
await page.selectOption('#filter','diff');
assert.deepEqual(await page.locator('tbody tr[id] th').allTextContents(),['Still format','JPEG quality']);
assert.deepEqual(await page.locator('tbody td').allTextContents(),[0,1].flatMap(k=>jpeg28.map(a=>a[k])));
await page.click('[data-set="Round 27"]');
const nr27=[['Normal','On'],['Low','On'],['Off','On'],['Normal','Off']];
assert.deepEqual(info.slice(108,112).map(a=>a.slice(112,114)),nr27);
assert(info.slice(0,108).every(a=>a[112]==='Low'&&a[113]==='On'));
assert.equal(await get(()=>profiles.slice(108,112).every((p,i)=>
 p.fields.slice(112,114).every((f,k)=>f.grade==='Tested'&&f.offsets[0]===[0x287,0x285][k]) &&
 p.bytes.slice(54,4096).every((v,j)=>v===({0x287:[2,1,0,2][i],0x285:[1,1,1,0][i]}[j+54]??profiles[107].bytes[j+54])))),true);
assert.deepEqual(await get(()=>[0,99].map(code=>{
 const b=profiles[108].bytes.slice();b[0x1fe]=code;
 const f=parseProfile(b).fields[16];return [f.value,f.grade];
})),[['Standard','Tested'],['Code 99','Unknown']]);
await page.selectOption('#filter','diff');
assert.deepEqual(await page.locator('tbody tr[id] th').allTextContents(),['High ISO NR','Long Exposure NR']);
assert.deepEqual(await page.locator('tbody td').allTextContents(),[0,1].flatMap(k=>nr27.map(a=>a[k])));
await page.click('[data-set="Round 26"]');
const priority=['Standard','Ambience','White','Standard'];
assert.deepEqual(info.slice(104,108).map(a=>a[111]),priority);
assert.deepEqual(info.slice(0,4).map(a=>a[111]),['White','Standard','White','White']);
assert.deepEqual(info.slice(104,108).map(a=>a.slice(83,85)),[['0','0'],['0','0'],['0','0'],['A3','M2']]);
assert.equal(await get(()=>profiles.slice(104,108).every((p,i)=>
 [83,84,111].every(n=>p.fields[n].grade==='Tested'&&!p.fields[n].note) &&
 p.bytes.slice(54,4096).every((v,j)=>v===({0x197:1,0x199:i===3?3:0,0x1b7:i===3?2:0,0x5ce:[1,2,3,1][i]}[j+54]??profiles[103].bytes[j+54]))) &&
 profiles[103].fields[111].note.includes('inactive')),true);
await page.selectOption('#filter','diff');
assert.equal(await page.locator('tbody tr[id]').count(),3);
assert.deepEqual(await page.locator('tbody tr[id]').last().locator('td').allTextContents(),priority);
await page.click('[data-set="Round 25"]');
assert.deepEqual(info.slice(100,104).map(a=>a[10]),['Custom 1','Custom 2','Custom 3','Daylight']);
assert.deepEqual(info[103].slice(105,111),['B2','G3','A3','M2','B1','G2']);
assert.equal(await get(()=>profiles.slice(100,104).every((p,i)=>{
 const [start,offset,a,g]=[[105,0x1af,'B2','G3'],[107,0x1b1,'A3','M2'],[109,0x1b3,'B1','G2'],[85,0x19b,'A3','M1']][i];
 return p.fields[10].grade==='Tested' && p.fields[55].grade==='Tested' &&
 p.fields[55].value==='3200, 2400' && p.fields[11].note.includes('inactive') &&
 [a,g].every((v,k)=>{const f=p.fields[start+k];return f.value===v&&f.grade==='Tested'&&!f.note&&f.offsets[0]===offset+30*k}) &&
 p.bytes.slice(54,4096).every((v,j)=>(v!==profiles[i?99+i:98].bytes[54+j])===[0x197,offset,offset+30].includes(j+54));
})),true);
assert.equal(await page.locator('#head').getByText('Camera display · 5500 K (owner report)').count(),3);
await page.click('[data-set="Round 24"]');
assert.equal(await page.locator('#head').getByText('Camera display · 5500 K (owner report)').count(),0);
assert.deepEqual(info.slice(96,100).map(a=>a[10]),['Fluor.: Day White','Fluor.: Daylight','Underwater Auto','Daylight']);
assert.deepEqual(info[96].slice(93,97),['A3','G1','A3','G1']);
assert.deepEqual(info[97].slice(93,97),['A3','G1','B3','M1']);
assert.deepEqual(info[98].slice(103,105),['A2','M3']);
assert.equal(await get(()=>profiles[99].bytes.every((v,i)=>v===atob(acceptedM4).charCodeAt(i)) &&
 profiles[96].fields[93].grade==='Supported' && profiles[97].fields[95].grade==='Tested' &&
 profiles[98].fields.slice(103,105).every(f=>f.grade==='Tested'&&!f.note) &&
 profiles[98].fields.slice(105,111).every((f,i)=>f.grade==='Inferred'&&f.offsets[0]===[0x1af,0x1cd,0x1b1,0x1cf,0x1b3,0x1d1][i])),true);
assert((await page.innerText('#warn')).includes('Round 24 M4'));
await page.click('[data-set="Round 23"]');
assert.equal(await page.innerText('#warn'),'');
const r23=['Auto','Flash','Fluor.: Cool White','Fluor.: Warm White'];
assert.deepEqual(info.slice(92,96).map(a=>a[10]),r23);
assert.equal(await get(()=>profiles.slice(92,96).every((p,i)=>{
 const pairs=[[83,0x199,'A3','M2'],[101,0x1ab,'B3','G2'],[91,0x1a3,'A2','G3'],[97,0x1a1,'B2','M3']];
 return pairs.every(([n,off,a,g],j)=>[a,g].every((v,k)=>{
 const f=p.fields[n+k];
 return f.offsets[0]===off+30*k && f.value===(j<=i?v:'0') && (f.grade==='Tested')===(j<=i) && (!f.note)===(i===j);
 })) && p.fields.slice(93,97).every((f,k)=>f.grade==='Inferred' && f.offsets[0]===[0x1a5,0x1c3,0x1a7,0x1c5][k])
 && p.bytes.slice(54,4096).every((v,j)=>(v!==profiles[91+i].bytes[54+j])===[0x197,pairs[i][1],pairs[i][1]+30].includes(j+54));
})),true);
await page.selectOption('#filter','diff');
assert.equal(await page.locator('tbody tr[id]').count(),7);
await page.click('[data-set="Round 22"]');
const r22=['Daylight','Cloudy','Shade','Incandescent'];
assert.deepEqual(info.slice(88,92).map(a=>a[10]),r22);
assert.deepEqual(info.slice(0,4).map(a=>a.slice(83,85)),[['A3','G0.5'],['0','0'],['A3','G0.5'],['A3','G0.5']]);
assert.equal(await get(()=>profiles[1].fields[0].note.includes('unverified')&&profiles[0].fields[83].grade==='Tested'),true);
assert.equal(await get(()=>profiles.slice(88,92).every((p,i)=>{
 const pairs=[[85,0x19b,'A1','G2'],[87,0x19d,'A2','M1'],[89,0x19f,'B1','M2'],[99,0x1a9,'B2','G1']];
 return pairs.every(([n,off,a,g],j)=>[a,g].every((v,k)=>{
 const f=p.fields[n+k];
 return f.offsets[0]===off+30*k && f.value===(j<=i?v:'0') && (f.grade==='Tested')===(j<=i||n===87) && (!f.note)===(i===j);
 })) && p.bytes.slice(54,4096).every((v,j)=>(v!==profiles[87+i].bytes[54+j])===[0x197,pairs[i][1],pairs[i][1]+30].includes(j+54));
})),true);
await page.selectOption('#filter','diff');
assert.equal(await page.locator('tbody tr[id]').count(),7);
await page.click('[data-set="Round 21"]');
const r21=['Fluor.: Warm White','Fluor.: Cool White','Fluor.: Day White','Fluor.: Daylight'];
assert.deepEqual(info.slice(84,88).map(a=>a[10]),r21);
assert.equal(await get(()=>profiles.slice(84,88).every((p,i)=>
 p.fields[10].grade==='Tested' && p.fields[11].value==='5500 K' && p.fields[11].note.includes('inactive') &&
 p.bytes.slice(54,4096).every((v,j)=>v===(54+j===0x197?[8,5,6,7][i]:profiles[83].bytes[54+j])))),true);
await page.selectOption('#filter','diff');
assert.equal(await page.locator('tbody tr[id]').count(),1);
assert.deepEqual(await page.locator('tbody td').allTextContents(),r21);
await page.click('[data-set="Round 20"]');
const r20=['Shade','Cloudy','Incandescent','Flash'];
assert.deepEqual(info.slice(80,84).map(a=>a[10]),r20);
assert.equal(await get(()=>profiles.slice(80,84).every((p,i)=>
 p.fields[10].grade==='Tested' && p.fields[11].value==='5500 K' && p.fields[11].note.includes('inactive') &&
 p.fields[17].value==='Vivid' && p.fields[58].value==='None' &&
 p.bytes.slice(54,4096).every((v,j)=>v===({0x197:[4,3,9,10][i],0x256:2,0x264:255}[54+j]??profiles[79].bytes[54+j])))),true);
assert.equal(await get(()=>[11,12,13,15].every(code=>{
 const b=profiles[80].bytes.slice(); b[0x197]=code;
 const f=parseProfile(b).fields[10];
 return code===15?f.grade==='Unknown':f.grade==='Tested'&&f.value==='Custom '+(code-10);
})),true);
await page.selectOption('#filter','diff');
assert.equal(await page.locator('tbody tr[id]').count(),1);
assert.deepEqual(await page.locator('tbody td').allTextContents(),r20);
await page.click('[data-set="Round 19"]');
const r19=['Vivid','Vivid','Black & White','Sepia'];
assert.deepEqual(info.slice(76,80).map(a=>a[17]),r19);
assert.deepEqual(info.slice(76,80).map(a=>a[58]),['Box 6','Box 2','Box 3','Box 4']);
assert.deepEqual(info[76].slice(63,67),['Clear','+1','−3','+2']);
for(const a of info.slice(76,80)){
 assert.deepEqual(a.slice(79,83),['Vivid','+2','−3','+1']);
 assert.deepEqual(a.slice(59,63),['Vivid','−3','+2','−1']);
}
for(const a of info.slice(77,80))assert.deepEqual(a.slice(63,67),['Vivid','−1','+1','+3']);
assert.deepEqual(info[79].slice(67,75),['Black & White','+1','N/A','−2','Sepia','−3','N/A','+2']);
assert.equal(await get(()=>profiles.slice(76,80).every((p,i)=>
 p.fields.slice(58,83).every(f=>f.grade==='Tested') &&
 p.bytes.slice(54,4096).filter((v,j)=>v!==profiles[75+i].bytes[54+j]).length===[6,5,5,5][i])),true);
await page.selectOption('#filter','diff');
assert.deepEqual(await page.locator('tbody tr[id]').first().locator('td').allTextContents(),r19);
const diff19=await page.locator('tbody').innerText();
assert(diff19.includes('Monochrome · stored +1')&&diff19.includes('Monochrome · stored −1'));
await page.click('[data-set="Round 18"]');
const r18=[['Clear','+1','−3','+2'],['Sunset','−2','+1','+3'],['Light','+3','−1','−2'],['Deep','−1','+3','−3']];
for(const [i,a] of info.slice(72,76).entries()){
 assert.equal(a[17],r18[i][0]);
 assert.equal(a[58],'Box '+(i+2));
 assert.deepEqual(a.slice(59,63),['Vivid','−3','+2','−1']);
 assert.deepEqual(a.slice(63,67+i*4),r18.slice(0,i+1).flat());
}
assert.equal(await get(()=>profiles.slice(72,76).every((p,i)=>{
 const start=63+4*i;
 const changed=p.fields.slice(start,start+4);
 const expected=[0x256,0x264,0x25a+2*i,0x2ed+2*i,0x2f9+2*i,0x305+2*i];
 return p.fields[58].grade==='Tested' &&
 changed.every((f,k)=>!f.note&&f.grade==='Tested'&&f.offsets[0]===expected[k+2]) &&
 p.fields.slice(59,start).every(f=>f.grade==='Tested'&&f.note.includes('inactive')) &&
 p.fields.slice(79,83).every(f=>f.grade==='Inferred') &&
 p.bytes.slice(54,4096).every((v,j)=>(v!==profiles[71+i].bytes[54+j])===expected.includes(54+j));
})),true);
await page.selectOption('#filter','diff');
assert.deepEqual(await page.locator('tbody tr[id]').first().locator('td').allTextContents(),r18.map(r=>r[0]));
await page.click('[data-set="Round 17"]');
const round17=['Night Scene','Black & White','Sepia','Vivid'];
assert.deepEqual(info.slice(68,72).map(a=>a[17]),round17);
assert.deepEqual(info.slice(68,72).map(a=>a[58]),['None','None','None','Box 1']);
assert.deepEqual(info[71].slice(59,63),['Vivid','−3','+2','−1']);
assert.deepEqual(info[71].slice(21,24),['0','0','0']);
assert.deepEqual(info[70].slice(48,55),['+3','−2','+1','+3','+1','+3','+1']);
assert.equal(await get(()=>profiles[71].fields.slice(21,24).every(f=>f.note.includes('inactive')) &&
 profiles[71].fields.slice(59,63).every(f=>!f.note&&f.grade==='Tested') &&
 profiles[71].fields[63].grade==='Tested' && profiles[71].fields.slice(64,83).every(f=>f.grade==='Inferred') &&
 profiles[70].fields.slice(48,55).every(f=>f.grade==='Tested')),true);
assert.equal(await get(()=>[5].every(i=>{
 const b=profiles[71].bytes.slice(); b[0x264]=i;b[0x256]=b[0x258+i*2]=7;
 b[0x2eb+2*i]=1;b[0x2f7+2*i]=255;b[0x303+2*i]=3;
 const fs=parseProfile(b).fields;
 return fs[58].value==='Box '+(i+1)&&fs[58].grade==='Tested' &&
 fs.slice(59+4*i,63+4*i).every((f,k)=>!f.note&&f.grade==='Inferred'&&f.value===['Clear','+1','−1','+3'][k]);
})),true);
await page.selectOption('#filter','diff');
assert.deepEqual(await page.locator('tbody tr[id]').first().locator('td').allTextContents(),round17);
await page.click('[data-set="Round 16"]');
const round16=['Neutral','Portrait','Sunset','Autumn Leaves'];
assert.deepEqual(info.slice(64,68).map(a=>a[17]),round16);
assert.equal(await get(()=>profiles.slice(64,68).every((p,k)=>{
 const start=[24,27,42,45][k];
 const active=p.fields.slice(start,start+3);
 return active.every((f,i)=>f.grade==='Tested'&&!f.note&&f.value===['+3','−2','+1'][i])
   && p.fields.slice(48,55).every(f=>f.grade==='Inferred')
   && p.bytes.slice(54,4096).every((v,i)=>v===profiles[63+k].bytes[54+i]||54+i===0x256||active.some(f=>f.offsets.includes(i+54)));
})),true);
assert.deepEqual(await get(()=>[11,6,14].map(id=>{
 const b=profiles[67].bytes.slice(); b[0x256]=id;
 const fs=parseProfile(b).fields;
 return [fs[17].value,fs[17].grade,...fs.slice(48,55).filter(f=>!f.note).map(f=>f.offsets[0])];
})),[['Night Scene','Tested',0x21c,0x236,0x24e],['Black & White','Tested',0x220,0x252],['Sepia','Tested',0x222,0x254]]);
await page.selectOption('#filter','diff');
assert.deepEqual(await page.locator('tbody tr[id]').first().locator('td').allTextContents(),round16);
await page.click('[data-set="Round 15"]');
const newStyles=['Clear','Deep','Light','Landscape'];
assert.deepEqual(info.slice(60,64).map(a=>a[17]),newStyles);
for(const [slot,a] of info.slice(60,64).entries()){
 assert.deepEqual(a.slice(27,30),['0','0','0']); // Clear never populates Portrait
 assert.deepEqual(a.slice(56,58),['Off','Lv5']);
 for(let k=0;k<4;k++)assert.deepEqual(a.slice(30+3*k,33+3*k),k<=slot?['+3','−2','+1']:['0','0','0']);
}
assert.equal(await get(()=>profiles.slice(60,64).every((p,k)=>p.fields.slice(30+3*k,33+3*k)
  .every(f=>f.grade==='Tested'&&!f.note)&&p.fields.slice(27,30).every(f=>f.grade==='Inferred'))),true);
await page.selectOption('#filter','diff');
assert.deepEqual(await page.locator('tbody tr[id]').first().locator('td').allTextContents(),newStyles);
await page.click('[data-set="Round 14"]');
const dro=['Off','DRO Auto','DRO Lv1','DRO Lv5'];
assert.deepEqual(info.slice(56,60).map(a=>a[56]),dro);
assert.deepEqual(info.slice(56,60).map(a=>a[57]),['Auto','Auto','Lv1','Lv5']);
assert.deepEqual(info.slice(0,4).map(a=>a[56]),['DRO Auto','Off','DRO Auto','DRO Auto']);
assert.equal(await get(()=>profiles.slice(56,60).every((p,k)=>
  p.fields[56].grade==='Tested'&&p.fields[57].grade==='Tested'&&
  p.bytes.slice(54,4096).every((v,i)=>v===(i+54===0x204?[1,1,2,6][k]:i+54===0x206?[0,1,2,6][k]:profiles[46].bytes[i+54])))),true);
// Decoder-only checks on transient copies. No files are written.
assert.deepEqual(await get(()=>[3,4,5,99].map(code=>{
  const bytes=profiles[56].bytes.slice();
  bytes[0x206]=code;
  const f=parseProfile(bytes).fields[56];
  return [f.value,f.grade];
})),[['DRO Lv2','Inferred'],['DRO Lv3','Tested'],['DRO Lv4','Inferred'],['Code 99','Unknown']]);
await page.selectOption('#filter','diff');
assert.deepEqual(await page.locator('tbody tr[id]').first().locator('td').allTextContents(),dro);
await page.click('[data-set="Round 13"]');
const combined=[['4000 K','A1','G2'],['5000 K','A2','M1'],['6000 K','B1','M2'],['7000 K','B2','G1']];
assert.deepEqual(info.slice(52,56).map(a=>a.slice(11,14)),combined);
assert.equal(await get(()=>profiles.slice(52,56).every(p=>
  p.fields.slice(11,14).every(f=>f.grade==='Tested'&&!f.note) &&
  p.bytes.slice(54,4096).every((v,i)=>(v!==profiles[46].bytes[i+54])===[0x1d5,0x1b5,0x1d3].includes(i+54)))),true);
await page.selectOption('#filter','diff');
assert.deepEqual(await page.locator('tbody td').allTextContents(),[0,1,2].flatMap(i=>combined.map(a=>a[i])));
await page.click('[data-set="Round 12"]');
const shifts=[['A3','0'],['B3','0'],['0','G3'],['0','M3']];
assert.deepEqual(info.slice(48,52).map(a=>a.slice(12,14)),shifts);
assert.equal(await get(()=>profiles.slice(48,52).every((p,k)=>
  p.fields.slice(12,14).every(f=>f.grade==='Tested'&&!f.note) &&
  p.bytes.slice(54,4096).every((v,i)=>v===(i+54===(k<2?0x1b5:0x1d3)?[3,253,253,3][k]:profiles[46].bytes[i+54])))),true);
assert.equal(await get(()=>profiles[40].fields[12].note.includes('inactive')),true);
await page.selectOption('#filter','diff');
assert.deepEqual(await page.locator('tbody td').allTextContents(),[0,1].flatMap(i=>shifts.map(a=>a[i])));
await page.click('[data-set="Round 11"]');
const temperatures=['3200 K','4500 K','5500 K','7500 K'];
assert.deepEqual(info.slice(44,48).map(a=>a[11]),temperatures);
assert.equal(await get(()=>profiles.slice(44,48).every(p=>p.fields[10].value==='C.Temp./Filter' &&
  p.fields[11].grade==='Tested' && !p.fields[11].note && p.fields[55].value==='3200, 2400' &&
  p.bytes.slice(54,4096).every((v,i)=>(v!==profiles[40].bytes[i+54])===[0x197,0x1d5].includes(i+54)))),true);
await page.selectOption('#filter','diff');
assert.deepEqual(await page.locator('tbody td').allTextContents(),temperatures);
await page.click('[data-set="Round 10"]');
assert.deepEqual(info.slice(4,8).map(a=>[a[7],...a.slice(14,17)]),[
 ['Single-shot AF (AF-S)','Multi','JPEG','Fine'],['Single-shot AF (AF-S)','Center','RAW + JPEG','Extra Fine'],
 ['Single-shot AF (AF-S)','Multi','RAW + JPEG','Extra Fine'],['Continuous AF (AF-C)','Multi','JPEG','Extra Fine']]);
assert.equal(info[1][8],'Expand Flexible Spot');
assert.equal(info[1][15],'RAW');
assert.deepEqual(info.slice(8,12).map(a=>a.slice(8,11)),[['Wide','Single','Auto'],['Center','Single','Auto'],['Wide','Single','Daylight'],['Wide','Continuous','Auto']]);
assert.deepEqual(info.slice(20,24).map(a=>a[7]),['Single-shot AF (AF-S)','Automatic AF (AF-A)','Continuous AF (AF-C)','Direct manual focus (DMF)']);
assert.equal(await get(()=>profiles.every(p=>p.fields[7].grade==='Tested')),true);
assert.equal(await get(()=>profiles[20].bytes.slice(54,4096).every((v,i)=>profiles[16].bytes[i+54]===v)),true);
const vivid=[['0','0','0'],['+3','0','0'],['0','+3','0'],['0','0','+3']];
assert.deepEqual(info.slice(40,44).map(a=>a.slice(21,24)),vivid);
assert.equal(await get(()=>profiles.slice(40,44).every(p=>
  p.fields[17].value==='Vivid' && p.fields.slice(18,21).every(f=>f.note.includes('inactive')) &&
  p.fields.slice(21,24).every(f=>f.grade==='Tested'&&!f.note) &&
  p.fields.slice(24,30).every(f=>f.grade==='Inferred'))),true);
assert.deepEqual(await get(()=>profiles[40].fields.slice(21,30).map(f=>f.offsets[0])),
 [0x20c,0x226,0x23e,0x20e,0x228,0x240,0x216,0x230,0x248]);
assert.equal(await get(()=>profiles.slice(40,44).every((p,k)=>p.bytes.slice(54,4096).every((v,i)=>
  v===(i+54===0x256?2:i+54===[null,0x20c,0x226,0x23e][k]?3:profiles[39].bytes[i+54])))),true);
await page.selectOption('#filter','diff');
assert.deepEqual(await page.locator('tbody td').allTextContents(),[0,1,2].flatMap(i=>vivid.map(a=>a[i])));
await page.click('[data-set="Round 9"]');
const intermediate=[['−2','−1','+1'],['−1','+1','+2'],['+1','+2','−2'],['+2','−2','−1']];
assert.deepEqual(info.slice(36,40).map(a=>a.slice(18,21)),intermediate);
assert.equal(await get(()=>profiles.slice(28,40).every(p=>p.fields.slice(18,21).every(f=>f.grade==='Tested'))),true);
assert.equal(await get(()=>profiles.slice(36,40).every(p=>p.bytes.slice(54,4096).every((v,i)=>
  (v!==profiles[32].bytes[i+54])===[0x20a,0x224,0x23c].includes(i+54)))),true);
await page.selectOption('#filter','diff');
assert.deepEqual(await page.locator('tbody td').allTextContents(),[0,1,2].flatMap(i=>intermediate.map(a=>a[i])));
await page.click('[data-set="Round 8"]');
const negatives=[['0','0','0'],['−3','0','0'],['0','−3','0'],['0','0','−3']];
assert.deepEqual(info.slice(32,36).map(a=>a.slice(18,21)),negatives);
assert.equal(await get(()=>profiles[32].bytes.every((v,i)=>v===profiles[28].bytes[i])),true);
assert.equal(await get(()=>profiles.slice(32,36).every((p,k)=>p.fields.slice(18,21).every(f=>f.grade==='Tested') &&
  p.bytes.slice(54,4096).every((v,i)=>v===(i+54===[null,0x20a,0x224,0x23c][k]?253:profiles[32].bytes[i+54])))),true);
await page.selectOption('#filter','diff');
assert.deepEqual(await page.locator('tbody td').allTextContents(),[0,1,2].flatMap(i=>negatives.map(a=>a[i])));
await page.click('[data-set="Round 7"]');
const adjustments=[['0','0','0'],['+3','0','0'],['0','+3','0'],['0','0','+3']];
assert.deepEqual(info.slice(28,32).map(a=>a.slice(18,21)),adjustments);
assert.equal(await get(()=>profiles.slice(28,32).every((p,k)=>p.bytes.slice(54,4096).every((v,i)=>
  v===(i+54===[null,0x20a,0x224,0x23c][k]?3:profiles[24].bytes[i+54])))),true);
assert.equal(await get(()=>profiles[25].fields[18].note.includes('inactive')),true);
await page.selectOption('#filter','diff');
assert.deepEqual(await page.locator('tbody tr[id] th').allTextContents(),['Contrast','Saturation','Sharpness']);
assert.deepEqual(await page.locator('tbody td').allTextContents(),[0,1,2].flatMap(i=>adjustments.map(a=>a[i])));
await page.click('[data-set="Round 6"]');
const styles=['Standard','Vivid','Neutral','Portrait'];
assert(info.slice(0,24).every(a=>a[17]==='Standard'));
assert.deepEqual(info.slice(24,28).map(a=>a[17]),styles);
assert.equal(await get(()=>profiles.slice(24,28).every(p=>p.bytes.slice(54,4096).every((v,i)=>i+54===0x256||profiles[24].bytes[i+54]===v))),true);
assert.equal(await get(()=>profiles[24].bytes.slice(54,4096).every((v,i)=>i+54===0x197||profiles[20].bytes[i+54]===v)),true);
await page.selectOption('#filter','diff');
assert.equal(await page.locator('tbody tr[id]').count(),1);
assert.deepEqual(await page.locator('tbody td').allTextContents(),styles);
await page.click('[data-set="Round 5"]');
await page.selectOption('#filter','diff');
assert.equal(await page.locator('tbody tr[id]').count(),1);
assert.deepEqual(await page.locator('tbody td').allTextContents(),['Single-shot AF (AF-S)','Automatic AF (AF-A)','Continuous AF (AF-C)','Direct manual focus (DMF)']);
assert.equal(await get(()=>profiles.slice(20,24).every(p=>p.bytes.slice(54,4096).every((v,i)=>i+54===0x2d2||profiles[20].bytes[i+54]===v))),true);
for(const group of ['Originals','Round 1','Round 2','Round 3','Round 5','Round 6','Round 7','Round 8','Round 9','Round 10','Round 11','Round 12','Round 13','Round 14','Round 15','Round 16','Round 17','Round 18','Round 19','Round 20','Round 21','Round 22','Round 23','Round 24','Round 25','Round 26','Round 27','Round 28','Round 29','Round 30','Round 31','Round 32','Round 33','Round 34','Round 35','Round 36','Round 37','Round 38','Round 39','Round 40','Round 41','Round 42','Round 43','Round 44','Round 45','Round 46','Round 47','Round 48','Round 49','Round 50','Round 52','Round 53','Round 54','Round 55','Round 56','Round 57','Round 4']){
 await page.click('[data-set="'+group+'"]');
 assert.equal(await page.locator('tbody tr[id]').count(),383);
 console.log(group,await page.innerText('#count'),await page.innerText('#summary'));
 assert.equal(await get(()=>document.querySelector('.wrap').scrollWidth<=document.querySelector('.wrap').clientWidth),true);
}
await page.click('#next');assert.equal(await page.locator('.selected').count(),1);
await page.check('#raw');await page.selectOption('#filter','diff');
assert.equal(await page.locator('tbody tr[id]').count(),3);
await page.fill('#query','0x017D');assert.equal(await page.locator('tbody tr[id]').count(),1);
await page.locator('th button').first().click();assert.equal(await page.locator('th select').first().inputValue(),'17');
await page.selectOption('[aria-label="Profile 2"]','1');
await page.click('#summary');assert(await page.locator('#bytes .delta').count()>0);
await page.setInputFiles('#input',__filename);assert(await page.innerText('#msg'));
await page.setInputFiles('#input',path.resolve(__dirname,'../../../../Sony A7 III - Round 3/PRIVATE/SONY/SETTING/7M3N/CAMPRO04.DAT'));
await page.waitForFunction(()=>profiles.length===229);
assert.equal(await page.locator('th select').last().inputValue(),'228');
assert.equal(await get(()=>{const all=profiles.map(p=>p.bytes.slice(54,4096));return new Set(all.map(x=>x.join())).size}),210);
assert.equal(await get(()=>Array.from({length:4096-54},(_,i)=>i+54).filter(i=>profiles.some(p=>p.bytes[i]!==profiles[0].bytes[i])).length),345);
assert.equal(await get(()=>profiles.every(p=>!p.issues.length)),true);
await page.click('#compareEdit');
assert.equal(await page.locator('th select').count(),2);
assert.equal(await page.locator('.check-ok').count(),2);
assert((await page.innerText('#head')).includes('Daylight · A1 / G2'));
assert((await page.innerText('#head')).includes('Warm White · B2 / M3'));
assert.equal(await get(()=>profiles[editedId].bytes.filter((v,i)=>v!==profiles[95].bytes[i]).length),23);
assert.equal(await get(()=>profiles[95].bytes[407]),8);
assert.deepEqual(await get(()=>{
 const b=profiles[editedId].bytes.slice();
 b[53]=109;
 for(let k=0;k<256;k++){
   let v=65535;
   for(let j=k<128?32*k:k-128;j<(k<128?32*(k+1):4096);j+=k<128?1:10)v-=b[j];
   b[4096+2*k]=v&255;b[4097+2*k]=v>>8;
 }
 return parseProfile(b).issues;
}),['settings checksum']);
assert.equal(await get(()=>{const b=profiles[95].bytes.slice();b[4096]^=1;return checkProfile(b).length}),1);
await page.click('[data-set="Round 23"]');
assert.equal(await page.locator('th select').count(),4);
await page.click('#tested51');
assert.equal(await page.locator('tbody tr[id]').count(),9);
assert.match(await page.innerText('#body'),/Recall unresolved/);
assert.equal(await page.locator('.check-ok').count(),2);
assert.equal(await get(()=>profiles[testedId51].issues.length),0);
const link=await get(()=>document.querySelector('#result51 a').href);
assert(require('node:fs').existsSync(require('node:url').fileURLToPath(link)));
await page.click('#recipe summary');
await page.fill('#black','5');
await page.click('#previewM4');
assert.match(await page.innerText('#status'),/untested on camera/);
await page.click('#tested51');
assert.equal(await get(()=>profiles[testedId51].bytes[0x321]),3);
await page.click('button[type=reset]');
await page.click('#previewM4');
assert.equal(await page.locator('tbody tr[id]').count(),9);
assert.equal(await get(()=>profiles[203].bytes[0x191]===11&&profiles[draft51].bytes[0x191]===0),true);
await page.fill('#black','99');
assert.equal(await get(()=>$('editM4').checkValidity()),false);
await page.click('button[type=reset]');
const [download]=await Promise.all([page.waitForEvent('download'),page.click('#exportM4')]);
assert.equal(download.suggestedFilename(),'CAMPRO04.DAT');
const file=require('node:fs').readFileSync(await download.path());
assert.equal(file.length,4608);
assert.match(await page.innerText('#status'),/Matches tested/);
assert.deepEqual([...file],await get(()=>Array.from(profiles[testedId51].bytes)));
assert.deepEqual([...file],await get(()=>Array.from(profiles[draft51].bytes)));
if(process.env.ROUND51_OUTPUT)require('node:fs').writeFileSync(process.env.ROUND51_OUTPUT,file,{flag:'wx'});
assert.deepEqual(errors,[]);console.log('PASS');
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
