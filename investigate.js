const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  console.log('Перехожу на страницу...');
  await page.goto('https://uslugi.mosreg.ru/services/23193', { waitUntil: 'networkidle' });
  
  console.log('--- Структура селектов ---');
  const selectStructure = await page.evaluate(() => {
    const selects = Array.from(document.querySelectorAll('.base-select, [class*="select"]'));
    return selects.map(s => ({
      className: s.className,
      text: s.innerText,
      html: s.outerHTML.substring(0, 500)
    }));
  });
  console.log(JSON.stringify(selectStructure, null, 2));

  console.log('Открываю первый селект...');
  await page.click('.base-select, .base-select__placeholder');
  await page.waitForTimeout(2000);

  console.log('--- Список опций в DOM ---');
  const options = await page.evaluate(() => {
    const items = Array.from(document.querySelectorAll('[role="option"], .base-select__item, li, [class*="item"]'));
    return items.map(i => ({
      tagName: i.tagName,
      role: i.getAttribute('role'),
      className: i.className,
      text: i.innerText.trim()
    })).filter(i => i.text.length > 5);
  });
  console.log(JSON.stringify(options, null, 2));

  await browser.close();
})();
