import {renderToStaticMarkup} from "react-dom/server";
import React from "react";
import {describe,expect,it} from "vitest";
import {ProfessionReviewRows,type ReviewPage} from "./profession-review-panel";
const data:ReviewPage={shareId:"share1",revision:3,legacyCount:1,rows:[{receiptId:"8f44835d-8731-4bbb-9ac0-28c0c2d9f83a",recipeId:"srd52.potion-of-healing",hours:8,quantity:1,review:null},{receiptId:"19541ed6-6ae0-4db6-9fa8-93bc769c1908",recipeId:"srd52.potion-of-healing",hours:8,quantity:1,review:{decision:"reviewed",note:"已閱讀",reviewedAt:1,reviewedRevision:3}}]};
const render=(gm:boolean,pending=false)=>renderToStaticMarkup(React.createElement(ProfessionReviewRows,{data,gm,pending,onDecision:()=>{throw Error('not in static render')}}));
describe('profession review UI disclosure',()=>{
 it('separates individual IDs and legacy rows; labels electronic review as post-completion, never preapproval',()=>{const html=render(true);expect(html).toContain('8f44835d');expect(html).toContain('19541ed6');expect(html).toContain('舊紀錄');expect(html).toContain('非事前製作核准');expect(html).toContain('不會修改角色');expect(html).toContain('已核閱');expect(html).toContain('需修正');expect(html).toContain('已閱讀');});
 it('distinguishes prior review from approval of the current version',()=>{const old={...data,rows:[{...data.rows[0],priorReviewRevision:2}]};const html=renderToStaticMarkup(React.createElement(ProfessionReviewRows,{data:old,gm:true,pending:false,onDecision:()=>{}}));expect(html).toContain('前版（2）曾核閱');expect(html).toContain('尚未核閱');expect(html).toContain('data-review-submit');});
 it('player can read decisions but cannot submit any review, and pending state disables GM actions',()=>{const p=render(false);expect(p).toContain('已閱讀');expect(p).not.toContain('data-review-submit');expect(render(true,true)).toMatch(/data-review-submit="reviewed"[^>]*disabled|disabled[^>]*data-review-submit="reviewed"/);});
});
