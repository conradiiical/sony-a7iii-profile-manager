'use strict';
// Local inputs only. No generated bundle on disk or static release path.
const fs=require('node:fs'),path=require('node:path'),M=require('../app/media');
const {check,slots}=M;
const location=path.resolve(__dirname,'../private/setup.json');
const hash=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
function prepare(dir,markdown){
  const files={},hashes={};
  for(const n of slots){
    const b=new Uint8Array(fs.readFileSync(path.join(dir,M.filename(n))));
    M.original(b,n);
    check(M.still(b),'Use a stills original for each slot.');
    // Remove capture time. Opaque Sony bytes are private even after normalization.
    b.set(new TextEncoder().encode('20000101_120000'),18);
    b[52]=52;
    for(let i=21;i<33;i++)b[52]+=b[i]<<((i-21)%8);
    M.original(M.seal(b),n);
    files[n]=M.pack(b);hashes[n]=hash(b);
  }
  const looks=markdown?JSON.parse(fs.readFileSync(markdown,'utf8').split('```json')[1].split('```')[0]):[];
  const data={files,hashes,looks};
  verify(data);
  fs.mkdirSync(path.dirname(location),{recursive:true,mode:0o700});
  fs.writeFileSync(location,JSON.stringify(data),{flag:'wx',mode:0o600});
}
function verify(data){
  for(const n of slots){
    const bytes=M.unpack(data.files[n]);
    M.original(bytes,n);
    check(M.still(bytes)&&hash(bytes)===data.hashes[n],'Template integrity failure');
  }
  const C=require('../app/settings');
  check(Array.isArray(data.looks)&&data.looks.length<=100);
  for(const {name,settings:s} of data.looks){
    const required=['pp','effect','box','style','wb','dr','dro','ab'+s.wb,'gm'+s.wb,
      'style'+s.style+'_0','style'+s.style+'_2',...(s.style===6?[]:['style'+s.style+'_1']),...(s.wb===14?['kelvin']:[])];
    check(typeof name==='string'&&name.trim()&&name.length<=80&&s.pp===0&&s.effect===0&&s.box===255&&s.dr===1&&
      [1,14].includes(s.wb)&&Object.keys(s).length===required.length&&required.every(k=>Object.hasOwn(s,k)&&C.valid(k,s[k])),'Check the look settings.');
  }
  return data;
}
const local=()=>verify(JSON.parse(fs.readFileSync(location,'utf8')));
// Missing private inputs are supported. Never silently substitute for invalid ones.
function optional(){
  try{fs.lstatSync(location)}catch(e){if(e.code==='ENOENT')return null;throw e}
  return local();
}
module.exports={local,optional,verify};
if(require.main===module){
  const [action,dir,pack]=process.argv.slice(2);
  if(action==='prepare')prepare(dir,pack);
  else{
    check(action==='--round-m'&&process.platform==='darwin','Explicit local hardware trial required.');
    const build=require('./build-manager.cjs').integrated(local());
    require('./preview.cjs')(47834,null,new Set(),build.assets).then(()=>console.log('Round M · http://127.0.0.1:47834/ · '+build.version));
  }
}
