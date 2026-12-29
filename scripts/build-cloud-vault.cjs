// D&D 5R cloud-vault static packaging, isolated to the current worktree.
// Default is intentionally safe/offline. Hosted staging builds are forbidden in cloud-vault/.
const fs=require("node:fs");
const path=require("node:path");
const crypto=require("node:crypto");
const {spawnSync}=require("node:child_process");
const root=path.resolve(__dirname,"..");
const appDir=path.join(root,"cloud-free");
const outputDir=path.join(root,"cloud-vault");
const staging=process.argv.includes("--qa-staging");
const production=process.argv.includes("--release-production");
const googleCandidate=process.argv.includes("--google-p0-candidate");
if(googleCandidate&&!production)throw Error("GOOGLE_CANDIDATE_REQUIRES_EXPLICIT_RELEASE_BUILD");
if(staging&&production)throw Error("CANNOT_BUILD_STAGING_AND_PROD_TOGETHER");
const qaRoot="D:/Tools/zizi-ai-runtime/trpg-playercheet-qa/convex-pages-rc-20261119";
const qaOutput=path.join(qaRoot,"staging-cloud-vault");
const target=staging?qaOutput:outputDir;
if (!fs.existsSync(path.join(appDir,"package-lock.json")))throw Error("Missing pinned package-lock");
if(!fs.existsSync(path.join(appDir,"node_modules")))throw Error("Run npm ci in cloud-free first");
const env={...process.env,VITE_ENABLE_GOOGLE_AUTH:googleCandidate?"true":"false"};
if(staging){
 if(env.VITE_CONVEX_URL!=="https://scintillating-hornet-218.convex.cloud")
   throw Error("QA_ONLY_MUST_USE_ISOLATED_AUTHORIZED_STAGING_URL");
}else if(production){
 if(env.VITE_CONVEX_URL!=="https://canny-chickadee-40.convex.cloud")
   throw Error("PRODUCTION_BUILD_EXACT_DEPLOYMENT_REQUIRED");
}else{
 // Fail closed for a no-endpoint preview.
 env.VITE_CONVEX_URL="";
}
const command=process.platform==="win32"?"cmd.exe":"npm";
const args=process.platform==="win32"?["/d","/s","/c","npm.cmd run build"]:["run","build"];
const result=spawnSync(command,args,{cwd:appDir,env,encoding:"utf8",timeout:90_000});
const output=[result.stdout||"",result.stderr||""].join("\n").slice(-5500);
if(result.status!==0)throw Error("VITE_BUILD_FAILED "+output);
const dist=path.join(appDir,"dist");
const srcHtml=fs.readFileSync(path.join(dist,"index.html"),"utf8");
if(!srcHtml.includes('./assets/') || srcHtml.includes('src/main.tsx'))throw Error("INVALID_VITE_STATIC_INDEX");
const files=fs.readdirSync(path.join(dist,"assets"));
if(!files.some(x=>x.endsWith(".js"))||!files.some(x=>x.endsWith(".css")))throw Error("MISSING_BUILT_ASSETS");
const scriptFiles=files.filter(x=>x.endsWith(".js")).map(x=>path.join(dist,"assets",x));
const scripts=scriptFiles.map(x=>fs.readFileSync(x,"utf8")).join("\n");
if(staging && !scripts.includes("https://scintillating-hornet-218.convex.cloud"))
 throw Error("STAGING_BUILD_MISSING_ENDPOINT");
if(!staging && !production && [...scripts.matchAll(/https:\/\/[a-z0-9-]+\.convex\.cloud/gi)].some(x=>x[0]!=="https://happy-otter-123.convex.cloud"))
 throw Error("BLOCKED_DEV_OR_PROD_ENDPOINT_IN_RELEASE_CANDIDATE");
if(production && (!scripts.includes("https://canny-chickadee-40.convex.cloud") || scripts.includes("scintillating-hornet-218.convex.cloud")))
 throw Error("PRODUCTION_URL_MISSING_OR_STAGING_LEAK");
if(staging && scripts.includes("convex admin"))
 throw Error("SENSITIVE_STAGING_CONTENT");
if(!staging && srcHtml.includes("scintillating-hornet"))
 throw Error("STAGING_URL_LEAKED");
// Preserve hash-verified assets from the preceding release for cached HTML.
const retained=new Map();
if(production&&fs.existsSync(path.join(target,"build-manifest.json"))){
 const previous=JSON.parse(fs.readFileSync(path.join(target,"build-manifest.json"),"utf8"));
 if(previous.mode==="PRODUCTION_RELEASE_CANDIDATE_NOT_DEPLOYED"){
  for(const asset of previous.files){
   if(!/^assets\/[A-Za-z0-9._-]+\.(js|css)$/.test(asset.file))continue;
   if(files.includes(asset.file.slice(7)))continue;
   const data=fs.readFileSync(path.join(target,asset.file));
   if(crypto.createHash("sha256").update(data).digest("hex")!==asset.sha256)throw Error("STALE_ASSET_HASH_MISMATCH");
   const source=data.toString("utf8");
   if(source.includes("scintillating-hornet-218.convex.cloud")||[...source.matchAll(/https:\/\/[a-z0-9-]+\.convex\.cloud/gi)].some(x=>!["https://happy-otter-123.convex.cloud","https://canny-chickadee-40.convex.cloud"].includes(x[0])))throw Error("RETAINED_ASSET_ENDPOINT_DENIED");
   retained.set(asset.file,data);
  }
 }
}
fs.mkdirSync(path.dirname(target),{recursive:true});
fs.rmSync(target,{recursive:true,force:true});
fs.cpSync(dist,target,{recursive:true});
for(const [file,data] of retained)fs.writeFileSync(path.join(target,file),data);
for(const name of ["index.html","creator-bridge.html"]){
 const htmlOutput=path.join(target,name);
 fs.writeFileSync(htmlOutput,fs.readFileSync(htmlOutput,"utf8").replace(/\r+\n/g,"\n"),"utf8");
}
const readHash=(file)=>crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
// Git stores source as LF; Windows checkout uses CRLF. Pin canonical
// Git bytes, not platform-specific working-tree newlines.
const readSourceHash=(file)=>crypto.createHash("sha256").update(
 fs.readFileSync(file,"utf8").replace(/\r\n/g,"\n")).digest("hex");
const manifest={
 source:"cloud-free React/Vite original build",
 mode:staging?"QA_STAGING_LOCAL_ONLY":production?"PRODUCTION_RELEASE_CANDIDATE_NOT_DEPLOYED":"INERT_NO_ENDPOINT_PENDING_PRODUCTION_GATE",
 creatorSync:googleCandidate,
 // Keep the published bundle tied to the exact source that was compiled.
 sourceInputs:Object.fromEntries([
  "cloud-free/src/creator-cloud-sync.ts",
  "cloud-free/src/creator-cloud-sync-panel.tsx",
  "cloud-free/src/cloud-client.ts",
  "cloud-free/src/local-roster.ts",
  "cloud-free/src/main.tsx",
  "cloud-free/src/profession-review-panel.tsx",
  "cloud-free/src/profession-processing-panel.tsx",
  "cloud-free/convex/professionReviews.ts",
  "cloud-free/convex/schema.ts",
  "cloud-free/src/campaign-table.tsx",
  "cloud-free/convex/lib/tableDice.ts",
  "cloud-free/src/invite-qr.ts",
  "cloud-free/src/manual-cloud-upload.ts",
  "cloud-free/src/dm-sheet-projection.ts",
  "cloud-free/src/dm-character-sheet.tsx",
  "cloud-free/src/creator-entry.tsx",
  "cloud-free/src/signup-local-merge.ts",
  "cloud-free/src/vault-actions.ts",
  "cloud-free/convex/lib/characterPayload.ts"
 ].map(file=>[file,readSourceHash(path.join(root,file))])),
 retainedAssets:[...retained.keys()],
 files:["index.html","creator-bridge.html",...files.map(f=>"assets/"+f),...retained.keys()].map(f=>({file:f,sha256:readHash(path.join(target,f))})),
};
const manifestDir=staging?qaRoot:path.join(root,"cloud-vault");
fs.writeFileSync(path.join(manifestDir,staging?"staging-bundle-manifest.json":"build-manifest.json"),JSON.stringify(manifest,null,2)+"\n","utf8");
console.log("CLOUD_VAULT_BUILD=PASS");
console.log("MODE="+manifest.mode);
console.log("OUTPUT="+target);
console.log("ASSETS="+manifest.files.length);
