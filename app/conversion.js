'use strict';
// The personal bundle binds a verified, slot-specific set at build time.
// Drafts, backups and imported workspaces cannot supply templates.
const M=require('./media'),C=require('./settings'),B=require('./compiler');
const {check,original,pack,unpack}=M;
const {memoryFamily}=require('../editor/web/a7iii/campro');
function create(templates){
  function available(n,type){return !!templates?.[type]?.[n]}
  function supported(bytes,n){
    original(bytes,n);
    const {s}=C.decoded(bytes,n);
    check(s&&s.mode!=null&&s.pp!=null&&
      (s.family?!C.videoErrors(bytes,s).length:s.format!=null&&s.effect!=null),
      'Check M'+n+' on the camera. Its memory type or recording settings are unclear.');
    return s;
  }
  function review(encoded,n,request,extras=[]){
    const source=unpack(encoded);
    if(source[379]===request.family||!available(n,request.family))
      return B.review(encoded,n,request,extras);
    const old=supported(source,n),base=unpack(templates[request.family][n]);
    check(supported(base,n).family===request.family,'Wrong memory template.');
    // Keep the original header, including the slot name and timestamp. The
    // destination template supplies opaque mode state, never a selector patch.
    base.set(source.subarray(0,53));
    // These mapped banks share a layout. Preserve inactive looks and shifts
    // from this card before overlaying the selected look and requested edits.
    // Carry an unchanged aperture through without synthesizing a new
    // aperture command outside the writer's supported range.
    for(const k of C.keys){
      const f=C.fields[k];
      if(f.bank||f.wb||(k==='aperture'&&old[k]!=null&&old[k]===request[k]))for(const i of C.addresses(k,old))base[i]=source[i];
    }
    M.seal(base);
    supported(base,n);
    const plan=B.review(pack(base),n,request,extras);
    if(plan.errors.length)return {...plan,output:encoded,changes:[]};
    const output=unpack(plan.output);
    check(supported(output,n).family===request.family,'Unexpected conversion result.');
    M.checkTransfer(base,output,n);
    for(const k of C.keys){
      const row=plan.rows[k];
      row.old=old[k];
      if(row.state==='Matched'&&row.result!==row.old)row.state='Change';
    }
    plan.rows.family.note='Converted with a camera template';
    return {...plan,conversion:{from:old.family,to:request.family},changes:B.delta(source,output)};
  }
  // Rebuild conversions even on retry. An exact restore is authorized only
  // against the original snapshot verified by Card.originalBackup.
  function checkOutput(encoded,n,p,backup){
    const before=unpack(encoded),after=unpack(p.output);
    if(memoryFamily(before)===memoryFamily(after)||!available(n,after[379]))
      return M.checkTransfer(before,after,n);
    supported(before,n);supported(after,n);
    if(backup){
      check(backup.items.find(i=>i.slot===n)?.data===p.output,'Restore differs from the original memory.');
      return;
    }
    const values=Object.fromEntries(C.keys.map(k=>[k,p.rows[k]?.request]));
    const rebuilt=review(encoded,n,values,p.included);
    check(rebuilt.conversion&&!rebuilt.errors.length&&rebuilt.output===p.output,
      'Memory conversion changed. Review M'+n+' again.');
  }
  return {available,review,checkOutput};
}
module.exports={create,...create(null)};
