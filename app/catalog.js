'use strict';
// Project workspace records into lightweight rows. Never retain media handles or snapshot payloads here.
const L=require('./library'),A=require('./columns'),C=require('./settings'),P=require('./packages'),W=require('./workflow');
const {slots}=require('./media');
const Recipes=require('./recipes');
const titles={set:'Memory sets',slot:'Slots',work:'Working drafts',profile:'My setups',starter:'Templates',
  pp:'Picture Profile sets',style:'Creative Style recipes',factory:'Factory defaults',bank:'Individual Picture Profiles',
  card:'SD cards',legacy:'Earlier work'};
const categories=[
  ['set','Memory sets',['set','work','slot']],
  ['profile','Shooting setups',['profile','starter']],
  ['looks','Looks',['pp','style','factory','bank']],
  ['card','Cards & backups',['card']],
  ['legacy','Earlier work',['legacy']]
];
const normalize=x=>String(x||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim().replace(/\s+/g,' ');
const fmt=(k,v)=>v==null?'Unknown':C.format(k,v);
const label=s=>s?[fmt('mode',s.mode).split(' · ')[0],s.family?fmt('family',s.family):fmt('format',s.format)].join(' / '):'';
// Supplied recipes can be reordered independently of a user's favorites.
function recipeKey(s){
  const text=JSON.stringify(Object.entries(s).sort());
  let n=2166136261;
  for(const c of text)n=Math.imul(n^c.charCodeAt(0),16777619);
  return n>>>0;
}
const sort=new Intl.Collator(undefined,{numeric:true,sensitivity:'base'});
function build(w,looks=[]){
  const recipes=Recipes.available(w,looks);
  const nodes=new Map(),roots=[],links=new Map(),revisions=new Map(w.revisions.map(r=>[r.id,r]));
  const byBank=new Map(),byRecipe=[],profileColors=new Map(),ppVersions=new Map(),latest=new Map();
  function add(id,type,name,data={}){
    const item={id,type,name,children:[],versions:[],...data};
    item.starKey??=id;
    nodes.set(id,item);
    if(!item.parent&&!item.older)roots.push(item);
    return item;
  }
  function link(from,to,reason){
    if(!to||!nodes.has(to))return;
    if(!links.has(to))links.set(to,[]);
    links.get(to).push({from:from.id,reason});
  }
  function ppBanks(x,p){
    if(!p)return;
    for(const n of C.banks){
      const bank=add(x.id+'/pp'+n,'bank',p.names[n-1]||'PP'+n,{parent:x.id,n,p,archived:x.archived,older:x.older,
        draft:x.draft,sub:x.name+' · PP'+n,color:x.color,
        starKey:x.type==='pp'&&!x.draft?'pp/'+p.family+'/'+p.id+'/pp'+n:x.id+'/pp'+n});
      x.children.push(bank.id);
      if(x.type==='pp'&&!x.draft){
        const key=JSON.stringify(C.bankKeys(n).map(k=>p.values[k]));
        if(!byBank.has(key))byBank.set(key,[]);
        byBank.get(key).push(bank.id);
      }
    }
  }
  for(const tab of A.tabs(w,true)){
    const list=w.packages.filter(p=>p.family===tab.family).sort((a,b)=>b.number-a.number);
    const group='pp/'+tab.family;
    const root=add(group,'pp',tab.p.name||'Unnamed set',{p:tab.p,color:tab.color,archived:tab.archived,draft:tab.dirty,sub:'PP1–PP10'});
    ppBanks(root,tab.p);
    for(const p of list){
      let row=root;
      if(tab.dirty||p.id!==tab.p.id){
        row=add(group+'/'+p.id,'pp',p.name,{p,older:true,archived:tab.archived,color:tab.color,starKey:group,sub:'v'+p.number});
        root.versions.push(row.id);ppBanks(row,p);
      }
      ppVersions.set(p.id,row);
    }
  }
  for(const r of looks)byRecipe.push(add('builtin/'+recipeKey(r.settings),'style',r.name,{recipe:r,sub:'Included look',builtin:true}));
  for(const r of w.catalog?.recipes||[])byRecipe.push(add('style/'+r.id,'style',r.name,{recipe:r,archived:r.archived,sub:'Custom look'}));
  function setup(x,d){
    const base=d.local?null:revisions.get(d.rid);
    if(!base&&!d.local){x.sub='Missing revision';x.d=null;return}
    const s=x.s=L.effective(w,d);
    x.sub=label(s);
    const bundle=d.bundle||base?.bundle;
    const ref=bundle&&ppVersions.get(bundle.id);
    if(ref&&ref.p.family===bundle.family){
      x.ppRef=ref.id;
      x.editedBank=!A.sameBank(ref.p,s)||!L.same(ref.p.names,bundle.names);
      link(x,ref.id,x.editedBank?'Based on · edited':'Used in');
      if(s.pp)link(x,ref.id+'/pp'+s.pp,x.editedBank?'Based on · edited':'Used in');
    }
    if(bundle||s.pp){
      x.p=bundle?{...bundle,values:P.values(s)}:{name:'Embedded looks',names:L.labels(w,s),values:P.values(s)};
      if(!x.ppRef||x.editedBank)ppBanks(x,x.p);
      if(s.pp){
        const keys=C.bankKeys(s.pp);
        if(keys.every(k=>s[k]!=null))for(const id of byBank.get(JSON.stringify(keys.map(k=>s[k])))||[]){
          if(id!==x.ppRef+'/pp'+s.pp)link(x,id,'Same settings');
        }
      }
    }
    if(s.pp===0&&s.effect===0)for(const r of byRecipe){
      if(Recipes.matches(s,r.recipe))link(x,r.id,'Same settings');
    }
  }
  for(const r of w.revisions)if(!latest.has(r.profile)||latest.get(r.profile).number<r.number)latest.set(r.profile,r);
  for(const r of latest.values())profileColors.set(r.profile,A.color(w,L.pin(r)));
  for(const r of w.revisions){
    const group='profile/'+r.profile,older=latest.get(r.profile)!==r;
    const row=add('rev/'+r.id,'profile',r.name,{r,older,starKey:group,archived:w.prefs.archived.includes(r.profile),
      color:profileColors.get(r.profile),latest:latest.get(r.profile).number});
    setup(row,L.pin(r));
  }
  for(const r of w.revisions){
    const target=latest.get(r.profile);
    if(target!==r)nodes.get('rev/'+target.id).versions.unshift('rev/'+r.id);
  }
  function positions(parent,ds,working=false){
    for(const n of slots){
      const d=ds[n],r=revisions.get(d?.rid);
      const x=add(parent.id+'/m'+n,'slot',d?.name||r?.name||(d?'Unnamed setup':'Unassigned'),{
        parent:parent.id,d,n,older:parent.older,archived:parent.archived,draft:working&&!!d,
        color:d&&(r?profileColors.get(r.profile):d.local?A.color(w,d,n):null)});
      parent.children.push(x.id);
      if(!d)continue;
      if(r){
        x.r=r;x.latest=latest.get(r.profile).number;
        x.edited=!!(d.exception||Object.keys(d.over).length||d.bundle&&!L.same(r.bundle,d.bundle));
        link(x,'rev/'+r.id,x.edited?'Used in · edited':'Used in');
      }
      setup(x,d);
    }
  }
  const dirty=W.dirty(w);
  for(const t of w.sets){
    const id='set/'+t.id,sub=Object.keys(t.drafts).length+' of 4 slots';
    const x=add(id,'set',t.name,{t,archived:t.archived,draft:t.draft,changes:w.working?.id===t.id?dirty:null,sub});
    positions(x,t.drafts);
    if(t.previous){
      const v=add(id+'/previous','set',t.previous.name,{t:t.previous,older:true,archived:t.archived,starKey:id,sub:'Previous save'});
      x.versions.push(v.id);positions(v,t.previous.drafts);
    }
  }
  const backups=new Map(w.backups.map(b=>[b.id,b]));
  for(const card of w.cards?.items||[]){
    const active=card.id===w.cards.active;
    const matches=card.history.map(id=>backups.get(id)).filter(Boolean);
    const snapshot=matches.find(b=>b.items.length===4&&b.items.every(i=>card.hashes[i.slot-1]===i.hash));
    const x=add('card/'+card.id,'card',card.name,{card,color:card.color,active,sub:card.model,
      snapshot:snapshot?.id,records:matches.map(b=>({id:b.id,label:b.label,date:b.date}))});
    positions(x,active?w.drafts:card.drafts,true);
    if(active&&W.current(w))x.working='set/'+w.working.id;
  }
  const loose=w.cards?.active?w.cards.loose:w.drafts;
  if(Object.keys(loose||{}).length){
    const active=W.current(w),name=w.cards?.active?'Unassigned drafts':active?active.name+' · Working copy':'Current workspace';
    const row=add('work/current','work',name,{draft:true,sub:'Local assignments'});
    positions(row,loose,true);
    if(!w.cards?.active&&active)row.working='set/'+active.id;
  }
  for(const [i,[name]] of L.starters.entries())add('starter/'+i,'starter',name,{index:i,s:L.starter(i).settings,sub:'Shooting scenario'});
  for(const [i,name] of L.flash.entries())add('flash/'+i,'starter',name,{sub:'Flash · Planned'});
  const factory=P.factory();
  ppBanks(add('factory','factory','Factory defaults',{p:factory,sub:'PP1–PP10'}),factory);
  if(w.studio)add('studio','legacy',w.studio.name||'Profile draft',{draft:true,s:w.studio.settings,sub:'Earlier editor'});
  for(const t of w.trials)add('trial/'+t.id,'legacy',t.name,{sub:t.variants.length+' comparisons',trial:t});
  for(const x of nodes.values()){
    if(x.changes)x.work=w.cards?.active?'card/'+w.cards.active:'work/current';
    if(x.type==='slot'&&x.d&&nodes.get(x.parent)?.working){
      const baseline=nodes.get(nodes.get(x.parent).working+'/m'+x.n);
      if(baseline?.s)x.baseline=baseline.id;
    }
    const s=x.s;
    if(s)x.look=Recipes.describe(w,s,x.p,recipes);
    x.star=x.type==='profile'?w.prefs.stars.includes(x.r.profile):!!w.catalog?.stars.includes(x.starKey);
    x.text=normalize([x.name,x.sub,x.look?.name,x.look?.kind,x.type==='slot'?'M'+x.n:'',nodes.get(x.parent)?.name,x.r?.notes,x.r?.tags,
      x.r?.source,x.p?.name,s?.pp?'PP'+s.pp+' '+x.p?.names[s.pp-1]:'',
      ...(s?['family','record','fps','play','mode','format','wb','style','focus','videoFocus','iso','meter'].filter(k=>C.applies(k,s)).map(k=>C.fields[k].label+' '+fmt(k,s[k])):[])].join(' '));
  }
  return {nodes,roots,links};
}
function nodesForDraft(index,x){return index.nodes.get(x.parent)?.type==='card'}
function query(index,{q='',type='',tab='all',sortBy='favorites',category='',recent=[],include=false}={}){
  const terms=normalize(q).split(' ').filter(Boolean);
  const any=terms.length||tab==='drafts'||type==='slot'||type==='bank'||tab==='recent'||tab==='favorites';
  const rows=any?[...index.nodes.values()]:index.roots;
  const types=categories.find(([id])=>category===id)?.[2];
  const direct=rows.filter(x=>(!types||types.includes(x.type))&&(!type||type===x.type)&&(!x.older||terms.length||tab==='recent'||tab==='favorites'&&x.type==='bank')&&
    (tab==='archived'?x.archived:include||!x.archived)&&
    (tab!=='favorites'||x.star)&&(tab!=='recent'||recent.includes(x.id))&&(tab!=='drafts'||x.draft&&(!x.parent||x.type===type||x.type==='slot'&&nodesForDraft(index,x)))&&
    terms.every(t=>/^(pp|m)\d+$/.test(t)?x.text.split(/\W+/).includes(t):x.text.includes(t)));
  direct.sort((a,b)=>(tab==='recent'?recent.indexOf(a.id)-recent.indexOf(b.id):
    sortBy==='favorites'?Number(b.star)-Number(a.star):0)||sort.compare(a.name,b.name)*(sortBy==='reverse'?-1:1)||sort.compare(a.id,b.id));
  return direct;
}
module.exports={build,query,titles,categories,label};
