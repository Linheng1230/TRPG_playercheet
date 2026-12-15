import {useState} from "react";
import {anyApi} from "convex/server";
import {useOauth,useSignInWithGoogle} from "@convex-dev/auth/methods/google/react";
export function GoogleAuthOption({redirectTo}:{redirectTo:()=>string}){
  const {signIn}=useSignInWithGoogle(anyApi.auth as any);
  const {flowError}=useOauth();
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
    {(failed||flowError)&&<p role="alert">Google 登入未完成。可以重試；若你以前使用帳號密碼，再展開下方舊帳密登入。</p>}
  </section>;
}
