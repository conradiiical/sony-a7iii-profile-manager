'use strict';
const data=require('./local-data'),Media=require('./setup-media'),Setup=require('./setup');
const R=require('./registry'),D=require('./destination'),C=require('./settings');
const {slots,check,unpack,path}=require('./media');
function tools({w,db,folder,source,step,needsBackup,dialog,close,btn,table,row,detail,esc,fmt,box,checked,select,value,
  time,warn,change,toast,enroll,reopen,ready,build,modal}){
  const gate=async()=>{await D.environment();await D.verifyShell(ready,build)};
  const names=ns=>ns.map(n=>'M'+n).join(', ');
  const summary=(file,n)=>{
    const {s,file:profile}=C.decoded(unpack(file),n);
    if(!s)return esc(profile.family)+' · Read only';
    return ['mode','format','wb','pp',...(!s.pp?['style']:[])].map(k=>esc(fmt(k,s[k]))).join(' · ');
  };
  function breakdown(p){
    const keys=Object.keys(p.rows);
    const changed=keys.filter(k=>p.rows[k].state==='Change');
    const skipped=keys.filter(k=>p.rows[k].result!==p.rows[k].request);
    const target=Object.fromEntries(keys.map(k=>[k,p.rows[k].request]));
    const active=skipped.filter(k=>{
      const f=C.fields[k];
      return !C.locked(k,target)&&(!f.bank||f.bank===target.pp)&&(!f.wb||f.wb===target.wb)&&
        (k!=='kelvin'||target.wb===14);
    });
    const other=skipped.filter(k=>!active.includes(k));
    const list=ks=>table(['Setting','Requested','On card after setup','Reason'],ks.map(k=>{
      const r=p.rows[k];
      return row([esc(C.fields[k].label),esc(fmt(k,r.request)),esc(fmt(k,r.result)),esc(r.note||r.state)]);
    }).join(''));
    return warn(p.errors.join(' · '))+
      (active.length?warn('Check on camera · '+active.map(k=>C.fields[k].label).join(', '))+detail('Requested settings left unchanged',list(active)):'')+
      (other.length?detail('Inactive or excluded · '+other.length,list(other)):'')+
      detail('Verified changes · '+changed.length,'<small>SHA-256 · '+esc(p.hash)+'</small>'+list(changed));
  }
  async function choose(base,prior={}){
    const root=base.root,known=R.find(w,base.marker),active=R.active(w);
    const missing=names(base.missing);
    const message='<p><strong>'+esc(root.name)+'</strong> · '+(known?esc(known.name)+' · Check for a copied ID.':
      base.marker?'Unrecognized ID. Link it only after checking the physical card.':'No ID. A formatted card starts fresh. Find earlier cards in Backups → Advanced card manager.')+'</p>'+
      table(['Memory','Action','Current or default source'],slots.map(n=>{
        const d=w.drafts[n];
        return row(['M'+n,base.files[n]?'Keep unchanged':'Create',base.files[n]?summary(base.files[n],n):
          d?esc(Setup.draftName(w,n,data)):'Built-in stills template · '+summary(data.files[n],n)]);
      }).join(''))+
      '<p>Only missing memories will be created. No photos will be opened. Cancel to edit the columns first.</p>';
    if(!folder.state.link?.binding){
      step('Sony α7 III detected',message+
        '<p>Leave the card inserted. Choose a backup folder on your computer. We’ll save any existing memories and a template for each missing slot. This won’t change the card.</p>',
        'Choose backup folder',()=>enroll({
          reader:Setup.reader(root),
          prepare:async store=>{
            await gate();await Setup.templates(data);
            const scope={whole:true,memory:base.dir,setup:{base,files:{...data.files,...base.files}}};
            return D.enrollment(root,null,w,store,scope,gate);
          },
          cancel:()=>choose(base),
          resume:async()=>{await Media.unchanged(base);await choose(base)}
        }));
      return;
    }
    const guard=selection=>needsBackup({reader:Setup.reader(root)},()=>choose(base,selection),()=>Media.unchanged(base));
    if(await guard(prior))return;
    const backups=w.backups.filter(b=>w.originals?.[b.id]).reverse();
    const options=[['','Initialize with current profiles'],...backups.map(b=>{
      const owner=R.list(w).find(c=>c.history.includes(b.id));
      return [b.id,'Restore from '+(owner?.name||'local backup')+' · '+time(b.date)+' · '+b.id.slice(0,8)];
    })];
    step('Sony α7 III detected',message+
      (active?'<p>Current draft source · '+esc(active.name)+'. Check that you intend to use these drafts here.</p>':'')+
      '<label>Source for '+missing+select('setupSource',options,prior.source||'')+'</label>'+
      '<p>Only complete originals captured here are eligible for restore. Check the source card before using an older backup.</p>'+
      box('setupBanks',1,'Include all ten Picture Profiles from assigned drafts. Otherwise include only the active bank.',prior.banks),
      'Review setup',async()=>{
        await Media.unchanged(base);
        if(await guard({source:value('setupSource'),banks:!!checked('setupBanks').length}))return;
        const plan=await Setup.plan(w,base,data,value('setupSource')||null,!!checked('setupBanks').length);
        const rows=slots.map(n=>{
          const p=plan.plans[n];
          return '<h3>M'+n+' · '+(p?'Create · '+esc(p.name):'Keep unchanged')+'</h3><p>'+summary(plan.files[n],n)+'</p>'+(p?breakdown(p):'');
        }).join('');
        if(Object.values(plan.plans).some(p=>p.errors.length))return dialog('Check profile settings',rows);
        const reminder=plan.restore?require('./batch-ui').restoreNotice(w,base.missing,n=>plan.files[n]):'';
        const pending=await Setup.prepare(w,db,folder,base,data,plan,gate);
        step('Create '+missing+'?', '<p>'+esc(root.name)+'</p>'+rows+
          '<p>Verified Mac snapshot. It includes existing memories and the new settings.</p>'+detail('Show details','PRIVATE → SONY → SETTING → 7M3N · '+esc(pending.backup))+
          warn('Close other card tools. Keep the card inserted. If setup stops, some files may already exist. Never unplug during a write.')+
          '<p>Chrome may ask to edit the selected card when you create the memories.</p>'+
          box('setupConfirm',1,'I checked the physical card, sources and skipped settings. Create only '+missing+'.')+
          '<p id="setupProgress" role="status"></p>',
          'Create memories',async()=>{
            check(checked('setupConfirm').length);
            const access=require('./card-directory');
            try{await access.requestEdit(root)}
            catch(e){
              if(!(e instanceof access.EditDeclined))throw e;
              await Media.unchanged(base);
              await choose(base,{source:plan.restore,banks:plan.all});
              modal.querySelector('#error').textContent='No memories created. You can review setup again.';
              return;
            }
            await pending.commit(true,(n,status)=>{modal.querySelector('#setupProgress').textContent='M'+n+' · '+status});
            close();await reopen(root);
            if(reminder&&!modal.open)dialog('M1–M4 verified',warn(reminder)+'<p>Check recall on the camera before use.</p>');
            else toast(reminder||'M1–M4 verified · Check recall on the camera before use.');
          },'setupConfirm');
      });
  }
  async function connect(root,remembered){
    const pending=w.cardOperation?.schema===Setup.schema;
    if(path.includes(root.name.toUpperCase())){
      check(!pending,'Select the entire original card for recovery.');
      return false;
    }
    try{
      if(folder.state.link)check(!await Setup.reader(root).overlaps(folder.state.link.dir),'Choose a separate Mac backup folder.');
      const base=await Media.inspect(root);
      if(pending){
        const states=await Setup.recover(w,db,base);
        step('Check interrupted setup',table(['Slot','Readback'],slots.map(n=>row(['M'+n,states[n]])).join(''))+
          '<p>Keep these files. Closing this record writes nothing to the card. Missing slots need a new review.</p>',
          'Keep verified files',async()=>{await Setup.recover(w,db,base,true);close();await reopen(root)});
        return true;
      }
      if(!base.missing.length)return false;
      check(!w.cardOperation,'Reconnect the original card for recovery.');
      if(remembered){toast('Card setup has changed. Connect the entire card to review it.');return true}
      await choose(base);
    }catch(e){
      if(!remembered)dialog('Card needs attention',warn(e.message)+
        '<p>Check the original card and its backup. A damaged file is never treated as an empty slot. If necessary, register the affected slot in the camera, then reconnect. Do not format the card.</p>');
    }
    return true;
  }
  async function looks(n,index){
    check(w.drafts[n]&&!w.cardOperation&&!w.recovery,'Select a stills draft and finish recovery first.');
    if(index===undefined)return dialog('Creative Style looks · M'+n,
      '<p>Preview a look on this draft. Picture Profile banks and shooting controls stay in place.</p>'+
      data.looks.map((item,i)=>'<div class="bar cardLine">'+btn('look:'+n+':'+i,esc(item.name),'link')+'<small>'+esc(fmt('style',item.settings.style))+'</small></div>').join(''));
    const look=data.looks[index],input=source?require('./media').pack(await source.read(n)):data.files[n];
    const plan=Setup.previewLook(w,n,look,input);
    const {before,after,unmet,errors}=plan;
    const changed=Object.keys(look.settings).filter(k=>before[k]!==after[k]);
    const body='<p>M'+n+' · Draft only. Undo restores the previous settings.</p>'+
      (before.format===1?warn('RAW only. Choose a JPEG format to judge the rendered look.'):'')+
      (changed.length?detail('See '+changed.length+' changes',table(['Setting','Current','Look'],changed.map(k=>row([esc(C.fields[k].label),esc(fmt(k,before[k])),esc(fmt(k,after[k]))])).join(''))):'This look already matches.')+
      '<p>Software preview against '+(!source?'the local template':'the connected memory')+'. Actual transfer is reviewed separately. Color matching is unverified.</p>'+
      warn(errors.join(' · '))+warn(unmet.length?'Check manually · '+unmet.map(k=>C.fields[k].label).join(', '):'');
    dialog(esc(look.name),body,errors.length?'':unmet.length?'Keep as draft':'Apply to draft',async()=>{
      await change('Creative Style · '+look.name,x=>{x.drafts[n]=plan.draft});
      toast('M'+n+' draft updated · Review before writing.');
    });
  }
  return {connect,looks};
}
module.exports={tools};
