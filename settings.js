/* ===== الإعدادات (عينة): تخزين، تطبيق فوري، ومشغّل صوت مستمر ===== */
(function () {
  'use strict';
  var KEY = 'chemSettings';
  var AMB_DIR = 'sounds/ambient/';
  var DEFAULTS = {
    theme: 'platform',      // platform | dark | light
    darkBg: 'deep',         // deep | night | slate
    lightBg: 'white',       // white | cream | gray
    textSize: 16,           // 14..20 (يتزامن مع مفتاح الشريط chem_platform_font)
    lineSpacing: 'normal',  // normal | comfortable | loose
    glass: 'glass',         // glass | solid
    bgEffect: true,
    contrast: 'off',        // off | medium | high
    focusRing: false,
    reduceMotion: false,
    font: 0,                // 0 = كما في المنصة، 1..4 = الخطوط
    ambient: 'off',
    volume: 35,
    timer: 0,               // 0 | 15 | 30 | 60
    answerSound: true,
    focusStyle: 'ring',     // ring | dashed | glow | thick | none
    readTrack: 'line',      // off | line | para | word | underline | ruler | dim (الموصى به: شريط السطر)
    navSound: 'off',        // off | nav1 | nav2 | nav3
    clickSound: 'off',      // off | click1 | click2 | click3
    ambientWasOn: false
  };
  var FONTS = { 0: null, 1: "'Cairo', sans-serif", 2: "'Vazirmatn', sans-serif", 3: "'Reem Kufi', sans-serif", 4: "'IBM Plex Sans Arabic', sans-serif" };

  function load() {
    try { return Object.assign({}, DEFAULTS, JSON.parse(localStorage.getItem(KEY) || '{}')); }
    catch (e) { return Object.assign({}, DEFAULTS); }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  var S = load();
  window.chemSettings = S;
  var root = document.documentElement;

  /* ---------- الصوت ---------- */
  var audio = new Audio();
  audio.loop = true;
  audio.preload = 'none';
  audio.volume = S.volume / 100;
  window.__chemAudio = audio;
  var playing = false, sleepTimer = null;

  function setSource(name) {
    var was = playing;
    if (name === 'off') { audio.pause(); audio.removeAttribute('src'); audio.load(); playing = false; return; }
    var full = AMB_DIR + name;
    /* لا نعيد تعيين المصدر إذا كان هو نفسه، لأن إعادة التعيين تلغي تشغيلًا جاريًا */
    if (audio.getAttribute('src') !== full) audio.src = full;
    if (was) audio.play().catch(function () {});
  }
  function play() {
    if (S.ambient === 'off') return;
    if (!audio.getAttribute('src')) audio.src = AMB_DIR + S.ambient;
    audio.play().then(function () { playing = true; armTimer(); syncUI(); }).catch(function () { playing = false; syncUI(); });
  }
  function pause() { audio.pause(); playing = false; clearTimeout(sleepTimer); sleepTimer = null; syncUI(); }
  function armTimer() {
    clearTimeout(sleepTimer); sleepTimer = null;
    if (S.timer > 0 && playing) sleepTimer = setTimeout(pause, S.timer * 60000);
  }

  /* ---------- تطبيق المظهر (فوري) ---------- */
  function applyTheme() {
    if (S.theme === 'dark' || S.theme === 'light') {
      var dark = S.theme === 'dark';
      root.classList.toggle('dark', dark);
      try { localStorage.setItem('chem_platform_dark', dark ? '1' : '0'); } catch (e) {}
    }
  }
  function applyVisual() {
    root.style.setProperty('--base-font-size', S.textSize + 'px');
    if (FONTS[S.font]) { root.style.setProperty('--sample-font', FONTS[S.font]); root.setAttribute('data-font', 'on'); }
    else { root.style.removeProperty('--sample-font'); root.removeAttribute('data-font'); }
    root.setAttribute('data-lh', S.lineSpacing);
    root.setAttribute('data-darkbg', S.darkBg);
    root.setAttribute('data-lightbg', S.lightBg);
    root.setAttribute('data-glass', S.glass);
    root.setAttribute('data-contrast', S.contrast);
    root.classList.toggle('set-focus', !!S.focusRing);
    root.classList.toggle('set-motion-off', !!S.reduceMotion);
    root.setAttribute('data-focus', S.focusStyle);
    setReadTrack();
    var c = document.getElementById('bgFx');
    if (c) c.style.display = S.bgEffect ? '' : 'none';
    applyTheme();
  }

  /* نعيد ضبط الوضع عندما يغيّره زر الشريط، ليبقى الإعداد متزامنًا.
     app.js يُحمَّل بعد هذا الملف، لذلك نركّب الغلاف عند init() */
  function wrapHeaderToggle() {
    var origToggle = window.toggleDarkMode;
    if (typeof origToggle !== 'function' || origToggle.__chemWrapped) return;
    window.toggleDarkMode = function () {
      origToggle.apply(this, arguments);
      S.theme = root.classList.contains('dark') ? 'dark' : 'light';
      save(); syncUI();
    };
    window.toggleDarkMode.__chemWrapped = true;
  }
  /* حجم الخط: يتزامن مع أزرار الشريط عبر المفتاح نفسه */
  function setTextSize(px) {
    S.textSize = px;
    try { localStorage.setItem('chem_platform_font', px); } catch (e) {}
    root.style.setProperty('--base-font-size', px + 'px');
  }

  /* ---------- واجهة اللوحة ---------- */
  var modal, lastFocus;
  function $(sel) { return document.querySelector(sel); }

  function syncUI() {
    if (!modal) return;
    modal.querySelectorAll('[data-k]').forEach(function (el) {
      var k = el.getAttribute('data-k');
      if (el.type === 'checkbox') el.checked = !!S[k];
      else el.value = S[k];
    });
    var t = $('#setAmbToggle'); if (t) t.textContent = playing ? 'إيقاف مؤقت' : 'تشغيل';
    var st = $('#setAmbState'); if (st) st.textContent = S.ambient === 'off' ? 'متوقف' : (playing ? 'يعمل' : 'جاهز');
    var tv = $('#setSizeVal'); if (tv) tv.textContent = S.textSize + 'px';
    var vv = $('#setVolVal'); if (vv) vv.textContent = S.volume + '%';
  }

  function openPanel() { if (!modal) return; lastFocus = document.activeElement; modal.hidden = false; syncUI(); var f = modal.querySelector('button, input, select'); if (f) f.focus(); }
  function closePanel() { if (!modal) return; modal.hidden = true; if (lastFocus && lastFocus.focus) lastFocus.focus(); }

  function sw(k) { return '<span class="set-switch"><input type="checkbox" data-k="' + k + '"><span></span></span>'; }
  function sel(k, opts) {
    return '<select data-k="' + k + '">' + opts.map(function (o) { return '<option value="' + o[0] + '">' + o[1] + '</option>'; }).join('') + '</select>';
  }
  function row(label, control) { return '<div class="set-row"><span>' + label + '</span>' + control + '</div>'; }
  function sec(title, rows) { return '<div class="set-sec"><h3>' + title + '</h3>' + rows.join('') + '</div>'; }
  function swRow(label, k) { return '<label class="set-row"><span>' + label + '</span>' + sw(k) + '</label>'; }

  function buildModal() {
    modal = document.createElement('div');
    modal.className = 'set-modal';
    modal.hidden = true;
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'setTitle');
    modal.innerHTML =
      '<div class="set-panel">' +
        '<div class="set-head"><h2 id="setTitle">الإعدادات</h2><button class="set-close" id="setClose" aria-label="إغلاق">✕</button></div>' +
        '<div class="set-search"><input type="search" id="setFilter" placeholder="ابحث في الإعدادات…" aria-label="بحث في الإعدادات"></div>' +

        sec('المظهر', [
          row('الوضع', sel('theme', [['platform', 'كما في المنصة'], ['dark', 'داكن'], ['light', 'فاتح']])),
          row('خلفية الوضع الداكن', sel('darkBg', [['deep', 'أسود عميق'], ['night', 'أزرق ليلي'], ['slate', 'رمادي فحمي']])),
          row('خلفية الوضع الفاتح', sel('lightBg', [['white', 'أبيض'], ['cream', 'كريمي'], ['gray', 'رمادي فاتح']])),
          row('البطاقات', sel('glass', [['glass', 'زجاجية شفافة'], ['solid', 'صلبة واضحة']])),
          swRow('إظهار الخلفية المتحركة', 'bgEffect')
        ]) +

        sec('الخط والقراءة', [
          row('خط الواجهة', sel('font', [[0, 'كما في المنصة (افتراضي)'], [1, 'خط 1 · Cairo'], [2, 'خط 2 · Vazirmatn'], [3, 'خط 3 · Reem Kufi'], [4, 'خط 4 · IBM Plex Sans Arabic']])),
          row('حجم النص <b id="setSizeVal">16px</b>', '<input type="range" min="14" max="20" step="1" data-k="textSize">'),
          row('تباعد الأسطر', sel('lineSpacing', [['normal', 'عادي'], ['comfortable', 'مريح'], ['loose', 'واسع']]))
        ]) +

        sec('التباين والتركيز', [
          row('تباين الحدود والنصوص', sel('contrast', [['off', 'عادي'], ['medium', 'متوسط'], ['high', 'عالٍ']])),
          swRow('إبراز حلقة التركيز للوحة المفاتيح', 'focusRing')
        ]) +

        sec('الحركة والأداء', [
          swRow('تقليل الحركة والتأثيرات', 'reduceMotion')
        ]) +

        sec('صوت الخلفية', [
          row('الصوت', sel('ambient', [['off', 'بدون صوت'], ['Q1-harp-gentle.wav', 'صوت 1 (موصى به)'], ['Q2-harp-falling-echo.wav', 'صوت 2'], ['Q3-harp-airy.wav', 'صوت 3'], ['Q4-harp-warm-base.wav', 'صوت 4']])),
          row('مستوى الصوت <b id="setVolVal">35%</b>', '<input type="range" min="0" max="100" step="1" data-k="volume">'),
          row('إيقاف تلقائي بعد', sel('timer', [[0, 'لا يتوقف'], [15, '15 دقيقة'], [30, '30 دقيقة'], [60, '60 دقيقة']])),
          '<div class="set-row"><span>الحالة: <b id="setAmbState">متوقف</b></span><button class="set-btn" id="setAmbToggle" type="button">تشغيل</button></div>',
          '<p class="set-note">يستمر الصوت بين صفحات المنصة، ويبدأ بعد أول نقرة لأن المتصفح يمنع التشغيل التلقائي.</p>'
        ]) +

        sec('التمييز والأصوات', [
          row('مؤشر التمييز (لوحة المفاتيح)', sel('focusStyle', [['ring', 'حلقة متصلة (موصى به)'], ['dashed', 'حلقة متقطعة'], ['glow', 'توهج ناعم'], ['thick', 'إطار سميك برتقالي'], ['none', 'بدون']])),
          row('تتبع القراءة (عند الإشارة)', sel('readTrack', [['off', 'بدون'], ['line', 'شريط السطر (موصى به)'], ['para', 'تظليل الفقرة'], ['word', 'تظليل الكلمة'], ['underline', 'خط تحت الكلمة'], ['ruler', 'مسطرة القراءة'], ['dim', 'تعتيم بقية الفقرات']])),
          row('صوت التنقل', sel('navSound', [['off', 'بدون'], ['nav1', 'نقرة خفيفة'], ['nav2', 'نبضة خشبية'], ['nav3', 'جرس هادئ']])),
          row('صوت النقر', sel('clickSound', [['off', 'بدون'], ['click1', 'نقرة ناعمة'], ['click2', 'ضغطة خفيفة'], ['click3', 'نقرة لامعة']]))
        ]) +

        sec('التدريب', [
          swRow('صوت الإجابة الصحيحة والخاطئة', 'answerSound')
        ]) +

        '<div class="set-foot"><button class="set-btn" id="setReset" type="button">إعادة الضبط</button></div>' +
      '</div>';
    document.body.appendChild(modal);

    modal.addEventListener('click', function (e) { if (e.target === modal) closePanel(); });
    $('#setClose').addEventListener('click', closePanel);
    $('#setFilter').addEventListener('input', function () {
      var q = this.value.trim();
      modal.querySelectorAll('.set-sec').forEach(function (sec) {
        var any = false;
        sec.querySelectorAll('.set-row').forEach(function (r) {
          var hit = !q || r.textContent.indexOf(q) !== -1;
          r.style.display = hit ? '' : 'none';
          if (hit) any = true;
        });
        sec.style.display = any ? '' : 'none';
      });
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && modal && !modal.hidden) closePanel(); });

    $('#setAmbToggle').addEventListener('click', function () {
      if (playing) { pause(); S.ambientWasOn = false; }
      else { if (S.ambient === 'off') { S.ambient = 'Q1-harp-gentle.wav'; } setSource(S.ambient); play(); S.ambientWasOn = true; }
      save(); syncUI();
    });
    $('#setReset').addEventListener('click', function () {
      S = Object.assign({}, DEFAULTS); window.chemSettings = S; save();
      setSource('off'); audio.volume = S.volume / 100;
      setTextSize(S.textSize); applyVisual(); syncUI();
    });

    modal.querySelectorAll('[data-k]').forEach(function (el) {
      el.addEventListener(el.type === 'range' ? 'input' : 'change', function () {
        var k = el.getAttribute('data-k');
        var v = el.type === 'checkbox' ? el.checked : el.value;
        if (k === 'font' || k === 'timer' || k === 'textSize' || k === 'volume') v = Number(v);
        S[k] = v;
        if (k === 'ambient') {
          if (v === 'off') { setSource('off'); S.ambientWasOn = false; }
          else { setSource(v); if (playing || S.ambientWasOn) play(); }
        }
        if (k === 'volume') audio.volume = v / 100;
        if (k === 'timer') armTimer();
        if (k === 'textSize') setTextSize(v);
        if (k === 'theme' || k === 'darkBg' || k === 'lightBg' || k === 'glass' || k === 'bgEffect' || k === 'contrast' || k === 'focusRing' || k === 'reduceMotion' || k === 'font' || k === 'lineSpacing' || k === 'focusStyle' || k === 'readTrack') applyVisual();
        save(); syncUI();
      });
    });
  }

  /* ---------- أزرار الإعدادات ---------- */
  var GEAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';

  function mountGears() {
    var host = document.getElementById('settingsHost');
    if (host) host.innerHTML = '<button class="set-gear" type="button" aria-label="الإعدادات" title="الإعدادات" data-open-settings>' + GEAR + '</button>';
    var wel = document.getElementById('welcomeOverlay');
    if (wel) {
      var b = document.createElement('button');
      b.className = 'set-gear set-gear-fixed'; b.type = 'button';
      b.setAttribute('aria-label', 'الإعدادات'); b.title = 'الإعدادات';
      b.setAttribute('data-open-settings', ''); b.innerHTML = GEAR;
      wel.appendChild(b);
    }
    document.querySelectorAll('[data-open-settings]').forEach(function (el) { el.addEventListener('click', openPanel); });
  }

  function resumeOnFirstGesture() {
    var once = function () {
      document.removeEventListener('pointerdown', once, true);
      if (S.ambientWasOn && S.ambient !== 'off') { setSource(S.ambient); play(); }
    };
    document.addEventListener('pointerdown', once, true);
  }

  function init() {
    wrapHeaderToggle();
    applyVisual();
    buildModal();
    mountGears();
    setSource(S.ambient);
    audio.volume = S.volume / 100;
    resumeOnFirstGesture();
    audio.addEventListener('pause', function () { playing = false; syncUI(); });
    audio.addEventListener('play', function () { playing = true; armTimer(); syncUI(); });
  }

  /* ---------- تتبع القراءة ---------- */
  var rtRuler = null, rtCur = null, rtBand = null, rtRaf = 0, rtX = 0, rtY = 0;
  var RT_SEL = 'main p, main li, main h2, main h3, main h4';
  function rtClear() {
    if (rtCur) rtCur.classList.remove('rt-cur'); rtCur = null;
    if (rtBand) { rtBand.remove(); rtBand = null; }
    if (rtRuler) rtRuler.style.display = 'none';
    if (window.CSS && CSS.highlights) { CSS.highlights.delete('rt-word'); CSS.highlights.delete('rt-under'); }
  }
  function setReadTrack() {
    rtClear();
    document.body.classList.toggle('rt-dim', S.readTrack === 'dim');
    if (S.readTrack === 'ruler' && !rtRuler) {
      rtRuler = document.createElement('div'); rtRuler.className = 'rt-ruler'; rtRuler.style.display = 'none';
      document.body.appendChild(rtRuler);
    }
  }
  function wordRangeAt(x, y) {
    var r = document.caretRangeFromPoint && document.caretRangeFromPoint(x, y);
    if (!r || r.startContainer.nodeType !== 3) return null;
    var node = r.startContainer, t = node.textContent, i = r.startOffset;
    var a = i, b = i;
    while (a > 0 && /[\u0600-\u06FFA-Za-z0-9]/.test(t[a - 1])) a--;
    while (b < t.length && /[\u0600-\u06FFA-Za-z0-9]/.test(t[b])) b++;
    if (a === b) return null;
    var rg = document.createRange(); rg.setStart(node, a); rg.setEnd(node, b); return rg;
  }
  function rtMove() {
    rtRaf = 0;
    var m = S.readTrack;
    if (m === 'off') return;
    var el = document.elementFromPoint(rtX, rtY);
    var target = el && el.closest ? el.closest(RT_SEL) : null;
    if (m === 'ruler' && rtRuler) { rtRuler.style.display = 'block'; rtRuler.style.top = (rtY - 17) + 'px'; }
    if (m === 'para' || m === 'dim') {
      if (rtCur !== target) { if (rtCur) rtCur.classList.remove('rt-cur'); rtCur = target; if (rtCur) rtCur.classList.add('rt-cur'); }
    }
    if (m === 'line') {
      var cr = document.caretRangeFromPoint && document.caretRangeFromPoint(rtX, rtY);
      if (cr && target) {
        var rect = cr.getClientRects()[0] || cr.startContainer.parentElement.getBoundingClientRect();
        if (!rtBand) { rtBand = document.createElement('div'); rtBand.className = 'rt-band'; document.body.appendChild(rtBand); }
        rtBand.style.top = rect.top + 'px'; rtBand.style.height = rect.height + 'px';
        var pr = target.getBoundingClientRect();
        rtBand.style.left = pr.left + 'px'; rtBand.style.width = pr.width + 'px';
      } else if (rtBand) { rtBand.remove(); rtBand = null; }
    }
    if ((m === 'word' || m === 'underline') && window.CSS && CSS.highlights) {
      var rg = target ? wordRangeAt(rtX, rtY) : null;
      var name = m === 'word' ? 'rt-word' : 'rt-under';
      CSS.highlights.delete(m === 'word' ? 'rt-under' : 'rt-word');
      if (rg) CSS.highlights.set(name, new Highlight(rg)); else CSS.highlights.delete(name);
    }
  }
  document.addEventListener('pointermove', function (e) {
    rtX = e.clientX; rtY = e.clientY;
    if (!rtRaf) rtRaf = requestAnimationFrame(rtMove);
  }, { passive: true });
  document.addEventListener('scroll', function () { if (S.readTrack === 'ruler' && rtRuler) rtRuler.style.display = 'none'; }, { passive: true, capture: true });

  /* ---------- أصوات التنقل والنقر ---------- */
  var UI = { nav1: 'sounds/ui/nav1-soft-tick.wav', nav2: 'sounds/ui/nav2-wood-blip.wav', nav3: 'sounds/ui/nav3-soft-bell.wav',
             click1: 'sounds/ui/click1-soft-pop.wav', click2: 'sounds/ui/click2-tap.wav', click3: 'sounds/ui/click3-bright.wav' };
  function playUI(name) {
    if (!name || name === 'off' || !UI[name]) return;
    var a = new Audio(UI[name]);
    a.volume = Math.min(1, Math.max(0.5, S.volume / 100)); // حد أدنى حتى تُسمع النقرات القصيرة
    a.play().catch(function () {});
  }
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest('button,a,.chap-sq,[role="button"],label,summary,select,[role="option"]')) playUI(S.clickSound);
  }, true);
  /* اختيار خيار من قائمة منسدلة أو تغيير منزلق يُصدر نقرة أيضًا */
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t && (t.tagName === 'SELECT' || (t.tagName === 'INPUT' && t.type === 'range'))) playUI(S.clickSound);
  }, true);
  document.addEventListener('keydown', function (e) {
    if (['Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].indexOf(e.key) !== -1) playUI(S.navSound);
  }, true);

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.openChemSettings = openPanel;
})();
