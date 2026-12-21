const http=require("node:http"),fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {chromium}=require("playwright");
const ROOT=process.env.QA_GM_NATIVE_ROOT||path.resolve(__dirname,"..");
const savePath=process.env.QA_GM_NATIVE_SAVE;if(!savePath||!fs.existsSync(savePath)){console.log("SKIP qa-gm-native-readonly.cjs: set QA_GM_NATIVE_SAVE to a demo save JSON to run");process.exit(0)}const SAVE=fs.readFileSync(savePath,"utf8");
JSON.parse(SAVE);
const nonce="0123456789abcdef0123456789abcdef",types={".html":"text/html; charset=utf-8",".js":"application/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json; charset=utf-8",".webp":"image/webp",".png":"image/png"};
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,"http://127.0.0.1");
 if(u.pathname==="/qa-parent.html"){
  const body='<!doctype html><meta charset=utf-8><div id=status>boot</div><iframe id=f sandbox="allow-scripts" src="/index.html?view=sheet&gm-native='+nonce+'&gm-summary=1"></iframe><script>const nonce='+JSON.stringify(nonce)+',raw='+JSON.stringify(SAVE)+',f=document.getElementById("f"),status=document.getElementById("status");addEventListener("message",e=>{if(e.source!==f.contentWindow||e.data?.nonce!==nonce)return;if(e.data.type==="gm-native-ready")f.contentWindow.postMessage({type:"gm-native-snapshot",nonce,raw},"*");if(e.data.type==="gm-native-rendered")status.dataset.rendered="1";if(e.data.type==="gm-native-failed")status.dataset.failed="1";if(e.data.type==="gm-native-height")status.dataset.height=String(e.data.height);if(e.data.type==="gm-native-stats"){status.dataset.ac=String(e.data.ac);status.dataset.dc=String(e.data.spellSaveDc);status.dataset.pp=String(e.data.passivePerception)}});<\/script>';
  res.writeHead(200,{"content-type":"text/html; charset=utf-8"});return res.end(body);
 }
 const rel=decodeURIComponent(u.pathname).replace(/^\/+/,"")||"index.html",file=path.resolve(ROOT,rel);
 if(!file.startsWith(path.resolve(ROOT)+path.sep)||!fs.existsSync(file)||fs.statSync(file).isDirectory()){res.writeHead(404);return res.end("not found")}
 res.writeHead(200,{"content-type":types[path.extname(file)]||"application/octet-stream","cache-control":"no-store"});fs.createReadStream(file).pipe(res);
});
server.listen(0,"127.0.0.1",()=>{(async()=>{const port=server.address().port,url="http://127.0.0.1:"+port,browser=await chromium.launch({headless:true,channel:"chrome"});try{
 const page=await browser.newPage({viewport:{width:390,height:900}}),errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.goto(url+"/qa-parent.html",{waitUntil:"domcontentloaded"});
 await page.waitForFunction(()=>document.getElementById("status").dataset.rendered==="1"||document.getElementById("status").dataset.failed==="1",null,{timeout:25000});
 assert.equal(await page.locator("#status").getAttribute("data-failed"),null,"GM snapshot must render");
 const frame=page.frames().find(x=>x.url().includes("gm-native="+nonce));assert(frame);
 assert.equal(await frame.evaluate(()=>document.documentElement.hasAttribute("data-gm-native-ready")),true);
 assert.equal(await frame.evaluate(()=>document.documentElement.hasAttribute("data-gm-summary")),true);
 assert.equal(await frame.evaluate(()=>getComputedStyle(document.querySelector("#finalJumpNav")).display),"none");
 await page.waitForFunction(()=>document.getElementById("status").dataset.ac!==undefined&&document.getElementById("status").dataset.dc!==undefined&&document.getElementById("status").dataset.pp!==undefined,null,{timeout:10000});
 const reported={ac:await page.locator("#status").getAttribute("data-ac"),dc:await page.locator("#status").getAttribute("data-dc"),pp:await page.locator("#status").getAttribute("data-pp")};
 const expected=await frame.evaluate(()=>{const cards=[...document.querySelectorAll("#finalSheet .fs-spell-glance")],card=cards.find(x=>x.querySelector(".sl")?.textContent?.includes("法術豁免 DC")),m=(card?.querySelector(".sv")?.textContent||"").match(/\d+/);return {ac:window.acInfo?.()?.total??null,dc:m?Number(m[0]):null,pp:window.passivePerceptionTotal?.()??null}});
 const decode=v=>v==="null"?null:Number(v);
 assert.deepEqual({ac:decode(reported.ac),dc:decode(reported.dc),pp:decode(reported.pp)},expected,"reported GM stats must equal canonical creator calculations/rendering");
 const unlocked=await frame.locator("#finalSheet input:not([disabled]):not([readonly]),#finalSheet textarea:not([disabled]):not([readonly]),#finalSheet select:not([disabled]),#finalSheet button:not([disabled])").count();
 assert.equal(unlocked,0,"GM iframe must expose no editable sheet controls");
 assert.equal(await frame.evaluate(()=>{try{void localStorage.length;return "accessible"}catch(e){return e.name}}),"SecurityError");
 await page.waitForFunction(()=>Number(document.getElementById("status").dataset.height)>100,null,{timeout:10000});
 assert.equal(errors.length,0,errors.join("\n"));
 const top=await browser.newPage();await top.goto(url+"/index.html?view=sheet&gm-native="+nonce,{waitUntil:"domcontentloaded"});
 assert.equal(await top.evaluate(()=>document.documentElement.hasAttribute("data-gm-native-frame")),false,"top-level query must not activate GM protocol");
 console.log(JSON.stringify({pass:true,rendered:true,summary:true,canonicalStats:expected,unlocked,opaqueStorage:true,height:Number(await page.locator("#status").getAttribute("data-height")),topLevelIgnored:true,pageErrors:errors.length}));
}finally{await browser.close();server.close()}})().catch(e=>{console.error(e.stack);server.close();process.exit(1)});});
