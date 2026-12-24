import {useState} from "react";
import {anyApi} from "convex/server";
import {useOauth,useSignInWithGoogle} from "@convex-dev/auth/methods/google/react";
import {currentInAppBrowser} from "./in-app-browser";
export function GoogleAuthOption({redirectTo}:{redirectTo:()=>string}){
  const {signIn}=useSignInWithGoogle(anyApi.auth as any);
  const {flowError}=useOauth();
  const inApp=currentInAppBrowser();
  const [busy,setBusy]=useState(false);
  const [failed,setFailed]=useState(false);
  const start=async()=>{
    if(busy)return;
    setBusy(true);setFailed(false);
    try{const result=await signIn({redirectTo:redirectTo()});if(result.status==="error")setFailed(true);}
    catch{setFailed(true);}
    finally{setBusy(false);}
  };
  return <section className="journey-google-option" aria-label="Google 跨裝置登入">
    <span className="journey-auth-recommended">推薦・跨裝置同步</span>
    <button className="journey-google-button" type="button" disabled={busy} onClick={()=>void start()}>{busy?"正在前往 Google…":"使用 Google 登入並同步角色"}</button>
    <p><strong>手機和電腦登入同一個 Google 帳號，就會看到同一份雲端角色。</strong> 首次登入只建立帳號，不會擅自覆蓋或上傳本機角色。</p>
    {(failed||flowError)&&(inApp
      ?<p role="alert">Google 登入未完成。你現在是從 {inApp.label} 內建的瀏覽器開啟本站，登入很容易被中斷。請點畫面角落的「⋯」選單，選「以其他應用程式開啟」或「用 Chrome 開啟」後再試一次；也可以先複製本站網址，貼到 Chrome 或 Safari 開啟。</p>
      :<p role="alert">Google 登入未完成。可以重試；若你以前使用帳號密碼，再展開下方舊帳密登入。</p>)}
  </section>;
}
