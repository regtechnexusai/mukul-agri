import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const file = new URL("../crop-image-lab.html", import.meta.url);
const html = fs.readFileSync(file, "utf8");
const script = html.match(/<script>([\s\S]*?)<\/script>/i)?.[1];

test("module is a complete single HTML document with one inline script", () => {
  assert.match(html, /<!doctype html>/i);
  assert.match(html, /<html lang="bn">/i);
  assert.ok(script, "inline JavaScript exists");
  assert.equal((html.match(/<script\b/gi) || []).length, 1);
  assert.doesNotMatch(html, /<script[^>]+src=/i);
  assert.doesNotMatch(html, /<link[^>]+stylesheet/i);
});

test("module has no remote dependencies, image upload or browser persistence", () => {
  assert.doesNotMatch(html, /https?:\/\/|\/\/cdn\./i);
  assert.doesNotMatch(html, /\b(fetch|XMLHttpRequest|sendBeacon)\s*\(/);
  assert.doesNotMatch(html, /\b(localStorage|sessionStorage|indexedDB)\b/);
  assert.match(html, /transmission:"none"/);
  assert.match(html, /stored_locally:true/);
});

test("Bangla is default and English toggle is implemented", () => {
  assert.match(html, /<html lang="bn">/);
  assert.match(html, /languageToggle/);
  assert.match(html, /setLanguage\("bn"\)/);
  assert.match(html, /state\.lang==="bn"\?"en":"bn"/);
});

test("only crop, subject and photo are required by default", () => {
  assert.match(html, /id="crop" required/);
  assert.match(html, /id="subject" required/);
  assert.match(html, /id="photo" type="file"[^>]*required/);
  assert.match(html, /<details>/);
  assert.doesNotMatch(html, /<details[^>]*\sopen\b/i);
  assert.doesNotMatch(html, /required[^>]*id="(country|district|season|growth|water|reference)"/);
});

test("input is restricted to raster formats and 10 MB", () => {
  assert.match(html, /accept="image\/jpeg,image\/png,image\/webp"/);
  assert.match(html, /MAX_BYTES=10\*1024\*1024/);
  assert.match(html, /createImageBitmap\(file\)/);
  assert.match(html, /bitmap\.close\(\)/);
});

test("preprocessing center-crops and exports a fresh 224px JPEG at quality 0.9", () => {
  assert.match(html, /const side=Math\.min\(bitmap\.width,bitmap\.height\)/);
  assert.match(html, /drawImage\(bitmap,sx,sy,side,side,0,0,SIZE,SIZE\)/);
  assert.match(html, /canvas\.width=SIZE;canvas\.height=SIZE/);
  assert.match(html, /"image\/jpeg",0\.9/);
  assert.match(html, /exif_stripped:true/);
});

test("brightness and Laplacian variance checks provide retake warnings", () => {
  assert.match(html, /function imageQuality\(imageData\)/);
  assert.match(html, /const brightness=sum\/\(w\*h\)/);
  assert.match(html, /const sharpness=Math\.max\(0,s2\/n-mean\*mean\)/);
  assert.match(html, /warnings\.push\("dark"\)/);
  assert.match(html, /warnings\.push\("bright"\)/);
  assert.match(html, /warnings\.push\("blurry"\)/);
});

test("NCHW tensor contract uses ImageNet normalization", () => {
  assert.match(html, /function extractNormalizedCHWTensor\(canvas\)/);
  assert.match(html, /MEAN=\[0\.485,0\.456,0\.406\]/);
  assert.match(html, /STD=\[0\.229,0\.224,0\.225\]/);
  assert.match(html, /new Float32Array\(3\*plane\)/);
  assert.match(html, /shape:\[1,3,224,224\]/);
});

test("AI check is gated to Leaf and ONNX remains a non-diagnostic stub", () => {
  assert.match(html, /\$\("subject"\)\.value!=="leaf"/);
  assert.match(html, /\$\("aiButton"\)\.disabled=!state\.canvas\|\|\$\("subject"\)\.value!=="leaf"/);
  assert.match(html, /status:"model_not_connected"/);
  assert.match(html, /diagnosis:false/);
  assert.match(html, /prediction:null/);
});

test("dataset records contain required fields and embedded prepared JPEG", () => {
  for (const field of ["sample_id","captured_date","privacy:","exif_stripped:true","stored_locally:true","file_name:","width:SIZE","height:SIZE","subject:$(","brightness:","sharpness:","crop_context:","labels:","model_test:","jpeg_data_url:"]) {
    assert.ok(html.includes(field), "missing dataset field: " + field);
  }
  assert.match(html, /application\/json/);
  assert.match(html, /MUKUL Crop Image Research Dataset/);
});

test("responsible-use disclaimer and Bangladesh escalation route are present", () => {
  assert.match(html, /experimental class estimates only, not a plant disease diagnosis/i);
  assert.match(html, /BRRI, BARI, DAE/i);
  assert.match(html, /16123/);
  assert.match(html, /No pesticide or fertilizer dosage is provided/i);
});

test("inline JavaScript parses successfully", () => {
  assert.ok(script);
  assert.doesNotThrow(() => new vm.Script(script, { filename: "crop-image-lab.inline.js" }));
});
