'use strict';
const {check,validate,seal,fixture}=require('./media');
const {meterNames,meterSizes,meterPoints,ranges,spotKeys,focusModes,focusNames,focusReading,readShift,shiftOffsets,testedShift}=require('../editor/web/a7iii/campro');
const codec=require('../editor/web/a7iii/campro');
const factory=require('../docs/factory.json');
const fields={},defaults={},banks=Array.from({length:10},(_,i)=>i+1);
const list=(values,start=0)=>Object.fromEntries(values.map((v,i)=>[i+start,String(v)]));
const span=(lo,hi,step=1)=>Array.from({length:1+(hi-lo)/step},(_,i)=>lo+i*step);
const signed=(limit,pos='+',neg='−')=>Object.fromEntries(span(-limit,limit).map(i=>[i,i?(i>0?pos:neg)+Math.abs(i):'0']));
const numbers=(a,b,step=1,suffix='')=>Object.fromEntries(span(a,b,step).map(v=>[v,v+suffix]));
function field(key,group,label,options,initial,offset=null,extra={}){
  if(Array.isArray(options))options=list(options);
  check(!fields[key]&&Object.hasOwn(options,initial),'Bad default '+key);
  fields[key]={key,group,label,options,offset,...extra};
  defaults[key]=initial;
}
const exp='Exposure',image='Image quality',wb='White balance',style='Creative Style',range='DRO / Auto HDR',effect='Picture Effect',pp='Picture Profile';
field('mode',exp,'Shooting mode',list(['P · Program','A · Aperture priority','S · Shutter priority','M · Manual'],1),2,381);
const stops=[12,14,18,20,25,28,32,35,40,45,50,56,63,71,80,90,100,110,130,140,160,180,200,220];
field('aperture',exp,'Aperture',Object.fromEntries(stops.map(v=>[v,'f/'+(v/10).toFixed(1)])),40,330,{width:2});
field('shutter',exp,'Shutter speed',Object.fromEntries(codec.shutterSteps.map(v=>[v,'1/'+v+' s'])),250,320,{width:2,order:codec.shutterSteps});
field('iso',exp,'ISO',{0:'Auto',...codec.isoCodes},0,401);
field('low',exp,'Auto ISO minimum',codec.isoCodes,11,635);
field('high',exp,'Auto ISO maximum',codec.isoCodes,32,633);
field('threshold',exp,'ISO AUTO Min. SS',{0:'Standard',...codec.minSpeeds},0,1179);
field('ev',exp,'Exposure compensation',Object.fromEntries(span(-15,15).map(i=>[i,+(i/3).toFixed(1)+' EV'])),0);
field('meter',exp,'Metering mode',meterNames,1,0x1d9);
field('meterFace',exp,'Face priority in Multi',['Off','On'],1,0x73f);
field('meterSize',exp,'Spot metering size',meterSizes,2,0x5d0);
field('meterPoint',exp,'Spot metering point',meterPoints,1,0x5d4);
field('focus','Focus','Focus mode',focusModes,3,722);
field('area','Focus','Focus area',focusNames,1,ranges.area[0],{order:[1,11,2,...spotKeys,12]});
field('eyePriority','Focus','Face/Eye priority in AF',['Off','On'],1);
field('eye','Focus','Face / Eye subject',['Human','Animal'],0);
field('drive','Drive','Drive mode',codec.driveLabels,3,397);
field('format',image,'File format',['JPEG','RAW','RAW + JPEG'],2,512);
field('raw',image,'RAW file type',['Compressed','Uncompressed'],0,1669);
field('quality',image,'JPEG quality',['Standard','Fine','Extra Fine'],2,510);
field('size',image,'JPEG image size',['L','M','S'],0,506);
field('aspect',image,'Aspect ratio',{1:'3:2',2:'16:9'},1,508);
field('crop',image,'APS-C / Super 35mm',['Manual','Auto'],1,1494);
field('manualCrop',image,'Shoot. Manual',['Off','On'],0,1861);
field('space',image,'Color space',['sRGB','Adobe RGB'],0,642);
field('noise',image,'High ISO NR',['Off','Low','Normal'],2,647);
field('long',image,'Long exposure NR',['Off','On'],1,645);
for(const [i,k] of ['Shading','Chromatic aberration','Distortion'].entries())field('lens'+i,image,k+' comp.',['Auto','Off'],0,1496+i*2);
const wbOptions={...list(['Auto','Daylight','Cloudy','Shade','Fluor. Cool White','Fluor. Day White','Fluor. Daylight','Fluor. Warm White','Incandescent','Flash','Custom 1','Custom 2','Custom 3','Temperature / Filter'],1),18:'Underwater Auto'};
field('wb',wb,'White balance',wbOptions,1,407);
field('priority',wb,'AWB priority',list(['Standard','Ambience','White'],1),1,1486);
field('kelvin',wb,'Temperature',Object.fromEntries(span(25,99).map(i=>[i,i*100+' K'])),55,469);
// Sony specifies 29 Amber/Blue positions and 57 Green/Magenta positions including zero.
const shifts=(units,positive,negative)=>Object.fromEntries(span(-7*units,7*units).map(t=>{
  const v=t/units;
  return [v,t?(t>0?positive:negative)+Math.abs(v):'0'];
}));
for(const [i,id] of [1,2,3,4,8,5,6,7,9,10,18,11,12,13,14].entries()){
  field('ab'+id,wb,wbOptions[id]+' · Amber / Blue',shifts(2,'A','B'),0,409+i*2,{wb:id});
  field('gm'+id,wb,wbOptions[id]+' · Green / Magenta',shifts(4,'M','G'),0,439+i*2,{wb:id});
}
const styleIDs=[1,2,3,7,8,9,4,5,10,11,12,6,14];
const styles=Object.fromEntries(['Standard','Vivid','Neutral','Clear','Deep','Light','Portrait','Landscape','Sunset','Night Scene','Autumn Leaves','Black & White','Sepia'].map((v,i)=>[styleIDs[i],v]));
field('box',style,'Style Box',{255:'Named styles',...list(span(1,6).map(i=>'Box '+i))},255,612);
field('style',style,'Named style',styles,1,598,{order:styleIDs});
for(const [i,id] of styleIDs.entries()){
  for(const [j,name] of ['Contrast','Saturation','Sharpness'].entries()){
    if(i>=11&&j===1)continue;
    field('style'+id+'_'+j,style,styles[id]+' · '+name,signed(3),0,[522,548,572][j]+i*2,{style:id});
  }
}
for(let i=0;i<6;i++){
  const label='Box '+(i+1)+' · ';
  field('base'+i,style,label+'Base style',styles,styleIDs[i],600+2*i,{box:i,order:styleIDs});
  for(const [j,name] of ['Contrast','Saturation','Sharpness'].entries())
    field('box'+i+'_'+j,style,label+name,signed(3),0,747+j*12+2*i,{box:i});
}
field('dr',range,'Dynamic range',['Off','DRO','Auto HDR'],0,518);
field('dro',range,'DRO level',list(['Auto','Lv1','Lv2','Lv3','Lv4','Lv5'],1),1,516);
field('hdr',range,'HDR exposure difference',{0:'Unset',1:'Auto',3:'1 EV',5:'2 EV',7:'3 EV',9:'4 EV',11:'5 EV',13:'6 EV'},1,514);
field('effect',effect,'Picture Effect',{0:'Off',1:'Toy Camera',2:'Pop Color',3:'Posterization',4:'Retro Photo',5:'Soft High-key',6:'Partial Color',7:'High Contrast Mono',10:'Rich-tone Mono'},0,687);
field('toy',effect,'Toy Camera',['Normal','Cool','Warm','Green','Magenta'],0,689,{effect:1});
field('poster',effect,'Posterization',['Color','Black & White'],0,691,{effect:3});
field('partial',effect,'Partial Color',['Red','Green','Blue','Yellow'],0,693,{effect:6});
field('pp',pp,'Active Picture Profile',['Off',...banks.map(i=>'PP'+i)],0,787);
const parameters=[
  ['Black Level',signed(15)],['Gamma',list(['ITU709','Movie','Still','Cine1','Cine2','Cine3','Cine4','ITU709(800%)','S-Log2','S-Log3','HLG1','HLG2','HLG3','HLG'],3)],
  ['Black Gamma Range',['Wide','Middle','Narrow']],['Black Gamma Level',signed(7)],
  ['Knee Mode',['Auto','Manual']],['Auto Max Point',span(90,100,2.5).map(n=>n+'%')],['Auto Sensitivity',['High','Mid','Low']],
  ['Manual Point',span(75,105,2.5).map(n=>n+'%')],['Manual Slope',signed(5)],
  ['Color Mode',{...list(['Pro','ITU709 Matrix','Movie','Still','Cinema','S-Gamut','Black & White','S-Gamut3','S-Gamut3.Cine'],3),21:'709',22:'BT.2020'}],
  ['Saturation',signed(32)],['Color Phase',signed(7)],
  ...['Red','Green','Blue','Cyan','Magenta','Yellow'].map(name=>['Depth · '+name,signed(7)]),
  ['Detail Level',signed(7)],['Detail Adjust Mode',['Auto','Manual']],['V/H Balance',signed(2)],
  ['B/W Balance',['Type1','Type2','Type3','Type4','Type5']],['Limit',numbers(0,7)],['Crispning',numbers(0,7)],['Hi-Light Detail',numbers(0,4)]
];
const pk=(n,i)=>'p'+n+'_'+i;
const bankKeys=n=>parameters.map((_,i)=>pk(n,i));
for(const bank of banks)parameters.forEach(([label,values],i)=>{
  const offset=bank<=7?789+14*i+2*(bank-1):1315+6*i+2*(bank-8);
  const options=Array.isArray(values)?list(values):values;
  const start=Object.keys(options).find(k=>options[k]===factory[offset].value);
  field(pk(bank,i),pp,'PP'+bank+' · '+label,options,+start,offset,{bank,i});
});
// New controls are nullable in migrated stills setups. Null preserves the destination.
const legacyKeys=Object.keys(fields);
field('family',exp,'Memory type',{0:'Photo',1:'Movie',4:'S&Q'},0,379,{manual:true});
field('record','Recording','Format and record setting',codec.recordings.map(a=>a[0]),2,655);
field('play','Recording','S&Q playback',{0:'60p',2:'30p',3:'24p'},2,1470);
field('fps','Recording','S&Q capture',list([1,2,4,8,15,30,60,120].map(n=>n+' fps'),1),6,1472);
field('slow',exp,'Auto Slow Shutter',['Off','On'],0,730);
field('videoFocus','Focus','Video focus mode',{1:'Manual focus (MF)',2:'Continuous AF (AF-C)'},2,728);
field('speed','Focus','AF drive speed',['Slow','Normal','Fast'],1,1160);
field('track','Focus','AF tracking sensitivity',['Responsive','Standard'],1,732);
const audioGroup='Audio & proxy',stab='Stabilization';
field('audio',audioGroup,'Audio recording',['Off','On'],1,677);
field('level',audioGroup,'Audio recording level',numbers(0,31),10,736);
field('wind',audioGroup,'Wind noise reduction',['Off','On'],0,707);
field('display',audioGroup,'Audio level display',['Off','On'],1,739);
field('timing',audioGroup,'Audio output timing',['Live','Lip Sync'],0,741);
field('proxy',audioGroup,'Proxy recording',['Off','On'],0,1147);
field('steady',stab,'SteadyShot',{0:'Off',2:'On'},2,679,{copies:[705]});
field('adjust',stab,'SteadyShot adjustment',['Auto','Manual'],0,1165,{copies:[1169]});
field('focal',stab,'SteadyShot focal length',codec.focalLengths,22,1167,{copies:[1171]});
const extraKeys=Object.keys(fields).slice(legacyKeys.length);
const photoOnly=new Set(['threshold','drive','focus','eyePriority','eye','meterPoint']);
const movieOnly=new Set(['record','slow','audio','level']);
const videoOnly=new Set(['videoFocus','speed','track','wind','display','timing','proxy']);
function applies(k,s){
  const f=fields[k];
  if(!f)return false;
  if(movieOnly.has(k))return s.family===1;
  if(['play','fps'].includes(k))return s.family===4;
  if(videoOnly.has(k))return !!s.family;
  if(s.family&&(photoOnly.has(k)||[image,effect,style,range].includes(f.group)&&!['crop','manualCrop'].includes(k)))return false;
  return true;
}
// Do not invent manual camera choices when a draft returns to Photo.
function typeEdits(s,family){
  const edits={family};
  for(const k of keys)if(!applies(k,s)&&applies(k,edits)&&s[k]==null&&fields[k].offset!==null)
    edits[k]=defaults[k];
  return edits;
}
function proxyLocked(s){return s.family===1&&(s.record===6||s.record>=11)}
function sqDuration(s){
  const fps=[0,1,2,4,8,15,30,60,120][s.fps],play={0:60,2:30,3:24}[s.play];
  return fps&&play&&!(fps===120&&play===60)?Number((fps/play).toFixed(3))+'× duration':'Unsupported pair';
}
const keys=Object.keys(fields),groups=[...new Set(keys.map(k=>fields[k].group))];
function format(k,v){return fields[k].options[v]??'Unknown'}
function valid(k,v){return Object.hasOwn(fields,k)&&Number.isFinite(v)&&Object.hasOwn(fields[k].options,v)}
function mp(s){
  return (s.crop||!s.manualCrop?[['24','10','6.0'],['20','8.7','5.1']]:[['10','6.0','2.6'],['8.7','5.1','2.2']])[s.aspect-1]?.[s.size]??'?';
}
// A custom style has a box selector, a stored base and a copy of that base in the active style byte.
function styleChoice(s){
  if(s.box===255)return valid('style',s.style)?'style'+s.style:'';
  return valid('box',s.box)?'box'+s.box:'';
}
function selectStyle(s,choice){
  const match=/^(style|box)(\d+)$/.exec(choice);
  check(match,'Choose a Creative Style');
  const id=Number(match[2]);
  if(match[1]==='style'){
    check(valid('style',id),'Unknown style');
    return {box:255,style:id};
  }
  check(id<6&&valid('box',id)&&valid('style',s['base'+id]),'Choose a base for this box first');
  return {box:id,style:s['base'+id]};
}
function monochrome(k,s){
  const i=fields[k].box;
  return i!=null&&k.endsWith('_1')&&[6,14].includes(s['base'+i]);
}
function locked(k,s){
  const f=fields[k],a=f.bank,i=f.i;
  if(!applies(k,s))return 'Unavailable for this memory type';
  if(k==='family')return 'Memory type follows the original on the card';
  if(k==='slow'&&(![1,2].includes(s.mode)||s.iso!==0))return 'Use P or A and Auto ISO';
  if(k==='level'&&s.audio!==1)return 'Turn on audio recording';
  if(k==='proxy'&&proxyLocked(s))return 'This recording mode requires proxy off';
  // V14–15 found both AF menus selectable even in MF. Their effect depends on autofocus.
  if(k==='adjust'&&s.steady!==2)return 'Turn on SteadyShot';
  if(k==='focal'&&(s.steady!==2||s.adjust!==1))return 'Choose manual SteadyShot adjustment';
  if(k==='aperture'&&![2,4].includes(s.mode))return 'A or M required';
  if(k==='shutter'&&![3,4].includes(s.mode))return 'S or M required';
  if(['low','high','threshold'].includes(k)&&s.iso!==0)return 'Select Auto ISO';
  if(k==='threshold'&&![1,2].includes(s.mode))return 'Select P or A';
  if(k==='meterFace'&&s.meter!==1)return 'Choose Multi metering';
  if((k==='meterSize'||k==='meterPoint')&&s.meter!==4)return 'Choose Spot metering';
  if(k==='raw'&&s.format===0)return 'Choose a RAW format';
  if(['quality','size','noise'].includes(k)&&s.format===1)return 'Choose a JPEG format';
  // Each white balance preset holds its own shifts, even when another preset is active.
  if(f.group===effect){
    if(s.format!==0)return 'Requires JPEG only';
    if(s.pp)return 'Switch Picture Profile off';
    if(f.effect&&f.effect!==s.effect)return 'Select '+format('effect',f.effect);
  }
  if(!s.family&&(f.group===style||f.group===range||f.group===pp)&&s.effect)return 'Switch Picture Effect off';
  if(f.group===style){
    if(s.pp)return 'Switch Picture Profile off';
    if(f.style&&s.box!==255)return 'Select named styles';
    if(f.style&&f.style!==s.style)return 'Select '+format('style',f.style);
    if(f.box!=null&&s.box!==f.box)return 'Choose Box '+(f.box+1);
    if(monochrome(k,s))return 'Monochrome';
  }
  if(k==='dro'&&s.dr!==1)return 'Select DRO';
  if(k==='hdr'&&(s.dr!==2||s.format!==0))return 'Select JPEG only and Auto HDR';
  if(a){
    const g=s[pk(a,1)],color=s[pk(a,9)],manual=s[pk(a,4)];
    if(g>=13&&[2,3].includes(i))return 'Black Gamma unavailable with HLG';
    if([5,6].includes(i)&&(manual||g>=5))return 'Requires Auto Knee and Movie or ITU709';
    if([7,8].includes(i)&&!manual)return 'Select Manual Knee';
    if(i===7&&s[pk(a,8)]===5)return 'Slope +5 disables Knee';
    if(i>=10&&i<=17&&color===9)return 'Monochrome color mode';
    if(i>=20&&!s[pk(a,19)])return 'Select Manual Detail';
  }
  return '';
}
const jpegNeeded=s=>!s.family&&(!!s.effect||s.dr===2);
function conflicts(s,relevant=banks){
  const errors=[];
  if(s.iso===0&&s.low!=null&&s.high!=null&&s.low>s.high)errors.push('Auto ISO minimum exceeds maximum');
  if(s.family===1&&!valid('record',s.record))errors.push('Choose a supported NTSC recording format');
  if(s.family===4&&(s.play==null||s.fps==null||s.play===0&&s.fps===8))errors.push('Choose 24p or 30p playback for 120 fps');
  if(proxyLocked(s)&&s.proxy===1)errors.push('Turn proxy recording off for this format');
  if(!s.family){
  if(jpegNeeded(s)&&s.format!==0)errors.push('Picture Effect and Auto HDR require JPEG only');
  if(s.effect&&(s.pp||s.dr))errors.push('Turn off Picture Effect or disable PP and dynamic range');
  if((s.dr===2||s.effect===10)&&s.drive!==0)errors.push('Auto HDR and Rich-tone Mono require Single drive');
  if(s.dr===2&&!s.hdr)errors.push('Choose an HDR level');
  if(s.dr===2&&s.pp)errors.push('Switch off PP before Auto HDR');
  }
  for(const n of relevant){
    const g=s[pk(n,1)],c=s[pk(n,9)];
    if(g==null||c==null)continue;
    if((g>=13)!==(c>=21)||c===8&&g!==11||[10,11].includes(c)&&g!==12)
      errors.push('PP'+n+' · review Gamma and Color Mode together');

  }
  return errors;
}
// Local column saves preserve dormant camera banks. Transfers check included banks. Whole packages check every bank.
function logWarning(s){
  return s.pp&&[11,12].includes(s[pk(s.pp,1)])&&(s.iso||s.low)<20?
    'Check ISO on recall. Log gamma can raise the minimum ISO.':'';
}
const saveConflicts=s=>conflicts(s,s.pp?[s.pp]:[]);
function addresses(k,s={}){
  if(k==='record')return s.record>=11?[655,659]:[655,671,673,669,661,...(s.record<7?[1203,1205]:[1199,1201])];
  if(k==='drive')return s.drive>=2&&s.drive<=5?[397,391,734]:[397];
  if(k==='area'&&s.family)return [477,...ranges.area,...ranges.size];
  const f=fields[k],o=f.offset;
  if(o==null)return [];
  if(f.wb)return shiftOffsets(o);
  if(k==='area')return [...ranges.area,...ranges.size];
  if(k==='dr')return [518,520];
  return [...span(o,o+(f.width||1)-1),...(f.copies||[])];
}
function decoded(bytes,n){
  const file=validate(bytes,n),s={};
  if(!['Stills','Movie','S&Q'].includes(file.family))return {file,s:null};
  s.family=bytes[379];
  for(const k of keys){
    const f=fields[k],o=f.offset;
    if(o==null||!applies(k,s)||f.copies?.some(i=>bytes[i]!==bytes[o])){s[k]=null;continue}
    let v=bytes[o];
    if(f.wb){s[k]=readShift(bytes,o);continue}
    if(k==='shutter')v=codec.readShutter(bytes);
    if(k==='record')v=codec.recordingCode(bytes);
    if(k==='aperture')v=(bytes[o]+256*bytes[o+1])/10;
    if(k==='area'){
      if(!s.family)v=focusReading(bytes).key;
      else if(![477,...ranges.area].every(i=>bytes[i]===v))v=null;
      else if(v===4)v=ranges.size.every(i=>bytes[i]===bytes[499])?spotKeys[bytes[499]]:null;
    }
    // Keep local On/Off values at 1/0 for existing profiles. Camera codes are 2/1.
    if(k==='focus'&&bytes[728]===1)v=null;
    if(k==='meterFace'&&!s.family)v=v===1||v===2?v-1:null;
    // Earlier simulator fixtures have zero padding here. Never interpret zero on a real card.
    if((k==='meterSize'||k==='meterPoint')&&v===0&&String.fromCharCode(...bytes.subarray(3900,3913))==='TRAINING ONLY')v=defaults[k];
    if(k==='dr')v=bytes[520]?2:bytes[518]?1:0;
    if(k==='crop')v=v===2?1:v<=1?0:null;
    if(k==='drive')v=codec.readDrive(bytes);
    if(k==='threshold'&&!v)v=null;
    if(v>=128&&valid(k,v-256))v-=256;
    s[k]=valid(k,v)?v:null;
  }
  if(s.dr===1)s.dro=valid('dro',bytes[518])?bytes[518]:null;
  if(s.dr===2)s.hdr=valid('hdr',bytes[520])?bytes[520]:null;
  return {s,file};
}
function put(b,k,s){
  const v=s[k],o=fields[k].offset;
  check(valid(k,v)&&o!==null,'Cannot encode '+k);
  if(k==='meterFace'){b[o]=s.family?v:v+1;return}
  if(k==='family'){b[379]=v;b[1468]=+(v===4);return}
  if(k==='record'){
    const [,rate,bits]=codec.recordings[v];
    if(v>=11){b[655]=3;b[659]=rate;return}
    const hd=v<7;
    b[655]=9;b[671]=hd?0:4;b[673]=hd?1:6;
    b[669]=b[hd?1203:1199]=rate;b[661]=b[hd?1205:1201]=bits;return;
  }
  if(k==='drive'){
    if(v===0)b[o]=0;
    else if(v<=5){b[o]=1;if(v>=2)b[391]=b[734]=v-2}
    return;
  }
  if(fields[k].wb){
    const [,at]=shiftOffsets(o),whole=Math.trunc(v);
    b[o]=whole;
    // Always clear any prior remainder when returning to a whole step.
    new DataView(b.buffer,b.byteOffset,b.byteLength).setInt16(at,(v-whole)*1000,true);
    return;
  }
  if(k==='area'){
    const size=spotKeys.indexOf(v);
    for(const at of s.family?[477,...ranges.area]:ranges.area)b[at]=size<0?v:4;
    if(size>=0)for(const at of ranges.size)b[at]=size;
    return;
  }
  if(k==='aperture'||k==='shutter'){
    const view=new DataView(b.buffer,b.byteOffset,b.length);
    if(k==='aperture')view.setUint16(o,v*10,true);
    else view.setUint16(o,codec.shutterCodes[v],true);
  }else if(k==='dr'){b[518]=v===1?s.dro:0;b[520]=v===2?s.hdr:0}
  else if(k==='crop')b[o]=v?2:s.manualCrop;
  else for(const at of addresses(k))b[at]=v;
}
function checkBuffer(n){
  const b=fixture(n),s={...defaults,mode:n,drive:0,high:29,threshold:7,p3_9:6,p7_1:5,p7_9:3};
  b[3915]=1; // Training layout with explicit spot size
  b[477]=1;b[332]=1;b[334]=250;
  for(const at of ranges.size)b[at]=1;
  for(const k of keys)if(fields[k].offset!==null&&applies(k,s)){
    if(fields[k].wb){
      const [whole,part]=addresses(k);
      b[whole-1]=1;b[part-1]=2;
    }
    put(b,k,s);
  }
  return seal(b);
}
// A private encoding check only. Never return the scratch file or use it as a write plan.
function verifySave(values,n=1){
  const bytes=checkBuffer(n),s={...defaults,...values};
  for(const [k,v] of Object.entries(values)){
    check(Object.hasOwn(fields,k)&&(v===null||valid(k,v)),'Invalid saved setting · '+k);
    if(v!==null&&fields[k].offset!==null&&applies(k,s))put(bytes,k,s);
  }
  // The decoder independently verifies the timestamp, payload checksum and 256 trailer words.
  const result=decoded(seal(bytes),n).s;
  for(const k of Object.keys(values)){
    if(applies(k,s)&&fields[k].offset!==null&&values[k]!==null&&!(k==='threshold'&&!s[k]||k==='drive'&&(s[k]===1||s[k]>5)||k==='dro'&&s.dr!==1||k==='hdr'&&s.dr!==2))check(result[k]===values[k],'Cannot verify '+fields[k].label);
  }
}
// Fail closed on ambiguous active video selectors and linked copies.
function videoErrors(bytes,s){
  const errors=[];
  if(!s||![1,4].includes(s.family))return ['Unknown video type'];
  const required=['mode','pp','videoFocus','area','steady','adjust','proxy',...(s.family===1?['record','audio']:['play','fps'])];
  for(const k of required)if(!valid(k,s[k]))errors.push('Check '+fields[k].label+' in camera');
  if(bytes[1167]!==bytes[1171]||!ranges.size.every(i=>bytes[i]===bytes[499]))errors.push('Stored copies disagree');
  if(s.family===4&&s.play===0&&s.fps===8)errors.push('Unsupported S&Q combination');
  if(proxyLocked(s)&&s.proxy)errors.push('Proxy must be off for this recording format');
  return errors;
}
module.exports={typeEdits,inferred:codec.inferred,logWarning,videoErrors,legacyKeys,extraKeys,applies,sqDuration,proxyLocked,styleChoice,selectStyle,monochrome,saveConflicts,testedShift,verifySave,fields,keys,groups,defaults,banks,parameters,pk,bankKeys,format,valid,mp,locked,conflicts,jpegNeeded,addresses,decoded,put,/* @lab */synthetic:checkBuffer/* @end */};
