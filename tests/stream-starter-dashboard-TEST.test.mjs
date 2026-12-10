import test from 'node:test';
import assert from 'node:assert/strict';
import {starterBundleDashboard as assess} from '../backend/stream-starter-dashboard-TEST.js';
const base={paidSeconds:60000,appLimitSeconds:60000,occupiedSeconds:45000,remainingSlots:0,deliveredSeconds:270000,storageFresh:true,deliveryFresh:true};
test('100 entrants, 750 stored minutes and 4500 delivered minutes stay within bundle',()=>{
 const r=assess(base);assert.equal(r.estimate.totalUsd,5);assert.equal(r.storage.level,'notice');assert.equal(r.delivery.level,'urgent');assert.equal(r.storage.fullFiveVideoEntrantsRemaining,33);assert.equal(r.pauseNewUploads,false);assert.equal(r.blockJudgingForUsage,false);
});
test('8000 delivered minutes estimate $8 and do not stop judging or intake',()=>{
 const r=assess({...base,deliveredSeconds:480000});assert.equal(r.estimate.totalUsd,8);assert.equal(r.delivery.level,'full');assert.equal(r.pauseNewUploads,false);assert.equal(r.blockJudgingForUsage,false);assert.equal(r.automaticPurchase,false);
});
test('confirmed extra storage is estimated even if not yet occupied',()=>{
 const r=assess({...base,paidSeconds:120000,appLimitSeconds:120000});assert.equal(r.estimate.storageExtraUsd,5);assert.equal(r.estimate.totalUsd,10);
});
test('actual quota or pilot ceiling stops new uploads, not judging',()=>{
 for(const input of [{...base,occupiedSeconds:59911},{...base,appLimitSeconds:6000,occupiedSeconds:6000}]){
  const r=assess(input);assert.equal(r.pauseNewUploads,true);assert.equal(r.blockJudgingForUsage,false);
 }
});
test('missing delivery is unknown not zero, stale storage fails closed',()=>{
 const a=assess({...base,deliveryFresh:false});assert.equal(a.delivery,null);assert.equal(a.estimate.totalUsd,null);assert.equal(a.pauseNewUploads,false);assert.ok(a.alerts.some(x=>x.metric==='delivery'&&x.severity==='unknown'));
 const b=assess({...base,storageFresh:false});assert.equal(b.storage,null);assert.equal(b.estimate.totalUsd,null);assert.equal(b.pauseNewUploads,true);assert.equal(b.automaticPurchase,false);
});
test('forecast can notify before quota is exhausted without blocking',()=>{
 const r=assess({...base,occupiedSeconds:30000,remainingSlots:250,deliveredSeconds:0});assert.equal(r.storage.level,'warning');assert.ok(r.alerts.some(x=>x.metric==='storage'&&x.emailCandidate));assert.equal(r.pauseNewUploads,false);
});
