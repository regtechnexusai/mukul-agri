/* Crop-aware UI extension. Keeps protected core business and AI modules untouched. */
(function(){
 "use strict";
 const crop=document.getElementById("help-crop");
 const season=document.getElementById("help-season");
 const onnx=document.getElementById("mukul-run-onnx");
 const reference=document.getElementById("mukul-reference-label");
 if(!crop)return;
 const bn=()=>document.documentElement.lang==="bn"||document.documentElement.lang.startsWith("bn");
 function updateSeason(){
  if(!season)return;
  const rice=crop.value==="rice",lang=bn(),current=season.value;
  const rows=rice?[
   ["unknown",lang?"নিশ্চিত নই / প্রযোজ্য নয়":"Not sure / not applicable"],
   ["boro",lang?"বোরো":"Boro"],["aus",lang?"আউশ":"Aus"],["aman",lang?"আমন":"Aman"],
   ["other",lang?"অন্যান্য মৌসুম":"Other season"]
  ]:[
   ["unknown",lang?"নিশ্চিত নই":"Not sure"],
   ["rabi",lang?"রবি":"Rabi"],["kharif_1",lang?"খরিফ-১":"Kharif-1"],
   ["kharif_2",lang?"খরিফ-২":"Kharif-2"],
   ["year_round",lang?"সারা বছর / বহুবর্ষজীবী":"Year-round / perennial"],
   ["other",lang?"অন্যান্য মৌসুম":"Other season"]
  ];
  season.replaceChildren(...rows.map(([value,label])=>{const o=document.createElement("option");o.value=value;o.textContent=label;return o;}));
  season.value=rows.some(([value])=>value===current)?current:"unknown";
 }
 function updateRiceOnly(){
  const rice=crop.value==="rice";
  if(onnx){onnx.disabled=!rice;onnx.setAttribute("aria-disabled",String(!rice));}
  if(reference){const wrap=reference.closest(".ai-controls > div");if(wrap)wrap.hidden=!rice;}
  const compare=document.getElementById("mukul-run-compare");if(compare)compare.disabled=true;
  const note=document.getElementById("mukul-onnx-result");
  if(note&&!rice)note.textContent=bn()?"এই ONNX মডেল শুধু ধানের পাতার জন্য প্রশিক্ষিত। উদ্যান ফসলের ছবি দিয়ে এই মডেল চালানো যাবে না।":"This ONNX model is trained only for rice leaves. Do not run it on horticultural crop photos.";
 }
 crop.addEventListener("change",function(){updateSeason();updateRiceOnly();});
 /* Capture phase prevents the protected ONNX click handler from receiving non-rice clicks,
    including synthetic clicks that bypass the disabled button state. */
 if(onnx)onnx.addEventListener("click",function(event){if(crop.value!=="rice"){event.preventDefault();event.stopImmediatePropagation();updateRiceOnly();}},true);
 updateSeason();updateRiceOnly();
 new MutationObserver(updateSeason).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
})();