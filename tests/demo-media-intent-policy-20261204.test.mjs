import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareDemoMediaIntent,verifyDemoMediaIntent,DEMO_MEDIA_MAX_BYTES,DEMO_MEDIA_TTL_MS} from '../backend/demo-media-intent-policy.js';
const actor={role:'member',id:'account_1'};
const application={id:'entry_1',account_id:actor.id,phase:'demo',editable:true,protected:false,version:4};
const args={enabled:true,actor,application,slot:2,expectedVersion:4,intentId:'random_intent_1',bytes:500000,contentType:'video/mp4',now:1000};
const intent=prepareDemoMediaIntent(args).intent;
const probe={key:intent.object_key,bytes:intent.bytes,contentType:intent.content_type,scanPassed:true,playable:true,durationSeconds:75};
const verification={enabled:true,actor,application,intent,probe,now:2000};
test('feature off and wrong owner/role fail closed',()=>{
 for(const change of [{enabled:false},{actor:{...actor,id:'other'}},{actor:{...actor,role:'organizer'}}])assert.equal(prepareDemoMediaIntent({...args,...change}).ok,false);
});
test('each slot receives a distinct server-generated intent key',()=>{
 const keys=new Set();
 for(let slot=1;slot<=5;slot++){const result=prepareDemoMediaIntent({...args,slot});assert.equal(result.ok,true);keys.add(result.intent.object_key);}
 assert.equal(keys.size,5);assert.equal(intent.expires_at,1000+DEMO_MEDIA_TTL_MS);
});
test('size, type, slot, identifier and version limits',()=>{
 for(const change of [{bytes:0},{bytes:DEMO_MEDIA_MAX_BYTES+1},{contentType:'text/html'},{slot:0},{slot:6},{intentId:'../evil'},{expectedVersion:3},{now:NaN}])assert.equal(prepareDemoMediaIntent({...args,...change}).ok,false);
 assert.equal(prepareDemoMediaIntent({...args,bytes:DEMO_MEDIA_MAX_BYTES,contentType:'video/quicktime'}).ok,true);
});
test('protected, non-editable and later-phase entries are denied',()=>{
 for(const change of [{protected:true},{editable:false},{phase:'final'},{protected:undefined}])assert.equal(prepareDemoMediaIntent({...args,application:{...application,...change}}).ok,false);
});
test('valid server readback is only ready to attach, not persisted',()=>{
 assert.deepEqual(verifyDemoMediaIntent(verification),{ok:true,readyToAttach:true,application_id:'entry_1',slot:2,intent_id:intent.id,expected_version:4,object_key:intent.object_key});
});
test('missing, mismatched, unscanned, unplayable or wrong-duration files cannot attach',()=>{
 for(const change of [{key:'another'},{bytes:10},{contentType:'text/html'},{scanPassed:false},{playable:false},{durationSeconds:59},{durationSeconds:91}])assert.equal(verifyDemoMediaIntent({...verification,probe:{...probe,...change}}).ok,false);
 assert.equal(verifyDemoMediaIntent({...verification,probe:null}).ok,false);
});
test('expired, reused, tampered or stale intents cannot attach',()=>{
 for(const change of [{now:intent.expires_at},{intent:{...intent,status:'attached'}},{intent:{...intent,object_key:'other'},probe:{...probe,key:'other'}},{application:{...application,version:5}},{application:{...application,protected:true}},{actor:{...actor,id:'other'}},{enabled:false}])assert.equal(verifyDemoMediaIntent({...verification,...change}).ok,false);
});
