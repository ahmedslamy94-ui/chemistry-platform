// منطق المنصة: التنقل والاختبارات والتقدم وواجهة الفهرس
    // ثوابت محسوبة من البيانات بدلاً من أرقام ثابتة في الكود
    const PASS_MARK = 5;
    const TOTAL_QUESTIONS = CHAPTERS.reduce((sum, c) => sum + c.quiz.length, 0);
    const toArNum = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);

    let activeChapterId = 1;
    let currentView = 'summary';
    let userAnswers = {};
    let savedScores = JSON.parse(localStorage.getItem('chem_platform_scores_1447') || '{}');
    let currentFontSize = parseInt(localStorage.getItem('chem_platform_font') || '16', 10);

    /* إعادة تشغيل انتقال الظهور (تكبير وتلاشٍ ضبابي) على عنصر */
    function replayEnter(el) {
      if (!el) return;
      el.classList.remove('page-enter');
      void el.offsetWidth;
      el.classList.add('page-enter');
    }

    /* انتقال موجّه: أفقي (للفصول والفيديو) أو عمودي (للتبويبات) */
    function slideEnter(el, cls) {
      if (!el) return;
      el.classList.remove('enter-h-next', 'enter-h-prev', 'enter-v', 'page-enter');
      void el.offsetWidth;
      el.classList.add(cls);
    }

    function enterPlatform() {
      if (location.hash === '#training') { history.replaceState(null, '', location.pathname + location.search); applyRoute(); }
      const welcome = document.getElementById('welcomeOverlay');
      if (!welcome) return;
      welcome.classList.add('opacity-0', 'pointer-events-none');
      setTimeout(() => {
        welcome.classList.add('hidden');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        document.querySelectorAll('main > section').forEach(replayEnter);
      }, 350);
    }

    function showWelcomeScreen() {
      closeModal('studentGuideModal');
      closeModal('glossaryModal');
      const welcome = document.getElementById('welcomeOverlay');
      if (!welcome) return;
      welcome.classList.remove('hidden');
      requestAnimationFrame(() => {
        welcome.classList.remove('opacity-0', 'pointer-events-none');
      });
    }

    // العودة الفورية إلى الرئيسية عند النقر على شعار المنصة أو اسم المنصة أو زر "الرئيسي"
    function goToMainHome() {
      enterPlatform();
      closeModal('studentGuideModal');
      closeModal('glossaryModal');
      const searchInput = document.getElementById('indexSearchInput');
      const filterSelect = document.getElementById('indexChapterFilter');
      if (searchInput) searchInput.value = '';
      if (filterSelect) filterSelect.value = 'all';
      renderOfficialIndex();
      activeChapterId = 1;
      currentView = 'summary';
      const ch = CHAPTERS.find(c => c.id === 1);
      applyChapterTheme(ch);
      renderChapterCards();
      switchView('summary');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showToast('🏠 تم الانتقال إلى الواجهة الرئيسية لـ منصة الكيمياء');
    }

    function applyChapterTheme(ch) {
      if (!ch || !ch.theme) return;
      const isDark = document.documentElement.classList.contains('dark');
      const root = document.documentElement.style;
      root.setProperty('--accent', ch.theme.primary);
      root.setProperty('--accent-2', ch.theme.secondary);
      root.setProperty('--accent-soft', isDark ? ch.theme.softDark : ch.theme.soft);
      root.setProperty('--accent-border', ch.theme.border);
      root.setProperty('--accent-glow', ch.theme.glow);
      root.setProperty('--accent-text', isDark ? ch.theme.textDark : ch.theme.text);
    }

    function showToast(msg) {
      const t = document.getElementById('toast');
      t.textContent = msg;
      t.classList.remove('hidden');
      clearTimeout(window._toastTimer);
      window._toastTimer = setTimeout(() => t.classList.add('hidden'), 3200);
    }

    function openModal(id) {
      document.getElementById(id).classList.remove('hidden');
      if (id === 'glossaryModal') renderGlossary();
      if (id === 'videoLibraryModal') renderVideoLibrary();
    }

    function closeModal(id) {
      document.getElementById(id).classList.add('hidden');
    }

    function changeFontSize(delta) {
      currentFontSize = Math.min(20, Math.max(13, currentFontSize + delta));
      document.documentElement.style.setProperty('--base-font-size', currentFontSize + 'px');
      localStorage.setItem('chem_platform_font', currentFontSize);
      showToast(`🔠 حجم الخط: ${currentFontSize}px`);
    }

    function toggleDarkMode() {
      const isDark = document.documentElement.classList.toggle('dark');
      localStorage.setItem('chem_platform_dark', isDark ? '1' : '0');
      document.getElementById('themeToggleBtn').innerHTML = isDark ? '<svg viewBox="0 0 24 24" aria-hidden="true" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
      const ch = CHAPTERS.find(c => c.id === activeChapterId);
      applyChapterTheme(ch);
      renderChapterCards();
    }

    function shareViaWhatsApp(includeScore = false) {
      const passedCount = Object.values(savedScores).filter(s => s >= 5).length;
      const totalPts = Object.values(savedScores).reduce((a, b) => a + b, 0);
      let msg = `🧪 منصة الكيمياء — مقرر كيمياء ١ (مادة تعليمية غير رسمية)\nإعداد وإشراف: أ. أحمد سلامي\n`;
      if (includeScore) {
        msg += `✅ سجل إنجازي في منصة الكيمياء:\n• الفصول المجتازة: ${passedCount} من 5\n• مجموع الدرجات: ${totalPts} من ${TOTAL_QUESTIONS}\n`;
      }
      msg += `🔗 رابط المنصة: ${window.location.href}`;

      const temp = document.createElement('textarea');
      temp.value = msg;
      document.body.appendChild(temp);
      temp.select();
      document.execCommand('copy');
      document.body.removeChild(temp);

      showToast('📋 تم نسخ الرسالة! جاري فتح واتساب للمشاركة...');
      window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
    }

    function updateOverallProgress() {
      const passedCount = Object.values(savedScores).filter(s => s >= PASS_MARK).length;
      const totalPts = Object.values(savedScores).reduce((a, b) => a + b, 0);
      const percent = Math.round((passedCount / CHAPTERS.length) * 100);
      document.getElementById('overallPercent').textContent = `${percent}%`;
      document.getElementById('overallBar').style.width = `${percent}%`;
      document.getElementById('overallStats').textContent = `الفصول المجتازة: ${passedCount} من ${CHAPTERS.length}`;
      document.getElementById('totalPointsStat').textContent = `مجموع الدرجات: ${toArNum(totalPts)} / ${toArNum(TOTAL_QUESTIONS)}`;
    }

    function renderChapterCards() {
      const grid = document.getElementById('chapterCardsGrid');
      const isDark = document.documentElement.classList.contains('dark');
      grid.innerHTML = CHAPTERS.map(ch => {
        const isActive = ch.id === activeChapterId;
        const score = savedScores[ch.id];
        const cardStyle = isActive
          ? `background: linear-gradient(135deg, ${ch.theme.primary}, ${ch.theme.secondary}); border-color: ${ch.theme.primary}; color: #ffffff;`
          : `border-top: 3px solid ${ch.theme.primary};`;
        const subIconStyle = isActive
          ? `background: rgba(255,255,255,0.22); border: 1.5px solid rgba(255,255,255,0.45); color: #fff;`
          : `background: ${isDark ? ch.theme.softDark : ch.theme.soft}; border: 1.5px solid ${ch.theme.border}; color: ${isDark ? ch.theme.textDark : ch.theme.text};`;

        return `
          <button onclick="selectChapter(${ch.id})"
            style="${cardStyle}"
            class="btn-3d text-right p-3.5 rounded-2xl border flex flex-col justify-between transition ${isActive ? 'shadow-lg' : 'surface-card'}">
            <div>
              <div class="flex items-center justify-between gap-2 mb-2">
                <span style="${subIconStyle}" class="w-[42px] h-[42px] rounded-xl inline-flex items-center justify-center text-lg font-extrabold shrink-0">
                  ${ch.icon}
                </span>
                <div class="text-left">
                  <span style="${isActive ? 'color:#fef08a' : `color:${isDark ? ch.theme.textDark : ch.theme.text}`}" class="block text-xs font-bold">${ch.numText}</span>
                  <span class="text-[11px] font-semibold ${isActive ? 'text-white/90' : 'text-muted-dyn'}">${ch.pages}</span>
                </div>
              </div>
              <h4 class="font-bold text-sm leading-snug font-sub-heading">${ch.title}</h4>
              <span class="inline-block mt-1 text-[10px] font-semibold px-2 py-0.5 rounded-md ${isActive ? 'bg-black/20 text-white' : 'surface-subtle text-muted-dyn'}">
                🎨 ${ch.themeName}
              </span>
            </div>
            <div class="mt-2.5 pt-2 border-t ${isActive ? 'border-white/25' : 'border-slate-200/70 dark:border-slate-700'} flex items-center justify-between text-[11px]">
              <span class="flex items-center gap-1.5">
                <span class="icon-tier-detail !w-5 !h-5 !min-w-[20px] !text-[10px] ${isActive ? '!bg-white/20 !text-white !border-white/30' : ''}">📄</span>
                ${ch.lessons.length} دروس
              </span>
              <span class="font-bold ${isActive ? 'text-amber-200' : (score !== undefined ? 'ch-dyn-text' : 'text-muted-dyn')}">
                ${score !== undefined ? `النتيجة: ${toArNum(score)}/${toArNum(ch.quiz.length)} ✓` : 'ابدأ الآن'}
              </span>
            </div>
          </button>
        `;
      }).join('');
    }

    function renderOfficialIndex() {
      const q = (document.getElementById('indexSearchInput').value || '').trim().toLowerCase();
      const filter = document.getElementById('indexChapterFilter').value;
      const container = document.getElementById('officialIndexTableContainer');

      const filtered = OFFICIAL_INDEX_ROWS.filter(row => {
        const matchGroup = filter === 'all' || row.group === filter;
        const matchQuery = !q || row.title.toLowerCase().includes(q) || row.section.toLowerCase().includes(q) || row.page.toLowerCase().includes(q);
        return matchGroup && matchQuery;
      });

      if (filtered.length === 0) {
        container.innerHTML = `<div class="p-4 text-center text-xs text-muted-dyn">لا توجد نتائج مطابقة لبحثك في الفهرس.</div>`;
        return;
      }

      container.innerHTML = `
        <table class="w-full text-right text-xs">
          <thead class="bg-sky-900 text-white sticky top-0">
            <tr>
              <th class="p-2.5">القسم / الفصل</th>
              <th class="p-2.5">عنوان الدرس / المحتوى</th>
              <th class="p-2.5">الصفحة</th>
              <th class="p-2.5 text-center">الانتقال</th>
            </tr>
          </thead>
          <tbody class="surface-card divide-y divide-slate-200 dark:divide-slate-700">
            ${filtered.map(row => `
              <tr class="hover:bg-sky-500/10 transition">
                <td class="p-2.5 font-semibold text-muted-dyn">${row.section}</td>
                <td class="p-2.5 font-bold font-sub-heading">${row.title}</td>
                <td class="p-2.5 font-semibold text-sky-700 dark:text-cyan-300 whitespace-nowrap">${row.page}</td>
                <td class="p-2.5 text-center">
                  <button onclick="OFFICIAL_INDEX_ROWS[${OFFICIAL_INDEX_ROWS.indexOf(row)}].action()" class="px-3 py-1 rounded-lg bg-sky-700 hover:bg-sky-800 text-white font-semibold">
                    فتح ↗
                  </button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
    }

    function renderGlossary() {
      const q = (document.getElementById('glossarySearchInput').value || '').trim().toLowerCase();
      const list = document.getElementById('glossaryList');
      const filtered = GLOSSARY_TERMS.filter(item => !q || item.term.toLowerCase().includes(q) || item.def.toLowerCase().includes(q));
      list.innerHTML = filtered.map(item => `
        <div class="p-3 rounded-2xl surface-subtle border flex items-start gap-2.5">
          <span class="icon-tier-detail shrink-0 mt-0.5">📌</span>
          <div>
            <h5 class="font-bold text-indigo-700 dark:text-indigo-300 font-sub-heading">${item.term}</h5>
            <p class="mt-1 text-muted-dyn leading-relaxed">${item.def}</p>
          </div>
        </div>
      `).join('') || `<p class="text-center text-muted-dyn col-span-2 py-4">لا توجد مصطلحات مطابقة.</p>`;
    }

    function selectChapter(id, dir) {
      activeChapterId = id;
      if (dir) slideEnter(document.getElementById('activeChapterSection'), dir > 0 ? 'enter-h-next' : 'enter-h-prev');
      else replayEnter(document.getElementById('activeChapterSection'));
      renderScrollRail();
      const ch = CHAPTERS.find(c => c.id === id);
      applyChapterTheme(ch);
      renderChapterCards();
      renderActiveChapter();
      document.getElementById('activeChapterSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function jumpToLesson(chId, lessonId) {
      activeChapterId = chId;
      const ch = CHAPTERS.find(c => c.id === chId);
      applyChapterTheme(ch);
      currentView = 'summary';
      switchView('summary');
      renderChapterCards();
      renderActiveChapter();
      setTimeout(() => {
        const el = document.getElementById(`lesson-card-${lessonId}`);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);
    }

    function navigateChapter(delta) {
      const next = activeChapterId + delta;
      if (next >= 1 && next <= CHAPTERS.length) selectChapter(next, delta);
    }

    const VIEW_BTN_ON = "px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ch-dyn-bg shadow font-sub-heading";
    const VIEW_BTN_OFF = "px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition text-muted-dyn font-sub-heading";

    function syncViewButtons() {
      ['Chapters', 'Summary', 'Quiz'].forEach(name => {
        const key = name.toLowerCase();
        const btn = document.getElementById('btnView' + name);
        if (btn) btn.className = currentView === key ? VIEW_BTN_ON : VIEW_BTN_OFF;
      });
      moveViewIndicator();
    }

    function switchView(view) {
      currentView = view;
      slideEnter(document.getElementById('chapterContentContainer'), 'enter-v');
      syncViewButtons();
      if (view === 'chapters') { renderChaptersList(); return; }
      renderActiveChapter();
    }

    function renderChaptersList() {
      const container = document.getElementById('chapterContentContainer');
      const jumpBar = document.getElementById('lessonJumpBar');
      if (jumpBar) jumpBar.innerHTML = '';
      container.innerHTML = `
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          ${CHAPTERS.map(ch => `
            <button type="button" onclick="selectChapter(${ch.id}); switchView('summary')"
              class="text-right p-4 rounded-2xl surface-card border shadow-sm transition hover:-translate-y-0.5"
              style="border-top: 3px solid ${ch.theme.primary};">
              <span class="text-[11px] font-bold block" style="color: ${ch.theme.primary};">${ch.numText}</span>
              <span class="font-extrabold text-base font-sub-heading block">${ch.title}</span>
              <span class="text-xs text-muted-dyn block mt-1">${ch.lessons.length} دروس</span>
            </button>
          `).join('')}
        </div>`;
    }

    function moveViewIndicator() {
      const capsule = document.getElementById('viewCapsule');
      const ind = document.getElementById('viewInd');
      const btn = document.getElementById({ chapters: 'btnViewChapters', summary: 'btnViewSummary', quiz: 'btnViewQuiz' }[currentView]);
      if (!capsule || !ind || !btn) return;
      ind.style.width = btn.offsetWidth + 'px';
      ind.style.transform = `translateX(${btn.offsetLeft}px)`;
    }
    window.addEventListener('resize', moveViewIndicator);

    function renderActiveChapter() {
      if (currentView === 'chapters') { currentView = 'summary'; syncViewButtons(); }
      const ch = CHAPTERS.find(c => c.id === activeChapterId);
      if (!ch) return;
      applyChapterTheme(ch);

      const primaryIconEl = document.getElementById('chPrimaryIcon');
      primaryIconEl.innerHTML = `
        <span class="text-2xl">${ch.icon}</span>
        <span class="absolute -bottom-1.5 -left-1.5 px-1.5 py-0.5 text-[9px] font-bold rounded-md bg-slate-900 text-white border border-white/40 shadow">فصل ${ch.id}</span>
      `;

      document.getElementById('chBadge').textContent = `${ch.numText} • ${ch.themeName}`;
      document.getElementById('btnViewQuiz').textContent = `✍️ التدريبات التفاعلية (${toArNum(ch.quiz.length)} أسئلة)`;
      document.getElementById('chPages').textContent = `صفحات الفصل: ${ch.pages}`;
      document.getElementById('chMetaPages').textContent = `دليل المراجعة (${ch.reviewPage}) • التقويم (${ch.assessmentPage}) • اختبار مقنن (${ch.testPage})`;
      const score = savedScores[ch.id];
      document.getElementById('chScoreBadge').textContent = score !== undefined ? `أعلى درجة محفوظة: ${toArNum(score)} / ${toArNum(ch.quiz.length)}` : 'لم يُختبر بعد';
      document.getElementById('chTitle').textContent = ch.title;
      document.getElementById('chBigIdea').textContent = ch.bigIdea;

      document.getElementById('btnPrevChapter').disabled = (ch.id === 1);
      document.getElementById('btnNextChapter').disabled = (ch.id === CHAPTERS.length);
      document.getElementById('footerChapterIndicator').textContent = `${ch.numText} من ${CHAPTERS.length}: ${ch.title} (${ch.pages})`;

      const jumpBar = document.getElementById('lessonJumpBar');
      jumpBar.innerHTML = `<span class="text-xs font-bold text-muted-dyn flex items-center gap-1.5"><span class="icon-tier-detail">🧭</span> دروس ${ch.numText}:</span>` + ch.lessons.map(l => `
        <button onclick="jumpToLesson(${ch.id}, '${l.id}')" class="px-3 py-1.5 rounded-xl surface-subtle border text-xs font-semibold transition flex items-center gap-1.5 hover:opacity-90">
          <span class="icon-tier-detail !w-6 !h-6 !min-w-[24px] !text-[10px] font-bold ch-dyn-soft ch-dyn-text">${l.code}</span>
          <span>${l.title}</span>
          <span class="ch-dyn-text">(${l.page})</span>
        </button>
      `).join('');

      const container = document.getElementById('chapterContentContainer');

      if (currentView === 'summary') {
        container.innerHTML = `
          <div class="space-y-5">
            ${ch.lessons.map(lesson => `
              <article id="lesson-card-${lesson.id}" class="p-4 sm:p-6 rounded-2xl surface-card border shadow-sm space-y-3.5">
                <div class="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-slate-200/80 dark:border-slate-700">
                  <div class="flex items-center gap-3">
                    <div class="icon-tier-sub text-sm font-extrabold font-sub-heading">
                      ${lesson.code}
                    </div>
                    <div>
                      <span class="text-[11px] font-bold ch-dyn-text block">الدرس ${lesson.code}</span>
                      <h3 class="text-lg sm:text-xl font-bold font-sub-heading">${lesson.title}</h3>
                    </div>
                  </div>
                  <span class="px-3 py-1 rounded-xl ch-dyn-soft border text-xs font-bold ch-dyn-text flex items-center gap-1.5">
                    <span class="icon-tier-detail !w-6 !h-6 !min-w-[24px]">📖</span>
                    <span>الكتاب: ${lesson.page}</span>
                  </span>
                </div>

                <div class="p-3 rounded-xl ch-dyn-soft border-r-4 ch-dyn-border-r text-xs font-semibold flex items-center gap-2.5">
                  <span class="icon-tier-detail shrink-0">💡</span>
                  <span>${lesson.mainIdea}</span>
                </div>

                <div class="flex items-center gap-1.5 flex-wrap text-[11px]">
                  <span class="icon-tier-detail shrink-0">🏷️</span>
                  <span class="font-bold text-muted-dyn">المفردات الجديدة:</span>
                  ${lesson.vocab.map(v => `<span class="px-2.5 py-0.5 rounded-full surface-subtle border font-semibold">${v}</span>`).join('')}
                </div>

                ${lesson.content}
              </article>
            `).join('')}

            <div class="p-4 sm:p-5 rounded-2xl ch-dyn-bg flex flex-col sm:flex-row items-center justify-between gap-3 no-print shadow-lg">
              <div class="flex items-center gap-3.5">
                <div class="icon-tier-primary shrink-0 !bg-white/20 !border-white/40 !shadow-none">
                  <span class="text-2xl">✍️</span>
                  <span class="absolute -bottom-1.5 -left-1.5 px-1.5 py-0.5 text-[9px] font-bold rounded-md bg-slate-900 text-white border border-white/40 shadow">تقويم</span>
                </div>
                <div>
                  <h4 class="font-extrabold text-base font-primary-heading">مستعد لاختبار فهمك في ${ch.numText}: ${ch.title}؟</h4>
                  <p class="text-xs text-white/90 mt-0.5">يتضمن الاختبار ${toArNum(ch.quiz.length)} أسئلة شاملة لجميع دروس الفصل مع التصحيح الفوري ورقم الصفحة في الكتاب.</p>
                </div>
              </div>
              <button onclick="switchView('quiz')" class="btn-3d px-5 py-2.5 rounded-xl bg-white text-slate-900 font-bold text-xs sm:text-sm shrink-0 font-sub-heading">
                بدء التدريبات التفاعلية ✍️
              </button>
            </div>
          </div>
        `;
      } else {
        renderQuiz(ch, container);
      }
    }

    function renderQuiz(ch, container) {
      if (!userAnswers[ch.id]) userAnswers[ch.id] = {};
      const chAnswers = userAnswers[ch.id];
      const submitted = chAnswers._submitted === true;

      let correctCount = 0;
      if (submitted) {
        ch.quiz.forEach((item, idx) => {
          if (chAnswers[idx] === item.ans) correctCount++;
        });
      }

      container.innerHTML = `
        <div class="space-y-4">
          ${submitted ? `
            <div class="p-4 sm:p-5 rounded-2xl ${correctCount >= PASS_MARK ? 'ch-dyn-soft' : 'bg-amber-500/15 border-amber-500/40'} border flex flex-col sm:flex-row items-center justify-between gap-3">
              <div>
                <h4 class="text-lg font-extrabold font-primary-heading">نتيجتك في ${ch.numText} (${ch.title}): ${toArNum(correctCount)} من ${toArNum(ch.quiz.length)}</h4>
                <p class="text-xs sm:text-sm text-muted-dyn mt-0.5">${correctCount >= PASS_MARK ? 'ممتاز! تم حفظ اجتيازك للفصل في سجل الإنجاز.' : 'راجع التوضيح العلمي أسفل كل سؤال وأعد المحاولة لتحقيق درجة أعلى.'}</p>
              </div>
              <div class="flex items-center gap-2">
                <button onclick="shareViaWhatsApp(true)" class="px-4 py-2 rounded-xl ch-dyn-bg text-xs font-bold">📲 مشاركة نتيجتي</button>
                <button onclick="retakeQuiz(${ch.id})" class="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold">🔄 إعادة الاختبار</button>
              </div>
            </div>
          ` : ''}

          ${ch.quiz.map((item, qIdx) => {
            const picked = chAnswers[qIdx];
            return `
              <div id="quiz-q-${ch.id}-${qIdx}" class="p-4 sm:p-5 rounded-2xl surface-card border shadow-sm space-y-3">
                <div class="font-bold text-sm sm:text-base flex items-center gap-2.5 font-sub-heading">
                  <span class="icon-tier-sub text-xs font-extrabold shrink-0">س${qIdx + 1}</span>
                  <span>${item.q}</span>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  ${item.opts.map((opt, oIdx) => {
                    let btnStyle = "surface-subtle border";
                    if (!submitted && picked === oIdx) {
                      btnStyle = "ch-dyn-bg font-bold shadow";
                    } else if (submitted) {
                      if (oIdx === item.ans) {
                        btnStyle = "bg-emerald-600 text-white border-emerald-600 font-bold";
                      } else if (picked === oIdx && picked !== item.ans) {
                        btnStyle = "bg-rose-600 text-white border-rose-600 font-bold";
                      } else {
                        btnStyle = "surface-subtle border opacity-55";
                      }
                    }
                    return `
                      <button ${submitted ? 'disabled' : ''} onclick="pickOption(${ch.id}, ${qIdx}, ${oIdx})"
                        class="text-right p-3 rounded-xl text-xs sm:text-sm transition flex items-center gap-2.5 ${btnStyle}">
                        <span class="w-6 h-6 rounded-full border border-current flex items-center justify-center text-xs font-bold shrink-0">${['أ','ب','ج','د'][oIdx]}</span>
                        <span>${opt}</span>
                      </button>
                    `;
                  }).join('')}
                </div>
                ${submitted ? `
                  <div class="p-3 rounded-xl surface-subtle text-xs border-r-4 ${picked === item.ans ? 'border-r-emerald-600' : 'border-r-rose-600'} flex items-center gap-2.5">
                    <span class="icon-tier-detail shrink-0">💡</span>
                    <span><b>التوضيح العلمي ومرجع الكتاب:</b> ${item.exp}</span>
                  </div>
                ` : ''}
              </div>
            `;
          }).join('')}

          ${!submitted ? `
            <div class="flex justify-end pt-2">
              <button onclick="submitQuiz(${ch.id})" class="btn-3d px-6 py-3 rounded-2xl ch-dyn-bg font-extrabold text-sm shadow-lg font-primary-heading">
                ✅ اعتماد الإجابات وعرض الدرجة
              </button>
            </div>
          ` : ''}
        </div>
      `;
    }

    function pickOption(chId, qIdx, oIdx) {
      if (!userAnswers[chId]) userAnswers[chId] = {};
      userAnswers[chId][qIdx] = oIdx;
      renderActiveChapter();
    }

    function submitQuiz(chId) {
      const ch = CHAPTERS.find(c => c.id === chId);
      const ansObj = userAnswers[chId] || {};
      const answeredCount = Object.keys(ansObj).filter(k => k !== '_submitted').length;
      if (answeredCount < ch.quiz.length) {
        showToast(`⚠️ يرجى الإجابة على جميع الأسئلة (${answeredCount} من ${ch.quiz.length})`);
        return;
      }
      ansObj._submitted = true;
      let score = 0;
      ch.quiz.forEach((q, idx) => { if (ansObj[idx] === q.ans) score++; });
      if (savedScores[chId] === undefined || score > savedScores[chId]) {
        savedScores[chId] = score;
        localStorage.setItem('chem_platform_scores_1447', JSON.stringify(savedScores));
      }
      updateOverallProgress();
      renderChapterCards();
      renderActiveChapter();
      showToast(`🎉 تم التصحيح! حصلت على ${score} من ${ch.quiz.length}`);
    }

    function retakeQuiz(chId) {
      userAnswers[chId] = {};
      renderActiveChapter();
    }

    function resetAllProgress() {
      savedScores = {};
      userAnswers = {};
      localStorage.removeItem('chem_platform_scores_1447');
      updateOverallProgress();
      renderChapterCards();
      renderActiveChapter();
      showToast('🔄 تم إعادة ضبط سجل الدرجات والتقدم.');
    }

    function openVideo(id) {
      const v = LESSON_VIDEOS.find(x => x.id === id);
      if (!v) return;
      const modal = document.getElementById('videoModal');
      const player = document.getElementById('videoPlayer');
      document.getElementById('videoTitle').textContent = v.title;
      player.src = v.src;
      modal.classList.remove('hidden');
      // تخطي شاشة العنوان الخاطئة في بداية فيديوهات الوحدات
      player.onloadedmetadata = () => { if (v.skip) player.currentTime = v.skip; };
      player.load();
      player.play().catch(() => {});
    }

    function closeVideo() {
      const player = document.getElementById('videoPlayer');
      player.pause();
      player.removeAttribute('src');
      player.load();
      document.getElementById('videoModal').classList.add('hidden');
    }

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !document.getElementById('videoModal').classList.contains('hidden')) closeVideo();
    });

    function goFromWelcome(action) {
      if (document.activeElement) document.activeElement.blur();
      enterPlatform();
      setTimeout(action, 420);
    }

    /* النقر على بطاقة مكتبة الفيديو ينقل إلى المنصة ويفتح قائمة الفيديوهات (تجاهل النقر داخل قائمة الانبثاق المنسدلة) */
    function openVideoLibraryFromWelcome(e) {
      if (e && e.target && e.target.closest && e.target.closest('.chap-pop')) return;
      goFromWelcome(() => openModal('videoLibraryModal'));
    }

    /* ===== مكتبة الفيديو: شريحة مركزية، تنقل بالأسهم والمقاطع، بطاقات بألوان الفصول ===== */
    let vlIndex = 0;
    const VL_ICON = {
      play: '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l10-6.5z"/></svg>',
      left: '<svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg>',
      right: '<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>',
      up: '<svg viewBox="0 0 24 24"><path d="M7 17L17 7M9 7h8v8"/></svg>',
      film: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M7 5v14M17 5v14M3 9.5h4M3 14.5h4M17 9.5h4M17 14.5h4"/></svg>'
    };

    function vlColor(v) {
      // اللون الأساسي للفيديو هو لون فصله نفسه من بيانات الفصول
      const ch = CHAPTERS.find(c => c.id === v.chapter);
      return (ch && ch.theme && ch.theme.primary) || '#0f766e';
    }

    function setVideoLibraryIndex(i) {
      const n = LESSON_VIDEOS.length;
      vlIndex = ((i % n) + n) % n;
      renderVideoLibrary();
    }

    function stepVideoLibrary(step) {
      setVideoLibraryIndex(vlIndex + step);
      slideEnter(document.querySelector('#videoLibraryList .vl-stage'), step > 0 ? 'enter-h-next' : 'enter-h-prev');
    }

    function renderVideoLibrary() {
      const list = document.getElementById('videoLibraryList');
      if (!list) return;
      const ar = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
      const pad = n => ar(String(n).padStart(2, '0'));
      const total = LESSON_VIDEOS.length;
      const v = LESSON_VIDEOS[vlIndex];
      const label = v.chapter ? 'الفصل ' + ar(v.chapter) : 'الاختبار النهائي';
      const segs = LESSON_VIDEOS.map((x, i) => `
        <button type="button" class="vl-seg-b ${i === vlIndex ? 'on' : ''}" style="--vl:${vlColor(x)}" onclick="setVideoLibraryIndex(${i})" aria-label="${x.title}"></button>`).join('');
      const cards = LESSON_VIDEOS.map((x, i) => `
        <button type="button" class="vl-card ${i === vlIndex ? 'on' : ''}" style="--vl:${vlColor(x)}" onclick="setVideoLibraryIndex(${i}); openVideo('${x.id}')">
          <span class="vl-card-top">
            <span class="vl-card-ico">${VL_ICON.play}</span>
            <span class="vl-card-arrow">${VL_ICON.up}</span>
          </span>
          <span class="vl-card-title">${x.title}</span>
          <span class="vl-card-sub">${x.chapter ? 'الفصل ' + ar(x.chapter) : 'الاختبار النهائي'} • ${pad(i + 1)}</span>
        </button>`).join('');
      list.innerHTML = `
        <div class="vl-wrap" style="--vl:${vlColor(v)}">
          <div class="vl-stage">
            <div class="vl-stage-meta">
              <span class="vl-mono">${pad(vlIndex + 1)} / ${pad(total)}</span>
              <span class="vl-chip">${label}</span>
            </div>
            <h4 class="vl-stage-title">${v.title}</h4>
            <button type="button" class="vl-play" onclick="openVideo('${v.id}')">${VL_ICON.play}<span>تشغيل الفيديو</span></button>
          </div>
          <div class="vl-nav">
            <button type="button" class="vl-nav-btn" onclick="stepVideoLibrary(-1)" aria-label="الفيديو السابق">${VL_ICON.right}</button>
            <div class="vl-seg" role="group" aria-label="تنقل بين الفيديوهات">${segs}</div>
            <button type="button" class="vl-nav-btn" onclick="stepVideoLibrary(1)" aria-label="الفيديو التالي">${VL_ICON.left}</button>
          </div>
          <div class="vl-grid">${cards}</div>
        </div>`;
    }

    /* أسهم لوحة المفاتيح للتنقل داخل مكتبة الفيديو (ما لم يكن مشغل الفيديو مفتوحاً) */
    document.addEventListener('keydown', e => {
      const lib = document.getElementById('videoLibraryModal');
      const vid = document.getElementById('videoModal');
      if (!lib || lib.classList.contains('hidden') || !vid.classList.contains('hidden')) return;
      if (e.key === 'ArrowLeft') stepVideoLibrary(1);
      if (e.key === 'ArrowRight') stepVideoLibrary(-1);
    });

    /* التنقل بالسحب (ماوس أو لمس) على بطاقة الفيديو: يمين = التالي، يسار = السابق */
    (function () {
      const list = document.getElementById('videoLibraryList');
      if (!list) return;
      let drag = null;
      list.addEventListener('pointerdown', e => {
        if (!e.target.closest('.vl-stage')) return;
        drag = { x: e.clientX, y: e.clientY };
      });
      list.addEventListener('pointerup', e => {
        if (!drag) return;
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        drag = null;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
          stepVideoLibrary(dx > 0 ? 1 : -1);
        }
      });
      list.addEventListener('pointercancel', () => { drag = null; });
      list.addEventListener('pointerleave', () => { drag = null; });
    })();

    function openChapterFromWelcome(id) {
      const prev = activeChapterId;
      goFromWelcome(() => selectChapter(id, id === prev ? 0 : (id > prev ? 1 : -1)));
    }

    function openQuizFromWelcome(chId, qIdx) {
      goFromWelcome(() => {
        selectChapter(chId);
        switchView('quiz');
        setTimeout(() => {
          const el = document.getElementById(`quiz-q-${chId}-${qIdx}`);
          if (!el) return;
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          el.classList.add('q-flash');
          setTimeout(() => el.classList.remove('q-flash'), 1600);
        }, 150);
      });
    }

    function buildWelcomeLists() {
      const ar = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
      const fill = (id, groups) => {
        const host = document.getElementById(id);
        if (!host) return;
        host.textContent = '';
        groups.forEach(g => {
          const head = document.createElement('p');
          head.className = 'cap-head';
          const label = document.createElement('span');
          label.textContent = g.head;
          const count = document.createElement('span');
          count.className = 'cap-count';
          count.textContent = ar(g.items.length);
          head.append(label, count);
          host.appendChild(head);
          const ul = document.createElement('ul');
          ul.className = 'cap-list';
          g.items.forEach(it => {
            const li = document.createElement('li');
            if (it.action) {
              li.setAttribute('role', 'button');
              li.tabIndex = 0;
              li.classList.add('is-action');
              li.addEventListener('click', () => it.action());
              li.addEventListener('keydown', e => {
                if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); it.action(); }
              });
            }
            const tag = document.createElement('span');
            tag.className = 'cap-tag';
            tag.textContent = it.tag;
            const text = document.createElement('span');
            text.textContent = it.text;
            li.append(tag, text);
            if (it.play) {
              const pb = document.createElement('button');
              pb.type = 'button';
              pb.className = 'vid-btn';
              pb.setAttribute('aria-label', 'تشغيل فيديو هذا الفصل');
              pb.textContent = '▶';
              pb.addEventListener('click', e => { e.stopPropagation(); openVideo(it.play); });
              li.appendChild(pb);
            }
            if (it.meta) {
              const meta = document.createElement('span');
              meta.className = 'cap-meta';
              meta.textContent = it.meta;
              li.appendChild(meta);
            }
            ul.appendChild(li);
          });
          host.appendChild(ul);
        });
      };
      fill('popChapters', [{
        head: 'الفصول الخمسة',
        items: CHAPTERS.map(c => ({ tag: ar(c.id), text: c.title, meta: c.pages, play: 'ch' + c.id, action: () => openChapterFromWelcome(c.id) }))
      }]);
      fill('popLessons', CHAPTERS.map(c => ({
        head: `الفصل ${ar(c.id)}: ${c.title}`,
        items: c.lessons.map((l, i) => ({ tag: ar(`${c.id}-${i + 1}`), text: l.title, action: () => goFromWelcome(() => jumpToLesson(c.id, `${c.id}-${i + 1}`)) }))
      })));
      let n = 0;
      fill('popQuiz', CHAPTERS.map(c => ({
        head: `الفصل ${ar(c.id)}: ${c.title}`,
        items: c.quiz.map((item, qIdx) => ({ tag: ar(++n), text: item.q, action: () => openQuizFromWelcome(c.id, qIdx) }))
      })));
      const sections = [];
      OFFICIAL_INDEX_ROWS.forEach(r => {
        let sec = sections.find(x => x.head === r.section);
        if (!sec) { sec = { head: r.section, items: [] }; sections.push(sec); }
        sec.items.push({ tag: '•', text: r.title, meta: r.page, action: () => goFromWelcome(r.action) });
      });
      fill('popIndex', sections);
      fill('popLibrary', [{
        head: 'مكتبة الفيديو',
        items: LESSON_VIDEOS.map((v, i) => ({ tag: ar(i + 1), text: v.title, action: () => openVideo(v.id) }))
      }]);
    }

    function renderScrollRail() {
      const rail = document.getElementById('scrollRail');
      if (!rail) return;
      rail.innerHTML = `
        <div class="scroll-rail-track"><i id="scrollRailFill"></i></div>
        ${CHAPTERS.map(ch => `
          <button type="button" class="scroll-rail-dot ${ch.id === activeChapterId ? 'on' : ''}"
            style="--sq:${ch.theme.primary}" aria-label="${ch.title}" aria-current="${ch.id === activeChapterId ? 'true' : 'false'}"
            onclick="selectChapter(${ch.id}); document.getElementById('chapterCardsGrid').scrollIntoView({behavior:'smooth', block:'start'})">
            <span class="scroll-rail-label">${ch.numText}: ${ch.title}</span>
          </button>
        `).join('')}
      `;
      updateScrollRailFill();
    }

    function updateScrollRailFill() {
      const fill = document.getElementById('scrollRailFill');
      if (!fill) return;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      fill.style.height = (ratio * 100).toFixed(1) + '%';
    }

    window.addEventListener('scroll', updateScrollRailFill, { passive: true });

    window.addEventListener('DOMContentLoaded', () => {
      document.documentElement.style.setProperty('--base-font-size', currentFontSize + 'px');
      if (localStorage.getItem('chem_platform_dark') === '1') {
        document.documentElement.classList.add('dark');
        document.getElementById('themeToggleBtn').innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
      }
      const initialCh = CHAPTERS.find(c => c.id === activeChapterId);
      applyChapterTheme(initialCh);
      updateOverallProgress();
      renderChapterCards();
      renderOfficialIndex();
      buildWelcomeLists();
      renderScrollRail();
      renderActiveChapter();
    });


/* ===== الخلفية المتحركة للمنصة: ثلاث طبقات عمق، توهج مُسبق، تستجيب لطف للمؤشر ===== */
(() => {
  const canvas = document.getElementById('bgFx');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DPR = Math.min(devicePixelRatio || 1, 2);
  let W = 0, H = 0, layers = [], raf = 0, t0 = performance.now();
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };

  function sprite(r, g, b) {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d'); const grd = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, `rgba(${r},${g},${b},1)`); grd.addColorStop(.25, `rgba(${r},${g},${b},.45)`); grd.addColorStop(1, `rgba(${r},${g},${b},0)`);
    x.fillStyle = grd; x.fillRect(0, 0, 64, 64); return c;
  }
  // الوضع الداكن: وردي متوهج. الوضع النهاري: وردي أهدأ على خلفية فاتحة
  const GLOW = { dark: sprite(255, 61, 139), light: sprite(236, 72, 153) };
  const CORE = { dark: sprite(255, 225, 240), light: sprite(190, 24, 93) };
  const LINE = { dark: [255, 111, 174], light: [219, 39, 119] };
  const AMP = { dark: 3.6, light: 1.5 };

  const DEFS = [
    { k: .55, speed: .06, par: 8,  rMin: .8, rMax: 1.6, alpha: .42, link: 110, lineA: .18 },
    { k: 1,   speed: .12, par: 18, rMin: 1.4, rMax: 2.6, alpha: .7,  link: 140, lineA: .34 },
    { k: 1.7, speed: .2,  par: 34, rMin: 2.4, rMax: 4.2, alpha: 1,   link: 170, lineA: .5 }
  ];

  function build() {
    W = innerWidth; H = innerHeight;
    canvas.width = W * DPR; canvas.height = H * DPR;
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const area = (W * H) / (1440 * 900);
    layers = DEFS.map(d => ({
      ...d,
      nodes: Array.from({ length: Math.max(10, Math.round(48 * area * d.k)) }, () => ({
        x: Math.random() * W, y: Math.random() * H,
        vx: (Math.random() - .5) * d.speed, vy: (Math.random() - .5) * d.speed,
        r: d.rMin + Math.random() * (d.rMax - d.rMin), ph: Math.random() * 6.283
      }))
    }));
  }

  function frame(now) {
    const t = (now - t0) / 1000;
    const mode = document.documentElement.classList.contains('dark') ? 'dark' : 'light';
    const amp = AMP[mode];
    const [lr, lg, lb] = LINE[mode];
    mouse.x += (mouse.tx - mouse.x) * .04; mouse.y += (mouse.ty - mouse.y) * .04;
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = mode === 'dark' ? 'lighter' : 'source-over';

    for (const L of layers) {
      const ox = mouse.x * L.par, oy = mouse.y * L.par;
      for (const p of L.nodes) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < -30) p.x = W + 30; else if (p.x > W + 30) p.x = -30;
        if (p.y < -30) p.y = H + 30; else if (p.y > H + 30) p.y = -30;
      }
      ctx.lineWidth = 1;
      const N = L.nodes;
      for (let i = 0; i < N.length; i++) {
        const a = N[i];
        for (let j = i + 1; j < N.length; j++) {
          const b = N[j];
          const dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
          if (d2 < L.link * L.link) {
            const k = 1 - Math.sqrt(d2) / L.link;
            const pulse = .75 + .25 * Math.sin(t * 1.1 + a.ph);
            ctx.strokeStyle = `rgba(${lr},${lg},${lb},${(k * L.lineA * pulse * amp).toFixed(3)})`;
            ctx.beginPath(); ctx.moveTo(a.x + ox, a.y + oy); ctx.lineTo(b.x + ox, b.y + oy); ctx.stroke();
          }
        }
      }
      for (const p of N) {
        const br = .6 + .4 * Math.sin(t * .9 + p.ph);
        const gs = p.r * 7;
        ctx.globalAlpha = Math.min(1, L.alpha * br * .8 * amp);
        ctx.drawImage(GLOW[mode], p.x + ox - gs / 2, p.y + oy - gs / 2, gs, gs);
        ctx.globalAlpha = Math.min(1, L.alpha * br * amp);
        ctx.drawImage(CORE[mode], p.x + ox - p.r, p.y + oy - p.r, p.r * 2, p.r * 2);
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    if (!reduce) raf = requestAnimationFrame(frame);
  }

  function start() { cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); }

  addEventListener('pointermove', e => {
    mouse.tx = (e.clientX / innerWidth - .5) * 2;
    mouse.ty = (e.clientY / innerHeight - .5) * 2;
  });
  addEventListener('resize', () => { build(); if (reduce) frame(performance.now()); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancelAnimationFrame(raf); else if (!reduce) start(); });

  build();
  if (reduce) frame(performance.now()); else start();
})();

/* تقسيم النص إلى كلمات قابلة للإشارة، وتكبير متدرج للكلمات القريبة من المؤشر */
(function () {
  const SKIP = 'button,input,textarea,select,script,style,svg,code,pre,.no-wrap-words,.welcome-ticker,.home-ticker,.w-hl';
  const MAX = 0.2, RANGE = 120, LIFT = 4;
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const state = new WeakMap();
  const active = new Set();
  let raf = 0;
  let currentParent = null;

  function wrapRoot(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) {
      const n = walker.currentNode;
      if (!n.nodeValue || !/\S/.test(n.nodeValue)) continue;
      const parent = n.parentElement;
      if (!parent || parent.closest(SKIP)) continue;
      const cs = getComputedStyle(parent);
      if (cs.backgroundClip === 'text' || cs.webkitBackgroundClip === 'text') continue;
      // لا نقسم النص داخل عناصر الشبكة أو الصفوف المرنة حتى لا تتغير المسافات
      if (/flex|grid/.test(cs.display)) continue;
      nodes.push(n);
    }
    nodes.forEach(n => {
      const frag = document.createDocumentFragment();
      n.nodeValue.split(/(\s+)/).forEach(part => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
        const sp = document.createElement('span');
        sp.className = 'w-hl';
        sp.textContent = part;
        frag.appendChild(sp);
      });
      n.parentNode.replaceChild(frag, n);
    });
  }

  let queued = false;
  function schedule() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; wrapRoot(document.body); });
  }
  window.addEventListener('DOMContentLoaded', schedule);
  new MutationObserver(muts => {
    if (muts.some(m => [...m.addedNodes].some(n => !(n.nodeType === 1 && n.classList.contains('w-hl')) && !(n.nodeType === 3 && !/\S/.test(n.nodeValue))))) schedule();
  }).observe(document.body, { childList: true, subtree: true });

  if (reduce) return;

  function wordsOf(parent) {
    return [...parent.children].filter(c => c.classList && c.classList.contains('w-hl'));
  }
  function paint() {
    raf = 0;
    let moving = false;
    [...active].forEach(el => {
      const st = state.get(el);
      st.cur += (st.target - st.cur) * 0.2;
      if (Math.abs(st.target - st.cur) < 0.002) st.cur = st.target;
      const k = (st.cur - 1) / MAX;
      el.style.transform = st.cur === 1 ? '' : `translateY(${(-k * LIFT).toFixed(2)}px) scale(${st.cur.toFixed(3)})`;
      el.classList.toggle('hot', st.hot && st.cur > 1.05);
      if (st.cur === st.target) {
        if (st.target === 1) { active.delete(el); el.classList.remove('hot'); el.style.transform = ''; }
      } else moving = true;
    });
    if (moving) raf = requestAnimationFrame(paint);
  }
  function kick() { if (!raf) raf = requestAnimationFrame(paint); }

  function aim(x, parent) {
    let best = null, bestK = -1;
    wordsOf(parent).forEach(el => {
      let st = state.get(el);
      if (!st) { st = { cur: 1, target: 1, hot: false }; state.set(el, st); }
      const r = el.getBoundingClientRect();
      const d = Math.abs(x - (r.left + r.width / 2));
      const k = Math.exp(-Math.pow(d / RANGE, 2));
      st.target = 1 + MAX * k;
      st.hot = false;
      active.add(el);
      if (k > bestK) { bestK = k; best = el; }
    });
    if (best) state.get(best).hot = true;
    kick();
  }
  function release(parent) {
    wordsOf(parent).forEach(el => {
      const st = state.get(el);
      if (!st) return;
      st.target = 1; st.hot = false;
      active.add(el);
    });
    kick();
  }

  document.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    const t = e.target instanceof Element ? e.target.closest('.w-hl') : null;
    let parent = t ? t.parentElement : null;
    if (!parent && currentParent && currentParent.contains(e.target)) parent = currentParent;
    if (parent !== currentParent) {
      if (currentParent) release(currentParent);
      currentParent = parent;
    }
    if (parent) aim(e.clientX, parent);
  });
  document.documentElement.addEventListener('mouseleave', () => { if (currentParent) { release(currentParent); currentParent = null; } });
  window.addEventListener('blur', () => { if (currentParent) { release(currentParent); currentParent = null; } });
})();

/* شريط الفصول في الواجهة: تكبير الأيقونة القريبة من المؤشر كما في شريط الأدوات */
(function () {
  const row = document.querySelector('.chap-row');
  if (!row || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
  const items = () => [...row.querySelectorAll(':scope > .chap-sq')];
  row.addEventListener('mousemove', e => {
    items().forEach(el => {
      const r = el.getBoundingClientRect();
      const d = Math.abs(e.clientX - (r.left + r.width / 2));
      const k = Math.exp(-Math.pow(d / 90, 2));
      el.style.transform = `translateY(${(-10 * k).toFixed(1)}px) scale(${(1 + 0.3 * k).toFixed(3)})`;
    });
  });
  row.addEventListener('mouseleave', () => items().forEach(el => { el.style.transform = ''; }));
})();

// ===== توجيه التدريب داخل المنصة (#training) في التبويب نفسه =====
function applyRoute() {
  const tv = document.getElementById('trainingView');
  if (!tv) return;
  const inTraining = location.hash === '#training';
  const parts = {
    main: document.getElementById('mainPlatformTop'),
    header: document.querySelector('header'),
    footer: document.querySelector('footer'),
    rail: document.getElementById('scrollRail')
  };
  if (inTraining) {
    const welcome = document.getElementById('welcomeOverlay');
    if (welcome) welcome.classList.add('hidden');
    Object.values(parts).forEach(el => { if (el) el.hidden = true; });
    tv.hidden = false;
  } else {
    tv.hidden = true;
    Object.values(parts).forEach(el => { if (el) el.hidden = false; });
  }
  window.scrollTo({ top: 0 });
}
window.addEventListener('hashchange', applyRoute);
document.addEventListener('click', e => {
  const back = e.target.closest && e.target.closest('#trainBack');
  if (!back) return;
  e.preventDefault();
  history.replaceState(null, '', location.pathname + location.search);
  applyRoute();
});
applyRoute();

// ===== صوت النقر (نقر خشبي) وتفاعل مرئي لكل زر حسب نوع الإجراء =====
(function () {
  let ac = null;
  function audio() {
    if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ac = new C(); }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function tick(f, dur, decay, delay) {
    setTimeout(function () {
      const c = audio(); if (!c) return;
      const n = Math.floor(c.sampleRate * dur);
      const buf = c.createBuffer(1, n, c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) {
        const t = i / c.sampleRate;
        d[i] = (Math.sin(2 * Math.PI * f * t) * 0.7 + (Math.random() * 2 - 1) * 0.3) * Math.exp(-decay * t) * 0.5;
      }
      const src = c.createBufferSource(); src.buffer = buf; src.connect(c.destination); src.start();
    }, delay || 0);
  }
  const SOUNDS = {
    move:  [[2400, 0.025, 120, 0]],
    enter: [[900, 0.05, 70, 0], [900, 0.05, 70, 90]],
    next:  [[1500, 0.04, 80, 0], [2000, 0.04, 80, 70]],
    prev:  [[2000, 0.04, 80, 0], [1500, 0.04, 80, 70]],
    back:  [[1100, 0.1, 35, 0]]
  };
  const FX = { enter: 'fx-enter', next: 'fx-next', prev: 'fx-prev', back: 'fx-back', move: 'fx-move' };
  let lastAt = 0;
  function play(type) {
    const now = performance.now();
    if (now - lastAt < 40) return;
    lastAt = now;
    (SOUNDS[type] || SOUNDS.enter).forEach(function (s) { tick(s[0], s[1], s[2], s[3]); });
  }
  function kind(el) {
    if (el.closest('#grid') || el.classList.contains('sq')) return 'move';
    const label = ((el.getAttribute('aria-label') || '') + ' ' + (el.textContent || '')).replace(/\s+/g, ' ').trim();
    if (el.id === 'prev' || label.indexOf('السابق') !== -1) return 'prev';
    if (el.id === 'next' || label.indexOf('التالي') !== -1 || label.indexOf('عرض النتيجة') !== -1) return 'next';
    if (['رجوع', 'العودة', 'الرئيسي', 'إغلاق', 'إلغاء', '✕', '×'].some(function (w) { return label.indexOf(w) !== -1; })) return 'back';
    if (el.closest('header, nav, .scroll-rail, .view-capsule, [role="tablist"]')) return 'move';
    return 'enter';
  }
  function liveOf(el) {
    if (el.isConnected) return el;
    if (el.id) return document.getElementById(el.id);
    if (el.dataset && el.dataset.i != null) return document.querySelector('#grid .sq[data-i="' + el.dataset.i + '"]');
    if (el.dataset && el.dataset.k != null) return document.querySelector('#opts .opt[data-k="' + el.dataset.k + '"]');
    return null;
  }
  function flash(el, type) {
    el.classList.remove('fx-hit', 'fx-enter', 'fx-next', 'fx-prev', 'fx-back', 'fx-move');
    void el.offsetWidth;
    el.classList.add('fx-hit', FX[type]);
    clearTimeout(el.__fxT);
    el.__fxT = setTimeout(function () { el.classList.remove('fx-hit', FX[type]); }, 480);
  }
  document.addEventListener('click', function (e) {
    const el = e.target && e.target.closest && e.target.closest('button, a, [role="button"], [onclick], .sq, .opt, .chap-sq, .cap-card, .train-card, .chap-card');
    if (!el || el.disabled) return;
    const type = kind(el);
    if (!el.closest('#opts')) play(type);
    setTimeout(function () { const t = liveOf(el); if (t) flash(t, type); }, 0);
  }, true);
  document.addEventListener('keydown', function (e) {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].indexOf(e.key) === -1) return;
    const view = document.getElementById('trainingView');
    if (view && !view.hidden) play('move');
  }, true);
})();
