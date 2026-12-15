import {validateCharacterJson,cloudModeIdentity} from "../convex/lib/characterPayload";
import {characterStorageKey,importCloudSaveToLocal,readLocalRaw,ROSTER_KEY,type RosterStorage} from "./local-roster";
import {LEGACY_CURRENT_CHARACTER_KEY} from "./vault-actions";

// Thin adapter to existing Convex owner-scoped upload/read APIs; no new server store.
export type CloudRecord={_id:string;ownerId:string;characterId:string;originalJson:string;revision:number};
export type CloudApi={
  list:()=>Promise<{_id:string;characterId:string;revision:number}[]>;
  read:(id:string)=>Promise<CloudRecord>;
  upload:(args:{originalJson:string;expectedRevision:number|null;expectedOwnerId:string})=>Promise<{id:string;revision:number}>;
};
type Baseline={ownerId:string;revision:number;digest:string;digestVersion?:2};
const key=(id:string)=>"dnd5r:convex-sync:"+id;
function getBinding(storage:RosterStorage,id:string):{ownerId:string;baseline?:Baseline}|null{
  const raw=storage.getItem(key(id));
  if(raw===null)return null;
  const val=JSON.parse(raw);
  if(!val||typeof val.ownerId!=="string"||!val.ownerId)throw Error("LOCAL_BINDING_INVALID");
  if(val.baseline&&(val.baseline.ownerId!==val.ownerId||!Number.isInteger(val.baseline.revision)||val.baseline.revision<1||!(/^[0-9a-f]{64}$/).test(val.baseline.digest)||(val.baseline.digestVersion!==undefined&&val.baseline.digestVersion!==2)))throw Error("LOCAL_BINDING_INVALID");
  return val;
}
export function boundOwner(storage:RosterStorage,id:string){return getBinding(storage,id)?.ownerId??null;}
export function canUseLocalCharacter(storage:RosterStorage,id:string,ownerId:string){
  try{const bound=boundOwner(storage,id);return !!ownerId&&(bound===null||bound===ownerId);}
  catch{return false;}
}
function assertOwner(storage:RosterStorage,id:string,ownerId:string){
  const old=boundOwner(storage,id);if(old!==null&&old!==ownerId)throw Error("LOCAL_ACCOUNT_MISMATCH");
}
function assertCurrent(isCurrent:()=>boolean){if(!isCurrent())throw Error("ACCOUNT_CHANGED");}
// Object key ordering can change when the native creator restores its Save.
 // It is not a player edit. Preserve array order and every semantic field.
function stableJson(value:any):string{
  if(Array.isArray(value))return "["+value.map(stableJson).join(",")+"]";
  if(value!==null&&typeof value==="object")return "{"+Object.keys(value).sort().map(k=>JSON.stringify(k)+":"+stableJson(value[k])).join(",")+"}";
  return JSON.stringify(value);
}
async function digestText(text:string){
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(text))),x=>x.toString(16).padStart(2,"0")).join("");
}
export async function saveDigest(raw:string){
  validateCharacterJson(raw);const x=JSON.parse(raw);delete x.ts;
  return digestText(stableJson(x));
}
async function matchesBaseline(raw:string,baseline:Baseline){
  if(baseline.digestVersion===2)return await saveDigest(raw)===baseline.digest;
  // Existing persisted bindings use insertion-order JSON hashes. Migrate only
  // when that prior baseline can be proved; never silently reset a dirty save.
  validateCharacterJson(raw);const x=JSON.parse(raw);delete x.ts;
  return await digestText(JSON.stringify(x))===baseline.digest;
}
function checkRecord(row:CloudRecord,ownerId:string,id:string){
  if(row.ownerId!==ownerId||row.characterId!==id||validateCharacterJson(row.originalJson).characterId!==id||
    !Number.isInteger(row.revision)||row.revision<1)throw Error("CLOUD_IDENTITY_MISMATCH");
}
function rememberDigest(storage:RosterStorage,ownerId:string,id:string,row:CloudRecord,digest:string,isCurrent:()=>boolean){
  checkRecord(row,ownerId,id);
  assertCurrent(isCurrent);assertOwner(storage,id,ownerId);
  const old=getBinding(storage,id)?.baseline;
  if(old&&old.revision>row.revision)throw Error("CLOUD_STALE_READ");
  storage.setItem(key(id),JSON.stringify({ownerId,baseline:{ownerId,revision:row.revision,digest,digestVersion:2}}));
  return row;
}
async function remember(storage:RosterStorage,ownerId:string,id:string,row:CloudRecord,isCurrent:()=>boolean){
  checkRecord(row,ownerId,id);
  return rememberDigest(storage,ownerId,id,row,await saveDigest(row.originalJson),isCurrent);
}
/** Until the original Production Cloud release gate clears, new modes remain local-only.
 * This intentionally does NOT change the validated Save schema or 2014/2024 v9/v10 CAS.
 * Any private WoW identity/lineage must not leave this device through Cloud Sync.
 */
export function isNativeCloudSyncEligible(raw:string):boolean{
  try{
    const c=validateCharacterJson(raw);
    if(c.saveVersion!==9&&c.saveVersion!==10)return false;
    const save=JSON.parse(raw) as Record<string,unknown>;
    const choices=save.spChoices;
    const origin=choices&&typeof choices==="object"&&!Array.isArray(choices)?choices as Record<string,unknown>:null;
    const asi=save.asi&&typeof save.asi==="object"&&!Array.isArray(save.asi)?save.asi as Record<string,unknown>:{};
    if(Object.values(asi).some(v=>v&&typeof v==="object"&&!Array.isArray(v)&&(v as Record<string,unknown>).houseFeatMode==="house-2024-life-no-ability-increase"))return false;
    return cloudModeIdentity(raw)===c.ruleset+":core"&&save.method!=="double-ordered"&&save.houseP0==null&&save.houseBoonLifeNoAsi!==true&&
      save.dlcId==null&&save.wowClassId==null&&save.wowSpecializationId==null&&save.wowProvider==null&&
      origin?.wowOriginId==null&&origin?.wowOriginFactionId==null;
  }catch{return false;}
}
function requireCloudEligible(raw:string){
  if(!isNativeCloudSyncEligible(raw))throw Error("LOCAL_ONLY_MODE_CLOUD_DISABLED");
}
/** One explicit opt-in, followed by CAS updates using acknowledged revisions. */
export async function syncNativeSave(storage:RosterStorage,api:CloudApi,ownerId:string,id:string,isCurrent:()=>boolean){
  assertCurrent(isCurrent);assertOwner(storage,id,ownerId);
  const raw=readLocalRaw(storage,id);
  // Fail closed before binding or even a read-only list() request.
  requireCloudEligible(raw);
  const binding=getBinding(storage,id);
  const baseline=binding?.baseline;
  const digest=await saveDigest(raw);
  assertCurrent(isCurrent);assertOwner(storage,id,ownerId);
  const rows=(await api.list()).filter(x=>x.characterId===id);
  assertCurrent(isCurrent);
  if(rows.length>1)throw Error("CLOUD_IDENTITY_MISMATCH");
  if(rows.length){
    const remote=await api.read(rows[0]._id);
    assertCurrent(isCurrent);checkRecord(remote,ownerId,id);
    // An existing later-mode Cloud row must never be downgraded by an old v10 tab.
    requireCloudEligible(remote.originalJson);
    if(remote.revision<rows[0].revision||(baseline&&remote.revision<baseline.revision))throw Error("CLOUD_STALE_READ");
    if(await saveDigest(remote.originalJson)===digest)return remember(storage,ownerId,id,remote,isCurrent);
    if(!baseline||baseline.revision!==remote.revision)throw Error("REVISION_CONFLICT");
    if(!await matchesBaseline(remote.originalJson,baseline))throw Error("CLOUD_BASELINE_MISMATCH");
  }else if(baseline)throw Error("REVISION_CONFLICT");
  assertCurrent(isCurrent);
  const saved=await api.upload({originalJson:raw,expectedRevision:baseline?.revision??null,expectedOwnerId:ownerId});
  assertCurrent(isCurrent);
  // Read back the server-owned row; do not treat an upload result as proof of bytes.
  const remote=await api.read(saved.id);
  if(remote.revision!==saved.revision||remote.originalJson!==raw)throw Error("CLOUD_READBACK_MISMATCH");
  return remember(storage,ownerId,id,remote,isCurrent);
}
/** Resume a previously opted-in session: clean stale copies may fast-forward, dirty copies must not be replaced. */
export async function resumeNativeCloudSave(storage:RosterStorage,api:CloudApi,ownerId:string,id:string,isCurrent:()=>boolean,beforeReplace?:()=>void){
  assertCurrent(isCurrent);assertOwner(storage,id,ownerId);
  const local=readLocalRaw(storage,id);
  // Also guards F5 session resume and automatic 1.2-second sync ticks.
  requireCloudEligible(local);
  const baseline=getBinding(storage,id)?.baseline;
  if(!baseline)return {record:await syncNativeSave(storage,api,ownerId,id,isCurrent),refreshed:false};
  const rows=(await api.list()).filter(x=>x.characterId===id);
  assertCurrent(isCurrent);
  if(rows.length!==1)throw Error("REVISION_CONFLICT");
  const remote=await api.read(rows[0]._id);
  assertCurrent(isCurrent);checkRecord(remote,ownerId,id);assertOwner(storage,id,ownerId);
  requireCloudEligible(remote.originalJson);
  if(remote.revision<rows[0].revision||remote.revision<baseline.revision)throw Error("CLOUD_STALE_READ");
  const remoteDigest=await saveDigest(remote.originalJson);
  const localDigest=await saveDigest(local);
  assertCurrent(isCurrent);
  if(remote.revision>baseline.revision){
    if(localDigest!==remoteDigest&&!await matchesBaseline(local,baseline))throw Error("LOCAL_REVISION_CONFLICT");
    const record=await readNativeCloudSave(storage,api,ownerId,rows[0]._id,isCurrent,beforeReplace);
    return {record,refreshed:localDigest!==remoteDigest};
  }
  // An unchanged revision must not conceal changed server bytes or a rollback.
  if(!await matchesBaseline(remote.originalJson,baseline))throw Error("CLOUD_BASELINE_MISMATCH");
  return {record:await syncNativeSave(storage,api,ownerId,id,isCurrent),refreshed:false};
}
/** Explicit fresh-device read or fast-forward of a proven clean local Save. */
export async function readNativeCloudSave(storage:RosterStorage,api:CloudApi,ownerId:string,recordId:string,isCurrent:()=>boolean,beforeReplace?:()=>void){
  assertCurrent(isCurrent);
  const remote=await api.read(recordId);
  assertCurrent(isCurrent);
  // Remote records cannot silently import a future/private mode into the original Cloud path.
  requireCloudEligible(remote.originalJson);
  const id=remote.characterId;checkRecord(remote,ownerId,id);assertOwner(storage,id,ownerId);
  const bindingBefore=storage.getItem(key(id));
  const old=getBinding(storage,id)?.baseline;
  if(old&&old.revision>remote.revision)throw Error("CLOUD_STALE_READ");
  const remoteDigest=await saveDigest(remote.originalJson);
  assertCurrent(isCurrent);assertOwner(storage,id,ownerId);
  if(storage.getItem(key(id))!==bindingBefore)throw Error("LOCAL_REVISION_CONFLICT");
  const verifyBeforeReplace=()=>{
    assertCurrent(isCurrent);assertOwner(storage,id,ownerId);
    if(storage.getItem(key(id))!==bindingBefore)throw Error("LOCAL_REVISION_CONFLICT");
    beforeReplace?.();
  };
  const raw=storage.getItem(characterStorageKey(id));
  const rkey=characterStorageKey(id);
  const before=storage.getItem(ROSTER_KEY);
  if(raw!==null&&raw!==remote.originalJson){
    const same=await saveDigest(raw)===remoteDigest;
    if(!same&&(!old||old.revision>=remote.revision||!await matchesBaseline(raw,old)))throw Error("LOCAL_REVISION_CONFLICT");
    assertCurrent(isCurrent);assertOwner(storage,id,ownerId);
    const rows=JSON.parse(before??"[]");
    if(!Array.isArray(rows)||rows.filter(x=>x?.id===id).length!==1)throw Error("LOCAL_REVISION_CONFLICT");
    // Reuse the canonical roster adapter's safe projection (including escaping).
    const shadow=new Map<string,string>();
    const adapter:RosterStorage={getItem:k=>shadow.get(k)??null,setItem:(k,v)=>{shadow.set(k,v)},removeItem:k=>{shadow.delete(k)}};
    importCloudSaveToLocal(adapter,remote.originalJson);
    const replacement=JSON.parse(adapter.getItem(ROSTER_KEY)??"[]")[0];
    verifyBeforeReplace();
    if(storage.getItem(rkey)!==raw||storage.getItem(ROSTER_KEY)!==before)throw Error("LOCAL_REVISION_CONFLICT");
    // Only remember() binds after the entire import and verified readback succeed.
    storage.setItem(rkey,remote.originalJson);
    try{storage.setItem(ROSTER_KEY,JSON.stringify(rows.map(x=>x?.id===id?replacement:x)));}
    catch(e){if(storage.getItem(rkey)===remote.originalJson)storage.setItem(rkey,raw);throw e;}
  }else{
    // Only remember() binds after the entire import and verified readback succeed.
    verifyBeforeReplace();
    if(storage.getItem(rkey)!==raw||storage.getItem(ROSTER_KEY)!==before)throw Error("LOCAL_REVISION_CONFLICT");
    const result=importCloudSaveToLocal(storage,remote.originalJson);
    if(result.status==="conflict")throw Error("LOCAL_REVISION_CONFLICT");
  }
  assertCurrent(isCurrent);
  // The digest and all asynchronous work precede the replacement: no gap for an
  // in-memory edit between cache replacement and acknowledging the new baseline.
  rememberDigest(storage,ownerId,id,remote,remoteDigest,isCurrent);
  storage.setItem(LEGACY_CURRENT_CHARACTER_KEY,id);
  if(readLocalRaw(storage,id)!==remote.originalJson)throw Error("LOCAL_READBACK_FAILED");
  return remote;
}
