// Candidate mechanics from the hash-pinned private renown reference only.
export type RenownOrg={id:string;parentFactionId:string|null};
export type RenownBand={min:number;bonus:number};
export type RenownEntry={organizationId:string;score:number;reached:number[]};
export type RenownReference={organizations:RenownOrg[];transferThresholds:RenownBand[]};
export type RenownOrigin={organizationId:string;parentFactionId:string|null;score:number}|null;
export type RenownOperation="baseline"|"adjust";

export function applyRenownEvent(input:{reference:RenownReference;origin:RenownOrigin;entries:RenownEntry[];automation:boolean;organizationId:string;operation:RenownOperation;amount:number}){
 const {reference:r,origin,automation,organizationId:id,operation,amount}=input;
 const target=r.organizations.find(x=>x.id===id);
 if(!target||!Number.isSafeInteger(amount)||!["baseline","adjust"].includes(operation))throw Error("RENOWN_INVALID_EVENT");
 if(origin&&(!r.organizations.some(x=>x.id===origin.organizationId&&x.parentFactionId===origin.parentFactionId)||!Number.isSafeInteger(origin.score)))throw Error("RENOWN_ORIGIN_INVALID");
 const thresholds=r.transferThresholds.map(x=>x.min),seen=new Set<string>();
 const entries=input.entries.map(x=>{
  if(seen.has(x.organizationId)||!r.organizations.some(o=>o.id===x.organizationId)||!Number.isSafeInteger(x.score)||new Set(x.reached).size!==x.reached.length||x.reached.some(n=>!thresholds.includes(n))||thresholds.some(n=>x.score>=n&&!x.reached.includes(n)))throw Error("RENOWN_STATE_INVALID");
  seen.add(x.organizationId);return {...x,reached:[...x.reached]};
 });
 if(origin&&!entries.some(x=>x.organizationId===origin.organizationId))throw Error("RENOWN_ORIGIN_MISSING");
 let entry=entries.find(x=>x.organizationId===id);
 if(operation==="baseline"&&entry||operation==="adjust"&&(!entry||amount===0))throw Error("RENOWN_OPERATION_INVALID");
 const from=entry?.score??null,to=operation==="baseline"?amount:entry!.score+amount;
 if(!Number.isSafeInteger(to))throw Error("RENOWN_SCORE_OVERFLOW");
 const first=r.transferThresholds.filter(x=>to>=x.min&&!(entry?.reached||[]).includes(x.min));
 if(!entry){entry={organizationId:id,score:to,reached:[]};entries.push(entry)}
 entry.score=to;entry.reached=thresholds.filter(n=>entry!.reached.includes(n)||first.some(x=>x.min===n));
 let transfer:null|{organizationId:string;from:number;to:number;bonus:number;thresholds:number[]}=null;
 if(operation==="adjust"&&automation&&origin&&origin.organizationId!==id&&origin.parentFactionId!==null&&["alliance","horde"].includes(origin.parentFactionId)&&origin.parentFactionId===target.parentFactionId&&first.length){
  const seed=entries.find(x=>x.organizationId===origin.organizationId)!,bonus=first.reduce((n,x)=>n+x.bonus,0),next=seed.score+bonus;
  if(!Number.isSafeInteger(next))throw Error("RENOWN_SCORE_OVERFLOW");
  transfer={organizationId:seed.organizationId,from:seed.score,to:next,bonus,thresholds:first.map(x=>x.min)};
  seed.score=next;seed.reached=thresholds.filter(n=>seed.reached.includes(n)||next>=n);
 }
 return {entries,from,to,firstThresholds:first.map(x=>x.min),transfer};
}
