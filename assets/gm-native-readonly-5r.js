(function(){
 "use strict";
 const q=new URLSearchParams(location.search),nonce=q.get("gm-native");
 if(window.parent===window||!nonce||!/^[a-f0-9]{32}$/.test(nonce))return;
 // The native creator must execute in an opaque-origin sandbox, never a same-origin iframe.
 try{void window.parent.document;return;}catch{}
 const parentOrigin=location.origin;
 if(!/^https?:\/\//.test(parentOrigin))return;
 const csp=document.createElement("meta");
 csp.httpEquiv="Content-Security-Policy";
 csp.content="default-src 'none'; script-src "+parentOrigin+" 'unsafe-inline'; script-src-attr 'none'; style-src "+parentOrigin+" 'unsafe-inline'; img-src "+parentOrigin+" data:; font-src "+parentOrigin+" data:; connect-src "+parentOrigin+"; object-src 'none'; frame-src 'none'; form-action 'none'; base-uri 'none'";
 document.head.append(csp);
 document.documentElement.setAttribute("data-gm-native-frame","");
 const style=document.createElement("style");
 style.textContent='html[data-gm-native-frame] body > :not(main):not(#spellTip):not(#featureTip):not(.gs5r-dialog) {display:none!important} html[data-gm-native-frame] main {display:block!important;width:100%!important;max-width:none!important;margin:0!important} html[data-gm-native-frame] main>.workspace {width:100%!important;max-width:none!important} html[data-gm-native-frame] main>aside,html[data-gm-native-frame] .step-panel:not([data-step="7"]),html[data-gm-native-frame] .step-panel[data-step="7"]>.step-title,html[data-gm-native-frame] .step-panel[data-step="7"]>.step-hint,html[data-gm-native-frame] .fs-toolbar,html[data-gm-native-frame] #finalSkillPractice,html[data-gm-native-frame] .portrait-acts,html[data-gm-native-frame] #pFile,html[data-gm-native-frame] .ac-toggle,html[data-gm-native-frame] .gs5r-full-reference,html[data-gm-summary] #globalSearch5RMount {display:none!important} html[data-gm-native-frame]:not([data-gm-native-ready]) main {visibility:hidden!important} html[data-gm-native-frame] #finalSheet textarea {resize:vertical} html[data-gm-native-frame] #finalSheet button:disabled {cursor:default}';
 document.head.append(style);
 const compact=q.get("gm-summary")==="1";
 if(compact){
  document.documentElement.setAttribute("data-gm-summary","");
  const css=document.createElement("style");
  css.textContent='html[data-gm-summary] body{margin:0!important;padding:0!important} html[data-gm-summary] main,html[data-gm-summary] main>.workspace,html[data-gm-summary] .step-panel[data-step="7"]{padding:0!important;margin:0!important;max-width:none!important;min-height:0!important} html[data-gm-summary] #finalJumpNav,html[data-gm-summary] #finalSheet>:not(.sheet-head):not(.fs-statrow):not(.fs-abrow){display:none!important} html[data-gm-summary] #finalSheet{margin:0!important;padding:10px!important;min-height:0!important;border:0!important;box-shadow:none!important} html[data-gm-summary] #finalSheet .sheet-head{gap:8px!important;min-height:0!important;padding:6px!important;margin:0 0 8px!important} html[data-gm-summary] #finalSheet .portrait-col{width:64px!important;max-width:64px!important;flex:0 0 64px!important} html[data-gm-summary] #finalSheet .portrait-frame{width:64px!important;height:84px!important;min-height:0!important} html[data-gm-summary] #finalSheet .fs-name{font-size:20px!important;line-height:1.2!important;overflow-wrap:anywhere} html[data-gm-summary] #finalSheet .fs-name .versal{font-size:inherit!important} html[data-gm-summary] #finalSheet .fs-id{font-size:12px!important} html[data-gm-summary] #finalSheet .identity-meta{font-size:12px!important} html[data-gm-summary] #finalSheet .fs-statrow{grid-template-columns:repeat(4,minmax(0,1fr))!important;margin:0 0 8px!important} html[data-gm-summary] #finalSheet .fs-abrow{grid-template-columns:repeat(3,minmax(0,1fr))!important;margin:0!important} html[data-gm-summary] #finalSheet .stat-box,html[data-gm-summary] #finalSheet .ab-box{padding:5px 2px!important;min-width:0!important} html[data-gm-summary] #finalSheet .sv,html[data-gm-summary] #finalSheet .am{font-size:20px!important;line-height:1.2!important} html[data-gm-summary] #finalSheet .sl,html[data-gm-summary] #finalSheet .as,html[data-gm-summary] #finalSheet .an{font-size:11px!important;line-height:1.35!important;white-space:normal!important} html[data-gm-summary] #finalSheet .ab-source{display:none!important}';
  document.head.append(css);
 }
 const send=type=>parent.postMessage({type,nonce},parentOrigin);
 const cleanStat=value=>Number.isInteger(value)&&value>=0&&value<=100?value:null;
 const sendStats=()=>{
  let ac=null,passivePerception=null,spellSaveDc=null;
  try{ac=cleanStat(window.acInfo?.()?.total)}catch{}
  try{passivePerception=cleanStat(window.passivePerceptionTotal?.())}catch{}
  try{
   const cards=[...document.querySelectorAll("#finalSheet .fs-spell-glance")];
   const dcCard=cards.find(card=>card.querySelector(".sl")?.textContent?.includes("法術豁免 DC"));
   const raw=dcCard?.querySelector(".sv")?.textContent||"";
   const m=raw.match(/\d+/);spellSaveDc=m?cleanStat(Number(m[0])):null;
  }catch{}
  parent.postMessage({type:"gm-native-stats",nonce,ac,passivePerception,spellSaveDc},parentOrigin);
 };
 let rendered=false,rendering=false;
 const safeTarget=t=>{
  const target=t?.closest?.(".sref[data-sref],.ft[data-tip],[data-rule-popover-close],#finalJumpNav button,summary");
  if(!target)return false;
  if(target.matches("[data-rule-popover-close],#finalJumpNav button"))return true;
  return !t.closest("button,input,select,textarea,a,label,[contenteditable],[data-go],[data-dice]");
 };
 const block=e=>{e.preventDefault();e.stopImmediatePropagation()};
 const searchTarget=t=>!compact&&!!t?.closest?.('#globalSearch5RMount #globalSearch5RInput,#globalSearch5RMount .gs5r-result,.gs5r-dialog .gs5r-dialog-close');
 // Register before native event handlers; read-only details/tooltip navigation stay functional.
 for(const type of ["click","pointerup","dblclick","keydown","submit","change","input","drop","dragover","paste"]){
  document.addEventListener(type,e=>{
   if(searchTarget(e.target))return;
   if(type==="keydown"&&!["Enter"," ","Delete","Backspace"].includes(e.key))return;
   if(["click","pointerup","keydown"].includes(type)&&safeTarget(e.target))return;
   if(["click","pointerup","dblclick"].includes(type)&&!e.target.closest?.("button,input,select,textarea,a,[role=button],[contenteditable],#portraitFrame,[data-go],[data-dice]"))return;
   block(e);
  },true);
 }
 function validate(raw){
  if(typeof raw!=="string"||new TextEncoder().encode(raw).byteLength>524288)throw Error("INVALID_SAVE");
  const s=JSON.parse(raw);
  if(!s||!([9,10,11,12].includes(s.v))||!["2014","2024"].includes(s.ruleset)||typeof s.id!=="string"||!/^[A-Za-z0-9][A-Za-z0-9._:-]{1,127}$/.test(s.id)||s.dlcId!=null||s.wowProvider!=null||s.wowClassId!=null||s.wowSpecializationId!=null||s.spChoices?.wowOriginId!=null)throw Error("UNSUPPORTED_NATIVE_VIEW");
  let count=0;
  function walk(v,depth){
   if(++count>30000||depth>40)throw Error("INVALID_SAVE");
   if(typeof v==="string"){
    if(/[<>\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v))throw Error("UNSAFE_SAVE_TEXT");
    if(/^data:/i.test(v)&&!/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/i.test(v))throw Error("UNSAFE_DATA_URL");
   }else if(v&&typeof v==="object"){
    for(const [k,x] of Object.entries(v)){
     if(["__proto__","prototype","constructor"].includes(k)||/[<>"'\u0000-\u001f]/.test(k))throw Error("UNSAFE_SAVE_KEY");
     walk(x,depth+1);
    }
   }
  }
  walk(s,0);return s;
 }
 function lockControls(){
  document.querySelectorAll("#finalSheet input,#finalSheet textarea,#finalSheet select,#finalSheet button").forEach(el=>{
   if(safeTarget(el))return;
   if(el.matches("textarea,input:not([type=checkbox]):not([type=radio]):not([type=file])"))el.readOnly=true;
   else el.disabled=true;
  });
  document.querySelectorAll("#finalSheet .sref[data-sref]").forEach(el=>{el.setAttribute("tabindex","0");el.setAttribute("role","button");});
 }
 Object.defineProperty(window,"DND5RGmReadOnly",{value:Object.freeze({
  install(render){
   window.addEventListener("message",async e=>{
    if(e.source!==parent||e.origin!==parentOrigin||e.data?.nonce!==nonce)return;
    if(e.data.type==="gm-native-ping"){send("gm-native-ready");return;}
    if(e.data.type!=="gm-native-snapshot"||rendered||rendering)return;
    rendering=true;
    try{
     const save=validate(e.data.raw);
     await render(save);lockControls();
     if(!compact){
      const mount=document.getElementById("globalSearch5RMount"),panel=document.querySelector('.step-panel[data-step="7"]');
      if(mount&&panel)panel.prepend(mount);
      window.GlobalSearch5R?.rebuild();
     }
     // Native async data updates can replace the sheet after the first render.
     // Re-lock added controls before the browser delivers another user event.
     const sheet=document.getElementById("finalSheet");
     if(sheet)new MutationObserver(lockControls).observe(sheet,{childList:true,subtree:true});
     rendered=true;
     document.documentElement.setAttribute("data-gm-native-ready","");
     send("gm-native-rendered");
     sendStats();
     if(compact){
      const sheet=document.getElementById("finalSheet");
      const measure=()=>{const height=Math.ceil(sheet.getBoundingClientRect().bottom+window.scrollY+12);
       if(Number.isFinite(height))parent.postMessage({type:"gm-native-height",nonce,height},parentOrigin);};
      new ResizeObserver(measure).observe(sheet);measure();
     }
    }catch{document.getElementById("finalSheet")?.replaceChildren();send("gm-native-failed");}
    finally{rendering=false;}
   });
   send("gm-native-ready");
  }
 }),writable:false,configurable:false});
})();
