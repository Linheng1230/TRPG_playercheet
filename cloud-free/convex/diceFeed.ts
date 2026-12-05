import {v} from "convex/values";
import {mutation,query} from "./_generated/server";
import {requireUserId,requireCampaignOwner} from "./lib/authz";
import {characterDisplayName} from "./lib/characterPayload";
import {appendRoll} from "./lib/diceFeed";
const edition=v.union(v.literal("2014"),v.literal("2024"));
export const targets=query({args:{localId:v.string(),ruleset:edition},handler:async(ctx,{localId,ruleset})=>{
  const uid=await requireUserId(ctx);
  const ch=await ctx.db.query("characters").withIndex("by_owner_character",q=>q.eq("ownerId",uid).eq("characterId",localId)).unique();
  if(!ch||ch.ruleset!==ruleset)return [];
  const memberships=await ctx.db.query("memberships").withIndex("by_user",q=>q.eq("userId",uid)).collect();
  const rows=[];
  for(const m of memberships){
    const campaign=await ctx.db.get(m.campaignId);
    const share=await ctx.db.query("characterShares").withIndex("by_character_campaign",q=>q.eq("characterId",ch._id).eq("campaignId",m.campaignId)).unique();
    if(campaign&&share?.ownerId===uid)rows.push({campaignId:campaign._id,campaignName:campaign.name,characterId:ch._id,shareId:share._id});
  }
  return rows;
}});
export const send=mutation({args:{campaignId:v.id("campaigns"),characterId:v.id("characters"),shareId:v.id("characterShares"),localId:v.string(),ruleset:edition,eventId:v.string(),label:v.string(),expression:v.string(),detail:v.string(),total:v.number()},handler:async(ctx,args)=>{
  const uid=await requireUserId(ctx);
  const {campaignId,characterId,shareId,localId,ruleset,eventId,label,expression,detail,total}=args;
  const campaign=await ctx.db.get(campaignId),ch=await ctx.db.get(characterId);
  if(!campaign||!ch||ch.ownerId!==uid||ch.characterId!==localId||ch.ruleset!==ruleset)throw Error("FORBIDDEN");
  const member=await ctx.db.query("memberships").withIndex("by_campaign_user",q=>q.eq("campaignId",campaignId).eq("userId",uid)).unique();
  const share=await ctx.db.query("characterShares").withIndex("by_character_campaign",q=>q.eq("characterId",characterId).eq("campaignId",campaignId)).unique();
  if(!member||!share||share.ownerId!==uid||share._id!==shareId)throw Error("SHARE_REVOKED");
  const prior=await ctx.db.query("campaignDiceFeeds").withIndex("by_character_campaign",q=>q.eq("characterId",characterId).eq("campaignId",campaignId)).unique();
  const next=appendRoll(prior?.shareId===shareId&&prior.ruleset===ruleset?prior.rows:[],{eventId,label,expression,detail,total},Date.now());
  if(next.status!=="sent")return {status:next.status};
  if(prior)await ctx.db.patch(prior._id,{shareId,ruleset,rows:next.rows});
  else await ctx.db.insert("campaignDiceFeeds",{campaignId,characterId,shareId,ruleset,rows:next.rows});
  return {status:"sent" as const};
}});
export const readForGm=query({args:{campaignId:v.id("campaigns")},handler:async(ctx,{campaignId})=>{
  await requireCampaignOwner(ctx,campaignId);
  const shares=await ctx.db.query("characterShares").withIndex("by_campaign",q=>q.eq("campaignId",campaignId)).collect();
  const rows=[];
  for(const share of shares){
    const member=await ctx.db.query("memberships").withIndex("by_campaign_user",q=>q.eq("campaignId",campaignId).eq("userId",share.ownerId)).unique();
    const ch=await ctx.db.get(share.characterId);
    if(!member||!ch||ch.ownerId!==share.ownerId)continue;
    const feed=await ctx.db.query("campaignDiceFeeds").withIndex("by_character_campaign",q=>q.eq("characterId",ch._id).eq("campaignId",campaignId)).unique();
    if(feed?.shareId!==share._id||feed.ruleset!==ch.ruleset)continue;
    const displayName=characterDisplayName(ch.originalJson);
    rows.push(...feed.rows.map(row=>({...row,characterId:ch._id,displayName,ruleset:ch.ruleset})));
  }
  return rows.sort((a,b)=>b.createdAt-a.createdAt).slice(0,100);
}});
