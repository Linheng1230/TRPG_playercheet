/* Canonical 5R feature resolver. Contains no rule text.
 * PHB2024 rules live in ZIZI_5R_FULL_FEATURE_RULES; expansion subclasses
 * (費倫/AU/Ravenloft) resolve from ZIZI_5R_SUBCLASS_EXPANSION.rules with the
 * same key shape, so previews/encyclopedia/ability lookup share one path. */
window.resolveFeatureRuleSource2024=function(cls,sub,key,lv){
  var dbs=[window.ZIZI_5R_FULL_FEATURE_RULES||{},window.ZIZI_5R_SUBCLASS_EXPANSION?.rules||{}];
  cls=String(cls||"");sub=String(sub||"");key=String(key||"").trim();lv=Number(lv||0);
  if(lv){for(var i=0;i<dbs.length;i++){var exact=dbs[i][cls+"|"+sub+"|"+key+"|"+lv]||dbs[i][cls+"||"+key+"|"+lv];if(exact)return exact;}}
  var p1=cls+"|"+sub+"|"+key+"|",p2=cls+"||"+key+"|",found=[];
  dbs.forEach(function(db){Object.entries(db).forEach(function(kv){if(kv[0].startsWith(p1)||kv[0].startsWith(p2))found.push([Number(kv[0].split("|").pop())||0,kv[1]]);});});
  if(!found.length)return "";found.sort(function(a,b){return a[0]-b[0]});
  var unique=[...new Set(found.map(function(x){return x[1]}))];return unique.length===1?unique[0]:found[0][1];
};

// Player presentation only: the two exact suffixes are editorial provenance,
// not rules. Raw source and candidate status remain available for audit.
window.playerFeatureRuleText2024=function(value){
  return String(value||"").replace(/\s*（(?:AU：指定繁中參考規則已逐項核對；正式原文待核。|RTHW：指定繁中參考規則已逐項核對；完整官方原文待核，目標與非自動效果由DM確認。)）\s*$/u,"");
};
window.resolveFeatureRule2024=function(cls,sub,key,lv){
  return window.playerFeatureRuleText2024(window.resolveFeatureRuleSource2024(cls,sub,key,lv));
};
