from pathlib import Path
import re,json,hashlib
p=Path('index.html');s=p.read_text().replace('!((S.play?.conditions2024||[]).some?.(x=>(x?.name||x)==="失能"))','!["incapacitated","paralyzed","petrified","stunned","unconscious"].some(k=>S.play?.conditions2024?.[k])')
# recovery check both class and state
s=s.replace('if(bladeSong()&&S.play.bladesong2024.useInt!==false&&prof){','if(bladeSong()&&S.play.bladesong2024.useInt!==false&&prof&&!/雙手/.test(w[3])){')
# hide two handed form while song is active rather than falsely applying it
s=s.replace('vers:vers?`${vers}${ab?fmt(ab):""} ${type}(雙手)`:null,','vers:vers&&!bladeSong()?`${vers}${ab?fmt(ab):""} ${type}(雙手)`:null,')
s=s.replace('function bladeSong(){','window.BladesingerFocus5R=(state)=>state===S&&bladeActive()?S.gear?.weapons?.find(n=>{const w=WEAPONS.find(x=>x[1]===n);return w&&w[0].includes("近戰")&&weaponProf(w)}):null;\nfunction bladeSong(){')
# no manual reset if already invalid
s=s.replace('if(bladeActive(6))h+=\'<p>額外攻擊：攻擊動作可進行兩次攻擊；可使用一個動作戲法代替一次攻擊。</p>\';','if(bladeActive(6))h+=\'<p>額外攻擊：攻擊動作可進行兩次攻擊；可使用一個動作戲法代替一次攻擊。</p>\';')
# explicit pending manual rules are clearly identified, not claimed auto
s=s.replace('AC、速度與專注已列出','AC、速度已計算；專注加值見下方')
p.write_text(s)
f=Path('assets/spell-material-5r.js');x=f.read_text().replace('return rule.slice(1).find(label=>heldFocus(gear,label))||null;','return rule.slice(1).find(label=>heldFocus(gear,label))||(cls==="法師"&&typeof window!=="undefined"&&window.BladesingerFocus5R?.(state)?window.BladesingerFocus5R(state)+"（戰歌訓練）":null);');f.write_text(x)
f=Path('assets/play-action-deck-adapter-5r.js');x=f.read_text().replace('grantedSpells2024().forEach(x=>add(x,x.src||"特性授予"));','grantedSpells2024().forEach(x=>add(x,x.src||"特性授予",String(x.src||"").includes("恐怖信誓")?profileFor("恐怖信誓"):null));');x=x.replace('const w=weaponLine(n);if(!w)return null;','const w=weaponLine(n);if(!w||typeof bladeSong==="function"&&bladeSong()&&/雙手/.test(w.w[3]))return null;');f.write_text(x)
f=Path('scripts/build-academy-catalog-2024.js');x=f.read_text().replace('entry.subs.length!==4','entry.subs.filter(s=>!s.expansion2024).length!==4').replace('entry.subs.map(s=>({n:s.n}))','entry.subs.filter(s=>!s.expansion2024).map(s=>({n:s.n}))');f.write_text(x)
p=Path('index.html');x=p.read_text()
for f in ['assets/spell-material-5r.js','assets/play-action-deck-adapter-5r.js']:
 h=hashlib.sha256(Path(f).read_bytes()).hexdigest()[:16];x=re.sub(re.escape(f)+r'\?v=[^"]+',f+'?v='+h,x)
p.write_text(x)
