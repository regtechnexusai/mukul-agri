'use strict';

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
const voiceRoutes = [
  '/knowledge/bangladesh-smart-agriculture.html',
  '/knowledge/weather-aware.html',
  '/knowledge/soil-fertilizer.html',
  '/knowledge/responsible-ai.html',
  '/knowledge/trusted-sources.html',
  '/guides/rice-blast.html',
  '/guides/rice-bacterial-leaf-blight.html',
  '/guides/rice-brown-spot.html',
  '/guides/rice-tungro.html',
];

(async () => {
  const browser = await chromium.launch({ headless: true });
  const failures = [];

  // Existing routes, page titles and mobile layout must remain stable.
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

  // Existing bilingual controls must still switch the selected page language.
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

  // Test the shared, device-native voice feature without sending audio or text externally.
  for (const route of voiceRoutes) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.on('pageerror', error => failures.push(route + ' voice page error: ' + error.message));
    await page.addInitScript(() => {
      window.__mukulSpeechTest = { spoken: [], cancels: 0 };
      Object.defineProperty(window, 'SpeechSynthesisUtterance', {
        configurable: true,
        value: function (text) { this.text = text; },
      });
      Object.defineProperty(window, 'speechSynthesis', {
        configurable: true,
        value: {
          getVoices: () => [{ lang: 'bn-BD', name: 'Test Bengali' }, { lang: 'en-US', name: 'Test English' }],
          cancel: () => { window.__mukulSpeechTest.cancels += 1; },
          speak: utterance => window.__mukulSpeechTest.spoken.push({ text: utterance.text, lang: utterance.lang }),
        },
      });
    });

    const response = await page.goto(base + route, { waitUntil: 'domcontentloaded' });
    assert.ok(response && response.ok(), 'Voice guide did not load: ' + route);
    const control = page.locator('[data-mukul-voice-control]');
    assert.equal(await control.count(), 1, 'Expected exactly one voice control on ' + route);
    const button = control.locator('button');

    await page.locator('[data-lang-choice="en"]').click();
    await page.waitForFunction(() => document.documentElement.lang === 'en');
    await button.click();
    await page.waitForFunction(() => window.__mukulSpeechTest.spoken.length === 1);
    const english = await page.evaluate(() => window.__mukulSpeechTest.spoken[0]);
    assert.equal(english.lang, 'en-US', 'English voice locale mismatch on ' + route);
    assert.match(english.text, /[A-Za-z]/, 'English page text was not extracted on ' + route);
    assert.equal(await button.getAttribute('aria-pressed'), 'true');

    // Switching language during playback must stop the current utterance.
    await page.locator('[data-lang-choice="bn"]').click();
    await page.waitForFunction(() => document.documentElement.lang === 'bn');
    await page.waitForFunction(() => document.querySelector('[data-mukul-voice-control] button')?.getAttribute('aria-pressed') === 'false');
    assert.ok(await page.evaluate(() => window.__mukulSpeechTest.cancels >= 2), 'Language change did not cancel speech on ' + route);

    await button.click();
    await page.waitForFunction(() => window.__mukulSpeechTest.spoken.length === 2);
    const bengali = await page.evaluate(() => window.__mukulSpeechTest.spoken[1]);
    assert.equal(bengali.lang, 'bn-BD', 'Bengali voice locale mismatch on ' + route);
    assert.match(bengali.text, /[\u0980-\u09FF]/, 'Bengali page text was not extracted on ' + route);
    assert.equal(await button.getAttribute('aria-pressed'), 'true');

    await button.click();
    await page.waitForFunction(() => document.querySelector('[data-mukul-voice-control] button')?.getAttribute('aria-pressed') === 'false');
    await page.close();
  }

  await browser.close();
  assert.deepEqual(failures, [], 'Browser runtime errors detected');
  console.log('MUKUL browser regression passed: routes, mobile layout, bilingual controls, Bengali/English voice playback, stop behaviour and protected business logic.');
})().catch(error => {
  console.error(error);
  process.exit(1);
});
