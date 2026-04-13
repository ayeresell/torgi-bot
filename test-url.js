const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('https://uslugi.mosreg.ru/services/23193', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(3000);
  console.log("URL after 3 seconds:", page.url());
  const title = await page.title();
  console.log("Page title:", title);
  await browser.close();
})();
