/* MUKUL crop/photo context guard.
 * The selected crop is user-provided; this browser-only check does not identify crop species.
 * Require an explicit user confirmation before photos can be attached to a crop-specific report.
 */
(function () {
  "use strict";
  const form = document.getElementById("crop-help-form");
  const crop = document.getElementById("help-crop");
  const photos = document.getElementById("crop-photos");
  const report = document.getElementById("crop-help-result");
  if (!form || !crop || !photos || !report) return;

  const confirmation = document.getElementById("crop-photo-crop-confirm");
  const message = document.getElementById("crop-photo-crop-warning");
  if (!confirmation || !message) return;

  const isBn = () => (document.documentElement.lang || "").toLowerCase().startsWith("bn");
  const cropLabel = () => {
    const option = crop.selectedOptions && crop.selectedOptions[0];
    return option ? (isBn() ? option.dataset.bn || option.textContent : option.dataset.en || option.textContent) : crop.value;
  };
  function resetConfirmation() {
    confirmation.checked = false;
    message.hidden = true;
    message.textContent = "";
  }
  crop.addEventListener("change", resetConfirmation);
  photos.addEventListener("change", resetConfirmation);

  form.addEventListener("submit", function (event) {
    const selectedPhotos = Array.from(photos.files || []).filter(file => file.type.startsWith("image/"));
    if (selectedPhotos.length && !confirmation.checked) {
      event.preventDefault();
      event.stopImmediatePropagation();
      message.hidden = false;
      message.textContent = isBn()
        ? "রিপোর্ট তৈরি হয়নি। নির্বাচিত ফসলের নামের সঙ্গে প্রতিটি ছবির ফসল মিলিয়ে দেখে নিশ্চিতকরণ বক্সে টিক দিন। MUKUL ছবি দেখে ফসলের প্রজাতি যাচাই করে না।"
        : "Report not generated. Check that every selected photo shows the crop chosen above, then confirm. MUKUL does not identify crop species from photos.";
      confirmation.focus();
      return;
    }
    const selectedCrop = crop.value;
    const selectedCropLabel = cropLabel();
    const photoNames = selectedPhotos.map(file => file.name);
    window.setTimeout(() => {
      if (!report.textContent.trim()) return;
      const old = report.querySelector(".crop-photo-context-note");
      if (old) old.remove();
      const note = document.createElement("p");
      note.className = "crop-photo-context-note photo-quality-note";
      note.textContent = isBn()
        ? "ফসলের প্রেক্ষাপট: ব্যবহারকারী নির্বাচিত ফসল—" + selectedCropLabel + "। নির্বাচিত ছবিগুলো এই ফসলের বলে ব্যবহারকারী নিশ্চিত করেছেন। MUKUL ছবির ভেতর থেকে ফসলের প্রজাতি শনাক্ত বা এই নিশ্চিতকরণ স্বাধীনভাবে যাচাই করেনি। রিপোর্টে সংযুক্ত ছবি: " + (photoNames.join(", ") || "কোনো স্থির ছবি নেই") + "।"
        : "Crop context: user-selected crop — " + selectedCropLabel + ". The user confirmed that the selected photos show this crop. MUKUL has not independently identified or verified crop species from image content. Photos attached to this report: " + (photoNames.join(", ") || "no still photos") + ".";
      report.prepend(note);
      report.dataset.userSelectedCrop = selectedCrop;
      report.dataset.photoCropConfirmed = selectedPhotos.length ? "true" : "not-applicable";
    }, 0);
  }, true);
})();
