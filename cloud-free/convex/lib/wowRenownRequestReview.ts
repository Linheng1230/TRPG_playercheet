import type {RenownEntry} from "./wowRenownLedger";

/**
 * GM-facing evidence only. Private source perk qualification is NOT_VERIFIED.
 * This helper never approves, issues, or refreshes a reward; it must never
 * replace GM authorization, a source entitlement check, or an audited claim.
 */
export type RenownRequestAccount = {
  campaignId:string;
  subjectKey:string;
  manifestSha:string;
  contentBundleSha:string;
  revision:number;
  entries:ReadonlyArray<Pick<RenownEntry,"organizationId"|"score">>;
};

export type LastApprovedRenownRequest = {
  campaignId:string;
  subjectKey:string;
  organizationId:string;
  manifestSha:string;
  contentBundleSha:string;
  accountRevision:number;
  scoreAtApproval:number;
};

/** A GM-recorded event loaded from the same existing Convex wowRenownEvents ledger.
 * Never accept events supplied directly by a player/client as reward authority.
 */
export type RenownRequestEvent = {
  campaignId:string;
  subjectKey:string;
  manifestSha:string;
  contentBundleSha:string;
  revision:number;
  organizationId:string;
  operation:"baseline"|"adjust";
  from:number|null;
  to:number;
};

export type RequestReviewStatus =
  | "PROVENANCE_HOLD"
  | "ORGANIZATION_NOT_IN_REFERENCE"
  | "RENOWN_SCORE_MISSING"
  | "FIRST_REQUEST_GM_REVIEW"
  | "WAIT_FOR_POST_REQUEST_RENOWN_INCREASE"
  | "INCREASE_EVIDENCED_GM_REVIEW";

export type RenownRequestReview = {
  status:RequestReviewStatus;
  currentScore:number|null;
  previousApprovedScore:number|null;
  scoreIncreaseEvidenced:boolean;
  witnessEventRevision:number|null;
  requiresGMApproval:true;
  sourcePerkQualification:"NOT_VERIFIED";
  canAutomaticallyGrant:false;
  releaseAllowed:false;
};

const sha256=(x:string)=>/^[0-9a-f]{64}$/.test(x);
const validRevision=(x:number)=>Number.isSafeInteger(x)&&x>=0;

export function reviewRepeatRenownRequest(input:{
  campaignId:string;
  organizationId:string;
  referenceOrganizationIds:readonly string[];
  expectedManifestSha:string;
  expectedContentBundleSha:string;
  account:RenownRequestAccount;
  lastApprovedRequest:LastApprovedRenownRequest|null;
  /** Server-owned GM renown events only; a missing or truncated witness remains HOLD. */
  events:ReadonlyArray<RenownRequestEvent>;
}):RenownRequestReview{
  const {account:a,lastApprovedRequest:last,organizationId:id}=input;
  const out=(status:RequestReviewStatus,currentScore:number|null=null,previousApprovedScore:number|null=null,witnessEventRevision:number|null=null):RenownRequestReview=>({
    status,currentScore,previousApprovedScore,witnessEventRevision,
    scoreIncreaseEvidenced:status==="INCREASE_EVIDENCED_GM_REVIEW",
    requiresGMApproval:true,
    sourcePerkQualification:"NOT_VERIFIED",
    canAutomaticallyGrant:false,
    releaseAllowed:false
  });
  if(!a||typeof id!=="string"||!id.trim()||typeof input.campaignId!=="string"||!input.campaignId.trim()||
     typeof a.subjectKey!=="string"||!a.subjectKey.trim()||
     typeof a.campaignId!=="string"||!a.campaignId.trim()||a.campaignId!==input.campaignId||!validRevision(a.revision)||
     !sha256(input.expectedManifestSha)||!sha256(input.expectedContentBundleSha)||
     a.manifestSha!==input.expectedManifestSha||
     a.contentBundleSha!==input.expectedContentBundleSha||
     !Array.isArray(input.referenceOrganizationIds)||
     input.referenceOrganizationIds.some(id=>typeof id!=="string"||!id.trim())||
     new Set(input.referenceOrganizationIds).size!==input.referenceOrganizationIds.length||
     !Array.isArray(a.entries)||
     a.entries.some(e=>!e||typeof e.organizationId!=="string"||!e.organizationId.trim()||!Number.isSafeInteger(e.score))||
     new Set(a.entries.map(e=>e.organizationId)).size!==a.entries.length||
     !Array.isArray(input.events)||
     input.events.some(e=>!e||e.campaignId!==a.campaignId||e.subjectKey!==a.subjectKey||
       e.manifestSha!==a.manifestSha||e.contentBundleSha!==a.contentBundleSha||
       !input.referenceOrganizationIds.includes(e.organizationId)||
       !validRevision(e.revision)||e.revision>a.revision||
       !["baseline","adjust"].includes(e.operation)||
       (e.from!==null&&!Number.isSafeInteger(e.from))||!Number.isSafeInteger(e.to))||
     new Set(input.events.map(e=>e.revision)).size!==input.events.length){
    return out("PROVENANCE_HOLD");
  }
  if(!input.referenceOrganizationIds.includes(id))return out("ORGANIZATION_NOT_IN_REFERENCE");
  const entry=a.entries.find(x=>x.organizationId===id);
  if(!entry)return out("RENOWN_SCORE_MISSING");
  if(last===null)return out("FIRST_REQUEST_GM_REVIEW",entry.score);
  if(!last || !last.campaignId||last.campaignId!==a.campaignId||last.subjectKey!==a.subjectKey||last.organizationId!==id||
     last.manifestSha!==a.manifestSha||last.contentBundleSha!==a.contentBundleSha||
     !validRevision(last.accountRevision)||last.accountRevision>a.revision||
     !Number.isSafeInteger(last.scoreAtApproval)){
    return out("PROVENANCE_HOLD",entry.score);
  }
  // "Renown Score increases" is an event after the GM-approved request,
  // not necessarily a net score higher than at approval (it can fall first).
  // Require a real positive adjust in the same organization's existing ledger.
  const witness=input.events.find(e=>e.organizationId===id&&e.operation==="adjust"&&
    e.revision>last.accountRevision&&e.revision<=a.revision&&
    e.from!==null&&e.to>e.from);
  if(witness){
    return out("INCREASE_EVIDENCED_GM_REVIEW",entry.score,last.scoreAtApproval,witness.revision);
  }
  return out("WAIT_FOR_POST_REQUEST_RENOWN_INCREASE",entry.score,last.scoreAtApproval);
}
