(function(){
"use strict";
const $=id=>document.getElementById(id);
const photoInput=$("crop-photos");
const cropInput=$("help-crop");
const subjectInput=$("mukul-photo-part");
const canvas=$("mukul-prepared-canvas");
const previewWrap=$("mukul-prepared-preview-wrap");
const metricsNode=$("mukul-prepared-metrics");
const statusNode=$("mukul-prepared-status");
const runButton=$("mukul-run-onnx");
const addButton=$("mukul-add-prepared-sample");
const exportButton=$("mukul-export-prepared-samples");
const clearButton=$("mukul-clear-prepared-samples");
const sampleList=$("mukul-prepared-sample-list");
const sampleCount=$("mukul-prepared-sample-count");
const SIZE=224,MAX_BYTES=10*1024*1024,MAX_PIXELS=40000000;
const MEAN=[0.485,0.456,0.406],STD=[0.229,0.224,0.225];
let prepared=null,samples=[],tensor=null;
const bn=()=>document.documentElement.lang==="bn";
const say=(en,bnText)=>bn()?bnText:en;
function status(message,isError=false){if(statusNode){statusNode.textContent=message;statusNode.style.color=isError?"#a12622":"";}}
function resetPrepared(){prepared=null;tensor=null;if(previewWrap)previewWrap.hidden=true;if(metricsNode)metricsNode.textContent="—";if(statusNode)statusNode.textContent="";updateButtons();}
function updateButtons(){
 const ready=!!prepared&&!!cropInput&&!!cropInput.value&&!!subjectInput&&!!subjectInput.value;
 if(addButton)addButton.disabled=!ready;
 if(exportButton)exportButton.disabled=samples.length===0;
 if(clearButton)clearButton.disabled=samples.length===0;
 if(runButton)runButton.disabled=!(prepared&&subjectInput&&subjectInput.value==="leaf");
}
function imageMetrics(imageData){
 const d=imageData.data,w=imageData.width,h=imageData.height,gray=new Float32Array(w*h);let sum=0;
 for(let p=0,i=0;p<d.length;p+=4,i++){const y=.299*d[p]+.587*d[p+1]+.114*d[p+2];gray[i]=y;sum+=y;}
 const brightness=sum/(w*h);let s=0,s2=0,n=0;
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x,v=gray[i-1]+gray[i+1]+gray[i-w]+gray[i+w]-4*gray[i];s+=v;s2+=v*v;n++;}
 const mean=s/n,sharpness=Math.max(0,s2/n-mean*mean),warnings=[];
 if(brightness<55)warnings.push("ছবি খুব অন্ধকার; দিনের আলোতে আবার তুলুন। / Too dark; retake in daylight.");
 if(brightness>220)warnings.push("ছবি অতিরিক্ত উজ্জ্বল; আলো কমিয়ে তুলুন। / Overexposed; reduce the light.");
 if(sharpness<45)warnings.push("ছবি ঝাপসা হতে পারে; ক্যামেরা স্থির রাখুন। / May be blurry; hold the camera steady.");
 return {brightness,sharpness,warnings};
}
async function prepare(file){
 if(!file)throw new Error("প্রথমে একটি ছবি নির্বাচন করুন। / Select a photo first.");
 if(!["image/jpeg","image/png","image/webp"].includes(file.type))throw new Error("শুধু JPEG, PNG বা WebP গ্রহণযোগ্য। / JPEG, PNG or WebP only.");
 if(file.size>MAX_BYTES)throw new Error("ছবির আকার ১০ MB-এর বেশি। / Photo exceeds 10 MB.");
 if(typeof createImageBitmap!=="function")throw new Error("এই ব্রাউজারে image preparation সমর্থিত নয়। / Image preparation is unsupported in this browser.");
 const bitmap=await createImageBitmap(file);
 try{
  if(!bitmap.width||!bitmap.height||bitmap.width*bitmap.height>MAX_PIXELS)throw new Error("ছবির resolution খুব বড়। / Image resolution is too large.");
  const side=Math.min(bitmap.width,bitmap.height),sx=(bitmap.width-side)/2,sy=(bitmap.height-side)/2;
  const ctx=canvas.getContext("2d",{willReadFrequently:true});
  if(!ctx)throw new Error("Canvas unavailable.");
  ctx.clearRect(0,0,SIZE,SIZE);ctx.drawImage(bitmap,sx,sy,side,side,0,0,SIZE,SIZE);
  const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error("JPEG encoding failed.")),"image/jpeg",0.9));
  const quality=imageMetrics(ctx.getImageData(0,0,SIZE,SIZE));
  prepared={blob,fileName:file.name,brightness:quality.brightness,sharpness:quality.sharpness,warnings:quality.warnings};
  tensor=null;previewWrap.hidden=false;
  metricsNode.textContent="Brightness: "+quality.brightness.toFixed(1)+"/255 · Sharpness (Laplacian variance): "+quality.sharpness.toFixed(2)+(quality.warnings.length?"\n"+quality.warnings.join("\n"):"\nপ্রাথমিক মান পরীক্ষা সম্পন্ন। / Initial quality check complete.");
  status("প্রস্তুতকৃত JPEG এই ডিভাইসে তৈরি হয়েছে; মূল EXIF/GPS metadata কপিতে রাখা হয়নি। / Prepared JPEG created on this device; original EXIF/GPS metadata was not copied.");
  updateButtons();
 }finally{bitmap.close();}
}
function tensorNCHW(){
 if(!prepared||!canvas)throw new Error("Prepare a photo first.");
 const data=canvas.getContext("2d",{willReadFrequently:true}).getImageData(0,0,SIZE,SIZE).data;
 const plane=SIZE*SIZE,out=new Float32Array(3*plane);
 for(let p=0,i=0;p<data.length;p+=4,i++){out[i]=(data[p]/255-MEAN[0])/STD[0];out[plane+i]=(data[p+1]/255-MEAN[1])/STD[1];out[2*plane+i]=(data[p+2]/255-MEAN[2])/STD[2];}
 return out;
}
function dataUrl(blob){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result));r.onerror=()=>reject(new Error("Could not read prepared image."));r.readAsDataURL(blob);});}
function context(){
 const val=id=>$(id)?$(id).value:"";
 return {crop:val("help-crop"),observation:val("help-symptom"),region:val("help-region"),district_upazila:val("help-district").trim(),rice_season:val("help-season"),crop_variety:val("help-variety").trim(),growth_stage:val("help-stage"),water_soil_condition:val("help-field-condition"),bangladesh_rice_field:!!($("mukul-bangladesh-field")&&$("mukul-bangladesh-field").checked)};
}
function modelTest(){return {target_model:"not_connected",model_status:"not_connected",tensor_prepared:!!tensor,input_size:[1,3,224,224],input_layout:"NCHW",input_dtype:"float32",prediction:null,diagnosis:false};}
function renderSamples(){
 if(!sampleList||!sampleCount)return;
 sampleList.replaceChildren();sampleCount.textContent=say("Samples in this session: ","এই সেশনে নমুনা: ")+samples.length;
 samples.forEach((sample,index)=>{
  const row=document.createElement("div");row.className="sample";
  const img=document.createElement("img");img.src=sample.image.jpeg_data_url;img.alt="Prepared crop sample";img.width=64;img.height=64;
  const info=document.createElement("div"),title=document.createElement("strong"),detail=document.createElement("small");
  title.textContent=sample.crop_context.crop+" · "+sample.image.subject;detail.textContent=sample.sample_id;info.append(title,detail);
  const remove=document.createElement("button");remove.type="button";remove.className="secondary";remove.textContent=say("Remove","সরান");remove.addEventListener("click",()=>{samples.splice(index,1);renderSamples();updateButtons();});
  row.append(img,info,remove);sampleList.append(row);
 });
 updateButtons();
}
async function addSample(){
 if(!prepared||!cropInput.value||!subjectInput.value)throw new Error("ফসল, ছবির বিষয় ও ছবি নির্বাচন করুন। / Select crop, photo subject and image.");
 const jpeg=await dataUrl(prepared.blob);
 samples.push({
  sample_id:(window.crypto&&window.crypto.randomUUID)?window.crypto.randomUUID():"MUKUL-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,8),
  captured_date:new Date().toISOString(),
  privacy:{exif_stripped:true,stored_locally:true,transmission:"none",storage_scope:"in_memory_browser_session"},
  image:{file_name:prepared.fileName,width:SIZE,height:SIZE,format:"image/jpeg",subject:subjectInput.value,brightness:Number(prepared.brightness.toFixed(3)),sharpness:Number(prepared.sharpness.toFixed(3)),jpeg_data_url:jpeg},
  crop_context:context(),
  labels:{expert_verified_reference:$("mukul-reference-label")?$("mukul-reference-label").value:"not-verified",verification_status:"user_supplied_not_independently_verified"},
  model_test:modelTest(),
  responsible_use:{experimental:true,diagnosis:false,statement:"Experimental class estimates only; not a plant disease diagnosis. No pesticide or fertilizer dosage."}
 });
 renderSamples();status(say("Sample added to browser memory only.","নমুনা শুধু এই ব্রাউজার সেশনের memory-তে যোগ হয়েছে।"));
}
function downloadDataset(){
 const output={dataset_name:"MUKUL Rice Image Research Dataset",schema_version:"1.0.0",exported_at:new Date().toISOString(),processing:{location:"browser_only",image_size:[224,224],image_format:"image/jpeg",jpeg_quality:0.9,metadata_stripped:true,color_space:"RGB",tensor_layout:"NCHW",tensor_dtype:"float32",imagenet_normalization:{mean:MEAN,std:STD}},responsible_use:{experimental:true,diagnosis:false,statement:"Experimental class estimates only, not a plant disease diagnosis.",advisory:"For severe or spreading symptoms contact BRRI, BARI, DAE, a local agricultural extension officer or Bangladesh Agriculture Call Center 16123. No pesticide or fertilizer dosage is provided."},sample_count:samples.length,samples};
 const blob=new Blob([JSON.stringify(output,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");
 a.href=url;a.download="mukul-rice-image-dataset-"+new Date().toISOString().slice(0,10)+".json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
photoInput.addEventListener("change",async()=>{
 resetPrepared();
 const files=Array.from(photoInput.files||[]);
 if(!files.length)return;
 if(files.length>5){status(say("Select no more than five photos.","সর্বোচ্চ পাঁচটি ছবি নির্বাচন করুন।"),true);photoInput.value="";return;}
 if(files.some(f=>f.size>MAX_BYTES)){status(say("Each photo must be 10 MB or less.","প্রতিটি ছবির আকার ১০ MB বা কম হতে হবে।"),true);photoInput.value="";return;}
 try{await prepare(files[0]);}catch(e){status(e.message||String(e),true);resetPrepared();}
});
if(cropInput)cropInput.addEventListener("change",updateButtons);
if(subjectInput)subjectInput.addEventListener("change",()=>{tensor=null;updateButtons();if(subjectInput.value!=="leaf"&&runButton)runButton.disabled=true;});
if(runButton)runButton.addEventListener("click",()=>{
 if(!prepared||subjectInput.value!=="leaf")return;
 try{tensor=tensorNCHW();$("mukul-onnx-result").textContent=say("Local tensor prepared: Float32 NCHW [1,3,224,224]. No ONNX model is connected or downloaded. No prediction or diagnosis was produced.","স্থানীয় tensor প্রস্তুত: Float32 NCHW [1,3,224,224]। কোনো ONNX model সংযুক্ত বা ডাউনলোড করা হয়নি। কোনো prediction বা রোগ নির্ণয় করা হয়নি।");status(say("Experimental preprocessing completed; no AI inference was run.","পরীক্ষামূলক image preprocessing সম্পন্ন; কোনো AI inference চালানো হয়নি।"));}catch(e){status(e.message||String(e),true);}
});
if(addButton)addButton.addEventListener("click",async()=>{try{await addSample();}catch(e){status(e.message||String(e),true);}});
if(exportButton)exportButton.addEventListener("click",()=>{if(samples.length)downloadDataset();});
if(clearButton)clearButton.addEventListener("click",()=>{samples=[];renderSamples();status(say("Session samples cleared.","এই সেশনের নমুনা মুছে ফেলা হয়েছে।"));});
if(photoInput&&cropInput&&subjectInput){renderSamples();updateButtons();}
window.__mukulImagePreparation={get sampleCount(){return samples.length;},get prepared(){return !!prepared;},get tensorReady(){return !!tensor;}};
})();