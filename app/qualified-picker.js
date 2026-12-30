'use strict';
// Scope and match every fresh file selection, including an already granted file.
// Bind one read-only PRIVATE selection and an independent identity to this session.
const {check,filename,path}=require('./media');
const {PathMismatch}=require('./private-path');
function scopedPicker(picker,match){
  check(typeof picker==='function','Missing picker.');
  let root;
  return {
    async select(){
      check(!root,'Start another session.');
      const selected=await picker('directory',{id:'sony-private',mode:'read'});
      check(selected?.kind==='directory'&&['PRIVATE','private'].includes(selected.name)&&
        await selected.queryPermission({mode:'readwrite'})==='prompt','Choose a read-only PRIVATE folder.');
      if(match)check(match.root===selected,'Different destination.');
      root=selected;
      return root;
    },
    async pick(n){
      const name=filename(n);
      check(root,'Select PRIVATE first.');
      let startIn=root;
      for(const k of path.slice(1)){
        startIn=await startIn.getDirectoryHandle(k,{create:false});
        check(startIn.kind==='directory'&&startIn.name===k,'Unexpected memory folder.');
      }
      const files=await picker('file',{id:'sony-memory',startIn,multiple:false,
        excludeAcceptAllOption:true,types:[{description:name,accept:{'application/octet-stream':['.DAT']}}]});
      check(files?.length===1&&files[0].kind==='file'&&files[0].name===name,'Select only the original '+name+'.');
      const relative=await root.resolve(files[0]);
      if(relative===null){
        if(!match)throw new PathMismatch(root,files[0],n);
        check(await (await match.reference(files[0],n)).isSameEntry(files[0]),'File changed.');
        return files[0];
      }
      check(JSON.stringify(relative)===JSON.stringify([...path.slice(1),name]),'Select only the original '+name+'.');
      return files[0];
    }
  };
}
// Retained independent test harness. The standalone app supplies its own checks.
function qualifiedPicker(picker,observer){
  check(typeof picker==='function'&&observer&&typeof observer.identity==='function'&&
    typeof observer.inspect==='function','Independent qualification required.');
  const scoped=scopedPicker(picker);
  let root;
  return {
    async select(){return root=await scoped.select()},
    pick:scoped.pick,
    async identity(handle){
      check(root&&handle===root,'Different destination.');
      return observer.identity(root);
    },
    async checkpoint(step,n,expected,backup,plan){
      const r=await observer.inspect({root,step,n,expected,backup,plan});
      return !!r&&['approvedPlan','sameReader','scope','offCardCopy','inventory','temporaryFiles']
        .every(key=>r[key]===true);
    }
  };
}
module.exports={scopedPicker,qualifiedPicker};
