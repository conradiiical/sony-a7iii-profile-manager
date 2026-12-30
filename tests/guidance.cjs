'use strict';
const assert=require('node:assert/strict');
const G=require('../app/guidance'),L=require('../app/library');
const blank=L.workspace();blank.packages=L.starterPackages();
assert.equal(G.empty(blank),true);
for(const change of [{cards:{items:[{}]}},{drafts:{4:{}}},{undo:[{}]},{backups:[{}]},{workbench:{}},
  {recovery:{}},{cardOperation:{}},{history:[{}]},{revisions:[{}]},{sets:[{}]},{packages:blank.packages.slice(1)}])
  assert.equal(G.empty({...blank,...change}),false);
assert.deepEqual(G.preferences({schema:1,welcome:'other',grant:true,cardId:'private'}),{schema:1});
assert.deepEqual(G.preferences({schema:1,welcome:'started',hideCardTip:true}),{schema:1,welcome:'started'});
assert.equal(G.merge({schema:2},{}),null);
assert.equal(G.preferences({schema:1,skipWritePrompt:'true'}).skipWritePrompt,undefined);
const hidden=G.merge(null,{skipWritePrompt:true});
assert.equal(G.merge(hidden,{welcome:'started'}).skipWritePrompt,true);
assert.deepEqual(G.merge(hidden,null),{schema:1});
const prev=G.merge(null,{welcome:'dismissed'});
assert.deepEqual(G.merge(prev,{backupOffer:'later'}),{schema:1,welcome:'dismissed',backupOffer:'later'});
assert.deepEqual(G.merge(prev,null),{schema:1});
assert.equal(G.backup(null),'Browser only');
assert.equal(G.backup({saving:true,link:{}}),'Backing up…');
assert.equal(G.backup({error:'paused',link:{}}),'Backup paused');
console.log('Seeded, existing, interruption, unknown schema, replay and backup indicators passed.');
