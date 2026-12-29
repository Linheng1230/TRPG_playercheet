import { v } from "convex/values";
import { mutation,query,type QueryCtx,type MutationCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { requireUserId,requireGameMaster,requireCampaignOwner } from "./lib/authz";
import { cloudModeIdentity,validateCharacterJson,assertCloudSaveModeUpdateAllowed } from "./lib/characterPayload";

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


// Manual house-only processing pilot. Both IDs are existing canonical house materials,
// but there is no predetermined ratio, hour, DC, or official recipe. GM sees and explicitly
// accepts exact proposed quantities. Stock remains in the existing native material inventory.
// Source: canonical houseMat rows in assets/house-rules-p0-5r.js. Both pairs
// retain common material grade; sources and existing recipe uses are factual,
// the transformation itself is an explicit GM-adjudicated house trial.
const processingPairs=[
 {id:"flax-cloth",inputId:"house.mat.flax-thread",outputId:"house.mat.cloth",inputName:"麻線",outputName:"布料",source:"麻線：亞麻農地、紡織工坊；布料：村鎮布商、紡織工坊。"},
 {id:"wood-charcoal",inputId:"house.mat.hardwood",outputId:"house.mat.charcoal",inputName:"硬木原木",outputName:"炭粉",source:"硬木原木：森林、伐木場；炭粉：林地營火、木炭工坊。需 GM 確認實際木料及加工條件。"},
] as const;
type ProcessingPair=(typeof processingPairs)[number];
function processingPair(id:string){const pair=processingPairs.find(p=>p.id===id);if(!pair)throw Error("PROCESS_PAIR");return pair;}
function pairFromRow(row:{inputId:string;outputId:string}){const pair=processingPairs.find(p=>p.inputId===row.inputId&&p.outputId===row.outputId);if(!pair)throw Error("PROCESS_PAIR");return pair;}
function processingVersion(version:number){if(version!==2)throw Error("PROCESS_CATALOG_VERSION");}
const processArgs={...scopeArgs,expectedShareId:v.id("characterShares"),expectedRevision:v.number(),requestId:v.string(),catalogVersion:v.number(),pairId:v.string()};
const qty=(n:number)=>Number.isSafeInteger(n)&&n>=1&&n<=9999;
async function processingScope(ctx:Ctx,campaignId:Id<"campaigns">,characterId:Id<"characters">,gm:boolean){
 const s=await currentScope(ctx,campaignId,characterId,gm);
 if(cloudModeIdentity(s.character.originalJson)!=="2024:house-v12")throw Error("PROCESS_HOUSE_ONLY");
 const save=JSON.parse(s.character.originalJson) as Record<string,unknown>,gear=save.gear;
 if(!object(save.houseP0)||save.houseP0.profile!=="house-2024-v0.48")throw Error("PROCESS_HOUSE_PROFILE");
 if(!object(gear))throw Error("PROCESS_STOCK");
 const stock=gear.professionMaterials24??{};
 if(!object(stock)||Object.values(stock).some(n=>typeof n!=="number"||!qty(n)))throw Error("PROCESS_STOCK");
 return {...s,save,gear,stock:stock as Record<string,number>};
}
function guardProcessing(s:Awaited<ReturnType<typeof processingScope>>,share:Id<"characterShares">,revision:number,requestId:string,catalogVersion:number){
 processingVersion(catalogVersion);
 if(s.share._id!==share)throw Error("SHARE_CHANGED");
 if(!Number.isSafeInteger(revision)||s.character.revision!==revision)throw Error("REVISION_CONFLICT");
 if(!validId(requestId))throw Error("PROCESS_REQUEST_INVALID");
}
async function findProcessing(ctx:Ctx,s:Awaited<ReturnType<typeof processingScope>>,requestId:string,pairId:string){
 const row=await ctx.db.query("professionProcessing").withIndex("by_share_request",q=>q.eq("shareId",s.share._id).eq("requestId",requestId)).unique();
 if(row&&(row.characterId!==s.character._id||row.ownerId!==s.share.ownerId||row.campaignId!==s.share.campaignId))throw Error("FORBIDDEN");
 if(row&&pairFromRow(row).id!==pairId)throw Error("PROCESS_PAIR");
 return row;
}
function stockAfter(stock:Record<string,number>,pair:ProcessingPair,inputQty:number,outputQty:number,reverse=false){
 const {inputId:processInput,outputId:processOutput}=pair;
 if(!qty(inputQty)||!qty(outputQty))throw Error("PROCESS_QUANTITY");
 const input=(stock[processInput]??0)+(reverse?inputQty:-inputQty),output=(stock[processOutput]??0)+(reverse?-outputQty:outputQty);
 if(!Number.isSafeInteger(input)||!Number.isSafeInteger(output)||input<0||output<0||input>9999||output>9999)throw Error("PROCESS_STOCK");
 const next={...stock};
 if(input===0)delete next[processInput];else next[processInput]=input;
 if(output===0)delete next[processOutput];else next[processOutput]=output;
 return next;
}
async function listProcessing(ctx:QueryCtx,campaignId:Id<"campaigns">,characterId:Id<"characters">,gm:boolean,catalogVersion:number){
 processingVersion(catalogVersion);
 const scope=await currentScope(ctx,campaignId,characterId,gm);
 if(cloudModeIdentity(scope.character.originalJson)!=="2024:house-v12")return null;
 const s=await processingScope(ctx,campaignId,characterId,gm);
 const rows=await ctx.db.query("professionProcessing").withIndex("by_share",q=>q.eq("shareId",s.share._id)).collect();
 return {shareId:s.share._id,revision:s.character.revision,catalogVersion:2,options:processingPairs.map(p=>({...p,inputStock:s.stock[p.inputId]??0,outputStock:s.stock[p.outputId]??0})),rows:rows.filter(r=>r.campaignId===campaignId&&r.characterId===characterId&&r.ownerId===s.share.ownerId).sort((a,b)=>b.createdAt-a.createdAt).map(r=>({requestId:r.requestId,pairId:pairFromRow(r).id,revision:r.revision,inputQty:r.inputQty,outputQty:r.outputQty,status:r.status,appliedRevision:r.appliedRevision??null,closedAt:r.closedAt??null}))};
}
export const playerProcessingCurrent=query({args:{...scopeArgs,catalogVersion:v.number()},handler:(ctx,{campaignId,characterId,catalogVersion})=>listProcessing(ctx,campaignId,characterId,false,catalogVersion)});
export const gmProcessingCurrent=query({args:{...scopeArgs,catalogVersion:v.number()},handler:(ctx,{campaignId,characterId,catalogVersion})=>listProcessing(ctx,campaignId,characterId,true,catalogVersion)});
export const playerProposeProcessing=mutation({args:{...processArgs,inputQty:v.number(),outputQty:v.number()},handler:async(ctx,a)=>{
 const s=await processingScope(ctx,a.campaignId,a.characterId,false);guardProcessing(s,a.expectedShareId,a.expectedRevision,a.requestId,a.catalogVersion);
 const pair=processingPair(a.pairId);
 if(await findProcessing(ctx,s,a.requestId,a.pairId))throw Error("PROCESS_DUPLICATE");
 // Convex transaction reads these indexed status ranges before inserting; concurrent
 // proposals on the same share conflict/retry rather than creating two open rows.
 for(const status of ["pending","approved"] as const){
  const open=await ctx.db.query("professionProcessing").withIndex("by_share_status",q=>q.eq("shareId",s.share._id).eq("status",status)).first();
  if(open)throw Error("PROCESS_IN_FLIGHT");
 }
 stockAfter(s.stock,pair,a.inputQty,a.outputQty);
 const id=await ctx.db.insert("professionProcessing",{campaignId:a.campaignId,characterId:a.characterId,shareId:s.share._id,ownerId:s.share.ownerId,requestId:a.requestId,revision:s.character.revision,inputId:pair.inputId,outputId:pair.outputId,inputQty:a.inputQty,outputQty:a.outputQty,status:"pending",createdAt:Date.now()});
 return {id};
}});
export const gmApproveProcessing=mutation({args:processArgs,handler:async(ctx,a)=>{
 const s=await processingScope(ctx,a.campaignId,a.characterId,true);guardProcessing(s,a.expectedShareId,a.expectedRevision,a.requestId,a.catalogVersion);
 const row=await findProcessing(ctx,s,a.requestId,a.pairId);if(!row||row.status!=="pending")throw Error("PROCESS_NOT_PENDING");
 if(row.revision!==s.character.revision)throw Error("PROCESS_STALE");
 stockAfter(s.stock,pairFromRow(row),row.inputQty,row.outputQty);
 await ctx.db.patch(row._id,{status:"approved",reviewerId:s.uid,reviewedAt:Date.now()});return {id:row._id};
}});
async function applyStock(ctx:MutationCtx,s:Awaited<ReturnType<typeof processingScope>>,stock:Record<string,number>){
 const originalJson=JSON.stringify({...s.save,gear:{...s.gear,professionMaterials24:stock}});
 const parsed=validateCharacterJson(originalJson);assertCloudSaveModeUpdateAllowed(s.character.originalJson,originalJson);
 if(parsed.characterId!==s.character.characterId)throw Error("INVALID_CHARACTER_ID");
 const revision=s.character.revision+1;
 await ctx.db.patch(s.character._id,{originalJson,revision,updatedAt:Date.now()});return revision;
}
export const playerClaimProcessing=mutation({args:processArgs,handler:async(ctx,a)=>{
 const s=await processingScope(ctx,a.campaignId,a.characterId,false);guardProcessing(s,a.expectedShareId,a.expectedRevision,a.requestId,a.catalogVersion);
 const row=await findProcessing(ctx,s,a.requestId,a.pairId);if(!row||row.status!=="approved"||!row.reviewerId)throw Error("PROCESS_NOT_APPROVED");
 if(row.revision!==s.character.revision)throw Error("PROCESS_STALE");
 const reviewer=await ctx.db.get(row.reviewerId),campaign=await ctx.db.get(a.campaignId);if(reviewer?.role!=="admin"||campaign?.ownerId!==row.reviewerId)throw Error("PROCESS_APPROVAL_REVOKED");
 const next=stockAfter(s.stock,pairFromRow(row),row.inputQty,row.outputQty),revision=await applyStock(ctx,s,next);
 await ctx.db.patch(row._id,{status:"applied",appliedRevision:revision});return {revision};
}});
export const playerUndoProcessing=mutation({args:processArgs,handler:async(ctx,a)=>{
 const s=await processingScope(ctx,a.campaignId,a.characterId,false);guardProcessing(s,a.expectedShareId,a.expectedRevision,a.requestId,a.catalogVersion);
 const row=await findProcessing(ctx,s,a.requestId,a.pairId);if(!row||row.status!=="applied")throw Error("PROCESS_NOT_APPLIED");
 if(row.appliedRevision!==s.character.revision)throw Error("PROCESS_STALE");
 const next=stockAfter(s.stock,pairFromRow(row),row.inputQty,row.outputQty,true),revision=await applyStock(ctx,s,next);
 await ctx.db.patch(row._id,{status:"reversed",reversedRevision:revision});return {revision};
}});

// Closing is administrative only: current share, role and character revision
// are rechecked, including when the proposal itself is stale. No stock mutation,
// work receipt or character revision change; immutable closed row remains visible.
async function closeProcessing(ctx:MutationCtx,a:{campaignId:Id<"campaigns">;characterId:Id<"characters">;expectedShareId:Id<"characterShares">;expectedRevision:number;requestId:string;catalogVersion:number;pairId:string},gm:boolean){
 const s=await processingScope(ctx,a.campaignId,a.characterId,gm);guardProcessing(s,a.expectedShareId,a.expectedRevision,a.requestId,a.catalogVersion);
 const row=await findProcessing(ctx,s,a.requestId,a.pairId);if(!row||!["pending","approved"].includes(row.status))throw Error("PROCESS_NOT_OPEN");
 await ctx.db.patch(row._id,{status:gm?"rejected":"withdrawn",closedAt:Date.now(),closedBy:s.uid});
 return {id:row._id};
}
export const gmRejectProcessing=mutation({args:processArgs,handler:(ctx,a)=>closeProcessing(ctx,a,true)});
export const playerWithdrawProcessing=mutation({args:processArgs,handler:(ctx,a)=>closeProcessing(ctx,a,false)});