"use strict";
// Real navigation tests for the first player journey slice, no account creation.
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),http=require("node:http");
const {chromium}=require("playwright");
const root=path.resolve(process.env.QA_PACKAGE||path.join(__dirname,".."));
const out=process.env.QA_ART_OUT||path.join(root,"tmp","qa-player-journey");
fs.mkdirSync(out,{recursive:true});
const mime={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"application/javascript; charset=utf-8",".json":"application/json; charset=utf-8",".png":"image/png",".webp":"image/webp",".svg":"image/svg+xml",".woff2":"font/woff2"};
const server=http.createServer((req,res)=>{
 let f;try{f=path.resolve(root,decodeURIComponent(new URL(req.url,"http://localhost").pathname).replace(/^\/+/,""));if(fs.statSync(f).isDirectory())f=path.join(f,"index.html");if(!f.startsWith(root+path.sep)||!fs.statSync(f).isFile())throw Error("bad path");}catch{res.writeHead(404);res.end();return}
 res.writeHead(200,{"Content-Type":mime[path.extname(f)]||"application/octet-stream","Cache-Control":"no-store"});fs.createReadStream(f).pipe(res);
});
const modeKey="dnd5r:first-visit:mode:v1";
(async()=>{
 await new Promise(r=>server.listen(0,"127.0.0.1",r));const base="http://127.0.0.1:"+server.address().port+"/";
 let browser;
 try{
  browser=await chromium.launch({headless:true,...(process.env.CI?{}:{channel:"chrome"})});
  for(const width of [320,390,768,1440,2560]){
   const context=await browser.newContext({viewport:{width,height:900}});const page=await context.newPage();const errors=[],failed=[];
   page.on("pageerror",e=>errors.push(e.message));page.on("response",r=>{if(r.status()>=400&&r.url().startsWith(base)&&/\.(?:js|css|webp|png|html)(?:\?|$)/i.test(r.url()))failed.push(r.url().split("?")[0]);});
   try{
    await page.goto(base+"home.html",{waitUntil:"networkidle"});
    const home=await page.evaluate(()=>{
     const paths=[...document.querySelectorAll(".journey-paths>a")],routes=[...document.querySelectorAll(".wcs-home-card")],links=[...document.querySelectorAll("a[href]")].filter(a=>a.getClientRects().length&&!a.closest("dialog:not([open])")).map(a=>a.getAttribute("href"));
     return {paths:paths.map(a=>({label:a.getAttribute("aria-label"),href:a.getAttribute("href"),height:a.getBoundingClientRect().height})),routes:routes.map(a=>a.dataset.route),overflow:document.documentElement.scrollWidth-innerWidth,duplicates:links.filter((v,i)=>v.startsWith("./index.html?view=")&&links.indexOf(v)!==i),images:[...document.querySelectorAll(".journey-path img,.wcs-home-card img")].every(i=>i.complete&&i.naturalWidth>0),primaryTop:paths[0]?.getBoundingClientRect().top};
    });
    assert.deepEqual(home.routes,["creator","sheet","play","spells","shop","characters","adventures","rules"]);
    assert.equal(home.paths.length,3);assert.deepEqual(home.duplicates,[]);assert.equal(home.images,true);assert(home.overflow<=1,JSON.stringify(home));assert(home.paths.every(x=>x.height>=44));assert(home.primaryTop<900);
    await page.screenshot({path:path.join(out,"home-"+width+".png"),fullPage:true});
    await page.getByRole("link",{name:"我是新手，先學怎麼創建角色"}).click();
    await page.waitForURL(/academy\.html/);await page.locator(".academy-choice").first().waitFor({state:"visible"});
    assert.equal(await page.evaluate(k=>localStorage.getItem(k),modeKey),"novice");
    assert.equal(await page.locator(".academy-choice").count(),4);
    await page.locator(".academy-choice").first().click();await page.locator(".academy-nav button").last().click();
    await page.reload({waitUntil:"networkidle"});assert.match(await page.locator(".academy-progress").innerText(),/2\s*\/\s*10/);
    await page.goto(base+"home.html",{waitUntil:"networkidle"});await page.getByRole("link",{name:"我已經會創角，直接開始"}).click();
    await page.waitForURL(/index\.html\?view=creator/);await page.locator("#rulesetModal.open").waitFor({state:"visible"});
    assert.equal(await page.locator("#firstVisitModal.open").count(),0,"explicit homepage expert choice must not ask skill level again");
    assert.equal(await page.evaluate(k=>localStorage.getItem(k),modeKey),"expert");
    await page.locator("#closeRuleset").click();await page.locator("#classGrid .pick-card").first().waitFor({state:"visible"});
    if(process.env.QA_PACKAGE){
     await page.goto(base+"cloud-vault/",{waitUntil:"domcontentloaded"});
     const google=page.getByRole("button",{name:"使用 Google 登入",exact:true});
     await google.waitFor({state:"visible",timeout:20000});const info=await page.evaluate(()=>{
      const g=document.querySelector(".journey-google-button"),u=document.querySelector('input[name="username"]');
      return {overflow:document.documentElement.scrollWidth-innerWidth,googleFirst:g.getBoundingClientRect().top<u.getBoundingClientRect().top,googleHeight:g.getBoundingClientRect().height,password:!!document.querySelector('input[type=password]'),guest:document.querySelector(".journey-auth-guest a[href='../home.html']")?.textContent,oldNav:document.querySelectorAll(".auth-wrap>.site-account-links").length,art:document.querySelector(".journey-auth-heading img")?.naturalWidth};
     });
     assert(info.googleFirst&&info.googleHeight>=44&&info.password&&info.guest&&info.oldNav===0&&info.art>0&&info.overflow<=1,JSON.stringify(info));
     await page.screenshot({path:path.join(out,"login-"+width+".png"),fullPage:true});
     await page.getByRole("button",{name:"沒有帳號？建立新帳號"}).click();assert.equal(await page.locator('input[type=password]').getAttribute("autocomplete"),"new-password");
     await page.getByRole("button",{name:"已有帳號？返回登入"}).click();assert.equal(await page.locator('input[type=password]').getAttribute("autocomplete"),"current-password");
     await page.getByRole("link",{name:"回冒險首頁"}).click();await page.waitForURL(/home\.html/);
    }
    assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
    console.log("PASS",width,"three starting paths, unique routes, original art, zero overflow, quiz persistence, expert no repeat, Google priority/legacy/guest",JSON.stringify(home));
   }finally{await context.close()}
  }
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1});
