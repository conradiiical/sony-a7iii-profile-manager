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
    if(!actual)return false;
    return C.keys.some(k=>draft[k]!=null&&actual[k]!=null&&draft[k]!==actual[k]);
  });
  if(!changed.length)return '';
  return 'Local edits kept · '+changed.map(n=>'M'+n).join(', ')+
    '. The restored settings differ from your local '+(changed.length===1?'draft.':'drafts.')+
    ' To load the card settings, save any edits you want to keep, then use Read in the listed '+(changed.length===1?'column.':'columns.');
}
function workflow(session,w,db,folder,{step,needsBackup,complete,run,skipPrompt,rememberPrompt,toast,dialog,report,box,checked,detail,esc,warn,table,row,disconnect,reconnect}){
  const reader=session.requiresReader?box('reader',1,'I’m using the same '+(session.personal?'':'disposable ')+'SD card in my Mac’s card reader.'):'';
  const names=ns=>ns.map(n=>'M'+n).join(', ');
  function cameraSteps(plan){
    const settings=new Map();
    for(const n of plan.targets){
      const p=plan.plans[n];
      for(const k of require('./workflow').manualKeys(p)){
        const value=p.rows[k].request;
        if(!settings.has(k))settings.set(k,new Map());
        const groups=settings.get(k);
        if(!groups.has(value))groups.set(value,[]);
        groups.get(value).push(n);
      }
    }
    if(!settings.size)return '';
    const lines=[];
    for(const [k,groups] of settings){
      const f=C.fields[k],label=f.bank?'PP'+f.bank+' · '+C.parameters[f.i][0]:f.label;
      for(const [value,ns] of groups){
        const target=ns.length===4?'M1–M4':names(ns);
        const instruction=k==='ev'?'Set the exposure compensation dial to '+C.format(k,value)+'.':
          label+' · '+C.format(k,value);
        lines.push('<li><strong>'+target+'</strong> — '+esc(instruction)+'</li>');
      }
    }
    return '<section class="warn cameraSteps"><strong>'+
      (settings.size===1?'One setting needs your attention on the camera':settings.size+' settings need your attention on the camera')+
      '</strong><p>These settings won’t be written. Check them after recalling each memory.</p><ul>'+lines.join('')+'</ul></section>';
  }
  const selected=name=>checked(name).map(Number);
  const note=id=>'<p>Verified M1–M4 backup · '+esc(new Date(w.backups.find(b=>b.id===id).date).toLocaleString())+
    '</p>'+detail('Show details',esc(id));
  function destinationName(){
    /* @directory */
    if(session.reader.cardId){
      const card=require('./registry').active(w);
      const ambiguous=w.cards.items.some(c=>c.id!==card.id&&c.name===card.name);
      return card.name+(ambiguous?' · '+card.id.slice(0,8):'');
    }
    /* @endDirectory */
    return session.reader.location.split('/')[0];
  }
  function show(plan){
    const unchanged=plan.targets.filter(n=>!plan.changed.includes(n)),link=folder?.state.link;
    const backup=plan.backup&&w.backups.find(b=>b.id===plan.backup);
    const diagnostic=backup?'<p>'+esc(session.reader.location)+'<br>'+plan.changed.map(M.filename).join(', ')+
      '<br>'+esc(link?.name)+'<br>'+esc(plan.backup)+'</p>':'';
    const checked=backup?'<p>Originals verified in <strong>'+esc(link?.dir.name)+'</strong> · '+
      esc(new Date(backup.date).toLocaleString())+'</p>':warn('No files will change. Check the settings below.');
    return (unchanged.length?'<p>Already matches '+names(unchanged)+'</p>':'')+checked+report(plan,null,diagnostic);
  }
  async function review(ns,options,{single,askAgain,all}={}){
    // Only a column click can use the single-slot path. Backup reconnection
    // always returns to a prompt, even when ordinary prompts are hidden.
    function resume(){
      /* @directory */
      if(all)return writeAll();
      if(single)return run(()=>review([single],{},{single,askAgain:true}),single);
      /* @endDirectory */
      return choose(null,options.restore,{ns,extras:options.extras});
    }
    const paused=()=>session.onePicker&&!options.view&&needsBackup(session,resume);
    if(await paused())return;
    const test=await session.prepare(w,db,folder,ns,{...options,readerConfirmed:!!checked('reader').length});
    const {plan}=test;
    /* @directory */
    if(all){
      check(session.onePicker&&plan.kind==='Install'&&slots.every((n,i)=>plan.targets[i]===n&&plan.plans[n])&&
        plan.targets.length===slots.length&&plan.changed.every(n=>slots.includes(n)),'Review all four memories again.');
      const errors=slots.flatMap(n=>plan.plans[n].errors.map(e=>'M'+n+' · '+e));
      if(errors.length)return dialog('Check your memories',warn(errors.join(' · '))+detail('Show details',report(plan)));
      if(!plan.changed.length){
        const steps=cameraSteps(plan);
        return steps?complete('All writable settings match. Check the camera settings in Details.',steps+report(plan)):
          toast('All four memories already match the card.');
      }
      check(plan.backup,'A verified backup is required.');
    }
    if(single){
      check(plan.kind==='Install'&&plan.targets.length===1&&plan.targets[0]===single&&
        plan.changed.every(n=>n===single),'The target changed. Click Write again.');
      const p=plan.plans[single];
      if(p.errors.length)return dialog('Couldn’t write M'+single,warn(p.errors.join(' · '))+detail('Show details',report(plan)));
      if(!plan.changed.length){
        if(require('./workflow').manualKeys(p).length)return complete('Check M'+single+' on your camera. No files changed.',cameraSteps(plan)+report(plan));
        return toast('M'+single+' already matches the card.');
      }
      check(plan.backup,'A verified backup is required.');
    }/* @endDirectory */
    if(!plan.backup)return dialog('Review only',show(plan));
    const files=names(plan.changed);
    async function apply(hidePrompt=false){
      if(await paused())return;
      /* @directory */if(session.onePicker){
        await session.requestEdit();
        // After Chrome returns, verify the reviewed originals, backup,
        // permission and identities again before opening any stream.
        for(const n of plan.changed){
          check(await test.pick(n)==='granted','Card access changed. Review again.');
          await test.grant(n,true);
        }
      }/* @endDirectory */
      const status=await test.commit(session.onePicker||checked('approved').length===1);
      if(hidePrompt)await rememberPrompt();
      let refreshed=false;
      disconnect();
      if(session.onePicker)try{
        const fresh=await session.refresh();
        check(!Object.keys(fresh.reader.errors).length);
        reconnect(fresh);refreshed=true;
      }catch{ /* A verified write remains successful even if the card was removed afterward. */ }
      const reminder=plan.kind==='Restore'||plan.restore?restoreNotice(w,plan.changed,n=>plan.plans[n].output):'';
      if(session.onePicker){
        const manual=Object.values(plan.plans).some(p=>p&&require('./workflow').manualKeys(p).length);
        const message=files+(plan.kind==='Restore'?' restored':' written')+' and verified on '+destinationName()+'.';
        const hint=!refreshed?' Reconnect the card.':manual?' Check the manual settings.':reminder?' Local edits kept.':'';
        return complete(message+hint,
          '<p>Eject the card in Finder before removing it.</p>'+warn(reminder)+note(plan.backup)+report(plan,status),
          refreshed&&!manual);
      }
      dialog('Readback verified',warn(reminder)+note(plan.backup)+
        '<p>All four files were checked. '+(refreshed?'Card connected.':'Reconnect for another operation.')+' Verify recall in the camera separately.</p>'+
        report(plan,status));
    }
    /* @directory */
    if(all||single){
      const conversions=plan.changed.filter(n=>plan.plans[n].conversion).map(n=>{
        const {from,to}=plan.plans[n].conversion;
        return 'M'+n+' · '+esc(C.format('family',from))+' → '+esc(C.format('family',to));
      });
      if(single&&!conversions.length&&!askAgain&&await skipPrompt())return apply();
      const full=plan.changed.length===4;
      const kept=plan.targets.filter(n=>!plan.changed.includes(n));
      const title=full?'Write all four memories':'Write '+files;
      const warning=plan.changed.length>1?
        '<p>Memories are written in order. If interrupted, some may already be updated.</p>':'';
      return step(title+' to '+esc(destinationName())+'?',
        '<p>All four memories are backed up. Leave the card in the reader until verification finishes.</p>'+
        (kept.length?'<p>Already on the card · '+names(kept)+'</p>':'')+
        (conversions.length?'<p><strong>'+conversions.join('<br>')+'</strong></p><p>Compatible settings carry over. Other settings use the new type’s template. Check recall on the camera.</p>':'')+
        cameraSteps(plan)+detail('Review settings',warning+show(plan))+
        (single&&!conversions.length?box('skipWritePrompt',1,'Don’t show this message again'):''),
        full?'Write all four':'Write '+files,()=>apply(!!single&&checked('skipWritePrompt').length===1));
    }/* @endDirectory */
    const summary=show(plan);
    const confirm=()=>step((plan.kind==='Restore'?'Restore ':'Write ')+files+' on '+esc(destinationName())+'?',
      warn('Close other card editors and leave the card in the reader until the check finishes.'+
        (plan.changed.length>1?' If a write stops, earlier slots may already have changed.':''))+
      (session.onePicker?'':box('approved',1,'I checked the destination, separate backup, changes and manual steps.'))+
      (session.onePicker&&!session.canEdit?'<p>Chrome may ask to edit the selected folder. Declining leaves your card unchanged.</p>':'')+
      summary,(plan.kind==='Restore'?'Restore ':'Write ')+files,()=>apply(),session.onePicker?null:'approved');
    function chooseFile(i){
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
            (retained?'Use M':'Allow M')+n+' only',async()=>{await test.grant(n,retained);chooseFile(i+1)});
        });
    }
    if(session.onePicker)return confirm();
    chooseFile(0);
  }
  async function choose(n,restore,prior){
    /* @directory */if(session.onePicker&&!restore){
      check(slots.includes(n),'Choose a memory column.');
      return run(()=>review([n],{},{single:n}),n);
    }/* @endDirectory */
    if(session.onePicker&&await needsBackup(session,()=>choose(n,restore,prior)))return;
    const body=slots.map(i=>{
      const d=w.drafts[i];
      return box('destinations',i,'M'+i+(restore?' · Original slot':!d?' · No assignment':require('./columns').modified(w,d)?' · Unsaved draft':''),prior?prior.ns.includes(i):i===n,!restore&&!d)+
        (restore||!d?'':detail('Additional Picture Profiles for M'+i,C.banks.map(b=>box('more'+i,b,'PP'+b,prior?.extras?.[i]?.includes(b))).join('')));
    }).join('');
    step(restore?'Restore original slots':'Select memory slots',
      '<p>Review changes in M1–M4 order. You need a verified automatic folder backup. Preparing this review saves a backup. Your card stays unchanged until you confirm.</p>'+reader+body,
      'Prepare review',()=>review(selected('destinations'),{restore,extras:Object.fromEntries(slots.map(i=>[i,selected('more'+i)]))}),reader?'reader':null);
  }
  async function recover(){
    const view=await session.inspect(w,db);
    const body=table(['Slot','Last recorded','Current readback'],slots.map(n=>row(['M'+n,esc(view.status[n]),esc(view.states[n])])).join(''))+
      detail('Show details','Original snapshot · '+esc(view.backup));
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
  /* @directory */
  function writeAll(){
    check(session.onePicker&&session.paired&&slots.every(n=>w.drafts[n]),'Connect the card and assign all four memories first.');
    return run(()=>review(slots.slice(),{},{all:true}));
  }
  /* @endDirectory */
  return {choose,recover/* @directory */,writeAll/* @endDirectory */};
}
module.exports={workflow,restoreNotice};
