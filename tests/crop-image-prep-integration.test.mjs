import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
const html=fs.readFileSync(new URL("../index.html",import.meta.url),"utf8");
const js=fs.readFileSync(new URL("../rice-image-preparation.js",import.meta.url),"utf8");
test("preparation is embedded in existing Rice help; no new page or duplicate upload/subject selector",()=>{
 assert.match(html,/id="free-help"/);
 assert.equal((html.match(/id="crop-photos"/g)||[]).length,1);
 assert.equal((html.match(/id="mukul-photo-part"/g)||[]).length,1);
 assert.match(html,/id="mukul-image-preparation"/);
 assert.doesNotMatch(html,/href="\/vision-module\/crop-image-lab\.html"/);
});
test("existing image-analysis engine and legacy controls remain unchanged",()=>{
 assert.match(html,/id="mukul-run-onnx"/);
 assert.match(html,/id="mukul-run-vision"/);
 assert.match(html,/id="mukul-run-compare"/);
});
test("photo intake enforces supported raster formats, 10 MB and five-file limit",()=>{
 assert.match(js,/MAX_BYTES=10\*1024\*1024/);
 assert.match(js,/files\.length>5/);
 assert.match(js,/image\/jpeg","image\/png","image\/webp/);
});
test("image preparation uses createImageBitmap, center crop and JPEG quality 0.9",()=>{
 assert.match(js,/createImageBitmap\(file\)/);
 assert.match(js,/const side=Math\.min\(bitmap\.width,bitmap\.height\)/);
 assert.match(js,/drawImage\(bitmap,sx,sy,side,side,0,0,SIZE,SIZE\)/);
 assert.match(js,/canvas\.toBlob/);
 assert.match(js,/"image\/jpeg",\.9/);
});
test("quality checks calculate brightness and Laplacian variance",()=>{
 assert.match(js,/brightness=sum\/\(w\*h\)/);
 assert.match(js,/sharpness=Math\.max\(0,s2\/n-mean\*mean\)/);
});
test("Leaf-only tensor uses Float32 NCHW and ImageNet normalization",()=>{
 assert.match(js,/subjectInput\.value==="leaf"/);
 assert.match(js,/new Float32Array\(3\*plane\)/);
 assert.match(js,/MEAN=\[\.485,\.456,\.406\]/);
 assert.match(js,/STD=\[\.229,\.224,\.225\]/);
});
test("sample collection and JSON export include privacy and responsible-use fields",()=>{
 for(const field of ["sample_id:","captured_date:","privacy:","exif_stripped:true","stored_locally:true","jpeg_data_url:","crop_context:","labels:","model_test:"])assert.ok(js.includes(field),field);
 assert.match(js,/application\/json/);
 assert.match(js,/16123/);
 assert.match(js,/No pesticide or fertilizer dosage/);
});
test("new module JavaScript parses",()=>{assert.doesNotThrow(()=>new vm.Script(js));});