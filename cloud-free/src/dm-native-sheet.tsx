import {useEffect,useRef,useState} from "react";
export function dmTabHref(campaignId:string,characterId?:string){
 const params=new URLSearchParams({dmCampaign:campaignId});
 if(characterId)params.set("dmCharacter",characterId);
 return "./?"+params.toString();
}
export function dmTabParams(search:string){
 const q=new URLSearchParams(search),campaignId=q.get("dmCampaign"),characterId=q.get("dmCharacter");
 const valid=(id:string|null):id is string=>!!id&&/^[a-zA-Z0-9_-]{1,128}$/.test(id);
 return valid(campaignId)&&(characterId===null||valid(characterId))?{campaignId,characterId}:null;
}
export function DmRosterLink({campaignId,characterId}:{campaignId:string;characterId:string}){
 return <a className="button" href={dmTabHref(campaignId,characterId)} target="_blank" rel="noopener noreferrer">開啟角色卡分頁 ↗</a>;
}
export type DmCanonicalStats={ac:number|null;spellSaveDc:number|null;passivePerception:number|null};
export function DmNativeSheet({raw,compact=false,statsOnly=false,onStats,onFailed}:{raw:string;compact?:boolean;statsOnly?:boolean;onStats?:(stats:DmCanonicalStats)=>void;onFailed?:()=>void}){
 const frame=useRef<HTMLIFrameElement>(null);
 const [nonce]=useState(()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,"0")).join(""));
 const [status,setStatus]=useState<"loading"|"ready"|"failed">("loading");
 const delivered=useRef(false),failedSent=useRef(false);
 const statsRef=useRef(onStats),failedRef=useRef(onFailed);statsRef.current=onStats;failedRef.current=onFailed;
 const [height,setHeight]=useState(440);
 const summary=compact||statsOnly;
 const src="../index.html?view=sheet&gm-native="+nonce+(summary?"&gm-summary=1":"");
 useEffect(()=>{
   const fail=()=>{setStatus("failed");if(!failedSent.current){failedSent.current=true;failedRef.current?.();}};
   const stat=(value:unknown):number|null|undefined=>value===null?null:Number.isSafeInteger(value)&&Number(value)>=0&&Number(value)<=100?Number(value):undefined;
   const listener=(e:MessageEvent)=>{
     if(e.source!==frame.current?.contentWindow||e.origin!=="null"||e.data?.nonce!==nonce)return;
     if(e.data.type==="gm-native-ready"&&!delivered.current){
       delivered.current=true;
       frame.current?.contentWindow?.postMessage({type:"gm-native-snapshot",nonce,raw},"*");
     }
     if(e.data.type==="gm-native-rendered")setStatus("ready");
     if(e.data.type==="gm-native-failed")fail();
     if(e.data.type==="gm-native-stats"){
       const ac=stat(e.data.ac),spellSaveDc=stat(e.data.spellSaveDc),passivePerception=stat(e.data.passivePerception);
       if(ac!==undefined&&spellSaveDc!==undefined&&passivePerception!==undefined)statsRef.current?.({ac,spellSaveDc,passivePerception});
     }
     if(summary&&e.data.type==="gm-native-height"&&Number.isSafeInteger(e.data.height)&&e.data.height>=100&&e.data.height<=1600)setHeight(e.data.height);
   };
   window.addEventListener("message",listener);
   const timer=window.setTimeout(()=>setStatus(current=>{if(current!=="loading")return current;if(!failedSent.current){failedSent.current=true;failedRef.current?.();}return "failed";}),20000);
   return()=>{window.removeEventListener("message",listener);window.clearTimeout(timer);};
 },[nonce,raw,summary]);
 const ping=()=>frame.current?.contentWindow?.postMessage({type:"gm-native-ping",nonce},"*");
 if(statsOnly)return <iframe ref={frame} title="GM canonical stats probe" sandbox="allow-scripts" referrerPolicy="no-referrer" src={src}
  aria-hidden="true" tabIndex={-1} onLoad={ping}
  style={{position:"fixed",left:-10000,top:0,width:1,height:1,border:0,opacity:0,pointerEvents:"none"}}/>;
 return <section aria-label="GM 唯讀正式角色卡">
  {status==="loading"&&<p role="status">正在載入正式角色卡…</p>}
  {status==="failed"?<p role="alert">此角色目前無法安全顯示。請重新整理，或由玩家確認存檔格式。</p>:
  <iframe ref={frame} title="正式角色卡・GM 唯讀" sandbox="allow-scripts" referrerPolicy="no-referrer" src={src}
   onLoad={ping}
   style={{width:"100%",height:summary?height:"calc(100dvh - 100px)",minHeight:summary?0:480,border:0,visibility:status==="ready"?"visible":"hidden"}}/>}
 </section>;
}
