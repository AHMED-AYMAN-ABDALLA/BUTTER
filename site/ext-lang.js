/* «زبدة»: interface language for the College of Business and College of Social Sciences course rooms (ext/b-*, ext/s-*).
   The rooms are written in one language only, their book's. This adds three choices above the study tools:
     عربي + English  the room as it is built (Arabic interface with some English labels)
     عربي            every interface label in Arabic
     English         every interface label in English
   Only interface text changes: buttons, tabs, headings of the study steps, progress lines, test titles and the
   right/wrong words. Lesson text, questions, options and explanations stay in the language of the course book.
   app.js injects this file only into b-/s- rooms (Information Technology rooms never load it). The choice is kept
   in the room's own language key, which app.js reads back into the platform's reading settings. */
(function () {
  'use strict';
  var CFG = window.__ZB_UI || {};
  var CID = window.__LX_COURSE || CFG.id || '';
  if (!/^[bs]-/.test(CID)) return;
  var LK = CFG.lk || ('zb-ui-lang-' + CID);
  var MODE = null;
  try { MODE = localStorage.getItem(LK); } catch (e) {}
  /* English is stored as «ui-en», never «en»: two rooms (Finance 1, Principles of Statistics) still hold an older
     translated copy that their own code shows for «en», and the explanation must stay in the book's language */
  MODE = MODE === 'ui-en' || MODE === 'en' ? 'en' : MODE === 'ar' ? 'ar' : 'mix';
  if (MODE === 'en') { try { localStorage.setItem(LK, 'ui-en'); } catch (e) {} }
  window.__ZB_UI_LANG = MODE;

  /* [as built, Arabic, English]: '' means "leave as it is" in that mode. In patterns # is a number and * is the rest
     of the line (an explanation or a course name, which is never translated). */
  var D = [
    // reading settings in the room's top bar
    ['تلقائي', '', 'Auto'], ['نهاري', '', 'Light'], ['ليلي', '', 'Dark'],
    // the map of study steps at the top of each lesson, and the step headings
    ['وش هو؟', '', 'What is it?'],
    ['كيف تكتبه أو تحلّه؟', '', 'How to write or solve it'],
    ['جرّبه بيدك', '', 'Try it yourself'],
    ['وش يصير لو غلطت؟', '', 'Common mistakes'],
    ['احفظ للاختبار', '', 'Remember for the exam'],
    ['اختبر فهمك', '', 'Check your understanding'],
    ['أسئلة سريعة على هالدرس. تقدر ترجع للشرح فوق في أي وقت.', '', 'Quick questions on this lesson. You can go back to the explanation above at any time.'],
    ['طبّق بيدك (اختياري)', '', 'Practice it yourself (optional)'],
    ['تقريبًا # دقايق', '', 'About # min'],
    ['تقريبًا # دقيقة', '', 'About # min'],
    ['نسخ', '', 'Copy'], ['تم النسخ', '', 'Copied'], ['انتسخ', '', 'Copied'],
    ['Quiz (optional): # questions', 'اختبار قصير (اختياري): # أسئلة', ''],
    ['Quiz (optional): # question', 'اختبار قصير (اختياري): سؤال #', ''],
    ['Exam-style test: multiple choice and True/False', 'اختبار بأسلوب الاختبارات: اختيار من متعدد وصح وخطأ', ''],
    ['الاختبار والتطبيق اختياريين.', '', 'The quiz and the practice are optional.'],
    ['أخطاء تتكرر:', '', 'Common mistakes:'], ['أخطاء شائعة:', '', 'Common mistakes:'], ['Common mistakes:', 'أخطاء شائعة:', ''],
    // buttons
    ['Next question', 'السؤال التالي', ''],
    ['الدرس التالي', '', 'Next lesson'],
    ['روح للدرس التالي', '', 'Go to the next lesson'],
    ['لاختبار الشابتر', '', 'To the chapter test'],
    ['روح لاختبار الشابتر', '', 'Go to the chapter test'],
    ['تخطَّ الاختبار', '', 'Skip the quiz'],
    ['حل اختبار الفصل: اختيار وصح وخطأ', '', 'Take the chapter test: multiple choice and True/False'],
    ['صحّح الاختيار والصح والخطأ', '', 'Grade multiple choice and True/False'],
    ['صحّح الاختيار', '', 'Grade multiple choice'],
    ['شوف الإجابة النموذجية', '', 'Show the model answer'],
    ['جاوبت صح', '', 'I got it right'],
    ['عيد الاختبار', '', 'Retake the test'],
    ['ابدأ من جديد', '', 'Start over'],
    ['ابدأ الشابتر من جديد', '', 'Restart the chapter'],
    ['ابدأ النماذج من جديد', '', 'Restart the models'],
    ['صحّح الحل', '', 'Check the solution'],
    ['شوف الحل', '', 'Show the solution'],
    ['اكتب الحل', '', 'Write the solution'],
    ['اكتب الأرقام، رقم في كل سطر بنفس الترتيب.', '', 'Write the numbers, one per line, in the same order.'],
    ['احسب', '', 'Calculate'], ['Calculate', 'احسب', ''],
    ['See result', 'شوف النتيجة', ''],
    // tabs and progress
    ['المراجعة', '', 'Review'], ['ليلة الفاينل', '', 'Night before the final'],
    ['الفاينل', '', 'Final'], ['الميد', '', 'Midterm'],
    ['# نماذج', '', '# models'], ['# نموذج', '', '# models'],
    ['المراجعة: # فصول', '', 'Review: # chapters'],
    ['المراجعة: # وحدات', '', 'Review: # units'],
    ['الفاينل: # من # نماذج', '', 'Final: # of # models'],
    ['الميد: # من # نماذج', '', 'Midterm: # of # models'],
    ['الفصل #: # من # دروس', '', 'Chapter #: # of # lessons'],
    ['الوحدة #: # من # دروس', '', 'Unit #: # of # lessons'],
    ['Chapter #: # من # دروس', 'الفصل #: # من # دروس', 'Chapter #: # of # lessons'],
    ['Unit #: # من # دروس', 'الوحدة #: # من # دروس', 'Unit #: # of # lessons'],
    ['الفصل #', '', 'Chapter #'], ['الوحدة #', '', 'Unit #'],
    ['Chapter #', 'الفصل #', ''], ['Unit #', 'الوحدة #', ''],
    ['الدرس # مكتمل.', '', 'Lesson # complete.'],
    ['مكتمل', '', 'Complete'], ['✓ مكتمل', '', '✓ Complete'],
    ['أفضل نتيجة #/#', '', 'Best score #/#'],
    ['# / # · Correct: #', '# / # · صح: #', ''],
    // chapter pages, the review page and the practice models
    ['اختبار الفصل #', '', 'Chapter # test'], ['اختبار الوحدة #', '', 'Unit # test'],
    ['اختبار Chapter #', 'اختبار الفصل #', 'Chapter # test'],
    ['جدول المراجعة: الفصل #', '', 'Review table: Chapter #'],
    ['جدول المراجعة: الوحدة #', '', 'Review table: Unit #'],
    ['جدول المراجعة: Chapter #', 'جدول المراجعة: الفصل #', 'Review table: Chapter #'],
    ['مراجعة الفاينل', '', 'Final review'],
    ['مراجعة سريعة', '', 'Quick review'],
    ['النقاط الصعبة والفخاخ', '', 'Tricky points and traps'],
    ['أهم النقاط', '', 'Key points'],
    ['الأسئلة الكتابية', '', 'Written questions'],
    ['كل نقاط الفصل، درس درس', '', 'Every point of the chapter, lesson by lesson'],
    ['بأسلوب الاختبارات السابقة', '', 'In the style of past exams'],
    ['نماذج تدريبية للفاينل', '', 'Practice models for the final'],
    ['نماذج تدريبية للميد', '', 'Practice models for the midterm'],
    ['مراجعة الميد', '', 'Midterm review'],
    ['مراجعة الميد · نموذج تدريبي', '', 'Midterm review · Practice model'],
    ['نموذج تدريبي لمراجعة الميد (الفصول # إلى #)', '', 'Practice model for the midterm review (chapters # to #)'],
    ['أسئلة تدريب على أهم نقاط الميد من نص المقرر، وكل سؤال مكتوب عليه فصله.', '', 'Practice questions on the main midterm points, from the course text. Each question shows its chapter.'],
    ['أسئلة تدريب مكتوبة لهذا الموقع من نص المقرر على نقاط ملخص مراجعة الميد، وكل سؤال مكتوب عليه فصله.', '', 'Practice questions written for this site from the course text on the points of a midterm review summary. Each question shows its chapter.'],
    ['الفاينل · النموذج #', '', 'Final · Model #'],
    ['الميد · النموذج #', '', 'Midterm · Model #'],
    ['فاينل · نموذج تدريبي #', '', 'Final · Practice model #'],
    ['ميد · نموذج تدريبي #', '', 'Midterm · Practice model #'],
    ['نموذج تدريبي # للفاينل (المنهج كامل)', '', 'Practice model # for the final (full syllabus)'],
    ['نموذج تدريبي # للميد (الفصول # إلى #)', '', 'Practice model # for the midterm (chapters # to #)'],
    ['نموذج تدريبي # للميد (الوحدات # إلى #)', '', 'Practice model # for the midterm (units # to #)'],
    ['في هذا الاختبار: # من اختبارات سابقة، و # مراجعة عامة بأسلوب الاختبار.', '', 'In this test: # from past exams and # general review in exam style.'],
    ['السؤال الأول: اختيار من متعدد', '', 'Question 1: Multiple choice'],
    ['السؤال الثاني: صح أو خطأ', '', 'Question 2: True or False'],
    ['Question #: Multiple choice', 'السؤال #: اختيار من متعدد', ''],
    ['Question #: True or False', 'السؤال #: صح أو خطأ', ''],
    ['اختر الإجابة الصحيحة:', '', 'Choose the correct answer:'],
    ['ضع صح أو خطأ أمام كل عبارة:', '', 'Mark each statement True or False:'],
    ['Question: Choose the correct answer:', 'السؤال: اختر الإجابة الصحيحة:', ''],
    ['Question: Which of the following sentences is True or False?', 'السؤال: حدد الصح والخطأ في العبارات التالية:', ''],
    ['[ # درجات ]', '', '[ # marks ]'], ['[ # درجة ]', '', '[ # marks ]'], ['[ # Marks ]', '[ # درجات ]', ''],
    ['سؤال كتابي # من #', '', 'Written question # of #'],
    ['سؤال مقالي #', '', 'Essay question #'],
    ['السؤال المقالي الأول', '', 'Essay question 1'], ['السؤال المقالي الثاني', '', 'Essay question 2'],
    ['سؤال مقالي', '', 'Essay question'], ['Essay question', 'سؤال مقالي', ''],
    ['مسألة', '', 'Problem'], ['سؤال تدريب', '', 'Practice question'],
    ['صح', '', 'True'], ['خطأ', '', 'False'], ['True', 'صح', ''], ['False', 'خطأ', ''],
    // where a question comes from
    ['مولّد', '', 'Practice'],
    ['تدريب بأسلوب الاختبار', '', 'Exam-style practice'],
    ['Exam-style · مراجعة عامة بأسلوب الاختبار', 'بأسلوب الاختبار · مراجعة عامة بأسلوب الاختبار', 'Exam-style · General review in exam style'],
    ['سؤال تدريب · سؤال تدريب بأسلوب الاختبار (مكتوب لهذا الموقع)', '', 'Practice question · Exam-style practice question (written for this site)'],
    ['سؤال تدريب بأسلوب الاختبار (مكتوب لهذا الموقع)', '', 'Exam-style practice question (written for this site)'],
    ['من المقرر', '', 'From the course'],
    ['من السلايدات', '', 'From the slides'], ['From the slides', 'من السلايدات', ''],
    ['من الشرائح', '', 'From the slides'],
    ['سلايدات المقرر', '', 'Course slides'], ['من السلايدات · سلايدات المقرر', '', 'From the slides · Course slides'],
    ['كتاب المقرر', '', 'Course book'], ['من الكتاب · كتاب المقرر', '', 'From the book · Course book'],
    ['ملزمة المقرر', '', 'Course notes'], ['من الملزمة · ملزمة المقرر', '', 'From the notes · Course notes'],
    ['أسئلة من سلايدات المقرر.', '', 'Questions from the course slides.'],
    ['Questions from the course slides.', 'أسئلة من سلايدات المقرر.', ''],
    ['أسئلة من شرائح المقرر.', '', 'Questions from the course slides.'],
    ['أسئلة من ملفات المقرر.', '', 'Questions from the course files.'],
    ['أسئلة من ملزمة المقرر.', '', 'Questions from the course notes.'],
    ['أسئلة من ملخصات المقرر وتجميعات الطلاب.', '', 'Questions from course summaries and student collections.'],
    ['نموذج تدريبي مكتوب لهذا الموقع من سلايدات المقرر، والإجابات النموذجية من عندنا.', '', 'A practice model written for this site from the course slides. The model answers are ours.'],
    ['نموذج تدريبي مكتوب لهذا الموقع من ملزمة المقرر، والإجابات النموذجية من عندنا.', '', 'A practice model written for this site from the course notes. The model answers are ours.'],
    ['نموذج تدريبي مكتوب لهذا الموقع من كتاب المقرر، والإجابات النموذجية من عندنا.', '', 'A practice model written for this site from the course book. The model answers are ours.'],
    ['نموذج تدريبي مكتوب لهذا الموقع من ملفات المقرر، والإجابات النموذجية من عندنا.', '', 'A practice model written for this site from the course files. The model answers are ours.'],
    ['نموذج تدريبي مكتوب لهذا الموقع من كتاب المقرر، والحلول من عندنا ومتحقق منها.', '', 'A practice model written for this site from the course book. The solutions are ours and checked.'],
    ['الإجابة النموذجية:', '', 'Model answer:'], ['الحل:', '', 'Solution:'],
    ['Question # (*)', 'السؤال # (*)', ''],
    ['السؤال الأول (*)', '', 'Question 1 (*)'], ['السؤال الثاني (*)', '', 'Question 2 (*)'], ['السؤال الثالث (*)', '', 'Question 3 (*)'],
    ['السؤال الرابع (*)', '', 'Question 4 (*)'], ['السؤال الخامس (*)', '', 'Question 5 (*)'],
    ['صنّف:', '', 'Classify:'], ['صنّف العبارة:', '', 'Classify the statement:'],
    ['صنّف كل عبارة:', '', 'Classify each statement:'], ['صنّف كل عنصر:', '', 'Classify each item:'],
    // right / wrong after an answer: only the first word changes, the explanation after it stays as written
    ['Correct.*', 'إجابة صحيحة.*', ''], ['Wrong.*', 'إجابة خاطئة.*', ''], ['ما جاوبت.*', '', 'Not answered.*'],
    ['صح.*', '', 'Correct.*'], ['خطأ.*', '', 'Wrong.*']
  ];
  /* course code prefixes in the top line «دار 1201 · …» */
  var CODE = { 'دار': 'BUS', 'حسب': 'ACC', 'قصد': 'ECO', 'أمن': 'INS', 'مال': 'FIN', 'جمع': 'SOC', 'خدم': 'SW', 'احص': 'STA',
    'بشر': 'HRM', 'نفس': 'PSY', 'نما': 'MIS', 'صرف': 'BNK', 'تسق': 'MKT', 'إدا': 'SCM', 'نجل': 'ENG', 'ريد': 'ENT', 'سلم': 'ISL', 'نحو': 'ARB' };
  var COURSE_PIECE = { 'الفصل #': 'Chapter #', 'الوحدة #': 'Unit #', 'نماذج تدريبية': 'Practice models', 'المنهج كامل': 'Full syllabus', 'مراجعة الفاينل': 'Final review' };
  var COURSE_PIECE_AR = { 'Chapter #': 'الفصل #', 'Unit #': 'الوحدة #' };

  var norm = function (s) { return String(s).replace(/[\u2066-\u2069\u200e\u200f]/g, '').replace(/\s+/g, ' ').trim(); };
  var reEsc = function (s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };
  var NUM = '(\\d[\\d.,]*)';
  var EXACT = Object.create(null), PATS = [];
  var col = MODE === 'ar' ? 1 : 2;
  function fill(tpl, caps) { var k = 0; return tpl.replace(/#|\*/g, function () { var v = caps[k++]; return v === undefined ? '' : v; }); }
  D.forEach(function (r) {
    var out = r[col]; if (!out) return;
    if (/#|\*/.test(r[0])) {
      var src = reEsc(r[0]).replace(/#/g, NUM).replace(/\\\*/g, '(.*)');
      PATS.push([new RegExp('^' + src + '$'), out]);
    } else EXACT[r[0]] = out;
  });
  function pieceT(p) {
    var t = p.replace(/\d+/g, '#'), m = p.match(/\d+/g) || [], map = MODE === 'en' ? COURSE_PIECE : COURSE_PIECE_AR;
    if (map[t]) return fill(map[t], m);
    return null;
  }
  var TFW = { 'صح': 1, 'خطأ': 1, 'True': 1, 'False': 1 }, ERRW = { 'أخطاء تتكرر:': 1, 'أخطاء شائعة:': 1, 'Common mistakes:': 1 };
  var WHY = /^(Correct\.|Wrong\.|ما جاوبت\.|صح\.|خطأ\.)/;
  function translate(t, ctx) {
    if (!t || ctx === 'none') return null;
    if (ctx === 'tf' && !TFW[t]) return null;
    if (ctx === 'why' && !WHY.test(t)) return null;
    if (ctx === 'errs' && !ERRW[t]) return null;
    if (EXACT[t] !== undefined) return EXACT[t];
    for (var i = 0; i < PATS.length; i++) { var m = PATS[i][0].exec(t); if (m) return fill(PATS[i][1], m.slice(1)); }
    return null;
  }
  /* where an element sits decides what may change in it: lesson text, questions, options and explanations are the
     course's own words and never change (only the True/False words, the right/wrong word and the mistakes label) */
  function context(el) {
    if (el.closest('.qtext, .idea, .exam, .errs, .fmt, .how, td, th, .lx-code, .kwcard, .endef')) return 'none';
    if (el.closest('.opt')) return 'tf';
    if (el.closest('.why')) return 'why';
    if (el.closest('.sc') && !el.closest('.box, .lab, .task, .lx-check, h3, button, .row')) return 'errs';
    return 'all';
  }
  /* «دار 1201 · الفصل 3» and «دار 1201 · نماذج تدريبية · المنهج كامل»: the code and the known pieces change, a course name stays */
  function courseLine(t, top) {
    var parts = t.split(' · '); if (parts.length < 2) return null;
    var changed = false;
    var out = parts.map(function (p, i) {
      if (i === 0 && MODE === 'en') { var m = /^(\S+) (\d+)$/.exec(p); if (m && CODE[m[1]]) { changed = true; return CODE[m[1]] + ' ' + m[2]; } return p; }
      var x = pieceT(p); if (x) { changed = true; return x; }
      if (top && i === parts.length - 1 && MODE === 'en' && CFG.en && /[\u0600-\u06FF]/.test(p)) { changed = true; return CFG.en; }
      return p;
    });
    return changed ? out.join(' · ') : null;
  }

  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, SELECT: 1, OPTION: 1, PRE: 1, CODE: 1, svg: 1, SVG: 1 };
  function isRun(n) { return n.nodeType === 3 || (n.nodeType === 1 && n.nodeName === 'BDI' && n.className === 'lx'); }
  /* consecutive text nodes (with the small isolates the room adds around Latin words and numbers) are one label */
  function doEl(el) {
    if (SKIP[el.nodeName]) return;
    var kids = Array.prototype.slice.call(el.childNodes), runs = [], cur = [];
    for (var i = 0; i < kids.length; i++) { if (isRun(kids[i])) cur.push(kids[i]); else { if (cur.length) runs.push(cur); cur = []; } }
    if (cur.length) runs.push(cur);
    if (!runs.length || el.closest('.lx-code, .zb-ui-seg')) return;
    var isCourse = el.classList && el.classList.contains('course'), ctx = null;
    runs.forEach(function (run) {
      var raw = run.map(function (n) { return n.textContent; }).join(''), t = norm(raw);
      if (!t || t.length > 160) return;
      var out = null;
      if (isCourse && runs.length === 1) { ctx = ctx || context(el); if (ctx === 'all') out = courseLine(t, !!el.closest('.top')); }
      if (out === null) out = translate(t, 'all');          // cheap check first: most text is no label at all
      if (out === null || out === t) return;
      ctx = ctx || context(el);                             // only then look at where it sits
      if (ctx === 'none') return;
      if (ctx !== 'all') { out = translate(t, ctx); if (out === null || out === t) return; }
      var lead = /^\s/.test(raw) ? ' ' : '', trail = /\s$/.test(raw) ? ' ' : '';
      var tn = document.createTextNode(lead + out + trail);
      run[0].parentNode.insertBefore(tn, run[0]);
      run.forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
    });
  }
  function walk(root) {
    if (!root || root.nodeType !== 1) { if (root && root.nodeType === 3 && root.parentNode) doEl(root.parentNode); return; }
    if (SKIP[root.nodeName]) return;
    doEl(root);
    var all = root.querySelectorAll('*');                // a static list: labels change while it is walked
    for (var i = 0; i < all.length; i++) doEl(all[i]);
  }

  /* the switch: the room's hidden language buttons become three, at the top of the room */
  var LABELS = [['mix', 'عربي + English'], ['ar', 'عربي'], ['en', 'English']];
  function seg() {
    var g = document.getElementById('segLang'), prefs = document.querySelector('.top .prefs');
    if (!g) { if (!prefs) return; g = document.createElement('div'); g.id = 'segLang'; prefs.appendChild(g); }
    g.className = 'seg zb-ui-seg'; g.removeAttribute('hidden'); g.style.display = '';
    g.setAttribute('role', 'group'); g.setAttribute('aria-label', MODE === 'en' ? 'Interface language' : 'لغة الواجهة');
    g.setAttribute('title', MODE === 'en' ? 'Interface language. The explanation stays in the language of the course book.' : 'لغة الواجهة. الشرح يبقى بلغة كتاب المادة.');
    g.innerHTML = LABELS.map(function (o) { return '<button type="button" data-zb-ui="' + o[0] + '" aria-pressed="' + (o[0] === MODE) + '">' + o[1] + '</button>'; }).join('');
    [].forEach.call(g.querySelectorAll('[data-zb-ui]'), function (b) {
      b.onclick = function () {
        var v = b.getAttribute('data-zb-ui'); if (v === MODE) return;
        try { localStorage.setItem(LK, v === 'en' ? 'ui-en' : v); } catch (e) {}
        try { if (window.parent && window.parent !== window && window.parent.__zbUiLang) window.parent.__zbUiLang(CID, v); } catch (e) {}
        location.reload();
      };
    });
  }
  function start() {
    try { seg(); } catch (e) {}
    if (MODE === 'mix') return;
    var root = document.getElementById('root') || document.body;
    try { walk(root); } catch (e) {}
    var busy = false;
    var mo = new MutationObserver(function (muts) {
      if (busy) return; busy = true;
      try {
        muts.forEach(function (m) {
          if (m.type === 'characterData') { if (m.target.parentNode) doEl(m.target.parentNode); }
          else { m.addedNodes.forEach(function (n) { walk(n); }); if (m.target && m.target.nodeType === 1) doEl(m.target); }
        });
      } catch (e) {} finally { mo.takeRecords(); busy = false; }
    });
    mo.observe(root, { childList: true, subtree: true, characterData: true });
    window.__zbUiWalk = walk;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
