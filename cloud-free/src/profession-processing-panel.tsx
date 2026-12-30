import {useEffect,useRef,useState} from "react";
export type ProcessingOption={id:string;inputId:string;outputId:string;inputName:string;outputName:string;source:string;inputStock:number;outputStock:number};
export type ProcessingPage={shareId:string;revision:number;catalogVersion:2;options:ProcessingOption[];rows:Array<{requestId:string;pairId:string;revision:number;inputQty:number;outputQty:number;status:"pending"|"approved"|"applied"|"reversed"|"rejected"|"withdrawn";appliedRevision?:number|null;closedAt?:number|null}>};
type Request={expectedShareId:string;expectedRevision:number;requestId:string;catalogVersion:2;pairId:string};
type Operation="propose"|"approve"|"reject"|"withdraw"|"claim"|"undo";
export function processingCharacterLabel(name:unknown,ordinal:number):string {return (Number.isSafeInteger(ordinal)&&ordinal>0?"角色 "+ordinal:"角色")+"｜"+(typeof name==="string"&&name.trim()?name.trim():"未命名冒險者")}
export function processingRosterLabel(name:string|null|undefined,ordinal:number,eligible:boolean):string {return eligible?processingCharacterLabel(name,ordinal):name||"未命名冒險者"}
type Props={identity:string;characterLabel:string;expectedRevision:number;gm:boolean;initialOpen?:boolean;onOpenChange?:(open:boolean)=>void;load:()=>Promise<ProcessingPage|null>;submit:(action:Operation,input:Request&{inputQty?:number;outputQty?:number})=>Promise<unknown>};
export function ProfessionProcessingPanel({identity,characterLabel,expectedRevision,gm,initialOpen=false,onOpenChange,load,submit}:Props){
 const [open,setOpen]=useState(initialOpen),[data,setData]=useState<ProcessingPage|null>(null),[busy,setBusy]=useState(false),[notice,setNotice]=useState(""),[pairId,setPairId]=useState(""),[input,setInput]=useState(""),[output,setOutput]=useState(""),[refresh,setRefresh]=useState(0);
 const ticket=useRef(0),loader=useRef(load);loader.current=load;
 useEffect(()=>{const id=++ticket.current;setData(null);setNotice("");setBusy(false);setPairId("");setInput("");setOutput("");if(!open)return;setNotice("正在讀取戰役分享及素材…");
  void loader.current().then(v=>{if(id!==ticket.current)return;if(!v){setNotice("僅適用於目前房規角色。");return}if(v.catalogVersion!==2||!Array.isArray(v.options)||!Array.isArray(v.rows)||v.rows.some(r=>!v.options.some(p=>p.id===r.pairId))){setNotice("加工資料版本不相容，請重新整理網站。");return}if(v.revision!==expectedRevision){setNotice("角色版本已更新，請先重新讀取角色。");return}setData(v);setPairId(v.options[0]?.id??"");setNotice("")}).catch(()=>{if(id===ticket.current)setNotice("無法讀取，加工服務可能尚未部署、分享已撤銷或連線中斷。")});
  return()=>{if(id===ticket.current)ticket.current++};
 },[open,identity,expectedRevision,refresh]);
 const inFlight=data?.rows.some(r=>r.status==="pending"||r.status==="approved")??false;
 const selected=data?.options.find(p=>p.id===pairId);
 const n=Number(input),q=Number(output),valid=!!selected&&!inFlight&&Number.isSafeInteger(n)&&n>0&&n<=selected.inputStock&&Number.isSafeInteger(q)&&q>0&&q+selected.outputStock<=9999;
 const act=async(action:Operation,row?:ProcessingPage["rows"][number])=>{
  if(busy||!data||data.revision!==expectedRevision||gm!== (action==="approve"||action==="reject"))return;
  const pair=action==="propose"?selected:data.options.find(p=>p.id===row?.pairId);
  if(!pair||action==="propose"&&!valid||action!=="propose"&&!row)return;
  const label=action==="propose"?"送出加工提案（不扣素材、尚未核准）？":action==="approve"?"GM 確認這批加工已符合遊戲內條件，並核准所列消耗及成品數量？不會立即改玩家背包。":action==="reject"?"確認拒絕這筆加工提案（若已核准則撤回核准）？不會增減背包素材。":action==="withdraw"?"確認撤回這筆尚未領取的加工提案？不會增減背包素材。":action==="claim"?"確認按 GM 已核准的數量扣除"+pair.inputName+"並將"+pair.outputName+"加入雲端背包？":"確認撤銷這一筆加工交易、回復素材？";
  if(!window.confirm("對象："+characterLabel+"\n"+label))return;const id=ticket.current;setBusy(true);setNotice("");
  try{await submit(action,{expectedShareId:data.shareId,expectedRevision:data.revision,requestId:row?.requestId??crypto.randomUUID(),catalogVersion:2,pairId:pair.id,...(action==="propose"?{inputQty:n,outputQty:q}:{})});if(id===ticket.current){setData(null);setInput("");setOutput("");setRefresh(v=>v+1)}}
  catch{if(id===ticket.current){setData(null);setNotice("未能完成操作；請確認最新角色版本及分享／核准狀態，再重新讀取。")}}
  finally{if(id===ticket.current)setBusy(false)}
 };
 return <details className="inner-panel" data-profession-processing-panel open={open} onToggle={e=>{const next=e.currentTarget.open;setOpen(next);onOpenChange?.(next)}}><summary>房規素材加工（人工裁定試行）｜{characterLabel}</summary>{open&&<>
  <p>下列素材是房規人工裁定候選，並非已定案的加工配方。沒有正式固定比例或工時。每次必須由玩家提出確切數量、GM 核准，最後玩家親自領取。這不是 5R 官方配方。</p>
  {notice&&<p role="status">{notice}</p>}{data&&<><p>目前雲端版本 {data.revision}。</p><ul>{data.options.map(p=><li key={p.id}>{p.inputName} {p.inputStock}、{p.outputName} {p.outputStock}</li>)}</ul>
  {!gm&&inFlight&&<p role="status">目前已有一筆尚未領取的加工提案，請先等 GM 核准、拒絕，或撤回原提案。</p>}
  {!gm&&!inFlight&&<form onSubmit={e=>{e.preventDefault();void act("propose")}}><label>加工素材組合 <select aria-label="加工素材組合" value={pairId} onChange={e=>{setPairId(e.target.value);setInput("");setOutput("")}}>{data.options.map(p=><option key={p.id} value={p.id}>{p.inputName} → {p.outputName}</option>)}</select></label>{selected&&<p>{selected.source}</p>}<label>擬消耗{selected?.inputName??"素材"} <input type="number" step="1" min="1" max={selected?.inputStock??0} value={input} onChange={e=>setInput(e.target.value)}/></label><label>擬製成{selected?.outputName??"素材"} <input type="number" step="1" min="1" max="9999" value={output} onChange={e=>setOutput(e.target.value)}/></label><button disabled={busy||!valid}>送出加工提案</button></form>}
  <div>{data.rows.map(row=>{const pair=data.options.find(p=>p.id===row.pairId);if(!pair)return null;const current=row.revision===data.revision,canUndo=row.status==="applied"&&row.appliedRevision===data.revision;return <article className="item" key={row.requestId}><div><strong>{pair.inputName} ×{row.inputQty} → {pair.outputName} ×{row.outputQty}</strong><p>{row.status==="pending"?"待 GM 核准":row.status==="approved"?"已核准，尚未領取":row.status==="applied"?"已領取":row.status==="rejected"?"GM 已拒絕":row.status==="withdrawn"?"玩家已撤回":"已撤銷"}</p>{!current&&["pending","approved"].includes(row.status)&&<p>角色已變更，不能核准或領取；請先拒絕或撤回這筆提案，再重新提出。</p>}</div>
   {gm&&current&&row.status==="pending"&&<button disabled={busy} onClick={()=>void act("approve",row)}>GM 核准本次加工</button>}
   {gm&&["pending","approved"].includes(row.status)&&<button disabled={busy} onClick={()=>void act("reject",row)}>{row.status==="approved"?"GM 撤回核准":"GM 拒絕本次加工"}</button>}
   {!gm&&["pending","approved"].includes(row.status)&&<button disabled={busy} onClick={()=>void act("withdraw",row)}>撤回加工提案</button>}
   {!gm&&current&&row.status==="approved"&&<button disabled={busy} onClick={()=>void act("claim",row)}>領取並更新雲端背包</button>}
   {!gm&&canUndo&&<button disabled={busy} onClick={()=>void act("undo",row)}>撤銷此筆加工</button>}
  </article>})}</div></>}
  <button type="button" disabled={busy} onClick={()=>setRefresh(v=>v+1)}>重新讀取加工紀錄</button>
 </>}</details>;
}