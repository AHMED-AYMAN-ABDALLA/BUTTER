/* «الوظائف» · CV reading and match score. Runs in the browser only: the CV never leaves the device for an outside AI service.
   Shared by jobs.html (organizations with the analysis permission) and the private admin page (a copy is embedded there).
   The score is a sorting aid, never an automatic accept/reject. Gender, age, photo, nationality and marital status are never read or used. */
(function (G) {
  'use strict';
  const VER = 'cv-1';
  const DEF_W = { skills: 30, exp: 25, major: 20, edu: 15, certs: 10 };
  const LIBS = {
    pdf: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
    pdfw: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js',
    docx: 'https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js',
    ocr: 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.0/dist/tesseract.min.js',
  };
  const loaded = {};
  const load = src => loaded[src] || (loaded[src] = new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.async = true; s.onload = ok; s.onerror = () => no(new Error('load ' + src)); document.head.appendChild(s); }));

  /* ---------- text normalization (Arabic + English) ---------- */
  const AR_DIG = { '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9' };
  function norm(t) {
    return String(t || '').replace(/[٠-٩]/g, d => AR_DIG[d]).replace(/[\u064B-\u0652\u0640]/g, '')
      .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').toLowerCase().replace(/[^\p{L}\p{N}+#.\s/-]/gu, ' ').replace(/\s+/g, ' ').trim();
  }
  const has = (T, term) => { const n = norm(term); if (!n) return -1; const re = new RegExp('(^|[^\\p{L}\\p{N}])' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^\\p{L}\\p{N}])', 'u'); const m = re.exec(T); return m ? m.index + m[1].length : -1; };
  const snip = (raw, T, i, len) => { if (i < 0) return ''; const a = Math.max(0, i - 45), b = Math.min(T.length, i + len + 45); return (a ? '…' : '') + T.slice(a, b).trim() + (b < T.length ? '…' : ''); };

  /* ---------- reading the file ---------- */
  async function extract(file, onStep) {
    const name = (file.name || '').toLowerCase(), type = file.type || '';
    const step = m => { try { onStep && onStep(m); } catch (e) {} };
    if (type === 'application/pdf' || name.endsWith('.pdf')) {
      step('قراءة PDF'); await load(LIBS.pdf); const pdfjs = G.pdfjsLib; pdfjs.GlobalWorkerOptions.workerSrc = LIBS.pdfw;
      const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise; let out = '';
      for (let p = 1; p <= Math.min(doc.numPages, 8); p++) { const c = await (await doc.getPage(p)).getTextContent(); out += c.items.map(x => x.str).join(' ') + '\n'; }
      if (out.replace(/\s/g, '').length > 80) return { text: out, via: 'pdf' };
      step('PDF ممسوح، نقرأه كصورة (OCR)'); let ocr = '';
      for (let p = 1; p <= Math.min(doc.numPages, 3); p++) { const pg = await doc.getPage(p), vp = pg.getViewport({ scale: 2 }), cv = document.createElement('canvas'); cv.width = vp.width; cv.height = vp.height; await pg.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise; ocr += await ocrImage(cv) + '\n'; }
      return { text: ocr, via: 'ocr' };
    }
    if (name.endsWith('.docx') || type.includes('wordprocessingml')) { step('قراءة DOCX'); await load(LIBS.docx); const r = await G.mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() }); return { text: r.value || '', via: 'docx' }; }
    if (/^image\//.test(type) || /\.(png|jpe?g|webp)$/.test(name)) { step('قراءة الصورة (OCR)'); return { text: await ocrImage(file), via: 'ocr' }; }
    throw new Error('نوع الملف غير مدعوم');
  }
  async function ocrImage(src) { await load(LIBS.ocr); const r = await G.Tesseract.recognize(src, 'ara+eng'); return (r && r.data && r.data.text) || ''; }

  /* ---------- what the CV says ---------- */
  const EDU = [
    { lv: 5, k: ['phd', 'ph.d', 'doctorate', 'دكتوراه'] },
    { lv: 4, k: ['master', 'masters', 'msc', 'm.sc', 'mba', 'ماجستير'] },
    { lv: 3, k: ['bachelor', 'bachelors', 'bsc', 'b.sc', 'ba', 'بكالوريوس', 'بكالوريس'] },
    { lv: 2, k: ['diploma', 'associate', 'دبلوم'] },
    { lv: 1, k: ['high school', 'secondary', 'ثانوي', 'ثانويه'] },
  ];
  const EDU_NAME = { 5: 'دكتوراه', 4: 'ماجستير', 3: 'بكالوريوس', 2: 'دبلوم', 1: 'ثانوي', 0: 'غير محدد' };
  const CERT_K = ['certified', 'certificate', 'certification', 'license', 'licence', 'شهاده', 'رخصه', 'دوره', 'دورات', 'course', 'courses', 'pmp', 'ccna', 'ccnp', 'comptia', 'aws certified', 'azure', 'cisco', 'itil', 'cpa', 'cma', 'socpa', 'cfa', 'acca', 'shrm', 'cipd', 'mos', 'google'];
  const LANG_K = [['arabic', 'العربيه', 'عربي'], ['english', 'الانجليزيه', 'انجليزي', 'ielts', 'toefl', 'step']];
  const LANG_NAME = ['العربية', 'الإنجليزية'];
  function yearsOf(T) {
    let best = 0; const ev = [];
    const re = /(\d{1,2})\s*\+?\s*(years?|yrs?|سنوات|سنه|سنتين|عام|اعوام)/g; let m;
    while ((m = re.exec(T))) { const n = +m[1]; if (n > 0 && n < 45 && n > best) { best = n; ev[0] = snip(T, T, m.index, m[0].length); } }
    if (/سنتين/.test(T) && best < 2) { best = 2; }
    // date ranges such as 2019 - 2023 or 2021 - present / الان
    const now = new Date().getFullYear(); let sum = 0;
    const rr = /(19[89]\d|20[0-4]\d)\s*[-–—الى to]+\s*(19[89]\d|20[0-4]\d|present|current|now|الان|حاليا|حتي الان)/g;
    while ((m = rr.exec(T))) { const a = +m[1], b = /\d/.test(m[2]) ? +m[2] : now; if (b >= a && b - a < 40) sum += b - a; }
    if (sum > best) { best = sum; ev[0] = 'مجموع فترات العمل المذكورة بالسنوات'; }
    return { years: best, ev: ev[0] || '' };
  }
  function read(text) {
    const T = norm(text); let edu = 0, eduEv = '';
    for (const e of EDU) { for (const k of e.k) { const i = has(T, k); if (i >= 0) { edu = e.lv; eduEv = snip(T, T, i, k.length); break; } } if (edu) break; }
    const certs = []; CERT_K.forEach(k => { const i = has(T, k); if (i >= 0) certs.push({ k, ev: snip(T, T, i, k.length) }); });
    const langs = LANG_K.map((ks, j) => ks.some(k => has(T, k) >= 0) ? LANG_NAME[j] : '').filter(Boolean);
    const projects = (T.match(/(^|\s)(project|projects|مشروع|مشاريع)(\s|$)/g) || []).length;
    const training = has(T, 'internship') >= 0 || has(T, 'تدريب') >= 0 || has(T, 'co-op') >= 0 || has(T, 'تعاوني') >= 0;
    const y = yearsOf(T);
    return { T, edu, eduName: EDU_NAME[edu], eduEv, years: y.years, yearsEv: y.ev, certs, langs, projects, training, words: T.split(' ').length };
  }

  /* ---------- the match score ---------- */
  const list = v => (Array.isArray(v) ? v : v && typeof v === 'object' ? Object.values(v) : String(v || '').split(/[,،\n]/)).map(x => String(x).trim()).filter(Boolean);
  /* the same major written in Arabic or English */
  const SYN = [['تقنية المعلومات', 'information technology'], ['علوم الحاسب', 'computer science'], ['هندسة البرمجيات', 'software engineering'], ['الأمن السيبراني', 'cybersecurity', 'cyber security', 'information security'],
    ['علم البيانات', 'data science'], ['نظم المعلومات', 'information systems', 'mis'], ['المحاسبة', 'accounting'], ['المالية', 'finance'], ['إدارة الأعمال', 'business administration', 'management'], ['التسويق', 'marketing'],
    ['الموارد البشرية', 'human resources', 'hr'], ['سلاسل الإمداد', 'supply chain'], ['الاقتصاد', 'economics'], ['القانون', 'law'], ['الإحصاء', 'statistics'], ['اللغة الإنجليزية', 'english'], ['المعلوماتية الصحية', 'health informatics'], ['الصحة العامة', 'public health']];
  const alts = t => { const n = norm(t); const g = SYN.find(x => x.some(y => norm(y) === n)); return g ? g : [t]; };
  const EDU_REQ = s => { const n = norm(s); for (const e of EDU) if (e.k.some(k => n.includes(norm(k)))) return e.lv; return 0; };
  function score(job, cvText, profile, weights) {
    const W = Object.assign({}, DEF_W, (job && job.weights) || {}, weights || {});
    const tot = Object.values(W).reduce((a, b) => a + (+b || 0), 0) || 100;
    const R = read(cvText || ''), T = R.T, P = profile || {};
    const PT = norm([P.major, (P.skills || []).join ? P.skills.join(' ') : P.skills, P.edu].join(' '));
    const ev = {};
    // skills
    const need = list(job.skills), matched = [], missing = [];
    need.forEach(s => { const i = has(T, s); if (i >= 0) matched.push({ s, ev: snip(T, T, i, norm(s).length) }); else if (has(PT, s) >= 0) matched.push({ s, ev: 'من الملف الشخصي' }); else missing.push(s); });
    const sSkills = need.length ? matched.length / need.length : (R.words > 40 ? 0.5 : 0);
    // experience
    const reqY = +job.exp || 0, gotY = Math.max(R.years, +P.expYears || 0);
    const sExp = reqY ? Math.min(1, gotY / reqY) : 1;
    // major
    const majors = list(job.major); let majorHit = '';
    const anyMajor = majors.some(m => /اي تخصص|any/.test(norm(m)));
    majors.forEach(mj => alts(mj).forEach(a => { if (!majorHit) { const i = has(T, a); if (i >= 0) majorHit = snip(T, T, i, norm(a).length); else if (has(norm(P.major), a) >= 0) majorHit = 'من الملف الشخصي: ' + P.major; } }));
    const sMajor = !majors.length || anyMajor ? 1 : majorHit ? 1 : 0;
    // education
    const reqE = EDU_REQ(job.edu), gotE = Math.max(R.edu, EDU_REQ(P.edu));
    const sEdu = reqE ? (gotE >= reqE ? 1 : gotE ? gotE / reqE : 0) : (gotE ? 1 : 0.5);
    // certificates and courses
    const wantC = list(job.certs); let sCert;
    const certHits = wantC.length ? wantC.filter(c => has(T, c) >= 0) : [];
    if (wantC.length) sCert = certHits.length / wantC.length; else sCert = Math.min(1, R.certs.length / 3);
    const parts = { skills: sSkills, exp: sExp, major: sMajor, edu: sEdu, certs: sCert };
    let pts = 0; const why = [];
    for (const k of Object.keys(DEF_W)) { const w = (+W[k] || 0) * 100 / tot; pts += w * parts[k]; why.push({ k, w: Math.round(w), got: Math.round(w * parts[k]) }); }
    // mandatory requirements, judged on their own
    const must = list(job.must).map(m => {
      const n = norm(m), y = n.match(/(\d+)\s*(years?|سنوات|سنه)/);
      if (y) return { m, ok: gotY >= +y[1], ev: gotY ? `${gotY} سنة` : 'ما ذُكرت خبرة' };
      const e = EDU_REQ(m); if (e) return { m, ok: gotE >= e, ev: R.eduEv || (P.edu ? 'من الملف الشخصي: ' + P.edu : '') };
      const i = has(T, m); return { m, ok: i >= 0 || has(PT, m) >= 0, ev: i >= 0 ? snip(T, T, i, n.length) : '' };
    });
    const strengths = [];
    if (matched.length) strengths.push(`يطابق ${matched.length} من ${need.length || matched.length} مهارات مطلوبة`);
    if (reqY && gotY >= reqY) strengths.push(`خبرته ${gotY} سنة (المطلوب ${reqY})`);
    if (R.certs.length) strengths.push(`${R.certs.length} شهادة أو دورة مذكورة`);
    if (R.langs.length === 2) strengths.push('يذكر العربية والإنجليزية');
    if (R.projects) strengths.push(`يذكر مشاريع (${R.projects})`);
    if (R.training) strengths.push('عنده تدريب أو خبرة عملية مذكورة');
    const pct = Math.round(pts);
    const summary = [R.eduName !== 'غير محدد' ? R.eduName : '', P.major || '', gotY ? `${gotY} سنة خبرة` : 'بدون خبرة مذكورة', R.langs.join(' و'), matched.slice(0, 5).map(x => x.s).join('، ')].filter(Boolean).join(' · ');
    const thin = R.words < 40;
    return {
      ver: VER, at: Date.now(), score: pct, weights: W, parts: why,
      matched, missing, reqYears: reqY, years: gotY, yearsEv: R.yearsEv, edu: R.eduName, eduEv: R.eduEv, majorHit,
      must, mustOk: must.every(x => x.ok), certs: R.certs.slice(0, 8).map(c => c.k), langs: R.langs, strengths, summary,
      reason: why.map(x => `${LBL[x.k]} ${x.got}/${x.w}`).join(' · '),
      state: thin ? 'review' : 'done', note: thin ? 'نص السيرة قليل، راجعها بنفسك' : '',
    };
  }
  const LBL = { skills: 'المهارات', exp: 'الخبرة', major: 'التخصص', edu: 'المؤهل', certs: 'الشهادات' };
  G.ZJobsCV = { VER, DEF_W, LBL, extract, read, score, norm };
})(window);
