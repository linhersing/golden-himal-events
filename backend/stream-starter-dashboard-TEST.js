// TEST-only Starter Bundle dashboard model. No network, billing, email or route side effects.
// Inputs must be server-side, reconciled and fresh; delivery must match the billing period.
// The account's purchased storage is not inferred from the subscription or upload count.
import {assessStreamCapacity} from './stream-capacity-alert-TEST.js';
export const STARTER_BUNDLE_TEST=Object.freeze({baseUsd:5,storageSeconds:60000,deliverySeconds:300000,storageBlockUsd:5,deliveryBlockUsd:1,blockSeconds:60000});
const valid=n=>Number.isSafeInteger(n)&&n>=0;
const level=n=>n>=100?'full':n>=90?'urgent':n>=80?'warning':n>=70?'notice':'normal';
const emailLevels=new Set(['warning','urgent','full']);
export function starterBundleDashboard({paidSeconds,appLimitSeconds,occupiedSeconds,remainingSlots,deliveredSeconds,storageFresh,deliveryFresh}={}){
 const p=STARTER_BUNDLE_TEST;
 const deliveryKnown=deliveryFresh===true&&valid(deliveredSeconds);
 const storage=storageFresh===true?assessStreamCapacity({paidSeconds,appLimitSeconds,occupiedSeconds,remainingSlots,deliveredSeconds:0,deliveryBudgetSeconds:p.deliverySeconds}):null;
 const storageKnown=storage?.ok===true&&paidSeconds>=p.storageSeconds;
 const deliveryLevel=deliveryKnown?level(deliveredSeconds/p.deliverySeconds*100):'unknown';
 const storageLevel=storageKnown?storage.level:'unknown';
 const applicationLevel=storageKnown?storage.applicationLevel:'unknown';
 const storageExtraUsd=storageKnown?Math.ceil(Math.max(0,paidSeconds-p.storageSeconds)/p.blockSeconds)*p.storageBlockUsd:null;
 const deliveryExtraUsd=deliveryKnown?Math.ceil(Math.max(0,deliveredSeconds-p.deliverySeconds)/p.blockSeconds)*p.deliveryBlockUsd:null;
 const alerts=[];
 for(const [metric,severity] of [['storage',storageLevel],['application',applicationLevel],['delivery',deliveryLevel]]){
  if(severity!=='normal')alerts.push({metric,severity,emailCandidate:severity==='unknown'||emailLevels.has(severity)});
 }
 return {
  storage:storageKnown?{paidSeconds,occupiedSeconds,forecastSeconds:storage.forecastSeconds,freeSeconds:storage.freeSeconds,actualPercent:storage.actualPercent,forecastPercent:storage.forecastPercent,level:storageLevel,applicationLevel,fullFiveVideoEntrantsRemaining:storage.fullFiveVideoEntrantsRemaining}:null,
  delivery:deliveryKnown?{deliveredSeconds,includedSeconds:p.deliverySeconds,percent:deliveredSeconds/p.deliverySeconds*100,level:deliveryLevel}:null,
  estimate:{baseUsd:p.baseUsd,storageExtraUsd,deliveryExtraUsd,totalUsd:storageKnown&&deliveryKnown?p.baseUsd+storageExtraUsd+deliveryExtraUsd:null,kind:'conservative_block_estimate_not_invoice'},
  alerts,
  pauseNewUploads:!storageKnown||storage.pauseNewUploads,
  // Delivery warning alone never blocks ordinary authorized judging playback.
  blockJudgingForUsage:false,automaticPurchase:false
 };
}
