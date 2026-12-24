"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const file=path.resolve(__dirname,"../.github/workflows/pages.yml");
const text=fs.readFileSync(file,"utf8");
function verdict(src){
 const names=["Verify Pages artifact handoff guard","Upload site",
  "Wait for exact Pages artifact visibility","Deploy",
  "Live UAT - 2024 Darkvision tooltip and preview 150ft parity"];
 const positions=names.map(n=>src.indexOf("      - name: "+n));
 if(positions.some(n=>n<0))return false;
 if(!positions.every((n,i)=>i===0||n>positions[i-1]))return false;
 const upload=src.slice(positions[1],positions[2]);
 const gate=src.slice(positions[2],positions[3]);
 const deploy=src.slice(positions[3],positions[4]);
 return (
  /^\s+actions: read\s*$/m.test(src)&&
  gate.includes("GH_TOKEN: ${{ github.token }}")&&
  gate.includes("GITHUB_REPOSITORY")&&gate.includes("GITHUB_RUN_ID")&&
  src.includes("PAGES_ARTIFACT_NAME: github-pages-${{ github.run_attempt }}")&&
  upload.includes("name: ${{ env.PAGES_ARTIFACT_NAME }}")&&
  deploy.includes("artifact_name: ${{ env.PAGES_ARTIFACT_NAME }}")&&
  gate.includes("artifacts?name=${PAGES_ARTIFACT_NAME}")&&
  gate.includes('jq --arg name "$PAGES_ARTIFACT_NAME"')&&
  gate.includes(".name == $name and .expired == false")&&
  gate.includes("$(seq 1 12)")&&gate.includes('if [ "${count}" = "1" ]')&&
  gate.includes("sleep 5")&&gate.includes("exit 1")&&
  src.includes("uses: actions/upload-pages-artifact@v3")&&
  src.includes("uses: actions/deploy-pages@v4")
 );
}
assert.equal(verdict(text),true,"exact Pages handoff guard required");
const bad=[
 text.replace(/^  actions: read\r?\n/m,""),
 text.replace("      - name: Wait for exact Pages artifact visibility","      - name: Skipped asset preflight"),
 text.replace("GITHUB_RUN_ID","GITHUB_RUN_ATTEMPT"),
 text.replace('if [ "${count}" = "1" ]','if [ "${count}" -ge 1 ]'),
 text.replace("github-pages-${{ github.run_attempt }}","github-pages"),
 text.replace("name: ${{ env.PAGES_ARTIFACT_NAME }}","name: github-pages"),
 text.replace("artifact_name: ${{ env.PAGES_ARTIFACT_NAME }}","artifact_name: github-pages"),
 text.replace("artifacts?name=${PAGES_ARTIFACT_NAME}","artifacts?name=github-pages"),
 text.replace("      - name: Deploy","      - name: Premature deploy")
];
bad.forEach((variant,i)=>assert.equal(verdict(variant),false,"negative preflight control "+i));
console.log("PASS Pages artifact producer: exact run/attempt visibility, unique artifact & bounded fail-closed 1+9 negative");

// 部署閘門串接（browser 組）：此步驟在 Prepare artifact 之前、Playwright 與
// 127.0.0.1:18766 伺服器已備妥；新瀏覽器 QA 由此串接，清單見
// tests/qa-release-gate-chain.cjs。本機執行需先起 18766 伺服器（或設 QA_BASE）。
const chain=require("./qa-release-gate-chain.cjs");
if (process.argv[2] === "--matrix-verified" && process.argv.length === 3) {
  const matrix=fs.readFileSync(path.resolve(__dirname,"../.github/workflows/qa-release-browser-matrix.yml"),"utf8");
  assert.equal(chain.matrixWiringVerdict(text,matrix),true,"exact release matrix dependency required");
  chain.assertMatrixResult(process.env);
  require("./qa-release-gate-shards.cjs");
  console.log("PASS all same-run release matrix shards succeeded before artifact preparation");
} else {
  if (process.argv.length !== 2) throw new Error("unknown handoff guard argument");
  chain.runGroup("browser");
}
