import {useState,useRef} from "react";
import {useMutation,useQuery} from "convex/react";
import {anyApi} from "convex/server";

export function WowRenownPanel({campaignId,characterId,characterName,owner=false}:{campaignId:string;characterId?:string;characterName?:string;owner?:boolean}){
 const [open,setOpen]=useState(false),[org,setOrg]=useState(""),[op,setOp]=useState<"baseline"|"adjust">("baseline"),[amount,setAmount]=useState(""),[reason,setReason]=useState(""),[message,setMessage]=useState(""),[busy,setBusy]=useState(false);
 const request=useRef<{fingerprint:string;eventId:string}|null>(null);
 const data=useQuery(anyApi.wowRenown.get,open?{campaignId,...(characterId?{characterId}:{})}:"skip");
 const record=useMutation(anyApi.wowRenown.record),setAutomation=useMutation(anyApi.wowRenown.setAutomation);
 const name=characterId?(characterName||"個人"):"團隊";
 const submit=async()=>{
  if(!data||!owner||busy||!org||!amount.trim()||!reason.trim()||!Number.isSafeInteger(Number(amount)))return;
  const args={campaignId,...(characterId?{characterId}:{}),organizationId:org,operation:op,amount:Number(amount),reason:reason.trim()};
  const fingerprint=JSON.stringify(args);
  if(request.current?.fingerprint!==fingerprint)request.current={fingerprint,eventId:crypto.randomUUID()};
  setBusy(true);setMessage("");
  try{await record({...args,eventId:request.current.eventId,expectedRevision:data.revision,expectedSettingsRevision:data.settingsRevision});request.current=null;setAmount("");setReason("");setMessage("已由 GM 記錄聲望事件");}
  catch(e){setMessage(e instanceof Error?e.message:"聲望記帳失敗")}
  finally{setBusy(false)}
 };
 const toggle=async()=>{if(!data||!owner||busy)return;setBusy(true);setMessage("");try{await setAutomation({campaignId,enabled:!data.automation,expectedRevision:data.settingsRevision});setMessage("已更新同陣營轉移設定")}catch(e){setMessage(e instanceof Error?e.message:"設定失敗")}finally{setBusy(false)}};
 return <section className="inner-panel" data-wow-renown-scope={characterId?"character":"party"}>
  <button type="button" onClick={()=>setOpen(!open)}>{open?"收合": "開啟"}{name}聲望記帳</button>
  {open&&(data===undefined?<p>讀取聲望權限中…</p>:data===null?<p>未取得本團私人聲望規則或角色分享權限。</p>:<>
   <h4>{name}聲望｜私人候選 {owner?"GM 記帳":"唯讀"}</h4>
   <p>同陣營轉移：{data.automation?"已啟用":"未啟用"}。團隊與個人分開，未登記不視為零。首次登記不補發過往獎勵。</p>
   {owner&&!characterId&&<button disabled={busy} onClick={()=>void toggle()}>{data.automation?"停用同陣營轉移":"啟用同陣營轉移"}</button>}
   {data.origin&&<p>物種起始組織：{data.organizations.find((o:any)=>o.id===data.origin.organizationId)?.name}；初始 {data.origin.score}</p>}
   <table><thead><tr><th>組織</th><th>聲望</th></tr></thead><tbody>{data.organizations.map((o:any)=><tr key={o.id}><td>{o.name}</td><td data-wow-renown-score={o.id}>{data.entries.find((x:any)=>x.organizationId===o.id)?.score??"未登記"}</td></tr>)}</tbody></table>
   {owner&&<div className="actions">
    <label>聲望組織<select aria-label="聲望組織" value={org} onChange={e=>{setOrg(e.target.value);setOp(data.entries.some((x:any)=>x.organizationId===e.target.value)?"adjust":"baseline")}}><option value="">選擇</option>{data.organizations.map((o:any)=><option key={o.id} value={o.id}>{o.name}</option>)}</select></label>
    <label>記帳方式<select aria-label="記帳方式" value={op} onChange={e=>setOp(e.target.value as "baseline"|"adjust")}><option value="baseline">首次登記目前聲望（不補發）</option><option value="adjust">增加／減少聲望（判定首次門檻）</option></select></label>
    <label>聲望數值<input aria-label="聲望數值" type="number" step="1" value={amount} onChange={e=>setAmount(e.target.value)}/></label>
    <label>聲望事由<input aria-label="聲望事由" maxLength={240} value={reason} onChange={e=>setReason(e.target.value)}/></label>
    <button disabled={busy||!org||!amount.trim()||!reason.trim()||!Number.isSafeInteger(Number(amount))} onClick={()=>void submit()}>GM 確認記帳</button>
   </div>}
   <h5>最近 20 筆事件</h5>
   {data.events.map((e:any)=><p key={e.revision} data-wow-renown-event={e.revision}>{data.organizations.find((o:any)=>o.id===e.organizationId)?.name}：{e.from??"未登記"} → {e.to}｜{e.reason}{e.transfer?"｜起始組織 +"+e.transfer.bonus:""}</p>)}
   <p role="status">{message}</p>
   <p>本團私人參考：{data.organizations.filter((o:any)=>o.parentFactionId!==null).length} 個主陣營子組織、{data.organizations.filter((o:any)=>o.parentFactionId===null).length} 個中立組織。中立不轉移；商人、專屬獎勵及正式部署仍未驗收。</p>
  </>)}
 </section>;
}
