/* MUKUL site-wide Google Translate integration.
   Native Bangla/English content and existing language controls remain intact.
   Translation is user-initiated; Google may process page text when selected. */
(function () {
  "use strict";
  if (window.__mukulTranslateLoaded) return;
  window.__mukulTranslateLoaded = true;

  var mount = document.createElement("div");
  mount.id = "mukul-google-translate";
  mount.setAttribute("aria-label", "Translate this page");
  mount.innerHTML = '<span class="mukul-translate-label">🌐 Translate</span><div id="google_translate_element"></div>';
  var style = document.createElement("style");
  style.textContent = [
    "#mukul-google-translate{position:fixed;right:14px;bottom:14px;z-index:9998;display:flex;align-items:center;gap:8px;max-width:calc(100vw - 28px);padding:8px 10px;background:#fff;border:1px solid #dce6df;border-radius:14px;box-shadow:0 5px 22px rgba(22,62,42,.16);font:600 12px/1.2 Arial,sans-serif;color:#174c35}",
    "#mukul-google-translate .mukul-translate-label{white-space:nowrap}",
    "#mukul-google-translate .goog-te-gadget{font:12px Arial,sans-serif;color:#52665a}",
    "#mukul-google-translate .goog-te-gadget-simple{border:1px solid #cbd9cf!important;border-radius:9px;padding:6px 8px;background:#f8fbf5}",
    "#mukul-google-translate .goog-te-gadget-simple .goog-te-menu-value{color:#174c35}",
    "#mukul-google-translate img{display:inline!important;vertical-align:middle}",
    "body{top:0!important}",
    "@media(max-width:480px){#mukul-google-translate{right:9px;bottom:9px;padding:7px 8px;gap:5px}#mukul-google-translate .mukul-translate-label{font-size:11px}}",
    /* Some MUKUL page styles intentionally hide the legacy translator mount. Override only inside this widget. */
    "#mukul-google-translate #google_translate_element{display:block!important;visibility:visible!important;}",
    "#mukul-google-translate .goog-te-gadget{display:block!important;visibility:visible!important;font:12px Arial,sans-serif!important;}",
    "#mukul-google-translate .goog-te-gadget span{display:inline!important;visibility:visible!important;}",
    "#mukul-google-translate .goog-te-gadget-simple{display:inline-block!important;visibility:visible!important;}"
  ].join("");
  document.head.appendChild(style);
  document.body.appendChild(mount);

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
