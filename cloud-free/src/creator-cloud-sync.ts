import {validateCharacterJson,cloudModeIdentity} from "../convex/lib/characterPayload";
import {characterStorageKey,importCloudSaveToLocal,readLocalRaw,ROSTER_KEY,type RosterStorage} from "./local-roster";
import {LEGACY_CURRENT_CHARACTER_KEY} from "./vault-actions";

// Thin adapter to existing Convex owner-scoped upload/read APIs; no new server store.
export type CloudRecord={_id:string;ownerId:string;characterId:string;originalJson:string;revision:number};
export type CloudApi={
  list:()=>Promise<{_id:string;characterId:string;revision:number}[]>;
  read:(id:string)=>Promise<CloudRecord>;
  upload:(args:{originalJson:string;expectedRevision:number|null;expectedOwnerId:string})=>Promise<{id:string;revision:number}>;
  remove:(id:string,expectedRevision:number)=>Promise<void>;
};
type Baseline={ownerId:string;revision:number;digest:string;digestVersion?:2};
const key=(id:string)=>"dnd5r:convex-sync:"+id;
function getBinding(storage:RosterStorage,id:string):{ownerId:string;baseline?:Baseline;pendingFirst?:true;firstUploadAttempted?:true}|null{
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
/** Owner ruling (2026-12-24): every native character syncs — no mode is
 * excluded. Eligibility is exactly "the canonical Save contract accepts
 * these bytes": v9–v12, core, Life (v11), House P0 (v12, including the
 * double-ordered method and house-feat saves) and WoW alike.
 * Data integrity is NOT relaxed: validateCharacterJson still enforces
 * version/ruleset consistency (House P0 only on v12, v11/v12 are 2024-only,
 * a House profile combined with a WoW identity fails closed, size and ID
 * rules unchanged). Changing a stored character's rules mode under the
 * same character ID stays blocked by assertNativeModeCompatible below and
 * by the server's assertCloudSaveModeUpdateAllowed; WoW campaign
 * authorization is likewise still verified server-side on every upload. */
export function isNativeCloudSyncEligible(raw:string):boolean{
  try{validateCharacterJson(raw);return true;}catch{return false;}
}
function requireCloudEligible(raw:string){
  if(!isNativeCloudSyncEligible(raw))throw Error("LOCAL_ONLY_MODE_CLOUD_DISABLED");
}
const ABILITY_KEYS=["str","dex","con","int","wis","cha"];
/** Upload guard (2026-12-27 incident): a Save that has a class but whose
 * abilities were never finally confirmed — values missing, or the
 * confirmation flag absent — must not be silently uploaded as if it were a
 * complete character. The check runs only at the point of an actual upload:
 * clean no-op syncs and cloud downloads (resume fast-forward, fresh-device
 * read) are unaffected, so a device holding the incomplete copy can still
 * receive a fixed copy from the cloud. A Save with no class yet carries no
 * ability block to confirm and keeps the previous behavior. */
export function saveAbilitiesReadyForUpload(raw:string):boolean{
  let save:Record<string,unknown>;
  try{save=JSON.parse(raw) as Record<string,unknown>;}catch{return false;}
  if(!save||typeof save!=="object"||Array.isArray(save))return false;
  if(save.cls==null)return true;
  const base=save.base;
  if(!base||typeof base!=="object"||Array.isArray(base))return false;
  const values=base as Record<string,unknown>;
  if(ABILITY_KEYS.some(k=>typeof values[k]!=="number"||!Number.isFinite(values[k] as number)))return false;
  return save.abilitiesConfirmed===true;
}
export function requireAbilitiesReadyForUpload(raw:string){
  if(!saveAbilitiesReadyForUpload(raw))throw Error("ABILITIES_NOT_CONFIRMED");
}
/** A first local persistence during a verified authenticated creation/copy or
 * explicit JSON import reserves this id for that owner, not a cloud revision.
 * The ordinary CAS/readback path alone acknowledges a cloud copy. */
export function reserveFirstCloudSave(storage:RosterStorage,id:string,ownerId:string,isCurrent:()=>boolean):boolean{
  assertCurrent(isCurrent);assertOwner(storage,id,ownerId);
  const existing=getBinding(storage,id);
  if(existing)return existing.ownerId===ownerId&&existing.pendingFirst===true&&!existing.baseline;
  const raw=readLocalRaw(storage,id);
  if(!firstCloudSaveEligible(raw))return false;
  if(!rosterIds(storage).includes(id))throw Error("LOCAL_CHARACTER_NOT_FOUND");
  assertCurrent(isCurrent);
  if(storage.getItem(key(id))!==null)throw Error("LOCAL_REVISION_CONFLICT");
  storage.setItem(key(id),JSON.stringify({ownerId,pendingFirst:true}));
  return true;
}
function firstCloudSaveEligible(raw:string):boolean{
  try{
    const canonical=validateCharacterJson(raw),save=JSON.parse(raw);
    return canonical.ruleset==="2024"&&!save.dlcId&&!save.wowClassId&&!save.wowSpecializationId&&!save.wowProvider&&!save.spChoices?.wowOriginId;
  }catch{return false;}
}
export function firstCloudSaveStatus(storage:RosterStorage,id:string,ownerId:string):"draft"|"ready"|null{
  try{
    const b=getBinding(storage,id);if(!b||b.ownerId!==ownerId||b.baseline||b.pendingFirst!==true)return null;
    const raw=readLocalRaw(storage,id);
    if(!firstCloudSaveEligible(raw))return null;
    return JSON.parse(raw).cls&&saveAbilitiesReadyForUpload(raw)?"ready":"draft";
  }catch{return null;}
}
/** A rules-mode change (core/Life/House/WoW/legacy-house) must use a new
 * character ID/copy, never mutate the stored Cloud row in place — the same
 * rule the server enforces with CLOUD_MODE_CHANGE_REQUIRES_COPY. */
function assertNativeModeCompatible(localRaw:string,remoteRaw:string){
  if(cloudModeIdentity(localRaw)!==cloudModeIdentity(remoteRaw))
    throw Error("CLOUD_MODE_CHANGE_REQUIRES_COPY");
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
    // An existing Cloud row must never be overwritten across rules modes by
    // a tab holding a different-mode local Save of the same character ID.
    requireCloudEligible(remote.originalJson);
    if(remote.revision<rows[0].revision||(baseline&&remote.revision<baseline.revision))throw Error("CLOUD_STALE_READ");
    if(await saveDigest(remote.originalJson)===digest)return remember(storage,ownerId,id,remote,isCurrent);
    assertNativeModeCompatible(raw,remote.originalJson);
    if(!baseline||baseline.revision!==remote.revision)throw Error("REVISION_CONFLICT");
    if(!await matchesBaseline(remote.originalJson,baseline))throw Error("CLOUD_BASELINE_MISMATCH");
  }else if(baseline)throw Error("REVISION_CONFLICT");
  assertCurrent(isCurrent);
  requireAbilitiesReadyForUpload(raw);
  if(binding?.pendingFirst===true&&!baseline){
    const latest=getBinding(storage,id);
    if(!latest||latest.ownerId!==ownerId||latest.pendingFirst!==true||latest.baseline)throw Error("LOCAL_FIRST_SAVE_CANCELLED");
    if(storage.getItem(characterStorageKey(id))!==raw)throw Error("LOCAL_SAVE_CHANGED");
    // Mark before transport: a lost response does not prove the upload failed.
    // A role which was once ready and then unlocked back to a draft may have
    // reached the server, so retain recovery data until a verified readback.
    storage.setItem(key(id),JSON.stringify({...latest,firstUploadAttempted:true}));
  }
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
  // A mode-diverged remote (or local) must surface as a mode change, not as
  // a digest mystery: modes never merge under one character ID.
  assertNativeModeCompatible(local,remote.originalJson);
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
  // Remote records must still be valid native Saves; corrupt or foreign
  // payloads cannot import or bind into the local roster.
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

/* ------------------------------------------------------------------ */
/* Batch B (cloud-unique): debounce gate, conflict resolution, offline */
/* queue drain, and one-time import. All paths stay fail-closed and    */
/* reuse the same CAS + readback rules as the manual sync above.       */
/* ------------------------------------------------------------------ */

/** Autosave debounce: bytes must be stable for delayMs before an upload is
 * allowed, so rapid edits merge into a single CAS upload of the latest bytes. */
export function createAutosaveDebounceGate(delayMs=1500){
  let pending:{id:string;raw:string;since:number}|null=null;
  return {
    observe(id:string,raw:string,now:number):boolean{
      if(!pending||pending.id!==id||pending.raw!==raw){pending={id,raw,since:now};return false;}
      return now-pending.since>=delayMs;
    },
    clear(){pending=null;},
  };
}

/** Deliberate overwrite, only after the user confirms twice in the UI: upload
 * the local bytes against the *current* cloud revision, then verify readback. */
export async function forceOverwriteCloudFromLocal(storage:RosterStorage,api:CloudApi,ownerId:string,id:string,isCurrent:()=>boolean){
  assertCurrent(isCurrent);assertOwner(storage,id,ownerId);
  const raw=readLocalRaw(storage,id);
  requireCloudEligible(raw);
  const rows=(await api.list()).filter(x=>x.characterId===id);
  assertCurrent(isCurrent);
  if(rows.length!==1)throw Error("REVISION_CONFLICT");
  const remote=await api.read(rows[0]._id);
  assertCurrent(isCurrent);checkRecord(remote,ownerId,id);
  requireCloudEligible(remote.originalJson);
  if(remote.revision<rows[0].revision)throw Error("CLOUD_STALE_READ");
  // Even a deliberate, user-confirmed overwrite may not cross rules modes.
  assertNativeModeCompatible(raw,remote.originalJson);
  requireAbilitiesReadyForUpload(raw);
  const saved=await api.upload({originalJson:raw,expectedRevision:remote.revision,expectedOwnerId:ownerId});
  assertCurrent(isCurrent);
  const readback=await api.read(saved.id);
  if(readback.revision!==saved.revision||readback.originalJson!==raw)throw Error("CLOUD_READBACK_MISMATCH");
  return remember(storage,ownerId,id,readback,isCurrent);
}

/** Deliberate local replacement, only after the user backed up the local copy
 * and confirmed in the UI: replace the local bytes with the cloud record and
 * rebind the baseline. Unlike readNativeCloudSave this intentionally skips
 * the dirty-local refusal; every other identity/eligibility check applies. */
export async function forceReplaceLocalWithCloud(storage:RosterStorage,api:CloudApi,ownerId:string,recordId:string,isCurrent:()=>boolean){
  assertCurrent(isCurrent);
  const remote=await api.read(recordId);
  assertCurrent(isCurrent);
  requireCloudEligible(remote.originalJson);
  const id=remote.characterId;checkRecord(remote,ownerId,id);assertOwner(storage,id,ownerId);
  const old=getBinding(storage,id)?.baseline;
  if(old&&old.revision>remote.revision)throw Error("CLOUD_STALE_READ");
  const remoteDigest=await saveDigest(remote.originalJson);
  assertCurrent(isCurrent);assertOwner(storage,id,ownerId);
  const rkey=characterStorageKey(id);
  const raw=storage.getItem(rkey);
  const before=storage.getItem(ROSTER_KEY);
  if(raw!==null&&raw!==remote.originalJson){
    const rows=JSON.parse(before??"[]");
    if(!Array.isArray(rows)||rows.filter(x=>x?.id===id).length!==1)throw Error("LOCAL_REVISION_CONFLICT");
    const shadow=new Map<string,string>();
    const adapter:RosterStorage={getItem:k=>shadow.get(k)??null,setItem:(k,v)=>{shadow.set(k,v)},removeItem:k=>{shadow.delete(k)}};
    importCloudSaveToLocal(adapter,remote.originalJson);
    const replacement=JSON.parse(adapter.getItem(ROSTER_KEY)??"[]")[0];
    storage.setItem(rkey,remote.originalJson);
    try{storage.setItem(ROSTER_KEY,JSON.stringify(rows.map(x=>x?.id===id?replacement:x)));}
    catch(e){if(storage.getItem(rkey)===remote.originalJson)storage.setItem(rkey,raw);throw e;}
  }else{
    const result=importCloudSaveToLocal(storage,remote.originalJson);
    if(result.status==="conflict")throw Error("LOCAL_REVISION_CONFLICT");
  }
  assertCurrent(isCurrent);
  rememberDigest(storage,ownerId,id,remote,remoteDigest,isCurrent);
  storage.setItem(LEGACY_CURRENT_CHARACTER_KEY,id);
  if(readLocalRaw(storage,id)!==remote.originalJson)throw Error("LOCAL_READBACK_FAILED");
  return remote;
}

function rosterIds(storage:RosterStorage):string[]{
  try{
    const rows=JSON.parse(storage.getItem(ROSTER_KEY)??"[]");
    if(!Array.isArray(rows))return [];
    return [...new Set(rows.map(x=>x?.id).filter((x):x is string=>typeof x==="string"))];
  }catch{return [];}
}

/** Bound characters whose local bytes differ from the acknowledged baseline:
 * the offline/draft queue. Detection is local-only (digest compare). */
export async function listPendingSyncCharacters(storage:RosterStorage,ownerId:string,firstOnly=false):Promise<string[]>{
  const pending:string[]=[];
  for(const id of rosterIds(storage)){
    try{
      const binding=getBinding(storage,id);
      if(!binding||binding.ownerId!==ownerId)continue;
      if(!binding.baseline){if(firstCloudSaveStatus(storage,id,ownerId)==="ready")pending.push(id);continue;}
      if(firstOnly)continue;
      const raw=storage.getItem(characterStorageKey(id));
      if(raw===null||!isNativeCloudSyncEligible(raw))continue;
      const dirty=!(await matchesBaseline(raw,binding.baseline));
      if(dirty)pending.push(id);
    }catch{/* A corrupt binding or save stays untouched and out of the queue. */}
  }
  return pending;
}

export type PendingSyncResult={id:string;status:"synced"|"conflict"|"failed";revision?:number;error?:string};
/** Replay the offline queue in order. Each entry re-reads the cloud revision
 * through syncNativeSave's CAS; a conflict keeps the local bytes queued for
 * the next drain and is reported, never silently overwritten or dropped. */
export async function drainPendingSyncQueue(storage:RosterStorage,api:CloudApi,ownerId:string,isCurrent:()=>boolean,excludeId?:string,firstOnly=false,blockedIds?:ReadonlySet<string>):Promise<PendingSyncResult[]>{
  const results:PendingSyncResult[]=[];
  for(const id of await listPendingSyncCharacters(storage,ownerId,firstOnly)){
    if(id===excludeId||blockedIds?.has(id))continue;
    if(!isCurrent())break;
    try{
      const record=await syncNativeSave(storage,api,ownerId,id,isCurrent);
      results.push({id,status:"synced",revision:record.revision});
    }catch(e){
      const m=String(e);
      results.push({id,status:m.includes("CONFLICT")?"conflict":"failed",error:m});
    }
  }
  return results;
}

export type ImportCharResult={id:string;status:"imported"|"already-synced"|"failed";revision?:number;error?:string};
/** One-time import: upload each character through the CAS + readback path.
 * Per-character results are reported; a failure never touches other saves. */
export async function importLocalCharactersToCloud(storage:RosterStorage,api:CloudApi,ownerId:string,ids:string[],isCurrent:()=>boolean){
  const results:ImportCharResult[]=[];
  for(const id of ids){
    try{
      if(!isCurrent())throw Error("ACCOUNT_CHANGED");
      const before=getBinding(storage,id)?.baseline;
      const record=await syncNativeSave(storage,api,ownerId,id,isCurrent);
      results.push({id,status:before&&before.revision===record.revision?"already-synced":"imported",revision:record.revision});
    }catch(e){results.push({id,status:"failed",error:String(e)});}
  }
  return {results,allOk:results.every(r=>r.status!=="failed")};
}

/** Unified delete for the merged character library: remove the cloud row
 * first (CAS on the listed revision), then clear the local cache copies
 * (character payload, sync binding, roster row) with the same all-or-nothing
 * rollback as the verified-import clear. Deleting the cloud row first means
 * a failed local clear can never resurrect a character the cloud still owns;
 * the binding is removed with the cache so no later sync tick can re-upload
 * the deleted character from this device. */
export async function deleteCloudCharacter(storage:RosterStorage,api:CloudApi,ownerId:string,recordId:string,characterId:string,isCurrent:()=>boolean){
  assertCurrent(isCurrent);assertOwner(storage,characterId,ownerId);
  const rows=(await api.list()).filter(x=>x.characterId===characterId);
  assertCurrent(isCurrent);
  if(rows.length>1)throw Error("CLOUD_IDENTITY_MISMATCH");
  const row=rows.find(x=>x._id===recordId);
  if(!row)throw Error("CLOUD_RECORD_NOT_FOUND");
  await api.remove(recordId,row.revision);
  assertCurrent(isCurrent);
  clearVerifiedLocalCopies(storage,[characterId]);
}

/** Remove the local formal copies of characters whose cloud import has been
 * verified. All-or-nothing: any storage failure rolls every key back. The
 * caller must only pass ids that importLocalCharactersToCloud verified, and
 * must exclude the character currently open in the editor (its local copy is
 * the live working cache managed by the sync binding). */
export function clearVerifiedLocalCopies(storage:RosterStorage,ids:string[]):void{
  if(!ids.length)return;
  const idSet=new Set(ids);
  const rosterRaw=storage.getItem(ROSTER_KEY);
  let rows:unknown;
  try{rows=JSON.parse(rosterRaw??"[]");}catch{throw Error("ROSTER_CORRUPT");}
  if(!Array.isArray(rows))throw Error("ROSTER_CORRUPT");
  const snapshot=ids.map(id=>({id,char:storage.getItem(characterStorageKey(id)),binding:storage.getItem(key(id))}));
  const legacy=storage.getItem(LEGACY_CURRENT_CHARACTER_KEY);
  try{
    for(const id of ids){storage.removeItem(characterStorageKey(id));storage.removeItem(key(id));}
    storage.setItem(ROSTER_KEY,JSON.stringify(rows.filter(x=>{const rid=(x as {id?:unknown}|null)?.id;return !(typeof rid==="string"&&idSet.has(rid));})));
    if(legacy&&idSet.has(legacy))storage.removeItem(LEGACY_CURRENT_CHARACTER_KEY);
  }catch(e){
    for(const s of snapshot){
      if(s.char===null)storage.removeItem(characterStorageKey(s.id));else storage.setItem(characterStorageKey(s.id),s.char);
      if(s.binding===null)storage.removeItem(key(s.id));else storage.setItem(key(s.id),s.binding);
    }
    try{
      if(rosterRaw===null)storage.removeItem(ROSTER_KEY);else storage.setItem(ROSTER_KEY,rosterRaw);
      if(legacy!==null)storage.setItem(LEGACY_CURRENT_CHARACTER_KEY,legacy);
    }catch{/* Double fault: character payloads are already restored above. */}
    throw e;
  }
}

export type CloudImportBlockReason="size"|"save_invalid"|"id_mismatch"|"binding_invalid"|"other_account"|"cloud_record_missing"|"binding_incomplete";
export function localCloudImportBlockReason(storage:RosterStorage,id:string,ownerId:string,cloudIds:ReadonlySet<string>):CloudImportBlockReason|null{
  if(!ownerId||cloudIds.has(id))return null;
  try{
    const raw=storage.getItem(characterStorageKey(id));
    if(raw===null)return "save_invalid";
    let canonical;
    try{canonical=validateCharacterJson(raw);}catch(e){
      return e instanceof Error&&e.message==="CHARACTER_TOO_LARGE"?"size":"save_invalid";
    }
    if(canonical.characterId!==id)return "id_mismatch";
    if(!firstCloudSaveEligible(raw))return null; // only native 2024 in this repair
    let binding;
    try{binding=getBinding(storage,id);}catch{return "binding_invalid";}
    if(!binding)return null;
    if(binding.ownerId!==ownerId)return "other_account";
    if(binding.baseline)return "cloud_record_missing";
    if(firstCloudSaveStatus(storage,id,ownerId))return null; // pending/draft status already projected
    return "binding_incomplete";
  }catch{return "save_invalid";}
}
export function listLocalCloudImportBlockReasons(storage:RosterStorage,ownerId:string,cloudIds:ReadonlySet<string>):{characterId:string;reason:CloudImportBlockReason}[]{
  return rosterIds(storage).flatMap(characterId=>{
    const reason=localCloudImportBlockReason(storage,characterId,ownerId,cloudIds);
    return reason?[{characterId,reason}]:[];
  });
}

/** Expose the existing upload guard without relaxing it or mutating a Save. */
export function listLocalCloudAbilityConfirmationIds(storage:RosterStorage,ownerId:string,cloudIds:ReadonlySet<string>):string[]{
  if(!ownerId)return [];
  return rosterIds(storage).filter(id=>{
    if(cloudIds.has(id))return false;
    try{
      const raw=readLocalRaw(storage,id);
      return firstCloudSaveEligible(raw)&&canUseLocalCharacter(storage,id,ownerId)&&!saveAbilitiesReadyForUpload(raw);
    }catch{return false;}
  });
}
