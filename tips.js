/* Hover explanations for icons and controls.
   Sample 2: appears 0.3 s after the pointer reaches the control,
   stays for 2 s, then hides (even if the pointer stays on it). */
(function () {
  const SHOW_DELAY = 300;
  const VISIBLE_FOR = 2000;

  // Controls that already have their own popup (chapter cards, library) are handled in CSS.
  const SELECTOR = 'button, a[href], [role="button"], .sq, .train-card, .vl-card, .vl-play, .vl-seg-b, .vl-nav-btn, .vid-close, #scrollRail a, #scrollRail button';
  const EXCLUDE = '.chap-sq, .chap-lib, .cap-card, #opts, .opt';

  // Explanations for specific controls. The first match wins.
  // Anything not listed falls back to its aria-label, title, or visible text.
  const TIP_MAP = [
    ['#logo-intro-btn', 'الفيديو التعريفي بالمنصة. يفتح صفحة فيديو تعرّف بالمنصة.'],
    ['#btnViewChapters', 'عرض الفصول: يعرض قائمة الفصول الخمسة.'],
    ['#btnViewSummary', 'الملخص: يعرض ملخص الفصل الحالي.'],
    ['#btnViewQuiz', 'الاختبار: يعرض أسئلة الفصل الحالي للتدريب عليها.'],
    ['#btnPrevChapter', 'الانتقال إلى الفصل السابق.'],
    ['#btnNextChapter', 'الانتقال إلى الفصل التالي.'],
    ['#trainBack', 'الرجوع من التدريب إلى المنصة.'],
    ['#resetBtn', 'إعادة التدريب من البداية: يحذف إجاباتك ويبدأ من السؤال الأول.'],
    ['#themeToggleBtn', 'تبديل الوضع الليلي والنهاري.'],
    ['button[onclick*="changeFontSize(-1)"]', 'تصغير حجم الخط.'],
    ['button[onclick*="changeFontSize(1)"]', 'تكبير حجم الخط.'],
    ['button[onclick*="goToMainHome"]', 'العودة إلى الصفحة الرئيسية للمنصة.'],
    ['button[onclick*="showWelcomeScreen"]', 'عرض شاشة الترحيب بالفصول.'],
    ['button[onclick*="studentGuideModal"]', 'دليل الطالب: شرح طريقة استخدام المنصة.'],
    ['button[onclick*="glossaryModal"]', 'المسرد: قائمة بالمصطلحات العلمية وتعريفاتها.'],
    ['button[onclick*="window.print"]', 'طباعة الصفحة الحالية.'],
    ['button[onclick*="shareViaWhatsApp"]', 'مشاركة المنصة عبر واتساب.'],
    ['button[onclick*="resetAllProgress"]', 'إعادة ضبط التقدم: يحذف كل إجاباتك وتقدمك.'],
    ['button[onclick*="closeVideo"], .vid-close', 'إغلاق الفيديو.'],
    ['button[onclick*="closeModal"]', 'إغلاق النافذة.'],
    ['.vl-play', 'تشغيل الفيديو المحدد من المكتبة.'],
    ['.vl-card', 'فيديو من المكتبة: اضغط لاختياره ومشاهدته.'],
    ['#scrollRail a, #scrollRail button', 'الانتقال إلى هذا الفصل.'],
    ['.train-card', 'التدريب على ٦٠ سؤالًا داخل المنصة.'],
    ['.sq', 'سؤال من التدريب: اضغط للانتقال إليه.']
  ];

  const tip = document.createElement('div');
  tip.className = 'ptip';
  tip.setAttribute('role', 'tooltip');
  document.body.appendChild(tip);

  let showT = null, hideT = null, current = null, savedTitle = null;

  function textFor(el) {
    if (el.dataset.tip) return el.dataset.tip;
    for (const [sel, text] of TIP_MAP) {
      if (el.matches(sel)) return text;
    }
    const label = el.getAttribute('aria-label') || el.getAttribute('title') || el.textContent || '';
    return label.replace(/\s+/g, ' ').trim().slice(0, 80);
  }

  function position(el) {
    const r = el.getBoundingClientRect();
    const half = tip.offsetWidth / 2;
    const x = Math.min(Math.max(r.left + r.width / 2, half + 8), window.innerWidth - half - 8);
    tip.style.left = x + 'px';
    if (r.top > 70) {
      tip.style.top = (r.top - 10) + 'px';
      tip.classList.remove('below');
    } else {
      tip.style.top = (r.bottom + 10) + 'px';
      tip.classList.add('below');
    }
  }

  function hide() {
    clearTimeout(showT);
    clearTimeout(hideT);
    tip.classList.remove('on');
    if (current && savedTitle !== null) current.setAttribute('title', savedTitle);
    current = null;
    savedTitle = null;
  }

  function schedule(el) {
    hide();
    current = el;
    // Hide the browser's own title tooltip so only this one shows.
    if (el.hasAttribute('title')) {
      savedTitle = el.getAttribute('title');
      el.removeAttribute('title');
    }
    showT = setTimeout(() => {
      const text = textFor(el);
      if (!text) return;
      tip.textContent = text;
      position(el);
      tip.classList.add('on');
      hideT = setTimeout(() => tip.classList.remove('on'), VISIBLE_FOR);
    }, SHOW_DELAY);
  }

  function targetOf(node) {
    if (!node || !node.closest) return null;
    const el = node.closest(SELECTOR);
    if (!el || el.disabled || el.closest(EXCLUDE)) return null;
    return el;
  }

  document.addEventListener('pointerover', e => {
    const el = targetOf(e.target);
    if (el && el !== current) schedule(el);
  }, true);

  document.addEventListener('pointerout', e => {
    if (current && !current.contains(e.relatedTarget)) hide();
  }, true);

  document.addEventListener('focusin', e => {
    const el = targetOf(e.target);
    if (el && el !== current) schedule(el);
  });

  document.addEventListener('focusout', hide);
  window.addEventListener('scroll', hide, { passive: true, capture: true });
  document.addEventListener('pointerdown', hide, true);
})();
