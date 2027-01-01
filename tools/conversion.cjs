'use strict';
// Trusted camera originals stay outside the repository and the static build.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const M=require('../app/media'),C=require('../app/settings');
const location=path.resolve(__dirname,'../private/conversion.json');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
function verify(pack){
  M.check(pack?.schema===1,'Unknown conversion pack');
  const files={};
  for(const type of [0,1,4]){
    files[type]={};
    for(const n of M.slots){
      const entry=pack[type]?.[n],b=M.unpack(entry?.data||'');
      M.original(b,n);
      const {s}=C.decoded(b,n);
      M.check(hash(b)===entry.hash&&s?.family===type&&s.mode!=null&&s.pp!=null&&
        !(type?C.videoErrors(b,s).length:s.format==null||s.effect==null)&&!C.saveConflicts(s).length,
        'Invalid conversion template for M'+n);
      files[type][n]=entry.data;
    }
  }
  return files;
}
function prepare(folders){
  const pack={schema:1};
  for(const type of [0,1,4]){
    pack[type]={};
    for(const n of M.slots){
      const b=new Uint8Array(fs.readFileSync(path.join(folders[type],M.filename(n))));
      M.original(b,n);
      b.set(new TextEncoder().encode('20000101_120000'),18);
      b[52]=52;
      for(let i=21;i<33;i++)b[52]+=b[i]<<((i-21)%8);
      pack[type][n]={data:M.pack(M.seal(b)),hash:hash(b)};
    }
  }
  verify(pack);
  fs.mkdirSync(path.dirname(location),{recursive:true,mode:0o700});
  fs.writeFileSync(location,JSON.stringify(pack),{flag:'wx',mode:0o600});
}
function optional(){
  try{return JSON.parse(fs.readFileSync(location,'utf8'))}
  catch(e){if(e.code==='ENOENT')return null;throw e}
}
module.exports={verify,optional};
if(require.main===module){
  const [photo,movie,sq]=process.argv.slice(2);
  M.check(photo&&movie&&sq,'Supply Photo, Movie and S&Q folders in that order.');
  prepare({0:photo,1:movie,4:sq});
}
