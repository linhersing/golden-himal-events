// Narrow release preflight contract: no generic CLI passthrough or SQL batches.
export function readOnlyD1Command(args){
 if(!Array.isArray(args)||!args.every(v=>typeof v==='string'))return false;
 if(JSON.stringify(args)===JSON.stringify(['d1','time-travel','info','E2E_DB','--json']))return true;
 if(args.length!==7||args[0]!=='d1'||args[1]!=='execute'||args[2]!=='E2E_DB'||args[3]!=='--remote'||args[4]!=='--command'||args[6]!=='--json')return false;
 return /^SELECT\b/i.test(args[5])&&!/;|--|\/\*/.test(args[5]);
}
