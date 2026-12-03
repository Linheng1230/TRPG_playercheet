const assert = require('node:assert/strict');
const core = require('../assets/shared-dice-core.js');
let checks = 0;
function check(formula, values, total) {
  let i = 0;
  const r = core.roll(formula, {rng: sides => {
    assert.ok(i < values.length, "unexpected extra RNG call: " + formula);
    return values[i++];
  }});
  assert.equal(r.total, total, formula);
  assert.equal(i, values.length, formula);
  assert.ok(r.detail.length, formula);
  checks++;
}
check('1d20+5', [12], 17);
check('2d20kh1+3', [4,17], 20);
check('2d20kl1-1', [4,17], 3);
check('9d6', [1,2,3,4,5,6,1,2,3], 27);
check('2d6+1d8+3', [2,4,8], 17);
check('4d6dl1', [1,4,5,6], 15);
check('2*(1d4+2)', [3], 10);
check('2d6r1', [1,4,5], 9);
check('1d6x6', [6,2], 8);
check('3d6cs>=4', [2,4,6], 2);
for (const s of ['', '2d', '<script>', '1001d6','1d0','1d1000001','(999*999)d6','1/0','1d6'+ ' '.repeat(257)]) {
  assert.throws(() => core.roll(s,{rng:()=>1}), undefined, s);
  checks++;
}
assert.throws(()=>core.roll('1d6',{rng:()=>7})); checks++;
assert.equal(core.roll('1d4',{rng:()=>4}).total,4); checks++;
const native={dice:{}};const ns=[4,17];
core.installNative(native,{Parser:{_decimalSeparator:"."},SortUtil:{ascSortProp:(p,a,b)=>a[p]-b[p]},JqueryUtil:{doToast:()=>{}},RollerUtil:{randomise:()=>ns.shift()}});
const nativeMeta={};assert.equal(native.dice.lang.getTree3("2d20kh1+3",false).tree.evl(nativeMeta),20);checks++;
assert.equal(nativeMeta.text.join(""),core.roll("2d20kh1+3",{rng:(()=>{let a=[4,17];return()=>a.shift()})()}).detail);checks++;
console.log(JSON.stringify({checks,pass:true,version:core.version}));
