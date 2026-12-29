'use strict';
// Exercise retained workflows without exposing them in the installed app or writing dist.
const preview=require('../tools/preview.cjs');
const {assets}=require('../tools/build-manager.cjs')(true);
module.exports=()=>preview(0,[],new Set(),assets);
