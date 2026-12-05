import {describe,it,expect} from "vitest";
import {applyRenownEvent} from "../convex/lib/wowRenownLedger";
import {
  reviewRepeatRenownRequest,
  type LastApprovedRenownRequest,
  type RenownRequestAccount
} from "../convex/lib/wowRenownRequestReview";

const manifest="a".repeat(64);
const content="b".repeat(64);
const originId="org-a";
const campaign="campaign-one";
const others=["org-a","org-b"];
const account=():RenownRequestAccount=>({
  campaignId:campaign,
  subjectKey:"character:test-character",
  manifestSha:manifest,
  contentBundleSha:content,
  revision:4,
  entries:[{organizationId:originId,score:10},{organizationId:"org-b",score:3}]
});
const claim=():LastApprovedRenownRequest=>({
  campaignId:campaign,
  subjectKey:account().subjectKey,
  organizationId:originId,
  manifestSha:manifest,
  contentBundleSha:content,
  accountRevision:4,
  scoreAtApproval:10
});
function inspect(overrides:Partial<Parameters<typeof reviewRepeatRenownRequest>[0]>={}){
  return reviewRepeatRenownRequest({
    campaignId:campaign,
    organizationId:originId,
    referenceOrganizationIds:others,
    expectedManifestSha:manifest,
    expectedContentBundleSha:content,
    account:account(),
    lastApprovedRequest:claim(),
    ...overrides
  });
}
describe("WoW private renown reward re-request: advisory only, no grant",()=>{
  it("requires GM review even for first request",()=>{
    const v=inspect({lastApprovedRequest:null});
    expect(v).toMatchObject({status:"FIRST_REQUEST_GM_REVIEW",currentScore:10,previousApprovedScore:null});
  });
  it("accepts an actual authoritative GM increase as evidence only",()=>{
    const reference={organizations:[{id:"org-a",parentFactionId:null},{id:"org-b",parentFactionId:null}],transferThresholds:[]};
    const s=account();
    const recorded=applyRenownEvent({reference,origin:null,entries:s.entries.map(e=>({...e,reached:[]})),
      automation:false,organizationId:originId,operation:"adjust",amount:1});
    const v=inspect({account:{...s,revision:5,entries:recorded.entries}});
    expect(v).toMatchObject({status:"INCREASE_EVIDENCED_GM_REVIEW",currentScore:11,previousApprovedScore:10,scoreIncreaseEvidenced:true});
  });
  it("does not unlock on a new revision without a higher score",()=>{
    expect(inspect({account:{...account(),revision:5}}).status).toBe("WAIT_FOR_POST_REQUEST_RENOWN_INCREASE");
  });
  it("does not unlock from an unrecorded changed score at the same revision",()=>{
    expect(inspect({account:{...account(),entries:[{organizationId:originId,score:11}],revision:4}}).status)
      .toBe("WAIT_FOR_POST_REQUEST_RENOWN_INCREASE");
  });
  it("does not unlock if another organization grows",()=>{
    expect(inspect({account:{...account(),revision:5,entries:[{organizationId:originId,score:10},{organizationId:"org-b",score:50}]}}).status)
      .toBe("WAIT_FOR_POST_REQUEST_RENOWN_INCREASE");
  });
  it("does not unlock on decreased score or a partial recovery",()=>{
    for(const score of [8,9,10]){
      expect(inspect({account:{...account(),revision:8,entries:[{organizationId:originId,score}]}}).status)
        .toBe("WAIT_FOR_POST_REQUEST_RENOWN_INCREASE");
    }
  });
  it("ignores item-use counters rather than treating them as GM renown requests",()=>{
    const args={campaignId:campaign,organizationId:originId,referenceOrganizationIds:others,
      expectedManifestSha:manifest,expectedContentBundleSha:content,
      account:{...account(),revision:5},lastApprovedRequest:claim()};
    const expected=reviewRepeatRenownRequest(args);
    expect(expected.status).toBe("WAIT_FOR_POST_REQUEST_RENOWN_INCREASE");
    for(const itemUsesSpent of [0,1,2,3]){
      const spoofed={...args,itemUsesSpent};expect(reviewRepeatRenownRequest(spoofed)).toEqual(expected);
    }
  });
  it("keeps unknown organizations and missing scores closed",()=>{
    expect(inspect({organizationId:"invented"}).status).toBe("ORGANIZATION_NOT_IN_REFERENCE");
    expect(inspect({account:{...account(),entries:[]}}).status).toBe("RENOWN_SCORE_MISSING");
  });
  it("fails closed when source manifest or content bundle changes",()=>{
    const changed={...account(),manifestSha:"c".repeat(64)};
    expect(inspect({account:changed}).status).toBe("PROVENANCE_HOLD");
    expect(inspect({account:{...account(),contentBundleSha:"c".repeat(64)}}).status).toBe("PROVENANCE_HOLD");
    expect(inspect({lastApprovedRequest:{...claim(),manifestSha:"c".repeat(64)}}).status).toBe("PROVENANCE_HOLD");
  });
  it("fails closed for campaign/subject/organization replay",()=>{
    expect(inspect({lastApprovedRequest:{...claim(),subjectKey:"character:other"}}).status).toBe("PROVENANCE_HOLD");
    expect(inspect({lastApprovedRequest:{...claim(),organizationId:"org-b"}}).status).toBe("PROVENANCE_HOLD");
    expect(inspect({account:{...account(),subjectKey:"party"}}).status).toBe("PROVENANCE_HOLD");
  });
  it("rejects claim timestamps/revisions from the future",()=>{
    expect(inspect({lastApprovedRequest:{...claim(),accountRevision:99}}).status).toBe("PROVENANCE_HOLD");
    expect(inspect({lastApprovedRequest:{...claim(),accountRevision:-1}}).status).toBe("PROVENANCE_HOLD");
  });
  it("rejects invalid signed scores and corrupt ledger revisions",()=>{
    expect(inspect({account:{...account(),entries:[{organizationId:originId,score:Infinity}]}}).status).toBe("PROVENANCE_HOLD");
    expect(inspect({account:{...account(),revision:1.5}}).status).toBe("PROVENANCE_HOLD");
    expect(inspect({lastApprovedRequest:{...claim(),scoreAtApproval:NaN}}).status).toBe("PROVENANCE_HOLD");
  });
  it("detects duplicate organizations and duplicate ledger entries",()=>{
    expect(inspect({referenceOrganizationIds:[originId,originId]}).status).toBe("PROVENANCE_HOLD");
    expect(inspect({account:{...account(),entries:[...account().entries,...account().entries]}}).status).toBe("PROVENANCE_HOLD");
  });
  it("accepts legitimate negative renown values but never grants directly",()=>{
    const v=inspect({account:{...account(),revision:5,entries:[{organizationId:originId,score:-2}]},
      lastApprovedRequest:{...claim(),scoreAtApproval:-3}});
    expect(v.status).toBe("INCREASE_EVIDENCED_GM_REVIEW");
  });
  it("never returns reward grant authority or release approval",()=>{
    const variants=[
      inspect({lastApprovedRequest:null}),
      inspect({account:{...account(),revision:5,entries:[{organizationId:originId,score:11}]}}),
      inspect({account:{...account(),revision:5}}),
      inspect({organizationId:"unknown"})
    ];
    for(const v of variants){
      expect(v.requiresGMApproval).toBe(true);
      expect(v.sourcePerkQualification).toBe("NOT_VERIFIED");
      expect(v.canAutomaticallyGrant).toBe(false);
      expect(v.releaseAllowed).toBe(false);
    }
  });
  it("does not mutate authoritative account, source, or claim inputs",()=>{
    const a=account(),c=claim(),src=[...others],snapshot=structuredClone({a,c,src});
    inspect({account:a,lastApprovedRequest:c,referenceOrganizationIds:src});
    expect({a,c,src}).toEqual(snapshot);
  });

  it("rejects claim from another campaign with identical party key and source SHA",()=>{
    const acct={...account(),campaignId:"campaign-two",subjectKey:"party",revision:5,entries:[{organizationId:originId,score:11}]};
    const old={...claim(),subjectKey:"party"};
    expect(inspect({campaignId:"campaign-two",account:acct,lastApprovedRequest:old}).status).toBe("PROVENANCE_HOLD");
  });
  it("rejects current account from another campaign even with higher score",()=>{
    const acct={...account(),campaignId:"campaign-two",revision:5,entries:[{organizationId:originId,score:11}]};
    expect(inspect({account:acct}).status).toBe("PROVENANCE_HOLD");
    expect(inspect({account:acct,campaignId:"campaign-two",lastApprovedRequest:claim()}).status).toBe("PROVENANCE_HOLD");
  });
  it("rejects missing and changed campaign scope before first request",()=>{
    expect(inspect({campaignId:""}).status).toBe("PROVENANCE_HOLD");
    expect(inspect({account:{...account(),campaignId:""}}).status).toBe("PROVENANCE_HOLD");
    expect(inspect({account:{...account(),campaignId:"campaign-two"},lastApprovedRequest:null}).status).toBe("PROVENANCE_HOLD");
  });
  it("accepts same campaign party evidence as GM review, not automatic award",()=>{
    const acct={...account(),subjectKey:"party",revision:5,entries:[{organizationId:originId,score:11}]};
    const old={...claim(),subjectKey:"party"};
    expect(inspect({account:acct,lastApprovedRequest:old})).toMatchObject({
      status:"INCREASE_EVIDENCED_GM_REVIEW",requiresGMApproval:true,canAutomaticallyGrant:false,releaseAllowed:false});
  });
});
