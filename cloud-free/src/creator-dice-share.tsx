import {useEffect,useRef,useState} from "react";
import {useMutation,useQuery} from "convex/react";
import {anyApi} from "convex/server";
import {boundOwner} from "./creator-cloud-sync";
type Roll={localId:string;ruleset:"2014"|"2024";eventId:string;label:string;expression:string;detail:string;total:number};
type Target={campaignId:string;campaignName:string;characterId:string;shareId:string};
function currentRole(roll:Roll,owner:string){
  try{
    const s=(window as Window&{serialize?:()=>{id?:unknown;ruleset?:unknown}}).serialize?.();
    return s?.id===roll.localId&&s.ruleset===roll.ruleset&&boundOwner(localStorage,roll.localId)===owner;
  }catch{return false;}
}
export function CreatorDiceShareEntry(){
  const owner=useQuery(anyApi.users.myIdentity,{}) as string|undefined;
  return owner?<ShareDialog key={owner} owner={owner}/>:null;
}
function ShareDialog({owner}:{owner:string}){
  const dialog=useRef<HTMLDialogElement>(null),mounted=useRef(false),busyRef=useRef(false);
  const [roll,setRoll]=useState<Roll|null>(null),[chosen,setChosen]=useState(""),[notice,setNotice]=useState(""),[busy,setBusy]=useState(false),[sent,setSent]=useState(false),[eligible,setEligible]=useState(false);
  const send=useMutation(anyApi.diceFeed.send);
  const targets=useQuery(anyApi.diceFeed.targets,roll&&eligible?{localId:roll.localId,ruleset:roll.ruleset}:"skip") as Target[]|undefined;
  useEffect(()=>{
    mounted.current=true;
    const receive=(event:Event)=>{
      const r=(event as CustomEvent<Roll>).detail;
      if(!r||typeof r.localId!=="string"||!["2014","2024"].includes(r.ruleset)||typeof r.eventId!=="string"||typeof r.label!=="string"||typeof r.expression!=="string"||typeof r.detail!=="string"||!Number.isFinite(r.total))return;
      event.preventDefault();if(busyRef.current)return;
      const ok=currentRole(r,owner);setRoll({...r});setChosen("");setSent(false);setEligible(ok);
      setNotice(ok?"此骰尚未分享。請選擇團務後確認送出。":"請先在雲端同步綁定此角色，並確認角色已分享給該團 GM。");
      if(!dialog.current?.open)dialog.current?.showModal();
    };
    window.addEventListener("dnd5r:dice-share-request",receive);
    window.dispatchEvent(new CustomEvent("dnd5r:dice-share-ready",{detail:true}));
    return()=>{mounted.current=false;window.removeEventListener("dnd5r:dice-share-request",receive);window.dispatchEvent(new CustomEvent("dnd5r:dice-share-ready",{detail:false}));};
  },[owner]);
  const target=targets?.find(x=>x.shareId===chosen);
  const submit=async()=>{
    if(!roll||!target||busyRef.current||sent)return;
    if(!currentRole(roll,owner)){setEligible(false);setNotice("角色或帳號已變更，未送出。");return;}
    busyRef.current=true;setBusy(true);
    try{
      const result=await send({...roll,campaignId:target.campaignId,characterId:target.characterId,shareId:target.shareId});
      if(!mounted.current)return;
      if(result.status==="sent"||result.status==="duplicate"){setSent(true);setNotice("GM 已可讀取此筆玩家回報。");}
      else setNotice("送出頻率過高，請稍後再試；此骰仍保留本機。");
    }catch{if(mounted.current)setNotice("未確認送出。請確認團務分享權限或網路，再試一次。");}
    finally{busyRef.current=false;if(mounted.current)setBusy(false);}
  };
  return <dialog ref={dialog} className="site-account-dialog" aria-label="分享擲骰給 GM" onCancel={e=>{if(busyRef.current)e.preventDefault();}} onClose={()=>{setRoll(null);setChosen("");setEligible(false);}}>
    <div className="site-account-heading"><strong>分享這一骰</strong><button type="button" disabled={busy} onClick={()=>dialog.current?.close()} aria-label="關閉擲骰分享">×</button></div>
    {roll&&<><p><strong>{roll.label}：{roll.total}</strong></p><p>{roll.expression} · {roll.detail}</p><p>只送出這一筆至你選擇的團務 GM；不會上傳歷史或改變角色資源。</p>
      {eligible&&<><label>團務<select aria-label="選擇擲骰分享團務" value={chosen} disabled={busy||sent} onChange={e=>setChosen(e.target.value)}><option value="">選擇團務</option>{targets?.map(t=><option key={t.shareId} value={t.shareId}>{t.campaignName}</option>)}</select></label>{targets?.length===0&&<p>尚無可分享的團務。請先加入團務並分享此角色。</p>}<button type="button" disabled={!target||busy||sent} onClick={()=>void submit()}>送給 GM</button></>}
      <p role="status" aria-live="polite">{notice}</p></>}
  </dialog>;
}
