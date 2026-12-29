import {describe,expect,it} from "vitest";
import {localCloudImportBlockReason,listLocalCloudImportBlockReasons,listLocalCloudAbilityConfirmationIds} from "./creator-cloud-sync";
import {characterStorageKey,ROSTER_KEY,type RosterStorage} from "./local-roster";
const owner="ownerA",base=(id:string)=>({id,v:10,ruleset:"2024",cls:"遊俠",meta:{name:"QA "+id},level:5,abilitiesConfirmed:true,base:{str:10,dex:14,con:14,int:10,wis:14,cha:10}});
const ids=["cGuest","cOversized","cWrongVersion","cIdMismatch","cForeign","cBadBinding","cOrphan","cReady","cDraft","cIncomplete","cMissing","cLegacy"];
function fixture(){
 const map=new Map<string,string>(),storage:RosterStorage={getItem:k=>map.get(k)??null,setItem:(k,v)=>{map.set(k,v)},removeItem:k=>{map.delete(k)}};
 const put=(id:string,save:unknown)=>storage.setItem(characterStorageKey(id),JSON.stringify(save));
 storage.setItem(ROSTER_KEY,JSON.stringify(ids.map(id=>({id,name:id,ruleset:"2024",cls:"遊俠",level:5,ts:1}))));
 for(const id of ids)put(id,base(id));
 put("cOversized",{...base("cOversized"),meta:{photo:"A".repeat(530000)}});
 put("cWrongVersion",{...base("cWrongVersion"),v:999});put("cIdMismatch",base("cDifferent"));
 storage.setItem("dnd5r:convex-sync:cForeign",JSON.stringify({ownerId:"ownerB",pendingFirst:true}));
 storage.setItem("dnd5r:convex-sync:cBadBinding","{broken");
 storage.setItem("dnd5r:convex-sync:cOrphan",JSON.stringify({ownerId:owner,baseline:{ownerId:owner,revision:1,digest:"a".repeat(64),digestVersion:2}}));
 for(const id of ["cReady","cDraft"])storage.setItem("dnd5r:convex-sync:"+id,JSON.stringify({ownerId:owner,pendingFirst:true}));
 put("cDraft",{...base("cDraft"),abilitiesConfirmed:false});storage.setItem("dnd5r:convex-sync:cIncomplete",JSON.stringify({ownerId:owner}));
 storage.removeItem(characterStorageKey("cMissing"));put("cLegacy",{...base("cLegacy"),ruleset:"2014"});
 return {map,storage};
}
describe("read-only local cloud import block reasons",()=>{
 it("distinguishes exact exclusions while preserving every byte",()=>{
  const {map,storage}=fixture(),before=[...map];
  expect(listLocalCloudImportBlockReasons(storage,owner,new Set())).toEqual([
   {characterId:"cOversized",reason:"size"},{characterId:"cWrongVersion",reason:"save_invalid"},
   {characterId:"cIdMismatch",reason:"id_mismatch"},{characterId:"cForeign",reason:"other_account"},
   {characterId:"cBadBinding",reason:"binding_invalid"},{characterId:"cOrphan",reason:"cloud_record_missing"},
   {characterId:"cIncomplete",reason:"binding_incomplete"},{characterId:"cMissing",reason:"save_invalid"}
  ]);
  expect([...map]).toEqual(before);
 });
 it("does not report an orphan once its real cloud row exists; no guest diagnosis without an owner",()=>{
  const {map,storage}=fixture(),before=[...map];
  expect(localCloudImportBlockReason(storage,"cOrphan",owner,new Set(["cOrphan"]))).toBeNull();
  expect(localCloudImportBlockReason(storage,"cGuest","",new Set())).toBeNull();
  expect([...map]).toEqual(before);
 });
 it("identifies the exact existing upload guard for guest, own orphan and pending draft",()=>{
  const {map,storage}=fixture();
  for(const id of ["cGuest","cOrphan","cForeign","cBadBinding","cLegacy"])storage.setItem(characterStorageKey(id),JSON.stringify({...JSON.parse(storage.getItem(characterStorageKey(id))!),abilitiesConfirmed:false}));
  const before=[...map];
  expect(listLocalCloudAbilityConfirmationIds(storage,owner,new Set())).toEqual(["cGuest","cOrphan","cDraft"]);
  expect(listLocalCloudAbilityConfirmationIds(storage,owner,new Set(["cOrphan"]))).toEqual(["cGuest","cDraft"]);
  expect([...map]).toEqual(before);
 });
});
