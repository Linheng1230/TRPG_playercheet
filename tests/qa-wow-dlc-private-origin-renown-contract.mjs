import assert from "node:assert/strict";
import {
 inspectWowPrivateOriginRenownManifest as inspect,
 WOW_PRIVATE_ORIGIN_SOURCE_SHA256 as originSHA,
 WOW_PRIVATE_ORIGIN_SNAPSHOT_SHA256 as snapshotSHA,
 WOW_PRIVATE_RENOWN_GENERAL_SHA256 as generalSHA
} from "../assets/wow-dlc-private-origin-renown-contract.mjs";

const sha="a".repeat(64);
const alliance=["darnassus","exodar","gilneas","gnomeregan","ironforge","obsidian","stormwind","tushui"];
const horde=["bilgewater","darktalons","darkspear","huojin","orgrimmar","silvermoon","thunderbluff","undercity"];
const neutral=["steamwheedle","valdrakken","earthenring","cenarion","kirintor"];
const ids=["dracthyr","draenei","dwarf","earthen","elf","forsaken","gnome","goblin",
 "haranir","human","orc","pandaren","tauren","troll","vulpera","worgen",
 "gnome:mechagnome","elf:wowsptBloodElf00","elf:wowsptNightElf00",
 "elf:wowsptVoidElf000","elf:wowsptNightborne"];
const species=ids.map((id,i)=>({
 id,sourceRef:i%3===0?"wowPage000000000/abc123456789abcd":"wowspMockSource000",
 sourceSha:sha,sourcePageRef:"wowPage000000000/abc123456789abcd",
 sourcePageSha:sha,sourceKind:i%3===0?"core-bridge":"native",
 traitPins:[{id:"wowsptDummy0000",sha}],referenceOnly:true,autoGrant:false
}));
const organizations=[...alliance.map(id=>[id,"alliance"]),
 ...horde.map(id=>[id,"horde"]),...neutral.map(id=>[id,null])]
 .map(([id,parentFactionId])=>({
  id,parentFactionId,specificSourceStatus:id==="gnomeregan"?"PROTECTED_HOLD":"PRIVATE_SOURCE_REFERENCE",
  specificSourceContractSha:id==="gnomeregan"?null:sha,referenceOnly:true,autoRewards:false,autoDiscount:false
 }));
const example={schemaVersion:1,dlcId:"wow-2026",
 originSourceSha:originSHA,originSnapshotSha:snapshotSHA,generalRenownSourceSha:generalSHA,
 speciesCount:21,organizationCount:21,specificReferenceCount:20,protectedCount:1,species,organizations};
let checks=0;
function good(x){const r=inspect(x);assert.equal(r.ok,true,JSON.stringify(r.blockers));assert.equal(r.importable,false);assert.equal(r.playable,false);checks++}
function bad(x){const r=inspect(x);assert.equal(r.ok,false);assert.equal(r.importable,false);assert.equal(r.playable,false);checks++}
const changed=(f)=>{const x=structuredClone(example);f(x);return x};
good(example);good(structuredClone(example));
bad(changed(x=>x.schemaVersion=2));
bad(changed(x=>x.originSourceSha="b".repeat(64)));
bad(changed(x=>x.originSnapshotSha="b".repeat(64)));
bad(changed(x=>x.generalRenownSourceSha="b".repeat(64)));
bad(changed(x=>x.speciesCount=20));
bad(changed(x=>x.species=x.species.slice(1)));
bad(changed(x=>x.species[1].id=x.species[0].id));
bad(changed(x=>x.species[0].traitPins[0].sha="bad"));
bad(changed(x=>x.species[0].traitPins.push(x.species[0].traitPins[0])));
bad(changed(x=>x.species[0].sourceRef="<script>"));
bad(changed(x=>x.species[0].sourceKind="native"));
bad(changed(x=>x.species[1].autoGrant=true));
bad(changed(x=>x.species[1].name="unauthorized paid name"));
bad(changed(x=>x.species[1].description="private rule text"));
bad(changed(x=>x.species[1].effectChanges=[]));
bad(changed(x=>x.species[1].traitPins[0].body="private"));
bad(changed(x=>x.species[1].traitPins[0].id="bad"));
bad(changed(x=>x.organizations=x.organizations.slice(1)));
bad(changed(x=>x.organizationCount=20));
bad(changed(x=>x.organizations[1].id=x.organizations[0].id));
bad(changed(x=>x.organizations[0].parentFactionId="horde"));
bad(changed(x=>x.organizations[3].specificSourceStatus="PRIVATE_SOURCE_REFERENCE"));
bad(changed(x=>x.organizations[3].specificSourceContractSha=sha));
bad(changed(x=>x.organizations[0].specificSourceStatus="PUBLISHED"));
bad(changed(x=>x.organizations[0].specificSourceContractSha=null));
bad(changed(x=>x.organizations[0].autoDiscount=true));
bad(changed(x=>x.organizations[0].autoRewards=true));
bad(changed(x=>x.organizations[0].discountPercent=25));
bad(changed(x=>x.organizations[0].perks=[{grant:true}]));
bad(changed(x=>x.specificReferenceCount=21));
bad(changed(x=>x.protectedCount=0));
bad(changed(x=>x.price=100));
bad(changed(x=>x.rules="premium rules"));
bad(changed(x=>x.species[1].sourcePageSha="z".repeat(64)));
bad(changed(x=>x.organizations[0].parentFactionId=null));
console.log("WOW_PRIVATE_ORIGIN_RENOWN_METADATA_PASS",checks);
