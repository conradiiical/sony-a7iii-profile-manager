'use strict';
const K=require('./catalog'),C=require('./settings'),L=require('./library');
const symbols={set:'stack',profile:'camera',card:'sd',pp:'sliders',looks:'sliders',factory:'sliders',style:'grid',starter:'star',work:'file',slot:'file',bank:'sliders',legacy:'disk'};

const filters={all:'All items',favorites:'Favorites',recent:'Recent',drafts:'Drafts',archived:'Archived'};
function create({esc:e,icon,btn,select,fmt,detail,draw,workspace,looks,connected,action}){
  let source,index,selected='',trail=[],offset=0,limit=60;
  const ui={category:'',q:'',tab:'all',type:'',sortBy:'favorites',view:'list',include:false,recent:[]};
  const expanded=new Set(['set']),key='library-view-1-'+location.port;
  try{
    const data=JSON.parse(localStorage.getItem(key));
    if(typeof data?.selected==='string'&&data.selected.length<300)selected=data.selected;
    if(data?.view==='grid')ui.view='grid';
    if(['reverse','name'].includes(data?.sortBy))ui.sortBy=data.sortBy;
    if(Array.isArray(data?.recent))ui.recent=data.recent.filter(s=>typeof s==='string').slice(0,30);
  }catch{}
  function remember(id){
    if(id)ui.recent=[id,...ui.recent.filter(v=>v!==id)].slice(0,30);
    const {view,sortBy,recent}=ui;
    try{localStorage.setItem(key,JSON.stringify({view,sortBy,recent,selected}))}catch{}
  }
  const find=id=>index.nodes.get(id);
  const button=(id,text,cls='',title='',disabled=false)=>btn('cat:'+id,text,cls,disabled,title);
  const dot=x=>x?.color?'<i class="libDot" data-swatch="'+e(x.color)+'"></i>':icon(symbols[x?.type]||'file');
  const title=x=>x.type==='slot'?'M'+x.n+' · '+x.name:x.type==='bank'?'PP'+x.n+' · '+x.name:x.name;
  const tag=x=>[x.archived?'Archived':'',x.draft?'Draft':'',x.edited?'Edited':'',x.older?'Earlier save':''].filter(Boolean).join(' · ');
  const context=x=>[find(x.parent)?.name,x.type==='bank'&&x.p?.number&&!x.draft?'v'+x.p.number:'',x.r?'v'+x.r.number:'',tag(x)].filter(Boolean).join(' · ');
  const link=(x,note='')=>button('inspect:'+x.id,dot(x)+'<span>'+e(title(x))+'<small>'+e([note,context(x)].filter(Boolean).join(' · '))+'</small></span>›','libLink');
  const fact=(name,v)=>'<div class="libFact"><span>'+e(name)+'</span><b>'+e(v)+'</b></div>';
  const settings=(s,keys)=>keys.map(k=>fact(C.fields[k].bank?C.parameters[C.fields[k].i][0]:C.fields[k].label,fmt(k,s[k]))).join('');
  const star=x=>button('star:'+x.id,icon('star',x.star),'libStar'+(x.star?' starred':''),(x.star?'Unfavorite ':'Favorite ')+title(x));
  function menu(x){
    if(x.type==='legacy'||x.type==='work'||x.type==='slot'&&!x.d)return '';
    const actions=[];
    if(x.archived&&!x.older&&['profile','set','pp','style'].includes(x.type))actions.push(['restore','Restore']);
    if(!x.archived&&!x.older&&['profile','set','pp','style'].includes(x.type)&&!x.builtin)actions.push(['rename','Rename']);
    if(x.type==='profile'||x.type==='set'||x.type==='pp'||x.recipe||x.id==='factory')actions.push(['copy','Create a copy']);
    if(!x.older&&(x.type==='profile'||x.type==='pp'))actions.push(['color','Change color']);
    if(x.type==='profile')actions.push(['export','Export profile']);
    if(x.s&&x.s.pp===0&&x.s.effect===0&&['slot','profile'].includes(x.type))actions.push(['capture','Save as Creative Style recipe']);
    if(x.type==='slot'&&x.d)actions.push(['saveProfile','Save as shooting setup']);
    if(!x.archived&&!x.older&&['profile','set','pp','style'].includes(x.type)&&!x.builtin)actions.push(['archive','Archive']);
    if(!actions.length)return '';
    return '<button class="quiet" popovertarget="libMenu" aria-label="Item actions">'+icon('menu')+'</button>'+
      '<div class="profileActions" id="libMenu" popover="auto"><div>'+e(x.name)+'</div>'+
      actions.map(([a,t])=>button(a+':'+x.id,t,'link')).join('')+'</div>';
  }
  function inspect(x){
    const parent=find(x.parent),s=x.s,pp=find(x.ppRef),bank=x.type==='bank';
    const open=x.archived?'':x.type==='set'&&!x.older?'Open in Memory Manager':x.type==='profile'||x.type==='slot'&&x.d?'Assign to a slot':
      x.type==='card'?'Manage cards':x.recipe?'Apply to a slot':x.type==='legacy'?'Export workspace':
      x.index!=null?'Create shooting setup':(bank||x.p)&&!s?(x.older||x.id==='factory'||parent?.id==='factory'||parent?.s?'Copy to Picture Profiles':'Open in Picture Profiles'):'';
    let html='<div class="libHead">'+(trail.length?button('back','‹ Back','quiet'):'<small>'+e(K.titles[x.type])+'</small>')+
      '<div>'+star(x)+menu(x)+button('close','×','quiet','Close details')+'</div></div>'+
      (parent?button('inspect:'+parent.id,e(parent.name)+' ›','link'):'')+
      '<h2 id="libTitle" tabindex="-1">'+dot(x)+e(title(x))+'</h2><small>'+e([x.sub,context(x)].filter(Boolean).join(' · '))+'</small>';
    if(x.type==='starter'&&x.index!=null)html+='<p>'+e(L.starter(x.index).notes)+'</p>';
    if(x.changes)html+=fact('In Memory Manager',x.changes.length?'Edited '+x.changes.map(n=>'M'+n).join(', '):'Matches saved set');
    if(x.work&&find(x.work))html+=link(find(x.work),'Local working copy');
    if(x.working&&find(x.working))html+=link(find(x.working),'Saved set');
    if(x.type==='slot'&&x.s&&x.d&&!x.r)html+=fact('Assignment','Local draft');
    if(x.r?.date)html+=fact('Setup saved',new Date(x.r.date).toLocaleDateString());
    if(x.p?.number&&!s&&!x.draft)html+=fact('Set version',x.p.number);
    if(x.latest>x.r?.number)html+='<p>Using v'+x.r.number+' · v'+x.latest+' available</p>';
    if(x.look){
      if(parent?.type==='set')html+=fact('Memory set',e(parent.name));
      if(x.type==='slot')html+=fact('Shooting setup',e(x.r?.name||x.name));
      html+=fact('Look type',x.look.kind)+(x.look.set?fact('PP set',e(x.look.set)):'')+fact('Active look',e(x.look.name));
      if(x.look.recipe){
        const match=index.roots.find(y=>y.recipe===x.look.recipe);
        if(match)html+=link(match,'Matching recipe');
      }
    }
    if(open)html+=button('open:'+x.id,open,'libOpen');
    if(x.type==='card'){
      html+=fact('Connection',connected(x.card.id)?'Connected':'Offline')+fact('Last seen',new Date(x.card.seen).toLocaleString())+
        (x.snapshot?button('snapshot:'+x.id,'Show last verified settings','link'):'<p>Last verified settings unavailable</p>')+
        '<h3>Local assignments</h3>';
    }
    if(x.t)html+=fact('Version',x.t.number||1)+(Object.keys(x.t.drafts).length<4?'<p>Empty positions leave those columns unchanged.</p>':'');
    if(s){
      html+='<section>'+settings(s,['family','mode',...([3,4].includes(s.mode)?['shutter']:[]),...([2,4].includes(s.mode)?['aperture']:[]),'iso','focus','videoFocus','record','play','fps','wb'].filter(k=>C.applies(k,s)))+'</section>';
      if(x.baseline){
        const b=find(x.baseline);
        html+=link(b,'Saved position')+detail('Changes from set',C.keys.filter(k=>b.s[k]!==s[k]).map(k=>fact(C.fields[k].label,fmt(k,b.s[k])+' → '+fmt(k,s[k]))).join('')||'Settings match');
      }
      if(x.r&&x.edited)html+=detail('Slot changes',C.keys.filter(k=>x.r.settings[k]!==s[k]).map(k=>fact(C.fields[k].label,fmt(k,x.r.settings[k])+' → '+fmt(k,s[k]))).join(''));
      html+='<h3>Look</h3>';
      if(s.pp&&x.p&&x.type!=='starter'){
        const target=find((x.editedBank||!pp?x.id:pp.id)+'/pp'+s.pp);
        if(target)html+=link(target,x.editedBank?'Edited in this slot':'Active');
      }else if(s.pp)html+=settings(s,['pp']);
      else if(s.family)html+=settings(s,['pp']);
      else{
        const key=C.styleChoice(s);
        html+=settings(s,['effect','box','style',...[0,1,2].map(i=>key+'_'+i).filter(k=>C.fields[k]&&!C.monochrome(k,s)),
          'ab'+s.wb,'gm'+s.wb,'dr',s.dr===1?'dro':s.dr===2?'hdr':null].filter(k=>k&&C.fields[k]));
      }
      if(x.type==='slot'&&x.r)html+=link(find('rev/'+x.r.id),'Saved shooting setup');
      if(pp)html+=link(pp,x.editedBank?'Based on':'Picture Profile set');
      const styleKeys=C.keys.filter(k=>C.fields[k].group==='Creative Style');
      html+=(s.family?'':detail('Creative Styles & boxes',settings(s,styleKeys)))+detail('Shooting settings',settings(s,C.keys.filter(k=>C.applies(k,s)&&!C.fields[k].bank&&!styleKeys.includes(k))));
      if(x.r)html+='<p>'+e([x.r.tags,x.r.notes,x.r.source].filter(Boolean).join(' · '))+'</p>';
    }
    if(bank){
      html+='<section>'+settings(x.p.values,C.bankKeys(x.n))+'</section>';
      const base=parent?.draft?find(parent.versions[0]):parent?.editedBank?find(parent.ppRef):null;
      if(base?.p){
        const was=base.p;
        html+=detail('Changes from saved bank',fact('Saved name',was.names[x.n-1])+C.bankKeys(x.n).filter(k=>was.values[k]!==x.p.values[k]).map(k=>fact(C.parameters[C.fields[k].i][0],fmt(k,was.values[k])+' → '+fmt(k,x.p.values[k]))).join(''));
      }
    }
    if(x.recipe)html+='<section>'+settings(x.recipe.settings,Object.keys(x.recipe.settings))+'</section>';
    if(x.children.length){
      const banks=find(x.children[0]).type==='bank';
      const list=x.children.map(find).map(y=>link(y,banks&&s?.pp===y.n?'Active':banks?'':y.sub)).join('');
      html+=banks&&s?detail('Embedded PP1–PP10',list):list;
    }
    if(x.trial)html+=x.trial.variants.map(v=>detail(e(v.name),settings(v.settings,C.keys))).join('');
    const refs=index.links.get(x.id)||[];
    if(['bank','pp','profile','style'].includes(x.type)&&!refs.length)
      html+='<small>'+ (x.recipe?'No matching settings':'No saved uses of this version')+'</small>';
    for(const exact of [true,false]){
      const list=refs.filter(r=>(r.reason!=='Same settings')===exact);
      if(list.length)html+=detail((exact?'Used in':'Same settings')+' ('+list.length+')',list.map(r=>link(find(r.from),r.reason==='Used in'?'':r.reason)).join(''),exact);
    }
    if(x.versions.length)html+=detail('Earlier saves',x.versions.map(find).map(y=>{
      const a=x.s||x.p?.values,b=y.s||y.p?.values;
      return link(y,y.sub)+(a&&b?detail('Differences',Object.keys(a).filter(k=>a[k]!==b[k]).map(k=>fact(C.fields[k].label,fmt(k,b[k])+' → '+fmt(k,a[k]))).join('')||'Settings match'):'');
    }).join(''));
    if(x.records){
      const history=workspace().history.filter(h=>x.card.history.includes(h.backup));
      html+=detail('Related backups ('+x.records.length+')',x.records.map(b=>fact(b.label,new Date(b.date).toLocaleString())).join('')+
        history.map(h=>fact(h.summary,new Date(h.date).toLocaleString())).join('')+button('backups:'+x.id,'View backups','link'));
    }
    return '<section aria-label="Item details" class="libPane">'+html+'</section>';
  }
  function row(x,child=false){
    const grid=ui.view==='grid'&&!child,open=expanded.has(x.id),children=x.children.map(find);
    const slots=children[0]?.type==='slot';
    const toggle=children.length&&!grid&&!child?button('toggle:'+x.id,open?'⌄':'›','libTwist', (open?'Collapse ':'Expand ')+x.name):'';
    const strip=slots?'<span class="libColors">'+children.map(c=>c.color?dot(c):'<i></i>').join('')+'</span>':'';
    const sub=x.type==='card'?(connected(x.card.id)?'Connected':'Offline'):x.look?.name||x.sub;
    const preview=()=>{
      if(x.p&&!x.s&&x.type!=='bank')return '<div class="libBankPreview">'+x.children.slice(0,3).map(find).map(y=>
        button('select:'+y.id,'PP'+y.n+'<span>'+e(y.name)+'</span>','libMini'+(y.id===selected?' libSelected':''))).join('')+'</div>';
      if(x.recipe){
        const a=x.recipe.settings;
        const shifts=['ab','gm'].map(key=>{
          const k=key+a.wb,v=fmt(k,a[k]),tone={A:'warm',B:'cool',G:'green',M:'magenta'}[v[0]];
          return '<span class="'+(tone||'')+'">'+e(tone?v:(key==='ab'?'A/B ':'G/M ')+v)+'</span>';
        }).join('');
        return '<p>Base style · '+e(fmt('style',a.style))+'<br>White balance · '+e(fmt('wb',a.wb))+'</p>'+
          '<div class="recipeValues">'+shifts+'</div>';
      }
      return '<p>'+e(sub)+'</p>';
    };
    return '<div class="libItem '+(grid?'libTile ':'')+(child?'libChild ':'')+(selected===x.id?'libSelected':'')+'">'+
      (grid?(strip||'<i class="libStripe" '+(x.color?'data-swatch="'+e(x.color)+'"':'')+'></i>'):'')+'<div class="libLine">'+toggle+button('select:'+x.id,dot(x)+'<span class="libName">'+e(title(x))+
        '<small>'+e(child?tag(x):context(x))+'</small></span>'+(grid?'':strip+'<span class="libMeta" title="'+e(sub)+'">'+e(sub)+'</span>'),'libPick')+
      (child?'':star(x))+'</div>'+
      (grid?(slots?children.map(y=>button('select:'+y.id,'M'+y.n+(y.color?dot(y):'')+'<span>'+e(y.name)+'</span><b>'+e(y.sub?.split(' / ')[0])+'</b>','libMini'+(y.id===selected?' libSelected':''))).join(''):
        preview())+
        '<div class="libFoot"><small>'+e(x.sub)+'</small>'+button('select:'+x.id,'Details ›','link')+'</div>':'')+'</div>'+
      (!grid&&!child&&open?children.map(y=>row(y,true)).join(''):'');
  }
  function render(){
    const w=workspace();
    if(w!==source){index=K.build(w,looks());source=w}
    const results=K.query(index,ui),x=find(selected);
    const searching=!!(ui.category||ui.q||ui.type||ui.tab!=='all');
    const grid=ui.view==='grid';
    let body='';
    const nonempty=w.sets.length||w.revisions.length||Object.keys(w.drafts).length;
    if(!nonempty&&!searching)body+='<div class="libWelcome"><h2>Start your library</h2><p>Build a shooting setup or explore a template without a card.</p>'+
        button('new','Create a setup','primary')+button('starters','Browse templates','link')+'</div>';
    const recent=ui.tab==='recent';
    const groups=recent?[['recent','Recently used',[]]]:K.categories;
    const collection=items=>'<div class="'+(grid?'libTiles':'libRows')+'">'+items.slice(0,limit).map(y=>row(y)).join('')+'</div>'+
      (items.length>limit?button('more','Show more','link'):'');
    for(const [type,name,types] of groups){
      const items=recent?results:results.filter(r=>types.includes(r.type));
      const backups=type==='card'&&(!ui.category||ui.category===type)&&!ui.q&&!ui.type&&ui.tab==='all';
      if(!items.length&&!backups&&(searching||type==='legacy'))continue;
      const focused=grid&&ui.category===type;
      const on=focused||((searching||grid)?!expanded.has('hide/'+type):expanded.has(type));
      let content='';
      if(on){
        if(recent)content=collection(items);
        else for(const kind of types){
          const rows=items.filter(y=>y.type===kind);
          if(!rows.length)continue;
          if(kind!=='set'&&kind!=='legacy'&&kind!=='factory')content+='<h3>'+e(K.titles[kind])+'</h3>';
          content+=collection(rows);
        }
        if(backups)content+=btn('page:backups',icon('disk')+'Backups & recovery ↗','libBackups');
        if(!content)content='<p>'+({set:'Save M1–M4 together in Memory Manager.',profile:'Save a setup in Memory Manager.',looks:'Create a set in Picture Profiles.'}[type]||'No items')+'</p>';
      }
      body+='<section class="libGroup">'+(focused?'':button('group:'+type,'<span>'+(on?'⌄':'›')+'</span>'+icon(symbols[type]||'file')+name+' <small>'+(backups?items.length+' cards · '+w.backups.length+' backups':items.length)+'</small>','libGroupBtn'))+content+'</section>';
    }
    if(ui.type==='style'&&!results.length&&!ui.q&&ui.tab==='all')body+='<p>Save a Creative Style recipe from the menu of a shooting setup or assigned slot.</p>';
    if(!results.length&&ui.category==='set'&&ui.tab==='all'&&!ui.q)
      body+='<div class="libWelcome"><h2>No memory sets yet</h2><p>Save your columns together in Memory Manager.</p>'+btn('page:home','Open Memory Manager','link')+'</div>';
    else if(!results.length&&!(ui.category==='card'&&!ui.q&&ui.tab==='all'))body+='<div class="libWelcome"><h2>No matching items</h2>'+button('reset','Clear filters','link')+'</div>';
    if(results.length&&(ui.type||ui.q||ui.tab!=='all'))body=button('reset','Clear filters','link')+body;
    if(ui.q&&ui.tab!=='archived'&&!ui.include){
      const count=K.query(index,{...ui,tab:'archived'}).length;
      if(count)body=button('tab:archived',count+' archived matches','link')+body;
    }
    return '<div class="libPage'+(x?' libSplit':'')+'"><div class="libMain"><div class="libTop"><h1>Library</h1>'+
      '<input id="libQuery" type="search" placeholder="Search library…" aria-label="Search library" value="'+e(ui.q)+'">'+
      '<div class="switch">'+['list','grid'].map(v=>button('view:'+v,icon(v==='list'?'menu':'grid'),ui.view===v?'on':'',v==='list'?'List view':'Grid view')).join('')+'</div></div>'+
      '<div class="libTools">'+Object.entries(filters).map(([k,t])=>button('tab:'+k,t,ui.tab===k?'on':'')).join('')+
      (ui.tab!=='archived'&&ui.q?button('include',ui.include?'✓ Include archived':'Include archived',ui.include?'on':''):'')+
      (ui.tab==='recent'?button('clear','Clear recent','link'):'')+
      select('libType',[['','All types'],...Object.entries(K.titles)],ui.type,'aria-label="Item type"')+
      select('libSort',[['favorites','Stars first'],['name','A–Z'],['reverse','Z–A']],ui.sortBy,'aria-label="Sort library"')+'</div>'+
      (grid||ui.category?'<div class="libCategories">'+[['','All'],...K.categories.filter(([id])=>id!=='legacy'||w.studio||w.trials.length)].map(([id,name])=>
        button('category:'+id,name,ui.category===id?'on':'')).join('')+'</div>':'')+
      '<div class="libScroll">'+body+'</div></div>'+(x?inspect(x):'')+'</div>';
  }
  function reset(){selected='';trail=[];limit=60;offset=0}
  function preserve(){const el=document.querySelector('.libScroll');if(el)offset=el.scrollTop}
  function restore(){const el=document.querySelector('.libScroll');if(el)el.scrollTop=offset}
  function filter(id,v){
    if(id==='libType')ui.category='';
    const pos=document.querySelector('#libQuery')?.selectionStart;
    ui[{libQuery:'q',libType:'type',libSort:'sortBy'}[id]]=v;
    reset();draw(id);if(id==='libQuery')document.querySelector('#libQuery').setSelectionRange(pos,pos);
    if(id==='libSort')remember();
  }
  function handle(cmd,id){
    preserve();
    switch(cmd){
      case 'category':ui.category=id;ui.type='';expanded.delete('hide/'+id);reset();break;
      case 'group':id=ui.category||ui.type||ui.q||ui.tab!=='all'||ui.view==='grid'?'hide/'+id:id;
      // fall through
      case 'toggle':if(expanded.has(id))expanded.delete(id);else expanded.add(id);break;
      case 'view':ui.view=id;remember();break;
      case 'select':case 'inspect':
        if(cmd==='select')trail=[];else if(id!==selected)trail.push(selected);
        selected=id;break;
      case 'close':trail=[];selected='';break;
      case 'back':selected=trail.pop();break;
      case 'clear':ui.recent=[];remember();reset();break;
      case 'include':ui.include=!ui.include;reset();break;
      case 'reset':ui.include=false;ui.tab='all';ui.q=ui.type=ui.category='';reset();break;
      case 'tab':ui.tab=id;reset();break;
      case 'starters':ui.category='';ui.tab='all';ui.type='starter';ui.q='';reset();break;
      case 'more':limit+=60;break;
      default:return action(cmd,find(id),remember);
    }
    if(['select','inspect','back','close','reset','tab'].includes(cmd))remember();
    draw();
    if(['select','inspect','back'].includes(cmd))document.querySelector('#libTitle')?.focus({preventScroll:true});
    if(cmd==='close')document.querySelector('#libQuery')?.focus({preventScroll:true});
  }
  function browseLooks(){
    reset();ui.category='looks';ui.type=ui.q='';ui.tab='all';ui.include=false;
    expanded.delete('hide/looks');remember();
  }
  return {browseLooks,remember,render,filter,handle,preserve,restore,reset,clear(){reset();ui.recent=[];ui.q=ui.type=ui.category='';ui.tab='all';ui.include=false;remember()}};
}
module.exports={create};
