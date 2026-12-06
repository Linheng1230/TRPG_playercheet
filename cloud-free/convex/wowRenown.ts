import {v} from "convex/values";
import {mutation,query,type QueryCtx,type MutationCtx} from "./_generated/server";
import type {Id} from "./_generated/dataModel";
import {requireUserId,requireCampaignOwner,requireGameMaster} from "./lib/authz";
import {requireWowCharacterAccess} from "./lib/wowCharacterAccess";
import {wowPrivateCanonicalPair,validateWowPrivateManifestJson,validateWowPrivateContentBundleJson} from "./lib/wowPrivateManifest";
import {applyRenownEvent,type RenownOrigin,type RenownEntry} from "./lib/wowRenownLedger";

type Ctx=QueryCtx|MutationCtx;
const subjectArgs={campaignId:v.id("campaigns"),characterId:v.optional(v.id("characters"))};
async function provider(ctx:Ctx,campaignId:Id<"campaigns">){
 const row=await ctx.db.query("wowRuleManifests").withIndex("by_campaign",q=>q.eq("campaignId",campaignId)).unique();
 const pair=wowPrivateCanonicalPair(row?.manifestSha,row?.contentBundleSha,row?.sourceSnapshotSha);
 if(!row||!pair?.originRenownReference)return null;
 const {manifest}=validateWowPrivateManifestJson(row.manifestJson,pair.recordCount);
 const {contentBundle}=validateWowPrivateContentBundleJson(row.contentBundleJson,manifest,pair);
 const c=contentBundle.originCatalogue,base=c.renownReference,neutral=pair.originRenownReference==="neutral-ledger"?c.neutralRenownReference.organizations:[];
 return {row,manifest,reference:{...base,organizations:[...base.organizations,...neutral.map((x:any)=>({id:x.id,parentFactionId:null}))]},labels:c.organizationLabels};
}
async function context(ctx:Ctx,campaignId:Id<"campaigns">,characterId?:Id<"characters">){
 const userId=await requireUserId(ctx),campaign=await ctx.db.get(campaignId);
 if(!campaign)return null;
 const owner=campaign.ownerId===userId;
 if(!owner&&!await ctx.db.query("memberships").withIndex("by_campaign_user",q=>q.eq("campaignId",campaignId).eq("userId",userId)).unique())return null;
 const p=await provider(ctx,campaignId);if(!p)return null;
 let origin:RenownOrigin=null,originKey="party",subjectKey="party";
 if(characterId){
  const ch=await ctx.db.get(characterId);if(!ch||!owner&&ch.ownerId!==userId)return null;
  const share=await ctx.db.query("characterShares").withIndex("by_character_campaign",q=>q.eq("characterId",characterId).eq("campaignId",campaignId)).unique();
  if(!share||share.ownerId!==ch.ownerId)return null;
  const member=await ctx.db.query("memberships").withIndex("by_campaign_user",q=>q.eq("campaignId",campaignId).eq("userId",ch.ownerId)).unique();if(!member)return null;
  let scope;try{scope=await requireWowCharacterAccess(ctx,ch.ownerId,ch.originalJson,campaignId)}catch{return null}
  if(!scope?.originConfirmed||!scope.originId||JSON.parse(ch.originalJson).spConfirmed!==true)return null;
  const r=p.manifest.originContract.rows.find((x:any)=>x.id===scope.originId),sel=r?.selection;
  const opt=sel?.mode==="fixed"?sel.options[0]:sel?.options.find((x:any)=>x.id===(sel.mode==="lineage"?scope!.originSelections?.wowLineage:scope!.originChoice));if(!opt)return null;
  const org=p.reference.organizations.find((x:any)=>x.id===opt.organizationId&&x.parentFactionId===opt.parentFactionId);
  if(org&&Number.isSafeInteger(opt.startingRenown))origin={organizationId:org.id,parentFactionId:org.parentFactionId,score:opt.startingRenown};
  originKey=JSON.stringify([scope.originId,opt.id,opt.organizationId]);subjectKey="character:"+String(characterId);
 }
 const account=await ctx.db.query("wowRenownAccounts").withIndex("by_subject",q=>q.eq("campaignId",campaignId).eq("subjectKey",subjectKey)).unique();
 const settings=await ctx.db.query("wowRenownSettings").withIndex("by_campaign",q=>q.eq("campaignId",campaignId)).unique();
 // Provider reattachment or changed species must not silently re-seed or transfer prior records.
 if(account&&(account.manifestSha!==p.row.manifestSha||account.contentBundleSha!==p.row.contentBundleSha||account.originKey!==originKey))return null;
 if(settings&&(settings.manifestSha!==p.row.manifestSha||settings.contentBundleSha!==p.row.contentBundleSha))return null;
 const entries:RenownEntry[]=account?.entries??(origin?[{organizationId:origin.organizationId,score:origin.score,reached:p.reference.transferThresholds.filter((x:any)=>origin!.score>=x.min).map((x:any)=>x.min)}]:[]);
 return {userId,owner,p,origin,originKey,subjectKey,account,settings,entries};
}
export const get=query({args:subjectArgs,handler:async(ctx,args)=>{
 const c=await context(ctx,args.campaignId,args.characterId);if(!c)return null;
 const events=await ctx.db.query("wowRenownEvents").withIndex("by_subject",q=>q.eq("campaignId",args.campaignId).eq("subjectKey",c.subjectKey)).order("desc").take(20);
 return {revision:c.account?.revision??0,automation:c.settings?.enabled??false,settingsRevision:c.settings?.revision??0,origin:c.origin,entries:c.entries,
 organizations:c.p.reference.organizations.map((o:any)=>({id:o.id,name:c.p.labels[o.id]??o.id,parentFactionId:o.parentFactionId})),
 events:events.map(e=>({revision:e.revision,organizationId:e.organizationId,operation:e.operation,from:e.from,to:e.to,reason:e.reason,automationEnabled:e.automationEnabled,settingsRevision:e.settingsRevision,transfer:e.transfer,createdAt:e.createdAt})),scope:"PRIVATE_GM_LEDGER_CANDIDATE",releaseAllowed:false};
}});
export const setAutomation=mutation({args:{campaignId:v.id("campaigns"),enabled:v.boolean(),expectedRevision:v.number()},handler:async(ctx,args)=>{
 await requireGameMaster(ctx);await requireCampaignOwner(ctx,args.campaignId);
 const c=await context(ctx,args.campaignId);if(!c)throw Error("RENOWN_PROVIDER_REQUIRED");
 if(args.expectedRevision!==(c.settings?.revision??0))throw Error("RENOWN_REVISION_CONFLICT");
 if((c.settings?.enabled??false)===args.enabled)return {revision:c.settings?.revision??0};
 const value={campaignId:args.campaignId,manifestSha:c.p.row.manifestSha,contentBundleSha:c.p.row.contentBundleSha,enabled:args.enabled,revision:args.expectedRevision+1,updatedAt:Date.now(),updatedBy:c.userId};
 if(c.settings)await ctx.db.patch(c.settings._id,value);else await ctx.db.insert("wowRenownSettings",value);
 return {revision:value.revision};
}});
export const record=mutation({args:{...subjectArgs,organizationId:v.string(),operation:v.union(v.literal("baseline"),v.literal("adjust")),amount:v.number(),reason:v.string(),eventId:v.string(),expectedRevision:v.number(),expectedSettingsRevision:v.number()},handler:async(ctx,args)=>{
 await requireGameMaster(ctx);await requireCampaignOwner(ctx,args.campaignId);
 const c=await context(ctx,args.campaignId,args.characterId);if(!c||!c.owner)throw Error("RENOWN_SUBJECT_FORBIDDEN");
 const reason=args.reason.trim();if(!reason||reason.length>240||!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(args.eventId)||!Number.isSafeInteger(args.amount))throw Error("RENOWN_INVALID_EVENT");
 const fingerprint=JSON.stringify([c.subjectKey,args.organizationId,args.operation,args.amount,reason]);
 const prior=await ctx.db.query("wowRenownEvents").withIndex("by_event",q=>q.eq("campaignId",args.campaignId).eq("eventId",args.eventId)).unique();
 if(prior){if(prior.fingerprint!==fingerprint||prior.manifestSha!==c.p.row.manifestSha||prior.contentBundleSha!==c.p.row.contentBundleSha)throw Error("RENOWN_EVENT_CONFLICT");return {revision:prior.revision,replayed:true}}
 if(args.expectedRevision!==(c.account?.revision??0)||args.expectedSettingsRevision!==(c.settings?.revision??0))throw Error("RENOWN_REVISION_CONFLICT");
 const result=applyRenownEvent({reference:c.p.reference,origin:c.origin,entries:c.entries,automation:c.settings?.enabled===true,organizationId:args.organizationId,operation:args.operation,amount:args.amount});
 const revision=args.expectedRevision+1,now=Date.now(),binding={campaignId:args.campaignId,subjectKey:c.subjectKey,manifestSha:c.p.row.manifestSha,contentBundleSha:c.p.row.contentBundleSha};
 const value={...binding,originKey:c.originKey,entries:result.entries,revision,updatedAt:now};
 if(c.account)await ctx.db.patch(c.account._id,value);else await ctx.db.insert("wowRenownAccounts",value);
 await ctx.db.insert("wowRenownEvents",{...binding,eventId:args.eventId,fingerprint,revision,organizationId:args.organizationId,operation:args.operation,from:result.from,to:result.to,reason,firstThresholds:result.firstThresholds,settingsRevision:args.expectedSettingsRevision,automationEnabled:c.settings?.enabled===true,transfer:result.transfer,actorId:c.userId,createdAt:now});
 return {revision,replayed:false};
}});
