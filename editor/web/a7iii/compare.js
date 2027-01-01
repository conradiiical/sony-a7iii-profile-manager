// Local adapter for Camset's comparison controls and proof viewer.
const $=id=>document.getElementById(id), view={mode:'compare'}, cmp={filter:'all',raw:false,cursor:null};
const profiles=archive.map(([group,slot,data])=>({group,...parseProfile(Uint8Array.from(atob(data),x=>x.charCodeAt(0)),slot)}));
const factory=profiles.find(p=>p.group==='Round 48'&&p.slot===4);
const defaults=new Map(factory.fields.filter(f=>f.group.startsWith('Picture Profile · PP')).map(f=>[f.offsets[0],f]));
const nameOf=p=>p.group+' · M'+p.slot;
const groups=[...new Set(profiles.map(p=>p.group))];
const hex2=n=>n.toString(16).padStart(2,'0').toUpperCase(), TEXT_MARKS=[];
function showSet(group){
  cmp.cols=profiles.flatMap((p,i)=>p.group===group?[[i,p.slot]]:[]);
  $('query').value=''; $('filter').value='all'; cmp.filter='all';
  maybeDraw();
}
for(const group of groups){
  $('sets').insertBefore(el('button',{'data-set':group,onclick:()=>showSet(group)},group),$('load'));
}
function cmpJump(i){
  cmp.cursor=i;
  document.querySelectorAll('.selected').forEach(node=>node.classList.remove('selected'));
  const row=$('r'+i);
  row.classList.add('selected');
  row.scrollIntoView({block:'center'});
}
function maybeDraw(){
  cmp.cursor=null;
  const shown=cmp.cols.map(([i])=>profiles[i]);
  const group=groups.find(g=>shown.every((p,i)=>p.group===g&&p.slot===i+1));
  document.querySelectorAll('[data-set]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.set===group)));
  $('warn').textContent=shown.some(p=>p.group==='Originals')?'Originals need a camera check. M1, M3 and M4 carry the Aperture Priority code despite the reported Manual setup. M2 has an unknown focus area.':'';
  if(shown.some(p=>p.group==='Round 24'&&p.slot===4)){
    $('warn').textContent+=' Round 24 M4 is the earlier camera-tested Daylight edit. No new Custom 1 registration was found.';
  }
  const header=el('tr',{},el('th',{},'Setting',el('small',{},'First column is the baseline')));
  shown.forEach((p,i)=>{
    const picker=el('select',{'aria-label':'Profile '+(i+1),onchange:e=>{
      const id=Number(e.target.value);
      cmp.cols[i]=[id,profiles[id].slot]; maybeDraw();
    }},profiles.map((q,j)=>el('option',{value:j,selected:q===p},nameOf(q))));
    const customReading=p.group==='Round 25'&&p.slot<=3?
      el('small',{},'Camera display · 5500 K (owner report)'):null;
    const time=p.stamp.slice(9).match(/../g).join(':');
    const checks=el('small',{class:p.issues.length?'check-warn':'check-ok'},
      p.issues.length?'Check failed · '+p.issues.join(', '):'File checks passed');
    const wb=p.family==='Stills'&&p.fields.find(f=>f.name==='White balance')?.value;
    const shift=wb?p.fields.filter(f=>wb==='C.Temp./Filter'?f.name.startsWith('Kelvin '):f.group==='White balance · '+wb):[];
    const active=shift.length===2?el('small',{},wb+' · '+shift.map(f=>f.value).join(' / ')+(shift.some(f=>f.grade==='Inferred')?' · inferred':'')):null;
    header.append(el('th',{},picker,checks,p.family==='Stills'?null:el('small',{},p.family+' · Read only'),active,customReading,el('small',{title:p.stamp},time,i===0?' · Baseline':el('button',{onclick:()=>cmpMoveCol(i,0)},'Use as baseline'))));
  });
  $('head').replaceChildren(header);
  const query=$('query').value.trim().toLowerCase();
  const empty={raw:'',value:'—',grade:'Tested',note:''};
  const still=shown.find(p=>p.family==='Stills');
  const mixed=videoRows(shown);
  const definitions=[...mixed,...(still?.fields||[]).map((f,i)=>({...f,
    cells:shown.map(p=>p.family==='Stills'?p.fields[i]:null)}))];
  const rows=definitions.map(f=>{
    const cells=f.cells.map(c=>c||empty);
    const differs=cells.some(c=>c.raw!==f.raw||c.value!==f.value);
    return {...f,cells,differs,raw:cells[0].raw,value:cells[0].value};
  }).filter(r=>(cmpFilter()==='all'||(cmpFilter()==='diff')===r.differs)&&
    [r.group,r.name,...r.offsets.map(hex),...r.cells.flatMap(c=>[c.value,c.display])].join(' ').toLowerCase().includes(query));
  const meter=rows.findIndex(r=>r.offsets[0]===0x1d9);
  if(meter>=0){
    let next=meter+1;
    for(const offset of [0x73f,0x5d0,0x5d4]){
      const index=rows.findIndex(r=>r.offsets[0]===offset);
      if(index>=next)rows.splice(next++,0,...rows.splice(index,1));
    }
  }
  cmp.last={rows};
  const body=$('body'); body.replaceChildren();
  let section='';
  rows.forEach((r,i)=>{
    if(section!==r.group){
      section=r.group;
      body.append(el('tr',{class:'group'},el('th',{colspan:shown.length+1},section)));
    }
    const reset=!mixed.length&&$('factory').checked&&defaults.get(r.offsets[0]);
    const row=el('tr',{id:'r'+i},el('th',{scope:'row'},r.name,reset?el('small',{class:'factory-value'},'Factory · '+reset.value+(reset.grade==='Inferred'?' (inferred)':'')):null,cmpRaw()&&el('code',{},r.offsets.map(hex).join(' '))));
    for(const c of r.cells){
      row.append(el('td',{'data-locked':c.note.includes('locked by Picture ')?'yes':'no',class:c.raw===r.raw&&c.value===r.value?'':'changed'},c.display??c.value,
        c.grade!=='Tested'&&el('em',{},c.grade),c.note&&el('small',{},c.note),
        cmpRaw()&&el('code',{},c.raw)));
    }
    body.append(row);
  });
  if(!rows.length)body.append(el('tr',{},el('td',{colspan:shown.length+1},'No matching settings. Try a different search or filter.')));
  const changes=cmpDiffRows().length;
  $('count').textContent=changes+' of '+rows.length+' shown settings differ';
  $('prev').disabled=$('next').disabled=!changes;
  document.querySelector('.wrap').scrollTop=0;
  const diff=[];
  for(let i=54;i<4096;i++)if(shown.some(p=>p.bytes[i]!==shown[0].bytes[i]))diff.push(i);
  $('summary').textContent='Byte comparison · '+diff.length+(diff.length===1?' changed position':' changed positions');
  $('bytes').replaceChildren();
  if(!diff.length)$('bytes').append('Identical comparison regions.');
  for(const start of new Set(diff.map(i=>i&~15))){
    for(const [j,p] of shown.entries()){
      $('bytes').append(el('b',{},nameOf(p)),hexLine(start,54,4096,i=>p.bytes[i]!==shown[0].bytes[i]?'delta':'normal',{size:4608,u8:p.bytes}));
    }
  }
}
$('filter').onchange=e=>{cmp.filter=e.target.value;maybeDraw()};
$('raw').onchange=e=>{cmp.raw=e.target.checked;maybeDraw()};
$('factory').onchange=maybeDraw;
$('query').oninput=maybeDraw;
$('prev').onclick=()=>cmpStep(-1);
$('next').onclick=()=>cmpStep(1);
// Keep the hash-verified reconstruction separate from the camera archive.
let editedId;
$('compareEdit').onclick=()=>{
  const original=profiles.findIndex(p=>p.group==='Round 23'&&p.slot===4);
  if(editedId===undefined){
    const sample=parseProfile(Uint8Array.from(atob(acceptedM4),x=>x.charCodeAt(0)),4);
    editedId=profiles.push({group:'Camera tested',...sample})-1;
  }
  cmp.cols=[[original,4],[editedId,4]];
  $('query').value='White balance';$('filter').value='all';cmp.filter='all';
  maybeDraw();
};
$('load').onclick=()=>$('input').click();
$('input').onchange=async e=>{
  const files=Array.from(e.target.files);
  if(!files.length)return;
  try{
    if(files.length>4||files.some(f=>f.size!==4608))throw Error('Choose one to four 4,608-byte A7 III profiles.');
    const opened=await Promise.all(files.map(async f=>parseProfile(new Uint8Array(await f.arrayBuffer()))));
    if(new Set(opened.map(p=>p.slot)).size!==opened.length)throw Error('Select only one file per slot.');
    if(cmp.cols.length!==4)showSet(groups.at(-1));
    const group='Local '+(1+new Set(profiles.slice(archive.length).filter(p=>p.group.startsWith('Local ')).map(p=>p.group)).size);
    for(const p of opened){
      const id=profiles.push({...p,group})-1;
      cmp.cols[p.slot-1]=[id,p.slot];
    }
    $('msg').textContent='';
    $('query').value=''; $('filter').value='all';cmp.filter='all';
    maybeDraw();
  }catch(err){$('msg').textContent=err.message}
  finally{e.target.value=''}
};
$('caption').textContent=archive.length+' verified backups · '+(groups.length-1)+' test rounds and the originals. Additional files stay in this tab.';
showSet(groups.at(-1));
