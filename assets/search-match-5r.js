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
/* Token AND match: the full squashed query as one needle, or every
* whitespace-separated term appearing somewhere in the fields. */
function matches(fields,query){
const needle=norm(query);if(!needle)return false;
const b=blob(fields);if(!b)return false;
if(b.includes(needle))return true;
const ts=termsOf(query);
return ts.length>1&&ts.every(t=>b.includes(t));
}
/* Ranking score for the global search: 0 exact, 1 prefix, 2 substring,
* 3 token-AND across fields, -1 no match. Preserves the legacy tiers. */
function score(fields,query){
const needle=norm(query);if(!needle)return -1;
const keys=expand(fields).map(norm).filter(Boolean);
let s=-1;
for(const k of keys){
if(k===needle)return 0;
if(k.startsWith(needle))s=s<0?1:Math.min(s,1);
else if(k.includes(needle))s=s<0?2:Math.min(s,2);
}
if(s>=0)return s;
const ts=termsOf(query);
if(ts.length>1){
const b=keys.join("\n");
if(ts.every(t=>b.includes(t)))return 3;
}
return -1;
}
window.SearchMatch5R=Object.freeze({norm,terms:termsOf,matches,score,aliasesFor,expand,aliases:SEARCH_ALIASES_5R});
})();
