'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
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
  '/ecosystem/marketplace-register.html',
  '/ecosystem/workbench-v3-preview.html',
  '/ecosystem/buyer-seller.html',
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

  // Marketplace: anonymous product submission with seller-contact consent and content-review notice.
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.on('pageerror', error => failures.push('marketplace workflow page error: ' + error.message));
    let submitted = null;
    await page.route('**/v1/marketplace/listings**', async route => {
      if (route.request().method() === 'GET') {
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ listings: [] }) });
      } else if (route.request().method() === 'POST') {
        submitted = route.request().postDataJSON();
        await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ ok: true, reference: 'MKT-REGRESSION-001', status: 'pending_review' }) });
      } else {
        await route.fulfill({ status: 405, body: '' });
      }
    });
    const response = await page.goto(base + '/ecosystem/marketplace.html', { waitUntil: 'domcontentloaded' });
    assert.ok(response && response.ok(), 'Marketplace page did not load');
    assert.equal(await page.locator('#listingForm').count(), 1, 'Anonymous listing form must be available');
    assert.equal(await page.locator('#buyerPreviewForm, #sellerPreviewForm').count(), 0, 'Obsolete buyer/seller draft forms must not return');
    assert.match(await page.locator('body').innerText(), /without creating an account/i);
    assert.match(await page.locator('body').innerText(), /reviewed only for prohibited or harmful content/i);
    const form = page.locator('#listingForm');
    assert.equal(await form.locator('input[name="sellerName"]').getAttribute('required'), '');
    assert.equal(await form.locator('input[name="mobile"]').getAttribute('required'), '');
    assert.equal(await form.locator('input[name="contactConsent"]').getAttribute('required'), '',
      'Public seller-contact consent must be mandatory');
    await form.locator('input[name="title"]').fill('Regression Boro paddy');
    await form.locator('input[name="product"]').fill('Boro paddy');
    await form.locator('select[name="category"]').selectOption('grains');
    await form.locator('input[name="sellerName"]').fill('Regression Seller');
    await form.locator('input[name="mobile"]').fill('01812345678');
    await form.locator('input[name="quantity"]').fill('2');
    await form.locator('input[name="unit"]').fill('maund');
    await form.locator('input[name="priceBdt"]').fill('1250');
    await form.locator('input[name="district"]').fill('Dhaka');
    await form.locator('textarea[name="description"]').fill('Regression listing for browser test only.');
    await form.locator('input[name="contactConsent"]').check();
    await form.locator('button[type="submit"]').click();
    await page.waitForFunction(() => document.querySelector('#submitResult')?.hidden === false);
    assert.ok(submitted, 'Marketplace submission was not sent to the API');
    assert.equal(submitted.sellerName, 'Regression Seller');
    assert.equal(submitted.mobile, '01812345678');
    assert.equal(submitted.contactConsent, true);
    assert.match(await page.locator('#submitResult').innerText(), /MKT-REGRESSION-001|pending review/i);
    assert.equal(await page.locator('.preview-btn').count(), 0, 'Obsolete journey preview controls must remain absent');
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



  // Marketplace readiness pages must remain informational and must not collect data.
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.on('pageerror', error => failures.push('marketplace-register page error: ' + error.message));
    const response = await page.goto(base + '/ecosystem/marketplace-register.html', { waitUntil: 'domcontentloaded' });
    assert.ok(response && response.ok(), 'Marketplace registration page did not load');
    assert.match(await page.title(), /MUKUL Agri Market/i);
    const registerBody = await page.locator('body').innerText();
    assert.match(registerBody, /Post a product without registration/i);
    assert.match(registerBody, /No account, OTP, seller registration, subscription or payment is required/i);
    assert.match(registerBody, /content-only review/i);
    assert.match(registerBody, /does not verify seller identity or business documents/i);
    assert.equal(await page.locator('a[href="/ecosystem/marketplace.html#post"]').count(), 1,
      'Registration guidance must link to the public product submission form');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(overflow <= 1, 'Marketplace registration page has mobile horizontal overflow');
    await page.close();
  }

  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.on('pageerror', error => failures.push('buyer-seller page error: ' + error.message));
    const response = await page.goto(base + '/ecosystem/buyer-seller.html', { waitUntil: 'domcontentloaded' });
    assert.ok(response && response.ok(), 'Buyer/seller information page did not load');
    assert.match(await page.title(), /Buyer & Seller Information/i);
    const body = await page.locator('body').innerText();
    assert.match(body, /does not introduce buyers to sellers or verify counterparties/i);
    assert.match(body, /does not currently verify sellers or buyers/i);
    assert.match(body, /Do not transfer money/i);
    assert.ok(await page.locator('#verification').count() === 1, 'Counterparty verification guidance section missing');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(overflow <= 1, 'Buyer/seller guide has mobile horizontal overflow');
    await page.close();
  }

  // Workbench: private local persistence, progress, backup/restore and invalid-file rejection.
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
    page.on('pageerror', error => failures.push('workbench page error: ' + error.message));
    await page.addInitScript(() => {window.__mukulDownloadAnchorsAttached=[];const originalClick=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){window.__mukulDownloadAnchorsAttached.push(this.isConnected);return originalClick.call(this);};});
    const response = await page.goto(base + '/ecosystem/workbench.html', { waitUntil: 'domcontentloaded' });
    assert.ok(response && response.ok(), 'Workbench page did not load');
    assert.match(await page.locator('link[rel="stylesheet"][href*="shared-shell.css"]').getAttribute('href'), /v=20261228$/, 'Workbench should request the current shared shell stylesheet');
    await page.waitForLoadState('networkidle');
    await page.waitForFunction(() => {
      const link = document.querySelector('link[rel="stylesheet"][href*="shared-shell.css"]');
      return Boolean(link && link.sheet && window.matchMedia('(max-width: 1000px)').matches);
    }, { timeout: 10000 });
    const footerColumns = page.locator('.site-footer.mukul-global-footer .footer-grid > .footer-col');
    const assertFooterColumns = async (width, height, expectedColumns) => {
      await page.setViewportSize({ width, height });
      const positions = await footerColumns.evaluateAll(items => items.map(el => Math.round(el.getBoundingClientRect().left)));
      const renderedColumns = new Set(positions).size;
      assert.equal(renderedColumns, expectedColumns, `Footer content should render in ${expectedColumns} column(s) at ${width}px`);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(overflow <= 1, 'Workbench footer should not cause horizontal page overflow');
    };
    await assertFooterColumns(390, 844, 1);
    await assertFooterColumns(700, 900, 1);
    await page.setViewportSize({ width: 390, height: 844 });
    assert.equal(await page.locator('.module .item > input[type="checkbox"]').count(), 25, 'Expected 25 readiness checks');
    assert.equal(await page.locator('.module').count(), 5, 'Expected five readiness modules');
    assert.equal(await page.locator('.progress').getAttribute('aria-valuetext'), '0 of 25 applicable checks evidenced', 'Initial progress announcement should be zero');
    assert.equal(await page.locator('.na-row').count(), 25, 'Every readiness check should offer an N/A option');
    assert.equal(await page.locator('.na-row').first().isVisible(), true, 'N/A option should remain visible');
    assert.equal(await page.locator('.na-row').first().locator('input[type="text"]').isVisible(), false, 'N/A reason field should start hidden');
    const firstMain = page.locator('.module').first().locator(':scope > .item').first().locator(':scope > input[type="checkbox"]');
    const firstNaRow = page.locator('.na-row').first();
    await firstNaRow.locator('input[type="checkbox"]').check();
    assert.equal(await firstNaRow.isVisible(), true, 'N/A option should remain visible');
    assert.equal(await firstNaRow.locator('input[type="text"]').isVisible(), true, 'N/A reason field should appear when selected');
    assert.equal(await firstMain.isChecked(), false, 'Selecting N/A must clear the main checklist checkbox');
    assert.equal(await firstNaRow.locator('input[type="text"]').evaluate(el => el === document.activeElement), true, 'N/A reason field should receive focus');
    await firstNaRow.locator('input[type="text"]').fill('Outside this pilot scope');
    await firstMain.check();
    assert.equal(await firstNaRow.isVisible(), true, 'N/A option should remain visible');
    assert.equal(await firstNaRow.locator('input[type="text"]').isVisible(), false, 'Selecting the main check must hide the N/A reason field');
    assert.equal(await firstNaRow.locator('input[type="checkbox"]').isChecked(), false, 'Main and N/A checkboxes must be mutually exclusive');
    const mainBox = await firstMain.boundingBox();
    assert.ok(mainBox && mainBox.width >= 44 && mainBox.height >= 44, 'Main checkbox touch target must be at least 44x44');
    const naBox = await firstNaRow.locator('input[type="checkbox"]').boundingBox();
    assert.ok(naBox && naBox.width >= 44 && naBox.height >= 44, 'N/A checkbox touch target must be at least 44x44');
    assert.equal(await page.locator('#bar').getAttribute('data-level'), 'low');
    assert.equal(await page.locator('.progress').getAttribute('role'), 'progressbar');
    assert.equal(await page.locator('.progress').evaluate(el => getComputedStyle(el).height), '14px', 'Progress track should remain visibly defined at zero completion');
    assert.equal(await page.locator('.progress').getAttribute('aria-valuetext'), '1 of 25 applicable checks evidenced', 'Progress announcement should update after the first evidence check is selected');
    assert.equal(await page.locator('.module .item span[lang="bn"]').count(), 25, 'Every checklist item Bengali description should declare Bengali language');
    assert.equal(await page.locator('meta[property="og:title"]').getAttribute('content'), 'Agricultural Ecosystem Readiness Workbench | MUKUL');
    assert.equal(await page.locator('meta[property="og:url"]').getAttribute('content'), 'https://mukulagri.com/ecosystem/workbench.html');
    assert.equal(await page.locator('meta[name="twitter:card"]').getAttribute('content'), 'summary');
    assert.match(await page.locator('.module-toggle').first().innerText(), /▼/);
    await page.locator('.module-toggle').first().click();
    assert.equal(await page.locator('.module').first().getAttribute('class'), 'module collapsed');
    assert.match(await page.locator('.module-toggle').first().innerText(), /▲/);
    assert.equal(await page.locator('.module-toggle').first().getAttribute('aria-expanded'), 'false');
    await page.locator('.module-toggle').first().click();
    assert.match(await page.locator('.module-toggle').first().innerText(), /▼/);
    const naRow = page.locator('.module').nth(1).locator('.na-row').nth(0);
    await naRow.locator('input[type="checkbox"]').check();
    assert.equal(await page.locator('#csv').isDisabled(), true, 'CSV export must be blocked while an N/A reason is missing');
    assert.equal(await page.locator('#print').isDisabled(), true, 'PDF/print export must be blocked while an N/A reason is missing');
    assert.equal(await page.locator('#evidenceStatus option[value="verified"]').isDisabled(), true, 'Independent verification must be blocked while checklist items are unresolved');
    await page.locator('#backup').click();
    assert.match(await page.locator('#save-status').innerText(), /Backup not created: 1 N\/A item\(s\) need a reason/);
    assert.equal(await naRow.locator('input[type="text"]').isVisible(), true, 'Missing N/A reason should be revealed');
    assert.equal(await naRow.locator('input[type="text"]').getAttribute('aria-invalid'), 'true');
    await naRow.locator('input[type="text"]').fill('Not applicable to this shipment scope');
    assert.equal(await page.locator('#csv').isDisabled(), false, 'CSV export should unlock when all N/A reasons are complete');
    assert.equal(await page.locator('#print').isDisabled(), false, 'PDF/print export should unlock when all N/A reasons are complete');
    await page.locator('.module').first().locator('textarea').fill('Section-level note test');
    const backupAfterReasonPromise = page.waitForEvent('download');
    await page.locator('#backup').click();
    const backupAfterReason = await backupAfterReasonPromise;
    assert.equal(backupAfterReason.suggestedFilename(), 'mukul-workbench-backup.json');
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('mukulWorkbenchV1') || '{}').notApplicable?.[5]?.reason === 'Not applicable to this shipment scope');
    const csvPromise = page.waitForEvent('download');
    await page.locator('#csv').click();
    const csvDownload = await csvPromise;
    assert.equal(await page.evaluate(() => window.__mukulDownloadAnchorsAttached.at(-1)), true, 'CSV download anchor must be attached to the document when clicked');
    assert.match(csvDownload.suggestedFilename(), /workbench-checklist\.csv$/i);
    const csvText = fs.readFileSync(await csvDownload.path(), 'utf8');
    assert.match(csvText.split(/\r?\n/)[0], /Item notes.*Section notes \(applies to entire section\)/, 'CSV should distinguish item notes from section notes');
    const firstCsvRow = csvText.split(/\r?\n/)[1];
    assert.match(firstCsvRow, /,"","Section-level note test"$/, 'Section note should be clearly assigned to the section-notes column after an empty item-notes field');
    assert.match(await page.locator('#save-time').innerText(), /Last saved locally/);

    await page.locator('#project').fill('Mango pilot - QA');
    await page.locator('#reviewer').fill('Operations');
    await page.locator('.module').nth(0).locator('input[type="checkbox"]').nth(0).check();
    await page.locator('.module').nth(0).locator('textarea').fill('Evidence ref: QA-2026-01; reviewed 10 Dec 2026');
    await page.locator('#decisionStatus').selectOption('conditionally_ready');
    await page.locator('#evidenceStatus').selectOption('incomplete');
    await page.locator('#decision').fill('One evidence item reviewed; remaining checks open.');
    await page.waitForFunction(() => document.querySelector('#save-status')?.textContent.includes('Saved in this browser'));
    const localCopy = await page.evaluate(() => JSON.parse(localStorage.getItem('mukulWorkbenchV1') || 'null'));
    assert.ok(localCopy, 'Workbench data was not saved locally');
    assert.equal(localCopy.fields.project, 'Mango pilot - QA');
    assert.equal(localCopy.fields.decisionStatus, 'conditionally_ready');
    assert.equal(localCopy.fields.evidenceStatus, 'incomplete');
    assert.equal(localCopy.checks.filter(Boolean).length, 1);
    assert.equal(await page.locator('#count').innerText(), '1 of 24 applicable checks evidenced · 1 marked N/A', 'N/A checks must be excluded from the applicable completion count');

    await page.reload({ waitUntil: 'domcontentloaded' });
    assert.equal(await page.locator('#project').inputValue(), 'Mango pilot - QA', 'Project reference did not persist after reload');
    assert.equal(await page.locator('.module').nth(0).locator('input[type="checkbox"]').nth(0).isChecked(), true);
    assert.match(await page.locator('.module').nth(0).locator('textarea').inputValue(), /QA-2026-01/);
    assert.equal(await page.locator('#decision').inputValue(), 'One evidence item reviewed; remaining checks open.');
    assert.equal(await page.locator('#decisionStatus').inputValue(), 'conditionally_ready', 'Decision status did not persist');
    assert.equal(await page.locator('#evidenceStatus').inputValue(), 'incomplete', 'Evidence status did not persist');
    assert.match(await page.locator('#save-time').innerText(), /Last saved locally:/, 'Restored local data should display its saved timestamp');
    const restoredTimestamp = await page.evaluate(() => JSON.parse(localStorage.getItem('mukulWorkbenchV1')).updatedAt);
    assert.ok(Number.isFinite(Date.parse(restoredTimestamp)), 'Saved timestamp should be a valid ISO date');
    const visibleCheckbox = page.locator('.module').first().locator('.item > input[type="checkbox"]').first();
    const visualCheckbox = await visibleCheckbox.evaluate(el => getComputedStyle(el, '::before').width);
    assert.equal(visualCheckbox, '20px', 'Checkbox visual should remain compact inside the 44px touch target');
    assert.match(await page.locator('.notice').innerText(), /local storage on this device/i);
    assert.doesNotMatch(await page.locator('.notice').innerText(), /Closing or refreshing the tab may clear your entries/i);


    const workbenchBackupPromise = page.waitForEvent('download');
    await page.locator('#backup').click();
    const backup = await workbenchBackupPromise;
    assert.equal(await page.evaluate(() => window.__mukulDownloadAnchorsAttached.at(-1)), true, 'JSON backup download anchor must be attached to the document when clicked');
    assert.match(backup.suggestedFilename(), /workbench-backup\.json$/i);
    const backupPath = await backup.path();
    assert.ok(backupPath, 'Workbench JSON backup was not downloaded');

    await page.evaluate(() => localStorage.removeItem('mukulWorkbenchV1'));
    await page.reload({ waitUntil: 'domcontentloaded' });
    assert.equal(await page.locator('#project').inputValue(), '', 'Cleared local copy should not reappear');
    page.once('dialog', dialog => dialog.accept());
    await page.locator('#restore-file').setInputFiles(backupPath);
    await page.waitForFunction(() => document.querySelector('#project')?.value === 'Mango pilot - QA');
    assert.equal(await page.locator('.module').nth(0).locator('input[type="checkbox"]').nth(0).isChecked(), true);
    assert.equal(await page.locator('#decisionStatus').inputValue(), 'conditionally_ready', 'Decision status did not restore from backup');
    assert.equal(await page.locator('#evidenceStatus').inputValue(), 'incomplete', 'Evidence status did not restore from backup');

    const beforeInvalid = await page.evaluate(() => localStorage.getItem('mukulWorkbenchV1'));
    await page.locator('#restore-file').setInputFiles({
      name: 'invalid-workbench.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ schemaVersion: 99, fields: {}, checks: [], notes: [] })),
    });
    await page.waitForFunction(() => document.querySelector('#save-status')?.textContent.includes('Invalid MUKUL workbench backup'));
    assert.equal(await page.evaluate(() => localStorage.getItem('mukulWorkbenchV1')), beforeInvalid,
      'Invalid backup must not replace existing workbench data');

    await page.locator('#restore-file').setInputFiles({
      name: 'oversized-workbench.json',
      mimeType: 'application/json',
      buffer: Buffer.from(' '.repeat(256 * 1024 + 1)),
    });
    await page.waitForFunction(() => document.querySelector('#save-status')?.textContent.includes('Invalid MUKUL workbench backup'));
    assert.equal(await page.evaluate(() => localStorage.getItem('mukulWorkbenchV1')), beforeInvalid,
      'Oversized backup must not replace existing workbench data');
    await page.evaluate(() => {const checks=[...document.querySelectorAll('.module .item > input[type="checkbox"]')];const rows=[...document.querySelectorAll('.na-row')];checks.forEach(input=>{input.checked=false;});rows.forEach(row=>{const cb=row.querySelector('input[type="checkbox"]');cb.checked=false;const reason=row.querySelector('input[type="text"]');reason.value='';reason.disabled=true;reason.hidden=true;});rows.slice(0,3).forEach(row=>{const cb=row.querySelector('input[type="checkbox"]');cb.checked=true;const reason=row.querySelector('input[type="text"]');reason.disabled=false;reason.hidden=false;reason.value='Out of scope test';});checks.slice(3,20).forEach(input=>{input.checked=true;});checks[3].dispatchEvent(new Event('change',{bubbles:true}));});
    assert.equal(await page.locator('.progress').getAttribute('aria-valuetext'), '17 of 22 applicable checks evidenced', 'N/A items must be excluded from the scoring denominator');
    for (const check of await page.locator('.module .item > input[type="checkbox"]').all()) await check.check();
    assert.equal(await page.locator('#evidenceStatus option[value="verified"]').isDisabled(), false, 'Independent verification should unlock when every checklist item is resolved');
    await page.locator('#evidenceStatus').selectOption('verified');
    assert.equal(await page.locator('#evidenceStatus').inputValue(), 'verified');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(overflow <= 1, 'Workbench has mobile horizontal overflow');
    await page.close();
  }

  // Farm Records: create, persist, back up, restore, export and delete a local record.
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
    page.on('pageerror', error => failures.push('farm-records page error: ' + error.message));
    const response = await page.goto(base + '/farm-records/', { waitUntil: 'domcontentloaded' });
    assert.ok(response && response.ok(), 'Farm Records page did not load');

    // Reject unknown fields and oversized JSON without replacing local data.
    await page.locator('#status').evaluate(el => { el.textContent = ''; });
    await page.locator('#restore-file').setInputFiles({
      name: 'unsupported.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ record: { crop: 'Rice', unexpected: 'untrusted' } })),
    });
    await page.waitForFunction(() => document.querySelector('#status')?.textContent.includes('MUKUL JSON'));
    assert.equal(await page.evaluate(() => localStorage.getItem('mukulFarmRecord')), null,
      'Unsupported JSON fields must not be restored');

    await page.locator('#status').evaluate(el => { el.textContent = ''; });
    await page.locator('#restore-file').setInputFiles({
      name: 'oversized.json',
      mimeType: 'application/json',
      buffer: Buffer.from(' '.repeat(256 * 1024 + 1)),
    });
    await page.waitForFunction(() => document.querySelector('#status')?.textContent.includes('MUKUL JSON'));
    assert.equal(await page.evaluate(() => localStorage.getItem('mukulFarmRecord')), null,
      'Oversized JSON must not be restored');
    await page.locator('#farm-form select[name="crop"]').selectOption('Rice');
    await page.locator('#farm-form input[name="area"]').fill('25');
    await page.locator('#farm-form button[type="submit"]').click();
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('mukulFarmRecord') || 'null'));
    assert.ok(saved, 'Farm record was not persisted to local storage');
    assert.equal(saved.crop, 'Rice');
    assert.equal(saved.area, '25');
    assert.ok(saved._recordId, 'Saved record is missing its record identifier');

    const backupPromise = page.waitForEvent('download');
    await page.locator('#backup-json').click();
    const backup = await backupPromise;
    assert.match(backup.suggestedFilename(), /\.json$/i);
    const backupPath = await backup.path();
    assert.ok(backupPath, 'JSON backup was not downloaded');

    await page.evaluate(() => localStorage.removeItem('mukulFarmRecord'));
    assert.equal(await page.evaluate(() => localStorage.getItem('mukulFarmRecord')), null);
    page.once('dialog', dialog => dialog.accept());
    await page.locator('#restore-file').setInputFiles(backupPath);
    await page.waitForFunction(() => {
      try { return JSON.parse(localStorage.getItem('mukulFarmRecord') || 'null')?.crop === 'Rice'; }
      catch { return false; }
    });
    const restored = await page.evaluate(() => JSON.parse(localStorage.getItem('mukulFarmRecord')));
    assert.equal(restored.area, '25', 'Restored record does not match the backup');

    const csvPromise = page.waitForEvent('download');
    await page.locator('#export').click();
    const csv = await csvPromise;
    assert.match(csv.suggestedFilename(), /\.csv$/i);

    page.once('dialog', dialog => dialog.accept());
    await page.locator('#delete').click();
    await page.waitForFunction(() => localStorage.getItem('mukulFarmRecord') === null);
    await page.close();
  }


  // Workbench v3 preview: N/A-excluded scoring, decision gates, safe exports, local-only state and mobile viewport regressions.
  {
    const page = await browser.newPage({ viewport: { width: 1365, height: 900 } });
    const previewErrors = [];
    page.on('pageerror', error => {
      previewErrors.push(error.message);
      failures.push('Workbench v3 preview page error: ' + error.message);
    });
    const response = await page.goto(base + '/ecosystem/workbench-v3-preview.html', { waitUntil: 'domcontentloaded' });
    assert.ok(response && response.ok(), 'Workbench v3 preview should load');
    assert.match(await page.title(), /Workbench v3 Preview/i);
    await page.setViewportSize({ width: 390, height: 844 });
    assert.equal(await page.locator('.site-header .brand-logo').getAttribute('src'), '/mukul-logo.webp?v=20261201',
      'Workbench header should use the homepage MUKUL logo');
    assert.equal(await page.locator('.site-header .menu-toggle').isVisible(), true,
      'Homepage mobile menu toggle should be visible on mobile');
    assert.equal(await page.locator('.site-footer .footer-logo').getAttribute('src'), '/mukul-logo.webp?v=20261201',
      'Workbench footer should use the homepage MUKUL logo');
    await page.waitForFunction(() => document.querySelectorAll('#chips a').length === 6, { timeout: 5000 }).catch(() => {});
    assert.deepEqual(previewErrors, [], 'Workbench v3 preview must initialize without JavaScript errors');
    assert.equal(await page.locator('.chips').evaluate(el => getComputedStyle(el).height), '44px',
      'Mobile section navigation should use the compact 44px height');
    assert.equal(await page.locator('.chips').evaluate(el => getComputedStyle(el).position), 'fixed',
      'Mobile section navigation should remain available while scrolling');
    assert.equal(await page.locator('.site-header .header-inner').evaluate(el => getComputedStyle(el).minHeight), '68px',
      'Mobile homepage header should use the compact 68px height');
    assert.equal(await page.locator('p').evaluateAll(ps => ps.every(p => getComputedStyle(p).textAlign === 'justify')), true,
      'Every paragraph across the Workbench should use justified alignment');
    assert.equal(await page.locator('main').evaluate(el => getComputedStyle(el).paddingTop), '58px',
      'Main content should account for the sticky header in document flow and only offset the fixed section bar');
    assert.notEqual(await page.locator('#toasts').evaluate(el => getComputedStyle(el).top), 'auto',
      'Mobile notifications should appear below the fixed navigation instead of covering bottom content');
    await page.evaluate(() => toast('Regression notification', 'ok'));
    await page.locator('#toasts .t-dismiss').click();
    await page.waitForFunction(() => document.querySelectorAll('#toasts .toast').length === 0,
      { timeout: 2000 });
    assert.equal(await page.locator('#toasts .toast').count(), 0,
      'Mobile notification should be removed after its dismiss animation');
    assert.equal(await page.locator('.chips a').first().evaluate(el => getComputedStyle(el).display), 'flex',
      'Section tabs should use an inline-flex formatting context (computed display serializes as flex)');
    assert.equal(await page.locator('#toolbar').evaluate(el => getComputedStyle(el).position), 'static',
      'Mobile toolbar must remain in document flow and must not cover checklist content');
    assert.equal(await page.locator('#toolbar').evaluate(el => getComputedStyle(el).display), 'grid',
      'Mobile toolbar should use a compact two-column control layout');
    await page.setViewportSize({ width: 1365, height: 900 });
    await page.waitForFunction(() => {
      const line = document.querySelector('#pLine');
      return line && line.textContent.trim().length > 0;
    }, { timeout: 5000 }).catch(() => {});
    const initialProgress = await page.locator('#pLine').innerText();
    assert.match(initialProgress, /0 of 25 applicable checks evidenced/,
      'Workbench v3 initial progress did not render. Page errors: ' + previewErrors.join(' | ') +
      '; document readyState: ' + await page.evaluate(() => document.readyState));
    assert.equal(await page.locator('#dEvidence option[value="verified"]').isDisabled(), true,
      'Independent verification must not be self-declared');

    await page.locator('#dStatus').selectOption('ready');
    assert.equal(await page.locator('#dStatus').inputValue(), 'pending',
      'Ready must be blocked while applicable checks remain open');

    await page.locator('[data-na="0"]').check();
    await page.locator('#nar-0').fill('Not applicable to this domestic pilot');
    assert.match(await page.locator('#pLine').innerText(), /0 of 24 applicable checks evidenced/);
    for (let i = 1; i < 25; i++) await page.locator('[data-ev="' + i + '"]').check();
    await page.locator('#dRationale').fill('All applicable controls evidenced; N/A is justified for this pilot.');
    await page.locator('#dStatus').selectOption('ready');
    assert.equal(await page.locator('#dStatus').inputValue(), 'ready',
      'Ready should be accepted only after all applicable checks and rationale are complete');

    await page.locator('#fProject').fill('=HYPERLINK("https://example.invalid","unsafe")');
    const csvPromise = page.waitForEvent('download');
    await page.locator('#btnCsv').click();
    const csv = await csvPromise;
    const csvPath = await csv.path();
    assert.ok(csvPath, 'Workbench CSV export did not produce a file');
    const csvText = fs.readFileSync(csvPath, 'utf8');
    assert.match(csvText, /'=HYPERLINK/,
      'CSV export must neutralise spreadsheet formula injection');

    const backupPromise = page.waitForEvent('download');
    await page.locator('#btnBackup').click();
    const backup = await backupPromise;
    assert.match(backup.suggestedFilename(), /\.json$/i);
    assert.equal(await page.evaluate(() => localStorage.getItem('mukul-workbench-v3-preview') !== null), true,
      'Workbench state should be persisted locally');
    await page.close();
  }

  await browser.close();
  assert.deepEqual(failures, [], 'Browser runtime errors detected');
  console.log('MUKUL browser regression passed: routes, mobile layout, bilingual controls, Bengali/English voice playback, stop behaviour and protected business logic.');
})().catch(error => {
  console.error(error);
  process.exit(1);
});
