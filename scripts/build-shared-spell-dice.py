from pathlib import Path
import re,json,hashlib,sys
root=Path(sys.argv[1])
out=Path(__file__).resolve().parents[1]
pins={'2024':('spells-xphb.json','e8c004dc63d1c8117e5616e4cd8144df0fd642e7d57bd2dfefd312127ba62ae9'),'2014':('spells-phb.json','2a64ed2cd91a7ea299ccca12eeba6e1ee903789ee6629222ee87e453edc03d8e')}
legacy=json.loads((out/'assets/data/spells-phb-2014.json').read_text(encoding='utf8'))['spell']
names={r.get('ENG_name'):r['name'] for r in legacy if r.get('ENG_name')}
def tag(entry,kind):
 return [x.split('|')[0].replace(' ','') for x in re.findall(r'\{@'+kind+r' ([^}]+)\}',json.dumps(entry,ensure_ascii=False))]
def formula(x): return bool(re.fullmatch(r'\d+d\d+(?:[+-]\d+)?',x or ''))
def scaled(entry,kind):
 return re.findall(r'\{@'+kind+r' ([^}]+)\}',json.dumps(entry,ensure_ascii=False))
data={}
for ed,(filename,pin) in pins.items():
 raw=(root/filename).read_bytes();assert hashlib.sha256(raw).hexdigest()==pin
 spells=json.loads(raw.decode('utf-8-sig'))['spell']; rows={}
 for sp in spells:
  name=sp['name'];key=name if ed=='2024' else names.get(name)
  if not key:continue
  lv=sp['level'];body=sp.get('entries',[]);higher=sp.get('entriesHigherLevel',[])
  damage=list(dict.fromkeys(tag(body,'damage')))
  healing=name in {'Cure Wounds','Healing Word','Mass Cure Wounds','Mass Healing Word'}
  opts=[]
  # Source tags identify components, not arbitrary prose or complete spell resolution.
  if healing and not damage:
   d=list(dict.fromkeys(tag(body,'dice')))
   if len(d)==1 and formula(d[0]):opts=[{'base':d[0],'kind':'heal','ability':True}]
  elif lv==0 and sp.get('scalingLevelDice') and damage:
   scales=sp['scalingLevelDice'];scales=scales if isinstance(scales,list) else [scales]
   for i,scale in enumerate(scales):
    vals=scale.get('scaling',{})
    if '1' not in vals or not all(formula(v) for v in vals.values()):continue
    opts.append({'base':vals['1'],'kind':'damage','scale':vals,'label':'wounded' if name=='Toll the Dead' and i==1 else 'normal' if name=='Toll the Dead' else ''})
  elif len(damage)==1 and formula(damage[0]):
   opts=[{'base':damage[0],'kind':'damage'}]
  elif name=='Witch Bolt' and len(damage)>=1:
   # Legacy initial/follow-up use the same die and are already handled as one component.
   opts=[{'base':damage[0],'kind':'damage','label':'initial'}]
   if len(damage)>1:opts.append({'base':damage[1],'kind':'damage','label':'followup'})
  # Additional damage components are intentionally not aggregated: choose from actual rule text.
  if not opts:continue
  for o in opts:
   if lv>0:
    for rawtag in scaled(higher,'scaledice' if o['kind']=='heal' else 'scaledamage'):
     parts=[p.replace(' ','') for p in rawtag.split('|')]
     if len(parts)>=3 and parts[0]==o['base'] and parts[1]==str(lv)+'-9' and re.fullmatch(r'\d+d\d+',parts[2]):
      if o.get('label')!='followup':o['up']=parts[2]
   if name in {'Magic Missile','Scorching Ray','Eldritch Blast'}:o['label']='perRay' if name!='Magic Missile' else 'perDart'
  # Avoid applying one casting profile to species/feat spells without identified source.
  rows[key]={'level':lv,'attack':bool(sp.get('spellAttack')),'parts':opts}
 data[ed]=rows
target=out/'assets/data/shared-spell-dice-5r.js'
target.write_text('/* Mechanical tag projection from pinned PHB/XPHB native sources, not a second rules database. */\nglobalThis.SharedSpellDiceData5R='+json.dumps(data,ensure_ascii=True,separators=(',',':'))+';\n',encoding='utf8',newline='\n')
print(json.dumps({k:len(v) for k,v in data.items()}),hashlib.sha256(target.read_bytes()).hexdigest())
