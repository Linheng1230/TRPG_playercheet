/* D&D 2024 Origin feat repeatability, shared pure policy for #232.
 * No character state, granting, official ASI changes, or third-party feats.
 * UI, save-validation and projection must pass the SAME Origin acquisitions.
 * Ref: D&D Beyond 2024 Basic Rules, Feats, Repeatable subheadings. */
(function(root){
"use strict";
const ONE_TIME=Object.freeze(["警覺","匠人","治療者","幸運","樂師","蠻力攻擊者","酒館鬥士","堅韌"]);
const MAGIC_LISTS=Object.freeze(["牧師","德魯伊","法師"]);
const normalize=x=>typeof x==="string"?x.normalize("NFKC").trim().replace(/\s+/g,""):"";
function identity(name){
 const s=normalize(name);
 const expansion=root.FeatExpansion2024?.byName(name);
 if(expansion?.category==="origin"&&root.FeatExpansion2024.modeAllowed(expansion,{ruleset:"2024",house:true}))return {ok:true,id:expansion.id,key:expansion.id,repeatable:false};
 if(ONE_TIME.includes(s))return {ok:true,id:s,key:s,repeatable:false};
 if(s==="多才多藝")return {ok:true,id:s,key:s,repeatable:true};
 const m=/^法術新手\((牧師|德魯伊|法師)\)$/.exec(s);
 if(m)return {ok:true,id:"法術新手",key:"法術新手("+m[1]+")",list:m[1],repeatable:true};
 // Never guess the spell list of a legacy, unqualified acquisition.
 return {ok:false,code:s==="法術新手"?"MISSING_MAGIC_LIST":"UNKNOWN_ORIGIN_FEAT"};
}
function nameOf(entry){return typeof entry==="string"?entry:entry?.feat??entry?.name;}
function acquisitions(existing){
 if(!Array.isArray(existing)||existing.length>64)return {ok:false,code:"BAD_ACQUISITIONS"};
 const out=[],sources=new Set();
 for(const item of existing){
  if(item===null||typeof item!=="object"&&typeof item!=="string")return {ok:false,code:"BAD_ACQUISITION"};
  if(typeof item==="object"){
   const s=item.source;
   if(typeof s!=="string"||!s.trim()||s.length>150||sources.has(s))return {ok:false,code:"DUPLICATE_OR_MISSING_SOURCE"};
   sources.add(s);
  }
  const id=identity(nameOf(item));
  if(!id.ok)return id;
  if(id.id!=="多才多藝"&&out.some(other=>other.key===id.key))return {ok:false,code:id.id==="法術新手"?"DUPLICATE_MAGIC_LIST":"DUPLICATE_FEAT"};
  out.push(id);
 }
 return {ok:true,items:out};
}
function eligible(existing,candidate){
 const acquired=acquisitions(existing);
 if(!acquired.ok)return {ok:false,code:"INVALID_EXISTING",detail:acquired.code};
 const next=identity(candidate);
 if(!next.ok)return next;
 if(next.id!=="多才多藝"&&acquired.items.some(x=>x.key===next.key))
  return {ok:false,code:next.id==="法術新手"?"DUPLICATE_MAGIC_LIST":"DUPLICATE_FEAT"};
 return {ok:true,identity:next};
}
function validateAll(existing){return acquisitions(existing);}
const api=Object.freeze({ONE_TIME,MAGIC_LISTS,identity,eligible,validateAll});
if(typeof module==="object"&&module.exports)module.exports=api;
else root.HouseOriginRepeatPolicy5R=api;
})(globalThis);
