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
  const activeRow=active?rows.find(r=>r.characterId===active.id):undefined;
  const syncState=networkPending?"offline":busy?"busy":active?"active":"idle";
  const syncLabel=networkPending?"離線待同步":busy?"正在同步…":active?"已同步":"尚未同步";
  useEffect(()=>{
    const attention=networkPending||!!active&&newer>active.revision||/已停止同步|尚未確認/.test(notice);
    onSyncStatus?.(attention?"attention":active?"active":"idle");
  },[active,newer,notice,networkPending,onSyncStatus]);
  useEffect(()=>()=>onSyncStatus?.("idle"),[onSyncStatus]);
  return <section className="panel sync-panel" aria-label="跨裝置角色同步">
    <div className="sync-heading">
      <div><h2>跨裝置同步</h2><p>同一個 Google 帳號開啟同一位角色後，<strong>等級、法術、裝備、資源與生命值</strong>都會一起更新。</p></div>
      <span className={"sync-state sync-state-"+syncState} role="status"><span aria-hidden="true"></span>{syncLabel}</span>
    </div>
    {active&&<div className="sync-active-card">
      <div><strong>{activeRow?.displayName||"目前角色"}</strong><span>這台裝置已連上雲端；其他裝置會自動收到完整角色更新。</span></div>
      {networkPending&&<p className="sync-warning" role="status">目前沒有連線。你可以繼續編輯，資料會先留在這台裝置，網路恢復後自動補同步。</p>}
      {newer>active.revision&&<p className="sync-info" role="status">另一台裝置有新版本，正在安全讀取；尚未送出的編輯不會被直接覆蓋。</p>}
      <details className="sync-settings"><summary>同步設定與狀態</summary><p>雲端版本 {active.revision}</p>{!openNative&&<a href="../index.html?view=sheet" target="_blank" rel="noopener">開啟角色卡（新分頁）</a>}<button type="button" className="sync-secondary" onClick={()=>{paused.current=true;setNetworkPending(false);retryAt.current=0;setBinding(null);setNotice("這台裝置已暫停自動同步；角色資料仍保留。");}}>暫停這台裝置的同步</button></details>
    </div>}
    {rows.length>0&&<div className="sync-cloud-list">
      <h3>{active?"切換雲端角色":"我的雲端角色"}</h3>
      <div className="sync-role-list">{rows.map(r=>{
        const isActive=active?.id===r.characterId;
        return <div className={"sync-role "+(isActive?"is-active":"")} key={r._id}><div><strong>{r.displayName||"雲端角色"}</strong><span>{isActive?"目前正在同步":"已存於你的帳號"}</span></div><button type="button" disabled={busy||isActive} onClick={()=>void activate(r._id,true)}>{isActive?"目前開啟":"在此裝置開啟"}</button></div>;
      })}</div>
    </div>}
    {!active&&<div className="sync-start">
      <h3>第一次把這台裝置的角色加入同步</h3>
      <p>只需要做一次。之後其他裝置登入同一帳號，直接從上方「我的雲端角色」開啟。</p>
      {local.length>0?<div className="sync-start-controls"><select aria-label="選擇要開始跨裝置同步的本機角色" value={selected} onFocus={refresh} onChange={e=>setSelected(e.target.value)}>
        <option value="">選擇這台裝置的角色</option>{local.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
      </select><button className="sync-primary" type="button" disabled={busy||!selected} onClick={()=>void activate(selected)}>{busy?"正在連上雲端…":"開始跨裝置同步"}</button></div>:<p className="sync-empty">這台裝置目前沒有可自動同步的 2014／2024 原版角色。</p>}
    </div>}
    <details className="sync-help"><summary>房規、生活專長或 WoW 角色怎麼辦？</summary><p>目前自動同步只開放既有 2014／2024 原版角色。其他模式仍可到「雲端角色庫」手動備份；WoW 仍需有效戰役授權，系統不會繞過模式限制。</p></details>
    {notice&&<p className="sync-notice" role="status">{notice}{notice.startsWith("此角色使用尚未開放自動同步")&&<> <a href="./" target="_blank" rel="noopener noreferrer">開啟雲端角色庫</a></>}</p>}
  </section>;
}
