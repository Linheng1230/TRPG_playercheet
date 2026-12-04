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
  return <section className="journey-google-option" aria-label="Google 登入">
    <button className="journey-google-button" type="button" disabled={busy} onClick={()=>void start()}>{busy?"正在前往 Google…":"使用 Google 登入"}</button>
    <p>使用同一個 Google 帳號即可存取自己的雲端角色。首次登入不會自動合併舊帳密帳號或上傳本機角色。</p>
    {(failed||flowError)&&<p role="alert">Google 登入未完成。可重試或繼續使用原有帳密登入。</p>}
  </section>;
}
