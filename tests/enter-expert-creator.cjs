'use strict';
// Fresh browser contexts must finish the same first-visit flow as a player.
module.exports = async function enterExpertCreator(page) {
  await page.locator('#firstVisitModal.open #firstVisitExpert').click();
  await page.locator('#rulesetModal.open [data-ruleset="2024"]').click();
  await page.locator('#rulesetModal.open, #firstVisitModal.open').waitFor({state:'hidden'});
};
