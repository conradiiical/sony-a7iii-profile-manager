'use strict';
// Qualification prototype. Deliberately excluded from the distribution.
// Even a passing synthetic trial grants no permission. No live configuration exists.
const {check,slots,path,filename,validate,equal}=require('./media');
function physicalReader(){throw Error('Physical reader unavailable · qualification required')}
async function resolveFour(root){
  let dir=root;
  const dirs=[],entries=[];
  for(const name of path){
    if(dirs.length)dir=await dir.getDirectoryHandle(name,{create:false});
    check(dir.kind==='directory'&&dir.name===name,'Wrong directory');
    check(await dir.queryPermission({mode:'readwrite'})==='prompt','Unqualified directory permissions');
    dirs.push(dir);
  }
  for(const n of slots){
    const f=await dir.getFileHandle(filename(n),{create:false});
    check(f.kind==='file'&&f.name===filename(n),'Wrong file');
    for(const other of entries)check(!await f.isSameEntry(other),'Duplicate handle');
    entries.push(f);
  }
  return entries;
}
async function bytes(handle,n){
  const file=await handle.getFile();
  check(file.name===filename(n)&&file.size===4608,'Wrong file or size');
  const b=new Uint8Array(await file.arrayBuffer());
  validate(b,n);
  return b;
}
// Test only. A separate file selection must prove identity, even for identical contents.
async function qualificationHarness(root,pick,qualification){
  const original=await resolveFour(root);
  async function target(n){
    filename(n);
    const f=(await resolveFour(root))[n-1];
    check(await original[n-1].isSameEntry(f),'Destination changed');
    return f;
  }
  let granted;
  return {
    async read(n){return bytes(await target(n),n)},
    async permit(n){
      check(qualification.synthetic===true&&qualification.exclusive&&qualification.offDevice&&qualification.fileScope,'Reader not qualified');
      const f=await target(n), selected=await pick(n);
      check(selected.kind==='file'&&selected.name===filename(n)&&await f.isSameEntry(selected),'File selection mismatch');
      check(await selected.requestPermission({mode:'readwrite'})==='granted','Permission denied');
      await target(n);
      granted={n,selected};
    },
    async write(n,expected,output){
      const token=granted; granted=null;
      check(token?.n===n,'No grant');
      validate(output,n);
      const f=token.selected;
      check(await f.isSameEntry(await target(n))&&await f.queryPermission({mode:'readwrite'})==='granted','Grant changed');
      check(equal(await bytes(f,n),expected),'File changed');
      const writer=await f.createWritable({keepExistingData:true,mode:'exclusive'});
      try{
        check(equal(await bytes(await target(n),n),expected),'Changed during open');
        await writer.write(output); await writer.close();
      }catch(e){try{await writer.abort()}catch{}throw e}
    }
  };
}
module.exports={physicalReader,qualificationHarness};
