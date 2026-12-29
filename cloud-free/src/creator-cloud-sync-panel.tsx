import {useEffect,useMemo,useRef,useState} from "react";
import {useConvex,useConvexAuth,useQuery} from "convex/react";
import {anyApi} from "convex/server";
import {boundOwner,listLocalCloudImportBlockReasons,listLocalCloudAbilityConfirmationIds,type CloudImportBlockReason,firstCloudSaveStatus,reserveFirstCloudSave,createAutosaveDebounceGate,deleteCloudCharacter,drainPendingSyncQueue,forceOverwriteCloudFromLocal,forceReplaceLocalWithCloud,importLocalCharactersToCloud,isNativeCloudSyncEligible,readNativeCloudSave,resumeNativeCloudSave,saveDigest,syncNativeSave,type CloudApi,type CloudRecord} from "./creator-cloud-sync";
import {characterStorageKey,readLocalCharacters,type LocalCharacter} from "./local-roster";
import {LEGACY_CURRENT_CHARACTER_KEY,newCharacterCopyId,stageCloudCharacterForOpen} from "./vault-actions";
import {readWowCharacterScope} from "../convex/lib/wowCharacterScope";

type Meta={_id:string;characterId:string;ownerId:string;revision:number;displayName?:string;updatedAt?:number;ruleset?:string;summary?:{className:string;level:number}|null};
type Active={id:string;revision:number;raw:string};
const sessionKey="dnd5r:convex-sync-session";
export function rememberSyncSession(owner:string,id:string){sessionStorage.setItem(sessionKey,JSON.stringify({owner,id}));}
export function clearSyncSession(){try{sessionStorage.removeItem(sessionKey);}catch{/* No persistent resume. */}}
type SyncStatus="idle"|"active"|"attention";
type NativeSnapshot={id:string|null;content:string};

/* ------------------------------------------------------------------ */
/* Merged character library bridge: the creator's single roster panel  */
/* (index.html #rosterModal) renders ONE list — cloud characters plus   */
/* local-only characters — and calls these actions for the cloud side. */
/* The sync engine itself is unchanged; the panel only republishes its */
/* state and reuses activate/import/delete paths.                      */
/* ------------------------------------------------------------------ */
export type CloudRosterRow={recordId:string;characterId:string;revision:number;displayName:string;updatedAt:number;cls:string;level:number|null;ruleset:string};
export type CloudRosterSnapshot={authenticated:boolean;busy:boolean;rows:CloudRosterRow[];importCandidateIds:string[];pendingFirstIds?:string[];pendingDraftIds?:string[];importBlockedReasons?:{characterId:string;reason:CloudImportBlockReason}[];abilityConfirmationIds?:string[]};
export type CloudRosterActionResult={ok:boolean;message?:string};
export type CloudRosterBridge={
  version:1;
  getSnapshot:()=>CloudRosterSnapshot;
  refresh:()=>void;
  noteNativeSaved?:(id:string,first:boolean)=>void;
  canDeleteLocal?:(id:string)=>boolean;
  openCloud:(recordId:string)=>Promise<CloudRosterActionResult>;
  importOne:(characterId:string)=>Promise<CloudRosterActionResult>;
  downloadCloud:(recordId:string)=>Promise<CloudRosterActionResult>;
  deleteCloud:(recordId:string)=>Promise<CloudRosterActionResult>;
};
declare global{interface Window{__dnd5rCloudRosterBridge?:CloudRosterBridge}}
export const CLOUD_ROSTER_EVENT="dnd5r:cloud-roster-changed";
function publishRosterBridge(bridge:CloudRosterBridge|null){
  if(bridge)window.__dnd5rCloudRosterBridge=bridge;
  else if(window.__dnd5rCloudRosterBridge)delete window.__dnd5rCloudRosterBridge;
  window.dispatchEvent(new CustomEvent(CLOUD_ROSTER_EVENT));
}
const guestRosterResult:CloudRosterActionResult={ok:false,message:"請先登入。"};
function makeGuestRosterBridge():CloudRosterBridge{
  return {version:1,getSnapshot:()=>({authenticated:false,busy:false,rows:[],importCandidateIds:[]}),refresh:()=>{},
    openCloud:async()=>guestRosterResult,importOne:async()=>guestRosterResult,
    downloadCloud:async()=>guestRosterResult,deleteCloud:async()=>guestRosterResult};
}
// Internal near-full reference for the storage warning below. Never shown
// to the user (2026-12-26 copy ruling: no backend names, plan quotas or
// byte counts in player-facing UI; warn in plain words only when close).
const FREE_DB_STORAGE_BYTES=512*1024*1024;
export function CreatorCloudSyncEntry({rows,openNative,prepareNative,snapshotNative,resetNative,onSyncStatus,refreshVersion}:{rows:Meta[];openNative?:(id:string)=>void;prepareNative?:()=>void;snapshotNative?:()=>NativeSnapshot|null;resetNative?:()=>void;onSyncStatus?:(status:SyncStatus)=>void;refreshVersion?:number}){
  const auth=useConvexAuth();
  const id=useQuery(anyApi.users.myIdentity,auth.isAuthenticated?{}:"skip") as string|undefined;
  const owner=auth.isAuthenticated?id:undefined;
  const current=useRef(owner);
  current.current=owner;
  useEffect(()=>{if(!auth.isLoading&&!auth.isAuthenticated)clearSyncSession();},[auth.isLoading,auth.isAuthenticated]);
  // Logged out, the merged roster panel still needs a bridge so it can show
  // the local cache list with a login prompt instead of a dead panel.
  useEffect(()=>{
    if(owner)return;
    const guest=makeGuestRosterBridge();
    publishRosterBridge(guest);
    return ()=>{if(window.__dnd5rCloudRosterBridge===guest)publishRosterBridge(null);};
  },[owner]);
  return owner?<CreatorCloudSyncPanel key={owner} owner={owner} rows={rows.filter(r=>r.ownerId===owner)} isOwner={()=>current.current===owner} openNative={openNative} prepareNative={prepareNative} snapshotNative={snapshotNative} resetNative={resetNative} onSyncStatus={onSyncStatus} refreshVersion={refreshVersion}/>:null;
}
export function CreatorCloudSyncPanel({owner,rows,isOwner,openNative,prepareNative,snapshotNative,resetNative,onSyncStatus,refreshVersion}:{owner:string;rows:Meta[];isOwner:()=>boolean;openNative?:(id:string)=>void;prepareNative?:()=>void;snapshotNative?:()=>NativeSnapshot|null;resetNative?:()=>void;onSyncStatus?:(status:SyncStatus)=>void;refreshVersion?:number}){
  const client=useConvex();
  const [local,setLocal]=useState<LocalCharacter[]>([]);
  const [active,setActive]=useState<Active|null>(null);
  const [notice,setNotice]=useState("");
  const [busy,setBusy]=useState(false);
  const live=useRef(false),run=useRef(false),binding=useRef<Active|null>(null);
  const latestRows=useRef(rows);latestRows.current=rows;
  const paused=useRef(false),tickRef=useRef<()=>void>(()=>{});
  const debounceGate=useRef(createAutosaveDebounceGate(1500));
  const refusedFirst=useRef(new Set<string>());
  const draining=useRef(false),attemptId=useRef<string|null>(null);
  const [conflictId,setConflictId]=useState<string|null>(null);
  // Fetched imperatively (not useQuery) so a not-yet-deployed backend function
  // can never crash the panel: any failure simply hides the usage line.
  const [usage,setUsage]=useState<{characterCount:number;totalBytes:number;latestUpdatedAt:number}|null>(null);
  const retryAt=useRef(0);
  const [networkPending,setNetworkPending]=useState(false);
  const deferNetwork=()=>{
    retryAt.current=Date.now()+3000;
    setNetworkPending(true);
  };
  const networkError=(e:unknown)=>e instanceof TypeError&&/^(failed to fetch|networkerror when attempting to fetch resource\.?|load failed|network request failed)$/i.test(e.message);

  const activeEditor=()=>!!openNative&&!!document.activeElement?.matches("main input:not([type=button]):not([type=checkbox]):not([type=radio]),main textarea,main select,main [contenteditable=true]");
  const refreshGuard=(id:string,flush:boolean)=>{
    if(!snapshotNative)return undefined;
    const initial=snapshotNative();
    if(!initial||initial.id!==id)throw Error("LOCAL_REVISION_CONFLICT");
    if(flush)prepareNative?.();
    const captured=snapshotNative();
    if(!captured||captured.id!==id)throw Error("LOCAL_REVISION_CONFLICT");
    return ()=>{
      const latest=snapshotNative();
      if(!latest||latest.id!==id||latest.content!==captured.content||activeEditor())throw Error("LOCAL_REVISION_CONFLICT");
    };
  };
  const current=()=>live.current&&isOwner();
  const api:CloudApi={
    list:async()=>await client.query(anyApi.characters.listMine,{}) as Meta[],
    read:async id=>await client.query(anyApi.characters.getMineForDownload,{id}) as CloudRecord,
    upload:async args=>await client.mutation(anyApi.characters.upload,args) as {id:string;revision:number},
    remove:async(id,expectedRevision)=>{await client.mutation(anyApi.characters.remove,{id,expectedRevision});}
  };
  const refresh=()=>{if(current())setLocal(readLocalCharacters(localStorage).filter(c=>{
    try{
      // Every valid native Save may opt in (2026-12-24 ruling, House/WoW
      // included); only foreign-owned bindings stay out of the selector.
      if(!isNativeCloudSyncEligible(localStorage.getItem(characterStorageKey(c.id))??""))return false;
      const o=boundOwner(localStorage,c.id);return o===null||o===owner;
    }catch{return false;}
  }));};
  const setBinding=(b:Active|null)=>{
    binding.current=b;setActive(b);debounceGate.current.clear();
    try{if(b)rememberSyncSession(owner,b.id);else sessionStorage.removeItem(sessionKey);}catch{/* Keep current-tab state only. */}
  };
  const failure=(e:unknown)=>{
    if(!current())return;
    // Only retry a recognized transport failure for an already bound role.
    // A semantic refusal, revision conflict or owner change must still stop.
    if(binding.current&&networkError(e)){deferNetwork();return;}
    setNetworkPending(false);retryAt.current=0;
    paused.current=true;setBinding(null);
    const m=String(e);
    if(m.includes("CONFLICT")&&attemptId.current)setConflictId(attemptId.current);
    setNotice(m.includes("ABILITIES_NOT_CONFIRMED")?"這位角色的屬性還沒確認完成，請先到『屬性』步驟確認後再同步。":
      m.includes("CLOUD_MODE_CHANGE_REQUIRES_COPY")?"此角色已改用不同的規則模式，雲端版本仍是原模式，不能直接覆寫；請另存為新角色再同步。本機與雲端資料都保留。":
      m.includes("LOCAL_ONLY_MODE_CLOUD_DISABLED")?"此角色存檔格式不符合同步契約，已停止同步。本機資料仍保留。":
      m.includes("CONFLICT")?"本機或雲端已有其他版本，已停止同步並保留資料。":
      m.includes("ACCOUNT")?"帳號或角色歸屬不一致，已停止同步。":"同步尚未確認，本機角色仍保留。");
  };
  const activate=async(id:string,remote=false,resuming=false)=>{
    if(run.current||!current())return;
    attemptId.current=id;
    const previous=binding.current;
    paused.current=false;retryAt.current=0;setNetworkPending(false);run.current=true;setBusy(true);
    try{
      if(!resuming){
        prepareNative?.();
        // Finish the outgoing bound character before opening another. If the
        // server has changed, retain the local edit and refuse to switch.
        if(previous&&localStorage.getItem(characterStorageKey(previous.id))!==previous.raw)
          await syncNativeSave(localStorage,api,owner,previous.id,current);
      }
      setBinding(null);
      const guard=resuming&&snapshotNative?refreshGuard(id,false):undefined;
      const resumed=resuming?await resumeNativeCloudSave(localStorage,api,owner,id,current,guard):null;
      const result=resumed?.record??(remote?await readNativeCloudSave(localStorage,api,owner,id,current):
        await syncNativeSave(localStorage,api,owner,id,current));
      if(!current())return;
      if(!resuming)localStorage.setItem(LEGACY_CURRENT_CHARACTER_KEY,result.characterId);
      // F5 can fast-forward only a clean cloud-bound save; reopen canonical in-memory State.
      if(openNative&&(!resuming||resumed?.refreshed))openNative(result.characterId);
      setBinding({id:result.characterId,revision:result.revision,raw:result.originalJson});
      setNotice("已同步，自動同步已開啟。");
      if(resumed?.refreshed)setNotice("已從雲端更新到最新版本。");
    }catch(e){failure(e);}
    finally{run.current=false;if(current()){setBusy(false);refresh();}}
  };
  // Replay offline edits of *other* bound characters (the active character is
  // owned by the tick). Conflicts keep their local bytes queued and surface a
  // notice; nothing is ever silently overwritten or dropped.
  const drainQueue=async(firstOnly=false)=>{
    if(draining.current||run.current||!current()||!navigator.onLine)return;
    draining.current=true;run.current=true;
    try{
      const results=await drainPendingSyncQueue(localStorage,api,owner,current,binding.current?.id,firstOnly,refusedFirst.current);
      if(!current())return;
      const synced=results.filter(r=>r.status==="synced").length;
      const conflicts=results.filter(r=>r.status==="conflict");
      for(const r of conflicts)if(firstCloudSaveStatus(localStorage,r.id,owner))refusedFirst.current.add(r.id);
      if(conflicts.length){
        if(conflicts.some(r=>!firstCloudSaveStatus(localStorage,r.id,owner)))paused.current=true;
        const currentConflict=conflicts.find(r=>r.id===localStorage.getItem(LEGACY_CURRENT_CHARACTER_KEY));
        if(currentConflict)setConflictId(currentConflict.id);
        setNotice("有角色的本機與雲端版本衝突，兩份資料均保留，請開啟該角色處理同步衝突。");
      }
      else if(synced)setNotice("已確認雲端儲存 "+synced+" 位角色。");
      else if(results.some(r=>r.status==="failed"))setNotice("雲端儲存尚未確認；本機暫存保留，會繼續嘗試同步。");
      if(results.length)refresh();
    }catch{/* Best effort only; the per-character tick remains the fallback. */}
    finally{draining.current=false;run.current=false;}
  };
  const resolveConflictWithCloud=async()=>{
    if(!conflictId||run.current||!current())return;
    const raw=localStorage.getItem(characterStorageKey(conflictId));
    if(raw){
      // Never discard the local side without handing the user a backup file.
      const url=URL.createObjectURL(new Blob([raw],{type:"application/json"}));
      const a=document.createElement("a");a.href=url;a.download=conflictId+"-local-backup.json";a.click();
      setTimeout(()=>URL.revokeObjectURL(url),5000);
    }
    const row=latestRows.current.find(r=>r.characterId===conflictId);
    if(!row){setNotice("找不到雲端版本，本機資料已備份，請稍後再試。");return;}
    run.current=true;setBusy(true);
    try{
      const record=await forceReplaceLocalWithCloud(localStorage,api,owner,row._id,current);
      if(!current())return;
      paused.current=false;refusedFirst.current.delete(conflictId);setConflictId(null);
      setBinding({id:record.characterId,revision:record.revision,raw:record.originalJson});
      openNative?.(record.characterId);
      setNotice("已備份本機版並改用雲端版，自動同步已開啟。");
    }catch(e){failure(e);}
    finally{run.current=false;if(current()){setBusy(false);refresh();}}
  };
  const resolveConflictWithLocal=async()=>{
    if(!conflictId||run.current||!current())return;
    if(!window.confirm("確定要用這台裝置的版本覆寫雲端？雲端目前的版本將被取代。"))return;
    if(!window.confirm("再次確認：覆寫後雲端舊版本無法復原（本機版仍保留在這台裝置）。確定覆寫？"))return;
    run.current=true;setBusy(true);
    try{
      const record=await forceOverwriteCloudFromLocal(localStorage,api,owner,conflictId,current);
      if(!current())return;
      paused.current=false;refusedFirst.current.delete(conflictId);setConflictId(null);
      setBinding({id:record.characterId,revision:record.revision,raw:record.originalJson});
      setNotice("已以本機版覆寫雲端。");
    }catch(e){failure(e);}
    finally{run.current=false;if(current()){setBusy(false);refresh();}}
  };
  const noteNativeSaved=(id:string,first:boolean)=>{
    if(!current())return;
    try{if(first)reserveFirstCloudSave(localStorage,id,owner,current);}
    catch{setNotice("無法確認新角色的雲端儲存，已保留本機暫存；請在角色庫確認後匯入。");}
    refresh();
  };
  // A first upload may have reached the server even if readback failed.
  // Preserve ALL owner-claimed recovery data until cloud acknowledgement;
  // local-only deletion must never erase the pending source of truth.
  const canDeleteLocal=(id:string)=>{
    if(!current())return false;
    try{return boundOwner(localStorage,id)===null;}
    catch{return false;}
  };
  const pendingFirstIds=local.filter(c=>firstCloudSaveStatus(localStorage,c.id,owner)==="ready").map(c=>c.id);
  const pendingDraftIds=local.filter(c=>firstCloudSaveStatus(localStorage,c.id,owner)==="draft").map(c=>c.id);
  const importCandidates=local.filter(c=>{
    if(rows.some(r=>r.characterId===c.id))return false;
    try{return boundOwner(localStorage,c.id)===null;}catch{return false;}
  });
  /* -------- Merged roster panel bridge actions (see bridge types) -------- */
  const bridgeImportOne=async(characterId:string):Promise<CloudRosterActionResult>=>{
    if(run.current||!current())return {ok:false,message:"同步忙碌中，請稍後再試。"};
    const candidate=importCandidates.find(c=>c.id===characterId);
    if(!candidate)return {ok:false,message:"此角色目前不能匯入雲端。"};
    run.current=true;setBusy(true);
    try{
      // Clicking the explicit migration action is owner consent for this one
      // existing guest role; retain the first-save reservation on offline failure.
      const reserved=reserveFirstCloudSave(localStorage,characterId,owner,current);
      if(reserved&&firstCloudSaveStatus(localStorage,characterId,owner)==="draft"){
        const message="此角色已加入雲端待同步；請開啟角色，在『屬性』步驟完成最終確認。本機資料仍保留。";
        setNotice(message);return {ok:false,message};
      }
      const {allOk,results}=await importLocalCharactersToCloud(localStorage,api,owner,[characterId],current);
      if(!current())return {ok:false};
      if(!allOk){
        const error=results.find(r=>r.id===characterId)?.error||"";
        const message=error.includes("ABILITIES_NOT_CONFIRMED")?"請先完成角色屬性的最終確認；本機資料仍保留。":error.includes("CONFLICT")?"本機與雲端已有不同版本，兩份資料都保留，請開啟雲端角色處理。":reserved?"雲端儲存尚未確認，已保留本機暫存，稍後會自動重試。":"匯入失敗，本機資料未變更。";
        if(reserved&&error.includes("CONFLICT"))refusedFirst.current.add(characterId);
        setNotice(message);return {ok:false,message};
      }
      setNotice("已匯入「"+candidate.name+"」至雲端並回讀驗證通過，之後會自動同步。");
      return {ok:true};
    }catch{ if(current())setNotice("匯入中斷，本機資料未變更。"); return {ok:false,message:"匯入中斷，本機資料未變更。"}; }
    finally{run.current=false;if(current()){setBusy(false);refresh();}}
  };
  const bridgeDownloadCloud=async(recordId:string):Promise<CloudRosterActionResult>=>{
    if(!current())return {ok:false};
    try{
      const record=await api.read(recordId);
      if(!current())return {ok:false};
      const row=latestRows.current.find(r=>r._id===recordId);
      const name=(row?.displayName||"雲端角色").replace(/[^\w\u4e00-\u9fff-]/g,"_").slice(0,60);
      const url=URL.createObjectURL(new Blob([record.originalJson],{type:"application/json;charset=utf-8"}));
      const a=document.createElement("a");a.href=url;a.download=name+".json";document.body.append(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
      return {ok:true};
    }catch{ return {ok:false,message:"下載失敗，請稍後再試。"}; }
  };
  const bridgeOpenCloud=async(recordId:string):Promise<CloudRosterActionResult>=>{
    if(run.current||!current())return {ok:false,message:"同步忙碌中，請稍後再試。"};
    const row=latestRows.current.find(r=>r._id===recordId);
    if(!row)return {ok:false,message:"找不到這位雲端角色。"};
    if(binding.current?.id===row.characterId)return {ok:true};
    try{
      const record=await api.read(recordId);
      if(!current())return {ok:false};
      if(isNativeCloudSyncEligible(record.originalJson)){
        await activate(recordId,true);
        return binding.current?.id===row.characterId?{ok:true}:{ok:false,message:"開啟未完成，請查看同步狀態。"};
      }
      // Modes outside the auto-sync contract keep the vault page's staging
      // semantics: write the cloud save into the local roster, then open it
      // natively. WoW saves additionally need their campaign authorization
      // staged first, so they are not opened from this panel.
      if(readWowCharacterScope(record.originalJson))
        return {ok:false,message:"WoW 角色需要所屬戰役的授權流程才能開啟；可先用「下載備份」保存 JSON。"};
      const staged=stageCloudCharacterForOpen(localStorage,record.originalJson,
        ()=>window.confirm("本機已有這位角色的其他版本。為保留雙方資料，是否將雲端版本另存成副本並開啟？"),
        newCharacterCopyId);
      openNative?.(staged.id);
      refresh();
      return {ok:true};
    }catch(e){ return {ok:false,message:e instanceof Error?e.message:"無法開啟雲端角色。"}; }
  };
  const bridgeDeleteCloud=async(recordId:string):Promise<CloudRosterActionResult>=>{
    if(run.current||!current())return {ok:false,message:"同步忙碌中，請稍後再試。"};
    const row=latestRows.current.find(r=>r._id===recordId);
    if(!row)return {ok:false,message:"找不到這位雲端角色。"};
    const wasBinding=binding.current?.id===row.characterId;
    const wasCurrent=localStorage.getItem(LEGACY_CURRENT_CHARACTER_KEY)===row.characterId;
    run.current=true;setBusy(true);
    try{
      // Detach the live binding first: after the local cache is cleared, no
      // sync tick may re-upload the deleted character from this device.
      if(wasBinding){paused.current=true;setBinding(null);}
      await deleteCloudCharacter(localStorage,api,owner,recordId,row.characterId,current);
      if(!current())return {ok:false};
      if(wasCurrent)resetNative?.();
      setNotice("已刪除「"+(row.displayName||"雲端角色")+"」：雲端與這台裝置的副本都已清除。");
      return {ok:true};
    }catch{
      if(current())setNotice("刪除未完全完成，請重新整理角色庫確認。");
      return {ok:false,message:"刪除未完全完成，請重新整理角色庫確認。"};
    }
    finally{run.current=false;if(current()){setBusy(false);refresh();}}
  };
  const importBlockedReasons=useMemo(()=>listLocalCloudImportBlockReasons(localStorage,owner,new Set(rows.map(r=>r.characterId))),[local,rows,owner]);
  const abilityConfirmationIds=useMemo(()=>listLocalCloudAbilityConfirmationIds(localStorage,owner,new Set(rows.map(r=>r.characterId))),[local,rows,owner]);
  const rosterSnapshotRef=useRef<CloudRosterSnapshot>({authenticated:true,busy:false,rows:[],importCandidateIds:[]});
  rosterSnapshotRef.current={authenticated:true,busy,
    rows:rows.map(r=>({recordId:r._id,characterId:r.characterId,revision:r.revision,displayName:r.displayName??"",updatedAt:r.updatedAt??0,cls:r.summary?.className??"",level:r.summary?.level??null,ruleset:r.ruleset??""})),
    importCandidateIds:importCandidates.map(c=>c.id),pendingFirstIds,pendingDraftIds,importBlockedReasons,abilityConfirmationIds};
  const rosterActionsRef=useRef({refresh,noteNativeSaved,canDeleteLocal,bridgeImportOne,bridgeOpenCloud,bridgeDownloadCloud,bridgeDeleteCloud});
  rosterActionsRef.current={refresh,noteNativeSaved,canDeleteLocal,bridgeImportOne,bridgeOpenCloud,bridgeDownloadCloud,bridgeDeleteCloud};
  const rosterBridgeRef=useRef<CloudRosterBridge|null>(null);
  if(!rosterBridgeRef.current){
    rosterBridgeRef.current={version:1,
      getSnapshot:()=>rosterSnapshotRef.current,
      refresh:()=>rosterActionsRef.current.refresh(),
      noteNativeSaved:(id,first)=>rosterActionsRef.current.noteNativeSaved(id,first),
      canDeleteLocal:id=>rosterActionsRef.current.canDeleteLocal(id),
      openCloud:id=>rosterActionsRef.current.bridgeOpenCloud(id),
      importOne:id=>rosterActionsRef.current.bridgeImportOne(id),
      downloadCloud:id=>rosterActionsRef.current.bridgeDownloadCloud(id),
      deleteCloud:id=>rosterActionsRef.current.bridgeDeleteCloud(id)};
  }
  useEffect(()=>{
    const bridge=rosterBridgeRef.current!;
    publishRosterBridge(bridge);
    return ()=>{if(window.__dnd5rCloudRosterBridge===bridge)publishRosterBridge(null);};
  },[]);
  useEffect(()=>{publishRosterBridge(rosterBridgeRef.current!);},[rows,local,active,busy,importCandidates]);
  useEffect(()=>{
    live.current=true;refresh();
    const tick=async()=>{
      let b=binding.current;
      if(run.current||!current()||paused.current)return;
      if(!navigator.onLine){
        if(b)deferNetwork();
        return;
      }
      if(Date.now()<retryAt.current)return;
      const id=localStorage.getItem(LEGACY_CURRENT_CHARACTER_KEY);
      if(openNative&&b&&id!==b.id){
        // Normal roster navigation has already saved the old character. Finish
        // that cache's pending upload before activating the newly opened role.
        run.current=true;
        try{
          attemptId.current=b.id;
          if(localStorage.getItem(characterStorageKey(b.id))!==b.raw)
            await syncNativeSave(localStorage,api,owner,b.id,()=>current()&&binding.current===b&&!paused.current);
          if(!current()||binding.current!==b)return;
          setBinding(null);b=null;
        }catch(e){if(binding.current===b)failure(e);return;}
        finally{run.current=false;}
      }
      if(!b){
        // A previously acknowledged character follows the account across reloads
        // and normal roster navigation. Never upload an unbound guest save.
        if(openNative&&id&&latestRows.current.some(r=>r.characterId===id)){
          try{
            if(boundOwner(localStorage,id)===owner&&isNativeCloudSyncEligible(localStorage.getItem(characterStorageKey(id))??"")&&(!snapshotNative||snapshotNative()?.id===id))void activate(id,false,true);
          }catch{/* invalid or foreign local binding stays local */}
        }
        return;
      }
      const raw=localStorage.getItem(characterStorageKey(b.id));
      const newer=latestRows.current.some(r=>r.characterId===b.id&&r.revision>b!.revision);
      if(!newer&&raw===b.raw){
        setNetworkPending(false);retryAt.current=0;debounceGate.current.clear();
        return;
      }
      // Let active text/number input complete before replacing the native view.
      if(newer&&activeEditor())return;
      // Autosave debounce: only upload once the local bytes have been stable
      // for the full window, so rapid edits merge into one CAS upload.
      if(!newer&&raw!==null&&!debounceGate.current.observe(b.id,raw,Date.now()))return;
      attemptId.current=b.id;
      run.current=true;
      try{
        let result:CloudRecord;
        let refreshed=false;
        if(newer){
          // The native creator has a debounced save. Flush pending in-memory
          // changes before deciding whether the local copy is clean.
          const guard=refreshGuard(b.id,true);
          const resumed=await resumeNativeCloudSave(localStorage,api,owner,b.id,()=>current()&&binding.current===b&&!paused.current,guard);
          result=resumed.record;refreshed=resumed.refreshed;
        }else{
          // Native autosave may change only ts or object key order. Do not
          // send a CAS write for a clean Save merely because the subscription
          // has not yet delivered a newer revision. A genuine semantic edit
          // still takes the original guarded upload/conflict path.
          if(raw!==null){
            const unchanged=await saveDigest(raw)===await saveDigest(b.raw);
            if(!current()||binding.current!==b||paused.current||localStorage.getItem(characterStorageKey(b.id))!==raw)return;
            if(unchanged){setBinding({...b,raw});setNetworkPending(false);retryAt.current=0;return;}
          }
          result=await syncNativeSave(localStorage,api,owner,b.id,()=>current()&&binding.current===b&&!paused.current);
        }
        if(!current()||binding.current!==b)return;
        if(refreshed)openNative?.(result.characterId);
        setBinding({id:b.id,revision:result.revision,raw:refreshed?result.originalJson:(raw??result.originalJson)});
        setNetworkPending(false);retryAt.current=0;
        if(result.revision!==b.revision)setNotice("已同步。");
      }catch(e){if(binding.current===b)failure(e);}
      finally{run.current=false;}
    };
    tickRef.current=()=>void tick();
    const storage=()=>{refresh();void tick();};
    const online=()=>{retryAt.current=0;void tick();void drainQueue();};
    const offline=()=>{if(binding.current&&!paused.current)deferNetwork();};
    window.addEventListener("online",online);window.addEventListener("offline",offline);
    window.addEventListener("focus",storage);window.addEventListener("storage",storage);
    document.addEventListener("visibilitychange",storage);
    const timer=window.setInterval(()=>void tick(),1200);
    // Let session resume settle first, then replay any offline queue entries.
    const drainTimer=window.setTimeout(()=>void drainQueue(),3000);
    const firstTimer=window.setInterval(()=>void drainQueue(true),5000);
    // A reload may resume only the explicitly bound owner and role in this tab.
    try{
      const prior=JSON.parse(sessionStorage.getItem(sessionKey)??"null");
      if(prior?.owner===owner&&typeof prior.id==="string"&&boundOwner(localStorage,prior.id)===owner&&(!openNative||localStorage.getItem(LEGACY_CURRENT_CHARACTER_KEY)===prior.id))void activate(prior.id,false,true);
      else {sessionStorage.removeItem(sessionKey);void tick();}
    }catch{sessionStorage.removeItem(sessionKey);}
    return()=>{live.current=false;binding.current=null;clearInterval(timer);clearTimeout(drainTimer);clearInterval(firstTimer);tickRef.current=()=>{};window.removeEventListener("online",online);window.removeEventListener("offline",offline);window.removeEventListener("focus",storage);window.removeEventListener("storage",storage);document.removeEventListener("visibilitychange",storage);};
  },[owner]);
  useEffect(()=>{refresh();},[refreshVersion]);
  useEffect(()=>{
    let cancelled=false;
    client.query(anyApi.characters.myUsage,{}).then(u=>{if(!cancelled)setUsage(u as {characterCount:number;totalBytes:number;latestUpdatedAt:number});}).catch(()=>{if(!cancelled)setUsage(null);});
    return()=>{cancelled=true;};
  },[rows,client]);
  useEffect(()=>{tickRef.current();},[rows]);
  const newer=active?Math.max(active.revision,...rows.filter(r=>r.characterId===active.id).map(r=>r.revision)):0;
  const activeRow=active?rows.find(r=>r.characterId===active.id):undefined;
  const syncState=networkPending||pendingFirstIds.length||pendingDraftIds.length?"offline":busy?"busy":active?"active":"idle";
  const syncLabel=networkPending?"離線待同步":busy?"正在同步…":pendingFirstIds.length?"雲端儲存待確認":pendingDraftIds.length?"草稿待確認":active?"已同步":"尚未同步";
  useEffect(()=>{
    const attention=pendingFirstIds.length>0||pendingDraftIds.length>0||networkPending||!!active&&newer>active.revision||/已停止同步|尚未確認|還沒確認/.test(notice);
    onSyncStatus?.(attention?"attention":active?"active":"idle");
  },[active,newer,notice,networkPending,pendingFirstIds.length,pendingDraftIds.length,onSyncStatus]);
  useEffect(()=>()=>onSyncStatus?.("idle"),[onSyncStatus]);
  return <section className="panel sync-panel" aria-label="跨裝置角色同步">
    <div className="sync-heading">
      <div><h2>跨裝置同步</h2><p>同一個 Google 帳號開啟同一位角色後，<strong>等級、法術、裝備、資源與生命值</strong>都會一起更新。</p></div>
      <span className={"sync-state sync-state-"+syncState} role="status"><span aria-hidden="true"></span>{syncLabel}</span>
    </div>
    {usage&&usage.totalBytes>=FREE_DB_STORAGE_BYTES*0.8&&<p className="sync-warning" role="alert">雲端空間快滿了，請及早匯出備份或清理不需要的角色。</p>}
    {conflictId&&<div className="sync-conflict" role="alert">
      <strong>同步衝突</strong>
      <p>這台裝置與雲端各有一份未合併的編輯，系統已停止同步，兩邊資料都還保留。請選擇處理方式：</p>
      <button type="button" className="sync-secondary" disabled={busy} onClick={()=>void resolveConflictWithCloud()}>先備份本機版，改用雲端版</button>
      <button type="button" className="sync-secondary" disabled={busy} onClick={()=>void resolveConflictWithLocal()}>以本機版覆寫雲端（需二次確認）</button>
      <button type="button" className="sync-secondary" disabled={busy} onClick={()=>setConflictId(null)}>保留雙方，稍後處理</button>
    </div>}
    {active&&<div className="sync-active-card">
      <div><strong>{activeRow?.displayName||"目前角色"}</strong><span>這台裝置已連上雲端；其他裝置會自動收到完整角色更新。</span></div>
      {networkPending&&<p className="sync-warning" role="status">目前沒有連線。你可以繼續編輯，資料會先留在這台裝置，網路恢復後自動補同步。</p>}
      {newer>active.revision&&<p className="sync-info" role="status">另一台裝置有新版本，正在安全讀取；尚未送出的編輯不會被直接覆蓋。</p>}
      <details className="sync-settings"><summary>同步設定與狀態</summary>{!openNative&&<a href="../index.html?view=sheet" target="_blank" rel="noopener">開啟角色卡（新分頁）</a>}<button type="button" className="sync-secondary" onClick={()=>{paused.current=true;setNetworkPending(false);retryAt.current=0;setBinding(null);setNotice("這台裝置已暫停自動同步；角色資料仍保留。");}}>暫停這台裝置的同步</button></details>
    </div>}
    {!active&&<p className="sync-empty">登入後新建或明確匯入的角色會自動儲存至雲端；未完成屬性確認的草稿與離線編輯先保留在本機暫存。登入前既有角色請從角色庫逐位確認「匯入雲端」。</p>}
    <details className="sync-help"><summary>房規、生活專長或 WoW 角色可以同步嗎？</summary><p>可以，所有角色（原版、生活專長、房規與 WoW）都能自動同步。WoW 角色需要所屬戰役的授權；授權未通過時會停止同步並保留本機資料。同一位角色不能中途改用其他規則模式，要換模式請另存為新角色。</p></details>
    {notice&&<p className="sync-notice" role="status">{notice}{notice.startsWith("此角色存檔格式不符合同步契約")&&<> <a href="./" target="_blank" rel="noopener noreferrer">開啟雲端角色庫</a></>}</p>}
  </section>;
}
