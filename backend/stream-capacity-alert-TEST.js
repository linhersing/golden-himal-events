// TEST-only capacity alert calculation; no provider calls or notification side effects.
// Use fresh, reconciled account-wide storage (including outstanding reservations).
// remainingSlots excludes completed external links, stored and already-reserved slots.
// A caller must separately enforce atomic allocation; a forecast is not a reservation.
const nonneg=n=>Number.isSafeInteger(n)&&n>=0;
const severity=n=>n>=100?'full':n>=90?'urgent':n>=80?'warning':n>=70?'notice':'normal';
export function assessStreamCapacity({paidSeconds,appLimitSeconds,occupiedSeconds,remainingSlots,deliveredSeconds,deliveryBudgetSeconds}={}){
 if(![paidSeconds,appLimitSeconds,occupiedSeconds,remainingSlots,deliveredSeconds,deliveryBudgetSeconds].every(nonneg)||!paidSeconds||!appLimitSeconds||!deliveryBudgetSeconds||appLimitSeconds>paidSeconds||remainingSlots>Math.floor((Number.MAX_SAFE_INTEGER-occupiedSeconds)/90))return {ok:false,pauseNewUploads:true,reason:'usage_unavailable'};
 const forecastSeconds=occupiedSeconds+remainingSlots*90;
 const actualPercent=occupiedSeconds/paidSeconds*100;
 const forecastPercent=forecastSeconds/paidSeconds*100;
 const level=severity(Math.max(actualPercent,forecastPercent));
 const applicationLevel=severity(occupiedSeconds/appLimitSeconds*100);
 const deliveryLevel=severity(deliveredSeconds/deliveryBudgetSeconds*100);
 const nextBlocks=Math.ceil(Math.max(paidSeconds+1,forecastSeconds/0.75)/60000);
 return {ok:true,level,applicationLevel,deliveryLevel,actualPercent,forecastPercent,forecastSeconds,
  freeSeconds:Math.max(0,paidSeconds-occupiedSeconds),
  fullFiveVideoEntrantsRemaining:Math.floor(Math.max(0,Math.min(paidSeconds,appLimitSeconds)-occupiedSeconds)/450),
  pauseNewUploads:Math.min(paidSeconds,appLimitSeconds)-occupiedSeconds<90,
  notifyOwner:['warning','urgent','full'].includes(level)||['warning','urgent','full'].includes(applicationLevel)||['warning','urgent','full'].includes(deliveryLevel),
  suggestedStorageBlocks:level==='normal'?null:nextBlocks,
  estimatedStorageUsd:level==='normal'?null:nextBlocks*5,
  estimatedDeliveryUsd:deliveredSeconds/60000,
  automaticPurchase:false};
}
