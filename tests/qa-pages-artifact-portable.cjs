"use strict";
/* Release coupling regression: audit must live next to, not inside, the Pages
 * package and must work on both Windows and Ubuntu GitHub Actions runners. */
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const crypto=require("node:crypto");
const root=path.resolve(__dirname,"..");
const output=path.resolve(process.argv[2]||"");
assert(["dnd5r-pages-site","site-package"].includes(path.basename(output)),"Pass exact sanitized output directory");
assert(fs.statSync(output).isDirectory(),"The Pages producer must have succeeded first");
const auditPath=path.join(path.dirname(output),"pages-artifact-audit.json");
assert(fs.existsSync(auditPath),"Portable audit receipt missing beside artifact output");
assert(!fs.existsSync(path.join(output,"pages-artifact-audit.json")),"Private audit receipt leaked into Pages artifact");
const audit=JSON.parse(fs.readFileSync(auditPath,"utf8"));
assert.equal(path.resolve(audit.artifactRoot),output,"Audit describes wrong output");
assert.equal(audit.status,"STATIC_PACKAGE_PASS__PROD_CANDIDATE_NOT_DEPLOYED");
const files=[];
function walk(dir,prefix=""){
 for(const x of fs.readdirSync(dir,{withFileTypes:true})){
  const name=prefix+x.name,p=path.join(dir,x.name);
  assert(!x.isSymbolicLink(),"Links must not enter the public package");
  if(x.isDirectory())walk(p,name+"/");
  else files.push(name);
 }
}
walk(output);
assert.equal(files.length,audit.files,"Audit count must reflect actual packaged files");
assert.equal(audit.bytes,files.reduce((n,f)=>n+fs.statSync(path.join(output,f)).size,0),"Audit bytes must match");
const denied=["cloud-free/","scripts/","tests/",".github/","node_modules/"];
assert(!files.some(f=>denied.some(x=>f.startsWith(x))||f.endsWith(".env.local")),"Private files leaked");
for(const name of ["index.html","home.html","cloud-vault/index.html","cloud-vault/build-manifest.json"])assert(files.includes(name),name+" missing");
const manifest=JSON.parse(fs.readFileSync(path.join(output,"cloud-vault/build-manifest.json"),"utf8"));
for(const asset of manifest.files){
 const p=path.join(output,"cloud-vault",asset.file);
 assert(fs.existsSync(p),"Missing built asset "+asset.file);
 assert.equal(crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex"),asset.sha256,"SHA mismatch "+asset.file);
}
// Regression: an edited React signup page must ship as a rebuilt cloud-vault bundle,
// not only as unused cloud-free/src source. Fail before upload if it is stale.
const bundledScripts=files.filter(f=>f.startsWith("cloud-vault/assets/")&&f.endsWith(".js"));
const manifestScripts=manifest.files.map(x=>"cloud-vault/"+x.file).filter(x=>x.endsWith(".js"));
assert.deepEqual(bundledScripts.slice().sort(),manifestScripts.slice().sort(),"Unmanifested or stale cloud-vault JavaScript");
const compiled=bundledScripts.map(f=>fs.readFileSync(path.join(output,f),"utf8")).join("\n");
assert(compiled.includes("註冊密碼至少 10 個字元"),"The shipped signup hint is missing (unrebuilt Vite bundle)");
assert(compiled.includes("註冊成功後，自動把這個瀏覽器已有的角色合併到雲端"),"Signup auto-merge consent is missing from deployed bundle");
assert(compiled.includes("合併本機角色到雲端"),"Existing-account one-click merge is missing from deployed bundle");
assert(compiled.includes("開啟角色"),"One-click open of cloud character must be in shipped bundle");
assert(compiled.includes("5 碼英數邀請碼"),"Five-character campaign code UI must be in shipped bundle");
const currentVaultAsset=fs.readFileSync(path.join(output,"cloud-vault/index.html"),"utf8").match(/assets\/(vault-[^"'?]+\.js)/)?.[1];
assert(currentVaultAsset,"Current vault JavaScript entry missing");
const currentVaultCompiled=fs.readFileSync(path.join(output,"cloud-vault/assets",currentVaultAsset),"utf8");
assert(manifest.sourceInputs["cloud-free/src/invite-qr.ts"],"Invite QR source must be tied to the cloud-vault manifest");
assert(manifest.sourceInputs["cloud-free/src/profession-processing-panel.tsx"],"Processing UI source must be tied to the exact cloud-vault manifest");
assert(currentVaultCompiled.includes("房規素材加工（人工裁定試行）｜")&&currentVaultCompiled.includes("對象："),"Current vault must identify the processing character in panel and confirmation");
for(const action of ["playerProcessingCurrent","gmProcessingCurrent","playerProposeProcessing","gmApproveProcessing","gmRejectProcessing","playerWithdrawProcessing","playerClaimProcessing","playerUndoProcessing"])assert(currentVaultCompiled.includes(action),"Current vault processing action missing: "+action);
for(const f of ["cloud-free/src/profession-review-panel.tsx","cloud-free/convex/professionReviews.ts","cloud-free/convex/schema.ts"])assert(manifest.sourceInputs[f],"Craft review source must be tied to exact cloud-vault candidate: "+f);
assert(currentVaultCompiled.includes("同一組邀請碼可以給整團使用"),"Reusable multi-player campaign invite copy must ship in current vault entry");
assert(currentVaultCompiled.includes("取得多人邀請碼"),"GM reusable invite primary action must ship");
assert(currentVaultCompiled.includes("換新碼並停用舊碼"),"GM must be able to rotate a campaign invite safely");
assert(currentVaultCompiled.includes("只保留最新一組"),"GM must be able to clean duplicate active invites");
assert(currentVaultCompiled.includes("管理有效邀請碼"),"GM active invite management must ship");
assert(currentVaultCompiled.includes("分享給玩家"),"GM invite share action must ship");
assert(currentVaultCompiled.includes("複製邀請連結"),"GM one-tap campaign invite link must ship");
assert(currentVaultCompiled.includes("顯示 QR Code"),"GM local QR invite action must ship");
assert(currentVaultCompiled.includes("invite-qr-canvas"),"Local QR canvas renderer must ship");
assert(currentVaultCompiled.includes("全螢幕 QR 開團"),"GM full-screen invite presentation action must ship");
assert(currentVaultCompiled.includes("invite-presenter"),"Full-screen invite presentation dialog must ship");
assert(currentVaultCompiled.includes("結束投影"),"Full-screen invite presentation must expose an explicit close action");
assert(currentVaultCompiled.includes("邀請碼已從邀請連結填入"),"Invite deep link must prefill after authentication");
assert(currentVaultCompiled.includes("系統不會自動加入"),"Invite deep link must require explicit join confirmation");
assert(currentVaultCompiled.includes('searchParams.delete("invite")'),"Successful join must clear invite code from the browser URL");
assert(currentVaultCompiled.includes("分享角色給 DM"),"Player campaign card must expose the next-step share action");
assert(currentVaultCompiled.includes("campaign-share-count"),"Player campaign card must expose the live shared-role count badge");
assert(currentVaultCompiled.includes("分享哪些角色給 DM"),"Expanded share panel must state its purpose clearly");
assert(currentVaultCompiled.includes("一鍵分享這位角色給 DM"),"Single-character accounts must get a safe one-tap share shortcut");
assert(currentVaultCompiled.includes("已分享 "), "Share panel must expose explicit shared-character count");
assert(currentVaultCompiled.includes("已分享・點此撤銷"),"Shared-role rows must expose an explicit reversible state");
assert(currentVaultCompiled.includes("團員角色"),"GM campaign card must expose the compact roster action");
assert(currentVaultCompiled.includes("新分頁"),"Each shared character must expose a standalone-tab action");
assert(currentVaultCompiled.includes("campaign-roster-count"),"GM campaign card must expose the live shared-role count badge");
assert(currentVaultCompiled.includes("全部開新分頁"),"GM must be able to open all shared character sheets in separate tabs");
assert(currentVaultCompiled.includes("dm-campaign-panel"),"GM deep-link roster panel anchor must ship");
assert(currentVaultCompiled.includes("dm-campaign")&&currentVaultCompiled.includes("dm-character"),"GM shared-character deep links must ship");
assert(currentVaultCompiled.includes("campaign-share-panel"),"Join/share flow must ship the focused share-panel anchor");
assert(currentVaultCompiled.includes("剩 "), "Current invite entry must expose live remaining-time copy");
assert(currentVaultCompiled.includes("重新整理後不會再次顯示明碼"),"Plaintext invite safety explanation must ship");
assert(!currentVaultCompiled.includes("一次性且 24 小時內有效"),"Current vault entry must not ship obsolete single-use invitation copy");
const backendJoinContract=fs.readFileSync(path.join(root,"cloud-free/convex/campaigns.ts"),"utf8");
assert(!backendJoinContract.includes("invite.usedAt")&&!backendJoinContract.includes("{usedAt:now}"),"Campaign invite must not be consumed after one player joins");
assert(compiled.includes('clientProtocol:"v2"'),"Compiled Pages must send join protocol v2 before the backend starts returning structured status results");
assert(backendJoinContract.includes('if (clientProtocol !== "v2") throw new Error("CLIENT_UPDATE_REQUIRED")'),
  "Backend-first rollout must reject older Pages clients instead of falsely claiming invite join success");
assert(compiled.includes("僅已授權的 GM 帳號能建立新戰役"),"GM-only campaign creation indication must ship");
// The WoW creator must reach an actual campaign state, not a button that only
// renders after the private manifest exists. Both missing-authorization states
// and the GM installer must be present in the same hash-verified bundle.
assert(compiled.includes("魔獸世界 DLC｜檢查戰役授權"),"WoW campaign resolution entry missing in compiled vault");
assert(compiled.includes("這個戰役還沒有 WoW 規則可用"),"Player missing-authorization explanation missing");
assert(compiled.includes("GM：安裝／更新本團 WoW 規則"),"GM private rule installation action missing");
assert(compiled.includes("wow-creator"),"Creator intent was lost in the compiled vault");
// The current native chooser enters the public option in place; the optional
// Cloud/private provider path remains separate and fail-closed. Keep the raw
// entry verified and assert the actual direct route, not the retired CTA URL.
const wowEntryPath="assets/wow-dlc-entry.js";
assert.deepEqual(fs.readFileSync(path.join(output,wowEntryPath)),fs.readFileSync(path.join(root,wowEntryPath)),"packaged WoW entry exact bytes");
const wowEntry=fs.readFileSync(path.join(output,wowEntryPath),"utf8");
const wowDirect=wowEntry.match(/function beginWowCreation\(\)\{([\s\S]*?)entry\.addEventListener\("click", \(\) => \{ beginWowCreation\(\); \}\);/)?.[1];
assert(wowDirect,"native WoW chooser and click handler must ship");
for(const behavior of ['url.searchParams.set("wow-private", "1")','win.history.replaceState','S.ruleset = "2024"','resetState()','go(0)'])assert(wowDirect.includes(behavior),"native WoW entry missing "+behavior);
assert(!wowDirect.includes("location.assign")&&!wowDirect.includes("cloud-vault")&&!wowEntry.includes("wow-creator=1#wow-campaign-setup"),"public chooser must not send players to obsolete campaign gate");
for(const behavior of ['wowDlcCatalogButton','wowPrivateManifestFile','wowPrivateBundleFile','wowPrivateLoadLocal','wowPrivateCanonicalPair(manifestSha,contentBundleSha,sourceSnapshotSha)','PRIVATE_RULE_SOURCE_MISMATCH','campaignId:"local-private-only"'])assert(wowEntry.includes(behavior),"public catalog / guarded optional importer missing "+behavior);
assert(compiled.includes("選擇本團角色"),"Player explicit character share selector must ship");
assert(compiled.includes("本機資料完全保留"),"Non-destructive merge outcome is missing from deployed bundle");
assert(compiled.includes("此帳號名稱目前無法註冊"),"The shipped safe signup error mapping is missing");
assert(!compiled.includes("帳號或密碼驗證失敗，請檢查後重試。"),"Stale shared signin/signup error survived bundling");
assert(compiled.includes("https://canny-chickadee-40.convex.cloud"),"Wrong public auth backend");
assert(!compiled.includes("https://scintillating-hornet-218.convex.cloud"),"Hosted QA backend must not ship");
// The direct creator bridge must be the exact hashed build, not a stale
// independently copied module. The default-disabled release has no mount script.
const nativeHtml=fs.readFileSync(path.join(output,"index.html"),"utf8");
// The transport file must be derived from the exact same six canonical sources,
// with order, bytes, original assets and content-derived cache identity preserved.
const referenceFiles=["magic-items-5r","magic-items-5r-zh","creatures-5r","creatures-5r-zh","player-reference-5r-meta","player-reference-zh-meta"].map(n=>"assets/data/"+n+".js");
const expectedReference=referenceFiles.map(f=>{
 const original=fs.readFileSync(path.join(root,f));
 assert.deepEqual(fs.readFileSync(path.join(output,f)),original,"original reference asset retained: "+f);
 assert(!nativeHtml.includes('src="'+f+'"')&&!nativeHtml.includes('src="'+f+'?'),"duplicate reference startup request: "+f);
 return original.toString("utf8").replace(/\r\n/g,"\n");
}).join("\n;\n");
const referenceHash=crypto.createHash("sha256").update(expectedReference,"utf8").digest("hex").slice(0,20);
const referencePath="assets/creator-reference-data-"+referenceHash+".js";
assert.equal(nativeHtml.split('src="'+referencePath+'"').length,2,"exactly one content-addressed reference transport");
assert.equal(fs.readFileSync(path.join(output,referencePath),"utf8"),expectedReference,"generated transport is exact canonical data");
const vm=require("node:vm"),separate=vm.createContext({window:{}}),combined=vm.createContext({window:{}});
for(const f of referenceFiles)vm.runInContext(fs.readFileSync(path.join(root,f),"utf8"),separate);
vm.runInContext(expectedReference,combined);
assert.equal(JSON.stringify(combined.window),JSON.stringify(separate.window),"combined rules identical to separate runtime");
// Google login is a shipped production feature: a rebuild without
// --google-p0-candidate silently compiled it out on 2026-12-21 (creatorSync
// true->false in 9b625b4). Fail the deploy gate instead of shipping that.
assert.equal(manifest.creatorSync,true,"cloud-vault must ship with Google auth enabled (rebuild with --google-p0-candidate)");
assert(compiled.includes("使用 Google 登入並同步角色"),"Google login button missing from deployed bundle");
if(manifest.creatorSync===true){
 assert.equal(nativeHtml.split('id="convex-creator-sync-root"').length,2,"one direct native mount required");
 assert(manifest.files.some(x=>x.file==="creator-bridge.html"),"bridge HTML must be manifested");
 const bridge=fs.readFileSync(path.join(output,"cloud-vault","creator-bridge.html"),"utf8");
 const entry=bridge.match(/<script type="module" crossorigin src="\.\/(assets\/[A-Za-z0-9._-]+\.js)"><\/script>/);
 assert(entry&&manifest.files.some(x=>x.file===entry[1]),"exact generated bridge entry must be manifested");
 for(const name of ["home.html","academy.html","index.html"]){
  const html=fs.readFileSync(path.join(output,name),"utf8");
  assert.equal(html.split('id="site-account-root"').length,2,"one shared account mount: "+name);
  assert.equal(html.split('src="./cloud-vault/'+entry[1]+'"').length,2,"exact shared account bridge: "+name);
  for(const m of bridge.matchAll(/<link rel="(?:stylesheet|modulepreload)" crossorigin href="\.\/(assets\/[A-Za-z0-9._-]+\.(?:js|css))">/g))
   assert(html.includes('href="./cloud-vault/'+m[1]+'"'),"account bridge dependency missing: "+name);
 }
 for(const m of bridge.matchAll(/<link rel="(?:stylesheet|modulepreload)" crossorigin href="\.\/(assets\/[A-Za-z0-9._-]+\.(?:js|css))">/g)){
  assert(manifest.files.some(x=>x.file===m[1]),"bridge dependency not manifested");
  assert(nativeHtml.includes('href="./cloud-vault/'+m[1]+'"'),"native bridge dependency missing");
 }
 assert(compiled.includes("綁定及啟用同步"),"actual bundled opt-in sync UI missing");
 for(const f of manifest.retainedAssets||[])assert(manifest.files.some(x=>x.file===f),"retained asset not manifested");
}else{
 for(const name of ["home.html","academy.html","index.html"]){
  const html=fs.readFileSync(path.join(output,name),"utf8");
  assert(!/src="\.\/cloud-vault\/assets\/creatorBridge-[^"]+\.js"/.test(html),"disabled bridge unexpectedly mounted: "+name);
 }
}
const producer=fs.readFileSync(path.join(root,"scripts/prepare-pages-site.cjs"),"utf8");
assert(!/D:\/Tools\/zizi-ai-runtime/.test(producer),"Windows-only audit path must never return");
console.log(JSON.stringify({gate:"PORTABLE_PAGES_AUDIT_PASS",os:process.platform,publicFiles:files.length,manifestAssets:manifest.files.length,auditRelative:path.relative(path.dirname(output),auditPath)}));
