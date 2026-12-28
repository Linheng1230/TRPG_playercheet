"use strict";
const {spawnSync}=require("node:child_process"),path=require("node:path"),fs=require("node:fs"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,"../cloud-free");
assert.ok(fs.existsSync(path.join(root,"package-lock.json")),"locked cloud dependency graph is required");
const tsc=require.resolve("typescript/bin/tsc",{paths:[root]});
const pkg=JSON.parse(fs.readFileSync(path.join(root,"package.json"),"utf8"));
assert.equal(pkg.scripts.test,"vitest run","cloud package test command changed: review coverage before publication");
const env={...process.env,CI:"true",npm_config_offline:"true"};
for(const key of ["CONVEX_DEPLOY_KEY","CONVEX_URL","CONVEX_DEPLOYMENT","VITE_CONVEX_URL","AUTH_GOOGLE_ID","AUTH_GOOGLE_SECRET"])delete env[key];
const npm=process.platform==="win32"?"npm.cmd":"npm";
function run(command,args,shell=false){
 const r=spawnSync(command,args,{cwd:root,env,stdio:"inherit",shell,timeout:180000});
 if(r.error||r.status!==0)throw Error("cloud source release guard failed: "+args.join(" ")+" ("+(r.error?.message??r.status)+")");
}
run(npm,["run","typecheck"],process.platform==="win32");
run(process.execPath,[tsc,"-p","convex/tsconfig.json","--pretty","false"]);
run(npm,["test"],process.platform==="win32");
console.log("PASS cloud typecheck and full fixture-only package tests; no live account or deployment");
