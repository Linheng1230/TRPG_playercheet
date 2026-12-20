import React, { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { anyApi } from "convex/server";
import { ConvexAuthProvider, useAuthActions } from "@convex-dev/auth/react";
import {AuthPanel} from "./shared-auth-panel";
import {SiteAccountLinks} from "./site-account-links";
import {client,connected,syncEnabled} from "./cloud-client";
import { extractNativeSave, importCloudSaveToLocal, readLocalCharacters, readLocalRaw, type LocalCharacter } from "./local-roster";
import { mergeLocalIntoCloud, type LocalMergeResult } from "./signup-local-merge";
import { makeInviteCode, normalizeInviteCode } from "../convex/lib/inviteCodes";
import { stageCloudCharacterForOpen } from "./vault-actions";
import { readWowCharacterScope, assertWowProviderBinding } from "../convex/lib/wowCharacterScope";
import { WOW_PRIVATE_RULE_STAGE_KEY, type WowPrivateRuleProviderRow } from "./wow-private-rules";
import { WOW_PRIVATE_LV1_3_CONTENT_BUNDLE_SHA256, WOW_PRIVATE_LV1_3_MANIFEST_SHA256, WOW_PRIVATE_LV1_3_SOURCE_SNAPSHOT_SHA256, stageWowPrivateRulesForCreator, verifyWowPrivateRuleProvider } from "./wow-private-rules";
import { sha256Text } from "../convex/lib/wowPrivateManifest";
import {WowRenownPanel} from "./wow-renown-panel";
import {CampaignTable,TableBoundary} from "./campaign-table";
import {projectDmSheet, sharedSheetRevisionStatus, type DmSheet} from "./dm-sheet-projection";
import {DmCharacterSheet} from "./dm-character-sheet";
import {DmNativeSheet,type DmCanonicalStats} from "./dm-native-sheet";
import {clearSyncSession,rememberSyncSession} from "./creator-cloud-sync-panel";
import {canUseLocalCharacter,isNativeCloudSyncEligible,readNativeCloudSave,type CloudApi,type CloudRecord} from "./creator-cloud-sync";
import {isManualCloudUploadEligible,assertManualCloudUpdateCompatible} from "./manual-cloud-upload";
import {validateCharacterJson} from "../convex/lib/characterPayload";
import {makeInviteQrMatrix} from "./invite-qr";
import "./style.css";
import "./creator-entry.css";


type AnyDoc = Record<string, any>;

function decodeSave(raw:string):{id:string;ruleset:string;version:number;name:string}{
  const parsed=validateCharacterJson(raw);
  const o=JSON.parse(raw) as Record<string,any>;
  return {id:parsed.characterId,ruleset:parsed.ruleset,version:parsed.saveVersion,
    name:String(o.meta?.name||o.cls||"未命名角色").slice(0,80)};
}
function downloadJson(raw: string, name: string) {
  const blob = new Blob([raw], {type:"application/json;charset=utf-8"});
  const uri = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href=uri; a.download = name.replace(/[^\w\u4e00-\u9fff-]/g,"_").slice(0,60)+".json";
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(uri),1000);
}
async function sha256(value:string) {
  const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,"0")).join("");
}
function newCharacterCopyId() {
  const bytes=crypto.getRandomValues(new Uint8Array(8));
  return "c"+Date.now().toString(36)+Array.from(bytes,v=>v.toString(16).padStart(2,"0")).join("");
}
function safeOpaqueId(value:string|null){
  return value&&/^[A-Za-z0-9_-]{1,128}$/.test(value)?value:"";
}
function InviteQrCanvas({value}:{value:string}) {
  const ref=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const canvas=ref.current;if(!canvas)return;
    try{
      const matrix=makeInviteQrMatrix(value),quiet=4,scale=6,size=matrix.length+quiet*2;
      canvas.width=size*scale;canvas.height=size*scale;
      const ctx=canvas.getContext("2d");if(!ctx)return;
      ctx.imageSmoothingEnabled=false;ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.fillStyle="#111";
      matrix.forEach((row,y)=>row.forEach((dark,x)=>{if(dark)ctx.fillRect((x+quiet)*scale,(y+quiet)*scale,scale,scale);}));
    }catch{
      const ctx=canvas.getContext("2d");if(ctx){ctx.clearRect(0,0,canvas.width,canvas.height);}
    }
  },[value]);
  return <canvas ref={ref} className="invite-qr-canvas" role="img" aria-label="戰役邀請 QR Code；掃描後會開啟邀請連結並預填邀請碼"/>;
}

function Vault({autoMergeAfterSignup,onAutoMergeHandled}:{autoMergeAfterSignup:boolean;onAutoMergeHandled:()=>void}) {
  const {signOut}=useAuthActions();
  const owner=useQuery(anyApi.users.myIdentity,syncEnabled?{}:"skip") as string|undefined;
  const ownerNow=async()=>syncEnabled?String(await client!.query(anyApi.users.myIdentity,{})):undefined;
  const ownerRef=useRef(owner);ownerRef.current=owner;
  useEffect(()=>{ownerRef.current=owner;return()=>{ownerRef.current=undefined;};},[owner]);
  const guardLocal=(id:string,expectedOwner:string|undefined)=>{
    if(syncEnabled&&(!expectedOwner||!canUseLocalCharacter(localStorage,id,expectedOwner)))throw Error("本機角色已綁定其他帳號或歸屬未確認。");
  };
  // Shared canonical release policy also covers manual uploads and signup merge.
  const cloudUploadEligible=(id:string)=>{try{return isNativeCloudSyncEligible(readLocalRaw(window.localStorage,id));}catch{return false;}};
  const manualUploadEligible=(id:string)=>{try{return isManualCloudUploadEligible(readLocalRaw(window.localStorage,id));}catch{return false;}};
  const list=useQuery(anyApi.characters.listMine) as AnyDoc[] | undefined;
  const upload=useMutation(anyApi.characters.upload);
  const remove=useMutation(anyApi.characters.remove);
  const campaigns=useQuery(anyApi.campaigns.myCampaigns) as {owned:AnyDoc[];joined:AnyDoc[]}|undefined;
  // Read intent only: permissions and private records continue to come from
  // the authenticated campaign queries; query parameters grant no entitlement.
  const initialParams=useMemo(()=>new URLSearchParams(window.location.search),[]);
  const wantWowCreator=initialParams.get("wow-creator")==="1";
  const dmCampaignIntent=safeOpaqueId(initialParams.get("dm-campaign"));
  const dmCharacterIntent=safeOpaqueId(initialParams.get("dm-character"));
  const campaignCount=(campaigns?.owned.length??0)+(campaigns?.joined.length??0);
  const autoOpenOnlyCampaign=wantWowCreator&&campaignCount===1;
  const myRole=useQuery(anyApi.users.myRole) as "user" | "admin" | undefined;
  const create=useMutation(anyApi.campaigns.create);
  const join=useMutation(anyApi.campaigns.join);
  const leave=useMutation(anyApi.campaigns.leave);
  const share=useMutation(anyApi.campaigns.share);
  const unshare=useMutation(anyApi.campaigns.unshare);
  const [message,setMessage]=useState("");
  const [pending,setPending]=useState(false);
  const autoMergeStarted=useRef(false);
  const [mergeSummary,setMergeSummary]=useState<LocalMergeResult|null>(null);
  const [allLocalCharacters,setLocalCharacters]=useState<LocalCharacter[]>(()=>readLocalCharacters(window.localStorage));
  const localCharacters=syncEnabled?allLocalCharacters.filter(c=>owner&&canUseLocalCharacter(localStorage,c.id,owner)):allLocalCharacters;
  useEffect(()=>{
    const update=()=>setLocalCharacters(readLocalCharacters(window.localStorage));
    window.addEventListener("storage",update);
    return ()=>window.removeEventListener("storage",update);
  },[]);
  const refreshLocal=()=>setLocalCharacters(readLocalCharacters(window.localStorage));
  const [campaignName,setCampaignName]=useState("");
  const inviteFromUrl=useMemo(()=>normalizeInviteCode(new URLSearchParams(window.location.search).get("invite")??""),[]);
  const [inviteCode,setInviteCode]=useState(()=>inviteFromUrl??"");
  const [selectedCampaign,setSelectedCampaign]=useState("");
  const [selectedCharacter,setSelectedCharacter]=useState("");
  const [dmCampaign,setDmCampaign]=useState(()=>dmCampaignIntent);
  const [tableCampaign,setTableCampaign]=useState("");
  const closeDmPanel=()=>{
    setDmCampaign("");
    if(dmCampaignIntent){
      const cleanUrl=new URL(window.location.href);
      cleanUrl.searchParams.delete("dm-campaign");cleanUrl.searchParams.delete("dm-character");
      window.history.replaceState(null,"",cleanUrl.pathname+cleanUrl.search+cleanUrl.hash);
    }
  };
  useEffect(()=>{
    if(!dmCampaignIntent||campaigns===undefined)return;
    if(campaigns.owned.some(c=>String(c._id)===dmCampaignIntent)){
      window.setTimeout(()=>document.getElementById("dm-campaign-panel")?.scrollIntoView({behavior:"smooth",block:"start"}),0);
    }
  },[campaigns,dmCampaignIntent]);
  const openTablePanel=(campaignId:string)=>{
    setTableCampaign(campaignId);
    window.setTimeout(()=>document.getElementById("campaign-table-panel")?.scrollIntoView({behavior:"smooth",block:"start"}),0);
  };
  const openSharePanel=(campaignId:string)=>{
    setSelectedCampaign(campaignId);
    window.setTimeout(()=>document.getElementById("campaign-share-panel")?.scrollIntoView({behavior:"smooth",block:"start"}),0);
  };
  useEffect(()=>{
    if(!inviteFromUrl)return;
    setMessage("邀請碼已從邀請連結填入。確認無誤後按「加入戰役」；系統不會自動加入。");
    window.setTimeout(()=>{
      document.getElementById("campaign-join")?.scrollIntoView({behavior:"smooth",block:"center"});
      (document.querySelector('[aria-label="戰役邀請碼"]') as HTMLInputElement|null)?.focus();
    },0);
  },[inviteFromUrl]);
  const itemList=useMemo(()=>syncEnabled?(list??[]).filter(c=>owner&&String(c.ownerId)===owner):list??[],[list,owner]);
  const run=async(fn:()=>Promise<unknown>,ok:string)=>{setPending(true);setMessage("");try{await fn();setMessage(ok);}catch(e){setMessage(e instanceof Error?e.message:"操作失敗，請重試");}finally{setPending(false);}};
  const mergeAllLocal=async()=>{
    if(pending)return;
    setPending(true);setMergeSummary(null);setMessage("正在將本機角色安全合併至雲端…");
    try{
      // If every local Save is House/WoW, don't query identity or any Cloud endpoint.
      // Otherwise resolve the signed-in owner before merge, preserving signup timing.
      const haveEligible=readLocalCharacters(window.localStorage).some(c=>cloudUploadEligible(c.id));
      const expectedOwner=haveEligible?await ownerNow():undefined;
      const result=await mergeLocalIntoCloud(window.localStorage,{
        listMine:async()=>await client!.query(anyApi.characters.listMine,{}) as { _id:string; characterId:string; revision:number }[],
        getJson:async id=>String((await client!.query(anyApi.characters.getMineForDownload,{id}) as AnyDoc).originalJson),
        createOnly:async raw=>{
          // Re-check immediately before the mutation if a character changed during the merge.
          if(!isNativeCloudSyncEligible(raw))throw Error("LOCAL_ONLY_MODE_CLOUD_DISABLED");
          const currentOwner=await ownerNow();
          if(syncEnabled&&currentOwner!==expectedOwner)throw Error("ACCOUNT_CHANGED");
          guardLocal(decodeSave(raw).id,currentOwner);
          return await upload({originalJson:raw,expectedRevision:null,...(currentOwner?{expectedOwnerId:currentOwner}:{})});
        },
      },id=>cloudUploadEligible(id)&&(!syncEnabled||!!expectedOwner&&canUseLocalCharacter(localStorage,id,expectedOwner)));
      setMergeSummary(result);
      setMessage(`合併完成：新增 ${result.added} 位、已存在且相同 ${result.identical} 位、需要確認 ${result.conflicts.length} 位、失敗 ${result.failed.length} 位、未支援舊存檔 ${result.unsupported} 位。本機資料完全保留。`);
    }catch(e){setMessage((e instanceof Error?e.message:"合併失敗")+" 本機角色仍保留，請稍後重試。");}
    finally{setPending(false);}
  };
  useEffect(()=>{
    if(!autoMergeAfterSignup||autoMergeStarted.current)return;
    autoMergeStarted.current=true;
    onAutoMergeHandled();
    void mergeAllLocal();
    // Signup intent is consumed once; login never starts a merge by itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[autoMergeAfterSignup]);
  const uploadChecked=async(raw:string)=>{
    const native=extractNativeSave(raw);
    // Protect both uploaded JSON files and the local roster before any Cloud read or mutation.
    if(!isManualCloudUploadEligible(native))throw Error("UNSUPPORTED_CLOUD_SAVE_MODE");
    const meta=decodeSave(native);
    const expectedOwner=await ownerNow();
    guardLocal(meta.id,expectedOwner);
    const scope=readWowCharacterScope(native);
    if(scope){
      // A client cannot self-grant a paid DLC; authenticate campaign membership
      // and verify the original private source bytes before every manual upload.
      const row=await client!.query(anyApi.wowRules.getForCampaign,{campaignId:scope.campaignId}) as WowPrivateRuleProviderRow|null;
      assertWowProviderBinding(scope,row&&{...row,campaignId:scope.campaignId});
      await verifyWowPrivateRuleProvider(row!);
      if((await ownerNow())!==expectedOwner)throw Error("ACCOUNT_CHANGED");
    }
    const existing=itemList.find(x=>x.characterId===meta.id);
    if(existing){
      const current=await client!.query(anyApi.characters.getMineForDownload,{id:existing._id}) as AnyDoc;
      // A manual JSON upload must not downgrade a cloud row created in a newer/entitled mode.
      assertManualCloudUpdateCompatible(String(current.originalJson),native);
      if(current.originalJson===native)throw Error("雲端已經有相同存檔，不需要再次上傳。");
      if(!window.confirm("雲端已有這位角色的另一個版本，確定要以本機版本覆寫？建議先下載雲端 JSON 備份。"))throw Error("已取消覆寫，雲端資料未變更。");
      guardLocal(meta.id,expectedOwner);
      await upload({originalJson:native,expectedRevision:current.revision,...(expectedOwner?{expectedOwnerId:expectedOwner}:{})});
    }else{
      await upload({originalJson:native,expectedRevision:null,...(expectedOwner?{expectedOwnerId:expectedOwner}:{})});
    }
  };
  const loadFile=async(file?:File)=>{
    if(!file)return;
    await run(async()=>uploadChecked(await file.text()),"角色已儲存至雲端，原始角色 JSON 保持不變。");
  };
  const uploadFromLocal=async(character:LocalCharacter)=>{
    await run(async()=>uploadChecked(readLocalRaw(window.localStorage,character.id)),"已從本機角色庫儲存到雲端。");
  };
  const saveCloudToLocal=async(id:string)=>{
    await run(async()=>{
      const cloud=await client!.query(anyApi.characters.getMineForDownload,{id}) as AnyDoc;
      const raw=String(cloud.originalJson);
      const expectedOwner=await ownerNow();
      if(expectedOwner&&String(cloud.ownerId)!==expectedOwner)throw Error("帳號已切換，已取消讀回。");
      guardLocal(decodeSave(raw).id,expectedOwner);
      const result=importCloudSaveToLocal(window.localStorage,raw);
      if(result.status==="conflict"){
        if(!window.confirm("本機已存在相同角色 ID 的不同存檔。為避免覆蓋本機角色，是否將雲端角色另存成副本？"))throw Error("已取消，本機角色保持不變。");
        const copy=importCloudSaveToLocal(window.localStorage,raw,"copy",()=>{
          return newCharacterCopyId();
        });
        if(copy.status!=="copied")throw Error("副本建立失敗");
      }else if(result.status==="identical"){
        throw Error("這位角色已存在於此裝置，本機資料沒有變更。");
      }
      refreshLocal();
    },"角色已存回本機角色庫。請回到同網域的創角頁重新整理並開啟角色庫讀取。");
  };
  const openCloudCharacter=async(id:string)=>{
    if(pending)return;
    setPending(true);setMessage("");
    try {
      const cloud=await client!.query(anyApi.characters.getMineForDownload,{id}) as AnyDoc;
      const raw=String(cloud.originalJson);
      const expectedOwner=await ownerNow();
      if(expectedOwner&&String(cloud.ownerId)!==expectedOwner)throw Error("帳號已切換，已取消開啟。");
      guardLocal(decodeSave(String(cloud.originalJson)).id,expectedOwner);

      if(syncEnabled&&expectedOwner&&isNativeCloudSyncEligible(raw)){
        // Open the authoritative character, not a duplicate. A conflict must
        // preserve the local and cloud saves and require deliberate resolution.
        const api:CloudApi={
          list:async()=>await client!.query(anyApi.characters.listMine,{}) as any,
          read:async recordId=>await client!.query(anyApi.characters.getMineForDownload,{id:recordId}) as CloudRecord,
          upload:async args=>await client!.mutation(anyApi.characters.upload,args) as {id:string;revision:number}
        };
        const opened=await readNativeCloudSave(localStorage,api,expectedOwner, id,()=>ownerRef.current===expectedOwner);
        if(ownerRef.current!==expectedOwner)throw Error("ACCOUNT_CHANGED");
        rememberSyncSession(expectedOwner,opened.characterId);
        sessionStorage.removeItem(WOW_PRIVATE_RULE_STAGE_KEY);
        location.assign("../index.html?view=sheet");
        return;
      }

      const scope=readWowCharacterScope(raw);
      if(scope){
        const provider=await client!.query(anyApi.wowRules.getForCampaign,{campaignId:scope.campaignId}) as WowPrivateRuleProviderRow|null;
        assertWowProviderBinding(scope,provider&&{...provider,campaignId:scope.campaignId});
        await stageWowPrivateRulesForCreator(window.sessionStorage,scope.campaignId,provider!);
      }else{
        window.sessionStorage.removeItem(WOW_PRIVATE_RULE_STAGE_KEY);
      }
      const opened=stageCloudCharacterForOpen(
        window.localStorage, raw,
        ()=>window.confirm("本機已有這位角色的其他版本。為保留雙方資料，是否將雲端角色另存成副本並開啟？"),
        newCharacterCopyId,
      );
      if(!opened.id)throw Error("角色無法開啟");
      window.location.assign(scope?"../index.html?view=sheet&wow-private=1":"../index.html?view=sheet");
    }catch(e){
      window.sessionStorage.removeItem(WOW_PRIVATE_RULE_STAGE_KEY);
      setMessage(String(e).includes("LOCAL_REVISION_CONFLICT")?"\u6b64\u89d2\u8272\u6709\u672c\u6a5f\u8207\u96f2\u7aef\u4e0d\u540c\u7684\u7de8\u8f2f\uff0c\u96d9\u65b9\u5df2\u4fdd\u7559\uff0c\u8acb\u5148\u5099\u4efd\u4e26\u78ba\u8a8d\u7248\u672c\u3002":e instanceof Error?e.message:"無法開啟雲端角色");
    }
    finally{setPending(false);}
  };
  const download=async(id:string,name:string)=>{
    await run(async()=>{
      const raw=await new Promise<string>((resolve,reject)=>{
        // useQuery data is deliberately metadata-only. User JSON download via protected query below.
        const clientRef=client;if(!clientRef){reject(Error("尚未連線"));return;}
        clientRef.query(anyApi.characters.getMineForDownload,{id}).then((r:any)=>resolve(r.originalJson),reject);
      });
      downloadJson(raw,name);
    },"角色 JSON 已準備下載。");
  };
  const joinByInvite=async()=>{
    if(pending)return;
    const normalized=normalizeInviteCode(inviteCode);
    if(!normalized){setMessage("請輸入 5 碼英數邀請碼（舊版邀請碼仍可使用）。");return;}
    setPending(true);setMessage("");
    try{
      const result=await join({codeHash:await sha256(normalized),clientProtocol:"v2"});
      if(result.status==="rate_limited")throw Error("邀請碼嘗試次數過多，請 10 分鐘後再試。");
      if(result.status==="owner")throw Error("你已經是這個戰役的 GM，不需要加入。");
      if(result.status!=="joined"||!result.campaignId)throw Error("邀請碼無效、已撤銷或已過期，請向 GM 確認目前使用的邀請碼。");
      setInviteCode("");
      const cleanUrl=new URL(window.location.href);
      if(cleanUrl.searchParams.has("invite")){
        cleanUrl.searchParams.delete("invite");
        window.history.replaceState(null,"",cleanUrl.pathname+cleanUrl.search+cleanUrl.hash);
      }
      openSharePanel(String(result.campaignId));
      setMessage("加入成功！已打開分享角色區，選擇要讓主持人查看的角色。");
    }catch(e){setMessage(e instanceof Error?e.message:"加入戰役失敗");}
    finally{setPending(false);}
  };
  return <><header className="topbar"><span className="eyebrow">D&D 5R｜雲端卷宗</span><SiteAccountLinks root="../" current="vault"/><div className="topbar-actions"><a href="../index.html?view=sheet" aria-label="返回角色卡">返回角色卡</a><button type="button" disabled={pending} onClick={()=>{clearSyncSession();void signOut();}}>登出</button></div></header>
    <main>
      <section className="hero"><h1>我的冒險角色庫</h1><p>換裝置時，用同一個帳號登入，在「我的角色」按「開啟角色」就能接著玩。編輯後會先存到本機。{import.meta.env.VITE_ENABLE_GOOGLE_AUTH==="true"?"只有已啟用自動同步的角色會自動更新。其他角色請手動儲存到雲端。":"請手動儲存到雲端，讓其他裝置讀到最新版本。"}</p></section>
      {wantWowCreator&&<section className="panel" id="wow-campaign-setup">
        <h2>魔獸世界 DLC｜檢查戰役授權</h2>
        {campaigns===undefined&&<p role="status">正在檢查此帳號可使用的戰役…</p>}
        {campaigns!==undefined&&campaignCount===0&&<p className="notice" role="status">這個帳號目前沒有可使用的戰役，因此還不能載入 WoW 職業。{myRole==="admin"?"請在下方建立或選擇你主持的戰役，再由 GM 為該戰役掛載一次私人規則。":"請在下方輸入 GM 提供的邀請碼加入戰役；由 GM 為該戰役安裝私人規則。"}</p>}
        {campaigns!==undefined&&campaignCount>0&&<p role="status">已找到 {campaignCount} 個你主持或參加的戰役。{autoOpenOnlyCampaign?"正在確認唯一戰役是否已授權；有規則會直接繼續 WoW 創角。":"請從下方戰役選擇已掛載 WoW 私人規則的一團。"} 沒有「使用本團 WoW 規則創角」按鈕，就表示該團尚未安裝規則，並不是你漏按。</p>}
        <p className="hint">私人規則必須由該戰役的 GM 授權一次；一般玩家不需要上傳付費內容。若尚未安裝，請 GM 在下方該戰役操作「掛載／更新 WoW 私人規則」。</p>
        <a href="#wow-campaign-list">查看戰役與授權操作</a>
      </section>}
      {message&&<p className="message" role="status">{message}</p>}
      {mergeSummary&&(mergeSummary.conflicts.length>0||mergeSummary.failed.length>0)&&<p className="notice" role="status">尚需處理：{mergeSummary.conflicts.map(x=>x.name).join("、")||"無衝突"}；失敗：{mergeSummary.failed.map(x=>x.name).join("、")||"無"}。可手動選擇角色上傳；遇到雲端版本不同時，系統會先要求確認。</p>}
      <section className="panel vault-characters"><div className="vault-section-head"><div><h2>我的角色 <small>{itemList.length} 位</small></h2><p>平常只要按「開啟角色」。2014／2024 原版角色啟用同步後，其他裝置會自動收到完整更新。</p></div><span className="vault-sync-badge">同帳號・同一份角色</span></div>
        {list===undefined?<p>讀取角色清單中…</p>:itemList.length===0?<div className="vault-empty-start"><strong>雲端還沒有角色</strong><p>{localCharacters.length>0?("這台裝置找到 "+localCharacters.length+" 位本機角色，可以先把可支援的角色加入雲端。"):"先回角色卡建立或開啟角色，再從角色卡啟用跨裝置同步。"}</p>{localCharacters.length>0&&<button type="button" className="primary-action" disabled={pending} onClick={()=>void mergeAllLocal()}>把本機角色加入雲端</button>}<a href="../index.html?view=sheet">回角色卡</a></div>:<div className="items vault-character-list">
          {itemList.map((x:AnyDoc)=><article className="item vault-character-card" key={String(x._id)}><div><strong>{x.displayName || "未命名冒險者"}</strong><span>{x.ruleset} 規則・Save v{x.saveVersion}</span></div><div className="actions vault-primary-actions">
            <button className="primary-action" disabled={pending} onClick={()=>void openCloudCharacter(x._id)}>{pending?"處理中…":"開啟角色"}</button>
            <details className="character-more"><summary>更多操作</summary><div className="character-more-actions">
              <button disabled={pending} onClick={()=>void download(x._id,x.displayName || "角色")}>下載 JSON 備份</button>
              <button disabled={pending} onClick={()=>void saveCloudToLocal(x._id)}>存回這台裝置</button>
              <button className="danger" disabled={pending} onClick={()=>{if(confirm("確認刪除雲端角色？本機 JSON 不會受影響。"))void run(()=>remove({id:x._id,expectedRevision:x.revision}),"已刪除雲端角色");}}>刪除雲端角色</button>
              <small>雲端版本 {x.revision}</small>
            </div></details>
          </div></article>)}
        </div>}
        <details className="advanced-tools">
          <summary>備份、匯入與手動同步</summary>
          <p className="hint">一般跨裝置使用不需要這裡。JSON、房規／生活專長、WoW 或救援資料時再展開。</p>
          <label className="upload-label">選擇原生角色 JSON，儲存至雲端
            <input type="file" accept=".json,application/json" disabled={pending} onChange={e=>{const f=e.target.files?.[0];void loadFile(f);e.target.value="";}}/>
          </label>
          <div className="local-roster"><p className="hint" role="note">2014／2024 原版可使用自動同步；2024 生活專長／房規與 WoW DLC 仍由此頁明確手動儲存。不同模式不得覆寫同一角色 ID；WoW 必須先具備戰役授權。</p><div className="local-heading"><h3>這台裝置的本機角色 <small>{localCharacters.length} 位</small></h3><button type="button" disabled={pending} onClick={refreshLocal}>重新掃描</button><button type="button" disabled={pending||localCharacters.length===0} onClick={()=>void mergeAllLocal()}>加入可支援角色</button></div>
            {localCharacters.length===0?<p className="empty">此網域尚未找到可直接讀取的 v9-v12 角色，本機資料不受影響。</p>:
            <div className="items">{localCharacters.map(c=><article className="item" key={c.id}><div><strong>{c.name}</strong><span>{c.ruleset} 規則・Save v{c.saveVersion}</span></div><div className="actions"><button type="button" disabled={pending||!manualUploadEligible(c.id)} title={!manualUploadEligible(c.id)?"此角色僅支援本機存檔；請匯出 JSON 備份":undefined} onClick={()=>void uploadFromLocal(c)}>手動儲存到雲端</button></div></article>)}</div>}
          </div>
        </details>
      </section>
      <section className="panel campaign-hub" id="wow-campaign-list"><div className="campaign-hub-head"><div><h2>跑團戰役與 DM</h2><p>玩家用邀請碼加入；GM 在自己的戰役卡產生一組碼，就可以直接分享給整桌玩家。</p></div></div>
        <div className="campaign-join-card" id="campaign-join">
          <div><span className="campaign-role-badge">玩家加入</span><h3>輸入 GM 的邀請碼</h3><p>同一組邀請碼可以給整團使用，不會因第一位玩家加入就失效。</p></div>
          <form className="campaign-join-form" onSubmit={e=>{e.preventDefault();void joinByInvite();}}>
            <input className="join-code-input" value={inviteCode} maxLength={64} onChange={e=>setInviteCode(e.target.value.toUpperCase())} placeholder="例如：9AUET" aria-label="戰役邀請碼" autoComplete="off" spellCheck={false}/>
            <button className="primary-action" disabled={pending||!inviteCode.trim()} type="submit">{pending?"處理中…":"加入戰役"}</button>
          </form>
          {inviteFromUrl&&normalizeInviteCode(inviteCode)===inviteFromUrl&&<p className="invite-link-prefill" role="status">邀請連結已幫你填好邀請碼；確認後按「加入戰役」。系統不會自動加入。</p>}
          <small>5 碼英文字母＋數字，不分大小寫；有效 24 小時。GM 撤銷或到期後才會失效，舊版長邀請碼在有效期內仍可使用。</small>
        </div>
        {myRole==="admin"?<details className="campaign-create-tools"><summary>建立新戰役</summary><form className="inline-form" onSubmit={e=>{e.preventDefault();void run(async()=>{await create({name:campaignName.trim()});setCampaignName("");},"戰役已建立");}}><input value={campaignName} maxLength={80} onChange={e=>setCampaignName(e.target.value)} placeholder="戰役名稱" aria-label="戰役名稱"/><button type="submit" disabled={pending||campaignName.trim().length<2}>建立戰役</button></form></details>:<p className="hint">玩家帳號可加入 GM 邀請的戰役並分享角色；只有已授權的 GM 帳號能建立新戰役。</p>}
        <h3>我主持的戰役</h3><div className="items campaign-list">
          {(campaigns?.owned??[]).map((c:AnyDoc)=><article className="item campaign-host-card" key={c._id}>
            <div className="campaign-card-head"><div><span className="campaign-role-badge">GM</span><strong>{c.name}</strong></div><CampaignRosterButton campaignId={c._id} onOpen={()=>setDmCampaign(c._id)}/></div>
            <CampaignInvitePanel campaignId={c._id} campaignName={c.name}/>
            <WowRulesPanel campaignId={c._id} owner creatorIntent={wantWowCreator} autoStart={autoOpenOnlyCampaign} />
          </article>)}
          {!campaigns?.owned?.length&&<p className="empty">尚未建立戰役。</p>}
        </div>
        <h3>我參加的戰役</h3><div className="items campaign-list">
          {(campaigns?.joined??[]).map((c:AnyDoc)=><article className="item campaign-player-card" key={c._id}><div><span className="campaign-role-badge">玩家</span><strong>{c.name}</strong></div><div className="actions"><CampaignShareButton campaignId={c._id} onOpen={()=>openSharePanel(c._id)}/><button type="button" onClick={()=>openTablePanel(c._id)}>進入跑團桌</button><button className="danger" disabled={pending} onClick={()=>{if(confirm("退出戰役會立刻解除所有角色分享，確定嗎？"))void run(()=>leave({campaignId:c._id}),"已退出，角色分享已撤銷");}}>退出戰役</button></div><WowRulesPanel campaignId={c._id} creatorIntent={wantWowCreator} autoStart={autoOpenOnlyCampaign}/></article>)}
          {!campaigns?.joined?.length&&<p className="empty">尚未加入戰役。</p>}
        </div>
        {selectedCampaign && <SharePanel key={selectedCampaign} campaignId={selectedCampaign} characters={itemList} onClose={()=>setSelectedCampaign("")} />}
        {tableCampaign && campaigns?.joined?.some((c:AnyDoc)=>String(c._id)===tableCampaign) && <div id="campaign-table-panel" className="inner-panel" tabIndex={-1}><button className="close" onClick={()=>setTableCampaign("")}>關閉</button><h4>跑團桌</h4><p>聊天、公開／私密／秘密骰與團隊戰利品都在這裡；角色卡仍在主站跑團狀態操作，不另建一套角色狀態。</p><TableBoundary><CampaignTable campaignId={tableCampaign} isGm={false}/></TableBoundary></div>}
        {myRole==="admin" && dmCampaign && campaigns?.owned?.some((c:AnyDoc)=>String(c._id)===String(dmCampaign)) && <DmPanel key={dmCampaign} campaignId={dmCampaign} initialCharacterId={String(dmCampaign)===dmCampaignIntent?dmCharacterIntent:""} onClose={closeDmPanel}/>}
      </section>
    </main></>;
}

function CampaignShareButton({campaignId,onOpen}:{campaignId:string;onOpen:()=>void}) {
  const shares=useQuery(anyApi.campaigns.myShares,{campaignId}) as AnyDoc[]|undefined;
  const count=shares?.length??0;
  return <button className={`campaign-share-button${count>0?" has-shares":""}`} type="button" onClick={onOpen} aria-label={shares===undefined?"正在讀取角色分享狀態":`分享角色給 DM，目前已分享 ${count} 位`}>分享角色給 DM <span className="campaign-share-count">{shares===undefined?"…":count}</span></button>;
}

function CampaignRosterButton({campaignId,onOpen}:{campaignId:string;onOpen:()=>void}) {
  const roster=useQuery(anyApi.campaigns.dmRoster,{campaignId}) as AnyDoc[]|undefined;
  const count=roster?.length??0;
  return <button className="campaign-roster-button" type="button" onClick={onOpen} aria-label={roster===undefined?"正在讀取團員角色":`團員角色，已分享 ${count} 張角色卡`}>團員角色 {roster===undefined?<span className="campaign-roster-count">…</span>:<span className="campaign-roster-count">{count}</span>}</button>;
}

function CampaignInvitePanel({campaignId,campaignName}:{campaignId:string;campaignName:string}) {
  const invites=useQuery(anyApi.campaigns.listInvites,{campaignId}) as AnyDoc[]|undefined;
  const issue=useMutation(anyApi.campaigns.issueInvite);
  const revoke=useMutation(anyApi.campaigns.revokeInvite);
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState("");
  const [latest,setLatest]=useState<{id:string;code:string;expiresAt:number}|null>(null);
  const [showQr,setShowQr]=useState(false);
  const [presentQr,setPresentQr]=useState(false);
  const [now,setNow]=useState(()=>Date.now());
  useEffect(()=>{const timer=window.setInterval(()=>setNow(Date.now()),60000);return()=>window.clearInterval(timer);},[]);
  const active=(invites??[]).filter(x=>!x.revokedAt&&Number(x.expiresAt)>now).sort((a,b)=>Number(a.expiresAt)-Number(b.expiresAt));
  const fmt=(ts:number)=>new Intl.DateTimeFormat("zh-TW",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit",hour12:false}).format(new Date(ts));
  const remaining=(ts:number)=>{const mins=Math.max(0,Math.ceil((ts-now)/60000));if(mins>=60){const hours=Math.floor(mins/60),rest=mins%60;return rest?`剩 ${hours} 小時 ${rest} 分`:`剩 ${hours} 小時`;}return `剩 ${mins} 分`;};
  const inviteUrl=latest?(()=>{const url=new URL("./",window.location.href);url.search="";url.hash="";url.searchParams.set("invite",latest.code);return url.href;})():"";
  const createInvite=async(replaceExisting=false)=>{
    if(busy)return;
    if(replaceExisting&&active.length>0&&!window.confirm("換新邀請碼後，目前所有舊邀請碼與舊邀請連結都會立即失效。確定換新嗎？"))return;
    setBusy(true);setNotice("");
    const oldInviteIds=replaceExisting?active.map(x=>String(x._id)):[];
    try{
      for(let attempt=0;attempt<4;attempt++){
        const code=makeInviteCode();
        const expiresAt=Date.now()+24*3600000;
        try{
          const inviteId=await issue({campaignId,codeHash:await sha256(code),expiresAt});
          if(oldInviteIds.length){
            const results=await Promise.allSettled(oldInviteIds.map(inviteId=>revoke({campaignId,inviteId})));
            if(results.some(x=>x.status==="rejected"))setNotice("新邀請碼已建立，但有舊碼撤銷失敗；請在下方有效碼管理確認。");
            else setNotice("已換成新的多人邀請碼，先前所有舊碼與舊連結都已停用。");
          }else setNotice("邀請碼已建立。這一組可以直接傳給所有玩家。");
          setLatest({id:String(inviteId),code,expiresAt});
          setShowQr(false);setPresentQr(false);
          return;
        }catch(error){
          if(!String(error).includes("INVITE_ALREADY_EXISTS"))throw error;
        }
      }
      throw Error("邀請碼重複，請再試一次。");
    }catch(e){setNotice(e instanceof Error?e.message:"無法建立邀請碼，請重試");}
    finally{setBusy(false);}
  };
  const keepNewestInvite=async()=>{
    if(busy||active.length<2)return;
    const newest=[...active].sort((a,b)=>Number(b.createdAt)-Number(a.createdAt))[0];
    const old=active.filter(x=>String(x._id)!==String(newest._id));
    if(!window.confirm(`會撤銷 ${old.length} 組較舊邀請碼，只保留最新一組。確定嗎？`))return;
    setBusy(true);setNotice("");
    try{
      const results=await Promise.allSettled(old.map(x=>revoke({campaignId,inviteId:String(x._id)})));
      const failed=results.filter(x=>x.status==="rejected").length;
      setNotice(failed?`已整理邀請碼，但有 ${failed} 組舊碼撤銷失敗，請再試一次。`:"已撤銷舊邀請碼，現在只保留最新一組。");
    }finally{setBusy(false);}
  };
  const revokeOne=async(inviteId:string)=>{
    if(busy)return;
    setBusy(true);setNotice("");
    try{
      await revoke({campaignId,inviteId});
      if(latest?.id===String(inviteId)){setLatest(null);setShowQr(false);setPresentQr(false);}
      setNotice("這組邀請碼已撤銷，之後不能再用來加入。");
    }catch(e){setNotice(e instanceof Error?e.message:"撤銷失敗，請重試");}
    finally{setBusy(false);}
  };
  const copyLatest=async()=>{
    if(!latest)return;
    try{
      if(!navigator.clipboard?.writeText)throw Error("CLIPBOARD_UNAVAILABLE");
      await navigator.clipboard.writeText(latest.code);
      setNotice("邀請碼已複製，可以直接貼給所有玩家。");
    }catch{setNotice("瀏覽器無法自動複製，請手動選取上方邀請碼。");}
  };
  const copyInviteLink=async()=>{
    if(!latest||!inviteUrl)return;
    try{
      if(!navigator.clipboard?.writeText)throw Error("CLIPBOARD_UNAVAILABLE");
      await navigator.clipboard.writeText(inviteUrl);
      setNotice("邀請連結已複製。玩家點開後會自動填好邀請碼，再按一次「加入戰役」即可。");
    }catch{setNotice("瀏覽器無法自動複製邀請連結，請改用複製邀請碼。");}
  };
  const shareLatest=async()=>{
    if(!latest)return;
    const text=`加入 D&D 戰役「${campaignName}」\n邀請碼：${latest.code}\n此碼可供所有玩家使用，有效到 ${fmt(latest.expiresAt)}。\n點開邀請連結會自動填碼，但仍需按「加入戰役」確認。`;
    if(navigator.share){
      try{await navigator.share({title:"D&D 戰役邀請",text,url:inviteUrl});setNotice("已開啟系統分享選單。");}
      catch(e){if(e instanceof DOMException&&e.name==="AbortError")return;setNotice("分享未完成，可以改用複製邀請連結。");}
      return;
    }
    await copyInviteLink();
  };
  useEffect(()=>{
    if(!presentQr)return;
    const previous=document.body.style.overflow;
    const onKey=(event:KeyboardEvent)=>{if(event.key==="Escape")setPresentQr(false);};
    document.body.style.overflow="hidden";
    window.addEventListener("keydown",onKey);
    return()=>{document.body.style.overflow=previous;window.removeEventListener("keydown",onKey);};
  },[presentQr]);
  return <div className="campaign-invite-panel">
    <div className="campaign-invite-summary">
      <div><strong>邀請玩家</strong><span>{active.length>0?`目前有 ${active.length} 組有效邀請碼・${remaining(Number(active[0].expiresAt))}`:"目前沒有有效邀請碼"}</span></div>
      <div className="campaign-invite-primary-actions"><button className="primary-action" type="button" disabled={busy} onClick={()=>void createInvite(false)}>{busy?"處理中…":"取得多人邀請碼"}</button>{active.length>0&&<button type="button" disabled={busy} onClick={()=>void createInvite(true)}>換新碼並停用舊碼</button>}</div>
    </div>
    {latest&&<div className="invite-code-card" role="status">
      <div className="invite-code-meta"><span className="invite-status-badge">24 小時・多人共用</span><small><strong className="invite-time-left">{remaining(latest.expiresAt)}</strong>・有效到 {fmt(latest.expiresAt)}</small></div>
      <code>{latest.code}</code>
      <p>把這一組傳給整桌玩家即可；第一個人加入後，其他人仍可繼續使用。</p>
      <div className="invite-code-actions"><button className="invite-link-action" type="button" onClick={()=>void copyInviteLink()}>複製邀請連結</button><button type="button" onClick={()=>void copyLatest()}>複製邀請碼</button><button type="button" onClick={()=>void shareLatest()}>分享給玩家</button><button type="button" aria-expanded={showQr} onClick={()=>setShowQr(v=>!v)}>{showQr?"收起 QR Code":"顯示 QR Code"}</button><button className="invite-present-action" type="button" aria-haspopup="dialog" onClick={()=>setPresentQr(true)}>全螢幕 QR 開團</button><button className="danger" type="button" disabled={busy} onClick={()=>void revokeOne(latest.id)}>撤銷此碼</button></div>
      {showQr&&inviteUrl&&<div className="invite-qr-wrap"><InviteQrCanvas value={inviteUrl}/><p>玩家用手機相機掃描後會開啟邀請連結並自動填碼；仍需本人按「加入戰役」確認。</p></div>}
      {presentQr&&inviteUrl&&<div className="invite-presenter" role="dialog" aria-modal="true" aria-label={`戰役「${campaignName}」全螢幕邀請 QR Code`}>
        <div className="invite-presenter-card">
          <button className="invite-presenter-close" type="button" autoFocus onClick={()=>setPresentQr(false)}>結束投影</button>
          <span className="invite-presenter-kicker">掃碼加入戰役</span>
          <h2>{campaignName}</h2>
          <InviteQrCanvas value={inviteUrl}/>
          <div className="invite-presenter-code"><span>邀請碼</span><code>{latest.code}</code></div>
          <p className="invite-presenter-time">{remaining(latest.expiresAt)}・有效到 {fmt(latest.expiresAt)}</p>
          <p className="invite-presenter-help">用手機相機掃描 QR Code，登入後會自動填好邀請碼；玩家仍需自己按「加入戰役」。</p>
          <div className="invite-presenter-actions"><button type="button" onClick={()=>void copyInviteLink()}>複製邀請連結</button><button type="button" onClick={()=>void copyLatest()}>複製 5 碼</button></div>
          <small>按 Esc 或右上角「結束投影」返回管理畫面。</small>
        </div>
      </div>}
      <small>邀請連結與 QR Code 都只會預填邀請碼，不會自動加入。基於安全，重新整理後不會再次顯示明碼；已傳給玩家的碼或連結仍會維持有效直到到期或撤銷。</small>
    </div>}
    {!latest&&active.length>0&&<p className="invite-existing-note">已有有效邀請碼。若你手邊還有原本的 5 碼，直接繼續分享即可；如果找不到明碼，可以產生新碼，再到下方撤銷舊碼。</p>}
    {active.length>1&&<div className="invite-warning"><span>目前同時有 {active.length} 組有效碼，全部都能加入這個戰役。</span><button type="button" disabled={busy} onClick={()=>void keepNewestInvite()}>只保留最新一組</button></div>}
    {active.length>0&&<details className="invite-management"><summary>管理有效邀請碼（{active.length}）</summary><div className="invite-management-list">
      {active.map((x:AnyDoc)=><div className="invite-management-row" key={String(x._id)}><div><strong>有效邀請碼</strong><span>建立 {fmt(Number(x.createdAt))}・{remaining(Number(x.expiresAt))}・到期 {fmt(Number(x.expiresAt))}</span></div><button className="danger" type="button" disabled={busy} onClick={()=>void revokeOne(String(x._id))}>撤銷</button></div>)}
    </div></details>}
    {notice&&<p className="invite-feedback" role="status">{notice}</p>}
  </div>;
}

function WowRulesPanel({campaignId,owner=false,creatorIntent=false,autoStart=false}:{
  campaignId:string;owner?:boolean;creatorIntent?:boolean;autoStart?:boolean;
}) {
  const rules=useQuery(anyApi.wowRules.getForCampaign,{campaignId}) as AnyDoc|null|undefined;
  const autoAttempted=useRef(false);
  const upsert=useMutation(anyApi.wowRules.upsertForCampaign);
  const removeRules=useMutation(anyApi.wowRules.removeForCampaign);
  const [message,setMessage]=useState("");
  const [pending,setPending]=useState(false);
  const upload=async(files?:FileList|null)=>{
    if(!files||files.length!==2||pending){if(files&&files.length!==2)setMessage("請同時選擇 manifest 與 private content bundle 兩個 JSON。");return;}
    setPending(true);setMessage("");
    try{
      const raws=await Promise.all([...files].map(file=>file.text()));
      const parsed=raws.map(raw=>{try{return JSON.parse(raw)}catch{return null}});
      const manifestIndex=parsed.findIndex(x=>x?.dlcId==="wow-2026"&&Array.isArray(x?.levels)&&Array.isArray(x?.progressionRows));
      const bundleIndex=parsed.findIndex(x=>x?.scope==="P0_PRIVATE_LV1_3_CONTENT");
      if(manifestIndex<0||bundleIndex<0||manifestIndex===bundleIndex)throw Error("請選擇正確的 manifest 與 private content bundle。");
      const manifestJson=raws[manifestIndex],contentBundleJson=raws[bundleIndex];
      const [manifestSha,contentBundleSha]=await Promise.all([sha256Text(manifestJson),sha256Text(contentBundleJson)]);
      const candidate={manifestJson,contentBundleJson,manifestSha,contentBundleSha,sourceSnapshotSha:WOW_PRIVATE_LV1_3_SOURCE_SNAPSHOT_SHA256,revision:rules?.revision??1,updatedAt:Date.now()};
      await verifyWowPrivateRuleProvider(candidate);
      await upsert({campaignId,manifestJson,contentBundleJson,manifestSha,contentBundleSha,expectedRevision:rules?.revision??null});
      setMessage("本團 WoW Lv1–3 私人規則與完整能力內容已更新。");
    }catch(e){setMessage(e instanceof Error?e.message:"私人規則掛載失敗");}
    finally{setPending(false);}
  };
  const activate=async()=>{
    if(!rules||pending)return;
    setPending(true);setMessage("");
    try{
      await stageWowPrivateRulesForCreator(window.sessionStorage,campaignId,{manifestJson:String(rules.manifestJson),contentBundleJson:String(rules.contentBundleJson),manifestSha:String(rules.manifestSha),contentBundleSha:String(rules.contentBundleSha),sourceSnapshotSha:String(rules.sourceSnapshotSha),revision:Number(rules.revision),updatedAt:Number(rules.updatedAt)});
      window.location.assign("../index.html?view=creator&wow-private=1");
    }catch(e){setMessage(e instanceof Error?e.message:"無法啟用本團 WoW 規則");setPending(false);}
  };
  useEffect(()=>{
    // Only the single campaign already visible to this signed-in user can
    // continue automatically. Never grant access based on a URL parameter.
    if(!autoStart||!rules||autoAttempted.current)return;
    autoAttempted.current=true;
    void activate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[autoStart,rules?.revision]);
  const remove=async()=>{
    if(!owner||!rules||pending)return;
    if(!window.confirm("確認解除本戰役的 WoW 私人規則映射？玩家將無法再從本團啟用 WoW 創角。"))return;
    setPending(true);setMessage("");
    try{await removeRules({campaignId,expectedRevision:rules.revision});setMessage("已解除本團 WoW 私人規則映射。");}
    catch(e){setMessage(e instanceof Error?e.message:"解除失敗");}
    finally{setPending(false);}
  };
  const status=rules===undefined?"讀取 WoW 規則授權中…":rules?("WoW Lv1–3 私人規則 v"+rules.revision+" 已掛載"):"本團尚未掛載 WoW Lv1–3 私人規則";
  return <div className="wow-rules-panel">
    <span className="hint">{status}</span>
    {creatorIntent&&rules===null&&<p className="notice" role="status">{owner
      ?"這個戰役目前尚未安裝 WoW 規則，故無法出現創角按鈕。你是本團 GM：請使用下方「安裝本團 WoW 規則」，一次選取已取得授權的 manifest 與內容檔；驗證成功後可直接創角。"
      :"這個戰役還沒有 WoW 規則可用，因此不會顯示開始按鈕。請本團 GM 先在自己的帳號安裝私人規則；不需要你上傳任何檔案。"}</p>}
    <div className="actions">
      {rules&&<button type="button" disabled={pending} onClick={()=>void activate()}>使用本團 WoW 規則創角</button>}
      {owner&&<label className="upload-label">GM：安裝／更新本團 WoW 規則（一次選兩份原始檔）<input type="file" accept=".json,application/json" multiple disabled={pending} onChange={e=>{void upload(e.target.files);e.target.value="";}}/></label>}
      {owner&&rules&&<button type="button" className="danger" disabled={pending} onClick={()=>void remove()}>解除 WoW 規則</button>}
    </div>
    {message&&<p role="status" className="notice">{message}</p>}
    {rules&&<WowRenownPanel campaignId={campaignId} owner={owner}/>}
  </div>;
}
function SharePanel({campaignId,characters,onClose}:{campaignId:string;characters:AnyDoc[];onClose:()=>void}) {
  const [msg,setMsg]=useState("");
  const shares=useQuery(anyApi.campaigns.myShares,{campaignId}) as AnyDoc[]|undefined;
  const share=useMutation(anyApi.campaigns.share),unshare=useMutation(anyApi.campaigns.unshare);
  const ids=new Set((shares??[]).map(s=>String(s.characterId)));
  const onlyCharacter=characters.length===1?characters[0]:null;
  const onlyShared=onlyCharacter?ids.has(String(onlyCharacter._id)):false;
  const toggleShare=async(c:AnyDoc)=>{
    try{
      if(ids.has(String(c._id)))await unshare({campaignId,characterId:c._id});
      else await share({campaignId,characterId:c._id});
      setMsg("已更新分享權限");
    }catch{setMsg("操作失敗");}
  };
  return <div id="campaign-share-panel" className="inner-panel" tabIndex={-1}><button className="close" onClick={onClose}>關閉</button><h4>分享哪些角色給 DM</h4><p>選擇這個戰役要讓 DM 查看哪些雲端角色。只有你主動分享的角色會出現在主持人端；可隨時撤銷。</p><p className="share-summary" role="status">{shares===undefined?"正在確認分享狀態…":`已分享 ${ids.size} / ${characters.length} 位角色`}</p>{onlyCharacter&&!onlyShared&&<div className="share-one-tap"><div><strong>{onlyCharacter.displayName||"未命名冒險者"}</strong><span>這是你目前唯一的雲端角色，可以直接分享給 DM。</span></div><button className="primary-action" type="button" onClick={()=>void toggleShare(onlyCharacter)}>一鍵分享這位角色給 DM</button></div>}{characters.length===0&&<p className="notice">目前沒有雲端角色。請先回到上方「我的角色」，按「合併本機角色到雲端」或上傳 JSON，再回來選擇分享。</p>}{characters.map(c=><div className={`item share-row${ids.has(String(c._id))?" is-shared":""}`} key={c._id}><span>{c.displayName || "未命名冒險者"}（{c.ruleset}）<br/><small>{ids.has(String(c._id))?"已分享給 DM":"未分享"}・雲端修訂 {c.revision}{c.updatedAt?`・最後更新 ${new Intl.DateTimeFormat("zh-TW",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit",hour12:false}).format(new Date(Number(c.updatedAt)))}`:""}</small></span><button aria-pressed={ids.has(String(c._id))} onClick={()=>void toggleShare(c)}>{ids.has(String(c._id))?"已分享・點此撤銷":"分享給 DM"}</button></div>)}{msg&&<p role="status">{msg}</p>}{characters.filter(c=>ids.has(String(c._id))).map(c=><WowRenownPanel key={c._id} campaignId={campaignId} characterId={c._id} characterName={c.displayName||"角色"}/>)}</div>;
}
function DmRosterStatsProbe({campaignId,row,onDone}:{campaignId:string;row:AnyDoc;onDone:(stats:DmCanonicalStats|null)=>void}) {
  const [raw,setRaw]=useState<string|null>(null);
  const done=useRef(false),doneRef=useRef(onDone);doneRef.current=onDone;
  const finish=(stats:DmCanonicalStats|null)=>{if(done.current)return;done.current=true;doneRef.current(stats);};
  useEffect(()=>{
    let active=true;setRaw(null);done.current=false;
    const revision=Number(row.revision);
    if(!Number.isSafeInteger(revision)||revision<1){finish(null);return()=>{active=false};}
    void client!.query(anyApi.campaigns.dmReadShared,{campaignId,characterId:row.id}).then((shared:AnyDoc)=>{
      if(!active)return;
      const projected=projectDmSheet(String(shared.originalJson));
      if(Number(shared.revision)!==revision||projected.id!==row.characterId||projected.id!==String(shared.characterId)||projected.ruleset!==row.ruleset||projected.ruleset!==shared.ruleset)throw Error("SHARED_SAVE_MISMATCH");
      setRaw(String(shared.originalJson));
    }).catch(()=>{if(active)finish(null);});
    return()=>{active=false;};
  },[campaignId,row.id,row.characterId,row.ruleset,row.revision]);
  return raw?<DmNativeSheet raw={raw} statsOnly onStats={finish} onFailed={()=>finish(null)}/>:null;
}

function DmPanel({campaignId,initialCharacterId="",onClose}:{campaignId:string;initialCharacterId?:string;onClose:()=>void}) {
  const roster=useQuery(anyApi.campaigns.dmRoster,{campaignId}) as AnyDoc[]|undefined;
  const [openedId,setOpenedId]=useState<string|null>(()=>initialCharacterId||null);
  const [openedRevision,setOpenedRevision]=useState<number|null>(null);
  const [loadedForId,setLoadedForId]=useState<string|null>(null);
  const [sheet,setSheet]=useState<DmSheet|null>(null);
  const [busyId,setBusyId]=useState<string|null>(null);
  const [message,setMessage]=useState("");
  const [refreshCount,setRefreshCount]=useState(0);
  const [stats,setStats]=useState<Record<string,DmCanonicalStats|null>>({});
  const request=useRef(0);
  const rosterRef=useRef(roster);
  rosterRef.current=roster;
  const statKey=(row:AnyDoc)=>String(row.id)+":"+String(row.revision);
  const nextProbe=roster?.find(row=>!Object.prototype.hasOwnProperty.call(stats,statKey(row)));
  const selectedRow=openedId?roster?.find(c=>String(c.id)===openedId):undefined;
  const selectedRevision=selectedRow?Number(selectedRow.revision):null;
  const sharedStatus=openedId?sharedSheetRevisionStatus(roster,openedId,openedRevision):"loading";
  const canShow=Boolean(sheet&&openedId&&openedRevision!==null&&loadedForId===openedId&&sharedStatus==="valid");
  const roleUrl=(characterId:string)=>{
    const url=new URL("./",window.location.href);
    url.search="";url.hash="dm-character";
    url.searchParams.set("dm-campaign",campaignId);url.searchParams.set("dm-character",characterId);
    return url.href;
  };
  const openRoleTab=(characterId:string)=>{
    const tab=window.open(roleUrl(characterId),"_blank");
    if(tab)tab.opener=null;
    return Boolean(tab);
  };
  const openAllRoleTabs=()=>{
    if(!roster?.length)return;
    const blocked=roster.reduce((count,c)=>count+(openRoleTab(String(c.id))?0:1),0);
    setMessage(blocked?`已嘗試開啟全部角色卡，但有 ${blocked} 個分頁被瀏覽器阻擋；請允許此網站開啟多個分頁。`:`已開啟 ${roster.length} 張團員角色卡。`);
  };
  useEffect(()=>{
    if(!openedId||!roster)return;
    if(!selectedRow){
      request.current++;
      setSheet(null);setOpenedRevision(null);setLoadedForId(null);setBusyId(null);
      setOpenedId(null);setMessage("玩家已撤銷分享或離開戰役，角色卡已關閉。");
      return;
    }
    const wantedRevision=Number(selectedRow.revision);
    if(!Number.isSafeInteger(wantedRevision)||wantedRevision<1){
      setSheet(null);setOpenedRevision(null);setLoadedForId(null);setMessage("角色修訂資料異常，無法讀取。");
      return;
    }
    const ticket=++request.current;
    const characterId=openedId;
    setBusyId(characterId);setSheet(null);setOpenedRevision(null);setLoadedForId(null);setMessage("");
    // Both queries use the original authenticated Convex client. No local copy,
    // no additional state backend, and no data mutation by the GM.
    void client!.query(anyApi.campaigns.dmReadShared,{campaignId,characterId})
      .then((shared:AnyDoc)=>{
        if(request.current!==ticket)return;
        const latest=rosterRef.current?.find(c=>String(c.id)===characterId);
        if(!latest||Number(latest.revision)!==wantedRevision||
           Number(shared.revision)!==wantedRevision){
          setSheet(null);setLoadedForId(null);
          setMessage("分享權限或角色修訂已變更，請重新讀取。");
          return;
        }
        const projected=projectDmSheet(String(shared.originalJson));
        if(projected.id!==String(shared.characterId)||
           projected.ruleset!==shared.ruleset)
          throw Error("SHARED_SAVE_MISMATCH");
        setOpenedRevision(wantedRevision);
        setLoadedForId(characterId);
        setSheet(projected);
      })
      .catch(()=>{
        if(request.current!==ticket)return;
        setSheet(null);setOpenedRevision(null);setLoadedForId(null);
        setMessage("已無法讀取分享：可能已撤銷、角色格式不支援或連線中斷。");
      })
      .finally(()=>{if(request.current===ticket)setBusyId(null);});
    return ()=>{request.current++;};
  },[campaignId,openedId,selectedRevision,refreshCount,roster!==undefined]);
  return <div id="dm-campaign-panel" className="inner-panel" tabIndex={-1}>
    {nextProbe&&<DmRosterStatsProbe key={"stats:"+statKey(nextProbe)} campaignId={campaignId} row={nextProbe} onDone={value=>setStats(prev=>Object.prototype.hasOwnProperty.call(prev,statKey(nextProbe))?prev:{...prev,[statKey(nextProbe)]:value})}/>}
    <button type="button" className="close" onClick={()=>{request.current++;setSheet(null);setLoadedForId(null);onClose();}}>關閉</button>
    <div className="dm-roster-head"><div><h4>DM 團員角色（雲端同步・唯讀）</h4><p>直接讀取玩家主動分享到這個戰役的最新雲端角色卡。玩家更新雲端存檔後，角色卡會依修訂版號重新讀取；分享撤銷即停止顯示。不會複製或改寫 GM 的角色資料。</p></div>{roster&&roster.length>1&&<button type="button" onClick={openAllRoleTabs}>全部開新分頁（{roster.length}）</button>}</div>
    <div className="dm-table-layout">
    <section className="dm-table-team" id="dm-table-team" aria-label="團隊">
    {roster===undefined?<p role="status">正在確認玩家分享權限…</p>:roster.length===0?
      <p className="empty">目前沒有團員分享角色。</p>:
      roster.map((c:AnyDoc)=>{const canonical=stats[statKey(c)];return <div className="item dm-roster-row" key={c.id}>
        <span><strong>{c.displayName||"未命名冒險者"}</strong>・{c.className||"未指定職業"} Lv{c.level??1}{c.hp!==null&&c.hp!==undefined?`・HP ${c.hp}${c.hpMax!==null&&c.hpMax!==undefined?"/"+c.hpMax:""}`:""}<br/>{canonical===undefined?"AC／DC／被動察覺計算中…":canonical===null?"AC／DC／被動察覺暫不可用":`AC ${canonical.ac??"—"}・DC ${canonical.spellSaveDc??"—"}・被動察覺 ${canonical.passivePerception??"—"}`}<br/><small>{c.ruleset}・雲端修訂 {c.revision}{c.updatedAt?`・最後更新 ${new Intl.DateTimeFormat("zh-TW",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit",hour12:false}).format(new Date(Number(c.updatedAt)))}`:"・更新時間待新版後端"}</small></span>
        <div className="actions"><button type="button" disabled={busyId===String(c.id)} onClick={()=>{
          // Clear the previous character synchronously, even when both saves share a revision number.
          setSheet(null);setOpenedRevision(null);setLoadedForId(null);
          setOpenedId(String(c.id));setRefreshCount(n=>n+1);
        }}>{busyId===String(c.id)?"正在同步角色卡…":
          openedId===String(c.id)?"重新讀取最新角色卡":"查看同步角色卡"}</button><button type="button" onClick={()=>openRoleTab(String(c.id))}>新分頁</button></div>
      </div>})}
    </section>
    <section className="dm-table-sheet" id="dm-table-sheet" aria-label="角色卡">
    {message&&<p role="alert">{message}</p>}
    {busyId&&<p role="status" className="hint">正在從雲端讀回已授權的角色修訂…</p>}
    {!canShow&&!busyId&&<p className="empty">從左側團隊選擇一位團員查看角色卡。</p>}
    {canShow&&sheet&&<>
      <p className="hint" role="status">已同步至最新雲端修訂 {openedRevision}；玩家更新後會自動重新讀取。僅供 GM 查看，玩家仍是唯一編輯者。</p>
      <DmCharacterSheet sheet={sheet}/>
      <WowRenownPanel key={openedId} campaignId={campaignId} characterId={openedId!}
        characterName={roster?.find(c=>String(c.id)===openedId)?.displayName||"角色"} owner/>
    </>}
    </section>
    <section className="dm-table-side" id="dm-table-chat" aria-label="聊天、骰子與戰利品">
      <TableBoundary><CampaignTable campaignId={campaignId} isGm/></TableBoundary>
    </section>
    </div>
    <nav className="dm-table-mobile-nav" aria-label="跑團桌導覽">
      {[["dm-table-team","團隊"],["dm-table-sheet","角色卡"],["dm-table-chat","聊天／骰子"]].map(([id,label])=>
        <button key={id} type="button" onClick={()=>document.getElementById(id)?.scrollIntoView({behavior:"smooth",block:"start"})}>{label}</button>)}
    </nav>
  </div>;
}
function ConnectedApp(){
  const {isAuthenticated,isLoading}=useConvexAuth();
  const [signupAutoMerge,setSignupAutoMerge]=useState(false);
  return isLoading?<main className="panel">正在驗證登入狀態…</main>
    :isAuthenticated?<Vault autoMergeAfterSignup={signupAutoMerge} onAutoMergeHandled={()=>setSignupAutoMerge(false)}/>
    :<main className="auth-wrap journey-auth-wrap"><AuthPanel siteRoot="../" redirectTo={()=>{
      const target=new URL("./",location.href);
      const params=new URLSearchParams(location.search);
      const invite=normalizeInviteCode(params.get("invite")??"");
      const dmCampaign=safeOpaqueId(params.get("dm-campaign")),dmCharacter=safeOpaqueId(params.get("dm-character"));
      if(invite)target.searchParams.set("invite",invite);
      if(dmCampaign)target.searchParams.set("dm-campaign",dmCampaign);
      if(dmCharacter)target.searchParams.set("dm-character",dmCharacter);
      if(params.get("wow-creator")==="1"){
        target.searchParams.set("wow-creator","1");target.hash="wow-campaign-setup";
      }
      return target.href;
    }} onSignupAutoMerge={()=>setSignupAutoMerge(true)}/></main>;
}
function App(){return connected&&client?<ConvexAuthProvider client={client} api={anyApi.auth as any}><ConnectedApp/></ConvexAuthProvider>:<main className="offline"><h1>D&D 5R｜雲端角色庫</h1><h2>尚未啟用雲端連線</h2><p>此版本尚未連接免費 Convex 專案，不能註冊或上傳角色。你仍可使用原本的創角網站與 JSON 存檔。</p><a href="../index.html">返回創角</a></main>;}
createRoot(document.getElementById("root")!).render(<React.StrictMode><App/></React.StrictMode>);
