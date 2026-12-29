'use strict';
// IDs are portable metadata. Only these fixed pairs can become CSS gradients.
const solids=[
  ['Coral','#f06560'],['Apricot','#ed9759'],['Gold','#d3ad47'],
  ['Lime','#b2cf58'],['Green','#51c57b'],['Teal','#57b5ac'],
  ['Sky','#51c8ed'],['Blue','#78a3ef'],['Violet','#876bf4'],
  ['Lilac','#bd93e3'],['Rose','#db7892'],['Silver','#b5c0ce']
].map(([name,id])=>({id,name,start:id}));
const gradients=[
  ['Sunset','#ffcf55','#fa4069'],['Ember','#ff844f','#ad1849'],['Orchid','#ff8dcd','#763bdf'],
  ['Twilight','#6336be','#ff9c59'],['Glacier','#7f60f9','#56e8f3'],['Ocean','#2ad7bd','#2351c5'],
  ['Forest','#bde85b','#008369'],['Citrus','#ffc349','#62ce51'],['Lagoon','#46b7fd','#c1ff86'],
  ['Aurora','#37ebaa','#a156fe'],['Dawn','#ff99b2','#54bffd'],['Graphite','#e1e6ef','#47546d']
].map(([name,start,end])=>({id:'gradient-'+name.toLowerCase(),name,start,end}));
const choices=[...solids,...gradients];
const match=value=>typeof value==='string'&&choices.find(c=>c.id===value);
const isGradient=value=>!!match(value)?.end;
const valid=value=>typeof value==='string'&&(/^#[0-9a-f]{6}$/i.test(value)||isGradient(value));
function describe(value){
  if(!valid(value))throw Error('Invalid color');
  return match(value.toLowerCase())||{id:value,name:'Custom '+value,start:value};
}
module.exports={solids,gradients,choices,isGradient,valid,describe};
