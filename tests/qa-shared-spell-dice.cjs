const assert=require('node:assert/strict');
require('../assets/data/shared-spell-dice-5r.js');
const {options}=require('../assets/shared-spell-dice-5r.js');
const spell=(eng,lv,n=eng)=>({eng,lv,n});
const p={abilityMod:3,attack:5};
let n=0;
function check(ed,sp,lv,ranks,expected,profile=p){const actual=options(ed,sp,lv,ranks,profile).map(x=>x.expression);assert.deepEqual(actual,expected);n++;}
for(const [lv,d] of [[1,1],[5,2],[11,3],[17,4],[20,4]])check('2024',spell('Fire Bolt',0),lv,[],['1d20+5',d+'d10']);
check('2024',spell('Fireball',3),5,[3,4,5],['8d6','9d6','10d6']);
check('2024',spell('Cure Wounds',1),5,[1,2,3],['2d8+3','4d8+3','6d8+3']);
check('2024',spell('Healing Word',1),5,[1,2],['2d4+3','4d4+3']);
check('2024',spell('Toll the Dead',0),11,[],['3d8','3d12']);
check('2024',spell('Witch Bolt',1),5,[2],['1d20+5','2d12','3d12','1d12']);
check('2024',spell('Magic Missile',1),5,[3],['1d4+1']);
check('2024',spell('Eldritch Blast',0),17,[],['1d20+5','1d10']);
check('2024',spell('Ice Knife',1),5,[2],[]);
check('2024',spell('Cure Wounds',1),5,[2],[],null);
check('2024',spell('Fire Bolt',0),5,[],['2d10'],null);
console.log(JSON.stringify({checks:n,pass:true,coverage:Object.fromEntries(Object.entries(globalThis.SharedSpellDiceData5R).map(([k,v])=>[k,Object.keys(v).length]))}));
