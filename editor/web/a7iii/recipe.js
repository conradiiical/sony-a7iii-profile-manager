// Fixed-template JPEG export. Work on a fresh copy even for repeated previews.
const source51=profiles.findIndex(p=>p.group==='Round 50'&&p.slot===4);
function createM4(){
  const bytes=Uint8Array.from(atob(archive[source51][2]),c=>c.charCodeAt(0));
  const src=parseProfile(bytes,4);
  if(src.family!=='Stills'||src.issues.length||bytes[0x313]!==7||bytes[0x200]!==0)throw Error('Invalid JPEG template');
  function level(id,limit){
    const n=$(id).valueAsNumber;
    if(!Number.isInteger(n)||Math.abs(n)>limit)throw Error('Out of range · '+id);
    return n&255;
  }
  const color=Number($('tone').value);
  if(![3,6,9].includes(color))throw Error('Unknown color mode');
  bytes[0x14e]=40;
  bytes[0x191]=0;
  bytes[0x321]=level('black',15);
  bytes[0x32f]=5;
  bytes[0x33d]=0;
  bytes[0x34b]=level('shadow',7);
  bytes[0x39f]=color;
  bytes[0x3ad]=color===9?0:level('chroma',32);
  bytes[0x41d]=level('sharp',7);
  let sum=0;
  for(let j=54;j<1112;j++)sum+=bytes[j]<<((j-54)%8);
  bytes[53]=sum&255;
  const view51=new DataView(bytes.buffer);
  for(let k=0;k<256;k++){
    let word=65535;
    for(let j=k<128?32*k:k-128;j<(k<128?32*(k+1):4096);j+=k<128?1:10)word-=bytes[j];
    view51.setUint16(4096+2*k,word,true);
  }
  const result=parseProfile(bytes,4);
  if(result.issues.length)throw Error(result.issues.join(', '));
  return result;
}
const acceptedBytes51=Uint8Array.from(atob(accepted51),c=>c.charCodeAt(0));
let testedId51;
$('tested51').onclick=()=>{
  if(testedId51===undefined){
    const tested=parseProfile(acceptedBytes51.slice(),4);
    tested.fields.find(f=>f.name==='Shutter time').note='Stored · manually set for photos. Recall unresolved.';
    testedId51=profiles.push({group:'Round 51 · Lamplight tested',...tested})-1;
  }
  cmp.cols=[[source51,4],[testedId51,4]];
  $('query').value='';$('filter').value=cmp.filter='diff';maybeDraw();
};
let draft51;
function run51(download){
  if(!$('editM4').reportValidity())return;
  try{
    const p=createM4();
    if(draft51===undefined)draft51=profiles.length;
    p.fields.find(f=>f.name==='Shutter time').note='Stored · check after recall';
    profiles[draft51]={group:'Round 51 draft',...p};
    cmp.cols=[[source51,4],[draft51,4]];
    $('query').value=''; $('filter').value=cmp.filter='diff';maybeDraw();
    if(download){
      const link=document.createElement('a');
      link.download='CAMPRO04.DAT';
      link.href=URL.createObjectURL(new Blob([p.bytes],{type:'application/octet-stream'}));
      link.click(); setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    }
    $('status').textContent='M4 checks passed · '+(p.bytes.every((v,i)=>v===acceptedBytes51[i])?'Matches tested Lamplight file':'Modified draft · untested on camera')+' · '+(download?'Download requested':'Preview only');
  }catch(e){$('status').textContent='M4 export stopped · '+e.message;}
}
$('previewM4').onclick=()=>run51(false);
$('editM4').onsubmit=e=>{e.preventDefault();run51(true)};
$('editM4').oninput=()=>{
  $('chroma').disabled=$('tone').value==='9';
  $('status').textContent='Changed · compare again to refresh the preview';
};
$('editM4').onreset=()=>{$('chroma').disabled=false;$('status').textContent='Recipe restored · compare again to refresh the preview';};
