/* زبدة · lesson and chapter summaries as PDF (added 2026-12-31).
   Builds a clean A4 document from the course data and opens the browser's
   "Save as PDF" (print) dialog. Text stays real text, so Arabic shapes correctly.
   Turned on per course in ZPDF.COURSES. Reads the app's globals: COURSE, CH, SLIDES,
   COURSE_META, esc, bold, showEn, showAr, T. */
(function () {
  'use strict';
  var COURSES = ['sec', 'iot'];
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
    return '<div class="qs"><div class="qsh">أسئلة للمراجعة مع الحل</div><ol dir="' + dirOf(qs[0].q) + '">' + qs.map(function (q) {
      var ord = orderOpts(q.o || [], q.q), opts = ord.map(function (k) { return q.o[k]; }), ca = ord.indexOf(q.a), ans = q.o ? q.o[q.a] : '';
      if (q.tf) { opts = q.o || []; ca = q.a; }
      return '<li><div class="qq" dir="ltr">' + esc(q.q) + '</div>' +
        (q.tf ? '' : '<ul class="opts" dir="' + dirOf(q.q) + '">' + opts.map(function (o, i) { return '<li class="' + (i === ca ? 'ok' : '') + '">' + (dirOf(q.q) === 'rtl' ? 'أبجدهوزحطي'.charAt(i) : String.fromCharCode(97 + i)) + ') ' + esc(o) + '</li>'; }).join('') + '</ul>') +
        '<div class="qa" dir="' + dirOf(ans) + '"><b>' + (dirOf(ans) === 'ltr' ? 'Answer:' : 'الجواب:') + '</b> ' + esc(ans === undefined ? '' : ans) + '</div>' +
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
  function orderOpts(o, seed) {
    var ord = order(o.length, seed), last = [];
    ord = ord.filter(function (k) { if (/^(all|none|both) of (the )?(above|these)|^كل ما سبق|^جميع ما سبق|^لا شيء مما سبق|^ليس مما سبق/i.test(String(o[k]).trim())) { last.push(k); return false; } return true; });
    return ord.concat(last);
  }
  function dirOf(t) { return /^[\x00-\x7F]*$/.test(String(t || '')) ? 'ltr' : 'rtl'; }
  /* a lesson as {n, total, kick, title, body, qs:[{q, o, a, e, tf}]} */
  function lessonHTML(L, inChapter) {
    return '<section class="lesson' + (inChapter ? ' brk' : '') + '">' +
      '<div class="lhead"><span class="ln">' + L.n + '</span><div><div class="lk">' + esc(L.kick) + '</div>' +
      '<h2 dir="' + dirOf(L.title) + '" style="text-align:right">' + esc(L.title) + '</h2></div></div>' +
      L.body + qsHTML(L.qs) + '</section>';
  }
  /* network security style courses (ALL_COURSES): slides with items */
  function secModel() {
    var c = courseName();
    return {
      course: c, chLabel: chLabel(), chTitle: CH.title,
      lessons: SLIDES.map(function (sl, i) {
        return {
          n: i + 1, total: SLIDES.length, title: sl.title, qs: sl.qs || [],
          kick: chLabel() + ' · الدرس ' + (i + 1) + ' من ' + SLIDES.length + (sl.sec ? ' · ' + sl.sec : ''),
          body: sl.items.map(itemHTML).join('') +
            (sl.figs || []).map(function (f) { return '<figure><img src="' + f.src + '" alt="' + esc(f.alt || '') + '" style="max-width:' + Math.min(f.w || 520, 560) + 'px"><figcaption dir="ltr">' + esc(f.alt || '') + '</figcaption></figure>'; }).join('') +
            (sl.tl ? '<div class="box take"><div class="boxh">الخلاصة</div>' + (wantEn() || !sl.tl.ar ? '<p class="en" dir="ltr">' + esc(sl.tl.en || '') + '</p>' : '') + (wantAr() && sl.tl.ar ? '<p class="ar" dir="rtl">' + esc(sl.tl.ar) + '</p>' : '') + '</div>' : '') +
            exploreHTML(sl.explore)
        };
      })
    };
  }
  /* lesson-page courses inside the course frame (lessons with idea / what / how / fmt / errs / exam / quiz) */
  function extModel(w, ch) {
    var c = courseName(), label = ch.label || ('الفصل ' + ch.num), clean = function (h) { return String(h || '').replace(/<script[\s\S]*?<\/script>/gi, '').replace(/\son\w+="[^"]*"/gi, ''); };
    return {
      course: c, chLabel: label, chTitle: ch.title,
      lessons: ch.lessons.map(function (l, k) {
        var fmt = l.fmt && l.fmt.length ? '<div class="box zfmt"><div class="boxh">الزبدة للحفظ</div><table>' + l.fmt.map(function (p) { return '<tr><th>' + clean(p[0]) + '</th><td>' + esc(p[1]) + '</td></tr>'; }).join('') + '</table></div>' : '';
        var errs = l.errs && l.errs.length ? '<div class="box zerr"><div class="boxh">أخطاء شائعة</div><table><tr><th>الخطأ</th><th>الصحيح</th></tr>' + l.errs.map(function (p) { return '<tr><td class="bad">' + esc(p[0]) + '</td><td class="good">' + esc(p[1]) + '</td></tr>'; }).join('') + '</table></div>' : '';
        var exam = l.exam && l.exam.length ? '<div class="box take"><div class="boxh">احفظ للاختبار</div><ol>' + l.exam.map(function (x) { return '<li>' + clean(x) + '</li>'; }).join('') + '</ol></div>' : '';
        return {
          n: k + 1, total: ch.lessons.length, title: String(l.title || '').replace(/<[^>]+>/g, ''),
          kick: label + ' · الدرس ' + (k + 1) + ' من ' + ch.lessons.length + (l.slide ? ' · ' + String(l.slide).replace(/<[^>]+>/g, '') : ''),
          qs: (l.quiz || []).map(function (q) { return { q: String(q[0]).replace(/<[^>]+>/g, ''), o: (q[1] || []).map(function (o) { return String(o).replace(/<[^>]+>/g, ''); }), a: Array.isArray(q[2]) ? q[2][0] : q[2], e: q[3] || '' }; }),
          body: '<div class="idea">' + clean(l.idea) + '</div><div class="what">' + clean(l.what) + '</div>' +
            (l.warn ? '<div class="box zwarn">' + clean(l.warn) + '</div>' : '') + (l.how ? '<div class="zhow">' + clean(l.how) + '</div>' : '') +
            (l.code && l.lang !== 'text' ? '<pre class="code" dir="ltr">' + esc(l.code) + '</pre>' : '') + fmt + errs + exam
        };
      })
    };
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
      '.idea{font-size:11pt;font-weight:600;background:#F1F5FF;border:1px solid #D6E0FF;border-radius:10px;padding:8px 12px;margin:0 0 8px}.what h4{font-size:11pt;margin:10px 0 3px;color:' + BRAND + '}.what ul,.what ol{margin:2px 0 6px;padding-inline-start:20px}.what li{margin:1px 0}.tblwrap{overflow:visible}.what table,.zfmt table,.zerr table{width:100%;border-collapse:collapse;margin:6px 0;font-size:9.5pt}.what th,.what td,.zfmt th,.zfmt td,.zerr th,.zerr td{border:1px solid ' + LINE + ';padding:4px 7px;vertical-align:top;text-align:right}.what th,.zfmt th,.zerr th{background:#F6F7FC}.what tr,.zfmt tr,.zerr tr{break-inside:avoid}.kwb{display:inline}.kw{font-family:Inter,sans-serif;font-weight:700;margin:0 4px}.kwar{font-weight:600}.trap{background:#FFF8E1;border:1px solid #F3DD94;border-radius:8px;padding:5px 10px;margin:4px 0;break-inside:avoid}.trap:before{content:"⚠ فخ اختبار: ";font-weight:700;color:#9A6B00}.zwarn{background:#FFF1F0;border-color:#F5C2BD}.zerr .bad{color:#A52A1F}.zerr .good{color:#0F7B4B}.zfmt th{width:34%}' +
      '.what p,.what li,.what td,.what th,.idea,.trap,.zfmt td,.zfmt th,.zerr td,.exam li,.take li{unicode-bidi:plaintext;text-align:start}' +
      '.ex{font-size:9.5pt;color:#2A2F63;background:#F6F7FC;border-radius:8px;padding:4px 8px;margin:4px 0 0}' +
      '.endnote{margin-top:14px;font-size:8.5pt;color:' + MUTED + ';text-align:center}' +
      '.bar{position:sticky;top:0;z-index:5;display:flex;gap:10px;align-items:center;justify-content:space-between;padding:10px 14px;background:#fff;border-bottom:1px solid ' + LINE + ';font-size:10pt}' +
      '.bar button{font:inherit;font-weight:700;border:0;border-radius:10px;padding:9px 16px;color:#fff;background:' + BRAND + ';cursor:pointer}' +
      '.wrap{max-width:820px;margin:0 auto;padding:16px}@media print{.bar{display:none}.wrap{padding:0;max-width:none}}' +
      'html:has(body.dl){overflow:hidden}body.dl{margin:0;overflow:hidden}body.dl .bar{display:none}body.dl .wrap{width:auto;max-width:none;padding:0;margin:0}body.dl .lesson.brk{break-before:auto}body.dl .wrap>div>.lesson{margin-top:18px}';
  }
  function docHTML(M, idx) {
    var c = M.course, isCh = idx === undefined || idx === null;
    var Ls = isCh ? M.lessons : [M.lessons[idx]];
    var title = isCh ? M.chTitle : Ls[0].title;
    var fileTitle = 'زبدة - ' + c.ar + ' - ' + (isCh ? 'ملخص ' + M.chLabel : 'ملخص ' + M.chLabel + ' الدرس ' + (idx + 1));
    var body = Ls.map(function (L, i) { return lessonHTML(L, i > 0); }).join('');
    var toc = isCh ? '<div class="toc"><h3>محتوى ' + esc(M.chLabel) + '</h3><ol dir="' + dirOf(M.lessons[0] && M.lessons[0].title) + '">' + M.lessons.map(function (L) { return '<li>' + esc(L.title) + '</li>'; }).join('') + '</ol></div>' : '';
    var nq = Ls.reduce(function (a, L) { return a + (L.qs || []).length; }, 0);
    var base = location.href.replace(/[#?].*$/, '').replace(/[^/]*$/, '');
    return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><base href="' + esc(base) + '">' +
      '<meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(fileTitle) + '</title>' +
      '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>' +
      '<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;600;700&family=Inter:wght@400;600;700&display=swap" rel="stylesheet">' +
      '<style>' + css(c) + '</style></head><body>' +
      '<div class="bar"><span>جاهز. اختر «حفظ كـ PDF» من نافذة الطباعة.</span><button type="button" onclick="print()">حفظ PDF</button></div>' +
      '<div class="wrap"><header class="cover"><div class="brand"><i></i>زبدة</div>' +
      '<div class="kind">' + (isCh ? 'ملخص ' + esc(M.chLabel) + ' كامل' : 'ملخص الدرس') + ' · ' + esc(c.ar) + (c.en ? ' <span dir="ltr">(' + esc(c.en) + ')</span>' : '') + '</div>' +
      '<h1 dir="' + dirOf(title) + '" style="text-align:right">' + esc(title) + '</h1><div class="meta"><span>' + esc(M.chLabel) + ' · ' + esc(M.chTitle) + '</span>' +
      (isCh ? '<span>' + M.lessons.length + ' دروس</span>' : '<span>الدرس ' + (idx + 1) + ' من ' + M.lessons.length + '</span>') +
      '<span>' + nq + ' سؤال مع الحل</span><span>' + esc(today()) + '</span></div></header>' + toc + body +
      '<div class="endnote">ملخص من منصة زبدة للمذاكرة. النقاط المعلّمة بـ ★ مهمة للاختبار.</div></div></body></html>';
  }

  /* ---------- count the downloads for the admin page: study/pdfDl/<id>/<course>_<l|c> (a number, +1 each time) ---------- */
  function track(kind) {
    try {
      var id = (typeof Stats !== 'undefined' && Stats.uid) ? Stats.uid() : '', c = String(COURSE || '').toLowerCase();
      if (!/^[A-Za-z0-9_-]{22}$/.test(id) || !/^[a-z0-9-]{1,14}$/.test(c) || (Stats.banned && Stats.banned())) return;
      var url = STATS_DB + '/pdfDl/' + id + '/' + c + '_' + kind + '.json';
      fetch(url, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (n) {
        return fetch(url, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify((typeof n === 'number' ? n : 0) + 1), keepalive: true, cache: 'no-store' });
      }).catch(function () {});
    } catch (e) {}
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
  function isSafari() { var u = navigator.userAgent; return isIOS() || (/Safari\//.test(u) && !/Chrome|Chromium|CriOS|Edg|OPR|Firefox|FxiOS|SamsungBrowser/.test(u)); }
  function inApp() { return /Instagram|FBAN|FBAV|Snapchat|TikTok|Line\/|Twitter/i.test(navigator.userAgent); }
  /* the file is drawn in a hidden frame and saved straight away as a PDF (vendor/html2pdf, drawn lesson by lesson
     so a long chapter never needs one huge picture). If that can't run, the print dialog opens instead. */
  var LIB = 'vendor/html2pdf.bundle.min.js?v=0.10.2';
  function frame(html, wide) {
    var f = document.createElement('iframe');
    f.setAttribute('aria-hidden', 'true'); f.title = 'pdf'; f.tabIndex = -1;
    f.style.cssText = wide ? 'position:fixed;left:-12000px;top:0;width:718px;height:1100px;border:0;pointer-events:none' : 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0;pointer-events:none';
    document.body.appendChild(f);
    var d = f.contentWindow.document; d.open(); d.write(html); d.close();
    return f;
  }
  function ready(d) {
    var imgs = [].slice.call(d.images || []);
    return Promise.race([Promise.all([d.fonts ? d.fonts.ready : Promise.resolve()].concat(imgs.map(function (im) { return im.complete ? 0 : new Promise(function (r) { im.onload = im.onerror = r; }); }))),
      new Promise(function (r) { setTimeout(r, 6000); })]);
  }
  function printIt(html) {
    if (isIOS()) {
      var w = window.open('', '_blank');
      if (!w) { toast('اسمح بالنوافذ المنبثقة عشان يطلع الملف.'); return; }
      w.document.open(); w.document.write(html); w.document.close();
      ready(w.document).then(function () { setTimeout(function () { try { w.focus(); w.print(); } catch (e) {} }, 400); });
      return;
    }
    var f = frame(html, false);
    ready(f.contentWindow.document).then(function () { setTimeout(function () { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) {} setTimeout(function () { f.remove(); }, 60000); }, 250); });
  }
  function saveIt(html, name) {
    var f = frame(html.replace('<body>', '<body class="dl">'), true), w = f.contentWindow, d = w.document;
    return new Promise(function (ok, bad) {
      var sc = d.createElement('script'); sc.src = new URL(LIB, location.href).href;
      sc.onload = ok; sc.onerror = bad; d.head.appendChild(sc);
      setTimeout(function () { bad(new Error('slow')); }, 20000);
    }).then(function () { return ready(d); }).then(function () {
      var H = w.html2pdf; if (!H) throw new Error('nolib');
      var scale = Math.min(2, Math.max(1.4, (window.devicePixelRatio || 1))) * ((navigator.deviceMemory || 4) < 4 ? 0.8 : 1);
      var opt = { margin: [45, 38, 53, 38], filename: name + '.pdf', image: { type: 'jpeg', quality: 0.93 },
        html2canvas: { scale: scale, useCORS: true, backgroundColor: '#ffffff', logging: false, windowWidth: 718, foreignObjectRendering: true, scrollX: 0, scrollY: 0, x: 0 },
        jsPDF: { unit: 'px', format: [794, 1123], orientation: 'portrait', compress: true, hotfixes: ['px_scaling'] },
        pagebreak: { mode: ['css'], avoid: ['.item', '.qs > ol > li', 'figure', '.take', '.lhead', 'tr', '.idea', '.trap', 'pre'] } };
      var blocks = [].slice.call(d.querySelectorAll('.wrap > .cover, .wrap > .lesson'));
      var first = d.createElement('div'); first.appendChild(blocks[0]); var tocEl = d.querySelector('.wrap > .toc'); if (tocEl) first.appendChild(tocEl);
      var rest = blocks.slice(1), end = d.querySelector('.endnote');
      if (rest.length && !d.querySelector('.wrap > .toc')) { first.appendChild(rest.shift()); }
      if (!rest.length && end) first.appendChild(end); else if (end) rest[rest.length - 1].appendChild(end);
      d.querySelector('.wrap').prepend(first);
      opt = w.JSON.parse(JSON.stringify(opt)); /* made inside the frame: the library checks arrays of its own window */
      var job = H().set(opt).from(first).toPdf();
      rest.forEach(function (el) { job = job.get('pdf').then(function (pdf) { pdf.addPage(); }).from(el).toContainer().toCanvas().toPdf(); });
      return job.get('pdf').then(function (pdf) {
        var n = pdf.internal.getNumberOfPages();
        for (var i = 1; i <= n; i++) { pdf.setPage(i); pdf.setFontSize(10); pdf.setTextColor(120, 126, 160); pdf.text('Zubdah  ·  ' + i + ' / ' + n, 397, 1100, { align: 'center' }); }
      }).save();
    }).then(function () { setTimeout(function () { f.remove(); }, 1500); }, function (e) { f.remove(); throw e; });
  }
  function make(model, idx) {
    if (busy) return; busy = true;
    var html;
    try { html = docHTML(typeof model === 'function' ? model() : model, idx); } catch (e) { busy = false; toast('صار خطأ في تجهيز الملف، جرّب مرة ثانية.'); return; }
    track(idx === undefined || idx === null ? 'c' : 'l');
    var name = ((/<title>([^<]*)<\/title>/.exec(html) || [])[1] || 'zubdah').replace(/&amp;/g, '&').replace(/[\\/:*?"<>|]+/g, ' ').trim();
    toast(idx === undefined || idx === null ? 'جاري تجهيز ملف الفصل… ممكن ياخذ دقيقة، خل الصفحة مفتوحة.' : 'جاري تجهيز الملف…');
    /* Safari can't draw the page into a picture the way Chrome does (Arabic letters would break), so there the save dialog opens */
    if (isSafari()) { busy = false; toast('بتفتح لك نافذة الحفظ: اختر «حفظ كـ PDF» أو «مشاركة ← حفظ في الملفات».'); printIt(html); return; }
    saveIt(html, name).then(function () { busy = false; toast('تم تحميل الملف ✓'); }, function (e) {
      try { console.warn('[zpdf]', e && (e.stack || e.message || e)); } catch (x) {}
      busy = false;
      toast(inApp() ? 'ما قدرنا نحمّل الملف هنا. افتح الموقع في Safari أو Chrome.' : 'ما قدرنا نحمّل الملف مباشرة، بتفتح لك نافذة الحفظ.');
      if (!inApp()) printIt(html);
    });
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
    if (!on()) return;
    if (b.dataset.zpdf === 'chapter') make(secModel()); else make(secModel(), S.slide);
  }, true);

  /* ---------- lesson-page courses (inside the course frame) ---------- */
  var EXT_COURSES = ['b-bus1307', 'b-bus1308',
    /* the IT major (study plan levels and tracks) */
    'cs', 'ts', 'calc', 'phy', 'eng', 'dis', 'java', 'its', 'calc2', 'oop', 'dl', 'sta', 'pm', 'eng2', 'ds', 'hci', 'db', 'mat', 'os', 'web', 'adb', 'net', 'sem', 'isa', 'mad', 'bda', 'iot2', 'cyb', 'cloud', 'rs'];
  var FCSS = '.zpdf{display:flex;flex-wrap:wrap;gap:10px;margin:14px 0 4px}.zpdf-b{flex:1 1 220px;display:flex;align-items:center;gap:12px;text-align:start;font:inherit;color:inherit;background:transparent;border:1px solid rgba(127,127,160,.35);border-radius:14px;padding:12px 14px;cursor:pointer;min-height:56px}.zpdf-b:hover{border-color:#8E8BF7}.zpdf-b:focus-visible{outline:3px solid #8E8BF7;outline-offset:2px}.zpdf-b b{display:block;font-size:.98rem}.zpdf-b small{display:block;opacity:.75;font-size:.82rem;margin-top:1px}.zpdf-i{flex:0 0 auto;width:38px;height:38px;border-radius:11px;display:grid;place-items:center;color:#fff;background:linear-gradient(120deg,#6A4BFF,#2F8CFF 55%,#18C9E6)}.zpdf-ch .zpdf-i{background:#141842}';
  /* every course page with lessons gets the buttons (the frame's engine decides which kind); OFF lists any to leave out */
  var OFF = [];
  function extOn() { try { return OFF.indexOf(COURSE) < 0; } catch (e) { return false; } }
  function extChapters(w) {
    try {
      var sc = w.__lxScope || [];
      for (var i = sc.length - 1; i >= 0; i--) if (sc[i] && Array.isArray(sc[i].CH) && sc[i].CH[0] && sc[i].CH[0].lessons) return sc[i].CH;
    } catch (e) {}
    return null;
  }
  function bBtn(kind, sub) {
    var ch = kind === 'chapter';
    return '<button type="button" class="zpdf-b' + (ch ? ' zpdf-ch' : '') + '" data-zpdfx="' + kind + '"><span class="zpdf-i">' + ICON + '</span><span><b>' + (ch ? 'ملخص الفصل كامل PDF' : 'ملخص الدرس PDF') + '</b><small>' + sub + '</small></span></button>';
  }
  function decorate(f) {
    var w = f.contentWindow, d; try { d = w.document; } catch (e) { return; }
    if (!d || d.__zpdf) return;
    var CHS = extChapters(w); if (!CHS) return;
    d.__zpdf = 1;
    var st2 = d.createElement('style'); st2.textContent = FCSS; (d.head || d.documentElement).appendChild(st2);
    var byNum = {}; CHS.forEach(function (ch) { byNum[String(ch.num)] = ch; });
    d.querySelectorAll('section.lesson[data-c]').forEach(function (sec) {
      var ch = byNum[sec.dataset.c]; if (!ch) return;
      var body = sec.querySelector('.lbody') || sec, box = d.createElement('div'); box.className = 'zpdf';
      if (sec.dataset.i) box.innerHTML = bBtn('lesson', 'الشرح والزبدة والأخطاء الشائعة والأسئلة مع الحل') + (+sec.dataset.i === ch.lessons.length ? bBtn('chapter', ch.lessons.length + ' دروس في ملف واحد') : '');
      else box.innerHTML = bBtn('chapter', ch.lessons.length + ' دروس في ملف واحد');
      var anchor = sec.dataset.i ? body.querySelector('.skipq') : null;
      if (anchor) anchor.parentNode.insertBefore(box, anchor); else body.appendChild(box);
    });
    d.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-zpdfx]'); if (!b) return;
      e.preventDefault(); e.stopPropagation();
      var sec = b.closest('section.lesson[data-c]'), ch = sec && byNum[sec.dataset.c]; if (!ch) return;
      var M = extModel(w, ch);
      if (b.dataset.zpdfx === 'chapter') make(M); else make(M, +sec.dataset.i - 1);
    }, true);
  }

  /* slide-room courses inside the course frame (window.ZB: CH / SLIDES / S of the frame) */
  function zbModel(w) {
    var c = courseName(), CHx = w.eval('CH'), SL = w.eval('SLIDES'), PR = w.eval('PREFS') || {}, ar = PR.arabic !== false;
    var label = 'الفصل ' + (CHx.disp || CHx.num);
    return {
      course: c, chLabel: label, chTitle: CHx.title + (ar && CHx.titleAr ? ' · ' + CHx.titleAr : ''),
      lessons: SL.map(function (sl, i) {
        var sm = sl.sum || {};
        var pts = (sl.points || []).map(function (p) {
          return '<div class="item">' + (p.h ? '<h4 dir="' + dirOf(p.h) + '">' + esc(p.h) + '</h4>' : '') +
            (p.en ? '<p class="en" dir="ltr">' + bold(p.en) + '</p>' : '') + (ar && p.ar ? '<p class="ar" dir="rtl">' + bold(p.ar) + '</p>' : '') +
            (ar && p.ex ? '<p class="ex" dir="rtl"><b>مثال:</b> ' + bold(p.ex) + '</p>' : '') +
            (p.code ? '<pre class="code" dir="ltr">' + esc(typeof p.code === 'string' ? p.code : (p.code.raw || '')) + '</pre>' : '') + '</div>';
        }).join('');
        var sum = ar && (sm.rel || (sm.diff && sm.diff.length) || (sm.exam && sm.exam.length)) ? '<div class="box take"><div class="boxh">ملخص السلايد</div>' +
          (sm.rel ? '<p class="ar" dir="rtl"><b>العلاقة بين المفاهيم:</b> ' + bold(sm.rel) + '</p>' : '') +
          (sm.diff && sm.diff.length ? '<p class="ar" dir="rtl"><b>فروقات مهمة:</b></p><ul>' + sm.diff.map(function (d) { return '<li dir="rtl">' + bold(d) + '</li>'; }).join('') + '</ul>' : '') +
          (sm.exam && sm.exam.length ? '<p class="ar" dir="rtl"><b>متوقع في الاختبار:</b></p><ul>' + sm.exam.map(function (d) { return '<li dir="rtl">' + bold(d) + '</li>'; }).join('') + '</ul>' : '') + '</div>' : '';
        return {
          n: i + 1, total: SL.length, title: sl.title + (ar && sl.titleAr ? ' · ' + sl.titleAr : ''),
          kick: label + ' · الدرس ' + (i + 1) + ' من ' + SL.length + (sl.slides ? ' · Slides ' + sl.slides : ''),
          qs: (sl.qs || []).map(function (q) { return { q: q.q, o: q.o || ['True', 'False'], a: q.a, e: q.j || q.e || '', tf: q.t === 'tf' }; }),
          body: pts + sum
        };
      })
    };
  }
  function decorateZB(f) {
    var w = f.contentWindow, d; try { d = w.document; } catch (e) { return; }
    if (!d || d.__zpdfzb) return;
    var ok = false; try { ok = !!(w.ZB && w.eval('typeof SLIDES!=="undefined"&&typeof S!=="undefined"')); } catch (e) {}
    if (!ok) return;
    d.__zpdfzb = 1;
    var st2 = d.createElement('style'); st2.textContent = FCSS; (d.head || d.documentElement).appendChild(st2);
    var paint = function () {
      try {
        var SL = w.eval('SLIDES'), Sx = w.eval('S'); if (!SL || !SL.length) return;
        var rb = d.querySelector('#check') && d.querySelector('.row-btns');
        if (rb && !d.querySelector('.zpdf')) {
          var box = d.createElement('div'); box.className = 'zpdf';
          box.innerHTML = bBtn('lesson', 'الشرح والملخص والأسئلة مع الحل') + (Sx.slide === SL.length - 1 ? bBtn('chapter', SL.length + ' دروس في ملف واحد') : '');
          rb.parentNode.insertBefore(box, rb);
        }
        var tests = d.querySelector('.tests'); var fin = tests && tests.querySelector('[data-act="final"]');
        if (fin && !d.querySelector('.zpdf')) { var b2 = d.createElement('div'); b2.className = 'zpdf'; b2.innerHTML = bBtn('chapter', SL.length + ' دروس في ملف واحد'); tests.parentNode.insertBefore(b2, tests.nextSibling); }
      } catch (e) {}
    };
    var t = 0; new w.MutationObserver(function () { clearTimeout(t); t = setTimeout(paint, 60); }).observe(d.body, { childList: true, subtree: true }); paint();
    d.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-zpdfx]'); if (!b) return;
      e.preventDefault(); e.stopPropagation();
      var M = zbModel(w);
      if (b.dataset.zpdfx === 'chapter') make(M); else make(M, w.eval('S').slide);
    }, true);
  }
  new MutationObserver(function () {
    var f = document.getElementById('extframe');
    if (f && !f.__zpdfw) { f.__zpdfw = 1; f.addEventListener('load', function () { setTimeout(function () { if (!extOn()) return; decorate(f); decorateZB(f); }, 300); }); }
  }).observe(document.documentElement, { childList: true, subtree: true });

  window.ZPDF = { on: on, btns: btns, make: make, html: docHTML, secModel: secModel, extModel: extModel, zbModel: zbModel, COURSES: COURSES, EXT: EXT_COURSES };
})();
