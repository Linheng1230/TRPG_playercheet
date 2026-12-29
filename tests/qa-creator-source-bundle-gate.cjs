const fs=require("node:fs"),path=require("node:path"),os=require("node:os"),crypto=require("node:crypto"),cp=require("node:child_process"),assert=require("node:assert/strict");
const project=path.resolve(__dirname,"..");
const packerSource=fs.readFileSync(path.join(project,"scripts/prepare-pages-site.cjs"),"utf8");
const sourceNames=Object.keys(JSON.parse(fs.readFileSync(path.join(project,"cloud-vault/build-manifest.json"),"utf8")).sourceInputs);
assert(sourceNames.includes("cloud-free/src/invite-qr.ts"),"manifest must declare invite QR");
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"creator-pack-qa-")),root=path.join(tmp,"repo"),out=path.join(tmp,"site-package");
const write=(p,s)=>{const a=path.join(root,p);fs.mkdirSync(path.dirname(a),{recursive:true});fs.writeFileSync(a,s);};
const sha=s=>crypto.createHash("sha256").update(s).digest("hex");
const files=["magic-items-5r","magic-items-5r-zh","creatures-5r","creatures-5r-zh","player-reference-5r-meta","player-reference-zh-meta"].map(n=>"assets/data/"+n+".js");
const head='<div id="site-account-root"></div><div id="convex-creator-sync-root"></div>';
write("index.html",head+files.map(f=>'<script src="'+f+'"></script>').join("\n")+"__DND5R_BUILD_VERSION__</body>");
write("home.html",head+"__DND5R_BUILD_VERSION__</body>");write("academy.html",head+"</body>");write(".nojekyll","");
for(const f of files)write(f,"window.ZIZI_5R_FIXTURE=Object.freeze([]);");
const a={"index.html":"<body></body>","creator-bridge.html":'<script type="module" crossorigin src="./assets/qa.js"></script>',"assets/qa.js":'const endpoint="https://canny-chickadee-40.convex.cloud";'};
for(const [f,s] of Object.entries(a))write("cloud-vault/"+f,s);
const sourceInputs={};for(const f of sourceNames){const s="fixture for "+f+"\n";write(f,s);sourceInputs[f]=sha(s);}
const manifest={mode:"PRODUCTION_RELEASE_CANDIDATE_NOT_DEPLOYED",creatorSync:true,sourceInputs,files:Object.entries(a).map(([file,s])=>({file,sha256:sha(s)}))};
const packer="scripts/prepare-pages-site.cjs";const save=()=>write("cloud-vault/build-manifest.json",JSON.stringify(manifest));
const run=()=>{save();const r=cp.spawnSync(process.execPath,[path.join(root,packer),out],{encoding:"utf8",env:{...process.env,GITHUB_SHA:"a".repeat(40)}});return {status:r.status,err:r.stderr};};
const must=(name,pass,detail)=>{if(!pass)throw Error(name+": "+detail);console.log("PASS "+name);};
try{
write(packer,packerSource);let r=run();must("clean manifest",r.status===0,r.err);
const qr="cloud-free/src/invite-qr.ts";write(qr,"changed source");r=run();must("stale invite QR rejected",r.status!==0&&r.err.includes("STALE_CREATOR_SOURCE_BUNDLE:"+qr),r.err);write(qr,"fixture for "+qr+"\n");
const backup=sourceInputs[qr];delete sourceInputs[qr];r=run();must("missing required QR rejected",r.status!==0&&r.err.includes(qr),r.err);sourceInputs[qr]=backup;
const extra="cloud-free/src/extra.ts";write(extra,"extra");sourceInputs[extra]=sha("extra");r=run();must("additional declared input accepted",r.status===0,r.err);write(extra,"stale");r=run();must("stale additional declared input rejected",r.status!==0&&r.err.includes("STALE_CREATOR_SOURCE_BUNDLE:"+extra),r.err);delete sourceInputs[extra];
sourceInputs["cloud-free/src/../../outside"]=sha("x");r=run();must("traversal rejected before read",r.status!==0&&r.err.includes("INVALID_CREATOR_SOURCE_INPUT"),r.err);delete sourceInputs["cloud-free/src/../../outside"];
r=run();must("clean manifest still packs",r.status===0,r.err);
}finally{const resolved=fs.realpathSync(tmp),base=fs.realpathSync(os.tmpdir());assert.equal(path.dirname(resolved),base);assert(path.basename(resolved).startsWith("creator-pack-qa-"));fs.rmSync(resolved,{recursive:true,force:true});}

