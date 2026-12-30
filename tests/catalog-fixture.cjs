'use strict';
const L=require('../app/library'),P=require('../app/packages'),A=require('../app/columns'),W=require('../app/workflow');
const S=require('../app/storage'),M=require('../app/media'),C=require('../app/settings');
module.exports=async function fixture(large=false){
  const w=L.workspace();
  w.packages=L.starterPackages();
  const [film,indoor]=w.packages;
  for(const p of w.packages)p.names[1]='Vintage Warm';
  const r=(name,bundle=indoor,profile=null,i=0)=>{
    const t=L.starter(i);
    return L.save(w,{...t,name,bundle},{...t.settings,...bundle.values,pp:2},profile);
  };
  const first=r('Indoor Family');
  for(let i=2;i<=5;i++)r(first.name,i<4?indoor:film,first.profile);
  w.drafts={1:L.pin(w.revisions[2]),2:L.pin(r('Sunny Family',film,null,1)),3:L.pin(r('Outdoor Sports',film,null,3)),4:L.pin(r('Night Portrait'))};
  const family=W.saveSet(w,'Family Weekend',w.drafts,null,false);
  W.saveSet(w,'Family Weekend',w.drafts,family,false);
  const travel=W.saveSet(w,'Travel Essentials',{1:w.drafts[2],3:L.pin(w.revisions[4])},null,false);
  const archived=L.setOf(w,'Older trips',[2]);archived.archived=true;w.sets.push(archived);
  W.track(w,w.sets[0]);L.edit(w,w.drafts[1],{iso:17});
  const duplicate=r('Sunny Family');w.prefs.archived=[duplicate.profile];
  const parked=L.copy(indoor);parked.names[9]='After dark';
  w.packageTabs=[{family:indoor.family,color:'#ed9759',draft:parked}];
  w.trials=[{id:L.id(),name:'Old comparison',rid:first.id,variants:[{name:'Test',settings:first.settings}]}];
  const files=Object.fromEntries(M.slots.map(n=>[n,M.pack(C.synthetic(n))]));
  const backup=await S.snapshot(files,'Travel originals');
  w.backups.push(backup);
  if(large){
    for(let i=0;i<495;i++)r('Portrait '+i);
    for(let i=0;i<97;i++)w.sets.push(L.setOf(w,'Weekend '+i,M.slots));
    for(let i=0;i<48;i++)w.packages.push(P.build('Film '+i,film.names,film.values));
    for(let i=1;i<100;i++)w.backups.push({...backup,id:L.id()});
  }
  const cards={items:[],loose:{4:A.fresh()}};
  for(let i=0;i<(large?20:2);i++)cards.items.push({name:'Travel '+(i+1),model:'ILCE-7M3',id:L.id(),color:'#ed9759',seen:L.now(),
    hashes:backup.items.map(b=>i?'0'.repeat(64):b.hash),history:[backup.id],drafts:L.copy(travel.drafts)});
  cards.active=cards.items[0].id;
  w.history=[backup.id,L.id()].map(backup=>({backup,id:L.id(),summary:'Saved',date:L.now(),report:'{}'}));
  S.validateRecords(w);
  return {w,cards};
};
if(require.main===module)(async()=>{for(const size of [false,true]){
  const {w,cards}=await module.exports(size);
  console.log(w.sets.length,new Set(w.revisions.map(r=>r.profile)).size,w.packages.length,cards.items.length,w.backups.length);
}})();
