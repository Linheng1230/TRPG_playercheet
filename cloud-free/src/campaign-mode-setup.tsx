import {useState} from "react";
export type CampaignMode="2014"|"2024"|"house"|"wow";

export function CampaignModeSetup({onSave}:{onSave:(mode:CampaignMode)=>Promise<unknown>}){
 const [mode,setMode]=useState<""|CampaignMode>("");
 const [message,setMessage]=useState(""),[pending,setPending]=useState(false);
 const submit=async()=>{
  if(!mode||pending)return;setPending(true);setMessage("");
  try{await onSave(mode);setMessage("戰役規則模式已設定。");}
  catch(e){const text=e instanceof Error?e.message:"";setMessage(text.includes("CAMPAIGN_RULES_MODE_MISMATCH")?"現有分享角色與所選模式不相容；請與玩家確認並處理分享後再試。":text.includes("CAMPAIGN_MODE_ALREADY_SET")?"戰役規則模式已設定，請重新整理。":text.includes("CAMPAIGN_MODE_TOO_MANY_SHARES")?"現有分享過多，請先聯絡管理員處理。":"設定失敗，請確認戰役與分享狀態後再試。");}
  finally{setPending(false)}
 };
 return <div className="inner-panel"><p>此舊戰役尚未設定規則。設定前會檢查已分享角色；設定後不能在此修改。</p><select aria-label="設定舊戰役規則模式" value={mode} onChange={e=>setMode(e.target.value as typeof mode)}><option value="">選擇戰役規則</option><option value="2014">D&amp;D 2014</option><option value="2024">D&amp;D 2024</option><option value="house">D&amp;D 2024 房規</option><option value="wow">WoW DLC</option></select><button disabled={!mode||pending} onClick={()=>void submit()}>設定戰役規則</button>{message&&<p role="status">{message}</p>}</div>;
}
