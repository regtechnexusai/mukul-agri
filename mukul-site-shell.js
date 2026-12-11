/* MUKUL shared site shell behaviour. Presentation only; page logic is untouched. */
(function () {
  "use strict";
  document.addEventListener("click", function (event) {
    var target = event.target;
    if (!(target instanceof Element)) return;
    var toggle = target.closest(".site-header .menu-toggle");
    var nav = document.querySelector(".site-header .main-nav");
    if (toggle && nav) {
      event.preventDefault();
      var isOpen = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(isOpen));
      toggle.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
      event.stopImmediatePropagation();
      return;
    }
    if (nav && nav.classList.contains("open") && target.closest(".site-header .main-nav a")) {
      nav.classList.remove("open");
      var button = document.querySelector(".site-header .menu-toggle");
      if (button) {
        button.setAttribute("aria-expanded", "false");
        button.setAttribute("aria-label", "Open menu");
      }
    }
  }, true);

  document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape") return;
    var nav = document.querySelector(".site-header .main-nav");
    var button = document.querySelector(".site-header .menu-toggle");
    if (nav) nav.classList.remove("open");
    if (button) {
      button.setAttribute("aria-expanded", "false");
      button.setAttribute("aria-label", "Open menu");
    }
  });

  function applyLanguage(value) {
    var combo = document.querySelector(".goog-te-combo");
    if (!combo) return false;
    combo.value = value;
    combo.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  }
  var language = document.querySelector(".site-header #language-select");
  if (language) {
    language.addEventListener("change", function () {
      var value = language.value === "bn" ? "bn" : "en";
      if (applyLanguage(value)) return;
      var attempts = 0;
      var retry = window.setInterval(function () {
        attempts += 1;
        if (applyLanguage(value) || attempts >= 20) window.clearInterval(retry);
      }, 250);
    });
  }
  var year = document.querySelector(".site-footer #year");
  if (year) year.textContent = String(new Date().getFullYear());
})();