import { describe, expect, it } from "vitest";
import { validateCharacterJson, MAX_CHARACTER_BYTES } from "../convex/lib/characterPayload";

describe("D&D 5R canonical JSON upload contract", () => {
  const save = (v:9|10|11|12, ruleset:"2014"|"2024", id="c12345") => ({v,ruleset,id,meta:{name:"奈瑟琳"},spellByClass:{druid:["Guiding Bolt"]},play:{hp:18},classLevels:{druid:4}});
  it("accepts native 2024 Save v10 and stable id",()=>expect(validateCharacterJson(JSON.stringify(save(10,"2024")))).toEqual({characterId:"c12345",saveVersion:10,ruleset:"2024"}));
  it("accepts native 2014 Save v9",()=>expect(validateCharacterJson(JSON.stringify(save(9,"2014")))).toEqual({characterId:"c12345",saveVersion:9,ruleset:"2014"}));
  it("accepts native 2014 Save v10 without remapping",()=>expect(validateCharacterJson(JSON.stringify(save(10,"2014"))).ruleset).toBe("2014"));
  it("preserves original opaque JSON payload unchanged",()=>{const original=JSON.stringify({...save(10,"2024"),nonCanonicalFutureField:{"unknown":"keep"},gear:[1,2]});validateCharacterJson(original);expect(JSON.parse(original).nonCanonicalFutureField.unknown).toBe("keep");});
  it("rejects older alias version/characterId keys which real serializer never uses",()=>expect(()=>validateCharacterJson(JSON.stringify({version:10,ruleset:"2024",characterId:"test"}))).toThrow("UNSUPPORTED_SAVE_VERSION"));
  it("rejects unsupported ruleset, never guesses 2014/2024",()=>expect(()=>validateCharacterJson(JSON.stringify({...save(10,"2024"),ruleset:"2013"}))).toThrow("UNSUPPORTED_RULESET"));
  it("rejects malformed id",()=>expect(()=>validateCharacterJson(JSON.stringify({...save(10,"2024"),id:"../evil"}))).toThrow("INVALID_CHARACTER_ID"));
  it("rejects invalid JSON and arrays",()=>{expect(()=>validateCharacterJson("{")).toThrow("INVALID_JSON");expect(()=>validateCharacterJson("[]")).toThrow("INVALID_SAVE");});
  it("rejects oversized payload before parse",()=>expect(()=>validateCharacterJson("x".repeat(MAX_CHARACTER_BYTES+1))).toThrow("CHARACTER_TOO_LARGE"));
  it("stores v11 2024 life-feat saves as opaque canonical JSON without downgrading",()=>{
    const raw=JSON.stringify({...save(11,"2024"),asi:{4:{feat:"synthetic-life-feat"}},houseBoonLifeNoAsi:true,custom:{unknown:"preserved"}});
    expect(validateCharacterJson(raw)).toEqual({characterId:"c12345",saveVersion:11,ruleset:"2024"});
    expect(JSON.parse(raw).custom.unknown).toBe("preserved");
  });
  it("stores v12 opted-in 2024 house profile without changing byte-level JSON",()=>{
    const raw=JSON.stringify({...save(12,"2024"),houseP0:{profile:"house-2024-v0.48",hp:{},compensation:{}},method:"double-ordered",unknownFutureField:{preserve:true}});
    expect(validateCharacterJson(raw)).toEqual({characterId:"c12345",saveVersion:12,ruleset:"2024"});
    expect(JSON.parse(raw).houseP0.profile).toBe("house-2024-v0.48");
  });
  it("v12 House P0 rejects WoW DLC identities at the Cloud boundary without blocking ordinary v10 WoW saves",()=>{
    const house={...save(12,"2024"),houseP0:{profile:"house-2024-v0.48",hp:{}}};
    for(const marker of [
      {dlcId:"wow-2026"},
      {wowClassId:"monk"},
      {wowSpecializationId:"windwalker"},
      {wowProvider:{private:true}},
      {spChoices:{wowOriginId:"elf:wowsptBloodElf00"}}
    ]){
      const mixed={...house,...marker};
      expect(()=>validateCharacterJson(JSON.stringify(mixed))).toThrow("HOUSE_WOW_MODE_CONFLICT");
      const wowV10={...mixed,v:10,houseP0:undefined};
      expect(validateCharacterJson(JSON.stringify(wowV10)).saveVersion).toBe(10);
    }
    expect(validateCharacterJson(JSON.stringify({...house,spChoices:{hFeat:"Skilled"}})).saveVersion).toBe(12);
  });
  it("fails closed for v11/v12 2014, no house profile, wrong profile shape, and future v13",()=>{
    expect(()=>validateCharacterJson(JSON.stringify(save(11,"2014")))).toThrow("UNSUPPORTED_SAVE_RULESET");
    expect(()=>validateCharacterJson(JSON.stringify({...save(12,"2014"),houseP0:{profile:"house-2024-v0.48",hp:{}}}))).toThrow("UNSUPPORTED_SAVE_RULESET");
    expect(()=>validateCharacterJson(JSON.stringify(save(12,"2024")))).toThrow("INVALID_HOUSE_PROFILE");
    expect(()=>validateCharacterJson(JSON.stringify({...save(12,"2024"),houseP0:{profile:"not-house",hp:{}}}))).toThrow("INVALID_HOUSE_PROFILE");
    expect(()=>validateCharacterJson(JSON.stringify({...save(12,"2024"),houseP0:{profile:"house-2024-v0.48",hp:[]}}))).toThrow("INVALID_HOUSE_PROFILE");
    expect(()=>validateCharacterJson(JSON.stringify({...save(11,"2024"),houseP0:{profile:"house-2024-v0.48",hp:{}}}))).toThrow("HOUSE_PROFILE_VERSION_MISMATCH");
    expect(()=>validateCharacterJson(JSON.stringify({...save(10,"2024"),houseP0:{profile:"house-2024-v0.48",hp:{}}}))).toThrow("HOUSE_PROFILE_VERSION_MISMATCH");
    expect(()=>validateCharacterJson(JSON.stringify({...save(10,"2024"),v:13}))).toThrow("UNSUPPORTED_SAVE_VERSION");
  });
});
