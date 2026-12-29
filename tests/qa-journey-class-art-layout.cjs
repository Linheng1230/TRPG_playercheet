const assert=require('node:assert/strict'),{chromium}=require('playwright');
const base=process.env.QA_BASE||'http://127.0.0.1:18766/';
(async()=>{const browser=await chromium.launch({executablePath:process.env.QA_BROWSER||undefined});try{
 for(const height of [800,844])for(const failure of [false,true]){
  const page=await browser.newPage({viewport:{width:1440,height},reducedMotion:'reduce'});
  const origin=new URL(base).origin;let release,requested=0;const held=new Promise(r=>release=r);const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(7000);
  await page.route('**/*',async route=>{const u=new URL(route.request().url());if(u.origin===origin)return route.continue();
   if(u.hostname==='5rtool-tw-assets.pages.dev'&&u.pathname==='/img/classes/XPHB/Bard.webp'){requested++;await held;if(failure)return route.abort();return route.fulfill({status:200,contentType:'image/svg+xml',headers:{'Cache-Control':'no-store'},body:'<svg xmlns="http://www.w3.org/2000/svg" width="300" height="500"><rect width="300" height="500" fill="#8899aa"/></svg>'})}
   return route.abort();});
  try{
   await page.goto(new URL('index.html?view=creator',base).href,{waitUntil:'domcontentloaded'});
   await page.locator('#firstVisitBeginner').click();await page.locator('#rulesetModal.open [data-ruleset="2024"]').click();await page.locator('#firstVisitStartGuide').click();
   await page.locator('#classGrid [data-class-name="吟遊詩人"]').click();
   await page.locator('.class-confirm-controls button.btn-next').first().click();
   await page.waitForFunction(()=>S.classConfirmed===true&&!!document.querySelector('#classDetail .class-detail-art'));
   await page.waitForFunction(()=>document.querySelector('#next0').classList.contains('dnd5r-guide-focus'));
   const before=await page.evaluate(()=>{const a=document.querySelector('#classDetail .class-detail-art'),t=document.querySelector('#next0'),r=t.getBoundingClientRect();return {art:a.getBoundingClientRect().height,loaded:a.complete&&a.naturalWidth>0,target:r.top+scrollY,view:r.top,tip:!document.querySelector('#dnd5rGuidePointer').hidden}});
   assert.equal(before.loaded,false,'image must still be held by the deterministic route');
   assert(before.art>=299&&before.art<=301,'desktop 2024 detail reserves its rendered height while the artwork is pending: '+JSON.stringify(before));
   release();
   if(failure){await page.locator('#classDetail .class-detail-art').waitFor({state:'detached'});}
   else{
    await page.waitForFunction(()=>{const a=document.querySelector('#classDetail .class-detail-art');return a?.complete&&a.naturalWidth>0});
    const after=await page.evaluate(()=>({art:document.querySelector('#classDetail .class-detail-art').getBoundingClientRect().height,target:document.querySelector('#next0').getBoundingClientRect().top+scrollY}));
    assert(Math.abs(after.art-before.art)<=1&&Math.abs(after.target-before.target)<=1,'late image must not move the active target');
   }
   // Actual guide action remains reachable; an unavailable image must not hide the base content.
   await page.waitForFunction(()=>{const t=document.querySelector('#next0'),r=t.getBoundingClientRect(),tip=document.querySelector('#dnd5rGuidePointer');return t.classList.contains('dnd5r-guide-focus')&&r.bottom>0&&r.top<innerHeight&&!tip.hidden});
   assert(await page.locator('#journeyNext').isEnabled());await page.locator('#journeyNext').click();await page.waitForFunction(()=>S.step===1);assert.deepEqual(errors,[]);assert(requested>0);
   console.log('CLASS_ART_LAYOUT_PASS',height,failure?'image-error':'late-success');
  }finally{release();await page.close()}
 }
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});