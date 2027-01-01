'use strict';
const C=require('./settings'),L=require('./library'),{check}=require('./media');
function capture(s){
  check(!s.family,'Choose a photo setup for Creative Style.');
  check(s.pp===0&&s.effect===0,'Choose Creative Style with Picture Profile and Picture Effect off first.');
  const active=C.styleChoice(s);
  check(active&&C.valid('style',s.style),'Choose a Creative Style first.');
  const keys=['pp','effect','box','style','wb','ab'+s.wb,'gm'+s.wb,'dr'];
  if(s.box!==255){
    check(s.style===s['base'+s.box],'Check the base style in this box.');
    keys.push('base'+s.box);
  }
  for(const i of [0,1,2]){
    const k=active+'_'+i;
    if(C.fields[k]&&!C.monochrome(k,s))keys.push(k);
  }
  if(s.wb===14)keys.push('kelvin');
  if(s.dr===1)keys.push('dro');
  if(s.dr===2)keys.push('hdr');
  return Object.fromEntries(keys.map(k=>{
    check(C.valid(k,s[k]),'Choose a value for '+(C.fields[k]?.label||'white balance')+' before saving this look.');
    return [k,s[k]];
  }));
}
function validate(settings){
  const exact=capture(settings);
  check(Object.keys(exact).length===Object.keys(settings).length,'Unexpected look settings.');
}
function preview(w,d,settings){
  validate(settings);
  check(!L.effective(w,d).family,'Choose a photo setup for Creative Style.');
  const before=L.effective(w,d),draft=L.edit(w,structuredClone(d),settings),after=L.effective(w,draft);
  for(const k of C.keys)check(after[k]===(settings[k]??before[k]),'Resolve the temporary JPEG format override before applying a look.');
  const issues=C.saveConflicts(after);
  check(!issues.length,issues.join(' · '));
  return {before,draft,after,changes:Object.keys(settings).filter(k=>after[k]!==before[k])};
}
// A matching recipe describes the current values. It is never a live reference.
function available(w,supplied){
  return [...(w.catalog?.recipes||[]).filter(r=>!r.archived),...supplied];
}
function matches(s,r){
  return Object.entries(r.settings).every(([k,v])=>s[k]===v);
}
function describe(w,s,p,recipes){
  if(s.family&&!s.pp)return {name:'Picture Profile off',kind:'Video'};
  if(!s.family&&s.effect)return {name:C.format('effect',s.effect),kind:'Picture Effect'};
  if(s.pp)return {name:'PP'+s.pp+' · '+(p?.names||L.labels(w,s))[s.pp-1],kind:'Picture Profile',set:p?.name};
  if(s.pp==null||s.effect==null||s.style==null)return {name:'Check on camera',kind:'Look unknown'};
  const candidates=recipes.filter(r=>matches(s,r));
  const recipe=candidates.length===1?candidates[0]:null;
  const style=C.format('style',s.style);
  return {name:recipe?.name||(s.box<6&&s.box!=null?'Box '+(s.box+1)+' · ':'')+style,kind:'Creative Style',recipe};
}
module.exports={capture,validate,preview,available,matches,describe};
