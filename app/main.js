'use strict';
const M=require('./media'),C=require('./settings'),L=require('./library'),S=require('./storage'),B=require('./compiler'),T=require('./transaction');
const {icon,scene}=require('./art'),{slots,check}=M,{copy,find,effective,same}=L;
const app=document.querySelector('#app'),modal=document.querySelector('#modal'),notice=document.querySelector('#notice');
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const each=(a,f)=>a.map(f).join(''),time=s=>new Date(s).toLocaleString(),options=(pairs,value)=>each(pairs,([k,v,disabled])=>`<option value="${esc(k)}" ${String(value)===String(k)?'selected':''} ${disabled?'disabled':''}>${esc(v)}</option>`);
const btn=(a,label,cls='',disabled=false,title='')=>`<button type="button" data-a="${esc(a)}" class="${cls}" ${disabled?'disabled':''} ${title?'title="'+esc(title)+'" aria-label="'+esc(title)+'"':''}>${label}</button>`;
const select=(id,pairs,value,attr='')=>`<select id="${id}" ${attr}>${options(pairs,value)}</select>`;
const label=(text,control)=>`<label>${text}${control}</label>`;
const box=(name,value,text,checked=false,disabled=false)=>`<label class="box"><input type="checkbox" name="${name}" value="${esc(value)}" ${checked?'checked':''} ${disabled?'disabled':''}>${text}</label>`;
const input=(id,value='',attrs='')=>`<input id="${id}" value="${esc(value)}" maxlength="500" ${attrs}>`;
const value=id=>$('#'+id)?.value,checked=name=>[...modal.querySelectorAll('input[name="'+name+'"]:checked')].map(e=>e.value);
const warn=msg=>msg?`<p class="warn">${esc(msg)}</p>`:'';
const table=(head,body,cls='')=>`<div class="scroll ${cls}"><table><thead><tr>${each(head,x=>'<th>'+x+'</th>')}</tr></thead><tbody>${body}</tbody></table></div>`;
const row=(arr,cls='')=>`<tr class="${cls}">${each(arr,x=>'<td>'+x+'</td>')}</tr>`;
const detail=(title,html,open=false)=>`<details ${open?'open':''}><summary>${title}</summary>${html}</details>`;
const panel=(title,html)=>`<section class="panel"><h2>${title}</h2>${html}</section>`;
const positionPairs=slots.map(n=>[n,'M'+n]),blankPair=['','Choose…'];
const nav={home:['file','Memory Manager'],library:['stack','Profile Library'],sets:['grid','Memory Sets'],grid:['sliders','Advanced Editor'],trials:['compare','Compare Variations'],backups:['disk','Backups'],settings:['gear','Settings'],help:['help','Help']};
let w,db,demo=true,live=false,page='home',slot=1,bank=1,tab='Shooting',allLooks=false,orientation='slot',gridFocus=10;
let unsaved=false,busy=false,offline=false,accept=null,refresh=null,timer,queue=Promise.resolve(),filter='My profiles',search='';
let comparing=false,allFields=false,trialID,trialColumn=0;
const draft=()=>w.drafts[slot],rev=d=>d&&find(w,d.rid),state=d=>d&&effective(w,d);
const bankName=n=>n?'PP'+n+(w.prefs.names[n-1]?' · '+w.prefs.names[n-1]:''):'Off';
const fmt=(k,v)=>v==null?'Unspecified':k==='pp'?bankName(v):C.format(k,v);
const keyName=k=>C.fields[k].bank?bankName(C.fields[k].bank)+' · '+C.parameters[C.fields[k].i][0]:C.fields[k].label;
const describe=d=>d?rev(d).name+' · v'+rev(d).number:'Unassigned';
const short=s=>[fmt('mode',s.mode).split(' · ')[0],fmt('format',s.format),bankName(s.pp)].join('  /  ');
const currentProfiles=()=>w.revisions.filter(r=>L.latest(w,r.profile)===r&&!w.prefs.archived.includes(r.profile));
const revPairs=()=>w.revisions.slice().reverse().map(r=>[r.id,r.name+' · v'+r.number]);
const pinLabel=d=>d?esc(describe(d))+'<small>'+esc(short(state(d)))+'</small>':'Unassigned';
function toast(message){
  clearTimeout(timer);notice.textContent=message;notice.hidden=false;timer=setTimeout(()=>notice.hidden=true,4500);
}
function close(){modal.close();modal.innerHTML='';accept=refresh=null}
function dialog(title,body,ok='',cb=null,disabled=false,update=null){
  accept=cb;refresh=update;
  modal.innerHTML=`<div class="bar"><h2>${title}</h2>${btn('close','×','quiet',false,'Close')}</div>
    <div class="dialogbody">${body}</div><div class="bar foot"><span role="alert" id="error"></span>${btn('close',ok?'Cancel':'Close')}${ok?btn('confirm',ok,'primary',disabled):''}</div>`;
  if(!modal.open)modal.showModal();
  modal.querySelector('.dialogbody').scrollTop=0;
}
function fail(e){
  if(modal.open)$('#error').textContent=e.message;
  else toast(e.message);
  if(!unsaved&&!modal.open)draw();
}
function enqueue(fn){
  queue=queue.then(fn).catch(fail);
  return queue;
}
function status(){
  const el=$('#status');
  if(el)el.innerHTML=unsaved?'Not saved':busy?'Saving…':icon('check')+' Saved locally';
}
async function persist(){
  busy=true;status();
  try{await db.commit(w);unsaved=false}
  catch(e){unsaved=true;throw e}
  finally{busy=false;draw()}
}
async function change(label,mutate){
  check(!unsaved,'Retry the unsaved change first.');
  const next=copy(w);
  if(label)L.action(next,label,()=>mutate(next));else mutate(next);
  w=next;close();await persist();
}
async function start(isDemo){
  if(db)db.close();
  demo=isDemo;localStorage.setItem('workspace',demo?'demo':'personal');live=false;page='home';slot=bank=1;filter='My profiles';search='';tab='Shooting';comparing=false;trialColumn=0;allLooks=false;
  db=await S.openStore(demo?'demo':'personal');
  w=await db.read();
  if(!w){w=L.workspace(demo);await db.commit(w)}
  S.validateRecords(w);draw();
}
function heading(title,sub,actions=''){
  return `<div class="heading"><div><h1>${title}</h1><p>${sub}</p></div><div class="tools">${actions}</div></div>`;
}
function draw(focus){
  if(!w)return;
  if(page==='studio'&&!w.studio)page='library';
  const old=document.activeElement,restore=focus||old?.id,oldA=old?.dataset?.a;
  const scroll=$('.matrix'),pos=[scroll?.scrollLeft||0,scroll?.scrollTop||0],details=[...app.querySelectorAll('details[open]')].map(d=>d.firstElementChild.textContent);
  const screens={home,library,sets,grid,trials,backups,settings,help,studio};
  app.innerHTML=`<header><div class="brand">${btn('collapse',icon('menu'),'quiet',false,'Toggle navigation')}<strong>α7 <b>III</b></strong><span>Profile Manager</span></div>
   <div class="tools"><span id="status"></span>${btn('workspace',demo?'Demo mode':'Local workspace','badge')}${btn('connect',icon('camera')+(live?'Simulated card':'Connect demo'),'primary')}</div></header>
   <div class="layout ${w.prefs.collapsed?'mini':''}"><aside><nav>${each(Object.entries(nav),([k,[ic,title]])=>btn('page:'+k,icon(ic)+'<span>'+title+'</span>',page===k||k==='library'&&page==='studio'?'active':'',false,title))}</nav>
   <div class="lower"><div class="history">${each(['undo','redo'],k=>btn(k,icon(k), 'quiet',!w[k].length,k+' '+(w[k].at(-1)?.label||'')))}</div>
   <small><span id="cache">${offline?'● Offline ready':'Preparing offline cache'}</span><br>Physical access off</small></div></aside>
   <main>${unsaved?'<div class="alert">Not saved. Storage failed or another window has newer data. '+btn('retry','Retry')+btn('pending','Export edits')+'</div>':''}
   ${w.recovery?'<div class="alert">Simulated installation interrupted. '+btn('recover','Review recovery')+'</div>':''}
   ${screens[page]()}</main></div>`;
  status();
  if(search)for(const el of app.querySelectorAll('[data-search]'))el.hidden=!el.dataset.search.includes(search.toLowerCase());
  for(const d of app.querySelectorAll('details'))if(details.includes(d.firstElementChild.textContent))d.open=true;
  if($('.matrix')){$('.matrix').scrollLeft=pos[0];$('.matrix').scrollTop=pos[1]}
  const target=restore&&document.getElementById(restore)||oldA&&app.querySelector('[data-a="'+CSS.escape(oldA)+'"]');
  if(target){target.focus({preventScroll:true});if(focus)(target.closest('td')||target).scrollIntoView({block:'nearest',inline:'nearest'})}
}
function comparison(n){
  const d=w.drafts[n],encoded=w.scan?.files[n];
  if(!encoded||!d)return null;
  const s=state(d),plan=B.review(encoded,n,s),rs=Object.values(plan.rows);
  const unknown=rs.filter(r=>r.old==null||r.request==null||r.before!=='Tested').length;
  const diff=rs.filter(r=>r.old!=null&&r.request!=null&&r.before==='Tested'&&r.old!==r.request).length;
  return {plan,diff,unknown,label:!diff&&!unknown?'Compared settings match':diff+' differences · '+unknown+' unresolved'};
}
function slotCard(n){
  const d=w.drafts[n],r=rev(d),s=state(d),selected=n===slot,fav=r&&w.prefs.stars.includes(r.profile);
  const stats=s?comparison(n):null;
  const exposure=s&&[...[2,4].includes(s.mode)?[fmt('aperture',s.aperture)]:[],...[3,4].includes(s.mode)?[fmt('shutter',s.shutter)]:[],s.iso?'ISO '+fmt('iso',s.iso):'Auto ISO'].join('  ·  ');
  const tag=s?(Object.keys(d.over).length?Object.keys(d.over).length+' override'+(Object.keys(d.over).length===1?'':'s'):'v'+r.number)+(d.exception?' · JPEG only':''):'';
  const scan=w.scan?(live?'':'History · ')+(w.scan.errors[n]||stats?.label||'No draft'):'';
  return `<article class="memory m${n} ${selected?'selected':''}">
    <button data-a="slot:${n}" aria-pressed="${selected}" class="card"><span class="cardtop"><b class="chip">M${n}</b><strong>${esc(r?.name||'Unassigned')}</strong></span>
    ${s?`<span class="stats"><span>Mode</span><span>${esc(fmt('mode',s.mode))}</span><span>Exposure</span><span>${esc(exposure)}</span>
     <span>Look</span><span>${esc(bankName(s.pp))}</span><span>${tag}</span><span>${fmt('format',s.format)}</span></span>`:'<span class="empty">+ Assign a profile</span>'}
    ${s&&L.latest(w,r.profile)!==r?'<small class="accent">Update available</small>':''}
    ${scene(n)}</button>${s?btn('star:'+r.profile,icon('star',fav),'pin quiet '+(fav?'accent':''),false,'Favorite '+esc(r.name)):''}
    ${scan?btn('compare:'+n,esc(scan),'scan'):''}</article>`;
}
function home(){
  const d=draft(),r=rev(d),s=state(d);
  return heading('Memory Manager',w.scan?(live?'Simulated card · ':'Historical scan · ')+time(w.scan.date):'Configure the four memory slots on your Sony α7 III. Changes stay in local drafts.',
    btn('load',icon('down')+'Load set')+btn('saveSet',icon('up')+'Save set','',!Object.keys(w.drafts).length))+
    `<div class="cards">${each(slots,slotCard)}</div>`+
    (live?`<div class="bar connected">Simulated files only<div class="tools">${btn('scan','Rescan')+btn('disconnect','Disconnect')+btn('review','Review installation','primary',!!w.recovery||Object.keys(w.scan.errors).length>0)}</div></div>`:'')+
    (live&&w.scan.errors[4]?warn('M4 · '+w.scan.errors[4]+' · All installs and restores blocked. Rescan to end this diagnostic.')+registration(w.scan.errors[4]):'')+
    (comparing?comparePanel():'')+
    (s?`<div class="workspace"><section class="panel editor"><div class="bar"><h2><b class="chip">M${slot}</b> ${esc(r.name)}</h2>
      ${label('Profile ',select('assign',[[r.id,r.name+' · v'+r.number],...currentProfiles().filter(x=>x.id!==r.id).map(x=>[x.id,x.name+' · v'+x.number]),['choose','All revisions…']],r.id))}</div>
      ${L.latest(w,r.profile)!==r?btn('update','Update available · compare versions','accent'):''}
      ${editor(s,d,'slot')}<div class="tools">${btn('saveDraft','Save as profile')+btn('selectRev','Assign revision')+btn('pair','Create A/S pair')+btn('clear','Unassign')}</div></section>
      ${looks(s,r)}</div>`:panel('M'+slot+' · Unassigned',btn('selectRev','Assign profile','primary')+btn('page:library','Browse library')+btn('pair','Create A/S pair')));
}
function control(k,s,d,ctx,compact=false){
  const f=C.fields[k],reason=C.locked(k,s),over=d&&Object.hasOwn(d.over,k),base=d&&rev(d).settings[k];
  const id=ctx+'-'+k,caption=esc(keyName(k)),manual=!B.eligible(k,s[k])||f.bank;
  const sizes=v=>C.mp({...s,size:v,crop:0,manualCrop:0})+' MP full frame · '+C.mp({...s,size:v,crop:0,manualCrop:1})+' MP APS-C';
  const pairs=Object.keys(f.options).map(Number).sort((a,b)=>a-b).map(v=>[v,k==='size'?fmt(k,v)+' · '+(s.crop?'Auto':C.mp({...s,size:v})+' MP'):fmt(k,v),
    k==='dr'&&v===2&&(s.format!==0||!!s.pp||s.drive!==0)||k==='effect'&&v===10&&s.drive!==0||k==='drive'&&v>0&&(s.dr===2||s.effect===10)]);
  if(s[k]==null)pairs.unshift(['','Unspecified',true]);
  const hint=reason||(!compact&&k==='size'?s.crop?sizes(s.size):C.mp(s)+' MP':k==='manualCrop'&&s.crop?'Remembered until Shooting is Manual':!compact&&manual?'Verify manually':'');
  const title=[keyName(k),reason,over?'Inherited '+fmt(k,base):'',manual?'Check mapping at review':''].filter(Boolean).join(' · ');
  return `<div class="field ${over?'changed':''}"><label for="${id}">${compact?'':caption}</label>
  ${select(id,pairs,s[k]??'',`data-field="${k}" data-ctx="${ctx}" title="${esc(title)}" aria-label="${esc(title)}" ${reason?'disabled':''}`)}
  ${over?btn('reset:'+ctx+':'+k,'↶ '+esc(fmt(k,base)),'link',false,'Reset inherited '+title):''}
  ${hint?'<small>'+esc(hint)+'</small>':''}</div>`;
}
function editGroups(s,d,ctx,groups){
  return each(groups,g=>{
    const visible=C.keys.filter(k=>{
      const f=C.fields[k];
      if(f.group!==g||f.bank||f.wb&&f.wb!==s.wb)return false;
      if(f.style&&(s.box!==255||s.style!==f.style)||f.box!=null&&s.box!==f.box)return false;
      return true;
    });
    return `<div class="section"><h3>${g}</h3><div class="fields">${each(visible,k=>control(k,s,d,ctx))}</div>
      ${g==='Creative Style'&&(s.pp||s.effect)?'<small>The camera displays Standard while locked. Stored values stay intact.</small>':''}
      ${g==='DRO / Auto HDR'?'<small>Auto HDR and Rich-tone Mono require JPEG only, Single drive and PP Off.</small>':''}</div>`;
  });
}
function editor(s,d,ctx){
  const tabs=['Shooting','Color',...(d?['Overrides']:['Picture Profiles'])];
  const current=tabs.includes(tab)?tab:'Shooting';
  const errors=C.conflicts(s);
  const toolbar=`<div class="tabs">${each(tabs,k=>btn('tab:'+k,k,current===k?'on':''))}${btn('copyGroups','Copy settings','link')}</div>`;
  const conflict=warn(errors.join(' · '))+(d&&C.jpegNeeded(s)&&s.format!==0?btn('exception','Review temporary JPEG only'):'')+
    (d?.exception?'<p class="accent">Temporary JPEG only · '+(s.effect?'Picture Effect':'Auto HDR')+' requires it. Returns to '+fmt('format',d.over.format??rev(d).settings.format)+'.</p>':'');
  if(current==='Overrides')return toolbar+conflict+overridePanel(d);
  if(current==='Picture Profiles')return toolbar+conflict+label('Inspect bank',select('inspect',C.banks.map(n=>[n,bankName(n)]),bank))+
    '<div class="fields">'+each(C.bankKeys(bank),k=>control(k,s,d,ctx))+'</div>';
  return toolbar+conflict+editGroups(s,d,ctx,current==='Shooting'?C.groups.slice(0,4):['White balance','Picture Profile','Creative Style','DRO / Auto HDR','Picture Effect']);
}
function overridePanel(d){
  const ks=Object.keys(d.over);
  return ks.length?table(['Setting','Assigned','Override',''],each(ks,k=>row([esc(keyName(k)),esc(fmt(k,rev(d).settings[k])),esc(fmt(k,d.over[k])),btn('reset:slot:'+k,'Reset','link')])))+
    btn('resetAll','Reset all overrides')+btn('resetShooting','Reset shooting'):'<p>No overrides on this revision.</p>';
}
function looks(s,r){
  const fav=w.prefs.favorites[r.profile]||[],list=allLooks||!fav.length?C.banks:C.banks.filter(n=>fav.includes(n)||n===s.pp);
  return `<section class="panel looks"><div class="bar"><h2>${allLooks||!fav.length?'Picture Profiles':'Favorite looks'}</h2>${btn('showAll',allLooks?'Favorites':'Show all →','link')}</div>
    ${each(list,n=>`<div class="look ${s.pp===n?'current':''}">
    ${btn('fav:'+n,icon('star',fav.includes(n)),'quiet '+(fav.includes(n)?'accent':''),false,'Favorite PP'+n)}
    ${btn('look:'+n,`<span>${esc(w.prefs.names[n-1]||'PP'+n)}<small>PP${n}${s.pp===n?' · Active':''}</small></span><i class="palette p${n}"></i>`,'lookbtn',!!s.effect)}</div>`)}
    <div class="tools">${btn('look:0',s.pp?'Turn PP off':'PP Off · active','link',!!s.effect)}${btn('advanced','Advanced editor →','link')}</div>
    <small>Palette labels are illustrative. Switching banks keeps this memory’s white balance and exposure.</small></section>`;
}

function diff(a,b,all=false){
  const ks=C.keys.filter(k=>all||a[k]!==b[k]||C.locked(k,a)!==C.locked(k,b));
  return ks.length?table(['Setting','Before','Proposed','Availability'],each(ks,k=>row([esc(keyName(k)),esc(fmt(k,a[k])),esc(fmt(k,b[k])),esc(C.locked(k,b)||'Available')],a[k]!==b[k]?'changed':''))):'<small>Same settings</small>';
}
function comparePanel(){
  const data=comparison(slot),d=draft(),n=slot;
  if(!w.scan)return '';
  if(!w.scan.files[n])return panel('M'+n,warn('M'+n+' · '+w.scan.errors[n])+registration(w.scan.errors[n]));
  const action=btn('importSlot','Copy reading to library','',!live)+btn('compare:'+n,'Close');
  if(!data)return panel('M'+n+' · no draft',action);
  const {plan}=data;
  return panel('M'+slot+' · '+(live?'Simulated comparison':'Historical comparison'),
    '<small>Counts include stored settings and inactive banks. Unresolved means the reading or request lacks a tested comparison.</small><div class="bar">'+data.label+'<div class="tools">'+btn('allFields',allFields?'Differences':'All settings')+action+'</div></div>'+
    table(['Setting','Reading','Draft','Reading evidence','Draft status'],each(C.keys.filter(k=>allFields||plan.rows[k].old!==plan.rows[k].request),k=>{
      const r=plan.rows[k];return row([esc(keyName(k))+(Object.hasOwn(d.over,k)?' · override':''),esc(fmt(k,r.old)),esc(fmt(k,r.request)),esc(r.before),esc(C.locked(k,state(d))||(r.state==='Manual'?'Manual check':r.state==='Change'?'Proposed change':r.state))]);
    })));
}
function library(){
  const modes=['My profiles','Starters','Archived','Versions'],archived=w.prefs.archived;
  const list=filter==='Starters'?[...L.starters.map((_,i)=>({...L.starter(i),index:i})),...L.flash.map(name=>({name,flash:true}))]:
    w.revisions.filter(r=>filter==='Versions'||L.latest(w,r.profile)===r&&archived.includes(r.profile)===(filter==='Archived'))
      .sort((a,b)=>Number(w.prefs.stars.includes(b.profile))-Number(w.prefs.stars.includes(a.profile)));
  return heading('Profile Library','Save a complete shooting setup and its ten looks.',btn('new','+ New profile','primary')+(w.studio?btn('resume','Resume edit'):'')+btn('import','Import archive'))+
    `<div class="bar"><div class="tabs">${each(modes,k=>btn('filter:'+k,k,filter===k?'on':''))}</div>${input('search',search,'type="search" placeholder="Search names, notes or tags" aria-label="Search profiles"')}</div>
    <div class="collection">${each(list,r=>{
      const saved=!!r.id,star=w.prefs.stars.includes(r.profile);
      const tag=esc([r.name,r.tags,r.notes,r.source].join(' ').toLowerCase());
      return `<section class="panel item" data-search="${tag}"><div class="bar"><h2>${esc(r.name)}</h2>
      ${saved?btn('star:'+r.profile,icon('star',star),'quiet '+(star?'accent':''),false,'Favorite profile'):''}</div>${r.flash?'<p>Planned · Flash testing pending</p><button disabled>Unavailable</button>':
      `<p>${esc(short(r.settings))}</p><small>${saved?'v'+r.number+' · ':''}${esc(r.tags)} · ${fmt('wb',r.settings.wb)} WB</small><p>${esc(r.notes)}</p>
      <div class="tools">${saved?btn('edit:'+r.id,'Edit')+btn('assignRev:'+r.id,'Assign')+btn('view:'+r.id,'Details')+btn('duplicate:'+r.id,'Duplicate'):
      btn('starter:'+r.index,'View starter')+btn('take:'+r.index,'Copy to library')}</div>`}</section>`;
    })}</div>${!list.length?'<p>No profiles here yet. Browse Starters or create a new profile.</p>':''}
    ${filter==='Starters'?panel('Research references',research()+btn('lamp','Copy Lamplight study')):''}`;
}
function starterEvidence(i){
  const t=L.starter(i),base=L.starter(1);
  const purposes=['Neutral control','Warm midtones','Fine edges','Everyday monochrome','Softer contrast','Open shade','Mixed lamps','Gentle portraits','Stronger color','Deeper monochrome'];
  return '<h3>Scenario adaptations · untested</h3><p>'+esc(fmt('wb',t.settings.wb))+' WB · '+esc(short(t.settings))+
    '. White balance belongs to the whole scenario. To try a different WB, duplicate the complete profile.</p>'+
    each(C.banks,n=>{
      const ks=C.bankKeys(n).filter(k=>base.settings[k]!==t.settings[k]);
      const summary=ks.length?'Lower detail to reduce harsh edges in low light. Check texture and noise in camera.':'Keep the shared baseline until a controlled test supports a change.';
      return detail(esc(bankName(n))+' · '+purposes[n-1]+' · '+ks.length+' changes','<p>'+summary+'</p>'+
        table(['Parameter','Base','Scenario'],each(C.bankKeys(n),k=>row([esc(keyName(k)),fmt(k,base.settings[k]),fmt(k,t.settings[k])],ks.includes(k)?'changed':''))));
    });
}
function research(){
  return '<p>Unverified studies for stills. Compare the published original against a neutral control in fixed light before tuning a copy. These banks use scenario WB, so a published fixed-WB look requires its own variation. No filter is assumed.</p>'+
    each(L.references,x=>'<p>'+esc(x)+'</p>')+
    '<small>PP1 uses the Still reference. PP2, 6, 8 and 9 explore warmth and color. PP3 tests detail, PP4 and 10 monochrome, PP5 cinema and PP7 the historical tone study. Low-light scenarios reduce detail by one step except PP1 and PP7. No bank has inherited camera verification.</small>';
}
function studio(){
  const t=w.studio;
  if(!t)return library();
  return heading('Profile editor',esc(short(t.settings)),btn('page:library','Back to library')+btn('saveStudio',t.profile?'Save revision':'Save profile','primary'))+
    panel('Profile details','<div class="fields">'+each(['name','tags','notes','source'],k=>label(k[0].toUpperCase()+k.slice(1),input('meta-'+k,t[k],'data-meta="'+k+'"')) )+'</div>')+
    '<section class="panel">'+editor(t.settings,null,'studio')+'</section>';
}
function sets(){
  return heading('Memory Sets','Load any combination of saved positions. Every change goes to drafts.',btn('saveSet','Save current set','primary'))+
    (w.sets.length?each(w.sets,s=>panel(esc(s.name),'<div class="cards">'+each(slots,n=>'<div><b>M'+n+'</b> '+(s.drafts[n]?pinLabel(s.drafts[n]):'Leave unchanged')+'</div>')+'</div><div class="tools">'+btn('load:'+s.id,'Load or remap')+btn('replaceSet:'+s.id,'Update set')+'</div>')):'<p>No sets saved yet.</p>');
}
function grid(){
  const bySlot=orientation==='slot',columns=bySlot?C.banks:slots;
  const active=state(draft());
  const head=['Parameter',...columns.map(x=>{
    const n=bySlot?slot:x,b=bySlot?x:bank,d=w.drafts[n],s=state(d);
    return (bySlot?esc(bankName(b)):'M'+n+' · '+esc(rev(d)?.name||'Empty'))+
      '<small>'+(s?s.pp===b?'● Active':bySlot?'Stored':esc(bankName(s.pp)):'Unassigned')+'</small>';
  })];
  const matrix=table(head,each(C.parameters,([label],i)=>{
    const group={0:'Tone',4:'Knee',9:'Color',12:'Color depth',18:'Detail'}[i];
    return '<tr><th>'+(group?'<small class="accent">'+group+'</small>':'')+label+'</th>'+each(columns,x=>{
      const n=bySlot?slot:x,b=bySlot?x:bank,d=w.drafts[n],k=C.pk(b,i);
      return '<td class="'+(!bySlot&&new Set(slots.filter(x=>w.drafts[x]).map(x=>state(w.drafts[x])[k])).size>1?'varies':'')+'">'+(d?control(k,state(d),d,'grid'+n,true):btn('assignEmpty:'+n,'Assign','link'))+'</td>';
    })+'</tr>';
  }),'matrix');
  return heading('Advanced Editor','Inspecting a bank never activates it. Review checks the file evidence for each value.',
    btn('gridCopy','Copy parameters')+btn('page:home','Return to M'+slot))+
    '<div class="bar"><div class="tabs">'+btn('axis:slot','By memory slot',bySlot?'on':'')+btn('axis:bank','By Picture Profile',bySlot?'':'on')+
    '</div><div class="tools">'+label('Memory ',select('gridSlot',positionPairs,slot))+label('Inspect ',select('inspect',C.banks.map(b=>[b,bankName(b)]),bank))+
    (active?'<span>Active</span>'+control('pp',active,draft(),'grid'+slot,true):'Unassigned')+'</div></div>'+
    each(slots,n=>w.drafts[n]&&C.conflicts(state(w.drafts[n])).length?warn('M'+n+' · '+C.conflicts(state(w.drafts[n])).join(' · ')):'')+matrix+
    detail('Compare all bank assignments',table(['Look',...slots.map(n=>'M'+n)],each(C.banks,b=>row([btn('inspectBank:'+b,esc(bankName(b)),'link'),...slots.map(n=>{
      const s=state(w.drafts[n]);return s?(s.pp===b?'Active · ':'')+fmt(C.pk(b,1),s[C.pk(b,1)])+' / '+fmt(C.pk(b,9),s[C.pk(b,9)]):'Empty';
    })]))));
}
const trial=()=>w.trials.find(t=>t.id===trialID)||w.trials[0];
function trials(){
  const t=trial(),head=heading('Compare Variations','Keep a reference and edit up to three independent copies.',btn('newTrial','+ New comparison','primary',!w.revisions.length));
  if(!t)return head+panel('Start with a saved revision','<p>Choose a profile and create a trial for each look. Only settings are compared.</p>'+btn('page:library','Browse profiles'));
  if(!t.variants[trialColumn])trialColumn=0;
  const r=find(w,t.rid),v=t.variants[trialColumn],ks=C.keys.filter(k=>allFields||t.variants.some(a=>a.settings[k]!==r.settings[k]));
  const shooting=ks.some(k=>C.groups.slice(0,4).includes(C.fields[k].group)&&t.variants.some(a=>a.settings[k]!==r.settings[k]));
  return head+`<div class="tools">${label('Comparison ',select('trialSelect',w.trials.map(x=>[x.id,x.name]),t.id))}
    ${btn('allFields',allFields?'Only differences':'All settings')+btn('stageTrials','Stage variations')+btn('prefer','Save preferred copy')}</div>`+
    (shooting?warn('Shooting settings differ. Review exposure and format before staging.'):'')+
    table(['Setting',esc(r.name+' · v'+r.number),...t.variants.map(a=>esc(a.name))],each(ks,k=>row([esc(keyName(k)),esc(fmt(k,r.settings[k])),...t.variants.map(a=>esc(fmt(k,a.settings[k])))])))+
    (!ks.length?'<p>No differences yet.</p>':'')+
    panel('Trial editor','<div class="tools">'+label('Edit ',select('variant',t.variants.map((a,i)=>[i,a.name]),trialColumn))+label('Label ',input('trialLabel',v.name))+label('Inspect bank ',select('inspect',C.banks.map(b=>[b,bankName(b)]),bank))+'</div>'+
      warn(C.conflicts(v.settings).join(' · '))+editGroups(v.settings,null,'trial',['White balance','Picture Profile'])+
      '<div class="fields">'+each(C.bankKeys(bank),k=>control(k,v.settings,null,'trial'))+'</div>'+detail('Shooting and other color settings',editGroups(v.settings,null,'trial',C.groups.filter(g=>!['White balance','Picture Profile'].includes(g)))));
}
function settings(){
  return heading('Settings','Workspace preferences stay on this computer.')+panel('Shared Picture Profile names',
    '<p>Renaming a bank changes its label everywhere. Its values remain independent in each memory.</p><div class="fields">'+each(C.banks,b=>label('PP'+b,input('name'+b,w.prefs.names[b-1],'data-name="'+b+'"')))+'</div>')+
    panel('Workspace',btn('workspace',demo?'Open personal workspace':'Open demo workspace')+btn('export','Export workspace')+btn('import','Import archive')+
      '<p>Chrome stores these spaces separately. Both use simulated files. Keep portable exports on your computer, away from camera media.</p>');
}
function registration(reason){
  return reason==='Missing file'?'<p>For a confirmed missing memory, safely eject, insert in the camera and choose Select Media. Set up stills, then MENU → Camera Settings 1 → Memory. Select only the missing M position, avoiding internal 1 and 2. Press the center wheel. Wait for saving to finish. Recheck all four memories before proceeding.</p>':'';
}
function help(){
  return heading('Help','The simulated reader only changes training data in this browser.')+
    panel('Quick start','<ol><li>Choose a memory. Change its favorite look or exposure. An orange indicator marks a slot override.</li><li>Save a set or make a new library version. Assignments stay pinned until you update them.</li><li>Connect demo, scan the imitation files and compare the differences. Review a simulated installation and its manual steps.</li><li>Use Backups to rehearse recovery. Export a workspace to keep a portable copy.</li></ol>')+
    panel('Future camera checks','<p>Physical access is disabled. Future qualification is restricted to desktop Chrome on macOS using a card reader. Never select a camera, USB cable, media folder or photo. Only PRIVATE would be selected for reading.</p>'+registration('Missing file')+
      '<p>Before recall, note the RAW format, compression and white balance. With the mode dial on 1 or 2 select the intended M slot. Inspect shooting mode, exposure, file format, WB, PP and any omitted values. Check shutter manually and confirm lens compatibility. Switch memories, restart and check again. Return to P/A/S/M and confirm the RAW setup.</p>')+
    panel('Offline use','<p>Start the local preview server for first use, updates or cache loss. Open from the same loopback address in Chrome. Wait for Offline ready. If Chrome offers Install, a standalone window can use the same workspace. Clearing site data removes profiles and local backups. Export a workspace before changing browser or address.</p>')+panel('Starting points',research());
}

function assignmentPreview(changes){
  return each(slots,n=>{
    const d=changes[n],old=w.drafts[n];
    return d?detail('M'+n+' · '+esc(describe(old))+' → '+esc(describe(d)),
      pinLabel(d)+warn(C.conflicts(state(d)).join(' · '))+diff(old?state(old):{},state(d))):
      '<p>M'+n+' · '+esc(describe(old))+' · Leave unchanged</p>';
  });
}
function stage(title,changes){
  const invalid=Object.values(changes).some(d=>C.conflicts(state(d)).length);
  dialog(title,assignmentPreview(changes)+warn(invalid?'Resolve the conflicts in the editor before staging.':''),
    'Apply to drafts',async()=>{
      page='home';slot=+Object.keys(changes)[0];comparing=false;
      await change(title+' M'+Object.keys(changes).join(', M'),x=>Object.assign(x.drafts,copy(changes)));
    },invalid);
}
function assign(rid,ns=[slot]){
  const r=find(w,rid);check(r,'Choose a revision');
  let choices={},changes={},blocked=false;
  function preview(){
    blocked=false;changes={};
    const html=each(ns,n=>{
      const old=w.drafts[n],base=rev(old),picks=choices[n]||{},update=base?.profile===r.profile;
      const a=L.assignment(w,old,r,picks);changes[n]=a.result;
      const raw={...r.settings,...a.result.over};
      const exception=C.jpegNeeded(raw)&&raw.format!==0;
      if(exception&&picks.jpeg==='yes')a.result.exception=true;
      const errors=C.conflicts(state(a.result));
      for(const k of Object.keys(a.result.over)){
        const reason=C.locked(k,state(a.result));
        if(reason&&!C.locked(k,state(old))&&!(C.fields[k].bank&&C.fields[k].bank!==state(a.result).pp))
          errors.push(keyName(k)+' · '+reason+'. Choose the profile value or change the related setting.');
      }
      if(a.pending.length||errors.length)blocked=true;
      const overrides=Object.keys(old?.over||{}).filter(k=>old.over[k]!==r.settings[k]);
      return '<h3>M'+n+' · '+esc(describe(old))+' → '+esc(describe(a.result))+'</h3>'+
        (overrides.length?table(['Override','Assigned','Slot','New profile','Keep'],each(overrides,k=>{
          const conflict=update&&base.settings[k]!==r.settings[k];
          const inactive=C.locked(k,{...state(a.result),[k]:old.over[k]});
          const unavailable=!!inactive&&!C.locked(k,state(old))&&k!=='effect'&&!C.fields[k].bank;
          return row([esc(keyName(k)),esc(fmt(k,base.settings[k])),esc(fmt(k,old.over[k])),esc(fmt(k,r.settings[k])),
            select('pick'+n+k,[...(conflict?[blankPair]:[]),['new','Profile'],['keep',unavailable?inactive:'Slot',unavailable]],picks[k]??(conflict?'':update?'keep':'new'),'data-pick="'+n+':'+k+'"')]);
        })):'')+
          (exception?label('JPEG-only recipe · no RAW file ',select('jpeg'+n,[['no','Resolve format conflict'],['yes','Accept temporary JPEG only']],a.result.exception?'yes':'no','data-pick="'+n+':jpeg"')):'')+
          (old&&state(old).format!==0&&state(a.result).format===0?warn('M'+n+' will capture no RAW file.'):'')+
          warn(errors.join(' · '))+detail('Proposed changes',diff(old?state(old):{},state(a.result)));
    });
    return html;
  }
  dialog('Assign profile revision',preview(),'Apply to drafts',async()=>{
    slot=ns[0];page='home';comparing=false;
    await change('Assign M'+ns.join(', M'),x=>Object.assign(x.drafts,copy(changes)));
  },blocked,el=>{
    if(!el.dataset.pick)return;
    const [n,k]=el.dataset.pick.split(':');(choices[n]??={})[k]=el.value;
    $('.dialogbody').innerHTML=preview();$('[data-a="confirm"]').disabled=blocked;$('#'+el.id)?.focus();
  });
}
function chooseRev(rid,update=false){
  dialog('Choose assignments',label('Revision',select('revision',revPairs(),rid))+
    '<div class="tools">'+each(slots,n=>box('positions',n,'M'+n+' · '+esc(describe(w.drafts[n])),update&&n===slot))+'</div>',
    'Compare',()=>{const ns=checked('positions').map(Number);check(ns.length,'Choose at least one memory');assign(value('revision'),ns)});
}
function pair(){
  dialog('Create A/S pair',label('Revision',select('revision',revPairs(),draft()?.rid))+
    '<div class="fields">'+label('Aperture priority',select('pairA',[blankPair,...positionPairs],''))+label('Shutter priority',select('pairS',[blankPair,...positionPairs],''))+'</div>',
    'Preview pair',()=>{
      const r=find(w,value('revision')),a=+value('pairA'),s=+value('pairS');
      check(a&&s&&a!==s,'Choose two distinct positions');
      const changes={[a]:L.edit(w,L.pin(r),{mode:2}),[s]:L.edit(w,L.pin(r),{mode:3})};
      dialog('A/S pair · replace both assignments','<div class="fields"><p>M'+a+' · A · '+fmt('aperture',r.settings.aperture)+' · Auto shutter</p><p>M'+s+' · S · '+fmt('shutter',r.settings.shutter)+' · Auto aperture</p></div>'+
        warn('Both drafts start from the same revision. Check shutter manually after recall.')+assignmentPreview(changes),
        'Stage both',async()=>{slot=a;page='home';await change('A/S pair M'+a+' M'+s,x=>Object.assign(x.drafts,changes))},Object.values(changes).some(d=>C.conflicts(state(d)).length));
    });
}
function saveSet(id){
  const existing=w.sets.find(t=>t.id===id);
  dialog(existing?'Update set':'Save memory set',label('Set name',input('setname',existing?.name||''))+
    each(slots,n=>box('members',n,'M'+n+' · '+esc(describe(w.drafts[n])),!!(existing?existing.drafts[n]:w.drafts[n]),!w.drafts[n])),
    'Save set',async()=>{
      const next=L.setOf(w,value('setname'),checked('members').map(Number));
      await change(null,x=>{if(existing)x.sets[x.sets.findIndex(t=>t.id===id)]={...next,id};else x.sets.push(next)});
    });
}
function loadSet(id){
  const set=w.sets.find(t=>t.id===id);
  if(!set)return dialog('Load memory set',w.sets.length?each(w.sets,s=>btn('load:'+s.id,esc(s.name))):'Save your first memory set to load it here.');
  const ns=Object.keys(set.drafts);
  dialog('Load '+esc(set.name),'<p>Save the current drafts as a set first if you want to keep this arrangement.</p>'+btn('saveSet','Save current drafts')+
    each(ns,n=>label('Saved M'+n+' · '+esc(describe(set.drafts[n]))+' → ',select('map'+n,positionPairs,n))),
    'Review changes',()=>stage('Load set',L.remap(w,set,Object.fromEntries(ns.map(n=>[n,+value('map'+n)])))));
}
function saveDraft(){
  const d=draft(),r=rev(d),s=state(d);
  dialog('Save M'+slot+' as a profile',label('Name',input('saveName',r.name))+
    label('Save as',select('saveType',[['new','Separate profile'],['version','New revision']], 'new'))+
    '<p>Assigned slots stay pinned. Any temporary JPEG choice becomes the saved format.</p>'+diff(r.settings,s),
    'Save',()=>{const name=value('saveName'),profile=value('saveType')==='version'?r.profile:null;return change(null,x=>L.save(x,{...r,name},s,profile))},!!C.conflicts(s).length);
}
function groupCopy(){
  const studio=page==='studio',before=studio?w.studio.settings:state(draft());
  dialog('Copy settings to '+esc(studio?w.studio.name:'M'+slot),label('Saved source',select('source',revPairs(),null))+
    '<div class="checks">'+each(C.groups,g=>box('groups',g,g))+'</div>'+
    '<p>Picture Profile copies the active bank and its selector. Add other banks below.</p>'+
    box('allbanks',1,'All ten banks')+'<div class="checks">'+each(C.banks,b=>box('extra',b,esc(bankName(b))))+'</div>',
    'Preview',()=>{
      const r=find(w,value('source')),groups=checked('groups');check(r&&groups.length,'Choose a source and group');
      const extras=checked('allbanks').length?C.banks:checked('extra').map(Number);
      const omitted=[];
      const eligibleKeys=C.keys.filter(k=>{
        const f=C.fields[k];
        return groups.includes(f.group)&&(!f.bank||f.bank===r.settings.pp||extras.includes(f.bank));
      });
      const values={};
      for(const k of eligibleKeys)if(C.valid(k,r.settings[k]))values[k]=r.settings[k];else omitted.push(keyName(k));
      check(Object.keys(values).length,'No available values');
      const after={...before,...values},errors=C.conflicts(after);
      if(groups.includes('Creative Style')&&(after.pp||after.effect))errors.push('Turn PP and effects off first, or copy compatible selectors.');
      if(groups.includes('Picture Profile')&&after.effect)errors.push('Turn Picture Effect off first.');
      const d=studio?null:L.edit(w,copy(draft()),values);
      dialog('Copy from '+esc(r.name)+' v'+r.number+' to '+esc(studio?w.studio.name:'M'+slot),
        warn(errors.join(' · '))+warn(omitted.length?'Unavailable · keep destination values for '+omitted.join(', '):'')+'<p>Active selection · '+esc(bankName(after.pp))+'</p>'+diff(before,studio?after:state(d))+
        '<small>Unavailable file mappings remain manual requests.</small>', 'Apply copy',()=>change('Copy settings',x=>{
          if(studio)x.studio.settings=after;else x.drafts[slot]=d;
        }),!!errors.length);
    });
}
function gridCopy(){
  dialog('Copy PP parameters',label('Source',select('fromSlot',positionPairs,slot))+label('Bank',select('fromBank',C.banks.map(n=>[n,bankName(n)]),bank))+
    '<h3>Destinations</h3><div class="checks">'+each(slots,n=>box('dest',n,'M'+n,false,!w.drafts[n]))+'</div>'+
    box('whole',1,'Whole bank · 25 controls')+'<div class="checks">'+each(C.parameters,([name],i)=>box('params',i,name))+'</div>',
    'Preview',()=>{
      const n=+value('fromSlot'),b=+value('fromBank'),dest=checked('dest').map(Number);
      const ks=checked('whole').length?C.bankKeys(b):checked('params').map(i=>C.pk(b,i));
      check(w.drafts[n]&&dest.length&&!dest.includes(n)&&ks.length,'Select a populated source, controls and different destinations');
      const values=L.subset(state(w.drafts[n]),ks),changes={};
      for(const target of dest)changes[target]=L.edit(w,copy(w.drafts[target]),values);
      const problems=x=>C.conflicts(state(changes[x]));
      dialog('Copy '+esc(bankName(b))+' from M'+n,each(dest,x=>box('include',x,'Apply to M'+x,true)+warn(problems(x).join(' · '))+diff(state(w.drafts[x]),state(changes[x]))),
        'Apply to drafts',()=>{
          const selected=checked('include').map(Number);
          check(selected.length&&!selected.some(x=>problems(x).length),'Keep only compatible destinations');
          return change('Copy PP'+b+' to M'+selected.join(', M'),x=>{for(const i of selected)x.drafts[i]=changes[i]});
        });
    });
}
function editValue(ctx,k,v,reset=false){
  const studio=ctx==='studio',variant=ctx==='trial',n=ctx.startsWith('grid')?+ctx.slice(4):slot,d=w.drafts[n],t=trial();
  const s=studio?w.studio.settings:variant?t.variants[trialColumn].settings:state(d);
  check(reset||C.valid(k,v)&&!C.locked(k,s),'Unavailable value. Check related settings.');
  if(ctx.startsWith('grid')){slot=n;bank=C.fields[k].bank||bank;gridFocus=C.fields[k].i??gridFocus}
  const next=studio||variant?null:L.edit(w,copy(d),{[k]:v});
  const commit=()=>change((studio?'Editor':variant?'Variation':'M'+n)+' · '+keyName(k),x=>{
    if(studio)x.studio.settings[k]=v;
    else if(variant)x.trials.find(v=>v.id===t.id).variants[trialColumn].settings[k]=v;
    else x.drafts[n]=next;
  });
  if(d?.exception&&next&&!next.exception){
    draw();return dialog('Return to '+fmt('format',state(next).format),diff(s,state(next)),'Apply both',commit);
  }
  return commit();
}
function resetAll(shooting){
  const next=copy(draft());
  for(const k of Object.keys(next.over))if(!shooting||C.groups.slice(0,4).includes(C.fields[k].group))L.edit(w,next,{[k]:rev(next).settings[k]});
  dialog('Reset M'+slot,diff(state(draft()),state(next)),'Reset',()=>change('Reset M'+slot,x=>x.drafts[slot]=next));
}
function viewProfile(r){
  const archived=w.prefs.archived.includes(r.profile);
  dialog(esc(r.name)+' · v'+r.number,'<p>'+esc(r.notes)+'</p><p>'+esc(r.source)+'</p><div class="tools">'+btn('assignRev:'+r.id,'Assign')+btn('exportOne:'+r.id,'Export profile')+
    btn('archive:'+r.profile,archived?'Unarchive':'Archive')+btn('compareRev:'+r.id,'Compare versions')+'</div>'+detail('All settings',diff({},r.settings,true)));
}
async function begin(r,duplicate=false){
  const t={name:r?.name||'Untitled',notes:r?.notes||'',source:r?.source||'',tags:r?.tags||'',profile:duplicate?null:r?.profile||null,settings:copy(r?.settings||L.blank())};
  if(duplicate)t.name+=' copy';
  const go=async()=>{page='studio';tab='Shooting';await change('Open editor',x=>x.studio=t)};
  if(w.studio)return dialog('Replace current edit?','Your existing editor draft can be recovered with Undo.','Open profile',go);
  return go();
}
function newTrial(){
  dialog('New comparison',label('Name',input('trialName','Look comparison'))+label('Reference',select('trialRef',revPairs(),null))+
    label('Total columns',select('trialCount',[[2,2],[3,3],[4,4]],3)), 'Create',()=>{
      const r=find(w,value('trialRef')),count=+value('trialCount'),name=value('trialName');
      trialID=L.id();trialColumn=0;allFields=false;bank=r.settings.pp||1;
      return change('New comparison',x=>x.trials.push({id:trialID,rid:r.id,name,variants:Array.from({length:count-1},(_,i)=>({name:'Trial '+(i+1),settings:copy(r.settings)}))}));
    });
}
function stageTrials(){
  const t=trial(),r=find(w,t.rid);
  dialog('Stage variations',each([{name:'Reference'},...t.variants],(v,i)=>label(esc(v.name),select('choose'+i,[['','Leave out'],...positionPairs],''))),
    'Compare',()=>{
      const changes={};
      for(const [i,v] of [r,...t.variants].entries()){
        const n=+value('choose'+i);if(!n)continue;
        check(!changes[n],'Choose distinct destinations');changes[n]=L.edit(w,L.pin(r),v.settings);
      }
      check(Object.keys(changes).length,'Choose at least one destination');stage('Stage variations',changes);
    });
}

function backups(){
  return heading('Backups','Stored locally in this Chrome profile. Clearing browser data removes this history.',
    btn('export','Export workspace','primary')+btn('exportAll','Export all snapshots')+btn('import','Import archive'))+
    panel('Memory snapshots · '+w.backups.length,'<p>Each snapshot contains four simulated memories. Keep exports on your computer, away from camera media.</p>'+
      each([...w.backups].reverse(),b=>`<div class="bar itemline"><div>${esc(b.label)}<small>${time(b.date)} · ${b.id.slice(0,8)} · 18 KiB of memory data</small></div>
      <div class="tools">${btn('restore:'+b.id,'Restore slots')+btn('remove:'+b.id,T.protectedBackup(w,b.id)?'Protected':'Remove','',T.protectedBackup(w,b.id))}</div></div>`))+
    panel('Pre-replacement workspaces',each(w.safety,b=>btn('safety:'+b.key,'Preview '+time(b.date)))||'No replacements yet.')+
    panel('Simulation history',each([...w.history].reverse(),h=>detail(esc(h.summary)+' · '+time(h.date),'<p>Backup '+esc(h.backup)+'</p><pre>'+esc(h.report)+'</pre>'))||'No simulated installations yet.');
}
function download(bundle){
  const url=URL.createObjectURL(new Blob([JSON.stringify(bundle)],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download='a7iii-'+bundle.payload.kind+'-'+Date.now()+'.json';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
async function previewImport(bundle){
  const data=await S.openArchive(bundle),full=bundle.payload.kind==='workspace';
  const {stats}=await S.merged(w,bundle);
  const form=full?label('Action',select('mergeType',[['merge','Merge'],['replace','Replace workspace',!!w.recovery]],'merge'))+
    '<h3>Use incoming assignments on merge</h3>'+each(slots,n=>box('positions',n,'M'+n+' · '+esc(describe(w.drafts[n]))+' → '+esc(data.drafts[n]?find(data,data.drafts[n].rid).name:'Unassigned')))+
    box('prefs',1,'Use incoming preferences and names')+each(C.banks,n=>data.prefs.names[n-1]!==w.prefs.names[n-1]?'<p>PP'+n+' · '+esc(w.prefs.names[n-1])+' → '+esc(data.prefs.names[n-1])+'</p>':''):'';
  dialog('Import '+esc(bundle.payload.kind),'<p>Merge · '+stats.added+' added, '+stats.skipped+' identical, '+stats.separate+' identity conflicts. Conflicting records stay separate.</p>'+form,
    'Review import',async()=>{
      const replace=value('mergeType')==='replace',positions=checked('positions').map(Number);
      const {out}=await S.merged(w,bundle,{replace,positions,preferences:!!checked('prefs').length});
      dialog(replace?'Replace current workspace?':'Confirm merge',warn(replace?'All current profiles, preferences, drafts and sets will be replaced. A verified recovery copy will be kept. Memory backups remain.':'')+
        '<p>'+out.revisions.length+' revisions · '+out.sets.length+' sets · '+out.trials.length+' comparisons · '+out.backups.length+' snapshots</p>'+
        each(slots,n=>'<p>M'+n+' · '+esc(out.drafts[n]?find(out,out.drafts[n].rid).name:'Unassigned')+'</p>'),
        replace?'Back up and replace':'Merge locally',async()=>{
          if(replace)out.safety.push(await S.safeguard(db,w));
          await db.commit(out);w=out;live=false;page='home';close();draw();toast('Local import complete');
        });
    });
}
function connect(){
  dialog('Simulated card','<p>Only synthetic files in this browser are available. No connected device is accessed. The future physical workflow requires Chrome on macOS, a qualified reader and a read-only PRIVATE selection.</p>'+
    '<p>PRIVATE/SONY/SETTING/7M3N/ · CAMPRO01.DAT through CAMPRO04.DAT</p>'+label('Simulate a read',select('diagnostic',[[0,'All four memories'],[1,'Missing M4'],[2,'Damaged M4'],[3,'M4 access denied']],0)),
    'Scan demo files',()=>scanDemo(value('diagnostic')));
}
async function scanDemo(diagnostic='0'){
  const reader=T.virtual(w,db),read=reader.read;
  if(+diagnostic)reader.read=async n=>{
    if(n!==4)return read(n);
    if(+diagnostic===1)throw new DOMException('Missing file','NotFoundError');
    if(+diagnostic===2){const bytes=await read(n);bytes[420]^=1;return bytes}
    throw Error('Access denied. Check read permission.');
  };
  const data=await M.scan(reader);
  page='home';live=true;comparing=false;
  await change(null,x=>x.scan={...data,date:L.now()});
}
function targets(source){
  check(live,'Connect the simulated card first');
  check(!Object.keys(w.scan.errors).length,'All four memories must validate before installation or restore.');
  const b=w.backups.find(b=>b.id===source);
  dialog(source?'Restore from '+time(b.date):'Choose memories',
    '<p>Only selected slots change. The app will back up all four original files before confirmation.</p>'+
    each(slots,n=>box('targets',n,'M'+n+' · '+(source?'Restore original':esc(describe(w.drafts[n]))),false,!source&&!w.drafts[n])+
      (!source&&w.drafts[n]?detail('Extra banks for M'+n,'<div class="checks">'+each(C.banks,k=>box('banks'+n,k,esc(bankName(k)),state(w.drafts[n]).pp===k,state(w.drafts[n]).pp===k))+'</div>'):''))+
    label('Training scenario',select('fault',[[0,'Normal'],...slots.map(n=>[n,'Interrupt before M'+n+' readback'])],0)),
    'Prepare review',()=>{
      const extras=Object.fromEntries(slots.map(n=>[n,checked('banks'+n).map(Number)]));
      return prepare(checked('targets').map(Number),{source,extras},+value('fault'));
    });
}
function report(plan){
  return each(slots,n=>{
    const p=plan.plans[n];if(!p)return '<p>M'+n+' · Leave unchanged</p>';
    const ks=Object.keys(p.rows),d=p.draft,manual=ks.filter(k=>p.rows[k].state==='Manual'),changed=ks.filter(k=>p.rows[k].state==='Change');
    const group=items=>table(['Setting','Current','Assigned','Requested','Result','Decision'],each(items,k=>{
      const r=p.rows[k];return row([esc(keyName(k))+(d&&Object.hasOwn(d.over,k)?' · override':''),esc(fmt(k,r.old)),d?esc(fmt(k,rev(d).settings[k])):'—',esc(fmt(k,r.request)),esc(fmt(k,r.result)),esc(r.state+' · '+r.note)]);
    }));
    return '<h3>M'+n+' · '+M.filename(n)+' · '+p.changes.length+' changed bytes</h3><small>Planned SHA-256 · '+esc(p.sha256)+'</small>'+warn(p.errors.join(' · '))+
      (d?'<p>'+pinLabel(d)+(d.exception?' · Temporary JPEG only. No RAW file. Underlying format '+fmt('format',d.over.format??rev(d).settings.format):'')+'</p>':'')+
      (ks.length?detail('Verified mappings · '+changed.length,group(changed),true)+detail('Manual checks · '+manual.length,group(manual),!!manual.length)+detail('All requests and retained values',group(ks)):'')+
      detail('Exact byte changes',table(['Offset','Original','Planned'],each(p.changes,([i,a,b])=>row(['0x'+i.toString(16),a,b]))));
  });
}
async function prepare(ns,options={},fault=0){
  const reader=T.virtual(w,db,fault);
  let plan;
  try{plan=await T.prepare(w,db,reader,ns,options)}
  catch(e){w=await db.read();draw();throw e}
  const label=plan.changed.map(n=>'M'+n).join(', ');
  dialog('Review simulated '+plan.kind.toLowerCase(),
    '<p>PRIVATE/SONY/SETTING/7M3N/ · Runs in numerical order. Earlier changes can remain if a later step fails.</p>'+
    (plan.backup?'<p>Verified backup · '+plan.backup+'</p>':warn(plan.targets.some(n=>plan.plans[n].errors.length)?'Blocked. Resolve the conflicts below.':'No verified changes to apply.'))+
    report(plan)+(plan.backup?box('confirm',1,'I confirm the simulated destination, changes and manual steps.'):''),
    plan.backup?'Simulate '+plan.kind.toLowerCase()+' to '+label:'',async()=>{
      check(checked('confirm').length,'Confirm the destination and omissions first.');
      modal.querySelector('[data-a="confirm"]').disabled=true;
      try{
        const status=await T.run(w,db,reader,plan,true);
        draw();dialog('Simulated readback complete',each(slots,n=>'<p>M'+n+' · '+status[n]+'</p>')+
          '<p>Backup '+plan.backup+'. Check omissions manually. Camera recall is untested.</p>'+report(plan));
      }catch(e){
        w=await db.read();live=false;draw();
        dialog('Simulation stopped',warn(e.message)+(w.recovery?btn('recover','Review recovery'):'Start a new review.'));
      }
    });
}
async function recover(){
  const r=w.recovery;check(r,'Nothing to recover');
  let info;
  try{info=await T.reconcile(w,T.virtual(w,db))}
  catch(e){return dialog('Recovery unavailable',warn(e.message)+'Export your workspace before investigating.')}
  dialog('Review interrupted simulation','<p>Backup '+r.backup+'. No automatic retries. These are new, read-only observations.</p>'+
    table(['Memory','Recorded progress','Current reading'],each(slots,n=>row(['M'+n,esc(r.status[n]),esc(info.status[n])])) )+
    '<div class="tools">'+btn('keep','Keep current state')+btn('replay','Review remaining','',!info.retry.length)+btn('rollback','Restore selected originals','',!info.valid)+'</div>'+
    each(Object.values(info.errors),registration));
}
function handleClick(action){
  const [a,arg,more]=action.split(':'),n=+arg,d=draft(),r=rev(d),item=find(w,arg);
  if(a==='close'){close();return}
  if(a==='confirm')return accept?.();
  if(a==='retry')return persist();
  if(a==='pending')return S.archive(w).then(download);
  if(unsaved)throw Error('Retry or export unsaved edits before continuing.');
  if(modal.open)close();
  switch(a){
    case 'page':page=arg;allFields=false;window.scrollTo(0,0);break;
    case 'slot':slot=n;comparing=false;allLooks=false;tab='Shooting';break;
    case 'compare':comparing=slot!==n||!comparing;slot=n;allFields=false;break;
    case 'collapse':return change(null,x=>x.prefs.collapsed=!x.prefs.collapsed);
    case 'undo':case 'redo':return change(null,x=>L.undo(x,a==='redo'));
    case 'tab':tab=arg;break;
    case 'showAll':allLooks=!allLooks;break;
    case 'look':return editValue('slot','pp',n);
    case 'fav':return change(null,x=>{const f=x.prefs.favorites[r.profile]??=[];x.prefs.favorites[r.profile]=f.includes(n)?f.filter(i=>i!==n):[...f,n]});
    case 'star':case 'archive':return change(null,x=>{
      const k=a==='star'?'stars':'archived',f=x.prefs[k];x.prefs[k]=f.includes(arg)?f.filter(i=>i!==arg):[...f,arg];
    });
    case 'advanced':page='grid';bank=state(d).pp||1;break;
    case 'axis':orientation=arg;draw('grid'+slot+'-'+C.pk(bank,gridFocus));return;
    case 'inspectBank':bank=n;orientation='bank';break;
    case 'gridCopy':return gridCopy();
    case 'copyGroups':return groupCopy();
    case 'reset':return editValue(arg,more,rev(w.drafts[arg.startsWith('grid')?+arg.slice(4):slot]).settings[more],true);
    case 'resetAll':case 'resetShooting':return resetAll(a==='resetShooting');
    case 'exception':return dialog('JPEG only on M'+slot,'This memory will capture no RAW file. Restore the underlying format when the last JPEG-only feature is removed. Other conflicts still apply.','Accept exception',()=>change('JPEG exception M'+slot,x=>x.drafts[slot].exception=true));
    case 'saveDraft':return saveDraft();
    case 'saveSet':case 'replaceSet':return saveSet(arg);
    case 'load':return loadSet(arg);
    case 'pair':return pair();
    case 'selectRev':return chooseRev(d?.rid);
    case 'assignEmpty':slot=n;return chooseRev();
    case 'assignRev':return chooseRev(arg);
    case 'update':return chooseRev(L.latest(w,r.profile).id,true);
    case 'clear':return dialog('Unassign M'+slot+'?','Only this local draft is removed.','Unassign',()=>change('Unassign M'+slot,x=>delete x.drafts[slot]));
    case 'filter':filter=arg;search='';break;
    case 'view':return viewProfile(item);
    case 'compareRev':return dialog('Compare revisions',select('other',revPairs(),arg)+'<div id="diff"></div>','',null,false,el=>$('#diff').innerHTML=diff(item.settings,find(w,el.value).settings));
    case 'starter':{
      const t=L.starter(n);return dialog(esc(t.name),'<p>'+esc(t.notes)+'</p>'+starterEvidence(n)+research()+detail('All requested settings',diff({},t.settings,true)),'Copy to library',()=>handleClick('take:'+n));
    }
    case 'take':case 'lamp':{
      const t=a==='lamp'?L.lamplight():L.starter(n);filter='My profiles';return change(null,x=>L.save(x,t,t.settings));
    }
    case 'new':case 'edit':case 'duplicate':return begin(item,a==='duplicate');
    case 'resume':page='studio';break;
    case 'saveStudio':{
      const t=w.studio;check(t.name.trim(),'Enter a name');check(!C.conflicts(t.settings).length,'Resolve conflicts first.');
      page='library';filter='My profiles';return change('Save editor draft',x=>{L.save(x,t,t.settings,t.profile);x.studio=null});
    }
    case 'newTrial':return newTrial();
    case 'allFields':allFields=!allFields;break;
    case 'stageTrials':return stageTrials();
    case 'prefer':{
      const v=trial().variants[trialColumn];return dialog('Save preferred variation',label('Profile name',input('preferred',v.name)),'Save copy',()=>{
        const name=value('preferred');return change(null,x=>L.save(x,{name,source:'Variation · '+trial().name},v.settings));
      });
    }
    case 'workspace':return dialog('Switch workspace','<p>Demo contains four example assignments. Personal starts empty. The two libraries are separate and both use simulated media.</p>',demo?'Open personal workspace':'Open demo workspace',async()=>{close();await start(!demo)});
    case 'connect':return live?dialog('Simulated reader',btn('scan','Rescan')+btn('disconnect','Disconnect')+btn('review','Review installation','',!!w.recovery)):connect();
    case 'scan':return scanDemo();
    case 'disconnect':live=false;break;
    case 'importSlot':{
      const s=C.decoded(M.unpack(w.scan.files[slot]),slot).s;
      return dialog('Import M'+slot+' into library',label('Name',input('importName','Training M'+slot))+'<p>Only modeled settings transfer. Unmapped settings stay unspecified.</p>','Import copy',()=>{
        const name=value('importName');return change(null,x=>L.save(x,{name,source:'Simulated scan · M'+slot+' · '+w.scan.date+' · mixed field confidence'},s));
      });
    }
    case 'review':return targets();
    case 'restore':return targets(arg);
    case 'recover':return recover();
    case 'keep':return dialog('Keep current state?','Close this recovery record. Its backup remains available.','Keep',()=>change(null,x=>T.finish(x,'Interrupted · kept current files')));
    case 'rollback':case 'replay':return (async()=>{
      const info=await T.reconcile(w,T.virtual(w,db));
      await scanDemo();
      if(a==='rollback')return targets(w.recovery.backup);
      return prepare(info.retry,{retry:true});
    })();
    case 'remove':return dialog('Remove local snapshot?',esc(w.backups.find(b=>b.id===arg).label)+' · '+arg+'<p>This removes the local restore point only. Exported copies remain.</p>','Remove snapshot',()=>change(null,x=>T.remove(x,[arg])));
    case 'exportOne':case 'export':case 'exportAll':return S.archive(w,a==='exportOne'?'profile':a==='exportAll'?'backups':'workspace',arg).then(download);
    case 'safety':return db.read(arg).then(previewImport);
    case 'import':return dialog('Import a local archive','<p>Select a manager JSON export from your computer. No camera files or photos.</p><input type="file" accept=".json,application/json" id="bundle">','Validate archive',async()=>{
      const file=$('#bundle').files[0];check(file&&/\.json$/i.test(file.name)&&file.size<100000000,'Choose a JSON archive under 100 MB');
      await previewImport(JSON.parse(await file.text()));
    });
  }
  draw();
}
document.addEventListener('click',e=>{
  const button=e.target.closest('button[data-a]');
  if(button&&!button.disabled){const a=button.dataset.a;enqueue(()=>handleClick(a))}
});
modal.addEventListener('change',e=>{if(refresh)enqueue(()=>refresh(e.target))});
app.addEventListener('input',e=>{
  if(e.target.id==='search'){
    search=e.target.value;
    for(const el of app.querySelectorAll('[data-search]'))el.hidden=!el.dataset.search.includes(search.toLowerCase());
  }
});
app.addEventListener('change',e=>{
  const {id,value:v,dataset:data}=e.target;
  enqueue(()=>{
    if(data.field)return editValue(data.ctx,data.field,+v);
    if(data.meta)return change('Edit profile '+data.meta,x=>x.studio[data.meta]=v);
    if(data.name)return change(null,x=>x.prefs.names[+data.name-1]=v.trim().slice(0,45));
    switch(id){
      case 'assign':draw();return v==='choose'?chooseRev():assign(v);
      case 'gridSlot':slot=+v;break;
      case 'inspect':bank=+v;break;
      case 'trialSelect':trialID=v;trialColumn=0;break;
      case 'variant':trialColumn=+v;break;
      case 'trialLabel':return change('Rename trial',x=>x.trials.find(t=>t.id===trial().id).variants[trialColumn].name=v);
    }
    draw();
  });
});
document.addEventListener('keydown',e=>{
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'&&!modal.open&&!e.target.matches('input,textarea,[contenteditable]')){
    e.preventDefault();const dir=e.shiftKey?'redo':'undo';if(w[dir].length)enqueue(()=>handleClick(dir));
  }
});
window.addEventListener('beforeunload',e=>{if(unsaved||busy){e.preventDefault();e.returnValue=true}});
(async()=>{
  try{
    const preference=localStorage.getItem('workspace');
    await start(preference!=='personal');
    if('serviceWorker' in navigator){
      await navigator.serviceWorker.register('./sw.js');
      const registration=await navigator.serviceWorker.ready;
      const channel=new MessageChannel();
      channel.port1.onmessage=e=>{
        offline=e.data===true;
        const state=$('#cache');
        if(state)state.textContent=offline?'● Offline ready':'Reconnect to repair cache';
      };
      registration.active.postMessage('verify',[channel.port2]);
    }
  }catch(e){if(!w)app.textContent='Cannot open the local workspace. '+e.message;else fail(e)}
})();
