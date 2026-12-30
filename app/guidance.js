'use strict';
// Preferences belong to this browser. They never stand in for a permission or backup.
const key='guidance-v1';
function preferences(raw){
  const out={schema:1};
  if(raw?.schema!==1)return out;
  if(raw.skipWritePrompt===true)out.skipWritePrompt=true;
  if(['dismissed','started'].includes(raw.welcome))out.welcome=raw.welcome;
  if(['later','offered','download'].includes(raw.backupOffer))out.backupOffer=raw.backupOffer;
  return out;
}
function merge(raw,patch){
  if(raw?.schema!=null&&raw.schema!==1)return null;
  return preferences(patch===null?null:{...preferences(raw),...patch});
}
function empty(w){
  return !w.recovery&&!w.cardOperation&&!w.workbench&&!w.studio&&!w.working&&!w.scan&&
    !w.cards?.items?.length&&!Object.values(w.cards?.loose||{}).some(Boolean)&&!Object.values(w.drafts).some(Boolean)&&
    !['backups','revisions','history','sets','trials','undo','redo','safety','packageTabs'].some(k=>w[k]?.length)&&
    !w.prefs.archived?.length&&!w.prefs.archivedPackages?.length&&
    (!w.packages.length||w.packages.length===2&&w.packages.every((p,i)=>
      p.number===1&&p.name===['Everyday Film','Indoor Film'][i]));
}
function backup(state){
  if(state?.saving)return 'Backing up…';
  if(state?.error)return 'Backup paused';
  if(!state?.link)return 'Browser only';
  const checked=new Date(state.link.date);
  const today=checked.toDateString()===new Date().toDateString();
  return 'Last checked '+(today?checked.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}):checked.toLocaleDateString());
}
module.exports={key,preferences,merge,empty,backup};
