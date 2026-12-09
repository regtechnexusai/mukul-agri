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
  var activeChunks = [];
  var activeChunkIndex = 0;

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
    activeChunks = [];
    activeChunkIndex = 0;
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

    return (clone.textContent || '').replace(/\s+/g, ' ').trim();
  }

  // Android speech engines can stop on long utterances. Queue short sentence-sized parts.
  function splitForSpeech(value) {
    var sentences = value.match(/[^.!?।]+(?:\.(?=\d)[^.!?।]*)*[.!?।]*/g) || [value];
    var chunks = [];
    sentences.forEach(function (sentence) {
      var part = sentence.trim();
      while (part.length > 180) {
        var cut = part.lastIndexOf(' ', 180);
        if (cut < 80) cut = 180;
        chunks.push(part.slice(0, cut).trim());
        part = part.slice(cut).trim();
      }
      if (part) chunks.push(part);
    });
    return chunks;
  }

  function finish(sequence) {
    if (sequence !== utteranceSequence) return;
    speaking = false;
    activeChunks = [];
    activeChunkIndex = 0;
    label();
    message('Finished reading this guide.', 'এই নির্দেশিকাটি পড়া শেষ হয়েছে।');
  }

  function speakNext(sequence, lang, voice) {
    if (sequence !== utteranceSequence || !speaking) return;
    if (activeChunkIndex >= activeChunks.length) {
      finish(sequence);
      return;
    }

    var utterance = new Utterance(activeChunks[activeChunkIndex]);
    utterance.lang = lang === 'bn' ? 'bn-BD' : 'en-US';
    utterance.rate = 0.92;
    utterance.pitch = 1;
    if (voice) utterance.voice = voice;

    utterance.onend = function () {
      if (sequence !== utteranceSequence) return;
      activeChunkIndex += 1;
      window.setTimeout(function () { speakNext(sequence, lang, voice); }, 120);
    };
    utterance.onerror = function (event) {
      if (sequence !== utteranceSequence) return;
      // "canceled"/"interrupted" can be emitted by Android while stopping or replacing speech.
      if (event && (event.error === 'canceled' || event.error === 'interrupted')) return;
      speaking = false;
      label();
      var detail = event && event.error ? ' (' + event.error + ')' : '';
      message(
        'Audio playback failed' + detail + '. Check Google speech voice data and try again.',
        'অডিও চালানো যায়নি। Google-এর বাংলা ভয়েস ডেটা পরীক্ষা করে আবার চেষ্টা করুন।'
      );
    };

    try {
      speech.speak(utterance);
    } catch (error) {
      speaking = false;
      label();
      message('Audio playback is unavailable on this device.', 'এই ডিভাইসে অডিও চালানো যাচ্ছে না।');
    }
  }

  function chooseVoice(lang) {
    var voices = typeof speech.getVoices === 'function' ? speech.getVoices() : [];
    if (!Array.isArray(voices)) voices = [];
    var target = lang === 'bn' ? 'bn-bd' : 'en-us';
    return voices.find(function (item) {
      return (item.lang || '').toLowerCase() === target;
    }) || voices.find(function (item) {
      return (item.lang || '').toLowerCase().indexOf(lang) === 0;
    }) || null;
  }

  function startReading() {
    if (!speech || !Utterance || typeof speech.speak !== 'function') {
      message('Audio reading is not supported by this browser.', 'এই ব্রাউজারে অডিও পাঠ সুবিধা নেই।');
      return;
    }

    var text = readableText();
    if (!text) {
      message('No readable guide text was found.', 'শোনার মতো কোনো লেখা পাওয়া যায়নি।');
      return;
    }

    var lang = language();
    activeChunks = splitForSpeech(text);
    activeChunkIndex = 0;
    var sequence = ++utteranceSequence;
    speaking = true;
    label();
    message('Preparing audio…', 'অডিও প্রস্তুত করা হচ্ছে…');

    // Android/Chrome may populate its voice list asynchronously.
    var started = false;
    function begin() {
      if (started || sequence !== utteranceSequence) return;
      started = true;
      if (speech.removeEventListener) speech.removeEventListener('voiceschanged', begin);
      var voice = chooseVoice(lang);
      if (lang === 'bn' && !voice) {
        message(
          'No Bengali voice is exposed by the browser. Check Google Bengali voice data.',
          'ব্রাউজারে বাংলা কণ্ঠ পাওয়া যায়নি। Google-এর বাংলা ভয়েস ডেটা পরীক্ষা করুন।'
        );
      } else {
        message('Reading this guide aloud…', 'নির্দেশিকাটি পড়ে শোনানো হচ্ছে…');
      }
      // Give Android's speech service time to clear a previous queue before starting.
      window.setTimeout(function () { speakNext(sequence, lang, voice); }, 180);
    }

    if (typeof speech.cancel === 'function') speech.cancel();
    if (speech.addEventListener) speech.addEventListener('voiceschanged', begin);
    window.setTimeout(begin, 900);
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
        message('Language changed. Press Listen to hear this guide in the selected language.', 'ভাষা পরিবর্তিত হয়েছে। নির্বাচিত ভাষায় শুনতে নির্দেশিকা শুনুন চাপুন।');
      }
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    if (document.body) observer.observe(document.body, { attributes: true, attributeFilter: ['data-lang'] });
  }
  window.addEventListener('pagehide', function () { if (speaking) stopReading(false); });
})();
