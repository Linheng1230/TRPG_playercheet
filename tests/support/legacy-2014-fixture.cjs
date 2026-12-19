"use strict";

// Reopen a minimal legacy draft without exposing a public creation switch.
// Input is regular v10 character data, with no synthetic permissions or routes.
async function restoreLegacyDraft(page) {
 return page.evaluate(()=>{
  const archive={...serialize(),id:"qa-archived-2014",v:10,ruleset:"2014",cls:null,
   sp:null,bg:null,method:"array",level:1,meta:{name:"2014 archived QA draft"}};
  delete archive.houseP0;delete archive.dlcId;delete archive.wowClassId;delete archive.wowSpecializationId;delete archive.wowProvider;
  archive.spChoices={};archive.hpRolls={};archive.hpRollsByClass={};
  localStorage.setItem(SK.char(archive.id),JSON.stringify(archive));
  loadChar(archive.id);
  if(S.ruleset!=="2014"||S.id!==archive.id)throw Error("Archived draft did not restore");
  return archive.id;
 });
}
module.exports={restoreLegacyDraft};

// Historical creator checks exercise the documented reversible setting only in
// their isolated loopback contexts. Public-entry tests use the untouched page.
async function enableArchivedCreatorFixture(context) {
 await context.route(url=>url.hostname==="127.0.0.1"&&url.pathname.endsWith("/index.html"),async route=>{
  const response=await route.fetch(),html=await response.text();
  const archived="const legacy2014PublicCreation5R=false;";
  if(!html.includes(archived))throw Error("Expected the public 2014 archive gate in the fixture");
  await route.fulfill({response,body:html.replace(archived,"const legacy2014PublicCreation5R=true;")});
 });
}
module.exports.enableArchivedCreatorFixture=enableArchivedCreatorFixture;
