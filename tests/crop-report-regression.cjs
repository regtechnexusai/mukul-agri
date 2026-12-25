const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const report = fs.readFileSync("crop-report-enhancements.js", "utf8");
const index = fs.readFileSync("index.html", "utf8");
const browserWorkflow = fs.readFileSync(".github/workflows/mukul-browser-regression.yml", "utf8");
const shellWorkflow = fs.readFileSync(".github/workflows/site-shell-validation.yml", "utf8");

assert.match(index, /<script src="crop-report-enhancements\.js" defer><\/script>/);
assert.match(report, /correctCropContext/);
assert.match(report, /ধানের মৌসুম|rice season/i);
assert.match(report, /Growing season/);
assert.match(report, /ফসলের মৌসুম/);
assert.match(report, /photo-quality-card/);
assert.match(report, /photoInput\.files/);
assert.match(report, /URL\.createObjectURL\(file\)/);
assert.match(report, /report\.append\(section\)/);
assert.match(report, /ONNX runtime and model/);
assert.match(report, /runtime\/model ডাউনলোড/);
assert.match(report, /setTimeout\(enhanceReport, 0\)/);
assert.match(browserWorkflow, /crop-report-enhancements\.js/);
assert.match(shellWorkflow, /crop-report-enhancements\.js/);
assert.match(browserWorkflow, /Verified: merged ONNX inference remains restricted/);
assert.match(shellWorkflow, /Verified: merged ONNX inference remains restricted/);

new vm.Script(report, { filename: "crop-report-enhancements.js" });
console.log("Crop report regression: 16 assertions passed.");
