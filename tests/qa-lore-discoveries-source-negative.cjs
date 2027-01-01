"use strict";
const fs=require("fs"),http=require("http"),path=require("path"),assert=require("assert/strict"),{chromium}=require("playwright");
const root=path.resolve(process.env.QA_SITE_ROOT||path.join(__dirname,".."));const expected=process.env.QA_EXPECT_SHA;if(expected){assert.match(expected,/^[a-f0-9]{40}$/);assert.equal(JSON.parse(fs.readFileSync(path.join(root,"site-version.json"),"utf8")).sha,expected);}
const server=http.createServer((q,s)=>{try{const f=path.resolve(root,"."+decodeURIComponent(new URL(q.url,"http://x").pathname));if(q.method!=="GET"||!f.startsWith(root+path.sep)||!fs.statSync(f).isFile())throw Error();s.setHeader("Content-Type",({".html":"text/html; charset=utf-8",".js":"application/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json"})[path.extname(f)]||"application/octet-stream");fs.createReadStream(f).pipe(s)}catch{s.writeHead(404);s.end()}});
(async()=>{await new Promise(r=>server.listen(0,"127.0.0.1",r));const u="http://127.0.0.1:"+server.address().port+"/index.html?view=creator",origin=new URL(u).origin,b=await chromium.launch({headless:true,...(process.env.QA_CHROMIUM?{executablePath:process.env.QA_CHROMIUM}:{})});try{const w=process.env.QA_SCRIBE_WIDTH;assert(w===undefined||["390","1440"].includes(w));for(const width of w?[Number(w)]:[390,1440]){const c=await b.newContext({viewport:{width,height:900},serviceWorkers:"block"});try{const p=await c.newPage(),errors=[];p.on("pageerror",e=>errors.push(e.message));let decline=false;p.on("dialog",d=>{if(decline){decline=false;return d.dismiss()}return d.accept()});await c.route("**/*",r=>r.request().method()==="GET"&&new URL(r.request().url()).origin===origin?r.continue():r.abort());await c.routeWebSocket("**/*",w=>w.close());await p.goto(u,{waitUntil:"domcontentloaded"});await p.waitForFunction(()=>typeof go==="function"&&!!window.HouseRulesP0);
const setup=async(ids)=>p.evaluate(ids=>{for(const id of ["rulesetModal","firstVisitModal","rosterModal"])document.getElementById(id)?.classList.remove("open");resetState();S.ruleset="2024";syncRulesetUI();const cls="\u541f\u904a\u8a69\u4eba",lore="\u50b3\u8b58\u5b78\u9662";S.cls=CLASSES.find(x=>x.n===cls);S.classConfirmed=true;S.level=6;S.classLevels={[cls]:6};S.sub=PROG_2024[cls].subs.findIndex(x=>x.n===lore);if(S.sub<0)throw Error("native Lore missing");S.subConfirmed=true;S.sp=SPECIES_2024.find(x=>x.n==="\u534a\u8eab\u4eba");S.spConfirmed=true;S.speciesChoicesConfirmed=true;S.bg=BACKGROUNDS_2024.find(x=>x.n==="\u4f8d\u50e7");S.bgConfirmed=true;S.bgChoice2024={tool:"\u66f8\u6cd5\u7528\u5177"};S.base={str:10,dex:14,con:14,int:12,wis:12,cha:16};S.skills=new Set();S.cantrips=new Set();S.prepared=new Set();S.spellbook=new Set();const all=spells2024ForMode(),n=id=>all.find(s=>s.identifier===id).n;S.featSpells={ogbg:{ab:"\u611f\u77e5",c1:n("guidance"),c2:n("light"),s1:n("bless")}};const st=classChoiceStore2024(cls);st.classInstruments=INSTRUMENTS_2014.slice(0,3);st.loreSkills=classSkillChoiceOptions2024([],ALL_SKILLS).slice(0,3);st.magicalDiscoveries=ids.map(n);S.asi[4]={t:"a2",a1:"cha"};S.expertise=new Set(expertisePool().slice(0,expertiseCount()));S.gear.items="";S.gear.gold={gp:0};S.gear.professionMaterials24={"srd52.raw-materials.spell-scroll-0":2,"srd52.raw-materials.spell-scroll-1":2,"srd52.raw-materials.spell-scroll-2":2,"srd52.raw-materials.spell-scroll-3":2};if(!classChoicesReady2024())throw Error("native class choices not ready: "+JSON.stringify(st));if(!saveCurrent(true))throw Error("save failed");loadChar(S.id);if(!S.subConfirmed||!classChoicesReady2024())throw Error("native confirmation not retained");const ci=castInfo({confirmedGameplay:true}),gs=classFeatureGrantedSpells2024({confirmedGameplay:true});if(ci.code!=="B"||ci.max!==3)throw Error("rank");const rows=ids.map(id=>{const x=all.find(s=>s.identifier===id);if(x.cls.includes("B")||!gs.some(g=>g.n===x.n&&g.lv===x.lv&&g.mode==="prepared"&&g.at===6&&g.src.includes("\u9b54\u6cd5\u63a2\u79d8")))throw Error("not exact off-list Lore source "+id);return {id,rank:x.lv}});go(13);return{rows,dc:8+pb()+mod(finalScore("cha"))};},ids);
const part=process.env.QA_SCRIBE_PART,bounds={"lore-neg-a":[0,5],"lore-neg-b":[5,9],"lore-neg-c":[9,14]};assert(part===undefined||Object.hasOwn(bounds,part));
const cases=[
 ["source absent","druidcraft","absent",false],
 ["one choice","druidcraft","partial",false],
 ["duplicate choice","druidcraft","duplicate",false],
 ["below level six","druidcraft","lowlevel",false],
 ["class unconfirmed","druidcraft","class",false],
 ["subclass unconfirmed","druidcraft","sub",false],
 ["wrong class list","druidcraft","wronglist",false],
 ["above slot rank","druidcraft","rank",false],
 ["missing class instruments","druidcraft","instrument",false],
 ["different valid choices","druidcraft","different",false],
 ["different subclass","druidcraft","other-sub",false],
 ["Bard independent SRD","minor-illusion","bard",true],
 ["Bard independent PHB","vicious-mockery","bard-phb",true],
 ["background independent","guidance","background",true]
];
const open=async slug=>{await p.getByRole("button",{name:"\u88fd\u4f5c\u914d\u65b9",exact:true}).click();await p.locator('[data-hpc-tier="initial"]').click();await p.locator("#hpcSearch5R").fill(slug.replaceAll("-"," "));const recipeId=(slug==="vicious-mockery"?"phb24.scribe.":"srd52.scribe.")+slug;return p.locator('[data-hpc-recipe="'+recipeId+'"]')};
for(const [label,slug,mutation,allowed] of part?cases.slice(...bounds[part]):cases){
 const info=await setup(["druidcraft","magic-missile"]);
 const baseline=await open("druidcraft");assert(!(await baseline.locator('[data-hpc-work="start"]').isDisabled()),"fresh baseline "+label);
 const facts=await p.evaluate(mutation=>{const st=classChoiceStore2024(S.cls.n),all=spells2024ForMode(),n=id=>all.find(s=>s.identifier===id).n,valid=classChoiceSpellOptions2024("CDW",3);
 switch(mutation){
 case "absent":st.magicalDiscoveries=[];break;
 case "partial":st.magicalDiscoveries=[n("druidcraft")];break;
 case "duplicate":st.magicalDiscoveries=[n("druidcraft"),n("druidcraft")];break;
 case "lowlevel":S.level=5;S.classLevels={[S.cls.n]:5};break;
 case "class":S.classConfirmed=false;break;
 case "sub":S.subConfirmed=false;break;
 case "wronglist":{const s=all.find(x=>x.lv<=3&&x.lv>0&&!/[CDW]/.test(x.cls)&&!x.cls.includes("B"));if(!s||valid.includes(s.n))throw Error("fixture list");st.magicalDiscoveries=[n("druidcraft"),s.n];break;}
 case "rank":{const s=all.find(x=>x.lv>3&&/[CDW]/.test(x.cls)&&!x.cls.includes("B"));if(!s||valid.includes(s.n))throw Error("fixture rank");st.magicalDiscoveries=[n("druidcraft"),s.n];break;}
 case "instrument":st.classInstruments=[];break;
 case "different":st.magicalDiscoveries=[n("sacred-flame"),n("counterspell")];if(!classChoicesReady2024())throw Error("fixture valid alternative");break;
 case "other-sub":S.sub=PROG_2024[S.cls.n].subs.findIndex(x=>x.n!=="\u50b3\u8b58\u5b78\u9662");if(S.sub<0)throw Error("fixture subclass");break;
 case "bard":{const sp=all.find(s=>s.identifier==="minor-illusion");if(!sp||!sp.cls.includes("B")||!HouseRulesP0.professionRecipes.some(r=>r.id==="srd52.scribe.minor-illusion"))throw Error("fixture independent Bard spell must be actual recipe and native list");st.magicalDiscoveries=[];S.cantrips=new Set([sp.n]);break;}
 case "bard-phb":{const sp=all.find(s=>s.identifier==="vicious-mockery");if(!sp||!sp.cls.includes("B")||!HouseRulesP0.professionRecipes.some(r=>r.id==="phb24.scribe.vicious-mockery")||HouseRulesP0.professionRecipes.some(r=>r.id==="srd52.scribe.vicious-mockery"))throw Error("fixture exact PHB Bard recipe identity");st.magicalDiscoveries=[];S.cantrips=new Set([sp.n]);break;}
 case "background":st.magicalDiscoveries=[];break;
 default:throw Error(mutation);
 }
 const snap={materials:JSON.stringify(S.gear.professionMaterials24),history:JSON.stringify(S.gear.professionHistory24),gold:moneyCp(),resources:JSON.stringify(S.play.res),slots:JSON.stringify(S.slotsUsed),hp:S.play.hp,choices:JSON.stringify(S.classChoices2024),dc:8+pb()+mod(finalScore(mutation==="background"?"wis":"cha"))};go(13);return snap;
 },mutation);
 const card=await open(slug);assert.equal(await card.count(),1,label);assert.equal(await card.locator('[data-hpc-work="start"]').isDisabled(),!allowed,label);
 const source=card.locator('[data-hpc-scribe-source]');if(allowed){const text=await source.innerText();assert(text.includes("DC "+facts.dc),label+" "+text);assert(!text.includes("\u9b54\u6cd5\u63a2\u79d8"),text);if(mutation.startsWith("bard"))assert(text.includes("\u8077\u696d\u6cd5\u8853"),text);}else assert.equal(await source.count(),0,label);
 const after=await p.evaluate(()=>({materials:JSON.stringify(S.gear.professionMaterials24),history:JSON.stringify(S.gear.professionHistory24),gold:moneyCp(),resources:JSON.stringify(S.play.res),slots:JSON.stringify(S.slotsUsed),hp:S.play.hp,choices:JSON.stringify(S.classChoices2024)}));
 for(const k of Object.keys(after))assert.deepEqual(after[k],facts[k],label+" "+k);
 console.log("LORE_NEGATIVE_OR_INDEPENDENT_PASS",width,label,allowed);
}
assert.deepEqual(errors,[]);
}finally{await c.close()}}}finally{await b.close();server.close()}console.log("LORE_DISCOVERY_SOURCE_NEGATIVE_PASS")})().catch(e=>{console.error(e);server.close();process.exitCode=1});