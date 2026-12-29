'use strict';
const C=require('./settings'),L=require('./library'),P=require('./packages');
const {check}=require('./media');
const {copy,baseRevision,effective}=L;
const palette=['#ed9759','#57b5ac','#78a3ef','#bd93e3','#db7892','#d3ad47'];
const profiles=w=>w.revisions.filter(r=>L.latest(w,r.profile)===r&&!w.prefs.archived.includes(r.profile));
const packages=w=>w.packages.filter(p=>!w.packages.some(x=>p.family===x.family&&x.number>p.number));
const sameBank=(p,s)=>P.bankKeys.every(k=>p.values[k]===s[k]);
const sameSettings=(a,b)=>C.keys.every(k=>a[k]===b[k]);
function color(w,d,n){
  if(!d||d.local)return d?.color||palette[n-1];
  const pid=baseRevision(w,d).profile;
  return w.prefs.colors?.[pid]||palette[[...new Set(w.revisions.map(r=>r.profile))].indexOf(pid)%palette.length];
}
function setColor(w,n,value){
  check(/^#[0-9a-f]{6}$/i.test(value),'Invalid profile color');
  const d=w.drafts[n];
  if(d.local)d.color=value;
  else (w.prefs.colors??={})[baseRevision(w,d).profile]=value;
}
function assigned(w,d){
  const s=effective(w,d),p=d.bundle||baseRevision(w,d).bundle;
  if(p)return sameBank(p,s)?p:{...p,values:P.values(s)};
  return w.packages.find(pkg=>sameBank(pkg,s))||null;
}
function modified(w,d){
  if(!d)return false;
  const r=baseRevision(w,d);
  return !!(d.local||d.exception||Object.keys(d.over).length||d.bundle&&!L.same(d.bundle,r.bundle));
}
function fresh(){
  const local={...L.blank(),format:0,pp:0};
  return {local,rid:null,over:{},exception:false,bundle:P.factory()};
}
function read(w,s){
  // Match the full decoded vector, including Off, inactive banks and explicitly unknown values.
  const hits=profiles(w).filter(r=>r.includePP!==false&&sameSettings(r.settings,s));
  if(hits.length===1)return L.pin(hits[0]);
  return {local:copy(s),rid:null,over:{},exception:false};
}
function save(w,n,name){
  const d=w.drafts[n],r=baseRevision(w,d),s=effective(w,d),p=assigned(w,d);
  const tint=color(w,d,n);
  name=(name??r.name).trim();
  check(name,'Name this profile.');
  if(d.local)check(!w.revisions.some(x=>x.name.toLowerCase()===name.toLowerCase()),'That profile name is already in use. Choose another.');
  const bundle=p||P.build('Current looks',L.labels(w,s),s);
  const next=L.save(w,{...r,name,bundle,includePP:true},s,r.profile||null);
  w.drafts[n]=L.pin(next);
  setColor(w,n,tint);
  return next;
}
function selectPackage(w,n,p){
  const d=w.drafts[n];
  P.apply(d,p);
  // The existing active number (including Off) and all shooting settings survive a swap.
}
module.exports={profiles,packages,color,setColor,assigned,modified,fresh,read,save,selectPackage,sameBank};
