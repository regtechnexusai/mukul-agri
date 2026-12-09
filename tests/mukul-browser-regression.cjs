'use strict';
// Baseline suite: execute against the unchanged main branch before product enhancements.

const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const base = 'http://127.0.0.1:4173';
const routes = [
  '/',
  '/knowledge/',
  '/knowledge/bangladesh-smart-agriculture.html',
  '/knowledge/weather-aware.html',
  '/knowledge/soil-fertilizer.html',
  '/knowledge/responsible-ai.html',
  '/knowledge/trusted-sources.html',
  '/guides/',
  '/guides/rice-blast.html',
  '/guides/rice-bacterial-leaf-blight.html',
  '/guides/rice-brown-spot.html',
  '/guides/rice-tungro.html',
  '/phase-2-lab/',
  '/phase-2-lab/weather-intelligence.html',
  '/farm-records/',
  '/ecosystem/marketplace.html',
];

(async () => {
  const browser = await chromium.launch({ headless: true });
  const failures = [];

  for (const route of routes) {
    const page = await browser.newPage({ viewport: { width: 1365, height: 900 } });
    page.on('pageerror', error => failures.push(route + ' page error: ' + error.message));

    const response = await page.goto(base + route, { waitUntil: 'domcontentloaded' });
    assert.ok(response && response.ok(), 'Expected HTTP 200 for ' + route);
    assert.ok((await page.title()).trim().length > 0, 'Missing page title for ' + route);

    await page.setViewportSize({ width: 360, height: 800 });
    await page.waitForTimeout(80);
    const dimensions = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    assert.ok(
      dimensions.scrollWidth <= dimensions.clientWidth + 1,
      'Mobile horizontal overflow on ' + route + ': ' + JSON.stringify(dimensions)
    );

    await page.close();
  }

  // Verify the existing bilingual controls before any new feature is introduced.
  for (const route of ['/knowledge/', '/knowledge/bangladesh-smart-agriculture.html', '/guides/', '/guides/rice-blast.html']) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.goto(base + route, { waitUntil: 'domcontentloaded' });

    const languageButtons = page.locator('[data-lang-choice]');
    if (await languageButtons.count()) {
      await page.locator('[data-lang-choice="en"]').click();
      await page.waitForFunction(() => document.documentElement.lang === 'en');
      await page.locator('[data-lang-choice="bn"]').click();
      await page.waitForFunction(() => document.documentElement.lang === 'bn');
    } else {
      const languageSelect = page.locator('#language');
      assert.equal(await languageSelect.count(), 1, 'Missing language control on ' + route);
      await languageSelect.selectOption('en');
      await page.waitForFunction(() => document.documentElement.lang === 'en');
      await languageSelect.selectOption('bn');
      await page.waitForFunction(() => document.documentElement.lang === 'bn');
    }
    await page.close();
  }

  // Official crop-calendar shortcuts must be present once, with safe external-link attributes.
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.goto(base + '/knowledge/bangladesh-smart-agriculture.html', { waitUntil: 'domcontentloaded' });
    for (const href of ['https://www.bamis.gov.bd/en/calendar', 'https://www.barcapps.gov.bd/']) {
      const link = page.locator('a[href="' + href + '"]');
      assert.equal(await link.count(), 1, 'Expected exactly one official calendar link: ' + href);
      assert.equal(await link.getAttribute('target'), '_blank', 'External calendar link should open separately');
      assert.match(await link.getAttribute('rel') || '', /noopener/, 'External calendar link must use rel=noopener');
    }
    assert.equal(await page.locator('[data-official-crop-calendars]').count(), 1, 'Expected one official crop-calendar resource block');
    await page.locator('[data-lang-choice="bn"]').click();
    await page.waitForFunction(() => document.documentElement.lang === 'bn');
    assert.ok(await page.locator('[data-official-crop-calendars] .bn').count(), 'Missing Bengali crop-calendar guidance');
    await page.locator('[data-lang-choice="en"]').click();
    await page.waitForFunction(() => document.documentElement.lang === 'en');
    assert.ok(await page.locator('[data-official-crop-calendars] .en').count(), 'Missing English crop-calendar guidance');
    await page.close();
  }

  await browser.close();
  assert.deepEqual(failures, [], 'Browser runtime errors detected');
  console.log('MUKUL browser regression passed: route availability, page titles, mobile width, bilingual controls and unique official crop-calendar links.');
})().catch(error => {
  console.error(error);
  process.exit(1);
});
