'use strict';
const C=require('./settings'),L=require('./library'),{check}=require('./media');
function capture(s){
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
  const before=L.effective(w,d),draft=L.edit(w,structuredClone(d),settings),after=L.effective(w,draft);
  for(const k of C.keys)check(after[k]===(settings[k]??before[k]),'Resolve the temporary JPEG format override before applying a look.');
  const issues=C.saveConflicts(after);
  check(!issues.length,issues.join(' · '));
  return {before,draft,after,changes:Object.keys(settings).filter(k=>after[k]!==before[k])};
}
module.exports={capture,validate,preview};
