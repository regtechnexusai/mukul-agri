(function () {
  'use strict';

  if (window.__mukulVoiceLearningLoaded) return;
  window.__mukulVoiceLearningLoaded = true;

  var main = document.querySelector('main');
  if (!main || document.querySelector('[data-mukul-voice-control]')) return;

  var speech = window.speechSynthesis;
  var Utterance = window.SpeechSynthesisUtterance;
  var language = function () {
    var bodyLang = (document.body && document.body.getAttribute('data-lang') || '').toLowerCase();
    var htmlLang = (document.documentElement.lang || '').toLowerCase();
    return bodyLang.indexOf('bn') === 0 || htmlLang.indexOf('bn') === 0 ? 'bn' : 'en';
  };

  var style = document.createElement('style');
  style.textContent = [
    '.mukul-voice-controls{display:flex;align-items:center;flex-wrap:wrap;gap:10px;margin:14px 0 20px}',
    '.mukul-voice-button{display:inline-flex;align-items:center;gap:8px;border:1px solid #174c35;border-radius:999px;padding:10px 16px;background:#174c35;color:#fff;font:inherit;font-size:14px;font-weight:700;cursor:pointer;box-shadow:0 2px 5px rgba(20,60,40,.12)}',
    '.mukul-voice-button:hover:not(:disabled){background:#276847}',
    '.mukul-voice-button:focus-visible{outline:3px solid #a9c5b4;outline-offset:3px}',
    '.mukul-voice-button[aria-pressed=true]{background:#8b3d2c;border-color:#8b3d2c}',
    '.mukul-voice-button:disabled{opacity:.55;cursor:not-allowed}',
    '.mukul-voice-status{font-size:12px;line-height:1.5;color:#5e7065}',
    '@media(max-width:600px){.mukul-voice-controls{align-items:flex-start}.mukul-voice-status{flex-basis:100%}}'
  ].join('');
  document.head.appendChild(style);

  var controls = document.createElement('div');
  controls.className = 'mukul-voice-controls';
  controls.setAttribute('data-mukul-voice-control', '');
  var button = document.createElement('button');
  button.type = 'button';
  button.className = 'mukul-voice-button';
  button.setAttribute('aria-pressed', 'false');
  var status = document.createElement('span');
  status.className = 'mukul-voice-status';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  controls.appendChild(button);
  controls.appendChild(status);

  var hero = main.querySelector('.hero') || main;
  var headings = hero.querySelectorAll('h1');
  var anchor = headings.length ? headings[headings.length - 1] : hero.firstElementChild;
  if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(controls, anchor.nextSibling);
  else main.insertBefore(controls, main.firstChild);

  var speaking = false;
  var activeLanguage = language();
  var utteranceSequence = 0;

  function label() {
    var lang = language();
    button.textContent = speaking
      ? (lang === 'bn' ? '■ শোনা বন্ধ করুন' : '■ Stop reading')
      : (lang === 'bn' ? '🔊 এই নির্দেশিকা শুনুন' : '🔊 Listen to this guide');
    button.setAttribute('aria-pressed', String(speaking));
  }

  function message(en, bn) {
    status.textContent = language() === 'bn' ? bn : en;
  }

  function stopReading(showMessage) {
    utteranceSequence += 1;
    if (speech && typeof speech.cancel === 'function') speech.cancel();
    speaking = false;
    label();
    if (showMessage !== false) message('Reading stopped.', 'পড়া বন্ধ করা হয়েছে।');
  }

  function readableText() {
    var clone = main.cloneNode(true);
    clone.querySelectorAll('header,footer,nav,button,select,input,textarea,script,style,.lang,.language,.hero-actions,.mukul-voice-controls,[aria-hidden="true"],[hidden]')
      .forEach(function (node) { node.remove(); });

    var lang = language();
    clone.querySelectorAll('.en,.bn').forEach(function (node) {
      if (!node.classList.contains(lang)) node.remove();
    });

    return (clone.innerText || clone.textContent || '').replace(/\\s+/g, ' ').trim();
  }

  function startReading() {
    if (!speech || !Utterance || typeof speech.speak !== 'function') {
      message('Audio reading is not supported by this browser.', 'এই ব্রাউজারে অডিও পাঠ সুবিধা নেই।');
      return;
    }

    var text = readableText();
    if (!text) {
      message('No readable guide text was found.', 'শোনার মতো কোনো লেখা পাওয়া যায়নি।');
      return;
    }

    var lang = language();
    var utterance = new Utterance(text);
    utterance.lang = lang === 'bn' ? 'bn-BD' : 'en-US';
    utterance.rate = 0.92;
    utterance.pitch = 1;

    var voices = typeof speech.getVoices === 'function' ? speech.getVoices() : [];
    if (!Array.isArray(voices)) voices = [];
    var voice = voices.find(function (item) {
      return (item.lang || '').toLowerCase().indexOf(lang) === 0;
    });
    if (voice) utterance.voice = voice;

    var sequence = ++utteranceSequence;
    utterance.onend = function () {
      if (sequence !== utteranceSequence) return;
      speaking = false;
      label();
      message('Finished reading this guide.', 'এই নির্দেশিকাটি পড়া শেষ হয়েছে।');
    };
    utterance.onerror = function () {
      if (sequence !== utteranceSequence) return;
      speaking = false;
      label();
      message('Audio playback could not continue. Check your device speech settings.', 'অডিও চালানো যায়নি। ডিভাইসের স্পিচ সেটিংস পরীক্ষা করুন।');
    };

    if (typeof speech.cancel === 'function') speech.cancel();
    speaking = true;
    label();
    if (lang === 'bn' && !voice) {
      message('No Bengali voice was reported by this browser; your device may use its default voice.', 'এই ব্রাউজারে বাংলা কণ্ঠ পাওয়া যায়নি; ডিভাইসের ডিফল্ট কণ্ঠ ব্যবহার হতে পারে।');
    } else {
      message('Reading this guide aloud…', 'নির্দেশিকাটি পড়ে শোনানো হচ্ছে…');
    }

    try {
      speech.speak(utterance);
    } catch (error) {
      speaking = false;
      label();
      message('Audio playback is unavailable on this device.', 'এই ডিভাইসে অডিও চালানো যাচ্ছে না।');
    }
  }

  button.addEventListener('click', function () {
    if (speaking) stopReading(true);
    else startReading();
  });

  if (!speech || !Utterance) {
    button.disabled = true;
    message('Audio reading is not supported by this browser.', 'এই ব্রাউজারে অডিও পাঠ সুবিধা নেই।');
  }

  label();
  if (typeof MutationObserver === 'function') {
    var observer = new MutationObserver(function () {
      var nextLanguage = language();
      if (nextLanguage !== activeLanguage) {
        activeLanguage = nextLanguage;
        if (speaking) stopReading(false);
        label();
        message('Language changed. Press Listen to hear this guide in the selected language.', 'ভাষা পরিবর্তিত হয়েছে। নির্বাচিত ভাষায় শুনতে নির্দেশিকা শুনুন চাপুন।');
      }
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    if (document.body) observer.observe(document.body, { attributes: true, attributeFilter: ['data-lang'] });
  }
  window.addEventListener('pagehide', function () { if (speaking) stopReading(false); });
})();
