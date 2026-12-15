import {useEffect,useRef,useState} from "react";
import {useConvex,useConvexAuth,useQuery} from "convex/react";
import {anyApi} from "convex/server";
import {boundOwner,isNativeCloudSyncEligible,readNativeCloudSave,resumeNativeCloudSave,syncNativeSave,type CloudApi,type CloudRecord} from "./creator-cloud-sync";
import {characterStorageKey,readLocalCharacters,type LocalCharacter} from "./local-roster";
import {LEGACY_CURRENT_CHARACTER_KEY} from "./vault-actions";

type Meta={_id:string;characterId:string;ownerId:string;revision:number;displayName?:string};
type Active={id:string;revision:number;raw:string};
const sessionKey="dnd5r:convex-sync-session";
export function rememberSyncSession(owner:string,id:string){sessionStorage.setItem(sessionKey,JSON.stringify({owner,id}));}
export function clearSyncSession(){try{sessionStorage.removeItem(sessionKey);}catch{/* No persistent resume. */}}
type SyncStatus="idle"|"active"|"attention";
type NativeSnapshot={id:string|null;content:string};
export function CreatorCloudSyncEntry({rows,openNative,prepareNative,snapshotNative,onSyncStatus,refreshVersion}:{rows:Meta[];openNative?:(id:string)=>void;prepareNative?:()=>void;snapshotNative?:()=>NativeSnapshot|null;onSyncStatus?:(status:SyncStatus)=>void;refreshVersion?:number}){
  const auth=useConvexAuth();
  const id=useQuery(anyApi.users.myIdentity,auth.isAuthenticated?{}:"skip") as string|undefined;
  const owner=auth.isAuthenticated?id:undefined;
  const current=useRef(owner);
  current.current=owner;
  useEffect(()=>{if(!auth.isLoading&&!auth.isAuthenticated)clearSyncSession();},[auth.isLoading,auth.isAuthenticated]);
  return owner?<CreatorCloudSyncPanel key={owner} owner={owner} rows={rows.filter(r=>r.ownerId===owner)} isOwner={()=>current.current===owner} openNative={openNative} prepareNative={prepareNative} snapshotNative={snapshotNative} onSyncStatus={onSyncStatus} refreshVersion={refreshVersion}/>:null;
}
export function CreatorCloudSyncPanel({owner,rows,isOwner,openNative,prepareNative,snapshotNative,onSyncStatus,refreshVersion}:{owner:string;rows:Meta[];isOwner:()=>boolean;openNative?:(id:string)=>void;prepareNative?:()=>void;snapshotNative?:()=>NativeSnapshot|null;onSyncStatus?:(status:SyncStatus)=>void;refreshVersion?:number}){
  const client=useConvex();
  const [local,setLocal]=useState<LocalCharacter[]>([]);
  const [selected,setSelected]=useState("");
  const [active,setActive]=useState<Active|null>(null);
  const [notice,setNotice]=useState("");
  const [busy,setBusy]=useState(false);
  const live=useRef(false),run=useRef(false),binding=useRef<Active|null>(null);
  const latestRows=useRef(rows);latestRows.current=rows;
  const paused=useRef(false),tickRef=useRef<()=>void>(()=>{});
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
    upload:async args=>await client.mutation(anyApi.characters.upload,args) as {id:string;revision:number}
  };
  const refresh=()=>{if(current())setLocal(readLocalCharacters(localStorage).filter(c=>{
    try{
      // Disabled private/House modes must not be offered in the Cloud opt-in selector.
      if(!isNativeCloudSyncEligible(localStorage.getItem(characterStorageKey(c.id))??""))return false;
      const o=boundOwner(localStorage,c.id);return o===null||o===owner;
    }catch{return false;}
  }));};
  const setBinding=(b:Active|null)=>{
    binding.current=b;setActive(b);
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
    setNotice(m.includes("LOCAL_ONLY_MODE_CLOUD_DISABLED")?"此角色使用尚未開放自動同步的規則，已停止同步。本機資料仍保留；可至雲端角色庫使用「存回本機角色庫」備份，再使用手動儲存。":
      m.includes("CONFLICT")?"本機或雲端已有其他版本，已停止同步並保留資料。":
      m.includes("ACCOUNT")?"帳號或角色歸屬不一致，已停止同步。":"同步尚未確認，本機角色仍保留。");
  };
  const activate=async(id:string,remote=false,resuming=false)=>{
    if(run.current||!current())return;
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
      setNotice("已確認雲端修訂 "+result.revision+"，自動同步已開啟。");
      if(resumed?.refreshed)setNotice("\u5df2\u5f9e\u96f2\u7aef\u5b89\u5168\u66f4\u65b0\u81f3\u4fee\u8a02 "+result.revision+"\u3002");
    }catch(e){failure(e);}
    finally{run.current=false;if(current()){setBusy(false);refresh();}}
  };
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
        setNetworkPending(false);retryAt.current=0;
        return;
      }
      // Let active text/number input complete before replacing the native view.
      if(newer&&activeEditor())return;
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
          result=await syncNativeSave(localStorage,api,owner,b.id,()=>current()&&binding.current===b&&!paused.current);
        }
        if(!current()||binding.current!==b)return;
        if(refreshed)openNative?.(result.characterId);
        setBinding({id:b.id,revision:result.revision,raw:refreshed?result.originalJson:(raw??result.originalJson)});
        setNetworkPending(false);retryAt.current=0;
        if(result.revision!==b.revision)setNotice("\u5df2\u540c\u6b65\u81f3\u96f2\u7aef\u7248\u672c "+result.revision+"\u3002");
      }catch(e){if(binding.current===b)failure(e);}
      finally{run.current=false;}
    };
    tickRef.current=()=>void tick();
    const storage=()=>{refresh();void tick();};
    const online=()=>{retryAt.current=0;void tick();};
    const offline=()=>{if(binding.current&&!paused.current)deferNetwork();};
    window.addEventListener("online",online);window.addEventListener("offline",offline);
    window.addEventListener("focus",storage);window.addEventListener("storage",storage);
    document.addEventListener("visibilitychange",storage);
    const timer=window.setInterval(()=>void tick(),1200);
    // A reload may resume only the explicitly bound owner and role in this tab.
    try{
      const prior=JSON.parse(sessionStorage.getItem(sessionKey)??"null");
      if(prior?.owner===owner&&typeof prior.id==="string"&&boundOwner(localStorage,prior.id)===owner&&(!openNative||localStorage.getItem(LEGACY_CURRENT_CHARACTER_KEY)===prior.id))void activate(prior.id,false,true);
      else {sessionStorage.removeItem(sessionKey);void tick();}
    }catch{sessionStorage.removeItem(sessionKey);}
    return()=>{live.current=false;binding.current=null;clearInterval(timer);tickRef.current=()=>{};window.removeEventListener("online",online);window.removeEventListener("offline",offline);window.removeEventListener("focus",storage);window.removeEventListener("storage",storage);document.removeEventListener("visibilitychange",storage);};
  },[owner]);
  useEffect(()=>{refresh();},[refreshVersion]);
  useEffect(()=>{tickRef.current();},[rows]);
  const newer=active?Math.max(active.revision,...rows.filter(r=>r.characterId===active.id).map(r=>r.revision)):0;
  useEffect(()=>{
    const attention=networkPending||!!active&&newer>active.revision||/已停止同步|尚未確認/.test(notice);
    onSyncStatus?.(attention?"attention":active?"active":"idle");
  },[active,newer,notice,networkPending,onSyncStatus]);
  useEffect(()=>()=>onSyncStatus?.("idle"),[onSyncStatus]);
  return <section className="panel" aria-label="角色自動雲端同步">
    <h2>角色自動雲端同步</h2>
    <p>{openNative?"\u767b\u5165\u540c\u4e00\u5e33\u865f\uff0c\u958b\u555f\u540c\u4e00\u4f4d\u96f2\u7aef\u89d2\u8272\uff0c\u624b\u6a5f\u8207\u96fb\u8166\u6703\u81ea\u52d5\u540c\u6b65\u3002":"\u8acb\u5f9e\u4e0b\u65b9\u89d2\u8272\u6e05\u55ae\u958b\u555f\u89d2\u8272\uff0c\u9032\u5165\u539f\u89d2\u8272\u5361\u5f8c\u81ea\u52d5\u540c\u6b65\u3002"}</p>
    <p role="note">自動同步僅支援既有 2014／2024 原版；生活專長、房規與 WoW DLC 請到「雲端角色庫」明確手動儲存。WoW 需有效戰役授權；未授權或不相容模式仍會拒絕上傳。</p>
    <select aria-label="選擇要綁定的本機角色" value={selected} onFocus={refresh} onChange={e=>setSelected(e.target.value)}>
      <option value="">選擇角色</option>{local.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
    </select>
    <button type="button" disabled={busy||!selected} onClick={()=>void activate(selected)}>存入雲端並開啟同步</button>
    {rows.map(r=><div key={r._id}><span>{r.displayName||"雲端角色"} · 修訂 {r.revision}</span>
      <button type="button" disabled={busy} onClick={()=>void activate(r._id,true)}>開啟角色</button></div>)}
    {active&&<div><strong>自動同步中 · 修訂 {active.revision}</strong>
      {newer>active.revision&&<p role="status">\u6b63\u5728\u8b80\u53d6\u5176\u4ed6\u88dd\u7f6e\u7684\u66f4\u65b0\u2026\u4e0d\u6703\u8986\u84cb\u5c1a\u672a\u540c\u6b65\u7684\u7de8\u8f2f\u3002</p>}
      {!openNative&&<a href="../index.html?view=sheet" target="_blank" rel="noopener">開啟創角器（新分頁）</a>}
      <button type="button" onClick={()=>{paused.current=true;setNetworkPending(false);retryAt.current=0;setBinding(null);setNotice("已停止後續自動同步；已送出的儲存請求可能仍會完成。");}}>停止同步</button>
    </div>}
    {networkPending&&<p role="status">連線暫時中斷，修改保留在本機。網路恢復後自動重試，如有版本衝突將停止並保留雙方資料。</p>}
    {notice&&<p role="status">{notice}{notice.startsWith("此角色使用尚未開放自動同步")&&<> <a href="./" target="_blank" rel="noopener noreferrer">開啟雲端角色庫</a></>}</p>}
  </section>;
}
