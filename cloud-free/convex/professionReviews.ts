import { v } from "convex/values";
import { mutation,query,type QueryCtx,type MutationCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { requireUserId,requireGameMaster,requireCampaignOwner } from "./lib/authz";
import { cloudModeIdentity } from "./lib/characterPayload";

type Ctx=QueryCtx|MutationCtx;
type Receipt={receiptId:string;recipeId:string;hours:number;quantity:1};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const validId=(x:unknown):x is string=>typeof x==="string"&&uuid.test(x);
const object=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==="object"&&!Array.isArray(x);
// Native saves remain opaque player declarations, not server-verified item grants.
// Legacy rows are visible in the original sheet, but cannot be individually reviewed.
function receipts(originalJson:string){
 const mode=cloudModeIdentity(originalJson);
 if(!["2024:core","2024:life-v11","2024:house-v12"].includes(mode))throw Error("CRAFT_REVIEW_UNSUPPORTED_MODE");
 const s=JSON.parse(originalJson) as Record<string,unknown>,g=s.gear;
 if(!object(g))throw Error("INVALID_CRAFT_RECEIPTS");
 const rows=g.professionHistory24??[];
 if(!Array.isArray(rows)||rows.length>50)throw Error("INVALID_CRAFT_RECEIPTS");
 const seen=new Set<string>(),identified:Receipt[]=[];let legacyCount=0;
 for(const x of rows){
  if(!object(x)||Object.keys(x).some(k=>!["receiptId","recipeId","hours","quantity"].includes(k))||typeof x.recipeId!=="string"||!/^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}$/.test(x.recipeId)||typeof x.hours!=="number"||!Number.isSafeInteger(x.hours)||x.hours<1||x.quantity!==1)throw Error("INVALID_CRAFT_RECEIPTS");
  if(!Object.hasOwn(x,"receiptId")){legacyCount++;continue;}
  if(!validId(x.receiptId)||seen.has(x.receiptId))throw Error("INVALID_CRAFT_RECEIPTS");
  seen.add(x.receiptId);identified.push({receiptId:x.receiptId,recipeId:x.recipeId,hours:x.hours,quantity:1});
 }
 return {identified,legacyCount};
}
async function currentScope(ctx:Ctx,campaignId:Id<"campaigns">,characterId:Id<"characters">,gm:boolean){
 const uid=gm?await requireGameMaster(ctx):await requireUserId(ctx);
 if(gm)await requireCampaignOwner(ctx,campaignId);else if(!await ctx.db.get(campaignId))throw Error("SHARE_REVOKED");
 const share=await ctx.db.query("characterShares").withIndex("by_character_campaign",q=>q.eq("characterId",characterId).eq("campaignId",campaignId)).unique();
 if(!share)throw Error("SHARE_REVOKED");
 if(!gm&&share.ownerId!==uid)throw Error("FORBIDDEN");
 const member=await ctx.db.query("memberships").withIndex("by_campaign_user",q=>q.eq("campaignId",campaignId).eq("userId",share.ownerId)).unique();
 const character=await ctx.db.get(characterId);
 if(!member||!character||character.ownerId!==share.ownerId)throw Error("SHARE_REVOKED");
 const data=receipts(character.originalJson);
 if(character.ruleset!=="2024")throw Error("CRAFT_REVIEW_UNSUPPORTED_MODE");
 return {uid,share,character,...data};
}
function sameReceipt(a:Receipt,b:{receiptId:string;recipeId:string;hours:number;quantity:number}){return a.receiptId===b.receiptId&&a.recipeId===b.recipeId&&a.hours===b.hours&&a.quantity===b.quantity;}
async function listCurrent(ctx:QueryCtx,campaignId:Id<"campaigns">,characterId:Id<"characters">,gm:boolean){
 const s=await currentScope(ctx,campaignId,characterId,gm);
 const reviewRows=await ctx.db.query("professionReviews").withIndex("by_share_revision",q=>q.eq("shareId",s.share._id).eq("reviewedRevision",s.character.revision)).collect();
 // Exact current revision only; a new revision never inherits an old review.
 const reviews=new Map(reviewRows.filter(r=>r.campaignId===campaignId&&r.characterId===characterId&&r.ownerId===s.share.ownerId).map(r=>[r.receiptId,r]));
 const rows=await Promise.all(s.identified.map(async r=>{
  const old=reviews.get(r.receiptId),review=old&&sameReceipt(r,old)?{decision:old.decision,note:old.note,reviewedAt:old.reviewedAt,reviewedRevision:old.reviewedRevision}:null;
  // Prior revision badge is informational only. Query the latest prior snapshot for
  // this exact active share and receipt; never show its note or decision or carry approval forward.
  const prior=review?null:await ctx.db.query("professionReviews").withIndex("by_share_receipt_revision",q=>q.eq("shareId",s.share._id).eq("receiptId",r.receiptId).lt("reviewedRevision",s.character.revision)).order("desc").first();
  const priorReviewRevision=prior&&prior.campaignId===campaignId&&prior.characterId===characterId&&prior.ownerId===s.share.ownerId&&sameReceipt(r,prior)?prior.reviewedRevision:null;
  return {...r,review,priorReviewRevision};
 }));
 return {shareId:s.share._id,revision:s.character.revision,legacyCount:s.legacyCount,rows};
}
const scopeArgs={campaignId:v.id("campaigns"),characterId:v.id("characters")};
export const gmListCurrent=query({args:scopeArgs,handler:(ctx,{campaignId,characterId})=>listCurrent(ctx,campaignId,characterId,true)});
export const playerListCurrent=query({args:scopeArgs,handler:(ctx,{campaignId,characterId})=>listCurrent(ctx,campaignId,characterId,false)});
export const gmReview=mutation({
 args:{...scopeArgs,expectedShareId:v.id("characterShares"),expectedRevision:v.number(),receiptId:v.string(),decision:v.union(v.literal("reviewed"),v.literal("needs_changes")),note:v.string()},
 handler:async(ctx,{campaignId,characterId,expectedShareId,expectedRevision,receiptId,decision,note})=>{
  const s=await currentScope(ctx,campaignId,characterId,true);
  if(s.share._id!==expectedShareId)throw Error("SHARE_CHANGED");
  if(!Number.isSafeInteger(expectedRevision)||expectedRevision!==s.character.revision)throw Error("REVISION_CONFLICT");
  if(!validId(receiptId))throw Error("RECEIPT_NOT_FOUND");const receipt=s.identified.find(r=>r.receiptId===receiptId);if(!receipt)throw Error("RECEIPT_NOT_FOUND");
  if(!["reviewed","needs_changes"].includes(decision))throw Error("INVALID_REVIEW_DECISION");
  if(typeof note!=="string"||note.length>300||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(note))throw Error("INVALID_REVIEW_NOTE");const message=note.trim();
  const old=await ctx.db.query("professionReviews").withIndex("by_share_receipt_revision",q=>q.eq("shareId",s.share._id).eq("receiptId",receiptId).eq("reviewedRevision",expectedRevision)).unique();
  if(old){if(old.campaignId===campaignId&&old.characterId===characterId&&old.ownerId===s.share.ownerId&&old.reviewerId===s.uid&&sameReceipt(receipt,old)&&old.decision===decision&&old.note===message)return {id:old._id};throw Error("REVIEW_ALREADY_RECORDED");}
  const id=await ctx.db.insert("professionReviews",{campaignId,shareId:s.share._id,characterId,ownerId:s.share.ownerId,reviewerId:s.uid,reviewedRevision:expectedRevision,...receipt,decision,note:message,reviewedAt:Date.now()});
  return {id};
 }
});
