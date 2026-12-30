// Publish only static assets from the D&D 5R project. No backend, tests or private data.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),cp=require("node:child_process");
const root=path.resolve(__dirname,"..");
const out=path.resolve(process.argv[2]||"");
if(!["dnd5r-pages-site","site-package"].includes(path.basename(out)))throw Error("UNAUTHORIZED_OUTPUT_PATH");
if(out===root||out.startsWith(root+path.sep))throw Error("OUTPUT_MUST_BE_OUTSIDE_REPOSITORY");
const buildSha=String(process.env.GITHUB_SHA||cp.execFileSync("git",["rev-parse","HEAD"],{cwd:root,encoding:"utf8"}).trim()).toLowerCase();
if(!/^[a-f0-9]{40}$/.test(buildSha))throw Error("INVALID_DEPLOY_BUILD_SHA");
const dirs=["assets","cloud-vault"];
const roots=fs.readdirSync(root,{withFileTypes:true}).filter(x=>x.isFile()&&(x.name.endsWith(".html")||["robots.txt",".nojekyll"].includes(x.name))).map(x=>x.name);
for(const dir of dirs)if(!fs.existsSync(path.join(root,dir)))throw Error("MISSING_SITE_DIR_"+dir);
for(const file of ["index.html","home.html",".nojekyll"])if(!roots.includes(file))throw Error("MISSING_SITE_ENTRY_"+file);
const bundleDir=path.join(root,"cloud-vault");
const jsFiles=fs.readdirSync(path.join(bundleDir,"assets")).filter(x=>x.endsWith(".js"));
if(!jsFiles.length)throw Error("NO_CLOUD_JS");
// Manifest is generated before Git checkout; verify actual files, not just URLs.
const declared=JSON.parse(fs.readFileSync(path.join(bundleDir,"build-manifest.json"),"utf8"));
if(declared.mode!=="PRODUCTION_RELEASE_CANDIDATE_NOT_DEPLOYED"||!Array.isArray(declared.files)||declared.files.length<3)throw Error("MISSING_RELEASE_MANIFEST");
// Fail deployment if a previously built, hash-valid cloud bundle no longer
// matches today's Creator Sync source (e.g. main changed but cloud-vault did not).
if(declared.creatorSync===true){
 const requiredSourceInputs=[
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
 ];
 const inputs=declared.sourceInputs;
 if(!inputs||typeof inputs!=="object"||Array.isArray(inputs))throw Error("MISSING_CREATOR_SOURCE_INPUTS");
 for(const file of requiredSourceInputs)if(!Object.hasOwn(inputs,file))throw Error("STALE_CREATOR_SOURCE_BUNDLE:"+file);
 const sourceRoot=fs.realpathSync(path.join(root,"cloud-free"));
 for(const [file,expected] of Object.entries(inputs)){
  if(!/^cloud-free\/(?:src|convex)\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_.-]+\.tsx?$/.test(file)||typeof expected!=="string"||!/^[a-f0-9]{64}$/.test(expected))throw Error("INVALID_CREATOR_SOURCE_INPUT:"+file);
  const full=fs.realpathSync(path.join(root,file));
  if(!full.startsWith(sourceRoot+path.sep)||!fs.statSync(full).isFile())throw Error("INVALID_CREATOR_SOURCE_INPUT:"+file);
  const actual=crypto.createHash("sha256").update(
   fs.readFileSync(full,"utf8").replace(/\r\n/g,"\n")).digest("hex");
  if(expected!==actual)throw Error("STALE_CREATOR_SOURCE_BUNDLE:"+file);
 }
}

for(const asset of declared.files){
 if(typeof asset.file!=="string"||!/^([A-Za-z0-9._-]+|assets\/[A-Za-z0-9._-]+)$/.test(asset.file)||!(/^[a-f0-9]{64}$/.test(asset.sha256)))throw Error("INVALID_MANIFEST_ITEM");
 const full=path.resolve(bundleDir,asset.file);
 if(!full.startsWith(bundleDir+path.sep)||!fs.existsSync(full)||!fs.statSync(full).isFile())throw Error("MISSING_MANIFEST_ASSET");
 const actual=crypto.createHash("sha256").update(fs.readFileSync(full)).digest("hex");
 if(actual!==asset.sha256)throw Error("RELEASE_MANIFEST_SHA_MISMATCH:"+asset.file);
}
for(const file of jsFiles) {
 const text=fs.readFileSync(path.join(bundleDir,"assets",file),"utf8");
 if(text.includes("scintillating-hornet-218.convex.cloud"))throw Error("DEV_DATABASE_URL_MUST_NOT_SHIP");
 if([...text.matchAll(/https:\/\/[a-z0-9-]+\.convex\.cloud/gi)].some(x=>!["https://happy-otter-123.convex.cloud","https://canny-chickadee-40.convex.cloud"].includes(x[0])))throw Error("UNAPPROVED_DATABASE_URL_MUST_NOT_SHIP");
 // Multiple Vite entries share chunks; the endpoint need not be in every chunk.
}
const combinedScripts=jsFiles.map(f=>fs.readFileSync(path.join(bundleDir,"assets",f),"utf8")).join("\n");
if(!combinedScripts.includes("https://canny-chickadee-40.convex.cloud"))throw Error("PRODUCTION_ENDPOINT_MISSING");
if(jsFiles.some(f=>!declared.files.some(x=>x.file==="assets/"+f)))throw Error("UNMANIFESTED_CLOUD_SCRIPT");
let bridgeTags="";
if(declared.creatorSync===true){
 const bridgeFile="creator-bridge.html";
 if(!declared.files.some(f=>f.file===bridgeFile))throw Error("UNMANIFESTED_CREATOR_BRIDGE");
 const bridge=fs.readFileSync(path.join(bundleDir,bridgeFile),"utf8");
 const tags=[...bridge.matchAll(/<script type="module" crossorigin src="\.\/assets\/([A-Za-z0-9._-]+\.js)"><\/script>|<link rel="(modulepreload|stylesheet)" crossorigin href="\.\/assets\/([A-Za-z0-9._-]+\.(?:js|css))">/g)];
 if(tags.filter(m=>m[1]).length!==1)throw Error("CREATOR_ENTRY_SCRIPT_REQUIRED");
 const activeJs=tags.filter(m=>m[1]||m[2]==="modulepreload").map(m=>m[1]||m[3]).filter(f=>f.endsWith(".js"));
 const liveCode=activeJs.map(f=>fs.readFileSync(path.join(bundleDir,"assets",f),"utf8")).join("\n");
 // A source version with safe F5 recovery must not ship its older cached entry
 // merely because site-version.json was stamped with the new Git commit.
 if(fs.readFileSync(path.join(root,"cloud-free/src/creator-cloud-sync.ts"),"utf8").includes("CLOUD_BASELINE_MISMATCH")
    && !liveCode.includes("CLOUD_BASELINE_MISMATCH"))throw Error("STALE_ACTIVE_CREATOR_F5_BUNDLE");
 bridgeTags=tags.map(m=>{
  const file=m[1]||m[3];
  if(!declared.files.some(x=>x.file==="assets/"+file))throw Error("UNMANIFESTED_CREATOR_ASSET");
  if(m[1])return '<script type="module" crossorigin src="./cloud-vault/assets/'+file+'"></script>';
  if(m[2]==="stylesheet"&&!file.endsWith(".css"))throw Error("INVALID_CREATOR_STYLESHEET");
  if(m[2]==="modulepreload"&&!file.endsWith(".js"))throw Error("INVALID_CREATOR_PRELOAD");
  return '<link rel="'+m[2]+'" crossorigin href="./cloud-vault/assets/'+file+'">';
 }).join("\n");
}
fs.rmSync(out,{recursive:true,force:true});
fs.mkdirSync(out,{recursive:true});
for(const file of roots)fs.copyFileSync(path.join(root,file),path.join(out,file));
for(const dir of dirs)fs.cpSync(path.join(root,dir),path.join(out,dir),{recursive:true,filter:src=>!fs.lstatSync(src).isSymbolicLink()});
// Derive a single transport file from the six consecutive canonical data scripts.
// Keep original assets for other consumers; this is a build artifact, not a new rule source.
function packCreatorReferenceData(html){
 const files=["magic-items-5r","magic-items-5r-zh","creatures-5r","creatures-5r-zh","player-reference-5r-meta","player-reference-zh-meta"].map(n=>"assets/data/"+n+".js");
 const tags=[...html.matchAll(/<script src="(assets\/data\/(?:magic-items-5r(?:-zh)?|creatures-5r(?:-zh)?|player-reference-5r-meta|player-reference-zh-meta)\.js)(?:\?[^"]*)?"><\/script>/g)];
 if(tags.length!==files.length||tags.some((t,i)=>t[1]!==files[i]))throw Error("REFERENCE_SCRIPT_ORDER_CHANGED");
 for(let i=1;i<tags.length;i++)if(html.slice(tags[i-1].index+tags[i-1][0].length,tags[i].index).trim())throw Error("REFERENCE_SCRIPTS_NOT_CONSECUTIVE");
 const parts=files.map(file=>{
  const source=fs.readFileSync(path.join(root,file),"utf8");
  // These are data-only window assignments; don't silently combine a new executable module.
  if(!/^(?:\/\*[\s\S]*?\*\/\s*)?window\.ZIZI_5R_[A-Z_]+=Object\.freeze\(/.test(source)||!source.trimEnd().endsWith(");")||/document\.currentScript|sourceMappingURL=/.test(source))throw Error("REFERENCE_DATA_CONTRACT_CHANGED:"+file);
  return source.replace(/\r\n/g,"\n");
 });
 const body=parts.join("\n;\n"),hash=crypto.createHash("sha256").update(body,"utf8").digest("hex");
 const file="assets/creator-reference-data-"+hash.slice(0,20)+".js";
 fs.writeFileSync(path.join(out,file),body,"utf8");
 const last=tags.at(-1);
 return html.slice(0,tags[0].index)+'<script src="'+file+'"></script>'+html.slice(last.index+last[0].length);
}
// Stamp HTML and the manifest with the same exact deployment SHA.
for(const name of ["index.html","home.html"]){
 const target=path.join(out,name),text=fs.readFileSync(target,"utf8");
 const token="__DND5R_BUILD_VERSION__";
 if(text.split(token).length!==2)throw Error("VERSION_STAMP_MISSING:"+name);
 let stamped=text.replace(token,buildSha);
 if(name==="index.html")stamped=packCreatorReferenceData(stamped);
 if(bridgeTags){
  if(stamped.split('id="site-account-root"').length!==2||stamped.split("</body>").length!==2)throw Error("ACCOUNT_MOUNT_MISSING_OR_DUPLICATE:"+name);
  if(name==="index.html"&&stamped.split('id="convex-creator-sync-root"').length!==2)throw Error("CREATOR_MOUNT_MISSING_OR_DUPLICATE");
  stamped=stamped.replace("</body>",bridgeTags+"\n</body>");
 }
 fs.writeFileSync(target,stamped,"utf8");
}
if(bridgeTags){
 const academy=path.join(out,"academy.html"),html=fs.readFileSync(academy,"utf8");
 if(html.split('id="site-account-root"').length!==2||html.split("</body>").length!==2)throw Error("ACADEMY_ACCOUNT_MOUNT_MISSING_OR_DUPLICATE");
 fs.writeFileSync(academy,html.replace("</body>",bridgeTags+"\n</body>"),"utf8");
}
fs.writeFileSync(path.join(out,"site-version.json"),JSON.stringify({schemaVersion:1,sha:buildSha})+"\n","utf8");
const list=(dir,prefix="")=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?list(path.join(dir,e.name),prefix+e.name+"/"):[prefix+e.name]);
const all=list(out);
for(const file of all)if(file.startsWith("cloud-free/")||file.startsWith("tests/")||file.startsWith("scripts/")||file.startsWith(".github/")||file.includes("node_modules/")||file.endsWith(".env.local")||file.endsWith(".key"))throw Error("EXCLUDED_SOURCE_EXPOSED:"+file);
for(const file of ["cloud-vault/index.html","cloud-vault/build-manifest.json","index.html","home.html"])if(!all.includes(file))throw Error("MISSING_DELIVERY_FILE_"+file);
for(const file of ["assets/character-sheet-export.js","assets/vendor/pdf-lib.min.js"])if(fs.existsSync(path.join(root,file))) {
 const sha=p=>crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
 if(sha(path.join(root,file))!==sha(path.join(out,file)))throw Error("ASSET_HASH_MISMATCH_"+file);
}
const audit={sourceRoot:"isolated RC",artifactRoot:out,files:all.length,bytes:all.reduce((n,f)=>n+fs.statSync(path.join(out,f)).size,0),excluded:["cloud-free/","tests/","scripts/",".github/","node_modules/","*.env.local"],siteEntry:["index.html","home.html","cloud-vault/index.html"],stagingBackendAbsent:true,productionEndpointVerified:true,status:"STATIC_PACKAGE_PASS__PROD_CANDIDATE_NOT_DEPLOYED"};
// Keep the audit beside the output directory, outside the publicly uploaded site.
// This works on both Windows worktrees and GitHub Actions Ubuntu runners.
const qa=path.join(path.dirname(out),"pages-artifact-audit.json");
fs.writeFileSync(qa,JSON.stringify(audit,null,2)+"\n","utf8");
console.log("PAGES_ARTIFACT="+audit.status+" files="+audit.files+" bytes="+audit.bytes);
