'use strict';
// Shared by the personal writer and isolated qualification builds.
const M=require('./media'),C=require('./settings');
const {check,slots}=M;
// Only compare settings both sides can describe. Unknown or local-only
// fields cannot establish a difference. The card readback never edits a draft.
function restoreNotice(w,ns,file){
  const changed=ns.filter(n=>{
    if(!w.drafts[n])return false;
    const draft=require('./library').effective(w,w.drafts[n]);
    const actual=C.decoded(M.unpack(file(n)),n).s;
    return C.keys.some(k=>draft[k]!=null&&actual[k]!=null&&draft[k]!==actual[k]);
  });
  if(!changed.length)return '';
  return 'Local edits kept · '+changed.map(n=>'M'+n).join(', ')+
    '. The restored settings differ from your local '+(changed.length===1?'draft.':'drafts.')+
    ' To load the card settings, save any edits you want to keep, then use Read in the listed '+(changed.length===1?'column.':'columns.');
}
function workflow(session,w,db,folder,{step,dialog,report,box,checked,detail,esc,warn,table,row,disconnect,reconnect}){
  const reader=session.requiresReader?box('reader',1,'I’m using the same '+(session.personal?'':'disposable ')+'SD card in my Mac’s card reader.'):'';
  const names=ns=>ns.map(n=>'M'+n).join(', ');
  const selected=name=>checked(name).map(Number);
  const note=id=>'<p>Verified M1–M4 backup · '+esc(new Date(w.backups.find(b=>b.id===id).date).toLocaleString())+
    ' · '+esc(id)+'</p>';
  function show(plan){
    const {changed,targets}=plan;
    const unchanged=targets.filter(n=>!changed.includes(n));
    const skip=slots.filter(n=>!targets.includes(n));
    const backup=folder?.state.link;
    return '<p>Destination · '+/* @directory */(session.reader.cardId?esc(require('./registry').active(w).name)+' · α7 III · '+esc(session.reader.cardId.slice(0,8))+' · ':'Use once · ')+/* @endDirectory */esc(session.reader.location)+'</p><p>In order · '+(names(changed)||'None')+(unchanged.length?' · Already matches '+names(unchanged):'')+'</p>'+
      (skip.length?'<p>Leave unchanged · '+names(skip)+'</p>':'')+
      (backup&&plan.backup?'<p>Backup · '+esc(backup.dir.name)+' / '+esc(backup.name)+'</p>':'')+
      (plan.backup?note(plan.backup):warn('No write available. Check for conflicts or unchanged files.'))+report(plan);
  }
  async function review(ns,options){
    const test=await session.prepare(w,db,folder,ns,{...options,readerConfirmed:!!checked('reader').length});
    const {plan}=test;
    if(!plan.backup)return dialog('Review only',show(plan));
    const summary=show(plan),files=names(plan.changed);
    const confirm=()=>step(plan.kind+' · '+files,
      warn('Close other memory editors. Concurrent saves can overwrite changes. Earlier files can stay changed if a later write fails.')+
      '<p>Files · '+plan.changed.map(M.filename).join(', ')+'</p>'+
      (session.onePicker?'':box('approved',1,'I checked the destination, separate backup, changes and manual steps.'))+
      summary,(plan.kind==='Restore'?'Restore ':'Write ')+files,async()=>{
        const status=await test.commit(session.onePicker||checked('approved').length===1);
        let refreshed=false;
        disconnect();
        if(session.onePicker)try{
          const fresh=await session.refresh();
          check(!Object.keys(fresh.reader.errors).length);
          reconnect(fresh);refreshed=true;
        }catch{ /* A verified write remains successful even if the card was removed afterward. */ }
        const reminder=plan.kind==='Restore'||plan.restore?restoreNotice(w,plan.changed,n=>plan.plans[n].output):'';
        dialog('Readback verified',warn(reminder)+note(plan.backup)+
          '<p>All four files were checked. '+(refreshed?'Card connected.':'Reconnect for another operation.')+' Verify recall in the camera separately.</p>'+
          report(plan,status));
      },session.onePicker?null:'approved');
    function choose(i){
      if(i===plan.changed.length)return confirm();
      const n=plan.changed[i],file=M.filename(n);
      step(i?'Select M'+n:'Review · '+files,
        '<p>Select only '+file+' from the reviewed folder. Permission alone does not start a write.</p>'+summary,
        'Select '+file,async()=>{
          const retained=await test.pick(n)==='granted';
          step(retained?'Use existing M'+n+' access?':'Allow editing M'+n+'?',
            '<p>'+file+' matches the reviewed original. '+
            (retained?'Chrome remembers access to this file. Confirm its use for this review only.':'Grant file access only.')+
            ' You can cancel before the final confirmation.</p>',
            (retained?'Use M':'Allow M')+n+' only',async()=>{await test.grant(n,retained);choose(i+1)});
        });
    }
    if(session.onePicker){
      for(const n of plan.changed){
        check(await test.pick(n)==='granted','Reconnect and allow editing the selected folder.');
        await test.grant(n,true);
      }
      return confirm();
    }
    choose(0);
  }
  function choose(n,restore){
    const body=slots.map(i=>{
      const d=w.drafts[i];
      return box('destinations',i,'M'+i+(restore?' · Original slot':!d?' · No assignment':''),i===n,!restore&&!d)+
        (restore||!d?'':detail('Additional Picture Profiles for M'+i,C.banks.map(b=>box('more'+i,b,'PP'+b)).join('')));
    }).join('');
    step(restore?'Restore original slots':'Select memory slots',
      '<p>Review changes in M1–M4 order. You need a verified automatic folder backup. No files are edited during review.</p>'+reader+body,
      'Prepare review',()=>review(selected('destinations'),{restore,extras:Object.fromEntries(slots.map(i=>[i,selected('more'+i)]))}),reader?'reader':null);
  }
  async function recover(){
    const view=await session.inspect(w,db);
    const body=table(['Slot','Last recorded','Current readback'],slots.map(n=>row(['M'+n,esc(view.status[n]),esc(view.states[n])])).join(''))+
      '<p>Original snapshot · '+esc(view.backup)+'</p>';
    if(!view.safe)return dialog('Recovery paused',body+warn('The destination or files do not match the operation. Reconnect the original card, check all four memories and keep your backup export. No retry or restore will run.'));
    const choice=(key,title)=>'<label class="box"><input type="radio" name="resolution" value="'+key+'">'+title+'</label>';
    step('Review interrupted operation',body+
      '<p>Confirm this is the original destination. Nothing resumes automatically.</p>'+reader+choice('keep','Keep the current files')+
      (view.remaining.length?choice('remaining','Review remaining changes · '+names(view.remaining)):'')+
      (view.restore.length?choice('restore','Review a restore')+view.restore.map(n=>box('undoSlots',n,'Restore M'+n)).join(''):''),
      'Continue',async()=>{
        const action=checked('resolution')[0];
        if(action==='keep')return step('Keep current files?',body,'Keep files',async()=>{
          await session.keep(w,db,view,true);disconnect();
          dialog('Recovery closed','No memory files were written. Reconnect for a new review.');
        });
        return review(action==='remaining'?view.remaining:selected('undoSlots'),{view,action});
      },reader?['reader','resolution']:'resolution');
  }
  return {choose,recover};
}
module.exports={workflow,restoreNotice};
