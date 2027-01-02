"use strict";
const assert=require("node:assert/strict");
const {GROUPS,selectGroup,assertMatrixResult,balancedBrowserShards,browserShardSeconds}=require("./qa-release-gate-chain.cjs");
const full=GROUPS.browser;
assert.deepEqual(selectGroup("browser"),full,"default must retain complete sequential gate");
assert.deepEqual(selectGroup("node"),GROUPS.node,"node gate unchanged");
const shards=[0,1,2,3].map(i=>selectGroup("browser",String(i),"4"));
assert(shards.every(x=>x.length>0));
assert.equal(shards.flat().length,full.length);
assert.equal(new Set(shards.flat()).size,full.length,"every entry appears exactly once");
assert.deepEqual(shards.flat().map(e=>full.indexOf(e)).sort((a,b)=>a-b),full.map((_,i)=>i),"exact original identity and env, with no omitted entries");
for(const shard of shards)assert.deepEqual(shard,full.filter(e=>shard.includes(e)),"original order inside each shard");
assert.deepEqual(shards,balancedBrowserShards(full,4),"deterministic repeated assignment");
const durations=browserShardSeconds(full),projected=shards.map(shard=>shard.reduce((total,e)=>total+durations[full.indexOf(e)],0));
const roundRobin=[0,1,2,3].map(j=>durations.reduce((total,d,i)=>total+(i%4===j?d:0),0));
assert(Math.max(...projected)<=Math.max(...roundRobin),"balanced projection must not be worse than original round-robin");
console.log("PROJECTED_SHARD_SECONDS",JSON.stringify({roundRobin,balanced:projected,entries:full.length,projectionOnly:true}));
const toy=["new-test.cjs",{file:"x",env:{MODE:"a"}},{file:"x",env:{MODE:"b"}}],profile={schemaVersion:1,defaultSeconds:120,weights:[{file:"x",env:{MODE:"a"},seconds:40},{file:"x",env:{MODE:"b"},seconds:20}]};
assert.deepEqual(browserShardSeconds(toy,profile),[120,40,20],"unknown future tests must receive conservative weight and remain included");
assert.deepEqual(balancedBrowserShards(toy,2,profile).flat().map(e=>toy.indexOf(e)).sort((a,b)=>a-b),[0,1,2]);
assert.throws(()=>browserShardSeconds(toy,{...profile,weights:[...profile.weights,profile.weights[0]]}),/duration/);
assert.throws(()=>browserShardSeconds(toy,{...profile,weights:[{file:"x",seconds:0}]}),/duration/);
assert.throws(()=>browserShardSeconds(toy,{...profile,defaultSeconds:0}),/profile/);
for(const args of [["browser","4","4"],["browser","3","3"],["browser","-1","3"],["browser","0","0"],["browser","0","3.0"],["browser","0"],["browser",null,"3"],["node","0","3"],["unknown"],["constructor"],["toString"],["browser","0","999"]])assert.throws(()=>selectGroup(...args),/shard|group/i);
const valid={GITHUB_ACTIONS:"true",GITHUB_SHA:"a".repeat(40),QA_RELEASE_MATRIX_RESULT:"success"};
assert.doesNotThrow(()=>assertMatrixResult(valid));
for(const env of [{},{...valid,GITHUB_ACTIONS:"false"},{...valid,GITHUB_SHA:""},{...valid,QA_RELEASE_MATRIX_RESULT:"failure"},{...valid,QA_RELEASE_MATRIX_RESULT:"skipped"},{...valid,QA_RELEASE_MATRIX_RESULT:"cancelled"}])assert.throws(()=>assertMatrixResult(env),/matrix/i);
console.log("PASS "+full.length+" exact browser entries across 4 isolated shards, unchanged defaults, fail-closed matrix receipt");
const fs=require("node:fs"),path=require("node:path");
const {matrixWiringVerdict}=require("./qa-release-gate-chain.cjs");
const workflows=path.join(__dirname,"../.github/workflows");
const pages=fs.readFileSync(path.join(workflows,"pages.yml"),"utf8");
const matrixFile=path.join(workflows,"qa-release-browser-matrix.yml");
assert.ok(fs.existsSync(matrixFile),"reusable matrix workflow must exist");
const matrix=fs.readFileSync(matrixFile,"utf8");
// Changing a release test must also exercise the full matrix before merge,
// not first after main changes. This covers future exact scribe selectors.
function matrixTestTriggerVerdict(src){
 const pr=/^  pull_request:\s*\r?\n    paths:\s*\r?\n((?:      - [^\r\n]+\r?\n)+)/m.exec(src);
 const paths=(pr?.[1]||"").split(/\r?\n/).filter(Boolean).map(line=>line.slice("      - ".length).replace(/^(['"])(.*)\1$/,"$2"));
 return paths.includes("tests/**")&&!paths.some(x=>x.startsWith("!"))&&!/^\s+paths-ignore:/m.test(src);
}
assert.equal(matrixTestTriggerVerdict(matrix),true,"all release-test changes must trigger the PR browser matrix");
for(const variant of [matrix.replace("      - 'tests/**'\n",""),matrix.replace("tests/**","tests/qa-release-gate-chain.cjs"),matrix.replace("      - 'tests/**'","      - 'tests/**'\n      - '!tests/qa-origin-native-craft.cjs'"),matrix.replace("  pull_request:","  pull_request_target:"),matrix.replace("    paths:","    paths-ignore:")]){
 assert.notEqual(variant,matrix);assert.equal(matrixTestTriggerVerdict(variant),false);
}
console.log("PASS release-test changes run the full PR browser matrix; negative trigger controls fail closed");

// All 325 release entries remain mandatory; the 60-minute aggregate job limit
// cancelled a healthy shard after 78 of 81 entries. Per-entry timeouts stay unchanged.
assert.match(matrix,/^    timeout-minutes: 90$/m,"release shard needs a bounded 90-minute aggregate budget");
assert.match(matrix,/^\s+shard: \[0, 1, 2, 3\]$/m,"four exact shards must be configured");
assert.equal(matrixWiringVerdict(pages,matrix),true,"all four exact shard jobs block deployment");
for(const variant of [pages.replace("needs: release-browser","needs: other"),pages.replace("needs.release-browser.result == 'success'","always()"),pages.replace("QA_RELEASE_MATRIX_RESULT:","UNUSED_RESULT:"),pages.replace("qa-pages-artifact-race.cjs --matrix-verified","qa-pages-artifact-race.cjs")]) {
 assert.notEqual(variant,pages,"negative control must change input");
 assert.equal(matrixWiringVerdict(variant,matrix),false);
}
const shardCommand='browser "$'+'{{ matrix.shard }}" 4';
for(const variant of [matrix.replace("shard: [0, 1, 2, 3]","shard: [0, 1, 2]"),matrix.replace("shard: [0, 1, 2, 3]","shard: [0, 1, 2, 2]"),matrix.replace("shard: [0, 1, 2, 3]","shard: [0, 1, 2, 3, 4]"),matrix.replace("fail-fast: false","fail-fast: true"),matrix.replace(shardCommand,'browser "0" 4'),matrix.replace(shardCommand,'browser "$'+'{{ matrix.shard }}" 3'),matrix.replace("workflow_call:","workflow_dispatch:"),matrix.replace("contents: read","contents: write"),matrix.replace("name: Run exact browser release shard","name: Run exact browser release shard\n        if: false")]){
 assert.notEqual(variant,matrix,"negative control must change input");
 assert.equal(matrixWiringVerdict(pages,variant),false);
}
console.log("PASS Pages cannot publish without exact successful matrix dependency");
const cloudInstall = "npm ci --prefix cloud-free --include=dev --no-audit --no-fund";
const cloudInstallAt = matrix.indexOf(cloudInstall);
const gateAt = matrix.indexOf('name: Run exact browser release shard');
assert.ok(cloudInstallAt >= 0 && cloudInstallAt < gateAt, "release browser matrix must install locked cloud dependencies before the WebView bundle test");
console.log("PASS locked cloud dependencies installed before the browser gate");

const {selectScribeEntry}=require("./qa-release-gate-chain.cjs");
const files=["qa-srd-m-scribe-craft-browser.cjs","qa-srd-priced-scribe-craft-browser.cjs"];
const widths=["390","1440"],parts=["core","alias"],actual=[];
for(const file of files)for(const width of widths)for(const part of parts){
 const e=selectScribeEntry(file,width,part);
 assert.deepEqual(e,{file,env:{QA_SCRIBE_PART:part,QA_SCRIBE_WIDTH:width}});
 actual.push(e);
}
for(const width of widths)for(const part of ["multi","precise","physical","likeness","focusA","focusB","targetA","targetB"]){
 const e=selectScribeEntry(files[1],width,part);
 assert.deepEqual(e,{file:files[1],env:{QA_SCRIBE_PART:part,QA_SCRIBE_WIDTH:width}});
 actual.push(e);
}
for(const part of ["supplied-phb","gearA","gearB"])for(const width of widths){const e=selectScribeEntry(files[0],width,part);assert.deepEqual(e,{file:files[0],env:{QA_SCRIBE_PART:part,QA_SCRIBE_WIDTH:width}});actual.push(e);}
const noMFile="qa-phb24-no-m-scribe-craft-browser.cjs";
for(const width of widths)for(const part of ["core","expansion"]){const e=selectScribeEntry(noMFile,width,part);assert.deepEqual(e,{file:noMFile,env:{QA_SCRIBE_PART:part,QA_SCRIBE_WIDTH:width}});actual.push(e);}
const subFile="qa-subclass-fixed-scribe-craft-browser.cjs";
for(const width of widths)for(const part of ["static-subclass-a","static-subclass-b"]){const e=selectScribeEntry(subFile,width,part);assert.deepEqual(e,{file:subFile,env:{QA_SCRIBE_PART:part,QA_SCRIBE_WIDTH:width}});actual.push(e);}
const landFile="qa-land-fixed-scribe-craft-browser.cjs";
for(const width of widths)for(const part of ["land-a","land-b","land-c"]){const e=selectScribeEntry(landFile,width,part);assert.deepEqual(e,{file:landFile,env:{QA_SCRIBE_PART:part,QA_SCRIBE_WIDTH:width}});actual.push(e);}
const fiveFile="qa-five-fixed-scribe-craft-browser.cjs";
for(const width of widths)for(const part of ["five-a","five-b","five-c"]){const e=selectScribeEntry(fiveFile,width,part);assert.deepEqual(e,{file:fiveFile,env:{QA_SCRIBE_PART:part,QA_SCRIBE_WIDTH:width}});actual.push(e);}
const tenFile="qa-ten-native-craft-browser.cjs";
for(const width of widths)for(const part of ["ten-a","ten-b","ten-c","ten-d"]){const e=selectScribeEntry(tenFile,width,part);assert.deepEqual(e,{file:tenFile,env:{QA_SCRIBE_PART:part,QA_SCRIBE_WIDTH:width}});actual.push(e);}
const originFile="qa-origin-native-craft.cjs",originNeg="qa-origin-source-negative.cjs";
for(const width of widths)for(const [file,parts] of [[originFile,["origin-a","origin-b"]],[originNeg,["origin-neg"]]])for(const part of parts){const e=selectScribeEntry(file,width,part);assert.deepEqual(e,{file,env:{QA_SCRIBE_PART:part,QA_SCRIBE_WIDTH:width}});actual.push(e);}
const speciesFile="qa-species-native-craft-browser.cjs",speciesNeg="qa-species-source-negative.cjs",speciesParts=["species-a","species-b","species-c","species-d","species-e","species-f"];
for(const width of widths)for(const [file,parts] of [[speciesFile,speciesParts],[speciesNeg,["species-neg"]]])for(const part of parts){const e=selectScribeEntry(file,width,part);assert.deepEqual(e,{file,env:{QA_SCRIBE_PART:part,QA_SCRIBE_WIDTH:width}});actual.push(e);}
const aasimarFile="qa-aasimar-native-craft.cjs";
for(const width of widths){const e=selectScribeEntry(aasimarFile,width,"aasimar-light");assert.deepEqual(e,{file:aasimarFile,env:{QA_SCRIBE_PART:"aasimar-light",QA_SCRIBE_WIDTH:width}});actual.push(e);}
const generalFile="qa-general-feat-native-craft.cjs",generalNeg="qa-general-feat-source-negative.cjs",generalParts=["general-a","general-b"];
for(const width of widths)for(const [file,parts] of [[generalFile,generalParts],[generalNeg,["general-neg"]]])for(const part of parts){const e=selectScribeEntry(file,width,part);assert.deepEqual(e,{file,env:{QA_SCRIBE_PART:part,QA_SCRIBE_WIDTH:width}});actual.push(e);}
const lessonFile="qa-warlock-lesson-native-craft.cjs",lessonNeg="qa-warlock-lesson-source-negative.cjs",lessonParts=["lesson-a","lesson-b"],lessonNegParts=["lesson-neg-a","lesson-neg-b","lesson-neg-c","lesson-neg-d","lesson-neg-e","lesson-neg-f"];
for(const width of widths)for(const [file,parts] of [[lessonFile,lessonParts],[lessonNeg,lessonNegParts]])for(const part of parts){const e=selectScribeEntry(file,width,part);assert.deepEqual(e,{file,env:{QA_SCRIBE_PART:part,QA_SCRIBE_WIDTH:width}});actual.push(e);}
const loreFile="qa-lore-discoveries-native-craft.cjs",loreNeg="qa-lore-discoveries-source-negative.cjs",loreParts=["lore-a","lore-b"],loreNegParts=["lore-neg-a","lore-neg-b","lore-neg-c"];
for(const width of widths)for(const [file,parts] of [[loreFile,loreParts],[loreNeg,loreNegParts]])for(const part of parts){const e=selectScribeEntry(file,width,part);assert.deepEqual(e,{file,env:{QA_SCRIBE_PART:part,QA_SCRIBE_WIDTH:width}});actual.push(e);}
assert.equal(new Set(actual).size,112,"all prior 102 plus ten Lore discovery transaction and negative shards");
for(const args of [[loreFile,"320","lore-a"],[loreFile,"390","lore-neg-a"],[loreNeg,"390","lore-a"],[loreNeg,"390","lore-neg"],[loreNeg,"1440","lore-neg-d"],[loreFile,"390"],[loreFile,"1440","lore-c"]])assert.throws(()=>selectScribeEntry(...args),/scribe shard/i);
for(const args of [[lessonFile,"320","lesson-a"],[lessonFile,"390","lesson-neg-a"],[lessonNeg,"390","lesson-a"],[lessonNeg,"390","lesson-neg"],[lessonNeg,"1440","lesson-neg-g"],[lessonFile,"390"],[lessonFile,"1440","lesson-c"]])assert.throws(()=>selectScribeEntry(...args),/scribe shard/i);
for(const args of [[generalFile,"320","general-a"],[generalFile,"390","general-neg"],[generalNeg,"390","general-a"],[generalFile,"390"],[generalFile,"1440","general-c"]])assert.throws(()=>selectScribeEntry(...args),/scribe shard/i);
for(const args of [[aasimarFile,"320","aasimar-light"],[aasimarFile,"390","species-a"],[aasimarFile,"390"]])assert.throws(()=>selectScribeEntry(...args),/scribe shard/i);
for(const args of [[speciesFile,"390","species-neg"],[speciesNeg,"390","species-a"],[speciesFile,"320","species-a"],[speciesFile,"390"],[speciesFile,"390","species-g"]])assert.throws(()=>selectScribeEntry(...args),/scribe shard/i);
for(const args of [[originFile,"390","origin-neg"],[originNeg,"390","origin-a"],[originFile,"320","origin-a"],[originFile,"390"]])assert.throws(()=>selectScribeEntry(...args),/scribe shard/i);
for(const args of [[tenFile,"390","core"],[tenFile,"390","five-a"],[tenFile,"320","ten-a"],[tenFile,"390"]])assert.throws(()=>selectScribeEntry(...args),/scribe shard/i);
for(const args of [[fiveFile,"390","core"],[fiveFile,"390","land-a"],[fiveFile,"320","five-a"],[fiveFile,"390"]])assert.throws(()=>selectScribeEntry(...args),/scribe shard/i);
for(const args of [[landFile,"390","core"],[landFile,"390","static-subclass"],[landFile,"320","land-a"],[landFile,"390","land-subclass"],[landFile,"390"]])assert.throws(()=>selectScribeEntry(...args),/scribe shard/i);
for(const args of [[subFile,"390","core"],[subFile,"390","expansion"],[subFile,"320","static-subclass-a"],[subFile,"390","static-subclass"],[subFile,"390","static-subclass-c"],[subFile,"390"]])assert.throws(()=>selectScribeEntry(...args),/scribe shard/i);
for(const args of [[files[0],"390","multi"],[files[0],"390","precise"],[files[0],"390","physical"],[files[0],"390"],[files[0],"320","core"],[files[0],"390","all"],["other","390","core"]])assert.throws(()=>selectScribeEntry(...args),/scribe shard/i);
const regression=fs.readFileSync(path.join(workflows,"qa-release-guard-regression.yml"),"utf8");
assert.ok(regression.includes("part: ['core', 'alias']"),"existing regression must run both parts");
assert.ok(regression.includes("QA_SCRIBE_WIDTH: $"+ "{{ matrix.width }}")&&regression.includes("QA_SCRIBE_PART: $"+ "{{ matrix.part }}"));
assert.ok(regression.includes("selectScribeEntry(file,width,part)")&&regression.includes("env:{...process.env,...entry.env},timeout:300000"));
for(const width of widths)for(const part of ["multi","precise","physical","likeness","focusA","focusB","targetA","targetB"])assert.ok(regression.includes("          - file: qa-srd-priced-scribe-craft-browser.cjs\n            width: '"+width+"'\n            part: "+part),part+" width "+width+" is a blocking PR job");
for(const part of ["supplied-phb","gearA","gearB"])for(const width of widths)assert.ok(regression.includes("          - file: qa-srd-m-scribe-craft-browser.cjs\n            width: '"+width+"'\n            part: "+part));
for(const width of widths)for(const part of ["core","expansion"])assert.ok(regression.includes("          - file: "+noMFile+"\n            width: '"+width+"'\n            part: "+part));
for(const width of widths)for(const part of ["static-subclass-a","static-subclass-b"])assert.ok(regression.includes("          - file: "+subFile+"\n            width: '"+width+"'\n            part: "+part));
const staticSource=fs.readFileSync(path.join(__dirname,subFile),"utf8");
assert.ok(staticSource.includes('part==="static-subclass-a"?samples.slice(0,3):part==="static-subclass-b"?samples.slice(3):samples')&&staticSource.includes('assert.equal(samples.length,6)')&&staticSource.includes('assert.equal(chosen.length,part===undefined?6:3)'),"all six static subclass cases preserved in two bounded shards");
assert.ok(regression.includes("      - tests/"+subFile+"\n"));
for(const width of widths)for(const part of ["land-a","land-b","land-c"])assert.ok(regression.includes("          - file: "+landFile+"\n            width: '"+width+"'\n            part: "+part));
assert.ok(regression.includes("      - tests/"+landFile+"\n"));
const landSource=fs.readFileSync(path.join(__dirname,landFile),"utf8");
assert.ok(landSource.includes('part==="land-a"?samples.slice(0,3):part==="land-b"?samples.slice(3,6):part==="land-c"?samples.slice(6,9):samples')&&landSource.includes('assert.equal(chosen.length,part===undefined?9:3)'),"all nine land cases preserved in three exact bounded shards");
const pricedSource=fs.readFileSync(path.join(__dirname,files[1]),"utf8");
assert.ok(pricedSource.includes('part==="precise"?precise')&&pricedSource.includes('part==="alias"||process.env.QA_PRICED_ALIAS_ONLY?alias')&&pricedSource.includes('[...core,...alias,...precise]'),"both new precise cases run independently without expanding existing alias runtime or dropping default coverage");
for(const width of widths)for(const part of ["five-a","five-b","five-c"])assert.ok(regression.includes("          - file: "+fiveFile+"\n            width: '"+width+"'\n            part: "+part));
assert.ok(regression.includes("      - tests/"+fiveFile+"\n"));
const fiveSource=fs.readFileSync(path.join(__dirname,fiveFile),"utf8");
assert.ok(fiveSource.includes('part==="five-a"?samples.slice(0,3):part==="five-b"?samples.slice(3,6):part==="five-c"?samples.slice(6):samples')&&fiveSource.includes('assert.equal(chosen.length,part===undefined?9:3)'),"all nine five-subclass cases preserved in three exact bounded shards");
for(const width of widths)for(const part of ["ten-a","ten-b","ten-c","ten-d"])assert.ok(regression.includes("          - file: "+tenFile+"\n            width: '"+width+"'\n            part: "+part));
assert.ok(regression.includes("      - tests/"+tenFile+"\n"));
const tenSource=fs.readFileSync(path.join(__dirname,tenFile),"utf8");
assert.ok(tenSource.includes('part==="ten-a"?samples.slice(0,3):part==="ten-b"?samples.slice(3,6):part==="ten-c"?samples.slice(6,9):part==="ten-d"?samples.slice(9):samples')&&tenSource.includes('assert.equal(chosen.length,part===undefined?12:3)'),"all twelve ten-subclass cases preserved in four exact bounded shards");
for(const width of widths)for(const [file,parts] of [[originFile,["origin-a","origin-b"]],[originNeg,["origin-neg"]]])for(const part of parts)assert.ok(regression.includes("          - file: "+file+"\n            width: '"+width+"'\n            part: "+part));
for(const file of [originFile,originNeg])assert.ok(regression.includes("      - tests/"+file+"\n"));
const originSource=fs.readFileSync(path.join(__dirname,originFile),"utf8"),originNegSource=fs.readFileSync(path.join(__dirname,originNeg),"utf8");
assert.ok(originSource.includes('part==="origin-a"?cases.slice(0,3):part==="origin-b"?cases.slice(3):cases')&&originSource.includes('assert.equal(chosen.length,part===undefined?6:3)')&&originNegSource.includes('part===undefined||part==="origin-neg"'),"all six origin transactions and both ambiguity cases independently bounded");
for(const width of widths)for(const [file,parts] of [[speciesFile,speciesParts],[speciesNeg,["species-neg"]]])for(const part of parts)assert.ok(regression.includes("          - file: "+file+"\n            width: '"+width+"'\n            part: "+part));
for(const file of [speciesFile,speciesNeg])assert.ok(regression.includes("      - tests/"+file+"\n"));
const speciesSource=fs.readFileSync(path.join(__dirname,speciesFile),"utf8"),speciesNegSource=fs.readFileSync(path.join(__dirname,speciesNeg),"utf8");
assert.ok(speciesSource.includes('assert.equal(cases.length,26)')&&speciesSource.includes('"species-a":[0,5],"species-b":[5,10],"species-c":[10,14],"species-d":[14,18],"species-e":[18,22],"species-f":[22,26]')&&speciesNegSource.includes('part===undefined||part==="species-neg"'),"all 26 species transactions and both ambiguity cases exact bounded");
for(const width of widths)assert.ok(regression.includes("          - file: "+aasimarFile+"\n            width: '"+width+"'\n            part: aasimar-light"));
assert.ok(regression.includes("      - tests/"+aasimarFile+"\n"));
assert.ok(fs.readFileSync(path.join(__dirname,aasimarFile),"utf8").includes('assert.equal(process.env.QA_SCRIBE_PART,"aasimar-light")'));
for(const width of widths)for(const [file,parts] of [[generalFile,generalParts],[generalNeg,["general-neg"]]])for(const part of parts)assert.ok(regression.includes("          - file: "+file+"\n            width: '"+width+"'\n            part: "+part));
for(const file of [generalFile,generalNeg])assert.ok(regression.includes("      - tests/"+file+"\n"));
assert.ok(fs.readFileSync(path.join(__dirname,generalFile),"utf8").includes('assert.equal(cases.length,6)')&&fs.readFileSync(path.join(__dirname,generalFile),"utf8").includes('"general-a":[0,3],"general-b":[3,6]')&&fs.readFileSync(path.join(__dirname,generalNeg),"utf8").includes('part===undefined||part==="general-neg"'));
for(const width of widths)for(const [file,parts] of [[lessonFile,lessonParts],[lessonNeg,lessonNegParts]])for(const part of parts)assert.ok(regression.includes("          - file: "+file+"\n            width: '"+width+"'\n            part: "+part));
assert.ok(fs.readFileSync(path.join(__dirname,lessonFile),"utf8").includes('assert.equal(cases.length,4)')&&fs.readFileSync(path.join(__dirname,lessonFile),"utf8").includes('"lesson-a":[0,2],"lesson-b":[2,4]')&&fs.readFileSync(path.join(__dirname,lessonNeg),"utf8").includes('assert(part===undefined||parts.includes(part))'));
for(const width of widths)for(const [file,parts] of [[loreFile,loreParts],[loreNeg,loreNegParts]])for(const part of parts)assert.ok(regression.includes("          - file: "+file+"\n            width: '"+width+"'\n            part: "+part));
assert.ok(fs.readFileSync(path.join(__dirname,loreFile),"utf8").includes('assert.equal(cases.length,4)')&&fs.readFileSync(path.join(__dirname,loreFile),"utf8").includes('"lore-a":[0,2],"lore-b":[2,4]')&&fs.readFileSync(path.join(__dirname,loreNeg),"utf8").includes('"lore-neg-a":[0,5],"lore-neg-b":[5,9],"lore-neg-c":[9,14]'));
console.log("PASS exact 112 scroll regression shards and 300s budget");
const sticky=fs.readFileSync(path.join(workflows,"qa-reference-sticky-nav.yml"),"utf8");
// The sticky workflow's slow recipe test retains both original widths and all
// seven parts. Its protected browser job must fail if either width is not green.
function stickyRecipeWiringVerdict(src){
 const m=/^  recipe-reference:\s*\n([\s\S]*?)(?=^  browser:\s*$)/m.exec(src);
 const b=/^  browser:\s*\n([\s\S]*)$/m.exec(src);
 if(!m||!b)return false;
 const recipe=m[1],browser=b[1];
 return /^\s+width: \['320', '1440'\]\s*$/m.test(recipe)&&
  /^\s+fail-fast: false\s*$/m.test(recipe)&&
  recipe.includes("QA_RECIPE_WIDTH: $"+ "{{ matrix.width }}")&&
  !recipe.includes("QA_RECIPE_PART:")&&
  (recipe.match(/run: node tests\/qa-srd-recipe-reference\.cjs/g)||[]).length===1&&
  !/^[ \t]*(if|continue-on-error):/m.test(recipe)&&
  /^\s+needs: recipe-reference\s*$/m.test(browser)&&
  browser.includes("if: $"+ "{{ always() }}")&&
  browser.includes("RECIPE_REFERENCE_RESULT: $"+ "{{ needs.recipe-reference.result }}")&&
  browser.includes('run: test "$RECIPE_REFERENCE_RESULT" = success')&&
  !browser.includes("node tests/qa-srd-recipe-reference.cjs")&&
  ["qa-reference-sticky-nav.js","qa-feat-purpose-navigation.js","qa-feat-house-edition-separation.js","qa-house-feat-ability-multiselect-import.js","qa-feat-expansion-browser.cjs","qa-feat-identity-75.js","qa-house-rules-p0.cjs --browser","qa-shared-spell-dice.cjs","qa-house-rules-combat.cjs --deck-browser"].every(n=>browser.includes("node tests/"+n));
}
assert.equal(stickyRecipeWiringVerdict(sticky),true,"both exact original recipe widths must run, all parts, and protected browser job must check aggregate success");
for(const bad of [
 sticky.replace("width: ['320', '1440']","width: ['320']"),
 sticky.replace("width: ['320', '1440']","width: ['320', '320']"),
 sticky.replace("fail-fast: false","fail-fast: true"),
 sticky.replace("QA_RECIPE_WIDTH: $"+ "{{ matrix.width }}","QA_RECIPE_WIDTH: 320"),
 sticky.replace("QA_RECIPE_WIDTH: $"+ "{{ matrix.width }}","QA_RECIPE_WIDTH: $"+ "{{ matrix.width }}\n          QA_RECIPE_PART: core"),
 sticky.replace("needs: recipe-reference","needs: other"),
 sticky.replace("if: $"+ "{{ always() }}","if: $"+ "{{ success() }}"),
 sticky.replace('run: test "$RECIPE_REFERENCE_RESULT" = success','run: echo success'),
 sticky.replace("node tests/qa-feat-expansion-browser.cjs","echo skipped")
]){assert.notEqual(bad,sticky);assert.equal(stickyRecipeWiringVerdict(bad),false);}
const recipeSource=fs.readFileSync(path.join(__dirname,"qa-srd-recipe-reference.cjs"),"utf8");
assert.ok(recipeSource.includes("widthArg===undefined?[320,1440]:[Number(widthArg)]"));
assert.ok(recipeSource.includes("partArg===undefined||partArg===name"));
console.log("PASS exact sticky recipe coverage, both widths/all parts and fail-closed protected browser job");
