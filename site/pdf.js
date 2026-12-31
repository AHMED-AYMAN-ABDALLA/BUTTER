/* زبدة · lesson and chapter summaries as PDF (added 2026-12-31).
   Builds a clean A4 document from the course data and opens the browser's
   "Save as PDF" (print) dialog. Text stays real text, so Arabic shapes correctly.
   Turned on per course in ZPDF.COURSES. Reads the app's globals: COURSE, CH, SLIDES,
   COURSE_META, esc, bold, showEn, showAr, T. */
(function () {
  'use strict';
  var COURSES = ['sec'];
  var BRAND = '#4B4BF0', BRAND2 = '#18A9D6', INK = '#141842', MUTED = '#5B6394', LINE = '#E3E6F2';

  function on() { try { return COURSES.indexOf(COURSE) >= 0 && !!CH && SLIDES && SLIDES.length; } catch (e) { return false; } }
  function tt(a, e) { try { return T(a, e); } catch (x) { return a; } }
  function courseName() {
    try { var m = COURSE_META.find(function (x) { return x.id === COURSE; }) || {}; return { ar: m.ar || '', en: m.en || '' }; } catch (e) { return { ar: '', en: '' }; }
  }
  function chLabel() { return CH.label ? CH.label : 'الفصل ' + CH.num; }
  function wantEn() { try { return showEn(); } catch (e) { return true; } }
  function wantAr() { try { return showAr(); } catch (e) { return true; } }
  function today() {
    try { return new Date().toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { year: 'numeric', month: 'long', day: 'numeric' }); } catch (e) { return new Date().toISOString().slice(0, 10); }
  }

  /* ---------- one lesson (slide) ---------- */
  function itemHTML(it) {
    var en = wantEn() || !it.ar, ar = wantAr() && it.ar;
    var code = it.code && it.code.raw ? '<pre class="code" dir="ltr">' + esc(it.code.raw) + '</pre>' : '';
    return '<div class="item' + (it.hot ? ' hot' : '') + '">' +
      (it.h ? '<h4 dir="' + (/^[\x00-\x7F]*$/.test(it.h) ? 'ltr' : 'rtl') + '">' + (it.hot ? '<span class="star" title="مهم للاختبار">★</span>' : '') + '<span dir="auto">' + esc(it.h) + '</span></h4>' : (it.hot ? '<div class="hotlab">★ مهم للاختبار</div>' : '')) +
      (en ? '<p class="en" dir="ltr">' + bold(it.en || '') + '</p>' : '') +
      (ar ? '<p class="ar" dir="rtl">' + bold(it.ar) + '</p>' : '') + code + '</div>';
  }
  function exploreHTML(x) {
    if (!x || !x.nodes || !x.nodes.length) return '';
    return '<div class="box concepts"><div class="boxh">' + esc(x.title || 'مفاهيم') + '</div><table>' +
      x.nodes.map(function (n) {
        return '<tr><th dir="ltr">' + esc(n.k || '') + '</th><td>' + (wantEn() || !n.ar ? '<div class="en" dir="ltr">' + bold(n.en || '') + '</div>' : '') + (wantAr() && n.ar ? '<div class="ar" dir="rtl">' + bold(n.ar) + '</div>' : '') + '</td></tr>';
      }).join('') + '</table></div>';
  }
  function qsHTML(qs) {
    if (!qs || !qs.length) return '';
    return '<div class="qs"><div class="qsh">أسئلة للمراجعة مع الحل</div><ol dir="ltr">' + qs.map(function (q) {
      var ord = order((q.o || []).length, q.q), opts = ord.map(function (k) { return q.o[k]; }), ca = ord.indexOf(q.a), ans = q.o ? q.o[q.a] : '';
      if (q.tf) { opts = q.o || []; ca = q.a; }
      return '<li><div class="qq" dir="ltr">' + esc(q.q) + '</div>' +
        (q.tf ? '' : '<ul class="opts" dir="ltr">' + opts.map(function (o, i) { return '<li class="' + (i === ca ? 'ok' : '') + '">' + String.fromCharCode(97 + i) + ') ' + esc(o) + '</li>'; }).join('') + '</ul>') +
        '<div class="qa" dir="ltr"><b>Answer:</b> ' + esc(ans === undefined ? '' : ans) + '</div>' +
        ((q.j || q.e) ? '<div class="qj" dir="rtl">' + esc(q.j || q.e) + '</div>' : '') + '</li>';
    }).join('') + '</ol></div>';
  }
  /* the options come stored with the answer first: show them in a fixed mixed order */
  function order(n, seed) {
    var a = [], h = 2166136261, k; for (k = 0; k < n; k++) a.push(k);
    for (k = 0; k < String(seed).length; k++) { h ^= String(seed).charCodeAt(k); h = Math.imul(h, 16777619) >>> 0; }
    for (k = n - 1; k > 0; k--) { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; var j = h % (k + 1), t = a[k]; a[k] = a[j]; a[j] = t; }
    return a;
  }
  function lessonHTML(i, inChapter) {
    var sl = SLIDES[i];
    return '<section class="lesson' + (inChapter ? ' brk' : '') + '" id="l' + i + '">' +
      '<div class="lhead"><span class="ln">' + (i + 1) + '</span><div><div class="lk">' + esc(chLabel()) + ' · الدرس ' + (i + 1) + ' من ' + SLIDES.length + (sl.sec ? ' · ' + esc(sl.sec) : '') + '</div>' +
      '<h2 dir="' + (/^[\x00-\x7F]*$/.test(sl.title) ? 'ltr' : 'rtl') + '" style="text-align:right">' + esc(sl.title) + '</h2></div></div>' +
      sl.items.map(itemHTML).join('') +
      (sl.figs || []).map(function (f) { return '<figure><img src="' + f.src + '" alt="' + esc(f.alt || '') + '" style="max-width:' + Math.min(f.w || 520, 560) + 'px"><figcaption dir="ltr">' + esc(f.alt || '') + '</figcaption></figure>'; }).join('') +
      (sl.tl ? '<div class="box take"><div class="boxh">الخلاصة</div>' + (wantEn() || !sl.tl.ar ? '<p class="en" dir="ltr">' + esc(sl.tl.en || '') + '</p>' : '') + (wantAr() && sl.tl.ar ? '<p class="ar" dir="rtl">' + esc(sl.tl.ar) + '</p>' : '') + '</div>' : '') +
      exploreHTML(sl.explore) + qsHTML(sl.qs) + '</section>';
  }

  /* ---------- document ---------- */
  function css(c) {
    return '@page{size:A4;margin:16mm 14mm 18mm}' +
      '@page{@bottom-center{content:"زبدة · ' + c.ar.replace(/"/g, '') + ' · صفحة " counter(page) " من " counter(pages);font:9pt "IBM Plex Sans Arabic",sans-serif;color:' + MUTED + '}}' +
      '*{box-sizing:border-box}html{-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
      'body{margin:0;font-family:"IBM Plex Sans Arabic","Inter",system-ui,sans-serif;color:' + INK + ';font-size:10.5pt;line-height:1.65;background:#fff}' +
      '.en{font-family:"Inter","IBM Plex Sans Arabic",sans-serif;text-align:left;margin:.15rem 0}.ar{text-align:right;margin:.15rem 0}' +
      'strong{color:' + INK + ';font-weight:700}code.ic{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:.9em;background:#F1F2FA;padding:0 .25em;border-radius:3px}' +
      '.cover{border-radius:14px;padding:22px 24px;color:#fff;background:linear-gradient(120deg,#6A4BFF 0%,#2F8CFF 55%,#18C9E6 100%);margin-bottom:18px}' +
      '.brand{display:flex;align-items:center;gap:10px;font-weight:700;font-size:15pt}.brand i{display:inline-block;width:22px;height:22px;border-radius:6px;background:#FFD54A;box-shadow:inset -4px -4px 0 rgba(0,0,0,.08)}' +
      '.cover .kind{margin-top:14px;font-size:10pt;opacity:.9}.cover h1{margin:2px 0 4px;font-size:21pt;line-height:1.3}.cover .meta{font-size:9.5pt;opacity:.92;display:flex;gap:14px;flex-wrap:wrap}' +
      '.toc{border:1px solid ' + LINE + ';border-radius:12px;padding:12px 16px;margin:0 0 6px}.toc h3{margin:0 0 6px;font-size:11pt}.toc ol{margin:0;padding-inline-start:20px;columns:2;column-gap:24px}.toc li{font-size:9.5pt;break-inside:avoid}' +
      '.lesson.brk{break-before:page}.lhead{display:flex;gap:12px;align-items:flex-start;border-bottom:2px solid ' + LINE + ';padding-bottom:8px;margin:2px 0 10px}' +
      '.ln{flex:0 0 auto;width:30px;height:30px;border-radius:9px;background:' + BRAND + ';color:#fff;font-weight:700;display:grid;place-items:center;font-size:11pt}' +
      '.lk{font-size:8.5pt;color:' + MUTED + '}h2{margin:0;font-size:15pt;line-height:1.35}' +
      '.item{padding:7px 12px;border-radius:10px;margin:0 0 7px;break-inside:avoid;border:1px solid transparent}.item.hot{background:#FFF8E1;border-color:#F3DD94}' +
      '.item h4{margin:0 0 2px;font-size:11pt}.item h4 .star{margin-inline-end:5px}.star{color:#C98A00}.hotlab{font-size:8.5pt;color:#9A6B00;font-weight:700}' +
      'pre.code{font:8.5pt/1.5 ui-monospace,Menlo,Consolas,monospace;background:#0F1433;color:#E8ECFF;padding:8px 10px;border-radius:8px;white-space:pre-wrap;text-align:left;margin:6px 0 0}' +
      'figure{margin:8px auto 10px;text-align:center;break-inside:avoid}figure img{width:100%;height:auto;border:1px solid ' + LINE + ';border-radius:8px}figcaption{font-size:8pt;color:' + MUTED + '}' +
      '.box{border:1px solid ' + LINE + ';border-radius:12px;padding:10px 14px;margin:10px 0}.boxh{font-weight:700;font-size:10.5pt;margin-bottom:6px;color:' + BRAND + '}' +
      '.take{background:#F1F5FF;border-color:#D6E0FF;break-inside:avoid}' +
      '.concepts table{width:100%;border-collapse:collapse}.concepts th{text-align:left;vertical-align:top;width:28%;padding:5px 8px;font-size:9.5pt;background:#F6F7FC;border-bottom:1px solid ' + LINE + '}.concepts td{padding:5px 8px;border-bottom:1px solid ' + LINE + ';font-size:9.5pt}.concepts tr{break-inside:avoid}' +
      '.qs{margin:14px 0 6px}.qsh{font-weight:700;font-size:11pt;color:' + BRAND + ';border-bottom:2px solid ' + LINE + ';padding-bottom:4px;margin-bottom:8px;break-after:avoid}.qs ol{margin:0;padding-inline-start:20px}.qs>ol>li{margin:0 0 8px;break-inside:avoid;font-size:9.5pt}.qq{font-weight:600;text-align:left}' +
      '.opts{list-style:none;margin:2px 0;padding:0;text-align:left;color:' + MUTED + '}.opts li.ok{color:#0F7B4B;font-weight:700}.qa{font-size:9.5pt}.qj{color:#2A2F63;background:#F6F7FC;border-radius:8px;padding:4px 8px;margin-top:3px;text-align:right}.qa{text-align:left}' +
      '.endnote{margin-top:14px;font-size:8.5pt;color:' + MUTED + ';text-align:center}' +
      '.bar{position:sticky;top:0;z-index:5;display:flex;gap:10px;align-items:center;justify-content:space-between;padding:10px 14px;background:#fff;border-bottom:1px solid ' + LINE + ';font-size:10pt}' +
      '.bar button{font:inherit;font-weight:700;border:0;border-radius:10px;padding:9px 16px;color:#fff;background:' + BRAND + ';cursor:pointer}' +
      '.wrap{max-width:820px;margin:0 auto;padding:16px}@media print{.bar{display:none}.wrap{padding:0;max-width:none}}';
  }
  function docHTML(kind, idx) {
    var c = courseName(), isCh = kind === 'chapter';
    var title = isCh ? CH.title : SLIDES[idx].title;
    var fileTitle = 'زبدة - ' + c.ar + ' - ' + (isCh ? 'ملخص ' + chLabel() : 'ملخص الدرس ' + (idx + 1));
    var body = isCh ? SLIDES.map(function (s, i) { return lessonHTML(i, i > 0); }).join('') : lessonHTML(idx, false);
    var toc = isCh ? '<div class="toc"><h3>محتوى الفصل</h3><ol dir="ltr">' + SLIDES.map(function (s) { return '<li>' + esc(s.title) + '</li>'; }).join('') + '</ol></div>' : '';
    var nq = (isCh ? SLIDES : [SLIDES[idx]]).reduce(function (a, s) { return a + (s.qs || []).length; }, 0);
    var base = location.href.replace(/[#?].*$/, '').replace(/[^/]*$/, '');
    return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><base href="' + esc(base) + '">' +
      '<meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(fileTitle) + '</title>' +
      '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>' +
      '<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;600;700&family=Inter:wght@400;600;700&display=swap" rel="stylesheet">' +
      '<style>' + css(c) + '</style></head><body>' +
      '<div class="bar"><span>جاهز. اختر «حفظ كـ PDF» من نافذة الطباعة.</span><button type="button" onclick="print()">حفظ PDF</button></div>' +
      '<div class="wrap"><header class="cover"><div class="brand"><i></i>زبدة</div>' +
      '<div class="kind">' + (isCh ? 'ملخص ' + esc(chLabel()) + ' كامل' : 'ملخص الدرس') + ' · ' + esc(c.ar) + (c.en ? ' <span dir="ltr">(' + esc(c.en) + ')</span>' : '') + '</div>' +
      '<h1 dir="' + (/^[\x00-\x7F]*$/.test(title) ? 'ltr' : 'rtl') + '" style="text-align:right">' + esc(title) + '</h1><div class="meta"><span>' + esc(chLabel()) + ' · ' + esc(CH.title) + '</span>' +
      (isCh ? '<span>' + SLIDES.length + ' دروس</span>' : '<span>الدرس ' + (idx + 1) + ' من ' + SLIDES.length + '</span>') +
      '<span>' + nq + ' سؤال مع الحل</span><span>' + esc(today()) + '</span></div></header>' + toc + body +
      '<div class="endnote">ملخص من منصة زبدة للمذاكرة. النقاط المعلّمة بـ ★ مهمة للاختبار.</div></div></body></html>';
  }

  /* ---------- open the save dialog ---------- */
  var busy = false;
  function toast(msg) {
    try {
      var t = document.createElement('div'); t.setAttribute('role', 'status'); t.textContent = msg;
      t.style.cssText = 'position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:9999;background:#141842;color:#fff;padding:10px 16px;border-radius:12px;font:600 14px "IBM Plex Sans Arabic",sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.2);max-width:90vw;text-align:center';
      document.body.appendChild(t); setTimeout(function () { t.remove(); }, 4200);
    } catch (e) {}
  }
  function isIOS() { return /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
  function inApp() { return /Instagram|FBAN|FBAV|Snapchat|TikTok|Line\/|Twitter/i.test(navigator.userAgent); }
  function make(kind, idx) {
    if (busy || !on()) return; busy = true; setTimeout(function () { busy = false; }, 1500);
    var html;
    try { html = docHTML(kind, idx); } catch (e) { toast('صار خطأ في تجهيز الملف، جرّب مرة ثانية.'); return; }
    if (inApp()) toast('إذا ما طلعت نافذة الحفظ، افتح الموقع في متصفح Safari أو Chrome.');
    if (isIOS()) {
      var w = window.open('', '_blank');
      if (!w) { toast('اسمح بالنوافذ المنبثقة عشان يطلع الملف.'); return; }
      w.document.open(); w.document.write(html); w.document.close();
      var go = function () { try { w.focus(); w.print(); } catch (e) {} };
      try { (w.document.fonts ? w.document.fonts.ready : Promise.resolve()).then(function () { setTimeout(go, 400); }); } catch (e) { setTimeout(go, 900); }
      return;
    }
    toast('جاري تجهيز الملف… اختر «حفظ كـ PDF» من نافذة الطباعة.');
    var f = document.createElement('iframe');
    f.setAttribute('aria-hidden', 'true'); f.title = 'pdf';
    f.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0;pointer-events:none';
    document.body.appendChild(f);
    var d = f.contentWindow.document; d.open(); d.write(html); d.close();
    var done = false, fire = function () {
      if (done) return; done = true;
      try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { toast('ما قدرنا نفتح نافذة الحفظ.'); }
      setTimeout(function () { f.remove(); }, 60000);
    };
    var imgs = [].slice.call(d.images || []);
    Promise.all([d.fonts ? d.fonts.ready : Promise.resolve()].concat(imgs.map(function (im) { return im.complete ? 0 : new Promise(function (r) { im.onload = im.onerror = r; }); })))
      .then(function () { setTimeout(fire, 250); });
    setTimeout(fire, 6000);
  }

  /* ---------- buttons the app places ---------- */
  var ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg>';
  function btns(where) {
    if (!on()) return '';
    var last = typeof S !== 'undefined' && S.slide === SLIDES.length - 1;
    var lesson = '<button type="button" class="zpdf-b" data-zpdf="slide"><span class="zpdf-i">' + ICON + '</span><span><b>' + tt('ملخص الدرس PDF', 'Lesson summary PDF') + '</b><small>' + tt('الشرح والخلاصة والأسئلة مع الحل', 'Notes, takeaway and questions with answers') + '</small></span></button>';
    var chapter = '<button type="button" class="zpdf-b zpdf-ch" data-zpdf="chapter"><span class="zpdf-i">' + ICON + '</span><span><b>' + tt('ملخص الفصل كامل PDF', 'Whole chapter PDF') + '</b><small>' + tt(SLIDES.length + ' دروس في ملف واحد', SLIDES.length + ' lessons in one file') + '</small></span></button>';
    if (where === 'home') return '<div class="zpdf">' + chapter + '</div>';
    return '<div class="zpdf">' + lesson + (last ? chapter : '') + '</div>';
  }
  var st = document.createElement('style');
  st.textContent = '.zpdf{display:flex;flex-wrap:wrap;gap:10px;margin:1.4rem 0 .4rem}' +
    '.zpdf-b{flex:1 1 220px;display:flex;align-items:center;gap:12px;text-align:start;font:inherit;color:var(--ink,#141842);background:var(--surface,#fff);border:1px solid var(--line,#E3E6F2);border-radius:14px;padding:12px 14px;cursor:pointer;min-height:56px}' +
    '.zpdf-b:hover{border-color:#8E8BF7}.zpdf-b:focus-visible{outline:3px solid #8E8BF7;outline-offset:2px}' +
    '.zpdf-b b{display:block;font-size:.98rem}.zpdf-b small{display:block;color:var(--muted,#5B6394);font-size:.82rem;margin-top:1px}' +
    '.zpdf-i{flex:0 0 auto;width:38px;height:38px;border-radius:11px;display:grid;place-items:center;color:#fff;background:linear-gradient(120deg,#6A4BFF,#2F8CFF 55%,#18C9E6)}' +
    '.zpdf-ch .zpdf-i{background:#141842}';
  (document.head || document.documentElement).appendChild(st);
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-zpdf]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    if (b.dataset.zpdf === 'chapter') make('chapter'); else make('slide', S.slide);
  }, true);

  window.ZPDF = { on: on, btns: btns, make: make, html: docHTML, COURSES: COURSES };
})();
