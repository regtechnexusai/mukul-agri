import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const html=fs.readFileSync(new URL("../index.html",import.meta.url),"utf8");
const js=fs.readFileSync(new URL("../mukul-image-analysis.js",import.meta.url),"utf8");

test("image preparation is embedded in the existing crop-help page, not a new route",()=>{
 assert.match(html,/id="free-help"/);
 assert.match(html,/id="crop-photos"/);
 assert.match(html,/id="mukul-image-preparation"/);
 assert.doesNotMatch(html,/href="\/vision-module\/crop-image-lab\.html"/);
 assert.doesNotMatch(html,/id="mukul-photo-part-field"/);
});

test("the existing upload control is reused and accepts only supported raster formats",()=>{
 assert.match(html,/id="crop-photos" type="file" accept="image\/jpeg,image\/png,image\/webp" multiple/);
 assert.match(js,/const photoInput=\$\("crop-photos"\)/);
 assert.match(js,/files\.length>5/);
 assert.match(js,/MAX_BYTES=10\*1024\*1024/);
});

test("preparation is browser-only, center-cropped and EXIF/GPS metadata is not copied",()=>{
 assert.match(js,/createImageBitmap\(file\)/);
 assert.match(js,/const side=Math\.min\(bitmap\.width,bitmap\.height\)/);
 assert.match(js,/drawImage\(bitmap,sx,sy,side,side,0,0,SIZE,SIZE\)/);
 assert.match(js,/canvas\.toBlob/);
 assert.match(js,/"image\/jpeg",0\.9/);
 assert.match(js,/exif_stripped:true/);
 assert.doesNotMatch(js,/\b(fetch|XMLHttpRequest|sendBeacon)\s*\(/);
 assert.doesNotMatch(js,/\b(localStorage|sessionStorage|indexedDB)\b/);
});

test("quality checks include brightness and Laplacian variance",()=>{
 assert.match(js,/function imageMetrics\(imageData\)/);
 assert.match(js,/brightness=sum\/\(w\*h\)/);
 assert.match(js,/sharpness=Math\.max\(0,s2\/n-mean\*mean\)/);
});

test("tensor contract is Float32 NCHW with ImageNet normalization",()=>{
 assert.match(js,/function tensorNCHW\(\)/);
 assert.match(js,/MEAN=\[0\.485,0\.456,0\.406\]/);
 assert.match(js,/STD=\[0\.229,0\.224,0\.225\]/);
 assert.match(js,/new Float32Array\(3\*plane\)/);
});

test("experimental AI check is enabled only for Leaf and does not load a model",()=>{
 assert.match(js,/subjectInput\.value==="leaf"/);
 assert.match(js,/runButton\.disabled=!\(prepared&&subjectInput&&subjectInput\.value==="leaf"\)/);
 assert.match(js,/No ONNX model is connected or downloaded/);
 assert.doesNotMatch(js,/https:\/\/cdn\.jsdelivr\.net|huggingface\.co/);
});

test("sample records and JSON export preserve required privacy and research fields",()=>{
 for(const field of ["sample_id:","captured_date:","privacy:","exif_stripped:true","stored_locally:true","image:","crop_context:","labels:","model_test:","jpeg_data_url:"]) assert.ok(js.includes(field),field);
 assert.match(js,/application\/json/);
 assert.match(js,/16123/);
 assert.match(js,/No pesticide or fertilizer dosage/);
});

test("inline-independent JavaScript parses",()=>{
 assert.doesNotThrow(()=>new vm.Script(js,{filename:"mukul-image-analysis.js"}));
});