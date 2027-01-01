/* GIS incremental Drive authorization; independent of website account login.
 * Candidate only. No token persistence, implicit retries or broad Drive access. */
(function(root,factory){
 const api=factory();
 if(typeof module==="object"&&module.exports)module.exports=api;
 else root.GoogleSheetOAuth5R=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
 "use strict";
 const SCOPE="https://www.googleapis.com/auth/drive.file";
 const GIS_URL="https://accounts.google.com/gsi/client";
 let scriptPromise;
 function loadGIS(doc=globalThis.document){
  if(globalThis.google?.accounts?.oauth2?.initTokenClient)return Promise.resolve(globalThis.google.accounts.oauth2);
  if(!doc?.createElement)return Promise.reject(Error("GOOGLE_GIS_UNAVAILABLE"));
  if(!scriptPromise)scriptPromise=new Promise((resolve,reject)=>{
   const s=doc.createElement("script");s.src=GIS_URL;s.async=true;s.defer=true;
   s.onload=()=>{const oauth=globalThis.google?.accounts?.oauth2;if(oauth?.initTokenClient)resolve(oauth);else{scriptPromise=null;reject(Error("GOOGLE_GIS_UNAVAILABLE"));}};
   s.onerror=()=>{s.remove();scriptPromise=null;reject(Error("GOOGLE_GIS_UNAVAILABLE"));};
   doc.head.appendChild(s);
  });
  return scriptPromise;
 }
 function createSession({clientId,oauth,clock=Date.now}){
  if(typeof clientId!=="string"||!/^[A-Za-z0-9_-]+\.apps\.googleusercontent\.com$/.test(clientId)||typeof oauth?.initTokenClient!=="function")throw Error("GOOGLE_OAUTH_NOT_CONFIGURED");
  let grant=null,pending=null,generation=0;
  const clear=()=>{generation++;grant=null;if(pending){const p=pending;pending=null;p.reject(Error("GOOGLE_AUTH_CANCELLED"));}};
  function authorize(){
   // Call from the actual user's click, with GIS already loaded.
   if(pending)return Promise.reject(Error("GOOGLE_AUTH_IN_PROGRESS"));
   grant=null;const n=++generation;
   return new Promise((resolve,reject)=>{
    pending={reject};
    const fail=code=>{if(generation!==n||!pending)return;pending=null;grant=null;reject(Error(code));};
    const callback=r=>{
     if(generation!==n||!pending)return;
     if(r?.error)return fail("GOOGLE_AUTH_DENIED");
     const scopes=typeof r?.scope==="string"?r.scope.split(/\s+/).filter(Boolean):[];
     if(!scopes.includes(SCOPE)||scopes.some(x=>x!==SCOPE))return fail("GOOGLE_SCOPE_MISMATCH");
     const lifetime=Number(r.expires_in),token=r.access_token;
     if(typeof token!=="string"||!token||/[\r\n]/.test(token)||!Number.isFinite(lifetime)||lifetime<=60||lifetime>86400||String(r.token_type).toLowerCase()!=="bearer")return fail("GOOGLE_INVALID_GRANT");
     grant={token,expiresAt:clock()+lifetime*1000-60000};
     pending=null;resolve({authorized:true,expiresAt:grant.expiresAt});
    };
    try{
     const client=oauth.initTokenClient({client_id:clientId,scope:SCOPE,include_granted_scopes:false,callback,error_callback:()=>fail("GOOGLE_POPUP_FAILED")});
     client.requestAccessToken({prompt:"select_account"});
    }catch{fail("GOOGLE_POPUP_FAILED");}
   });
  }
  function hasGrant(){return !!grant&&clock()<grant.expiresAt;}
  async function withToken(fn){
   if(!hasGrant()){grant=null;throw Error("GOOGLE_AUTH_REQUIRED");}
   if(typeof fn!=="function")throw Error("INVALID_AUTH_CONSUMER");
   const n=generation;
   try{const result=await fn(grant.token);if(generation!==n)throw Error("GOOGLE_AUTH_CANCELLED");return result;}
   catch(e){if(generation===n&&e?.message==="GOOGLE_AUTH_EXPIRED")clear();throw e;}
  }
  // Website account switch/sign-out must call clear; never automatically merge identities.
  return Object.freeze({authorize,hasGrant,withToken,clear});
 }
 return Object.freeze({SCOPE,GIS_URL,loadGIS,createSession});
});
