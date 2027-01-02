/* ===== الإعدادات: تخزين وتطبيق ومشغّل صوت خلفية مستمر ===== */
(function () {
  'use strict';
  var KEY = 'chemSettings';
  var AMB_DIR = 'sounds/ambient/';
  var DEFAULTS = { contrast: false, reduceMotion: false, ambient: 'off', volume: 35, answerSound: true, ambientWasOn: false };

  function load() {
    try { return Object.assign({}, DEFAULTS, JSON.parse(localStorage.getItem(KEY) || '{}')); }
    catch (e) { return Object.assign({}, DEFAULTS); }
  }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }

  var S = load();
  window.chemSettings = S;

  /* ---- صوت الخلفية (عنصر واحد مستمر عبر صفحات المنصة) ---- */
  var audio = new Audio();
  audio.loop = true;
  audio.preload = 'none';
  audio.volume = S.volume / 100;
  var playing = false;

  function setAmbientSource(name) {
    if (name === 'off') { audio.pause(); audio.removeAttribute('src'); audio.load(); playing = false; return; }
    var wasPlaying = playing;
    audio.src = AMB_DIR + name;
    if (wasPlaying) audio.play().catch(function () {});
  }
  function playAmbient() {
    if (S.ambient === 'off') return;
    if (!audio.src) setAmbientSource(S.ambient);
    audio.play().then(function () { playing = true; syncUI(); }).catch(function () { playing = false; syncUI(); });
  }
  function pauseAmbient() { audio.pause(); playing = false; syncUI(); }

  /* ---- تطبيق الإعدادات على الصفحة ---- */
  function applyVisual() {
    var root = document.documentElement;
    root.classList.toggle('set-contrast', !!S.contrast);
    root.classList.toggle('set-motion-off', !!S.reduceMotion);
  }

  /* ---- واجهة اللوحة ---- */
  var modal, lastFocus;
  function $(sel) { return document.querySelector(sel); }
  function syncUI() {
    if (!modal) return;
    modal.querySelectorAll('[data-k]').forEach(function (el) {
      var k = el.getAttribute('data-k');
      if (k === 'dark') el.checked = document.documentElement.classList.contains('dark');
      else if (el.type === 'checkbox') el.checked = !!S[k];
      else if (el.type === 'range') el.value = S[k];
      else el.value = S[k];
    });
    var t = $('#setAmbToggle');
    if (t) t.textContent = playing ? 'إيقاف مؤقت' : 'تشغيل';
    var st = $('#setAmbState');
    if (st) st.textContent = S.ambient === 'off' ? 'متوقف' : (playing ? 'يعمل' : 'جاهز');
  }

  function openPanel() {
    if (!modal) return;
    lastFocus = document.activeElement;
    modal.hidden = false;
    syncUI();
    var first = modal.querySelector('button, input, select');
    if (first) first.focus();
  }
  function closePanel() {
    if (!modal) return;
    modal.hidden = true;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function update(k, v) {
    S[k] = v;
    save(S);
    applyVisual();
  }

  function buildModal() {
    modal = document.createElement('div');
    modal.className = 'set-modal';
    modal.hidden = true;
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'setTitle');
    modal.innerHTML =
      '<div class="set-panel">' +
        '<div class="set-head"><h2 id="setTitle">الإعدادات</h2>' +
        '<button class="set-close" id="setClose" aria-label="إغلاق">✕</button></div>' +

        '<div class="set-sec"><h3>العرض</h3>' +
          '<label class="set-row"><span>الوضع الداكن</span>' + sw('dark') + '</label>' +
          '<label class="set-row"><span>تباين عالٍ للحدود والنصوص</span>' + sw('contrast') + '</label>' +
        '</div>' +

        '<div class="set-sec"><h3>الحركة والأداء</h3>' +
          '<label class="set-row"><span>تقليل الحركة والتأثيرات الخلفية</span>' + sw('reduceMotion') + '</label>' +
        '</div>' +

        '<div class="set-sec"><h3>صوت الخلفية</h3>' +
          '<div class="set-row"><span>الصوت</span><select data-k="ambient">' +
            '<option value="off">بدون صوت</option>' +
            '<option value="Q1-harp-gentle.wav">قيثارة لطيفة (موصى بها)</option>' +
            '<option value="Q2-harp-falling-echo.wav">قيثارة هابطة بصدى</option>' +
            '<option value="Q3-harp-airy.wav">قيثارة هوائية</option>' +
            '<option value="Q4-harp-warm-base.wav">قيثارة بقاعدة عميقة</option>' +
          '</select></div>' +
          '<div class="set-row"><span>مستوى الصوت</span><input type="range" min="0" max="100" step="1" data-k="volume"></div>' +
          '<div class="set-row"><span>الحالة: <b id="setAmbState">متوقف</b></span>' +
            '<button class="set-btn" id="setAmbToggle" type="button">تشغيل</button></div>' +
          '<p class="set-note">يستمر الصوت أثناء التنقل بين صفحات المنصة، ويبدأ بعد أول نقرة لأن المتصفح يمنع التشغيل التلقائي.</p>' +
        '</div>' +

        '<div class="set-sec"><h3>التدريب</h3>' +
          '<label class="set-row"><span>صوت الإجابة الصحيحة والخاطئة</span>' + sw('answerSound') + '</label>' +
        '</div>' +

        '<div class="set-foot"><button class="set-btn" id="setReset" type="button">إعادة الضبط</button></div>' +
      '</div>';
    document.body.appendChild(modal);

    modal.addEventListener('click', function (e) { if (e.target === modal) closePanel(); });
    $('#setClose').addEventListener('click', closePanel);
    $('#setReset').addEventListener('click', function () {
      S = Object.assign({}, DEFAULTS); save(S); window.chemSettings = S;
      setAmbientSource('off'); audio.volume = S.volume / 100; applyVisual(); syncUI();
    });
    $('#setAmbToggle').addEventListener('click', function () {
      if (playing) { pauseAmbient(); update('ambientWasOn', false); }
      else { if (S.ambient === 'off') { S.ambient = 'Q1-harp-gentle.wav'; save(S); } setAmbientSource(S.ambient); playAmbient(); update('ambientWasOn', true); }
      syncUI();
    });
    modal.querySelectorAll('[data-k]').forEach(function (el) {
      el.addEventListener('change', function () {
        var k = el.getAttribute('data-k');
        if (k === 'ambient') {
          update('ambient', el.value);
          if (el.value === 'off') { setAmbientSource('off'); update('ambientWasOn', false); }
          else { setAmbientSource(el.value); if (playing || S.ambientWasOn) playAmbient(); }
          syncUI();
        } else if (k === 'volume') {
          audio.volume = Number(el.value) / 100; update('volume', Number(el.value));
        } else if (k === 'dark') {
          var want = el.checked, isDark = document.documentElement.classList.contains('dark');
          if (want !== isDark && typeof window.toggleDarkMode === 'function') window.toggleDarkMode();
          syncUI();
        } else if (el.type === 'checkbox') {
          update(k, el.checked);
        }
      });
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && modal && !modal.hidden) closePanel(); });
  }
  function sw(k) {
    return '<span class="set-switch"><input type="checkbox" data-k="' + k + '"><span></span></span>';
  }

  /* ---- أزرار الإعدادات ---- */
  var GEAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';

  function mountGears() {
    // زر في الشريط العلوي (يُضاف بجانب زر الطباعة)
    var host = document.getElementById('settingsHost');
    if (host) host.innerHTML = '<button class="set-gear" type="button" aria-label="الإعدادات" title="الإعدادات" data-open-settings>' + GEAR + '</button>';
    // زر ثابت في واجهة الدخول
    var wel = document.getElementById('welcomeOverlay');
    if (wel) {
      var b = document.createElement('button');
      b.className = 'set-gear set-gear-fixed';
      b.type = 'button';
      b.setAttribute('aria-label', 'الإعدادات');
      b.title = 'الإعدادات';
      b.setAttribute('data-open-settings', '');
      b.innerHTML = GEAR;
      wel.appendChild(b);
    }
    document.querySelectorAll('[data-open-settings]').forEach(function (el) {
      el.addEventListener('click', openPanel);
    });
  }

  /* أول نقرة تُشغّل الصوت إن كان مفعّلًا قبل الإغلاق */
  function resumeOnFirstGesture() {
    var once = function () {
      document.removeEventListener('pointerdown', once, true);
      if (S.ambientWasOn && S.ambient !== 'off') { setAmbientSource(S.ambient); playAmbient(); }
    };
    document.addEventListener('pointerdown', once, true);
  }

  function init() {
    applyVisual();
    buildModal();
    mountGears();
    setAmbientSource(S.ambient);
    audio.volume = S.volume / 100;
    resumeOnFirstGesture();
    audio.addEventListener('pause', function () { playing = false; syncUI(); });
    audio.addEventListener('play', function () { playing = true; syncUI(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.openChemSettings = openPanel;
})();
