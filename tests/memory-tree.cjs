'use strict';
const assert=require('node:assert/strict'),M=require('../app/media'),C=require('../app/settings');
const {slots,filename,seal}=M;
// Generated in memory. No filesystem paths or device handles are accepted.
function sample(n){
  const b=C.synthetic(n);
  b.fill(0,3900,3916);
  b[3820]=n;
  return seal(b);
}
function tree(){
  const events=[],files=[],dirs=[],flags={};
  const fake=n=>({
    kind:'file',name:filename(n),bytes:sample(n),permission:'prompt',
    isSameEntry(other){return other===this||other?.entry===this},
    getFile(){
      const b=this.bytes.slice();
      return {name:this.name,size:b.length,arrayBuffer:()=>b.buffer};
    },
    queryPermission(){return this.permission},
    requestPermission(mode){
      events.push('permit '+n);assert.deepEqual(mode,{mode:'readwrite'});
      flags.onGrant?.(this,n);
      return this.permission=flags.deny?'denied':'granted';
    },
    createWritable(opts){
      assert.deepEqual(opts,{keepExistingData:true,mode:'exclusive'});
      events.push('open '+n);
      const f=this;
      let pending;
      flags.onOpen?.(f,n);
      return {
        write(b){events.push('stage '+n);pending=b.slice();flags.onWrite?.(f,n)},
        close(){
          flags.beforeClose?.(f,n);events.push('close '+n);
          f.bytes=pending;flags.afterClose?.(f,n);
        },
        abort(){events.push('abort '+n)}
      };
    }
  });
  function picker(n){
    const entry=files[n-1];
    return {...fake(n),entry,
      get bytes(){return flags.override||entry.bytes},
      set bytes(value){entry.bytes=value}
    };
  }
  files.push(...slots.map(n=>({...fake(n),
    requestPermission(){throw Error('Directory-derived permission request')},
    createWritable(){throw Error('Directory-derived write')}
  })));
  dirs.push(...M.path.map((name,i)=>({kind:'directory',name,permission:'prompt',
    queryPermission(){return this.permission},
    getDirectoryHandle(k,o){assert.equal(k,M.path[i+1]);assert.deepEqual(o,{create:false});return dirs[i+1]},
    getFileHandle(k,o){assert.equal(i,3);assert.deepEqual(o,{create:false});return files[slots.map(filename).indexOf(k)]}
  })));
  return {dirs,files,events,flags,fake,picker};
}
module.exports={tree,sample};
