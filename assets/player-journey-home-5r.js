/* Explicit home choices reuse the creator's existing UI preference.
 * Never touch character saves, ruleset, quiz answers or authentication. */
(function(){
 "use strict";
 const key="dnd5r:first-visit:mode:v1";
 document.querySelectorAll("[data-journey-mode]").forEach(link=>{
  link.addEventListener("click",()=>{
   const mode=link.dataset.journeyMode;
   if(mode!=="novice"&&mode!=="expert")return;
   try{localStorage.setItem(key,mode)}catch(_){}
  });
 });

 const mount=document.getElementById("academyHome");
 const step=new URLSearchParams(location.search).get("step");
 if(!mount||!step||!(/^(lesson\.welcome|quiz\.(intro|result|review|q(0[1-9]|10))|practice\.intro)$/).test(step))return;
 mount.hidden=false;
 document.body.classList.add("journey-teaching-active");
 const sources=["./assets/data/name-migrations-5r.js?v=20261203-display-projection-v1", "./assets/new-player-academy-content-2024.js?v=20261204-foundations-1", "./assets/class-fit-quiz-5r.js?v=20261116-remediate-1", "./assets/data/academy-catalog-2024.js?v=20261116-30-1", "./assets/new-player-academy-bridge.js?v=20261116-30-2", "./assets/first-session-tutorial-5r.js?v=20261204-practice-1", "./assets/shared-dice-core.js?v=20261205-common-core-0f7a275", "./assets/academy-practice-dice-5r.js?v=20261205-practice-dice-v1", "./assets/academy-quiz-journey.js?v=20261209-guided-entry"];
 (async()=>{
  try{
   for(const src of sources){
    await new Promise((resolve,reject)=>{
     const script=document.createElement("script");
     script.src=src;script.onload=resolve;script.onerror=()=>reject(new Error(src));
     document.head.append(script);
    });
   }
   mount.scrollIntoView({block:"start",behavior:"instant"});
  }catch(error){
   document.getElementById("academyNotice").textContent="教材暫時無法載入，請重新整理或返回首頁。";
   console.error("Academy lesson load failed",error);
  }
 })();
})();
