(function(){
"use strict";
const $=id=>document.getElementById(id);
const photoInput=$("crop-photos"),cropInput=$("help-crop"),subjectInput=$("mukul-photo-part");
const canvas=$("mukul-prepared-canvas"),preview=$("mukul-prepared-preview-wrap");
const metrics=$("mukul-prepared-metrics"),status=$("mukul-prepared-status");
const tensorButton=$("mukul-prepare-local-tensor"),addButton=$("mukul-add-prepared-sample");
const exportButton=$("mukul-export-prepared-samples"),clearButton=$("mukul-clear-prepared-samples");
const list=$("mukul-prepared-sample-list"),count=$("mukul-prepared-sample-count");
const SIZE=224,MAX_BYTES=10*1024*1024,MAX_PIXELS=40000000;
const MEAN=[.485,.456,.406],STD=[.229,.224,.225];
let prepared=null,tensor=null,samples=[];
const bn=()=>document.documentElement.lang==="bn";
const say=(en,bnText)=>bn()?bnText:en;
function setStatus(en,bnText,isError=false){status.textContent=say(en,bnText);status.style.color=isError?"#a12622":"";}
function buttons(){
 const ready=!!prepared&&!!cropInput.value&&!!subjectInput.value;
 tensorButton.disabled=!(ready&&subjectInput.value==="leaf");
 addButton.disabled=!ready;
 exportButton.disabled=!samples.length;clearButton.disabled=!samples.length;
}
function reset(){prepared=null;tensor=null;preview.hidden=true;metrics.textContent="—";status.textContent="";buttons();}
function quality(data){
 const px=data.data,w=data.width,h=data.height,gray=new Float32Array(w*h);let sum=0;
 for(let p=0,i=0;p<px.length;p+=4,i++){const y=.299*px[p]+.587*px[p+1]+.114*px[p+2];gray[i]=y;sum+=y;}
 const brightness=sum/(w*h);let s=0,s2=0,n=0;
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x,v=gray[i-1]+gray[i+1]+gray[i-w]+gray[i+w]-4*gray[i];s+=v;s2+=v*v;n++;}
 const mean=s/n,sharpness=Math.max(0,s2/n-mean*mean),warnings=[];
 if(brightness<55)warnings.push(say("Too dark; retake in daylight.","ছবি খুব অন্ধকার; দিনের আলোতে আবার তুলুন।"));
 if(brightness>220)warnings.push(say("Overexposed; reduce the light.","ছবি অতিরিক্ত উজ্জ্বল; আলো কমিয়ে তুলুন।"));
 if(sharpness<45)warnings.push(say("May be blurry; hold the camera steady.","ছবি ঝাপসা হতে পারে; ক্যামেরা স্থির রাখুন।"));
 return {brightness,sharpness,warnings};
}
async function prepare(file){
 if(!file)throw new Error(say("Choose a photo first.","প্রথমে একটি ছবি নির্বাচন করুন।"));
 if(!["image/jpeg","image/png","image/webp"].includes(file.type))throw new Error(say("JPEG, PNG or WebP only.","শুধু JPEG, PNG বা WebP গ্রহণযোগ্য।"));
 if(file.size>MAX_BYTES)throw new Error(say("Photo exceeds 10 MB.","ছবির আকার ১০ MB-এর বেশি।"));
 if(typeof createImageBitmap!=="function")throw new Error(say("Image preparation is unsupported in this browser.","এই ব্রাউজারে image preparation সমর্থিত নয়।"));
 const bitmap=await createImageBitmap(file);
 try{
  if(!bitmap.width||!bitmap.height||bitmap.width*bitmap.height>MAX_PIXELS)throw new Error(say("Image resolution is too large.","ছবির resolution খুব বড়।"));
  const side=Math.min(bitmap.width,bitmap.height),sx=(bitmap.width-side)/2,sy=(bitmap.height-side)/2;
  const ctx=canvas.getContext("2d",{willReadFrequently:true});
  ctx.clearRect(0,0,SIZE,SIZE);ctx.drawImage(bitmap,sx,sy,side,side,0,0,SIZE,SIZE);
  const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error("JPEG encoding failed.")),"image/jpeg",.9));
  const q=quality(ctx.getImageData(0,0,SIZE,SIZE));
  prepared={blob,fileName:file.name,brightness:q.brightness,sharpness:q.sharpness};
  tensor=null;preview.hidden=false;
  metrics.textContent="Brightness: "+q.brightness.toFixed(1)+"/255 · Laplacian variance: "+q.sharpness.toFixed(2)+(q.warnings.length?"\n"+q.warnings.join("\n"):"");
  setStatus("Prepared JPEG created locally; original EXIF/GPS metadata was not copied.","প্রস্তুতকৃত JPEG এই ডিভাইসে তৈরি হয়েছে; মূল EXIF/GPS metadata কপি করা হয়নি।");
  buttons();
 }finally{bitmap.close();}
}
function extractNormalizedCHWTensor(){
 const data=canvas.getContext("2d",{willReadFrequently:true}).getImageData(0,0,SIZE,SIZE).data;
 const plane=SIZE*SIZE,out=new Float32Array(3*plane);
 for(let p=0,i=0;p<data.length;p+=4,i++){out[i]=(data[p]/255-MEAN[0])/STD[0];out[plane+i]=(data[p+1]/255-MEAN[1])/STD[1];out[2*plane+i]=(data[p+2]/255-MEAN[2])/STD[2];}
 return out;
}
function cropContext(){
 const val=id=>$(id)?$(id).value:"";
 const crop=val("help-crop");return {crop,crop_family:["mango","banana","papaya","guava","litchi","jackfruit","citrus","malta","fruit"].includes(crop)?"fruit_orchard":["tomato","brinjal","chilli","potato","onion","garlic","cabbage","cauliflower","cucumber","pumpkin","bottle_gourd","okra","bitter_gourd","vegetables"].includes(crop)?"vegetable":["ginger","turmeric","betel","flowers_nursery"].includes(crop)?"spice_or_other_horticulture":crop==="rice"?"rice":"field_or_other",observation:val("help-symptom"),region:val("help-region"),district_upazila:val("help-district").trim(),growing_season:val("help-season"),crop_variety:val("help-variety").trim(),growth_stage:val("help-stage"),water_soil_condition:val("help-field-condition"),bangladesh_field:!!($("mukul-bangladesh-field")&&$("mukul-bangladesh-field").checked)};
}
function render(){
 list.replaceChildren();count.textContent=say("Samples in this session: ","এই সেশনে নমুনা: ")+samples.length;
 samples.forEach((sample,index)=>{
  const row=document.createElement("div");row.className="sample";
  const img=document.createElement("img");img.src=sample.image.jpeg_data_url;img.alt="Prepared crop sample";img.width=64;img.height=64;
  const info=document.createElement("div"),title=document.createElement("strong"),detail=document.createElement("small");
  title.textContent=sample.crop_context.crop+" · "+sample.image.subject;detail.textContent=sample.sample_id;info.append(title,detail);
  const remove=document.createElement("button");remove.type="button";remove.className="secondary";remove.textContent=say("Remove","সরান");remove.addEventListener("click",()=>{samples.splice(index,1);render();});
  row.append(img,info,remove);list.append(row);
 });buttons();
}
function toDataUrl(blob){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result));r.onerror=()=>reject(new Error("Could not read prepared JPEG."));r.readAsDataURL(blob);});}
async function addSample(){
 if(!prepared||!cropInput.value||!subjectInput.value)throw new Error(say("Select crop, subject and photo.","ফসল, ছবির বিষয় ও ছবি নির্বাচন করুন।"));
 const data=await toDataUrl(prepared.blob);
 samples.push({sample_id:(window.crypto&&window.crypto.randomUUID)?window.crypto.randomUUID():"MUKUL-"+Date.now().toString(36),captured_date:new Date().toISOString(),privacy:{exif_stripped:true,stored_locally:true,transmission:"none",storage_scope:"in_memory_browser_session"},image:{file_name:prepared.fileName,width:SIZE,height:SIZE,format:"image/jpeg",subject:subjectInput.value,brightness:Number(prepared.brightness.toFixed(3)),sharpness:Number(prepared.sharpness.toFixed(3)),jpeg_data_url:data},crop_context:cropContext(),labels:{expert_verified_reference:cropInput.value==="rice"&&$("mukul-reference-label")?$("mukul-reference-label").value:"not-applicable-or-not-verified",verification_status:"user_supplied_not_independently_verified"},model_test:{target_model:"not_connected",model_status:"not_connected",tensor_prepared:!!tensor,input_size:[1,3,SIZE,SIZE],input_layout:"NCHW",input_dtype:"float32",prediction:null,diagnosis:false},responsible_use:{experimental:true,diagnosis:false,statement:"Experimental class estimates only; not a plant disease diagnosis. No pesticide or fertilizer dosage."}});
 render();setStatus("Sample added to browser memory only.","নমুনা শুধু এই ব্রাউজার সেশনে যোগ হয়েছে।");
}
function exportJson(){
 const payload={dataset_name:"MUKUL Crop Image Research Dataset",schema_version:"1.0.0",exported_at:new Date().toISOString(),processing:{location:"browser_only",image_size:[SIZE,SIZE],image_format:"image/jpeg",jpeg_quality:.9,metadata_stripped:true,color_space:"RGB",tensor_layout:"NCHW",tensor_dtype:"float32",imagenet_normalization:{mean:MEAN,std:STD}},responsible_use:{experimental:true,diagnosis:false,advisory:"For severe or spreading symptoms contact BRRI, BARI, DAE, a local agricultural extension officer or Bangladesh Agriculture Call Center 16123. No pesticide or fertilizer dosage is provided."},sample_count:samples.length,samples};
 const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="mukul-crop-image-dataset-"+new Date().toISOString().slice(0,10)+".json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
photoInput.addEventListener("change",async()=>{reset();const files=Array.from(photoInput.files||[]);if(!files.length)return;if(files.length>5){setStatus("Select up to five photos.","সর্বোচ্চ পাঁচটি ছবি নির্বাচন করুন।",true);photoInput.value="";return;}if(files.some(f=>f.size>MAX_BYTES)){setStatus("Each photo must be 10 MB or less.","প্রতিটি ছবির আকার ১০ MB বা কম হতে হবে।",true);photoInput.value="";return;}try{await prepare(files[0]);}catch(e){setStatus(e.message||String(e),"",true);reset();}});
cropInput.addEventListener("change",buttons);
subjectInput.addEventListener("change",()=>{tensor=null;buttons();});
tensorButton.addEventListener("click",()=>{if(!prepared||subjectInput.value!=="leaf")return;try{tensor=extractNormalizedCHWTensor();setStatus("Local Float32 NCHW tensor [1,3,224,224] prepared. No model inference or diagnosis was run.","স্থানীয় Float32 NCHW tensor [1,3,224,224] প্রস্তুত। কোনো model inference বা রোগ নির্ণয় করা হয়নি।");}catch(e){setStatus(e.message||String(e),"",true);}});
addButton.addEventListener("click",async()=>{try{await addSample();}catch(e){setStatus(e.message||String(e),"",true);}});
exportButton.addEventListener("click",()=>{if(samples.length)exportJson();});
clearButton.addEventListener("click",()=>{samples=[];render();setStatus("Session samples cleared.","সেশনের নমুনা মুছে ফেলা হয়েছে।");});
render();buttons();
window.__mukulCropImagePreparation={get sampleCount(){return samples.length;},get prepared(){return !!prepared;},get tensorReady(){return !!tensor;}};
})();