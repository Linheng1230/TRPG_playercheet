Shared dice V1 / Issue 207

Native 5etools 2.28.1 source SHA256 71fc2b41d9077ebb611b362b4dbce268d332dd432b83a08e268551e3efce6a40. MIT licensed parser/AST/evaluator extraction is reproducible via scripts/build-shared-dice-core.py. Standalone wrapper adds bounded cryptographic RNG and local compatibility helpers. Do not create a competing parser.

Creator uses canonical existing numeric projections, local history scoped by character ID and edition, and does not consume resources. Critical is explicitly selected base weapon dice. Existing rule text remains authoritative for conditional effects. Native 5Rtool production parity: identical totals and text/Markdown details on ten deterministic formulas, tested in an isolated browser tab. Both sites still need the identical shared module build/runtime wiring; parity is not full integration.

The native adapter now installs the same pinned artifact (SHA256 1862bae39bf6da9d7c4a32579b7304e0e868eb75e5f506623b59823064883cf2) from the creator build. The spell projection covers 124 XPHB and 104 mapped PHB damage/healing records, with structured cantrip and simple upcast tags. Complex multi-component or unverified effects remain manual. Outstanding: both-site formal deployment, complete spell coverage and real UI verification; coordinate the index.html owner before merging. GM streaming is V2. No save schema or cloud changes.
