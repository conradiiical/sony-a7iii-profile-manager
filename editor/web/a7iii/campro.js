'use strict';
// Offsets apply only to the ILCE-7M3 layout in the tested research files.
const ranges = {area:[0x1df,0x68f,0x697], size:[0x1f3,0x6a5,0x6a7], point:[0x709,0x70f,0x715]};
const hex = n=>'0x'+n.toString(16).toUpperCase().padStart(4,'0');
// Empirical checks for the 4,608-byte A7 III files. A match does not prove recall.
function checkProfile(bytes){
  function weighted(start,end,seed){
    let sum=seed;
    for(let i=start;i<end;i++)sum+=bytes[i]<<((i-start)%8);
    return sum&255;
  }
  const issues=[];
  if(bytes[52]!==weighted(21,33,52))issues.push('timestamp pattern');
  if(bytes[53]!==weighted(54,1112,0))issues.push('settings checksum');
  let failures=0;
  for(let k=0;k<256;k++){
    const start=k<128?k*32:k-128;
    const end=k<128?start+32:4096;
    let sum=bytes[4096+2*k]+256*bytes[4097+2*k];
    for(let j=start;j<end;j+=k<128?1:10)sum+=bytes[j];
    if(sum!==65535)failures++;
  }
  if(failures)issues.push(failures+' of 256 trailer checks');
  return issues;
}
// Round 52: 15 Amber/Blue shifts followed by 15 Green/Magenta shifts.
// A signed whole byte and a separate signed LE16 remainder in thousandths.
function shiftOffsets(offset){
  const fraction=0x4c7+3*((offset-0x199)/2);
  return [offset,fraction,fraction+1];
}
// Evidence is specific to the preset, axis and signed value, including inactive Cloudy.
const observedFractions={
  52:{0x199:[0.5,-1.5],0x1b7:[-0.25,0.75],0x19d:[2.5],0x1bb:[-1.5]},
  53:{0x19b:[1.5],0x1b9:[-0.75],0x19f:[-2.5],0x1bd:[1.25],
      0x1af:[0.5],0x1cd:[0.5],0x1b5:[-0.5],0x1d3:[-1.75]}
};
function shiftRound(offset,value){
  return Object.keys(observedFractions).find(round=>observedFractions[round][offset]?.includes(value));
}
function testedShift(offset,value){
  return !!shiftRound(offset,value);
}
function readShift(bytes,offset){
  const [,at]=shiftOffsets(offset);
  // Older simulation cards lack one or both leading size markers.
  const training=String.fromCharCode(...bytes.subarray(3900,3913))==='TRAINING ONLY';
  if((bytes[offset-1]!==1&&!(training&&bytes[offset-1]===0))||
     (bytes[at-1]!==2&&!(training&&bytes[at-1]===0)))return null;
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const whole=view.getInt8(offset),part=view.getInt16(at,true);
  if(Math.abs(part)>=1000||part%(offset<0x1b7?500:250)||part*whole<0)return null;
  const value=whole+part/1000;
  return Math.abs(value)<=7?value:null;
}
// Keep the historical manager choice 4 for Medium. 40 and 42 are UI keys only.
const spotKeys=[40,4,42];
const meterNames={1:'Multi',3:'Center',4:'Spot',5:'Entire Screen Avg.',6:'Highlight'};
const meterSizes={2:'Standard',3:'Large'},meterPoints={1:'Center',2:'Focus Point Link'};
const focusModes={2:'Single-shot AF (AF-S)',3:'Continuous AF (AF-C)',4:'Automatic AF (AF-A)',6:'Direct manual focus (DMF)'};
const focusNames={1:'Wide',2:'Center',4:'Flexible Spot: M',11:'Zone',12:'Expand Flexible Spot',40:'Flexible Spot: S',42:'Flexible Spot: L'};
// Byte 381 is the exposure program for all three families. Only the
// corroborated 0/0 pair is eligible for the stills path.
// Shared by the offline viewer, editor and compiler. Offsets are decimal.
// Fixed shutter recall follows the APEX word. 332–335 is a separate reading.
const shutterSteps=[2,2.5,3,4,5,6,8,10,13,15,20,25,30,40,50,60,80,100,125,160,200,250,320,400,500,640,800,1000,1250,1600,2000,2500,3200,4000,5000,6400,8000];
const shutterCodes=Object.fromEntries(shutterSteps.map((v,i)=>[v,17*256+Math.floor(i*256/3)]));
const shutterTimes=new Map(shutterSteps.map(d=>[shutterCodes[d],d]));
const isoCodes=Object.fromEntries([100,125,160,200,250,320,400,500,640,800,1000,1250,1600,2000,2500,3200,4000,5000,6400,8000,10000,12800,16000,20000,25600].map((v,i)=>[11+i,String(v)]));
// Observed camera-file and recall examples through V26. Absence means the editor
// relies on a shared pattern, not that the camera has rejected that setting.
const recallSamples={
  0:{shutter:[30,40,50,80,200,250,320,400,500,800,1000,1250,2000,3200,4000,8000],
    iso:[0,11,12,13,14,15,16,17,18,19,20,21,23,25,29,32],
    low:[11,12,13,14,15,16,17,18,19,20,21,22,23,25],high:[15,20,22,23,24,25,26,27,28,29,30,31,32,33,34,35]},
  1:{shutter:[50,60,100,125,160,200,250,500,800],iso:[0,...Object.keys(isoCodes).map(Number)],
    low:[13,16,18,20],high:[26,28,32,33],level:[0,3,5,7,10,11,12,14,15,16,18,20,21,22,23,24,25,26,27,30,31]},
  4:{shutter:[40,50,60,80,100,125,160,250,320,400,640],iso:[0,11,12,15,17,23,29],
    low:[14,16,19,20],high:[26,28,32,33]}
};
function inferred(family,k,v){
  const samples=recallSamples[family]?.[k];
  return v!=null&&!!samples&&!samples.includes(v);
}
const minSpeeds=Object.fromEntries([2,4,8,15,30,60,125,250,500,1000,2000,4000,8000].map((d,i)=>[i+1,'1/'+d]));
const focalLengths={0:'8 mm',1:'9 mm',2:'10 mm',4:'12 mm',6:'14 mm',8:'16 mm',10:'18 mm',12:'20 mm',13:'21 mm',15:'25 mm',17:'30 mm',19:'35 mm',21:'45 mm',22:'50 mm'};
const burstLabels=['Continuous Lo','Continuous Mid','Continuous Hi','Continuous Hi+'];
function readDrive(b){
  if(!b[397])return 0;
  if(b[397]===1)return b[391]===b[734]&&b[391]<4?2+b[391]:1;
  if(b[397]===2&&b[399]<2)return 6+b[399];
  if(b[397]===7&&b[399]===5&&b[1197]===1)return 8;
  return null;
}
const driveLabels=['Single','Continuous · rate unknown',...burstLabels,'Continuous bracket · check in camera','Single bracket · check in camera','Timer · check in camera'];
function readShutter(b){
  const d=shutterTimes.get(b[320]+256*b[321]);
  if(d)return d;
  return null;
}
// Complete active NTSC combinations. Index is an application ID, never a file code.
const recordings=[
 ['XAVC S HD · 24p 50M',3,10],['XAVC S HD · 30p 16M',2,4],['XAVC S HD · 30p 50M',2,10],
 ['XAVC S HD · 60p 25M',0,6],['XAVC S HD · 60p 50M',0,10],['XAVC S HD · 120p 60M',4,11],['XAVC S HD · 120p 100M',4,14],
 ['XAVC S 4K · 24p 60M',3,11],['XAVC S 4K · 24p 100M',3,14],['XAVC S 4K · 30p 60M',2,11],['XAVC S 4K · 30p 100M',2,14],
 ['AVCHD · 60i 17M FH',4],['AVCHD · 60i 24M FX',5]
];
function recordingCode(b){
  if(b[655]===3)return b[659]===4?11:b[659]===5?12:null;
  const hd=b[671]===0&&b[673]===1,uhd=b[671]===4&&b[673]===6;
  if(b[655]!==9||(!hd&&!uhd))return null;
  const at=hd?1203:1199;
  if(b[at]!==b[669]||b[at+2]!==b[661])return null;
  const code=recordings.findIndex(([,rate,bits],i)=>i<11&&(i<7)===hd&&b[669]===rate&&b[661]===bits);
  return code<0?null:code;
}
function memoryFamily(bytes){
  const type=bytes[0x017b],slow=bytes[0x05bc];
  if(![0,1,4].includes(type))return 'Unknown';
  if(slow!==(type===4?1:0))return 'Conflict';
  return type===0?'Stills':type===1?'Movie':'S&Q';
}
function focusReading(bytes){
  if(memoryFamily(bytes)!=='Stills')return {key:null,value:'Not a stills memory',grade:'Unknown'};
  const common=offsets=>offsets.every(i=>bytes[i]===bytes[offsets[0]])?bytes[offsets[0]]:null;
  const area=common(ranges.area),raw=common(ranges.size);
  // Older training cards left unused size bytes zeroed. Their only spot choice was M.
  const legacyTraining=bytes[3915]===0&&String.fromCharCode(...bytes.subarray(3900,3913))==='TRAINING ONLY';
  const size=legacyTraining&&raw===0?1:raw;
  const key=area===4?(spotKeys[size]??null):[1,2,11,12].includes(area)?area:null;
  const value=focusNames[key]??(area===null?'Mixed codes':area===4?'Unknown spot size':'Code '+area);
  const grade=key===null?'Unknown':'Tested';
  const note='Stored Flexible Spot size · '+(['S','M','L'][size]??'unknown')+
    ' · 0x01DD is separate and unresolved ('+bytes[477]+')';
  return {key,value,grade,note,size,legacyTraining};
}
// Read-only evidence from ILCE-7M3, firmware 4.04, NTSC. Never infer
// activity from a dormant bank or pick a winner between disagreeing copies.
function videoFields(b,family,field,u16){
  let group='Recording';
  const add=(name,at,value,grade='Observed',note='')=>{
    if(value==null){value='Unknown';grade='Unknown'}
    field(group,name,at,value,grade,note);
  };
  const conflict=(name,at,note)=>add(name,at,'Conflicting codes','Conflict',note);
  const retained=(name,at,value,note='')=>add(name,at,value,'Retained',note);
  const onOff=['Off','On'],sq=family==='S&Q';
  add('Memory type',[0x17b,0x5bc],family,family==='Conflict'||family==='Unknown'?family:'Observed',
    family==='Conflict'?'Type and S&Q flag disagree':family==='Unknown'?'Unrecognized type code':'Read only · NTSC 4.04 mapping');
  if(family==='Unknown'||family==='Conflict')return;

  const av=b[0x28f]===3,quality={4:'60i 17M FH',5:'60i 24M FX'}[b[0x293]];
  const rates={0:60,2:30,3:24,4:120},bits={4:16,6:25,10:50,11:60,14:100};
  const banks={'XAVC S HD':[0x4b3,0x4b5],'XAVC S 4K':[0x4af,0x4b1]};
  const legal={'XAVC S HD':['24/50','30/16','30/50','60/25','60/50','120/60','120/100'],
    'XAVC S 4K':['24/60','24/100','30/60','30/100']};
  function setting(format,rate,bit){
    const r=rates[rate],m=bits[bit];
    if(legal[format].includes(r+'/'+m))return r+'p '+m+'M';
  }
  let format,record;
  if(sq){
    const playback={0:60,2:30,3:24}[b[0x5be]],capture=[,1,2,4,8,15,30,60,120][b[0x5c0]];
    const invalid=playback===60&&capture===120;
    const grade='Tested pair';
    add('File format',0x17b,'XAVC S HD','Observed','S&Q ignores the Movie format');
    add('Playback',0x5be,playback&&playback+'p');
    add('Capture',0x5c0,capture&&capture+' fps');
    if(invalid)conflict('Clip duration',[0x5be,0x5c0],'60p with 120 fps is unsupported');
    else add('Clip duration',[0x5be,0x5c0],playback&&capture?Number((capture/playback).toFixed(3))+'×':null,grade,
      'Nominal capture ÷ playback · footage unverified');
  }else if(av){
    format='AVCHD';
    add('File format',0x28f,format);
    add('Record setting',0x293,quality,'Tested combination');
  }else if(b[0x28f]===9){
    const pair=[0x28f,0x29f,0x2a1];
    format={'0/1':'XAVC S HD','4/6':'XAVC S 4K'}[b[0x29f]+'/'+b[0x2a1]];
    if(!format)conflict('File format',pair,'Unrecognized XAVC format pair');
    else{
      add('File format',pair,format);
      const [r,m]=banks[format],at=[0x29d,0x295,r,m];
      if(b[r]!==b[0x29d]||b[m]!==b[0x295])conflict('Record setting',at,'Shared and active bank values disagree');
      else{
        record=setting(format,b[r],b[m]);
        add('Record setting',at,record,'Tested combination',record?'':'Unrecognized NTSC combination');
      }
    }
  }else add('File format',0x28f,null);
  group='Exposure';
  const mode=b[0x17d],program=['','P · Program','A · Aperture priority','S · Shutter priority','M · Manual'][mode];
  add('Exposure mode',0x17d,program||null);
  const exposure=(name,at,value,fixed)=>add(name,at,value,'Observed',program?(fixed?'Fixed':'Automatic reading'):'Program unknown');
  exposure('Aperture',[330,331],u16(330)?'f/'+u16(330)/100:null,mode===2||mode===4);
  const fixed=mode===3||mode===4, speed=readShutter(b);
  const evidence=(k,v)=>inferred(b[379],k,v)?'Inferred':'Observed';
  add('Shutter speed',fixed?[320,321]:[332,333,334,335],fixed?(speed?'1/'+speed+' s':null):u16(332)&&u16(334)?u16(332)+'/'+u16(334)+' s':null,fixed?evidence('shutter',speed):'Observed',fixed?'Fixed':'Automatic reading');
  retained('Stored shutter fraction',[332,333,334,335],u16(332)&&u16(334)?u16(332)+'/'+u16(334)+' s':null);
  add('ISO',401,{0:'Auto',...isoCodes}[b[401]],evidence('iso',b[401]));
  add('Auto ISO minimum',635,isoCodes[b[635]],b[401]?'Retained':evidence('low',b[635]));
  add('Auto ISO maximum',633,isoCodes[b[633]],b[401]?'Retained':evidence('high',b[633]));
  add('Metering',473,meterNames[b[473]]);
  add('Spot metering size',1488,meterSizes[b[1488]],b[473]===4?'Observed':'Retained');
  add('Face priority in Multi',1855,onOff[b[1855]],b[473]===1?'Observed':'Retained');
  if(!sq)add('Auto Slow Shutter',0x2da,onOff[b[0x2da]],mode===2&&b[401]===0?'Observed':'Stored','Availability may vary');

  group='Focus';
  const focus={1:'MF',2:'AF-C'}[b[0x2d8]],af=focus==='MF'?'Retained':focus?'Observed':'Stored';
  add('Focus mode',0x2d8,focus);
  add('AF drive speed',0x488,['Slow','Normal','Fast'][b[0x488]],af);
  add('AF tracking',0x2dc,['Responsive','Standard'][b[0x2dc]],af);
  function copies(name,at,values,grade='Observed'){
    const code=b[at[0]];
    if(at.some(i=>b[i]!==code))return conflict(name,at,'Copies disagree');
    add(name,at,values[code],grade);
    if(values[code]!=null)return code;
  }
  copies('Focus area',[0x1dd,0x1df,0x68f,0x697],{1:'Wide',2:'Center',4:'Flexible Spot',11:'Zone',12:'Expand Flexible Spot'},
    af);

  group='Audio & proxy';
  const audio=onOff[b[0x2a5]],level=b[0x2e0];
  add('Audio recording',0x2a5,sq?'Off':audio,sq?'Locked':'Observed',sq?'Movie value retained below':'');
  if(sq||audio==='Off')add('Audio level',0x2e0,'Unavailable','Locked');
  else if(audio)add('Audio level',0x2e0,level<=31?String(level):null,evidence('level',level));
  add('Wind noise reduction',0x2c3,onOff[b[0x2c3]],'Stored');
  add('Level display',0x2e3,onOff[b[0x2e3]],'Stored');
  add('Audio timing',0x2e5,['Live','Lip Sync'][b[0x2e5]],'Stored');
  const forced=!sq&&(av||record==='120p 100M');
  if(forced&&b[0x47b]!==0)conflict('Proxy',0x47b,'Expected Off in this mode');
  else add('Proxy',0x47b,onOff[b[0x47b]],forced?'Locked':'Stored','Proxy output unverified');

  group='Stabilization & crop';
  const steady=copies('SteadyShot',[0x2a7,0x2c1],{0:'Off',2:'On'},sq?'Stored':'Observed');
  const adjust=copies('Adjustment',[0x48d,0x491],['Auto','Manual'],steady===2?(sq?'Stored':'Observed'):'Retained');
  copies('Focal length',[0x48f,0x493],focalLengths,steady===2&&adjust===1?(sq?'Stored':'Observed'):'Retained');
  add('APS-C / Super 35mm',0x5d6,['Manual Off','Manual On','Auto'][b[0x5d6]],'Stored','Actual field of view unverified');
  add('Manual crop preference',0x745,onOff[b[0x745]],b[0x5d6]===2?'Retained':'Stored');

  group='Color';
  add('White balance',0x197,{1:'Auto',2:'Daylight',3:'Cloudy',4:'Shade',5:'Fluor. Cool White',6:'Fluor. Day White',7:'Fluor. Daylight',8:'Fluor. Warm White',9:'Incandescent',10:'Flash',11:'Custom 1',12:'Custom 2',13:'Custom 3',14:'Temperature / Filter',18:'Underwater Auto'}[b[407]]);
  const kelvin=b[0x1d5];
  add('Temperature',0x1d5,kelvin?kelvin*100+' K':null,b[0x197]!==14?'Retained':[45,55].includes(kelvin)?'Observed':'Inferred');
  add('Picture Profile',0x313,b[787]===0?'Off':b[787]<=10?'PP'+b[787]:null,'Stored','Selector only');

  group='Stored values';
  if(sq)retained('Movie audio',0x2a5,audio);
  if(sq||audio!=='On')retained('Movie level',0x2e0,level<=31?String(level):null);
  if(sq)retained('Movie format',0x28f,{3:'AVCHD',9:'XAVC S'}[b[0x28f]]);
  if(sq||!av)retained('AVCHD quality',0x293,quality);
  for(const [bank,[r,m]] of Object.entries(banks)){
    if(bank!==format)add(bank,[r,m],setting(bank,b[r],b[m]),sq||format?'Retained':'Stored');
  }
  if(!sq&&!format)add('XAVC selectors',[0x29f,0x2a1,0x29d,0x295],'Unresolved','Raw');
  if(sq||av)retained('XAVC selectors',[0x29f,0x2a1,0x29d,0x295],'Inactive');
  retained('Stills focus',0x2d2,'Inactive');
  add('Unmapped',[0x63b,0x2c9],'Unmapped','Raw');
}

// Video rows vary by format. Use semantic keys, never the position of a
// stills field, to compare AVCHD, XAVC S and S&Q side by side.
function videoRows(profiles){
  const groups=new Map();
  profiles.forEach((profile,column)=>{
    if(!profile||profile.family==='Stills')return;
    for(const f of profile.fields){
      if(!groups.has(f.group))groups.set(f.group,new Map());
      const group=groups.get(f.group);
      if(!group.has(f.name))group.set(f.name,{...f,cells:Array(profiles.length).fill(null)});
      group.get(f.name).cells[column]=f;
    }
  });
  return [...groups.values()].flatMap(group=>[...group.values()]);
}
function parseProfile(bytes, expectedSlot) {
  const text = (pos,length)=>String.fromCharCode(...bytes.subarray(pos,pos+length));
  const stamp = text(18,15), match = /^CAMPRO0([1-4])\.DAT$/.exec(text(38,12));
  if(bytes.length!==4608 || text(0,14)!=='SONY ILCE-7M3\0' || !match ||
     !/^\d{8}_\d{6}$/.test(stamp) || (expectedSlot && +match[1]!==expectedSlot))
    throw Error('Expected a 4,608-byte Sony ILCE-7M3 CAMPRO01–04 file with a matching header.');
  const u16 = i=>bytes[i]+bytes[i+1]*256, fields=[];
  function field(group,name,offsets,value,grade='Tested',note=''){
    if(!Array.isArray(offsets)) offsets=[offsets];
    fields.push({group,name,offsets,value,grade,note,raw:offsets.map(i=>bytes[i]).join(' ')});
  }
  function choice(group,name,i,map,grade='Tested',note=''){
    const code=bytes[i], label=map[code];
    field(group,name,i,label??'Code '+code,label?grade:'Unknown',note);
  }
  const family=memoryFamily(bytes);
  if(family!=='Stills'){
    const issues=checkProfile(bytes);
    if(!issues.length)videoFields(bytes,family,field,u16);
    return {bytes,slot:+match[1],stamp,fields,issues,family};
  }
  const mode=bytes[0x17d], auto=bytes[0x191]===0;
  choice('Exposure','Shooting mode',0x17d,{1:'P · Program',2:'A · Aperture',3:'S · Shutter',4:'M · Manual'});
  field('Exposure','Aperture',[330,331],u16(330)?'ƒ/'+u16(330)/100:'Unknown',u16(330)?'Tested':'Unknown',[1,3].includes(mode)?'Auto · stored':'');
  const a=u16(332), b=u16(334),speed=readShutter(bytes);
  field('Exposure','Shutter setting',[320,321],speed?'1/'+speed+' s':'Unknown',speed?(inferred(0,'shutter',speed)?'Inferred':'Tested'):'Unknown',[1,2].includes(mode)?'Stored':'Fixed shutter setting');
  field('Exposure','Shutter time',[332,333,334,335],a&&b?(b===1?a:a+'/'+b)+' s':'Unknown',a&&b?'Tested':'Unknown',[1,2].includes(mode)?'Auto · stored':'');
  choice('Exposure','ISO',0x191,{0:'Auto',...isoCodes},inferred(0,'iso',bytes[401])?'Inferred':'Tested');
  const inactive=auto?'':'Stored only';
  choice('Auto ISO','Minimum',0x27b,isoCodes,inferred(0,'low',bytes[635])?'Inferred':'Tested',inactive);
  choice('Auto ISO','Maximum',0x279,isoCodes,inferred(0,'high',bytes[633])?'Inferred':'Tested',inactive);
  choice('Auto ISO','Minimum shutter',0x49b,Object.fromEntries(Object.entries(minSpeeds).map(([k,v])=>[k,v+' s'])),'Tested',auto&&[1,2].includes(mode)?'':'Stored only');
  if(bytes[728]===1)field('Focus & drive','Focus mode',[722,728],'Check on camera','Unknown','Possible manual focus override');
  else field('Focus & drive','Focus mode',[722,728],focusModes[bytes[722]]??'Unknown',focusModes[bytes[722]]?'Tested':'Unknown');
  const focus=focusReading(bytes);
  field('Focus & drive','Focus area',[...ranges.area,...ranges.size,477],focus.value,focus.grade,focus.note);
  const drive=readDrive(bytes);
  field('Focus & drive','Drive',[397,391,734,399,1197],driveLabels[drive]||'Unknown',drive==null||drive===1?'Unknown':drive>=6?'Observed':'Tested');
  for(const [name,a,c,map] of [['SteadyShot',679,705,{0:'Off',2:'On'}],['Adjustment',1165,1169,['Auto','Manual']],['Focal length',1167,1171,focalLengths]]){
    const ok=bytes[a]===bytes[c],value=ok&&map[bytes[a]];
    field('Stabilization',name,[a,c],value||'Unknown',!ok?'Conflict':value?'Observed':'Unknown');
  }
  const kelvinCode=bytes[0x1d5], wb=bytes[0x197];
  const wbNames={
    1:'Auto',2:'Daylight',3:'Cloudy',4:'Shade',
    5:'Fluor.: Cool White',6:'Fluor.: Day White',7:'Fluor.: Daylight',8:'Fluor.: Warm White',
    9:'Incandescent',10:'Flash',11:'Custom 1',12:'Custom 2',13:'Custom 3',14:'C.Temp./Filter',18:'Underwater Auto'
  };
  choice('Color & metering','White balance',0x197,wbNames);
  field('Color & metering','Manual Kelvin',0x1d5,kelvinCode*100+' K',
    [32,40,45,50,55,60,70,75].includes(kelvinCode)?'Tested':'Inferred',
    wb===14?'':wbNames[wb]?'Stored · inactive':'WB mode unknown');
  function shift(group,name,offset,positive,negative,grade,note){
    const v=readShift(bytes,offset),fraction=v!=null&&!Number.isInteger(v);
    const label=v==null?'Unknown':v===0?'0':(v>0?positive:negative)+Math.abs(v);
    const round=fraction&&shiftRound(offset,v);
    const evidence=v==null?'Unknown':fraction?(round?'Tested':'Inferred'):Math.abs(v)>3?'Inferred':grade;
    field(group,name,shiftOffsets(offset),label,evidence,[note,round?'Round '+round:fraction?'Inferred fraction':''].filter(Boolean).join(' · '));
  }
  for(const [name,offset,positive,negative] of [
    ['Kelvin Amber–Blue',0x1b5,'A','B'],['Kelvin Green–Magenta',0x1d3,'M','G']
  ])shift('Color & metering',name,offset,positive,negative,'Tested',wb===14?'':'Kelvin only · inactive');
  choice('Color & metering','Metering',0x1d9,meterNames);
  choice('Image quality','Still format',0x200,{0:'JPEG',1:'RAW',2:'RAW + JPEG'},'Tested');
  choice('Image quality','JPEG quality',0x1fe,{0:'Standard',1:'Fine',2:'Extra Fine'},'Tested',bytes[0x200]===1?'Stored · inactive for RAW only':'');
  // Selector IDs and adjustment table indices diverge after Neutral.
  // Each evidence array lists observed bytes for contrast, saturation and sharpness.
  const steps={253:'−3',254:'−2',255:'−1',0:'0',1:'+1',2:'+2',3:'+3'};
  const observedTriplet=[[3],[254],[1]];
  const styles=[
    [1,'Standard',0,'all'],[2,'Vivid',1,[[0,3],[0,3],[0,3]]],
    [3,'Neutral',2,observedTriplet],[4,'Portrait',6,observedTriplet],
    [7,'Clear',3,observedTriplet],[8,'Deep',4,observedTriplet],[9,'Light',5,observedTriplet],[5,'Landscape',7,observedTriplet],
    [10,'Sunset',8,observedTriplet],[12,'Autumn Leaves',10,observedTriplet],
    [11,'Night Scene',9,observedTriplet],[6,'Black & White',11,observedTriplet],[14,'Sepia',12,observedTriplet]
  ];
  const styleNames=Object.fromEntries(styles), box=bytes[0x264];
  const pp=bytes[0x313], ppSelected=pp>=1 && pp<=10;
  const effect=bytes[0x2af];
  const effects={0:'Off',1:'Toy Camera',2:'Pop Color',3:'Posterization',4:'Retro Photo',
    5:'Soft High-key',6:'Partial Color',7:'High Contrast Mono.',10:'Rich-tone Mono.'};
  const effectLock=effect && effects[effect]?'Stored · locked by Picture Effect':'';
  const styleLock=effectLock || (ppSelected?'Stored · locked by Picture Profile':'');
  choice('JPEG color','Creative Style',0x256,styleNames,'Tested',styleLock);
  if(styleLock){
    const styleField=fields[fields.length-1];
    styleField.display='Standard';
    styleField.note='Stored: '+styleField.value+styleLock.slice(6);
  }
  const controls=[['Contrast',0x20a],['Saturation',0x224],['Sharpness',0x23c]];
  for(const [id,style,index,evidence] of styles){
    for(const [k,[name,base]] of controls.entries()){
      if(k===1 && index>=11) continue; // Monochrome styles have no saturation control.
      const offset=base+2*index;
      const tested=evidence==='all'||evidence?.[k].includes(bytes[offset]);
      choice(style+' JPEG adjustments',name,offset,steps,tested?'Tested':'Inferred',
        box===255 && bytes[0x256]===id?styleLock:'Stored · inactive');
    }
  }
  // Round 55 identified three X/Y pairs. They are diagnostics only, outside manager settings.
  const points=ranges.point.map(i=>u16(i)+', '+u16(i+3));
  const samePoint=new Set(points).size===1;
  const observed=['3200, 2400','4700, 2400','4700, 1727'].includes(points[0]);
  field('Other stored data','Stored focus point (X, Y)',ranges.point.flatMap(i=>[i,i+1,i+3,i+4]),
    samePoint?points[0]:'Mixed positions',!samePoint?'Unknown':observed?'Tested':'Inferred',
    'Read only · raw coordinates may be inactive. Shooting profiles ignore position.');
  // Round 37: active HDR takes precedence over the DRO code.
  const levels={1:'Auto',2:'Lv1',3:'Lv2',4:'Lv3',5:'Lv4',6:'Lv5'};
  const hdrLevels={1:'Auto',3:'1.0 EV',5:'2.0 EV',7:'3.0 EV',9:'4.0 EV',11:'5.0 EV',13:'6.0 EV'};
  const droGrade=code=>[3,5].includes(code)?'Inferred':'Tested';
  const hdrGrade=code=>[5,9,11].includes(code)?'Inferred':'Tested';
  const hdr=bytes[0x208],dro=bytes[0x206];
  const selection=hdr ? (hdrLevels[hdr] && 'HDR '+hdrLevels[hdr]) :
    dro ? (levels[dro] && 'DRO '+levels[dro]) : 'Off';
  field('Dynamic range','DRO/Auto HDR',[0x206,0x208],
    selection||'Code '+(hdr||dro),!selection?'Unknown':hdr?hdrGrade(hdr):droGrade(dro),effectLock);
  choice('Dynamic range','Remembered DRO',0x204,levels,droGrade(bytes[0x204]));
  // Camera recipes by box, Rounds 17–19. Monochrome saturation is retained only.
  const observedBoxes=[
    [[2,253,2,255]], [[7,1,253,2],[2,255,1,3]], [[10,254,1,3],[6,1,1,254]],
    [[9,3,255,254],[14,253,255,2]], [[8,255,3,253]], [[2,2,253,1]]
  ];
  choice('Custom styles','Active Style Box',0x264,
    {255:'None',0:'Box 1',1:'Box 2',2:'Box 3',3:'Box 4',4:'Box 5',5:'Box 6'},
    box===255||box<observedBoxes.length?'Tested':'Inferred');
  for(let i=0;i<6;i++){
    const group='Style Box '+(i+1), assigned=0x258+2*i, code=bytes[assigned];
    const note=box===i?'':'Stored · inactive';
    choice(group,'Base style',assigned,styleNames,observedBoxes[i].some(r=>r[0]===code)?'Tested':'Inferred',note);
    for(const [k,[name]] of controls.entries()){
      const offset=0x2eb+12*k+2*i;
      if(k===1 && (code===6||code===14)){
        const raw=bytes[offset], retained=steps[raw];
        const tested=observedBoxes[i].some(r=>r[0]===code && r[2]===raw);
        field(group,name,offset,'N/A',retained===undefined?'Unknown':tested?'Tested':'Inferred',
          'Monochrome · stored '+(retained??('code '+raw))+(note?' · inactive':''));

        continue;
      }
      choice(group,name,offset,steps,observedBoxes[i].some(r=>r[k+1]===bytes[offset])?'Tested':'Inferred',note);
    }
  }
  // Fluorescent storage order differs from selector order. Underwater Auto occupies position 11. Round 25 confirmed Custom 1–3 in positions 12–14.
  const shiftSlot={1:1,2:2,3:3,4:4,5:6,6:7,7:8,8:5,9:9,10:10,18:11,11:12,12:13,13:14};
  const observedShifts={1:[3,2],2:[1,254],3:[2,1],4:[255,2],5:[2,253],6:[3,255],7:[253,1],8:[254,3],9:[254,255],10:[253,254],11:[254,253],12:[3,2],13:[255,254],18:[2,3]};
  const axes=[['Amber–Blue',0x199,'A','B'],['Green–Magenta',0x1b7,'M','G']];
  for(const id of [1,2,3,4,5,6,7,8,9,10,18,11,12,13]){
    for(const [axis,[name,base,positive,negative]] of axes.entries()){
      const offset=base+2*(shiftSlot[id]-1);
      const tested=observedShifts[id][axis]===bytes[offset] ||
        ([1,3].includes(id) && bytes[offset]===0) || // Round 52 centered Auto and Cloudy
        (id===2 && [3,1][axis]===bytes[offset]); // Round 25 M4 Daylight
      shift('White balance · '+wbNames[id],name,offset,positive,negative,tested?(id===6?'Supported':'Tested'):'Inferred',
        wb===id?'':'Stored · inactive');
    }
  }
  // Round 26 isolated priority from the two Auto fine-tuning axes.
  choice('Auto white balance','Priority Set in AWB',0x5ce,
    {1:'Standard',2:'Ambience',3:'White'},'Tested',
    wb===1?'':wbNames[wb]?'Stored · inactive':'WB mode unknown');
  // Round 27 isolated both settings with JPEG Fine selected.
  choice('Noise reduction','High ISO NR',0x287,{0:'Off',1:'Low',2:'Normal'});
  choice('Noise reduction','Long Exposure NR',0x285,{0:'Off',1:'On'});
  // Round 29 isolated compression in both RAW-capable formats.
  choice('Image quality','RAW file type',0x685,{0:'Compressed',1:'Uncompressed'},'Tested',
    bytes[0x200]===0?'Stored · inactive for JPEG only':'');
  // Auto depends on the lens, independently of Shoot.: Manual.
  const sizeCode=bytes[0x1fa], ratioCode=bytes[0x1fc], crop=bytes[0x5d6];
  const full={1:['24M','10M','6.0M'],2:['20M','8.7M','5.1M']};
  const aps={1:['10M','6.0M','2.6M'],2:['8.7M','5.1M','2.2M']};
  const mp=(crop===1?aps:crop===0||crop===2?full:{})[ratioCode]?.[sizeCode];
  const sizeLabel=['L','M','S'][sizeCode];
  const sizeNote=bytes[0x200]===1?'Stored · inactive for RAW only':!mp?'Check crop and ratio':
    crop===2?'Auto · assumes full-frame lens':crop===1?'APS-C':'Full frame';
  field('Image quality','JPEG image size',[0x1fa,0x1fc,0x5d6],
    sizeLabel ? sizeLabel+(mp?': '+mp:'') : 'Code '+sizeCode,
    mp?'Tested':'Unknown',sizeNote);
  choice('Image quality','Aspect ratio',0x1fc,{1:'3:2',2:'16:9'},'Tested');
  const unknown30=[0x71e,0x724,0x72a];
  field('Research','Unidentified values',unknown30.flatMap(i=>[i,i+1]),
    unknown30.map(u16).join(' / '),'Unknown','Stayed at 2400 in Round 31 after returning to 3:2 · cause unknown');
  choice('APS-C/Super 35mm','Shooting',0x5d6,{0:'Manual',1:'Manual',2:'Auto'},'Tested',
    crop===2?'Lens determines crop':crop<=1&&crop!==bytes[0x745]?'Unexpected manual combination':'');
  choice('APS-C/Super 35mm','Shoot.: Manual',0x745,{0:'Off',1:'On'},'Tested',
    crop===2?'Selectable in Auto':'');
  choice('Image quality','Color Space',0x282,{0:'sRGB',1:'AdobeRGB'});
  // Round 35 isolated each correction against the all-Auto reference.
  const compensation={0:'Auto',1:'Off'};
  choice('Lens Comp.','Shading Comp.',0x5d8,compensation);
  choice('Lens Comp.','Chro. Aber. Comp.',0x5da,compensation);
  choice('Lens Comp.','Distortion Comp.',0x5dc,compensation);
  choice('Dynamic range','Remembered HDR',0x202,{0:'—',...hdrLevels},hdrGrade(bytes[0x202]));
  choice('JPEG color','Picture Effect',0x2af,effects,'Tested',
    effectLock?'Picture Profile also locked':'');
  // Only the selected effect uses its variant. Other choices persist across saves.
  const variants=[
    [1,0x2b1,['Normal','Cool','Warm','Green','Magenta'],[0,1,2,3,4]],
    [3,0x2b3,['Color','Black & White'],[0,1]],
    [6,0x2b5,['Red','Green','Blue','Yellow'],[0,1,2,3]]
  ];
  for(const [id,offset,labels,tested] of variants){
    choice('Picture Effect variants',effects[id],offset,labels,
      tested.includes(bytes[offset])?'Tested':'Inferred',
      effect===id?'Active':effects[effect]?'Stored · inactive':'Effect unknown');
  }
  const profilesByCode={0:'Off'};
  for(let n=1;n<=10;n++) profilesByCode[n]='PP'+n;
  choice('JPEG color','Picture Profile',0x313,profilesByCode,
    'Tested',
    effectLock);
  // PP1–7 use seven entries per field. PP8–10 appear in a separate three-entry block.
  const ppFields=[['Black Level',0x315,15],['Saturation',0x3a1,32],['Color Phase',0x3af,7]];
  const gammas={3:'ITU709',4:'Movie',5:'Still',6:'Cine1',7:'Cine2',8:'Cine3',9:'Cine4',10:'ITU709(800%)',11:'S-Log2',12:'S-Log3',13:'HLG1',14:'HLG2',15:'HLG3',16:'HLG'};
  const colors={3:'Pro',4:'ITU709 Matrix',5:'Movie',6:'Still',7:'Cinema',8:'S-Gamut',9:'Black & White',10:'S-Gamut3',11:'S-Gamut3.Cine',21:'709',22:'BT.2020'};
  // Round 49 observed values in storage order. Combined edits support the
  // layout but do not isolate every control. Gamma is graded separately.
  const pattern49=[9,null,0,251,null,2,2,4,253,3,12,249,1,254,3,252,5,250,4,1,255,4,6,3,2];
  for(let slot=1;slot<=10;slot++){
    function match49(base,raw){
      if(slot<8)return false;
      if(base===0x34d)return slot===8?[0,1].includes(raw):raw===(slot===9?1:0);
      return pattern49[(base-0x315)/14]===raw;
    }
    const offset=base=>slot<=7?base+2*(slot-1):0x523+6*((base-0x315)/14)+2*(slot-8);
    for(const [name,base,limit] of ppFields){
      const pos=offset(base), raw=bytes[pos], n=raw>=128?raw-256:raw;
      const valid=Math.abs(n)<=limit;
      const value=n<0?'−'+Math.abs(n):n>0?'+'+n:'0';
      const grade=match49(base,raw)?'Pattern':slot===8&&base===0x3a1&&[0,2].includes(n)?'Supported':
        slot===1&&[-5,0,5].includes(n)?'Tested':
        slot===2&&[0,5].includes(n)?'Supported':
        (slot===3||slot===7)&&(n===0||n===({0x315:3,0x3a1:5,0x3af:-3})[base])?'Tested':'Inferred';
      const note=pp===slot?'':'Stored · PP'+slot+' not selected';
      field('Picture Profile · PP'+slot,name,pos,valid?value:'Code '+raw,
        valid?grade:'Unknown',note);
    }
    const gamma=offset(0x323), color=offset(0x393);
    const note=pp===slot?'':'Stored · PP'+slot+' not selected';
    const gSupported=({3:[3,6],7:[4,11],8:[4,8,12],9:[8,11,12],10:[3,14]}[slot]||[]).includes(bytes[gamma]);
    const cSupported=({3:[3],7:[5,6,8],8:[11],9:[10,11],10:[22]}[slot]||[]).includes(bytes[color]);
    const gammaTested=({3:[4,5],4:[10],5:[16],6:[13],7:[4,7,15],8:[8,9],9:[8]}[slot]||[]).includes(bytes[gamma]);
    const colorTested=({3:[4,5],4:[9],5:[21],6:[22],7:[5,7,21]}[slot]||[]).includes(bytes[color]);
    choice('Picture Profile · PP'+slot,'Gamma',gamma,gammas,gammaTested?'Tested':gSupported?'Supported':'Inferred',note);
    choice('Picture Profile · PP'+slot,'Color Mode',color,colors,colorTested?'Tested':match49(0x393,bytes[color])?'Pattern':cSupported?'Supported':'Inferred',note);
    const group='Picture Profile · PP'+slot;
    const detail=bytes[offset(0x41f)];
    const knee=bytes[offset(0x34d)];
    const slopeOff=knee===1&&bytes[offset(0x385)]===5;
    const autoDisabled=knee===0&&[5,6,7,8,9,10,11,12,13,14,15,16].includes(bytes[gamma]);
    function parameter(name,base,labels,pp3,pp7,mode){
      const pos=offset(base), raw=bytes[pos];
      const resetMatch=slot===10&&({0x377:[2,10],0x385:[3,5],0x411:[249,0]}[base]||[]).includes(raw);
      const grade=(slot===3?pp3:slot===7?pp7:[]).includes(raw)?'Tested':match49(base,raw)?'Pattern':resetMatch?'Supported':'Inferred';
      const control=base>=0x42d?detail:knee;
      const inactive=note || (mode!==undefined&&mode!==control?
        (base>=0x42d?'Stored · inactive Detail setting':'Stored · inactive Knee setting'):'');
      const reason=base===0x34d&&slopeOff?'Knee off · Manual slope +5':
        base===0x34d&&autoDisabled?'Auto Knee disabled by Gamma':'';
      choice(group,name,pos,labels,grade,inactive||reason);
    }
    function signed(name,base,limit,pp3,pp7,mode){
      const labels={};
      for(let n=-limit;n<=limit;n++)labels[n&255]=n<0?'−'+(-n):n>0?'+'+n:'0';
      parameter(name,base,labels,pp3,pp7,mode);
    }
    const points=(min,count)=>Array.from({length:count},(_,k)=>(min+2.5*k)+'%');
    parameter('Black Gamma Range',0x331,['Wide','Middle','Narrow'],[0,1,2],[0,1]);
    signed('Black Gamma Level',0x33f,7,[0,6],[0,250]);
    parameter('Knee Mode',0x34d,['Auto','Manual'],[0,1],[0,1]);
    parameter('Auto Max Point',0x35b,points(90,5),[0],[4],0);
    parameter('Auto Sensitivity',0x369,['High','Mid','Low'],[2],[0],0);
    parameter('Manual Point',0x377,points(75,13),[2,8],[8,10],1);
    signed('Manual Slope',0x385,5,[0,252],[0,4],1);
    ['Red','Green','Blue','Cyan','Magenta','Yellow'].forEach((channel,k)=>{
      signed('Color Depth · '+channel,0x3bd+14*k,7,[0,k+1],[0,256-[1,2,3,4,5,7][k]]);
    });
    signed('Detail Level',0x411,7,[0,6],[0,250]);
    parameter('Detail Adjust Mode',0x41f,['Auto','Manual'],[0,1],[0,1]);
    signed('V/H Balance',0x42d,2,[2],[254],1);
    parameter('B/W Balance',0x43b,['Type1','Type2','Type3','Type4','Type5'],[0],[4],1);
    const levels=['0','1','2','3','4','5','6','7'];
    parameter('Limit',0x449,levels,[1],[6],1);
    parameter('Crispning',0x457,levels,[5],[2],1);
    parameter('Hi-Light Detail',0x465,levels.slice(0,5),[3],[1],1);
  }
  // Append so existing research indices stay stable. The viewer groups this with Metering.
  const spotNote=bytes[0x1d9]===4?'':meterNames[bytes[0x1d9]]?'Stored · inactive':'Metering mode unknown';
  choice('Color & metering','Spot metering size',0x5d0,meterSizes,'Tested',spotNote);
  choice('Color & metering','Spot metering point',0x5d4,meterPoints,'Tested',spotNote);
  choice('Color & metering','Face priority in Multi',0x73f,{1:'Off',2:'On'},'Tested',
    bytes[0x1d9]===1?'':meterNames[bytes[0x1d9]]?'Stored · inactive':'Metering mode unknown');
  return {bytes,slot:+match[1],stamp,fields,family,issues:checkProfile(bytes)};
}

if (typeof module !== 'undefined' && module.exports) module.exports = {inferred,isoCodes,minSpeeds,shutterSteps,shutterCodes,readShutter,readDrive,driveLabels,focalLengths,recordings,recordingCode,videoRows,memoryFamily,meterNames,meterSizes,meterPoints,ranges,spotKeys,focusModes,focusNames,focusReading,parseProfile,checkProfile,readShift,shiftOffsets,testedShift};
