// TEST-only policy building block. Not a route, storage adapter or authorization layer.
// All account/application/intent/probe facts must come from authenticated server state,
// never the client request. The caller must repeat guards inside its D1 transaction.
export const DEMO_MEDIA_MAX_BYTES=100_000_000;
export const DEMO_MEDIA_TTL_MS=30*60*1000;
const TYPES=new Set(['video/mp4','video/quicktime']);
const id=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(v);
const validSlot=v=>Number.isInteger(v)&&v>=1&&v<=5;
const no=(error)=>({ok:false,error});
function eligible({enabled,actor,application,slot,expectedVersion}){
 if(enabled!==true)return no('demo_media_disabled');
 if(actor?.role!=='member'||!id(actor.id)||!id(application?.id)||application.account_id!==actor.id)return no('not_found');
 if(application.phase!=='demo'||application.editable!==true||application.protected!==false)return no('entry_locked');
 if(!validSlot(slot)||!Number.isSafeInteger(expectedVersion)||expectedVersion<0)return no('invalid_slot_or_version');
 if(application.version!==expectedVersion)return no('version_conflict');
 return {ok:true};
}
export function prepareDemoMediaIntent({enabled,actor,application,slot,expectedVersion,intentId,bytes,contentType,now}){
 const guard=eligible({enabled,actor,application,slot,expectedVersion});if(!guard.ok)return guard;
 if(!id(intentId)||!Number.isSafeInteger(now)||now<0||now>Number.MAX_SAFE_INTEGER-DEMO_MEDIA_TTL_MS)return no('invalid_intent');
 if(!Number.isSafeInteger(bytes)||bytes<=0||bytes>DEMO_MEDIA_MAX_BYTES)return no('invalid_size');
 if(!TYPES.has(contentType))return no('invalid_type');
 return {ok:true,intent:{id:intentId,account_id:actor.id,application_id:application.id,slot,expected_version:expectedVersion,object_key:'demo-media/'+application.id+'/'+slot+'/'+intentId,bytes,content_type:contentType,expires_at:now+DEMO_MEDIA_TTL_MS,status:'pending'}};
}
export function verifyDemoMediaIntent({enabled,actor,application,intent,probe,now}){
 if(!intent||!id(intent.id)||intent.application_id!==application?.id||intent.account_id!==actor?.id)return no('not_found');
 const guard=eligible({enabled,actor,application,slot:intent.slot,expectedVersion:intent.expected_version});if(!guard.ok)return guard;
 if(intent.status!=='pending')return no('intent_not_pending');
 if(!Number.isSafeInteger(now)||!Number.isSafeInteger(intent.expires_at)||now<0||now>=intent.expires_at)return no('intent_expired');
 if(intent.object_key!=='demo-media/'+application.id+'/'+intent.slot+'/'+intent.id)return no('wrong_object');
 if(!Number.isSafeInteger(intent.bytes)||intent.bytes<=0||intent.bytes>DEMO_MEDIA_MAX_BYTES||!TYPES.has(intent.content_type))return no('invalid_intent');
 // Probe must be populated by a trusted storage readback and independent media inspection.
 // A browser's size, MIME type, duration, or successful PUT response alone is insufficient.
 if(!probe||probe.key!==intent.object_key||probe.bytes!==intent.bytes||probe.contentType!==intent.content_type)return no('object_mismatch');
 if(probe.scanPassed!==true||probe.playable!==true||!Number.isFinite(probe.durationSeconds)||probe.durationSeconds<60||probe.durationSeconds>90)return no('media_not_verified');
 return {ok:true,readyToAttach:true,application_id:application.id,slot:intent.slot,intent_id:intent.id,expected_version:intent.expected_version,object_key:intent.object_key};
}
