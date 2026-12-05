import {useQuery} from "convex/react";
import {anyApi} from "convex/server";
type Row={eventId:string;characterId:string;displayName:string;ruleset:string;label:string;expression:string;detail:string;total:number;createdAt:number};
export function GmDiceFeed({campaignId,sharedIds}:{campaignId:string;sharedIds:string[]|undefined}){
  const rows=useQuery(anyApi.diceFeed.readForGm,{campaignId}) as Row[]|undefined;
  const visible=sharedIds&&rows?rows.filter(r=>sharedIds.includes(r.characterId)):[];
  return <section className="panel" aria-label="團務即時擲骰紀錄"><h4>即時擲骰紀錄</h4><p>玩家主動分享的回報；非伺服器驗證骰。最多顯示最新 100 筆，撤銷角色分享即不再顯示。</p>
    {rows===undefined?<p>讀取紀錄中…</p>:visible.length===0?<p>目前沒有已分享的擲骰。</p>:<div role="log" aria-live="polite">{visible.map(r=><article className="item" key={r.characterId+":"+r.eventId}><div><strong>{r.displayName} · {r.label}</strong><p style={{overflowWrap:"anywhere"}}>{r.expression} · {r.detail}</p><small>{r.ruleset} · {new Date(r.createdAt).toLocaleTimeString()}</small></div><strong>{r.total}</strong></article>)}</div>}
  </section>;
}
