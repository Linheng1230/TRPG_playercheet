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
export function DmNativeSheet({raw,compact=false}:{raw:string;compact?:boolean}){
 const frame=useRef<HTMLIFrameElement>(null);
 const [nonce]=useState(()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,"0")).join(""));
 const [status,setStatus]=useState<"loading"|"ready"|"failed">("loading");
 const delivered=useRef(false);
 const [height,setHeight]=useState(440);
 useEffect(()=>{
   const listener=(e:MessageEvent)=>{
     if(e.source!==frame.current?.contentWindow||e.origin!=="null"||e.data?.nonce!==nonce)return;
     if(e.data.type==="gm-native-ready"&&!delivered.current){
       delivered.current=true;
       frame.current?.contentWindow?.postMessage({type:"gm-native-snapshot",nonce,raw},"*");
     }
     if(e.data.type==="gm-native-rendered")setStatus("ready");
     if(e.data.type==="gm-native-failed")setStatus("failed");
     if(compact&&e.data.type==="gm-native-height"&&Number.isSafeInteger(e.data.height)&&e.data.height>=100&&e.data.height<=1600)setHeight(e.data.height);
   };
   window.addEventListener("message",listener);
   const timer=window.setTimeout(()=>setStatus(s=>s==="loading"?"failed":s),20000);
   return()=>{window.removeEventListener("message",listener);window.clearTimeout(timer);};
 },[nonce,raw,compact]);
 return <section aria-label="GM 唯讀正式角色卡">
  {status==="loading"&&<p role="status">正在載入正式角色卡…</p>}
  {status==="failed"?<p role="alert">此角色目前無法安全顯示。請重新整理，或由玩家確認存檔格式。</p>:
  <iframe ref={frame} title="正式角色卡・GM 唯讀" sandbox="allow-scripts" referrerPolicy="no-referrer" src={"../index.html?view=sheet&gm-native="+nonce+(compact?"&gm-summary=1":"")}
   onLoad={()=>frame.current?.contentWindow?.postMessage({type:"gm-native-ping",nonce},"*")}
   style={{width:"100%",height:compact?height:"calc(100dvh - 100px)",minHeight:compact?0:480,border:0,visibility:status==="ready"?"visible":"hidden"}}/>}
 </section>;
}
