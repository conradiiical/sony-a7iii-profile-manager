'use strict';
// Never write the test bundle to dist. Isolate each test server by origin.
const preview=require('../tools/preview.cjs');
const {assets}=require('../tools/build-manager.cjs')(false,true);
module.exports=()=>preview(0,[],new Set(),assets);
if(require.main===module)module.exports().then(server=>
  console.log('Local test session only · http://127.0.0.1:'+server.address().port+'/'));
