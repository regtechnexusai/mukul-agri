const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const { chromium } = require("playwright");

const reportSource = fs.readFileSync("crop-report-enhancements.js", "utf8");
const index = fs.readFileSync("index.html", "utf8");
const browserWorkflow = fs.readFileSync(".github/workflows/mukul-browser-regression.yml", "utf8");
const shellWorkflow = fs.readFileSync(".github/workflows/site-shell-validation.yml", "utf8");

assert.ok(index.includes('<script src="crop-report-enhancements.js?v=20261226-1" defer></script>'));
assert.ok(index.includes('<script src="crop-disease-candidates.js?v=20261226-3" defer></script>'));
assert.ok(index.includes('<script src="crop-photo-context-guard.js?v=20261226-2" defer></script>'));
const contextGuard = fs.readFileSync("crop-photo-context-guard.js", "utf8");
assert.ok(contextGuard.includes("MUKUL does not identify crop species from photos"));
assert.ok(contextGuard.includes("photoCropConfirmed"));
new vm.Script(contextGuard, { filename: "crop-photo-context-guard.js" });
const cropSelect = index.slice(index.indexOf('id="help-crop"'), index.indexOf("</select>", index.indexOf('id="help-crop"')));
assert.equal((cropSelect.match(/<option\b/g) || []).length, 31, "Crop Help must retain all 31 crop options");
assert.equal((cropSelect.match(/data-en="/g) || []).length, 31, "Every crop option must have an English label");
assert.equal((cropSelect.match(/data-bn="/g) || []).length, 31, "Every crop option must have a Bangla label");
const candidateSource = fs.readFileSync("crop-disease-candidates.js", "utf8");
assert.ok(candidateSource.includes("Possible diseases or pest problems"));
assert.ok(candidateSource.includes("সম্ভাব্য রোগ বা পোকার সমস্যা"));
assert.ok(candidateSource.includes("No disease probability or confidence percentage is calculated"));
assert.ok(candidateSource.includes("Never guess pesticide or fertiliser doses"));
new vm.Script(candidateSource, { filename: "crop-disease-candidates.js" });
assert.ok(reportSource.includes("correctCropContext"));
assert.ok(reportSource.includes("ধানের মৌসুম"));
assert.ok(reportSource.includes("rice season"));
assert.ok(reportSource.includes("Growing season"));
assert.ok(reportSource.includes("ফসলের মৌসুম"));
assert.ok(reportSource.includes(".photo-quality-card"));
assert.ok(reportSource.includes("photoInput.files"));
assert.ok(reportSource.includes("URL.createObjectURL(file)"));
assert.ok(reportSource.includes("ONNX runtime and model"));
assert.ok(reportSource.includes("setTimeout(enhanceReport, 0)"));
assert.ok(browserWorkflow.includes("node tests/crop-report-regression.cjs"));
assert.ok(shellWorkflow.includes("cp crop-report-enhancements.js crop-disease-candidates.js crop-photo-context-guard.js _site/"), "Site-shell workflow must publish all crop report and photo-context modules.");
assert.ok(browserWorkflow.includes("Verified: merged ONNX inference remains restricted"));
assert.ok(shellWorkflow.includes("Verified: merged ONNX inference remains restricted"));
new vm.Script(reportSource, { filename: "crop-report-enhancements.js" });

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    const pageErrors = [];
    page.on("pageerror", error => pageErrors.push(error.message));
    await page.goto("http://127.0.0.1:4173/", { waitUntil: "networkidle" });

    await page.locator("#help-crop").selectOption("papaya");
    await page.locator("#help-symptom").selectOption("pests");
    await page.locator("#help-region").evaluate(select => {
      const details = select.closest("details");
      if (!details) throw new Error("#help-region is not inside its expected optional-details container");
      details.open = true;
    });
    await page.locator("#help-region").waitFor({ state: "visible" });
    await page.locator("#help-region").selectOption("bangladesh");

    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="900" height="700"><rect width="900" height="700" fill="#75a94b"/><path d="M450 50 Q700 300 450 650 Q200 300 450 50" fill="#174c35"/><path d="M450 50 L450 650 M450 300 L300 200 M450 400 L600 300" stroke="#e7efb0" stroke-width="12" fill="none"/></svg>');
    await page.locator("#crop-photos").setInputFiles({ name: "papaya-test.svg", mimeType: "image/svg+xml", buffer: svg });
    await page.locator("#check-photo-quality").click();
    await page.locator("#crop-photo-crop-confirm").check();
    await page.locator("#photo-quality-results .photo-quality-card").waitFor();

    await page.locator("#crop-help-form").evaluate(form => form.requestSubmit());
    await page.locator("#crop-help-result .report-photo-evidence").waitFor();

    const reportText = await page.locator("#crop-help-result").innerText();
    assert.ok(reportText.includes("Papaya") || reportText.includes("পেঁপে"));
    assert.ok(!reportText.includes("ধানের মৌসুম"));
    assert.ok(!reportText.includes("Rice season"));
    assert.ok(reportText.includes("Selected photos and on-device quality check") || reportText.includes("নির্বাচিত ছবি"));
    assert.ok(reportText.includes("papaya-test.svg"));
    assert.ok(reportText.includes("tender growing tips") || reportText.includes("কচি ডগা"),
      "Papaya report must use papaya-relevant pest inspection guidance");
    assert.ok(reportText.includes("Papaya mealybug") || reportText.includes("পেঁপের মিলিবাগ"));
    assert.ok(!reportText.includes("leaf sheaths") && !reportText.includes("পাতার খোল"),
      "Papaya report must not inherit rice/leaf-sheath-specific guidance");

    const embeddedImage = page.locator("#crop-help-result .report-photo img");
    assert.equal(await embeddedImage.count(), 1);
    await page.waitForFunction(() => {
      const img = document.querySelector("#crop-help-result .report-photo img");
      return !!img && img.complete && img.naturalWidth > 0;
    });

    const pdf = await page.pdf({ printBackground: true, format: "A4" });
    assert.equal(pdf.subarray(0, 4).toString(), "%PDF");
    const cropCases = [
      ["rice","spots"],["maize","spots"],["wheat","spots"],["mango","spots"],["banana","spots"],
      ["papaya","pests"],["guava","spots"],["litchi","pests"],["jackfruit","pests"],["citrus","spots"],
      ["malta","spots"],["fruit","spots"],["tomato","spots"],["brinjal","pests"],["chilli","pests"],
      ["potato","spots"],["onion","spots"],["garlic","spots"],["cabbage","spots"],["cauliflower","spots"],
      ["cucumber","spots"],["pumpkin","spots"],["bottle_gourd","spots"],["okra","yellow"],["bitter_gourd","spots"],
      ["vegetables","spots"],["ginger","wilt"],["turmeric","wilt"],["betel","wilt"],["flowers_nursery","pests"],["other","spots"]
    ];
    for (const [cropId, symptomId] of cropCases) {
      await page.locator("#help-crop").selectOption(cropId);
      await page.locator("#help-symptom").selectOption(symptomId);
      await page.locator("#crop-photo-crop-confirm").check();
      await page.locator("#crop-help-form").evaluate(form => form.requestSubmit());
      await page.waitForFunction(({ cropId, symptomId }) => { const node = document.querySelector("#crop-help-result .crop-disease-candidates"); return !!node && node.dataset.crop === cropId && node.dataset.symptom === symptomId; }, { cropId, symptomId });
      const candidateText = await page.locator("#crop-help-result .crop-disease-candidates").innerText();
      assert.ok(candidateText.length > 80, "Candidate section missing for " + cropId);
      if (!["fruit","vegetables","other","malta","cauliflower","pumpkin","bottle_gourd","bitter_gourd"].includes(cropId)) {
        assert.ok(!candidateText.includes("Not enough crop-specific evidence"), "Named crop should have crop-specific candidates: " + cropId);
      }
    }
    assert.deepEqual(pageErrors, []);
    console.log("Crop report regression passed: crop-aware context, per-photo quality summary, embedded image and PDF generation.");
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
