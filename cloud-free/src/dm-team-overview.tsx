import {useState,type ReactNode} from "react";
import {dmTabHref,DmRosterLink} from "./dm-native-sheet";
export type DmRosterRow={id:string;characterId:string;displayName?:string;ruleset:string;revision:number};
export function DmTeamOverview({campaignId,rows,renderCard}:{campaignId:string;rows:readonly DmRosterRow[];renderCard:(row:DmRosterRow,compact:boolean)=>ReactNode}){
 const [expanded,setExpanded]=useState<string|null>(null);
 const [opening,setOpening]=useState<{opened:number;blocked:number}|null>(null);
 const openAll=()=>{
  let opened=0,blocked=0;
  for(const row of rows){
   // User gesture only; a blocked popup must never be reported as a success.
   let tab:Window|null=null;
   try{
    tab=window.open("about:blank","_blank");
    if(!tab){blocked++;continue;}
    tab.opener=null;
    tab.location.replace(new URL(dmTabHref(campaignId,row.id),location.href).href);
    opened++;
   }catch{try{tab?.close();}catch{}blocked++;}
  }
  setOpening({opened,blocked});
 };
 return <section className="dm-team-overview" aria-label="全團角色總覽">
  <div className="dm-team-toolbar"><div><h1>全團角色總覽</h1><p>已授權 {rows.length} 張角色卡・唯讀雲端資料</p></div>
   <button type="button" onClick={openAll} disabled={!rows.length}>一鍵開啟所有角色卡</button></div>
  {opening&&<p role="status">已開啟 {opening.opened} 個分頁。{opening.blocked>0?"瀏覽器阻擋 "+opening.blocked+" 個分頁，請用下方個別連結或允許彈出式視窗。":""}</p>}
  {!rows.length?<p className="empty">目前沒有團員分享角色。</p>:<div className="dm-team-grid">
   {rows.map(row=>{const compact=expanded!==row.id;return <article className={"dm-team-card"+(compact?"":" dm-team-expanded")} key={row.id}>
    <div className="dm-team-card-heading"><strong>{row.displayName||"未命名冒險者"}</strong><span>{row.ruleset} 規則</span></div>
    <div className="dm-team-actions"><button type="button" aria-expanded={!compact} onClick={()=>setExpanded(compact?row.id:null)}>{compact?"展開角色卡與法術":"收合角色卡"}</button><DmRosterLink campaignId={campaignId} characterId={row.id}/></div>
    {renderCard(row,compact)}
   </article>})}
  </div>}
 </section>;
}
