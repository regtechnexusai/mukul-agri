/* MUKUL Crop Help report correction layer.
 * Enhances the existing generated report after the existing form handler runs.
 * No new form, upload endpoint, API, storage, or backend is introduced.
 */
(function () {
  "use strict";

  const form = document.getElementById("crop-help-form");
  const report = document.getElementById("crop-help-result");
  const photoInput = document.getElementById("crop-photos");
  const videoInput = document.getElementById("crop-video-file");
  const qualityResults = document.getElementById("photo-quality-results");
  if (!form || !report || !photoInput || !qualityResults) return;

  let reportPhotoUrls = [];
  const isBangla = () => (document.documentElement.lang || "").toLowerCase().startsWith("bn");
  const text = (en, bn) => isBangla() ? bn : en;

  function el(tag, className, content) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content !== undefined) node.textContent = content;
    return node;
  }

  function correctCropContext(crop) {
    if (crop === "rice") return;
    report.querySelectorAll("li strong").forEach(label => {
      if (/rice season|ধানের মৌসুম/i.test(label.textContent)) {
        label.textContent = text("Growing season: ", "ফসলের মৌসুম: ");
      }
    });
    report.querySelectorAll("p").forEach(paragraph => {
      if (/ধানের মৌসুম|rice season/i.test(paragraph.textContent)) {
        paragraph.textContent = text(
          "Local context: District/upazila, crop season, crop name/variety and crop age help an extension officer verify locally relevant guidance.",
          "স্থানীয় প্রেক্ষাপট: জেলা/উপজেলা, ফসলের মৌসুম, ফসলের নাম/জাত এবং ফসলের বয়স জানালে স্থানীয়ভাবে প্রাসঙ্গিক নির্দেশনা যাচাই করা সহজ হবে।"
        );
      }
    });
  }

  function applyCropSpecificGuidance(crop) {
    // Papaya pest-inspection guidance is relevant only to the visible-pest symptom.
    // For all other symptoms, retain the shared symptom-specific checklist.
    const symptom = document.getElementById("help-symptom")?.value || "";
    if (crop !== "papaya" || symptom !== "pests") return;
    const heading = Array.from(report.querySelectorAll("h5")).find(node =>
      /What else to check|সমস্যা বুঝতে আরও যা যাচাই করবেন/i.test(node.textContent)
    );
    const list = heading && heading.nextElementSibling;
    if (!list || list.tagName !== "UL") return;
    const guidance = isBangla() ? [
      "পাতার ওপর-নিচ, কচি ডগা, পাতার বোঁটা, কাণ্ড ও গাছের গোড়া পরীক্ষা করুন; পোকা, ডিম, জাল, আঠালো পদার্থ বা খাওয়ার দাগ খুঁজুন।",
      "ফল থাকলে ফলের গায়ে ছিদ্র, ক্ষত, পচন বা পোকা আছে কি না দেখুন। আক্রান্ত ও সুস্থ পেঁপে গাছ তুলনা করে পোকা ও ক্ষতির কাছের ছবি তুলুন।",
      "সন্দেহের ভিত্তিতে কীটনাশক স্প্রে করবেন না। স্থানীয় কৃষি সম্প্রসারণ সেবার পরামর্শ নিন; চিকিৎসা সুপারিশ করা হলে কেবল অনুমোদিত পণ্যের লেবেল অনুসরণ করুন।"
    ] : [
      "Inspect the upper and lower leaf surfaces, tender growing tips, petioles, stems and plant base for insects, eggs, webbing, sticky residue or feeding marks.",
      "If fruit is present, check for holes, lesions, rotting or insects. Compare affected and healthy papaya plants and photograph the insect and damage close up.",
      "Do not spray based only on a suspected pest. Seek local extension advice and follow only the legally approved product label if treatment is advised."
    ];
    list.replaceChildren(...guidance.map(item => el("li", "", item)));
  }

  function addPhotoEvidence() {
    reportPhotoUrls.forEach(url => URL.revokeObjectURL(url));
    reportPhotoUrls = [];
    const files = Array.from(photoInput.files || []).filter(file => file.type.startsWith("image/")).slice(0, 5);
    const video = videoInput && videoInput.files && videoInput.files[0];
    const section = el("section", "report-photo-evidence");
    section.append(el("h5", "", text("Selected photos and on-device quality check", "নির্বাচিত ছবি ও ডিভাইসে ছবির মান পরীক্ষা")));

    if (!files.length) {
      section.append(el("p", "", text(
        video ? "No still photos were selected. A video was selected; it is not embedded in this PDF report." : "No still photos were selected for this report.",
        video ? "কোনো স্থির ছবি নির্বাচন করা হয়নি। একটি ভিডিও নির্বাচন করা হয়েছে; এটি এই PDF রিপোর্টে সংযুক্ত করা হয়নি।" : "এই রিপোর্টের জন্য কোনো স্থির ছবি নির্বাচন করা হয়নি।"
      )));
      report.append(section);
      return;
    }

    const qualityByName = new Map();
    qualityResults.querySelectorAll(".photo-quality-card").forEach(card => {
      const name = card.querySelector("strong")?.textContent?.trim();
      const result = Array.from(card.querySelectorAll("p")).map(p => p.textContent.trim()).filter(Boolean).join(" ");
      if (name) qualityByName.set(name, result || text("Quality check result unavailable.", "ছবির মান পরীক্ষার ফল পাওয়া যায়নি।"));
    });

    section.append(el("p", "", text(
      "The following selected photos are included in the print / Save as PDF report. Quality results are heuristic only, not disease evidence.",
      "নিচের নির্বাচিত ছবিগুলো Print / Save as PDF রিপোর্টে সংযুক্ত থাকবে। ছবির মানের ফল কেবল আনুমানিক সূচক, রোগের প্রমাণ নয়।"
    )));
    const grid = el("div", "report-photo-grid");
    grid.style.cssText = "display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;margin:12px 0";
    files.forEach(file => {
      const figure = el("figure", "report-photo");
      figure.style.cssText = "margin:0;padding:9px;border:1px solid #dce6df;border-radius:10px;break-inside:avoid;page-break-inside:avoid";
      const url = URL.createObjectURL(file);
      reportPhotoUrls.push(url);
      const img = el("img");
      img.src = url;
      img.alt = file.name || text("Selected crop photo", "নির্বাচিত ফসলের ছবি");
      img.style.cssText = "display:block;width:100%;max-height:260px;object-fit:contain;background:#f4f8f2;border-radius:7px";
      figure.append(img, el("figcaption", "", file.name || text("Selected photo", "নির্বাচিত ছবি")));
      figure.append(el("p", "report-photo-quality", qualityByName.get(file.name) || text(
        "On-device photo quality check was not run for this image.",
        "এই ছবির জন্য ডিভাইসে ছবির মান পরীক্ষা চালানো হয়নি।"
      )));
      grid.append(figure);
    });
    section.append(grid);
    section.append(el("p", "photo-quality-note", text(
      "Photo quality checks estimate dimensions, brightness and sharpness only. A passed result does not establish diagnostic adequacy. Photos are attached from this browser session; this report code does not upload them.",
      "ছবির মান পরীক্ষা শুধু মাপ, আলো ও স্পষ্টতার আনুমানিক সূচক দেয়। পরীক্ষায় উত্তীর্ণ হওয়া রোগ শনাক্তের উপযোগিতা নিশ্চিত করে না। এই ব্রাউজার সেশনের নির্বাচিত ছবি রিপোর্টে যুক্ত করা হয়েছে; এই রিপোর্ট কোড ছবি আপলোড করে না।"
    )));
    report.append(section);
  }

  function addOnnxPrivacyNote() {
    const state = window.__mukulImageAnalysisStatus || {};
    if (!state.onnxRan) return;
    report.append(el("p", "photo-quality-note", text(
      "ONNX inference ran on this device. The first run may download the ONNX runtime and model from their external providers. The selected photo is processed locally by the model; this statement does not mean the runtime/model download was offline.",
      "ONNX পরীক্ষা এই ডিভাইসে চালানো হয়েছে। প্রথমবার ONNX runtime ও model বহিরাগত provider থেকে ডাউনলোড হতে পারে। নির্বাচিত ছবি মডেলটি ডিভাইসেই প্রক্রিয়া করে; এর অর্থ runtime/model ডাউনলোডও অফলাইনে হয়েছে—এমন নয়।"
    )));
  }

  function enhanceReport() {
    if (!report.textContent.trim()) return;
    const crop = document.getElementById("help-crop")?.value || "";
    correctCropContext(crop);
    applyCropSpecificGuidance(crop);
    addPhotoEvidence();
    addOnnxPrivacyNote();
  }

  // Run after the existing synchronous report renderer; its business logic stays intact.
  form.addEventListener("submit", function () {
    window.setTimeout(enhanceReport, 0);
  }, true);

  window.addEventListener("beforeunload", function () {
    reportPhotoUrls.forEach(url => URL.revokeObjectURL(url));
    reportPhotoUrls = [];
  });
})();
