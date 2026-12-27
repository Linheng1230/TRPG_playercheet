"use strict";
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {PDFDocument,PDFTextField,PDFCheckBox,PDFRadioGroup,PDFButton,PDFName}=require('../assets/vendor/pdf-lib.min.js');
const root=path.join(__dirname,'..');
const vm=require('node:vm'),crypto=require('node:crypto');
const exportSrc=fs.readFileSync(path.join(root,'assets','character-sheet-export.js'),'utf8');
function blankUrl(ruleset,house=false,wow=false){
 let anchor;const ctx={window:{},S:{ruleset},expansionModeContext5R:()=>({ruleset,house,wow}),document:{body:{appendChild(){}},createElement(tag){assert.equal(tag,'a');return anchor={click(){this.clicked=true},remove(){}}}}};
 vm.runInNewContext(exportSrc,ctx);ctx.window.openBlankCharacterSheet();assert(anchor.clicked);assert.equal(anchor.target,'_blank');assert.equal(anchor.rel,'noopener noreferrer');return anchor.href;
}
assert.match(blankUrl('2024'),/dnd-2024-blank-teaching\.pdf\?v=/);
assert.match(blankUrl('2014'),/DnD5E-中文角色卡-2014\.pdf\?v=/);
assert.match(blankUrl('2024',true),/dnd-2024-中文角色紙\.pdf\?v=/);
assert.match(blankUrl('2024',false,true),/dnd-2024-中文角色紙\.pdf\?v=/);

(async()=>{
 const teaching=fs.readFileSync(path.join(root,'assets','character-sheets','dnd-2024-blank-teaching.pdf'));
 assert.equal(crypto.createHash('sha256').update(teaching).digest('hex'),'95413486cd890b712747f954e17a0d8bd9f5a8bf8a53b3a8fe57f923a154db31','exact visually verified print-only teaching PDF');
 const teachDoc=await PDFDocument.load(teaching);assert.equal(teachDoc.getPageCount(),2);assert.equal(teachDoc.catalog.get(PDFName.of('AcroForm')),undefined,'printed teaching page must not contain player form values');assert.equal(teachDoc.catalog.get(PDFName.of('OpenAction')),undefined,'no active action');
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
