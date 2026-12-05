// Client-reported results only; this module does not implement another dice parser.
export type RollPayload = {eventId:string;label:string;expression:string;detail:string;total:number};
export type RollRow = RollPayload & {createdAt:number};
export const MAX_FEED_ROWS=60;
const MAX_PER_MINUTE=30;
function text(value:unknown,max:number,maxBytes=max*4){
  if(typeof value!=="string"||!value.trim()||value.length>max||new TextEncoder().encode(value).byteLength>maxBytes||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(value))throw Error("INVALID_ROLL");
  return value;
}
export function validateRoll(input:RollPayload):RollPayload{
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(input.eventId)||!Number.isFinite(input.total)||Math.abs(input.total)>1e12)throw Error("INVALID_ROLL");
  return {eventId:input.eventId,label:text(input.label,120),expression:text(input.expression,256),detail:text(input.detail,4096,4096),total:input.total};
}
export function appendRoll(rows:RollRow[],payload:RollPayload,now:number){
  const roll=validateRoll(payload),existing=rows.find(r=>r.eventId===roll.eventId);
  if(existing){
    if(existing.label!==roll.label||existing.expression!==roll.expression||existing.detail!==roll.detail||existing.total!==roll.total)throw Error("ROLL_ID_CONFLICT");
    return {status:"duplicate" as const,rows};
  }
  if(rows.filter(r=>r.createdAt>now-60000).length>=MAX_PER_MINUTE)return {status:"rate_limited" as const,rows};
  return {status:"sent" as const,rows:[{...roll,createdAt:now},...rows].slice(0,MAX_FEED_ROWS)};
}
