---
name: verify-trpg-creator
description: Use when auditing or releasing the D&D 5R character creator, maintaining its whole-site verification map, checking for coverage drift, or evaluating whether a fix actually works from the player's entry point.
---

# TRPG 5R 創角站驗收

Scope: existing 2024/5R experience, all 12 user-facing areas in `feature-map.json`. Preserve existing rule modes and data; do not initiate 2014, artificer, 5Rtool, unrelated WoW or paid infrastructure work. Read `PROJECT_RULES.md` for source, license, ownership and safety requirements. Do not treat a passing synthetic test as real player acceptance.

## Start with actual evidence

1. Verify repository/owner, exact main/PR head and current deployed SHA. Work in an isolated checkout; never overwrite other work. Scope the changed features and their consumers using the map, including creation, level-up, runtime, save, export, and cloud where applicable.
2. From repo root: `node .agents/skills/verify-trpg-creator/scripts/audit.cjs inventory`. This discovers actual test files, release-chain entries, workflow references, policy references and unmapped tests; **inventory is not functional coverage**. An unmapped test is unclassified, not necessarily untested. Follow full workflow execution evidence, not a textual reference.
3. `node .agents/skills/verify-trpg-creator/scripts/audit.cjs self-test` verifies failures for missing tests, duplicate areas and missing external acceptance gates. `node .agents/skills/verify-trpg-creator/scripts/audit.cjs smoke` runs representative existing Node tests; report PASS/FAIL/SKIP separately. These are deliberately not a replacement for existing full release gates.

## Functional verification

Use existing `tests/qa-*` and `cloud-free` tests, not a second rules engine. For browser cases use the same pinned Playwright/Chromium, fonts, cloud dependencies and PDF verifier setup as `.github/workflows/qa-release-browser-matrix.yml`. If prerequisites cannot be installed, record the specific blocker and use actual CI for the same revision in its supported environment; never fake a local test or sign in to a player's account. Serve the isolated checkout using `python3 -m http.server 18766 --bind 127.0.0.1`; set `QA_BASE=http://127.0.0.1:18766` and the existing test's supported `QA_URL`/browser environment as documented by that test. Use only synthetic character, browser profile, local storage, mock backend or explicitly authorized test deployment. Stop only the HTTP process started for this audit, clean only isolated fixtures and artifacts.

Drive key journeys from `home.html` → genuine 2024 creation → final sheet → **same character** first roll; include 320/390/1440 viewports, incomplete choices blocked, mobile overflow/readability and keyboard interaction, resources/rest/undo, PDF raster/text and JSON roundtrip. Check cloud local mock/CAS and distinct identities, but real account and independent device validation remain separately outstanding until authorized and observed. Test campaign/GM rights and crafting with isolated simulated data; no live order, character, campaign or payment writes. Check canonical rule and localization sources; unresolved source cannot be marked correct. Check public site SHA plus byte equality of relevant files from the exact standard package (`GITHUB_SHA=$(git rev-parse HEAD) node scripts/prepare-pages-site.cjs /tmp/trpg-verify/site-package`). Verify full PR CI, browser matrix and original deployment gate, then published signed-out interaction; no merge/production action without the previously authorized release workflow.

Use `tests/qa-release-gate-chain.cjs` as the **only** current chain list and `tests/qa-release-gate-shards.cjs` to verify its wiring. `node tests/qa-release-gate-chain.cjs node` and the four real browser shards are the existing release paths. Never remove, weaken or declare a gate successful based on this smoke suite. Historical counts in logs are not current counts.

## Maintain (maintain-verification-skill / no-prose)

On each new revision run `audit.cjs maintain <previous-verified-commit-SHA>`, compare its JSON with the last verified inventory, and inspect new/changed UI entries, source files, tests, and CI status. Extend the map and representative tests when a feature is added; check actual assertions, not filenames. Run affected original tests and real journey after changes; for uncovered areas add a RED→GREEN regression using existing harness. Report remaining manual/external gates, skipped checks and exact scope. Only consolidate duplicated prose when the original rule is already enforced equivalently; leave judgment, permission, licensing, source and operational constraints intact. Do not edit D&D rule text to save tokens.

Each report: exact revision; affected areas; test execution results and artifact/runtime/public evidence; missing test/source/UT exclusions; confirmed defects sorted by severity, reproduction, expected/actual, owner; next action. End with clean, changed, or blocked. Never equate inventory, CI synthetic acceptance, verified published bytes and real player UAT.
