"use strict";
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {PDFDocument,PDFTextField,PDFCheckBox,PDFRadioGroup,PDFButton,PDFName,PDFDict}=require('../assets/vendor/pdf-lib.min.js');
const root=path.join(__dirname,'..');
const vm=require('node:vm'),crypto=require('node:crypto');
const exportSrc=fs.readFileSync(path.join(root,'assets','character-sheet-export.js'),'utf8');
function blankUrl(ruleset,house=false,wow=false){
 let anchor;const ctx={window:{},S:{ruleset},expansionModeContext5R:()=>({ruleset,house,wow}),document:{body:{appendChild(){}},createElement(tag){assert.equal(tag,'a');return anchor={click(){this.clicked=true},remove(){}}}}};
 vm.runInNewContext(exportSrc,ctx);ctx.window.openBlankCharacterSheet();assert(anchor.clicked);assert.equal(anchor.target,'_blank');assert.equal(anchor.rel,'noopener noreferrer');return anchor.href;
}
assert.equal(blankUrl('2024'),'assets/character-sheets/dnd-2024-blank-teaching.pdf?v=58e6af6d4e848b34');
assert.match(blankUrl('2014'),/DnD5E-中文角色卡-2014\.pdf\?v=/);
assert.match(blankUrl('2024',true),/dnd-2024-中文角色紙\.pdf\?v=/);
assert.match(blankUrl('2024',false,true),/dnd-2024-中文角色紙\.pdf\?v=/);

(async()=>{
 const teaching=fs.readFileSync(path.join(root,'assets','character-sheets','dnd-2024-blank-teaching.pdf'));
 const teachDoc=await PDFDocument.load(teaching);
 // A print-only blank sheet must not depend on PDF text fonts or the print-dialog form setting.
 for(const page of teachDoc.getPages()){
  const resources=page.node.Resources();
  assert(!resources.has(PDFName.of('Font')),'print page must not depend on embedded or installed fonts');
  assert.equal(page.node.get(PDFName.of('Annots')),undefined,'print page must not depend on optional form annotations');
  const xobjects=resources.lookup(PDFName.of('XObject'),PDFDict);
  assert.equal(xobjects.entries().length,1,'single complete rendered page image');
  const image=teachDoc.context.lookup(xobjects.entries()[0][1]).dict;
  assert.equal(image.get(PDFName.of('Subtype')).asString(),'/Image');
  assert(image.get(PDFName.of('Width')).asNumber()>=Math.ceil(page.getWidth()*600/72));
  assert(image.get(PDFName.of('Height')).asNumber()>=Math.ceil(page.getHeight()*600/72));
 }
 assert.equal(crypto.createHash('sha256').update(teaching).digest('hex'),'58e6af6d4e848b34265b949f6e75827237184fe44c97cb311bb3ff21fdbbb734','exact visually verified print-only teaching PDF');assert.equal(teachDoc.getPageCount(),2);assert.equal(teachDoc.catalog.get(PDFName.of('AcroForm')),undefined,'printed teaching page must not contain player form values');assert.equal(teachDoc.catalog.get(PDFName.of('OpenAction')),undefined,'no active action');
 console.log('PASS 2024-only blank teaching PDF; modes and original editable templates preserved');
 for(const [file,pages,count] of [['dnd-2024-中文角色紙.pdf',2,427],['DnD5E-中文角色卡-2014.pdf',3,352]]){
  const pdf=await PDFDocument.load(fs.readFileSync(path.join(root,'assets','character-sheets',file)));assert.equal(pdf.getPageCount(),pages);
  const fields=pdf.getForm().getFields();assert.equal(fields.length,count);let labels=0;
  for(const field of fields){const name=field.getName();
   if(field instanceof PDFTextField){const value=field.getText()||'';if(name.startsWith('skill-label-')){assert(value.trim(),'static printed skill label');labels++;}else assert.equal(value,'',file+' must not contain filled character data: '+name);}
   else if(field instanceof PDFCheckBox)assert.equal(field.isChecked(),false,file+' must not contain checked player fields: '+name);
   else if(field instanceof PDFRadioGroup)assert.equal(field.getSelected(),undefined,file+' must not contain selected player fields: '+name);
   else if(field instanceof PDFButton){assert(['影像1_af_image','Faction Symbol Image','CHARACTER IMAGE'].includes(name),file+' unexpected image placeholder');assert.equal(field.acroField.dict.get(PDFName.of('V')),undefined,file+' image placeholder must be blank');}
   else assert.fail(file+' unexpected form field: '+name+' '+field.constructor.name);
  }
  assert.equal(labels,18);console.log('PASS blank editable character template',file,pages+' pages',fields.length+' fields');
 }
})().catch(e=>{console.error(e);process.exitCode=1});
