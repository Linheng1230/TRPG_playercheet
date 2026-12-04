import React,{useState} from "react";
import {anyApi} from "convex/server";
import {useSignInWithUsernamePassword,useSignUpWithUsernamePassword} from "@convex-dev/auth/methods/username-password/react";
import {authFailureMessage,PASSWORD_MAX_LENGTH,SIGNIN_PASSWORD_MIN_LENGTH,SIGNUP_PASSWORD_MIN_LENGTH} from "./auth-feedback";
import {shouldAutoMergeAfterAuth} from "./signup-local-merge";
import {GoogleAuthOption} from "./google-auth-option";
import {syncEnabled} from "./cloud-client";
import "./auth-journey.css";
export function AuthPanel({onSignupAutoMerge,siteRoot='./',redirectTo,onContinueGuest}:{onSignupAutoMerge?:()=>void;siteRoot?:string;redirectTo:()=>string;onContinueGuest?:()=>void}) {
  const [username,setUsername]=useState("");
  const [password,setPassword]=useState("");
  const [mode,setMode]=useState<"signin"|"signup">("signin");
  const [mergeAfterSignup,setMergeAfterSignup]=useState(true);
  const [message,setMessage]=useState("");
  const {signIn,pending:signingIn}=useSignInWithUsernamePassword(anyApi.auth as any);
  const {signUp,pending:signingUp}=useSignUpWithUsernamePassword(anyApi.auth as any);
  const pending=signingIn||signingUp;
  const submit=async (e:React.FormEvent<HTMLFormElement>)=>{
    e.preventDefault();
    if(pending)return;
    setMessage("");
    const submittedMode=mode;
    const result=submittedMode==="signin"
      ?await signIn({username,password})
      :await signUp({username,password});
    if(result.status==="complete"){
      setPassword("");
      if(onSignupAutoMerge&&shouldAutoMergeAfterAuth(submittedMode,result.status,mergeAfterSignup))onSignupAutoMerge();
      return;
    }
    setMessage(authFailureMessage(submittedMode,result.userError));
  };
  return <section className="panel auth-panel journey-auth-panel" aria-labelledby="authJourneyTitle">
    <div className="journey-auth-heading"><img src={siteRoot+"assets/art/watercolor-academy/web/icons/vault.webp"} alt="" aria-hidden="true"/><div><h2 id="authJourneyTitle">{mode==="signin"?"登入冒險角色庫":"建立玩家帳號"}</h2><p>保存角色、換裝置接續冒險，或分享給主持人。</p></div></div>
    {syncEnabled&&<GoogleAuthOption redirectTo={redirectTo}/>}
    <div className="journey-auth-divider">{mode==="signin"?"或使用原有帳號及密碼":"或建立帳密帳號"}</div>
    <form onSubmit={submit}>
      <label>帳號<input name="username" autoComplete="username" type="text" value={username} onChange={e=>{setUsername(e.target.value);setMessage("");}} required minLength={3} maxLength={64} disabled={pending}/></label>
      <label>密碼<input name="password" autoComplete={mode==="signin"?"current-password":"new-password"} type="password" value={password} onChange={e=>{setPassword(e.target.value);setMessage("");}} required minLength={mode==="signup"?SIGNUP_PASSWORD_MIN_LENGTH:SIGNIN_PASSWORD_MIN_LENGTH} maxLength={PASSWORD_MAX_LENGTH} disabled={pending}/></label>
      <button disabled={pending} type="submit">{pending?"驗證中…":mode==="signin"?"登入":"註冊"}</button>
    </form>
    {mode==="signup"&&<>
      <p className="auth-hint">註冊密碼至少 10 個字元，請避免常見密碼，且開頭與結尾不能有空白。</p>
      {onSignupAutoMerge&&<label className="auth-hint"><input type="checkbox" checked={mergeAfterSignup} onChange={e=>setMergeAfterSignup(e.target.checked)} disabled={pending}/> 註冊成功後，自動把這個瀏覽器已有的角色合併到雲端（只新增，不覆蓋或刪除角色）。</label>}
    </>}
    {message && <p role="alert" className="error">{message}</p>}
    <button className="text-link" type="button" disabled={pending} onClick={()=>{setMode(mode==="signin"?"signup":"signin");setPassword("");setMessage("");}}>
      {mode==="signin"?"沒有帳號？建立新帳號":"已有帳號？返回登入"}
    </button>
    <p className="journey-auth-note">帳密帳號目前沒有密碼復原功能，請妥善保管帳密並保留角色 JSON 備份。</p>
    <div className="journey-auth-guest"><strong>還沒準備好登入？</strong><p>學習規則與本機創角不需要帳號。</p>{onContinueGuest?<button className="text-link" type="button" onClick={onContinueGuest}>先不登入，繼續使用</button>:<><a href={siteRoot+"home.html"}>回冒險首頁</a><a href={siteRoot+"index.html?view=sheet"} aria-label="返回原角色卡">查看本機角色卡</a></>}</div>
  </section>;
}
