/* MUKUL site-wide Google Translate integration.
   Native Bangla/English content and existing language controls remain intact.
   Translation is user-initiated; Google may process page text when selected. */
(function () {
  "use strict";
  if (window.__mukulTranslateLoaded) return;
  window.__mukulTranslateLoaded = true;

  var mount = document.createElement("div");
  mount.id = "mukul-google-translate";
  mount.setAttribute("aria-label", "Read this page in your language");
  mount.innerHTML = '<div class="mukul-translate-inner"><span class="mukul-translate-label">Read this page in your language / আপনার ভাষায় পড়ুন</span><div id="google_translate_element"></div></div>';
  var style = document.createElement("style");
  style.textContent = [
    "#mukul-google-translate{position:relative;z-index:20;width:100%;box-sizing:border-box;padding:12px 20px;background:linear-gradient(110deg,#eef6ff,#f0faf6);border-bottom:1px solid #dce6df;font:600 13px/1.35 Arial,sans-serif;color:#174c35}",
    "#mukul-google-translate .mukul-translate-inner{max-width:1200px;margin:0 auto;display:flex;align-items:center;justify-content:flex-end;gap:12px;flex-wrap:wrap}",
    "#mukul-google-translate .mukul-translate-label{white-space:normal;font-weight:750}",
    "#mukul-google-translate .goog-te-gadget{font:12px Arial,sans-serif;color:#52665a}",
    "#mukul-google-translate .goog-te-gadget-simple{border:1px solid #cbd9cf!important;border-radius:9px;padding:7px 10px;background:#fff;box-shadow:0 2px 7px rgba(22,62,42,.07)}",
    "#mukul-google-translate .goog-te-gadget-simple .goog-te-menu-value{color:#174c35}",
    "#mukul-google-translate img{display:inline!important;vertical-align:middle}",
    "body{top:0!important}",
    "@media(max-width:600px){#mukul-google-translate{padding:11px 14px}#mukul-google-translate .mukul-translate-inner{justify-content:flex-start;gap:7px}#mukul-google-translate .mukul-translate-label{font-size:12px}#mukul-google-translate .goog-te-gadget-simple{max-width:100%}}",
    /* Some MUKUL page styles intentionally hide the legacy translator mount. Override only inside this widget. */
    "#mukul-google-translate #google_translate_element{display:block!important;visibility:visible!important;}",
    "#mukul-google-translate .goog-te-gadget{display:block!important;visibility:visible!important;font:12px Arial,sans-serif!important;}",
    "#mukul-google-translate .goog-te-gadget span{display:inline!important;visibility:visible!important;}",
    "#mukul-google-translate .goog-te-gadget-simple{display:inline-block!important;visibility:visible!important;}"
  ].join("");
  document.head.appendChild(style);
  var header = document.querySelector(".site-header, .header, .mukul-shared-header, header");
  if (header && header.parentNode) header.parentNode.insertBefore(mount, header.nextSibling);
  else document.body.insertBefore(mount, document.body.firstChild);

  window.googleTranslateElementInit = function () {
    if (!window.google || !google.translate || !google.translate.TranslateElement) return;
    new google.translate.TranslateElement({
      pageLanguage: "en",
      includedLanguages: "bn,en,hi,ur,ar,ne,id,ms,th,vi,zh-CN,ja,ko,fr,de,es,pt,ru,si,ta,te",
      autoDisplay: false,
      layout: google.translate.TranslateElement.InlineLayout.SIMPLE
    }, "google_translate_element");
  };

  var script = document.createElement("script");
  script.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
  script.async = true;
  script.onerror = function () {
    var target = document.getElementById("google_translate_element");
    if (target) target.textContent = "Translation service unavailable";
  };
  document.head.appendChild(script);
})();
