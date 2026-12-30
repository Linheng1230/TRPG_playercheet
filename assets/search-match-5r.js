/* Shared 5R search matching: one normalization + whitespace-token AND matcher
* for every search surface (global search, spell/item/creature/feat compendia,
* shop, character-sheet loot picker, craft catalog, creator spell picker).
*
* Modelled on the play-status action deck's verified token matcher
* (normalize -> split on whitespace -> every term must hit), with the global
* search normalization spec (lowercase + NFKD + strip spaces/punctuation) so
* multi-word queries ("治療 傷勢", "火球 傷害", "cloak protection") and
* spaceless English ("herbalismkit") behave identically on every surface.
*
* Colloquial / legacy aliases live in SEARCH_ALIASES_5R below — one shared
* table instead of per-surface hard-coded strings. The global search folds
* the same table into its index (see aliasesFor). Sources for the seeded
* entries: the loot picker's former hard-coded Herbalism Kit alias, the spell
* reference's former Guiding Bolt aliases, and PHB14_SPELL_ALIAS in
* index.html (治療傷口/治療傷勢 are the established alternate names of
* 療傷術, 群體治療傷口/群體治療傷勢 of 群體療傷術).
*/
(()=>{"use strict";
const norm=v=>String(v??"").toLocaleLowerCase("zh-Hant").normalize("NFKD").replace(/[\s\-_|｜()（）\[\]、，,.。'"“”‘’・·:：;；!?！？/\\+]+/g,"");
const termsOf=q=>[...new Set(String(q??"").toLocaleLowerCase("zh-Hant").normalize("NFKD").split(/[\s\-_|｜,，、;；]+/).map(t=>norm(t)).filter(Boolean))];
const SEARCH_ALIASES_5R={
"草藥工具":["草藥師工具","草藥工具組","Herbalism Kit"],
"曳光彈":["光導箭","光導劍","翼光彈"],
"療傷術":["治療傷勢","治療傷口"],
"群體療傷術":["群體治療傷勢","群體治療傷口"]
};
const aliasMap=new Map(Object.entries(SEARCH_ALIASES_5R).map(([k,v])=>[norm(k),v]));
function aliasesFor(name){return aliasMap.get(norm(name))||[]}
function expand(fields){
const out=[];
for(const f of fields||[]){
if(f==null)continue;
const s=String(f);out.push(s);
const extra=aliasMap.get(norm(s));if(extra)out.push(...extra);
}
return out;
}
function blob(fields){return expand(fields).map(norm).filter(Boolean).join("\n")}
/* Simplified/variant folding (assets/search-fold-5r.js, generated from
* OpenCC t2s): fold both query and fields through the same table so input
* typed or pasted in simplified Chinese finds the traditional entries.
* Folding is lookup-only; stored/displayed text is never rewritten. */
const foldMap=(()=>{const t=window.SearchFold5R;if(!t||typeof t.trad!=="string"||typeof t.simp!=="string")return null;const m=new Map();const a=[...t.trad],b=[...t.simp];for(let i=0;i<a.length&&i<b.length;i++)if(!m.has(a[i]))m.set(a[i],b[i]);return m.size?m:null})();
function fold(s){if(!foldMap)return s;let out="";for(const ch of s)out+=foldMap.get(ch)||ch;return out}
function tierOfKeys(keys,needle){
let s=-1;
for(const k of keys){
if(k===needle)return 0;
if(k.startsWith(needle))s=s<0?1:Math.min(s,1);
else if(k.includes(needle))s=s<0?2:Math.min(s,2);
}
return s;
}
function tokenTier(keys,ts){const b=keys.join("\n");return ts.every(t=>b.includes(t))?3:-1}
/* One-edit tolerance: true when a and b differ by at most one missing,
* extra or substituted character. Operates on code points. */
function lev1(a,b){
const x=[...a],y=[...b];
if(Math.abs(x.length-y.length)>1)return false;
if(x.length>y.length)return lev1(b,a);
let i=0,j=0,edits=0;
while(i<x.length&&j<y.length){
if(x[i]===y[j]){i++;j++;continue}
if(++edits>1)return false;
if(x.length===y.length)i++;
j++;
}
return edits+(x.length-i)+(y.length-j)<=1;
}
/* Fuzzy hit: the squashed query (length >= 3, so short ambiguous queries
* stay exact-only) is within one edit of a whole key or of a key prefix of
* near-equal length. Prefix windows keep "name typed with one wrong char"
* working against longer entry names without opening the floodgates. */
const FUZZY_TIER=4;
function fuzzyTier(keys,needle){
const n=[...needle].length;
if(n<3)return -1;
for(const k of keys){
if(lev1(needle,k))return FUZZY_TIER;
const kl=[...k].length;
for(const w of [n-1,n,n+1]){
if(w>=3&&w<kl&&lev1(needle,k.slice(0,w)))return FUZZY_TIER;
}
}
return -1;
}
/* Token AND match: the full squashed query as one needle, or every
* whitespace-separated term appearing somewhere in the fields. Falls back
* to the folded form (simplified input), then to one-edit fuzzy. */
function matches(fields,query){
const needle=norm(query);if(!needle)return false;
const keys=expand(fields).map(norm).filter(Boolean);
if(!keys.length)return false;
const b=keys.join("\n");
if(b.includes(needle))return true;
const ts=termsOf(query);
if(ts.length>1&&ts.every(t=>b.includes(t)))return true;
if(foldMap){
const fb=keys.map(fold).join("\n"),fn=fold(needle);
if(fb.includes(fn))return true;
if(ts.length>1&&ts.every(t=>fb.includes(fold(t))))return true;
}
return fuzzyTier(keys,needle)>=0;
}
/* Ranking score: 0 exact, 1 prefix, 2 substring, 3 token-AND across
* fields, 4 one-edit fuzzy, -1 no match. The folded (simplified) form is
* scored with the same tiers as the raw form; fuzzy always ranks last. */
function score(fields,query){
const needle=norm(query);if(!needle)return -1;
const keys=expand(fields).map(norm).filter(Boolean);
if(!keys.length)return -1;
let s=tierOfKeys(keys,needle);
if(s>=0)return s;
const ts=termsOf(query);
if(foldMap){
const fk=keys.map(fold),fn=fold(needle);
s=tierOfKeys(fk,fn);
if(s>=0)return s;
if(ts.length>1){const t=tokenTier(fk,ts.map(fold));if(t>=0)return t}
}
if(ts.length>1){const t=tokenTier(keys,ts);if(t>=0)return t}
return fuzzyTier(keys,needle);
}
/* Stable partition: rows whose tier is the fuzzy tier move behind every
* exact/folded/token hit, keeping their relative order. Surfaces call
* this after their own sort so correct hits always precede fuzzy ones. */
function orderFuzzyLast(rows,tierOf){
if(!Array.isArray(rows)||rows.length<2)return rows;
const head=[],tail=[];
for(const r of rows)(tierOf(r)>=FUZZY_TIER?tail:head).push(r);
return tail.length?head.concat(tail):rows;
}
window.SearchMatch5R=Object.freeze({norm,terms:termsOf,matches,score,tier:score,fold,fuzzy:(fields,query)=>fuzzyTier(expand(fields).map(norm).filter(Boolean),norm(query))>=0,orderFuzzyLast,aliasesFor,expand,aliases:SEARCH_ALIASES_5R});
})();
