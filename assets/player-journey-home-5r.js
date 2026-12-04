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
})();
