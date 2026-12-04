"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {createHash} = require("node:crypto");
const digest = bytes => createHash("sha256").update(bytes).digest("hex");
const files = ["site-version.json", "index.html", "assets/final-sheet-ux-5r.css"];

function verify(expected, actual, sha) {
  assert.match(sha, /^[a-f0-9]{40}$/);
  assert.equal(JSON.parse(actual[0]).sha, sha, "published version");
  assert.ok(actual[1].includes('<meta name="dnd5r-build-version" content="' + sha + '">'), "HTML build");
  files.forEach((file, i) => {
    assert.ok(expected[i].length, file);
    assert.equal(digest(actual[i]), digest(expected[i]), file);
  });
}

async function run() {
  if (process.argv[2] === "--self-test") {
    const sha = "a".repeat(40);
    const pkg = [JSON.stringify({sha}), '<meta name="dnd5r-build-version" content="'+sha+'"><script src="bridge.js"></script>', "body{}"].map(x => Buffer.from(x));
    verify(pkg, pkg, sha);
    for (const [i, value] of [[0, '{"sha":"old"}'], [1, '<meta name="dnd5r-build-version" content="'+sha+'">'], [2, "body{color:red}"]]) {
      const changed = pkg.slice();
      changed[i] = Buffer.from(value);
      assert.throws(() => verify(pkg, changed, sha), assert.AssertionError);
    }
    assert.throws(() => verify(pkg, pkg, "b".repeat(40)), assert.AssertionError);
    return console.log("PASS release parity and negative controls");
  }
  const sha = process.env.GITHUB_SHA;
  const base = new URL(process.env.QA_BASE.replace(/\/?$/, "/"));
  const expected = files.map(file => fs.readFileSync(path.join(process.argv[2], file)));
  verify(expected, expected, sha);
  assert.equal(digest(expected[2]), digest(fs.readFileSync(files[2])), "source stylesheet");
  for (let attempt = 1; attempt <= 30; attempt++) {
    try {
      const actual = await Promise.all(files.map(async file => {
        const url = new URL(file, base);
        url.searchParams.set("uat_build", sha + "-" + attempt);
        const response = await fetch(url, {cache:"no-store", signal:AbortSignal.timeout(15000)});
        assert.equal(response.status, 200, file);
        return Buffer.from(await response.arrayBuffer());
      }));
      verify(expected, actual, sha);
      return console.log("PASS published package", sha, files.map((file,i) => [file,digest(actual[i])]));
    } catch (error) {
      if (attempt === 30) throw error;
      console.warn(attempt, error.message);
      await new Promise(resolve => setTimeout(resolve, 10000));
    }
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
