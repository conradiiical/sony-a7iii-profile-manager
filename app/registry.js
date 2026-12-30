'use strict';
const {slots,check,digest,unpack}=require('./media');
const {copy,now}=require('./library');
const {uuid}=require('./marker');
const Palette=require('./palette');
const model='ILCE-7M3';
const list=w=>w.cards?.items||[];
const find=(w,id)=>list(w).find(c=>c.id===id);
const active=w=>find(w,w.cards?.active);
function validName(name){
  check(typeof name==='string'&&name.trim()===name&&name.length>0&&name.length<=48&&!/[\x00-\x1f]/.test(name),'Enter a card name of up to 48 characters.');
}
function validate(w,{drafts,shape,unique,identity}){
  const r=w.cards;
  shape(r,['items','active','loose']);
  check(Array.isArray(r.items)&&r.items.length<=500,'Invalid cards');
  check(r.active===null||!!active(w),'Missing active card');
  drafts(r.loose);
  unique(r.items.map(c=>c.id));
  for(const c of r.items){
    shape(c,['id','name','color','model','seen','hashes','drafts','history']);
    validName(c.name);
    check(typeof c.id==='string'&&uuid.test(c.id)&&c.model===model&&Palette.valid(c.color)&&
      typeof c.seen==='string'&&Number.isFinite(Date.parse(c.seen)),'Invalid card');
    drafts(c.drafts);
    check(Array.isArray(c.hashes)&&c.hashes.length===4&&c.hashes.every(h=>typeof h==='string'&&/^[a-f0-9]{64}$/.test(h)),'Invalid memory digests');
    check(Array.isArray(c.history)&&c.history.every(id=>identity(id)&&w.backups.some(b=>b.id===id)),'Missing card backup');
    unique(c.history);
  }
}
function portable(w){
  const r=copy(w.cards),dest=r.items.find(c=>c.id===r.active);
  if(dest)dest.drafts=copy(w.drafts);else r.loose=copy(w.drafts);
  return r;
}
function merge(out,incoming,fix,ids){
  if(!incoming.cards)return;
  out.cards??={active:null,items:[],loose:{}};
  for(const card of incoming.cards.items){
    fix(card.drafts);
    card.history=card.history.map(id=>ids.get(id));
    const local=find(out,card.id);
    if(local)local.history=[...new Set([...local.history,...card.history])];
    else out.cards.items.push(card);
  }
}
function switchTo(w,id){
  check(!w.cardOperation&&!w.recovery,'Finish recovery before switching cards.');
  const r=w.cards??={active:null,loose:{},items:[]};
  if(r.active===id)return;
  const from=active(w),to=find(w,id);
  check(id===null||to,'Unknown card');
  if(from)from.drafts=copy(w.drafts);else r.loose=copy(w.drafts);
  r.active=id;
  w.drafts=copy(to?to.drafts:r.loose);
  // Undo entries contain entire draft sets. Never replay a different card's edits.
  w.undo=[];w.redo=[];w.working=null;w.transfers={};w.scan=null;
}
function rename(w,id,name,color){
  validName(name);
  check(Palette.valid(color),'Choose a card color.');
  check(!list(w).some(c=>c.id!==id&&c.name.toLowerCase()===name.toLowerCase()),'Choose a different card name.');
  const c=find(w,id);
  if(c)Object.assign(c,{name,color});
}
function add(w,{id,name,color,hashes,drafts,backup}){
  check(!find(w,id)&&uuid.test(id),'This card is already registered.');
  rename(w,id,name,color);
  w.cards??={active:null,loose:{},items:[]};
  w.cards.items.push({id,model,name,color,hashes,seen:now(),drafts:copy(drafts),history:[backup]});
  switchTo(w,id);
}
function forget(w,id){
  check(!w.cardOperation&&!w.recovery,'Finish recovery first.');
  if(w.cards.active===id)switchTo(w,null);
  for(const [key,owner] of Object.entries(w.cardPairs||{}))
    if(owner.endsWith(':card:'+id))delete w.cardPairs[key];
  w.cards.items=w.cards.items.filter(c=>c.id!==id);
}
async function hashes(files){
  return Promise.all(slots.map(n=>digest(unpack(files[n]))));
}
module.exports={validate,portable,merge,active,find,list,rename,switchTo,forget,add,hashes};
