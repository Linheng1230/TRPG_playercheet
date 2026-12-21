// DND-TABLE gate: chat / visibility-scoped dice / loot assignment must stay
// server-filtered, and the shipped cloud-vault bundle must contain the table UI.
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert");
const root = path.resolve(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");

const backend = read("cloud-free/convex/table.ts");
assert(backend.includes('m.visibility === "public" || m.authorId === uid'), "secret/gm messages must be filtered server-side");
assert(backend.includes('m.visibility === "gm" && campaign.ownerId === uid'), "gm-visibility must reach only the owner");
assert(backend.includes("assertDiceRollConsistent"), "dice totals must be validated against faces server-side");
assert((backend.match(/GM_ONLY/g) || []).length >= 3, "loot add/assign/remove must stay GM-only");
assert(backend.includes("NOT_MEMBER"), "non-members must be rejected");

const schema = read("cloud-free/convex/schema.ts");
assert(schema.includes("campaignMessages") && schema.includes("campaignLoot"), "table schema tables missing");
assert(schema.includes("by_campaign_visibility") && schema.includes("by_campaign_author"),
  "visibility/author stream indexes missing (secret flood would eat the history window)");
assert(backend.includes('stream("by_campaign_visibility"') && backend.includes('stream("by_campaign_author"'),
  "listMessages must fetch visibility streams separately, not filter after take(200)");

const ui = read("cloud-free/src/campaign-table.tsx");
for (const label of ["公開", "私密", "秘密", "團隊戰利品", "跑團桌尚未啟用",
  "目前離線", "草稿保留在本頁", "戰利品備註", "最多顯示最近 200 則你可見的訊息"])
  assert(ui.includes(label), `table UI missing: ${label}`);

const main = read("cloud-free/src/main.tsx");
for (const label of ["進入跑團桌", "dm-table-layout", "dm-table-mobile-nav", "最後更新", "已同步至最新雲端修訂"])
  assert(main.includes(label), `campaign hub missing: ${label}`);

const bundleDir = path.join(root, "cloud-vault", "assets");
const bundle = fs.readdirSync(bundleDir).filter((f) => f.endsWith(".js"))
  .map((f) => fs.readFileSync(path.join(bundleDir, f), "utf8")).join("\n");
for (const label of ["進入跑團桌", "團隊戰利品", "只有你自己（暗骰）", "目前離線", "戰利品備註"])
  assert(bundle.includes(label), `shipped cloud-vault bundle missing table UI: ${label} (rebuild cloud-vault)`);

console.log("PASS qa-campaign-table-5r: server-filtered visibility, GM loot, shipped table UI");
