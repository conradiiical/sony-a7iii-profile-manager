'use strict';
const preview=require('./preview.cjs'),build=require('./build-manager.cjs');
if(process.platform!=='darwin')throw Error('The personal SD writer requires macOS.');
const data=require('./integrated.cjs').optional();
const {assets,version}=build.personal(data,require('./conversion.cjs').optional());
if(!data)console.log('Complete cards only. Prepare private templates as described in docs/MANAGER.md to enable missing-memory setup.');
preview(47832,null,new Set(),assets).then(()=>{
  console.log('Personal · SD writer · http://127.0.0.1:47832/ · '+version);
});
