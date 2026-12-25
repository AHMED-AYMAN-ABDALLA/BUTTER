/* «الوظائف» · applicants and organizations. Data lives in Firebase RTDB under jobs/, guarded by the rules the admin page installs. */
(function () {
  'use strict';
  const F = window.ZFB;
  const $ = id => document.getElementById(id);
  function h(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'text') e.textContent = v; else if (k === 'class') e.className = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v);
    }
    kids.flat(9).forEach(c => { if (c == null || c === false) return; e.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c); });
    return e;
  }
  const fill = (el, ...kids) => { el.replaceChildren(); kids.flat(9).forEach(c => c && el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c)); return el; };
  const fmt = new Intl.NumberFormat('ar-SA');
  const day = t => t ? new Date(t).toLocaleDateString('ar-SA', { day: 'numeric', month: 'long' }) : '';
  const ago = t => { if (!t) return ''; const d = (Date.now() - t) / 864e5; return d < 1 ? 'اليوم' : d < 2 ? 'أمس' : d < 30 ? `قبل ${fmt.format(Math.floor(d))} يوم` : day(t); };
  const list = v => (Array.isArray(v) ? v : v && typeof v === 'object' ? Object.values(v) : String(v || '').split(/[,،\n]/)).map(x => String(x).trim()).filter(Boolean);
  let toastT; function toast(m) { let t = $('toast'); if (!t) { t = h('div', { id: 'toast', class: 'toast', role: 'status' }); document.body.appendChild(t); } t.textContent = m; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 3200); }
  const ICON = {
    save: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',
    saved: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',
  };
  const svg = s => { const d = document.createElement('span'); d.innerHTML = s; return d.firstChild; };

  /* ---------- fixed lists ---------- */
  const TYPES = { full: 'دوام كامل', part: 'دوام جزئي', remote: 'عن بعد', intern: 'تدريب', coop: 'تدريب تعاوني', temp: 'مؤقت أو موسمي' };
  const EDUS = ['ثانوي', 'دبلوم', 'بكالوريوس', 'ماجستير', 'دكتوراه'];
  const ST = { new: 'وصل الطلب', review: 'قيد المراجعة', short: 'في القائمة المختصرة', accepted: 'مقبول', rejected: 'لم يتم الاختيار' };
  const ST_ORDER = ['new', 'review', 'short', 'accepted'];
  const DEF = {
    cities: ['الرياض', 'جدة', 'مكة المكرمة', 'المدينة المنورة', 'الدمام', 'الخبر', 'الظهران', 'الأحساء', 'القصيم', 'الطائف', 'أبها', 'تبوك', 'حائل', 'جازان', 'نجران', 'الباحة', 'الجوف', 'عن بعد'],
    majors: ['تقنية المعلومات', 'علوم الحاسب', 'هندسة البرمجيات', 'الأمن السيبراني', 'علم البيانات', 'نظم المعلومات', 'المحاسبة', 'المالية', 'إدارة الأعمال', 'التسويق', 'الموارد البشرية', 'سلاسل الإمداد', 'الاقتصاد', 'القانون', 'الإحصاء', 'اللغة الإنجليزية', 'المعلوماتية الصحية', 'الصحة العامة', 'أي تخصص'],
  };
  let CFG = { review: false, cities: DEF.cities, majors: DEF.majors };

  /* ---------- state ---------- */
  const S = { tab: 'jobs', jobs: {}, pins: {}, q: '', city: '', type: '', major: '', exp: '', sort: 'new', me: null, prof: null, apps: {}, saved: {}, notes: {}, appSt: {} };
  const LS = { get: k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };

  /* ---------- boot ---------- */
  async function boot() {
    const fl = await F.flags();
    const preview = /[?&]preview=1/.test(location.search);
    if (!fl.on && !preview) { $('soon').hidden = false; return; }
    if (!F.key() && !preview) { $('soon').hidden = false; fill($('soonMsg'), 'القسم يتجهّز. ارجع لاحقًا.'); return; }
    $('app').hidden = false;
    if (preview && !fl.on) { $('pvw').hidden = false; if (!F.key()) $('pvw').textContent = 'معاينة: القسم مخفي عن الطلاب. مفتاح Firebase ما انحط للحين، فتقدر تتصفح الشكل بس، والتقديم ودخول الجهات يشتغلون بعد ما تكمّل «جاهزية القسم» في الأدمن.'; }
    try { const c = await F.read('jobs/config'); if (c) CFG = Object.assign(CFG, c, { cities: list(c.cities).length ? list(c.cities) : DEF.cities, majors: list(c.majors).length ? list(c.majors) : DEF.majors }); } catch (e) {}
    fillFilters();
    wire();
    await loadJobs();
    if (F.get('a')) loadMine().then(drawTabs);
    if (/^#org$/.test(location.hash) && !F.get('o')) orgLogin();
    else if (!F.get('o') && F.key()) gate();
    if (F.get('o')) openOrg();
    route();
    addEventListener('hashchange', route);
  }
  /* every student gets a ready profile before browsing: then every «قدّم» is one tap with that profile */
  async function gate() {
    try { await ensureMe(); if (!S.prof) S.prof = await F.read(`jobs/profiles/${S.me.uid}`, 'a').catch(() => null); } catch (e) { return; }
    if (profReady(S.prof) || F.get('o')) return;
    profileSheet(null, 'مرة وحدة بس: ملفك هذا هو اللي يوصل للجهة لما تضغط «قدّم». تقدر تعدّله أي وقت من «ملفي».', true);
  }
  function route() {
    const m = location.hash.match(/^#j=([A-Za-z0-9_-]+)/);
    if (m && S.jobs[m[1]]) openJob(m[1]);
    const t = location.hash.match(/^#(mine|saved|me)$/);
    if (t) setTab(t[1]);
  }

  async function loadJobs() {
    try { const [p, pins] = await Promise.all([F.read('jobs/pub'), F.read('jobs/pins').catch(() => null)]); S.jobs = p || {}; S.pins = pins || {}; }
    catch (e) { S.jobs = {}; $('jstate').textContent = 'ما قدرنا نحمّل الوظائف. تأكد من الاتصال وحدّث الصفحة.'; }
    const live = liveJobs();
    $('fJobs').textContent = fmt.format(live.length);
    $('fOrgs').textContent = fmt.format(new Set(live.map(j => j.org)).size);
    drawList();
  }
  const open = j => !j.closes || j.closes > Date.now();
  const liveJobs = () => Object.entries(S.jobs).map(([id, j]) => Object.assign({ id }, j)).filter(open);

  /* ---------- filters and list ---------- */
  function opt(sel, label, items) { fill(sel, h('option', { value: '', text: label }), items.map(([v, t]) => h('option', { value: v, text: t }))); }
  function fillFilters() {
    opt($('fCity'), 'كل المدن', CFG.cities.map(c => [c, c]));
    opt($('fType'), 'كل الأنواع', Object.entries(TYPES));
    opt($('fMajor'), 'كل التخصصات', CFG.majors.map(c => [c, c]));
    opt($('fExp'), 'أي خبرة', [['0', 'بدون خبرة'], ['2', 'حتى سنتين'], ['5', 'حتى 5 سنوات'], ['99', 'أكثر']]);
  }
  function wire() {
    $('q').addEventListener('input', e => { S.q = e.target.value; drawList(); });
    [['fCity', 'city'], ['fType', 'type'], ['fMajor', 'major'], ['fExp', 'exp'], ['fSort', 'sort']].forEach(([id, k]) => $(id).addEventListener('change', e => { S[k] = e.target.value; e.target.classList.toggle('on', !!e.target.value && k !== 'sort'); drawList(); }));
    document.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => setTab(b.dataset.tab)));
    $('orgBtn').addEventListener('click', () => F.get('o') ? openOrg() : orgLogin());
  }
  function setTab(t) {
    S.tab = t;
    document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === t)));
    ['jobs', 'mine', 'saved', 'me'].forEach(k => { $('v-' + k).hidden = k !== t; });
    $('orgView').hidden = true; $('pubView').hidden = false;
    if (t === 'mine') drawMine(); if (t === 'saved') drawSaved(); if (t === 'me') drawMe();
    if (t !== 'jobs' && !F.get('a')) { /* nothing to load yet */ }
    scrollTo({ top: 0 });
  }
  function matches(j) {
    const q = S.q.trim().toLowerCase();
    if (q && ![j.title, j.on, j.city, j.desc, list(j.skills).join(' '), list(j.major).join(' ')].join(' ').toLowerCase().includes(q)) return false;
    if (S.city && j.city !== S.city) return false;
    if (S.type && j.type !== S.type) return false;
    if (S.major && !list(j.major).includes(S.major) && !list(j.major).includes('أي تخصص')) return false;
    if (S.exp !== '') { const e = +j.exp || 0, m = +S.exp; if (m === 0 ? e > 0 : m === 99 ? e <= 5 : e > m) return false; }
    return true;
  }
  function jobRow(j, extra) {
    const pinned = !!S.pins[j.id], sv = !!S.saved[j.id], applied = !!S.apps[j.id];
    const btn = h('button', { type: 'button', class: 'save', 'aria-pressed': String(sv), 'aria-label': sv ? 'إزالة من المحفوظة' : 'حفظ الوظيفة', onclick: e => { e.stopPropagation(); toggleSave(j.id); } });
    btn.appendChild(svg(sv ? ICON.saved : ICON.save));
    return h('div', { class: 'job', role: 'button', tabindex: '0', onclick: () => openJob(j.id), onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openJob(j.id); } } },
      h('div', { class: 'mono', 'aria-hidden': 'true', text: (j.on || '؟').trim().charAt(0) }),
      h('div', null, h('h3', { text: j.title }), h('div', { class: 'org', text: j.on || '' }),
        h('div', { class: 'meta' }, pinned ? h('span', { class: 'tag pin', text: 'مميزة' }) : null, h('span', { class: 'tag', text: j.city || '' }), h('span', { class: 'tag', text: TYPES[j.type] || '' }),
          (+j.exp ? h('span', { class: 'tag', text: `خبرة ${fmt.format(+j.exp)}+ سنة` }) : h('span', { class: 'tag', text: 'بدون خبرة' })), applied ? h('span', { class: 'tag ok', text: 'قدّمت' }) : null, extra || null)),
      h('div', { class: 'side' }, h('span', { text: ago(j.at) }), j.closes ? h('span', { text: 'يقفل ' + day(j.closes) }) : null, btn));
  }
  function drawList() {
    let L = liveJobs().filter(matches);
    L.sort((a, b) => (S.pins[b.id] ? 1 : 0) - (S.pins[a.id] ? 1 : 0) || (S.sort === 'close' ? (a.closes || 9e15) - (b.closes || 9e15) : (b.at || 0) - (a.at || 0)));
    $('count').textContent = L.length ? `${fmt.format(L.length)} وظيفة` : '';
    const any = S.q || S.city || S.type || S.major || S.exp !== '';
    fill($('list'), L.length ? L.map(j => jobRow(j)) : h('div', { class: 'empty' }, h('b', { text: any ? 'ما فيه وظائف بهالفلاتر' : 'ما فيه وظائف منشورة الحين' }),
      any ? h('button', { type: 'button', class: 'link', onclick: clearFilters, text: 'امسح الفلاتر' }) : h('span', { text: 'الجهات المسجلة تنشر هنا أول بأول.' })));
  }
  function clearFilters() { S.q = S.city = S.type = S.major = S.exp = ''; $('q').value = ''; ['fCity', 'fType', 'fMajor', 'fExp'].forEach(i => { $(i).value = ''; $(i).classList.remove('on'); }); drawList(); }

  /* ---------- sheet ---------- */
  function sheet(title, body, foot, forced) {
    let d = $('sheet'); if (d) d.close(), d.remove();
    d = h('dialog', { id: 'sheet', class: 'sheet', 'aria-label': title },
      h('div', { class: 'sh' }, h('h2', { text: title }), forced ? null : h('button', { type: 'button', class: 'x', 'aria-label': 'إغلاق', onclick: () => d.close(), text: '×' })),
      h('div', { class: 'sb' }, body), foot ? h('div', { class: 'sf' }, foot) : null);
    d.addEventListener('close', () => { d.remove(); if (/^#j=/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search); });
    if (forced) d.addEventListener('cancel', e => e.preventDefault());
    document.body.appendChild(d); d.showModal(); return d;
  }
  const sec = (t, ...c) => h('div', { class: 'sec' }, h('h4', { text: t }), ...c);
  const ul = a => h('ul', null, a.map(x => h('li', { text: x })));
  const paras = s => String(s || '').split(/\n+/).filter(Boolean).map(p => h('p', { text: p }));

  function openJob(id) {
    const j = S.jobs[id]; if (!j) return;
    history.replaceState(null, '', '#j=' + id);
    viewOnce(id);
    const applied = S.apps[id];
    const ap = h('button', { type: 'button', class: 'btn', text: applied ? 'قدّمت على هالوظيفة' : open(j) ? 'قدّم بضغطة' : 'انتهى التقديم', disabled: !!applied || !open(j), onclick: () => apply(id, ap) });
    const sv = h('button', { type: 'button', class: 'btn ghost', text: S.saved[id] ? 'محفوظة' : 'احفظ', onclick: () => { toggleSave(id); sv.textContent = S.saved[id] ? 'محفوظة' : 'احفظ'; } });
    const share = h('button', { type: 'button', class: 'btn ghost', text: 'انسخ الرابط', onclick: async () => { try { await navigator.clipboard.writeText(location.origin + location.pathname + '#j=' + id); toast('انسخ الرابط'); } catch (e) {} } });
    sheet(j.title, [
      h('div', { class: 'row' }, h('div', { class: 'mono', text: (j.on || '؟').charAt(0) }), h('div', null, h('b', { text: j.on }), h('div', { class: 'muted', text: [j.city, TYPES[j.type]].filter(Boolean).join(' · ') }))),
      h('div', { class: 'kv' },
        h('div', null, h('small', { text: 'الخبرة' }), h('b', { text: +j.exp ? `${fmt.format(+j.exp)} سنة فأكثر` : 'بدون خبرة' })),
        h('div', null, h('small', { text: 'المؤهل' }), h('b', { text: j.edu || 'غير محدد' })),
        h('div', null, h('small', { text: 'التخصص' }), h('b', { text: list(j.major).join('، ') || 'أي تخصص' })),
        j.salary ? h('div', null, h('small', { text: 'الراتب' }), h('b', { text: j.salary })) : null,
        h('div', null, h('small', { text: 'آخر موعد' }), h('b', { text: j.closes ? day(j.closes) : 'مفتوح' }))),
      list(j.must).length ? h('div', { class: 'must' }, h('h4', { text: 'متطلبات أساسية' }), ul(list(j.must))) : null,
      j.desc ? sec('عن الوظيفة', paras(j.desc)) : null,
      list(j.reqs).length ? sec('المطلوب', ul(list(j.reqs))) : null,
      list(j.skills).length ? sec('المهارات', h('div', { class: 'chips' }, list(j.skills).map(s => h('span', { class: 'tag', text: s })))) : null,
      list(j.perks).length ? sec('المزايا', ul(list(j.perks))) : null,
      profReady(S.prof) && !applied ? h('div', { class: 'note', style: 'background:var(--accent-soft)' }, 'بيوصل للجهة ملفك: ', h('b', { text: [S.prof.name, S.prof.major, S.prof.edu].filter(Boolean).join(' · ') }), S.prof.cv ? ' + سيرتك' : '', ' · ', h('button', { type: 'button', class: 'link', onclick: () => profileSheet(), text: 'عدّل ملفي' })) : null,
      h('p', { class: 'note', text: 'تتواصل معك الجهة مباشرة. «زبدة» تعرض الوظيفة بس، وما توظّف ولا تطلب منك أي رسوم.' }), disclaimer(),
    ], [ap, sv, h('span', { class: 'sp' }), share]);
  }

  /* ---------- applicant session ---------- */
  async function ensureMe() {
    if (S.me && S.me.uid) return S.me;
    try { S.me = await F.anon(); return S.me; } catch (e) { toast(e.message === 'nokey' ? 'القسم يتجهّز، جرّب لاحقًا.' : 'ما قدرنا نفتح حسابك. حاول مرة ثانية.'); throw e; }
  }
  async function loadMine() {
    try {
      const me = await ensureMe();
      const [p, a, s, n] = await Promise.all(['profiles', 'myApps', 'saved', 'note'].map(k => F.read(`jobs/${k}/${me.uid}`, 'a').catch(() => null)));
      S.prof = p; S.apps = a || {}; S.saved = s || {}; S.notes = n || {};
      drawList();
    } catch (e) {}
  }
  function drawTabs() { const n = Object.values(S.notes || {}).filter(x => !x.r).length; const d = document.querySelector('[data-tab="mine"] .dot'); if (d) d.hidden = !n; }
  async function viewOnce(id) { const k = 'zj-v-' + id; if (LS.get(k)) return; LS.set(k, 1); try { const me = await ensureMe(); await F.put(`jobs/views/${id}/${me.uid}`, F.NOW, 'a'); } catch (e) {} }
  async function toggleSave(id) {
    try { const me = await ensureMe(); if (S.saved[id]) { await F.del(`jobs/saved/${me.uid}/${id}`, 'a'); delete S.saved[id]; } else { await F.put(`jobs/saved/${me.uid}/${id}`, F.NOW, 'a'); S.saved[id] = Date.now(); } drawList(); if (S.tab === 'saved') drawSaved(); }
    catch (e) { toast('ما انحفظت. حاول مرة ثانية.'); }
  }
  const profReady = p => p && p.name && (p.email || p.phone) && p.major && p.edu && p.nat && p.age;

  async function apply(id, btn) {
    const j = S.jobs[id]; if (!j) return;
    btn.disabled = true;
    try {
      const me = await ensureMe();
      if (!S.prof) S.prof = await F.read(`jobs/profiles/${me.uid}`, 'a').catch(() => null);
      if (!profReady(S.prof)) { btn.disabled = false; return profileSheet(() => apply(id, btn), 'قبل أول تقديم، عبّ ملفك مرة وحدة. بعدها كل تقديم بضغطة.'); }
      const snap = pick(S.prof, ['name', 'email', 'phone', 'city', 'major', 'edu', 'uni', 'nat', 'age', 'expYears', 'skills', 'certs', 'langs', 'about', 'links']);
      await F.put(`jobs/grant/${me.uid}/${j.org}`, true, 'a');
      await F.put(`jobs/apps/${id}/${me.uid}`, { st: 'new', at: F.NOW, p: snap, cv: !!(S.prof.cv && S.prof.cv.n) }, 'a');
      await F.put(`jobs/myApps/${me.uid}/${id}`, { at: F.NOW, t: j.title, on: j.on || '' }, 'a');
      S.apps[id] = { at: Date.now(), t: j.title, on: j.on };
      btn.textContent = 'قدّمت على هالوظيفة';
      toast('وصل طلبك للجهة. تابع حالته من «طلباتي».');
      drawList();
    } catch (e) {
      btn.disabled = false;
      if (e.code === 'denied') { const was = await F.read(`jobs/apps/${id}/${(S.me || {}).uid}`, 'a').catch(() => null); toast(was ? 'سبق وقدّمت على هالوظيفة.' : 'التقديم مقفل على هالوظيفة.'); }
      else toast('ما وصل الطلب. حاول مرة ثانية.');
    }
  }
  const pick = (o, ks) => { const r = {}; ks.forEach(k => { if (o[k] != null && o[k] !== '') r[k] = o[k]; }); return r; };

  /* ---------- profile ---------- */
  function chipInput(values, ph) {
    let vals = list(values);
    const box = h('div', { class: 'chipin' }), inp = h('input', { type: 'text', placeholder: ph, 'aria-label': ph, maxlength: '40' });
    const draw = () => { fill(box, vals.map((v, i) => h('span', { class: 'tag' }, v, h('button', { type: 'button', 'aria-label': 'حذف ' + v, onclick: () => { vals.splice(i, 1); draw(); inp.focus(); }, text: '×' }))), inp); };
    const add = () => { const v = inp.value.replace(/[,،]/g, '').trim(); if (v && !vals.includes(v) && vals.length < 30) vals.push(v.slice(0, 40)); inp.value = ''; draw(); inp.focus(); };
    inp.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ',' || e.key === '،') { e.preventDefault(); add(); } else if (e.key === 'Backspace' && !inp.value && vals.length) { vals.pop(); draw(); inp.focus(); } });
    inp.addEventListener('blur', () => { if (inp.value.trim()) add(); });
    draw(); box.val = () => { if (inp.value.trim()) add(); return vals.slice(); }; return box;
  }
  const field = (label, el, hint) => h('label', { class: 'f' }, h('span', { text: label }), el, hint ? h('small', { text: hint }) : null);
  const sel = (items, v, ph) => { const s = h('select', { class: 'inp' }, h('option', { value: '', text: ph || 'اختر' }), items.map(x => h('option', { value: x, text: x }))); s.value = v || ''; return s; };
  const inp = (v, a) => { const i = h('input', Object.assign({ class: 'inp', type: 'text' }, a || {})); i.value = v == null ? '' : v; return i; };

  /* what the platform already knows about this student on this device: their name and major in «زبدة»,
     and what they typed in the co-op e-mail form or the join form. Only used to fill the profile form. */
  function known() {
    const g = k => { try { return JSON.parse(localStorage.getItem(k) || 'null') || {}; } catch (e) { return {}; } };
    const me = g('zb-me-v1'), u = g('study-user-v1'), co = (g('coop-v1').form) || {}, jn = g('study-join-v1');
    const ct = String(jn.ct || '').trim(), mail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ct) ? ct : '', tel = !mail && /^[+\d][\d\s-]{7,}$/.test(ct) ? ct.replace(/[^\d+]/g, '') : '';
    const k = {
      name: me.n || (u.f && u.f.n ? u.name : '') || co.name || jn.n || '',
      major: co.major || me.mj || jn.majx || '',
      phone: (co.phone || '').replace(/[^\d+]/g, '') || tel, email: mail,
      skills: String(co.skills || '').split(/[,،\n]/).map(x => x.trim()).filter(Boolean).slice(0, 15),
      links: /^https?:\/\//.test(jn.link || '') ? jn.link : '',
      expYears: parseInt(jn.exp, 10) > 0 ? Math.min(45, parseInt(jn.exp, 10)) : undefined,
      edu: 'بكالوريوس', langs: ['العربية'],
    };
    Object.keys(k).forEach(x => { if (k[x] === '' || k[x] === undefined || (Array.isArray(k[x]) && !k[x].length)) delete k[x]; });
    return k;
  }
  /* choices instead of typing: a select with «غير ذلك» that opens a text box, and chips to tick with «غير ذلك» to add your own */
  const OTHER = 'غير ذلك';
  function selOther(items, v, ph) {
    const has = v && items.includes(v);
    const s = h('select', { class: 'inp' }, h('option', { value: '', text: ph || 'اختر' }), items.map(x => h('option', { value: x, text: x })), h('option', { value: OTHER, text: OTHER + '…' }));
    const t = inp(has ? '' : v || '', { maxlength: '60', placeholder: 'اكتب هنا' }); t.style.marginTop = '6px';
    s.value = has ? v : v ? OTHER : ''; t.hidden = s.value !== OTHER;
    s.addEventListener('change', () => { t.hidden = s.value !== OTHER; if (!t.hidden) t.focus(); });
    const box = h('div', null, s, t); box.val = () => s.value === OTHER ? t.value.trim() : s.value; box.sel = s;
    /* swap the list (the universities follow the city) and keep what was picked: a value not in the new list goes to «غير ذلك» */
    box.setItems = (next, ph2) => { const cur = box.val(); fill(s, h('option', { value: '', text: ph2 || ph || 'اختر' }), next.map(x => h('option', { value: x, text: x })), h('option', { value: OTHER, text: OTHER + '…' }));
      if (!cur) s.value = ''; else if (next.includes(cur)) s.value = cur; else { s.value = OTHER; t.value = cur; } t.hidden = s.value !== OTHER; };
    return box;
  }
  function pickChips(items, values, max) {
    let on = new Set(list(values)); const extra = [...on].filter(x => !items.includes(x));
    const box = h('div', { class: 'chips pick' }), add = inp('', { maxlength: '40', placeholder: 'اكتب واضغط Enter' }); add.hidden = true; add.style.marginTop = '6px';
    const all = () => items.concat(extra);
    const draw = () => fill(box, all().map(x => h('button', { type: 'button', class: 'tag pk' + (on.has(x) ? ' acc' : ''), 'aria-pressed': String(on.has(x)), onclick: () => { on.has(x) ? on.delete(x) : (on.size < (max || 30) && on.add(x)); draw(); }, text: (on.has(x) ? '✓ ' : '') + x })),
      h('button', { type: 'button', class: 'tag pk', 'aria-expanded': String(!add.hidden), onclick: () => { add.hidden = !add.hidden; draw(); if (!add.hidden) add.focus(); }, text: OTHER + ' +' }));
    const put = () => { const v = add.value.replace(/[,،]/g, '').trim().slice(0, 40); if (v && !all().includes(v)) extra.push(v); if (v) on.add(v); add.value = ''; draw(); };
    add.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); put(); } });
    add.addEventListener('blur', () => { if (add.value.trim()) put(); });
    draw(); const wrap = h('div', null, box, add); wrap.val = () => { if (add.value.trim()) put(); return all().filter(x => on.has(x)); }; return wrap;
  }
  const SKILLS = ['Microsoft Excel', 'Microsoft Word', 'PowerPoint', 'تحليل البيانات', 'Power BI', 'SQL', 'Python', 'Java', 'JavaScript', 'HTML و CSS', 'الشبكات', 'الأمن السيبراني', 'الدعم الفني', 'التصميم الجرافيكي', 'Figma', 'Photoshop',
    'التسويق الرقمي', 'إدارة المشاريع', 'المحاسبة', 'SAP أو ERP', 'إدخال البيانات', 'خدمة العملاء', 'المبيعات', 'التواصل', 'العمل الجماعي', 'حل المشكلات', 'إدارة الوقت', 'القيادة', 'العرض والتقديم', 'الكتابة', 'الترجمة'];
  const LANGS = ['العربية', 'الإنجليزية', 'الفرنسية', 'الأوردو', 'الهندية', 'التركية', 'الصينية'];
  const NATS = ['سعودي', 'مصري', 'يمني', 'سوداني', 'أردني', 'سوري', 'فلسطيني', 'لبناني', 'عراقي', 'مغربي', 'تونسي', 'جزائري', 'باكستاني', 'هندي', 'بنغلاديشي', 'فلبيني', 'إندونيسي'];
  /* universities and colleges by city; the national ones are offered everywhere */
  const UNI_ALL = ['الجامعة السعودية الإلكترونية', 'الكلية التقنية (التدريب التقني والمهني)', 'جامعة خارج المملكة'];
  const UNI_EAST = ['جامعة الإمام عبدالرحمن بن فيصل', 'جامعة الملك فهد للبترول والمعادن', 'جامعة الأمير محمد بن فهد', 'جامعة الملك فيصل'];
  const UNIS = {
    'الرياض': ['جامعة الملك سعود', 'جامعة الإمام محمد بن سعود الإسلامية', 'جامعة الأميرة نورة بنت عبدالرحمن', 'جامعة الملك سعود بن عبدالعزيز للعلوم الصحية', 'جامعة الأمير سلطان', 'جامعة الفيصل', 'جامعة اليمامة', 'جامعة دار العلوم', 'جامعة المعرفة', 'جامعة رياض العلم', 'جامعة نايف العربية للعلوم الأمنية', 'جامعة الأمير سطام بن عبدالعزيز', 'جامعة شقراء', 'جامعة المجمعة'],
    'جدة': ['جامعة الملك عبدالعزيز', 'جامعة جدة', 'جامعة الأعمال والتكنولوجيا', 'جامعة دار الحكمة', 'جامعة عفت', 'جامعة الملك عبدالله للعلوم والتقنية', 'كليات بترجي الطبية', 'جامعة أم القرى'],
    'مكة المكرمة': ['جامعة أم القرى', 'جامعة الملك عبدالعزيز', 'جامعة جدة'],
    'المدينة المنورة': ['جامعة طيبة', 'الجامعة الإسلامية بالمدينة المنورة'],
    'الدمام': UNI_EAST, 'الخبر': UNI_EAST, 'الظهران': UNI_EAST,
    'الأحساء': ['جامعة الملك فيصل', 'جامعة الإمام عبدالرحمن بن فيصل'],
    'القصيم': ['جامعة القصيم'],
    'الطائف': ['جامعة الطائف', 'جامعة أم القرى'],
    'أبها': ['جامعة الملك خالد', 'جامعة بيشة'],
    'تبوك': ['جامعة تبوك', 'جامعة فهد بن سلطان'],
    'حائل': ['جامعة حائل'],
    'جازان': ['جامعة جازان'],
    'نجران': ['جامعة نجران'],
    'الباحة': ['جامعة الباحة'],
    'الجوف': ['جامعة الجوف', 'جامعة الحدود الشمالية'],
  };
  const uniFor = city => { const L = UNIS[city]; return (L ? L.slice() : [...new Set(Object.values(UNIS).flat())].sort((a, b) => a.localeCompare(b, 'ar'))).concat(UNI_ALL.filter(x => !(L || []).includes(x))); };
  const AGES = ['أقل من 20', '20 إلى 24', '25 إلى 29', '30 إلى 34', '35 إلى 39', '40 إلى 49', '50 فأكثر'];
  const EXPS = [['0', 'بدون خبرة'], ['1', 'سنة'], ['2', 'سنتين'], ['3', '3 سنوات'], ['4', '4 سنوات'], ['5', '5 سنوات'], ['7', '6 إلى 9 سنوات'], ['10', '10 سنوات فأكثر']];
  function profileSheet(after, lead, forced) {
    const kn = known(), p = Object.assign({}, kn, S.prof || {});
    const filled = !S.prof && Object.keys(kn).some(x => !['edu', 'langs'].includes(x));
    const F1 = { name: inp(p.name, { maxlength: '80', autocomplete: 'name' }), email: inp(p.email, { type: 'email', maxlength: '120', autocomplete: 'email', dir: 'ltr' }), phone: inp(p.phone, { type: 'tel', maxlength: '20', autocomplete: 'tel', dir: 'ltr', placeholder: '05xxxxxxxx' }),
      city: selOther(CFG.cities, p.city), major: selOther(CFG.majors.filter(m => m !== 'أي تخصص'), p.major), edu: sel(EDUS, p.edu), uni: selOther(uniFor(p.city), p.uni, 'اختر جامعتك أو كليتك'),
      nat: selOther(NATS, p.nat), age: sel(AGES, p.age),
      expYears: h('select', { class: 'inp' }, EXPS.map(([v, t]) => h('option', { value: v, text: t }))),
      about: h('textarea', { class: 'inp', maxlength: '600', rows: '3' }), links: inp(p.links, { maxlength: '200', dir: 'ltr', placeholder: 'LinkedIn أو GitHub' }) };
    { const e = +p.expYears || 0; F1.expYears.value = String(EXPS.map(x => +x[0]).filter(x => x <= e).pop() || 0); }
    F1.about.value = p.about || '';
    { const upd = () => F1.uni.setItems(uniFor(F1.city.val())); F1.city.sel.addEventListener('change', upd); F1.city.querySelector('input').addEventListener('input', upd); }
    const skills = pickChips(SKILLS, p.skills), certs = chipInput(p.certs, 'اكتب الشهادة أو الدورة واضغط Enter'), langs = pickChips(LANGS, p.langs || ['العربية'], 10);
    let cvFile = null;
    const cvName = h('b', { text: p.cv && p.cv.n ? p.cv.n : 'ما رفعت سيرة للحين' });
    const cvIn = h('input', { type: 'file', accept: '.pdf,.docx,.png,.jpg,.jpeg,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/png,image/jpeg', hidden: true, onchange: e => { const f = e.target.files[0]; if (!f) return; if (f.size > 2 * 1024 * 1024) { toast('حجم الملف أكبر من 2MB.'); e.target.value = ''; return; } cvFile = f; cvName.textContent = f.name; } });
    const msg = h('p', { class: 'state', role: 'status' });
    const save = h('button', { type: 'button', class: 'btn', text: after ? 'احفظ وقدّم' : 'احفظ' });
    save.onclick = async () => {
      const v = { name: F1.name.value.trim(), email: F1.email.value.trim(), phone: F1.phone.value.replace(/[^\d+]/g, ''), city: F1.city.val(), major: F1.major.val(), edu: F1.edu.value, uni: F1.uni.val(),
        nat: F1.nat.val(), age: F1.age.value, expYears: +F1.expYears.value || 0, about: F1.about.value.trim(), links: F1.links.value.trim(), skills: skills.val(), certs: certs.val(), langs: langs.val() };
      if (!v.name || (!v.email && !v.phone) || !v.major || !v.edu || !v.nat || !v.age) { msg.className = 'state err'; msg.textContent = 'الاسم، ووسيلة تواصل، والتخصص، والمؤهل، والجنسية، والعمر مطلوبة.'; return; }
      if (v.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) { msg.className = 'state err'; msg.textContent = 'الإيميل غير صحيح.'; return; }
      save.disabled = true; msg.className = 'state'; msg.textContent = 'جاري الحفظ…';
      try {
        const me = await ensureMe();
        if (cvFile) { const d = await b64(cvFile); await F.put(`jobs/cvs/${me.uid}`, { n: cvFile.name.slice(0, 120), ty: cvFile.type || '', sz: cvFile.size, d, at: F.NOW }, 'a'); v.cv = { n: cvFile.name.slice(0, 120), sz: cvFile.size, at: Date.now() }; }
        else if (p.cv) v.cv = p.cv;
        Object.keys(v).forEach(k => { if (v[k] === '' || (Array.isArray(v[k]) && !v[k].length)) delete v[k]; });
        v.up = F.NOW;
        await F.put(`jobs/profiles/${me.uid}`, v, 'a');
        S.prof = Object.assign({}, v, { up: Date.now() });
        d.close(); toast(forced ? 'انحفظ ملفك. الحين تقدّم على أي وظيفة بضغطة.' : 'انحفظ ملفك.'); if (after) after(); else if (S.tab === 'me') drawMe(); drawList();
      } catch (e) { save.disabled = false; msg.className = 'state err'; msg.textContent = 'ما انحفظ. تأكد من الاتصال وحاول مرة ثانية.'; }
    };
    const d = sheet(forced ? 'جهّز ملفك للتقديم' : 'ملفي', [
      lead ? h('p', { class: 'note', text: lead }) : null,
      filled ? h('p', { class: 'note', style: 'background:var(--accent-soft)', text: 'عبّينا لك اللي نعرفه من «زبدة». راجعه وعدّل اللي يحتاج، وكمّل الناقص.' }) : null,
      h('div', { class: 'grid2' }, field('الاسم', F1.name), field('المدينة', F1.city), field('الإيميل', F1.email), field('الجوال', F1.phone), field('الجنسية', F1.nat), field('العمر', F1.age)),
      h('div', { class: 'grid2' }, field('التخصص', F1.major), field('المؤهل', F1.edu), field('الجامعة أو الكلية', F1.uni, 'تتغير القائمة حسب المدينة'), field('الخبرة', F1.expYears)),
      field('المهارات', skills, 'اختر كل اللي تتقنه، وإذا ما لقيت مهارتك اضغط «غير ذلك»'), field('اللغات', langs),
      field('الشهادات والدورات', certs, 'اكتبها بنفسك، كل وحدة لحالها'),
      field('نبذة قصيرة', F1.about, 'اختياري، 600 حرف'), field('روابط', F1.links, 'اختياري'),
      h('div', { class: 'f' }, h('span', { text: 'السيرة الذاتية' }), h('div', { class: 'file' }, cvName, h('button', { type: 'button', class: 'btn ghost sm', onclick: () => cvIn.click(), text: p.cv ? 'استبدل' : 'ارفع' }), cvIn), h('small', { class: 'muted', text: 'PDF أو Word أو صورة، حتى 2MB. تشوفها بس الجهات اللي تقدّم لها.' })),
      disclaimer(),
    ], [save, msg, forced ? h('button', { type: 'button', class: 'link', style: 'margin-inline-start:auto', onclick: () => { d.close(); orgLogin(); }, text: 'أنت جهة؟ دخول الجهات' }) : null], forced);
  }
  /* legal notice: «زبدة» shows the openings, the organization owns the hiring */
  const DISC = ['«زبدة» منصة تعليمية تعرض فرص عمل وتدريب تنشرها جهات مسجّلة، وما هي طرف في التوظيف ولا وكيل عن أي جهة.',
    'الجهة الناشرة هي المسؤولة وحدها عن صحة الإعلان، وشروطه، والراتب، والمقابلات، وقرار القبول أو الرفض، وعقد العمل، وكل ما يترتب عليه. ونشر الإعلان ما يعني إن «زبدة» توصي بالجهة أو تضمنها.',
    '«زبدة» غير مسؤولة عن أي ضرر أو خسارة أو تعامل يصير بين المتقدم والجهة، داخل المنصة أو خارجها.',
    'لما تضغط «قدّم» توافق إن ملفك وسيرتك يوصلون للجهة اللي قدّمت لها فقط. تقدر تسحب طلبك أو تحذف بياناتك متى ما تبي من «ملفي».',
    'التوظيف عبر «زبدة» مجاني. لا تدفع أي مبلغ لأي جهة أو شخص مقابل وظيفة، وإذا طلب منك أحد فلوس بلّغنا من صفحة التواصل.'];
  const disclaimer = short => h('details', { class: 'note disc' }, h('summary', { text: 'إخلاء مسؤولية' }), (short ? DISC.slice(0, 3) : DISC).map(t => h('p', { text: t })));
  const b64 = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = no; r.readAsDataURL(f); });

  async function drawMe() {
    const box = $('v-me');
    if (!F.get('a')) { fill(box, h('div', { class: 'panel' }, h('h2', { text: 'ملفك' }), h('p', { class: 'muted', text: 'تعبّي ملفك مرة وحدة، وبعدها تقدّم على أي وظيفة بضغطة.' }), h('div', null, h('button', { type: 'button', class: 'btn', onclick: () => profileSheet(), text: 'عبّ ملفي' })))); return; }
    if (!S.prof) await loadMine();
    const p = S.prof || {};
    fill(box, h('div', { class: 'panel' },
      h('div', { class: 'row' }, h('h2', { style: 'flex:1', text: p.name || 'ملفك' }), h('button', { type: 'button', class: 'btn sm', onclick: () => profileSheet(), text: p.name ? 'عدّل' : 'عبّ ملفي' })),
      p.name ? h('div', { class: 'kv' }, [['التخصص', p.major], ['المؤهل', p.edu], ['المدينة', p.city], ['الجنسية', p.nat], ['العمر', p.age], ['الخبرة', p.expYears ? `${fmt.format(p.expYears)} سنة` : 'بدون'], ['السيرة', p.cv ? p.cv.n : 'ما رفعت']].map(([a, b]) => h('div', null, h('small', { text: a }), h('b', { text: b || '—' })))) : null,
      list(p.skills).length ? h('div', { class: 'chips' }, list(p.skills).map(s => h('span', { class: 'tag', text: s }))) : null),
      h('div', { class: 'panel', style: 'margin-top:14px' }, h('h3', { text: 'حسابك على هالجهاز' }),
        h('p', { class: 'muted', text: 'ملفك محفوظ على هالمتصفح. إذا مسحت بيانات المتصفح أو غيّرت الجهاز، تعبّيه من جديد.' }),
        h('div', { class: 'row' }, h('span', { class: 'sp', style: 'flex:1' }), h('button', { type: 'button', class: 'link', onclick: wipeMe, text: 'احذف بياناتي' }))));
  }
  function linkSheet() {
    const e = inp('', { type: 'email', dir: 'ltr', autocomplete: 'email' }), p = inp('', { type: 'password', dir: 'ltr', autocomplete: 'new-password', minlength: '8' }), m = h('p', { class: 'state', role: 'status' });
    const b = h('button', { type: 'button', class: 'btn', text: 'اربط' });
    b.onclick = async () => {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.value.trim()) || p.value.length < 8) { m.className = 'state err'; m.textContent = 'اكتب إيميل صحيح وكلمة مرور 8 أحرف أو أكثر.'; return; }
      b.disabled = true;
      try { await F.link(e.value.trim(), p.value); d.close(); toast('انربط حسابك. تقدر تدخل له من أي جهاز.'); }
      catch (x) { b.disabled = false; m.className = 'state err'; m.textContent = /EMAIL_EXISTS/.test(x.code) ? 'هالإيميل مربوط بحساب ثاني.' : /WEAK_PASSWORD/.test(x.code) ? 'كلمة المرور ضعيفة.' : 'ما قدرنا نربط الحساب.'; }
    };
    const d = sheet('اربط حسابك بإيميل', [field('الإيميل', e), field('كلمة المرور', p, '8 أحرف أو أكثر'), h('p', { class: 'note', text: 'ما نرسل لك إيميلات. الإيميل هنا للدخول بس.' })], [b, m]);
  }
  function signInSheet() {
    const e = inp('', { type: 'email', dir: 'ltr', autocomplete: 'email' }), p = inp('', { type: 'password', dir: 'ltr', autocomplete: 'current-password' }), m = h('p', { class: 'state', role: 'status' });
    const b = h('button', { type: 'button', class: 'btn', text: 'ادخل' });
    b.onclick = async () => {
      b.disabled = true;
      try { await F.loginAs('a', e.value.trim(), p.value, true); S.me = F.get('a'); S.prof = null; await loadMine(); d.close(); toast('رجعت لحسابك.'); drawMe(); }
      catch (x) { b.disabled = false; m.className = 'state err'; m.textContent = 'الإيميل أو كلمة المرور غير صحيحة.'; }
    };
    const d = sheet('ادخل لحسابك', [field('الإيميل', e), field('كلمة المرور', p)], [b, m]);
  }
  async function wipeMe() {
    if (!confirm('بنحذف ملفك وسيرتك والمحفوظة وطلباتك من «الوظائف». ما تقدر ترجعها. متأكد؟')) return;
    try {
      const me = await ensureMe();
      for (const j of Object.keys(S.apps)) { await F.del(`jobs/apps/${j}/${me.uid}`, 'a').catch(() => {}); }
      for (const k of ['cvs', 'profiles', 'myApps', 'saved', 'grant', 'note']) await F.del(`jobs/${k}/${me.uid}`, 'a').catch(() => {});
      S.prof = null; S.apps = {}; S.saved = {}; S.notes = {}; toast('انحذفت بياناتك.'); drawMe(); drawList();
    } catch (e) { toast('ما قدرنا نحذف. حاول مرة ثانية.'); }
  }

  /* ---------- my applications and saved ---------- */
  async function drawMine() {
    const box = $('v-mine');
    if (!F.get('a')) { fill(box, h('div', { class: 'panel empty' }, h('b', { text: 'ما قدّمت على شي للحين' }), h('button', { type: 'button', class: 'btn', onclick: () => setTab('jobs'), text: 'تصفّح الوظائف' }))); return; }
    fill(box, h('p', { class: 'muted', text: 'جاري التحميل…' }));
    await loadMine();
    const me = S.me, ids = Object.keys(S.apps).sort((a, b) => (S.apps[b].at || 0) - (S.apps[a].at || 0));
    const st = await Promise.all(ids.map(j => F.read(`jobs/apps/${j}/${me.uid}/st`, 'a').catch(() => null)));
    ids.forEach((j, i) => { S.appSt[j] = st[i]; });
    const N = Object.entries(S.notes || {}).sort((a, b) => (b[1].t || 0) - (a[1].t || 0));
    fill(box,
      N.length ? h('div', { class: 'panel' }, h('h3', { text: 'التنبيهات' }), N.slice(0, 12).map(([k, n]) => h('div', { class: 'ntf' + (n.r ? ' old' : '') }, h('div', { style: 'flex:1' }, h('b', { text: `${n.t ? ago(n.t) + ' · ' : ''}${n.jt || 'طلبك'}` }), h('p', { text: n.m || ST[n.st] || '' }))))) : null,
      h('div', { class: 'panel', style: N.length ? 'margin-top:14px' : '' }, h('h3', { text: 'طلباتي' }),
        ids.length ? ids.map((j, i) => {
          const a = S.apps[j], s = st[i] || (st[i] === null ? 'gone' : 'new'), rej = s === 'rejected', step = rej ? 4 : ST_ORDER.indexOf(s) + 1;
          return h('div', { class: 'app' }, h('div', null, h('b', { text: a.t || 'وظيفة' }), h('div', { class: 'muted', text: `${a.on || ''} · قدّمت ${ago(a.at)}` }),
            s === 'gone' ? h('p', { class: 'muted', text: 'سحبت الطلب أو انحذفت الوظيفة.' }) : h('div', { class: 'steps' + (rej ? ' rej' : ''), 'aria-label': ST[s] }, [0, 1, 2, 3].map(x => h('i', { class: x < step ? 'on' : '' })))),
            h('div', { style: 'display:grid;justify-items:end;gap:6px' }, h('span', { class: 'tag ' + (s === 'accepted' ? 'ok' : rej ? 'bad' : 'acc'), text: ST[s] || '—' }),
              S.jobs[j] ? h('button', { type: 'button', class: 'link', onclick: () => openJob(j), text: 'الوظيفة' }) : null,
              s !== 'gone' && s !== 'accepted' ? h('button', { type: 'button', class: 'link', style: 'color:var(--muted)', onclick: () => withdraw(j), text: 'اسحب الطلب' }) : null));
        }) : h('div', { class: 'empty' }, h('b', { text: 'ما قدّمت على شي للحين' }), h('button', { type: 'button', class: 'btn', onclick: () => setTab('jobs'), text: 'تصفّح الوظائف' }))));
    const unread = N.filter(([, n]) => !n.r);
    if (unread.length) { const patch = {}; unread.forEach(([k]) => { patch[k + '/r'] = true; }); F.patch(`jobs/note/${me.uid}`, patch, 'a').then(() => { unread.forEach(([, n]) => { n.r = true; }); drawTabs(); }).catch(() => {}); }
  }
  async function withdraw(j) {
    if (!confirm('تسحب طلبك؟ الجهة ما تشوفه بعدها.')) return;
    try { const me = await ensureMe(); await F.del(`jobs/apps/${j}/${me.uid}`, 'a'); await F.del(`jobs/myApps/${me.uid}/${j}`, 'a'); delete S.apps[j]; toast('انسحب الطلب.'); drawMine(); drawList(); }
    catch (e) { toast('ما قدرنا نسحب الطلب.'); }
  }
  async function drawSaved() {
    const box = $('v-saved');
    if (F.get('a') && !Object.keys(S.saved).length) await loadMine();
    const L = Object.keys(S.saved).map(id => S.jobs[id] && Object.assign({ id }, S.jobs[id])).filter(Boolean);
    fill(box, L.length ? h('div', { class: 'list' }, L.map(j => jobRow(j))) : h('div', { class: 'panel empty' }, h('b', { text: 'ما حفظت وظائف للحين' }), h('span', { text: 'اضغط علامة الحفظ جنب أي وظيفة.' })));
  }

  /* ================= organizations ================= */
  const O = { s: null, org: null, id: '', posts: {}, apps: {}, ai: {}, notes: {}, views: {}, cur: '', fil: 'all', sort: 'score' };
  const USER_RE = /^[a-z0-9][a-z0-9_.-]{2,23}$/;
  function orgLogin(msgText) {
    const u = inp('', { dir: 'ltr', autocomplete: 'username', autocapitalize: 'none', spellcheck: 'false', maxlength: '24' }), p = inp('', { type: 'password', dir: 'ltr', autocomplete: 'current-password' });
    const rem = h('input', { type: 'checkbox', checked: true }), m = h('p', { class: 'state' + (msgText ? ' err' : ''), role: 'status', text: msgText || '' });
    const b = h('button', { type: 'button', class: 'btn', text: 'دخول' });
    const go = async () => {
      const user = u.value.trim().toLowerCase();
      if (!USER_RE.test(user) || !p.value) { m.className = 'state err'; m.textContent = 'اكتب اسم المستخدم وكلمة المرور.'; return; }
      if (!F.key()) { m.className = 'state err'; m.textContent = 'دخول الجهات يشتغل بعد إعداد القسم من الأدمن.'; return; }
      b.disabled = true; m.className = 'state'; m.textContent = 'جاري الدخول…';
      try {
        const email = await F.read(`jobs/logins/${user}`);
        if (!email) throw Object.assign(new Error('x'), { code: 'INVALID_LOGIN_CREDENTIALS' });
        await F.login(email, p.value, rem.checked);
        F.patchSess('o', { user });
        d.close(); openOrg(true);
      } catch (e) {
        b.disabled = false; m.className = 'state err';
        m.textContent = e.message === 'nokey' ? 'دخول الجهات يشتغل بعد إعداد القسم من الأدمن.' : /TOO_MANY/.test(e.code || '') ? 'محاولات كثيرة. انتظر شوي وحاول.' : /DISABLED/.test(e.code || '') ? 'الحساب موقوف.' : 'اسم المستخدم أو كلمة المرور غير صحيحة.';
      }
    };
    b.onclick = go; p.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
    const d = sheet('دخول الجهات', [h('p', { class: 'muted', text: 'للجهات المسجلة في «زبدة» فقط. الحسابات تنشئها إدارة المنصة.' }), field('اسم المستخدم', u), field('كلمة المرور', p), h('label', { class: 'chk' }, rem, 'تذكرني على هالجهاز')], [b, m]);
    setTimeout(() => u.focus(), 50);
  }
  const ostate = m => { const e = $('ostate'); if (e) { e.textContent = m || ''; } };
  async function audit(a, x) { try { await F.push('jobs/audit', Object.assign({ o: O.id, a, t: F.NOW }, x || {}), 'o'); } catch (e) {} }

  async function openOrg(fresh) {
    $('pubView').hidden = true; $('orgView').hidden = false;
    document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', 'false'));
    fill($('orgView'), h('p', { class: 'muted', style: 'padding:30px 0', text: 'جاري التحميل…' }));
    try {
      O.s = await F.token('o'); if (!O.s) return orgLogin();
      O.id = await F.read(`jobs/orgByUid/${O.s.uid}`, 'o');
      if (!O.id) { F.logout('o'); return backToPublic(), orgLogin('هذا الحساب ما عاد مربوط بجهة. تواصل مع إدارة المنصة.'); }
      O.org = await F.read(`jobs/orgs/${O.id}`, 'o');
      if (!O.org || O.org.status !== 'active') throw Object.assign(new Error('x'), { code: 'denied' });
      if (fresh) { const sid = Math.random().toString(36).slice(2, 10); F.patchSess('o', { sid }); F.put(`jobs/od/${O.id}/sess/${sid}`, { at: F.NOW, ua: navigator.userAgent.slice(0, 120) }, 'o').catch(() => {}); audit('login'); }
      if (O.org.must) return mustChange();
      await loadOrg(); drawOrg();
    } catch (e) {
      F.logout('o'); backToPublic();
      orgLogin(e.code === 'denied' ? 'انتهت الجلسة أو الحساب موقوف. ادخل مرة ثانية.' : 'ما قدرنا نفتح لوحة الجهة.');
    }
  }
  function backToPublic() { $('orgView').hidden = true; $('pubView').hidden = false; setTab('jobs'); }
  function mustChange() {
    const p1 = inp('', { type: 'password', dir: 'ltr', autocomplete: 'new-password' }), p2 = inp('', { type: 'password', dir: 'ltr', autocomplete: 'new-password' }), m = h('p', { class: 'state', role: 'status' });
    const b = h('button', { type: 'button', class: 'btn', text: 'غيّر كلمة المرور' });
    b.onclick = async () => {
      const v = p1.value;
      if (v.length < 10 || !/[A-Za-z]/.test(v) || !/\d/.test(v)) { m.className = 'state err'; m.textContent = '10 أحرف على الأقل، فيها حروف وأرقام.'; return; }
      if (v !== p2.value) { m.className = 'state err'; m.textContent = 'الكلمتين مو متطابقة.'; return; }
      b.disabled = true;
      try { await F.setPassword('o', v); await F.put(`jobs/orgs/${O.id}/must`, false, 'o'); O.org.must = false; audit('password'); toast('تغيّرت كلمة المرور.'); await loadOrg(); drawOrg(); }
      catch (e) { b.disabled = false; m.className = 'state err'; m.textContent = 'ما تغيّرت. حاول مرة ثانية.'; }
    };
    fill($('orgView'), h('div', { class: 'panel', style: 'max-width:460px;margin:30px auto' }, h('h2', { text: 'غيّر كلمة المرور المؤقتة' }), h('p', { class: 'muted', text: 'أول دخول لحسابك. اختر كلمة مرور جديدة ما يعرفها غيرك.' }), field('كلمة المرور الجديدة', p1), field('أعدها', p2), h('div', { class: 'row' }, b, m)));
  }
  async function loadOrg() {
    const od = await F.read(`jobs/od/${O.id}`, 'o') || {};
    O.posts = od.posts || {}; O.ai = od.ai || {}; O.notes = od.notes || {};
    const ids = Object.keys(O.posts);
    const [apps, views] = await Promise.all([Promise.all(ids.map(j => F.read(`jobs/apps/${j}`, 'o').catch(() => null))), Promise.all(ids.map(j => F.read(`jobs/views/${j}`, 'o', { shallow: 'true' }).catch(() => null)))]);
    ids.forEach((j, i) => { O.apps[j] = apps[i] || {}; O.views[j] = views[i] ? Object.keys(views[i]).length : 0; });
    try { O.mod = await F.read('jobs/mod', null) || {}; } catch (e) { O.mod = {}; }
  }
  const PST = { draft: ['مسودة', ''], pending: ['بانتظار المراجعة', 'pin'], live: ['منشورة', 'ok'], paused: ['موقوفة مؤقتًا', ''], closed: ['مقفلة', 'bad'], hidden: ['أخفتها الإدارة', 'bad'] };
  function postState(id) { const p = O.posts[id]; if ((O.mod[id] || {}).hid) return 'hidden'; if (p.status === 'live' && p.closes && p.closes < Date.now()) return 'closed'; return p.status || 'draft'; }
  function drawOrg() {
    if (O.cur && O.posts[O.cur]) return drawApplicants(O.cur);
    const ids = Object.keys(O.posts).sort((a, b) => (O.posts[b].up || 0) - (O.posts[a].up || 0));
    const all = ids.flatMap(j => Object.values(O.apps[j] || {}));
    fill($('orgView'),
      h('div', { class: 'orgtop' }, h('h1', { text: O.org.name }), h('button', { type: 'button', class: 'btn', onclick: () => postSheet(), text: 'وظيفة جديدة' }), h('button', { type: 'button', class: 'btn ghost', onclick: orgMenu, text: 'الحساب' })),
      h('p', { class: 'state', id: 'ostate', role: 'status' }),
      h('div', { class: 'stats' }, [[ids.filter(j => postState(j) === 'live').length, 'وظائف منشورة'], [all.length, 'طلبات'], [all.filter(a => a.st === 'new').length, 'جديدة'], [ids.reduce((s, j) => s + (O.views[j] || 0), 0), 'مشاهدات']].map(([n, l]) => h('div', null, h('b', { text: fmt.format(n) }), h('span', { text: l })))),
      h('div', { class: 'panel', style: 'margin-top:14px' }, h('h3', { text: 'وظائفكم' }),
        ids.length ? h('div', { class: 'tw' }, h('table', { class: 't' }, h('thead', null, h('tr', null, ['الوظيفة', 'الحالة', 'الطلبات', 'المشاهدات', ''].map(t => h('th', { text: t })))),
          h('tbody', null, ids.map(j => { const p = O.posts[j], st = postState(j), A = Object.values(O.apps[j] || {}), nw = A.filter(a => a.st === 'new').length;
            return h('tr', null, h('td', null, h('b', { text: p.title }), h('div', { class: 'muted', text: [p.city, TYPES[p.type]].filter(Boolean).join(' · ') })), h('td', null, h('span', { class: 'tag ' + PST[st][1], text: PST[st][0] })),
              h('td', null, fmt.format(A.length), nw ? h('span', { class: 'tag acc', style: 'margin-inline-start:6px', text: `${fmt.format(nw)} جديد` }) : null), h('td', { text: fmt.format(O.views[j] || 0) }),
              h('td', null, h('div', { class: 'row', style: 'gap:6px;flex-wrap:nowrap' }, h('button', { type: 'button', class: 'btn sm', onclick: () => { O.cur = j; drawOrg(); }, text: 'المتقدمين' }), h('button', { type: 'button', class: 'btn ghost sm', onclick: () => postSheet(j), text: 'تعديل' }))));
          })))) : h('div', { class: 'empty' }, h('b', { text: 'ما نشرتوا وظائف للحين' }), h('button', { type: 'button', class: 'btn', onclick: () => postSheet(), text: 'أضف أول وظيفة' }))));
  }
  function orgMenu() {
    const out = h('button', { type: 'button', class: 'btn ghost', text: 'تسجيل الخروج', onclick: () => { audit('logout'); F.logout('o'); d.close(); backToPublic(); toast('طلعت من حساب الجهة.'); } });
    const all = h('button', { type: 'button', class: 'btn danger', text: 'اطلع من كل الأجهزة', onclick: async () => {
      if (!confirm('بتطلع من كل الأجهزة، وتحتاج تدخل من جديد هنا كمان. نكمل؟')) return;
      try { await audit('logout-all'); await F.put(`jobs/orgs/${O.id}/rev`, F.NOW, 'o'); } catch (e) {}
      F.logout('o'); d.close(); backToPublic(); toast('طلعت من كل الأجهزة.'); } });
    const p1 = inp('', { type: 'password', dir: 'ltr', autocomplete: 'new-password' }), m = h('p', { class: 'state', role: 'status' });
    const ch = h('button', { type: 'button', class: 'btn sm', text: 'غيّر', onclick: async () => {
      const v = p1.value; if (v.length < 10 || !/[A-Za-z]/.test(v) || !/\d/.test(v)) { m.className = 'state err'; m.textContent = '10 أحرف على الأقل، فيها حروف وأرقام.'; return; }
      try { await F.setPassword('o', v); audit('password'); p1.value = ''; m.className = 'state'; m.textContent = 'تغيّرت كلمة المرور.'; } catch (e) { m.className = 'state err'; m.textContent = 'ما تغيّرت. اطلع وادخل من جديد ثم جرّب.'; } } });
    const d = sheet('حساب الجهة', [h('div', { class: 'kv' }, h('div', null, h('small', { text: 'الجهة' }), h('b', { text: O.org.name })), h('div', null, h('small', { text: 'اسم المستخدم' }), h('b', { class: 'en', text: O.org.user || (F.get('o') || {}).user || '' })), h('div', null, h('small', { text: 'تحليل السير' }), h('b', { text: O.org.ai ? 'مفعّل' : 'غير مفعّل' }))),
      h('div', { class: 'f' }, h('span', { text: 'كلمة مرور جديدة' }), h('div', { class: 'row' }, p1, ch), m)], [out, h('span', { class: 'sp' }), all]);
  }

  /* posting a job */
  function postSheet(id) {
    const p = id ? O.posts[id] : { type: 'full', exp: 0 };
    const t = inp(p.title, { maxlength: '120' }), city = sel(CFG.cities, p.city), type = h('select', { class: 'inp' }, Object.entries(TYPES).map(([k, v]) => h('option', { value: k, text: v }))); type.value = p.type || 'full';
    const exp = inp(p.exp || 0, { type: 'number', min: '0', max: '30', inputmode: 'numeric' }), edu = sel(['غير محدد'].concat(EDUS), p.edu || 'غير محدد');
    const majors = chipInput(p.major, 'التخصص'), skills = chipInput(p.skills, 'مهارة'), must = chipInput(p.must, 'مثال: بكالوريوس، 2 سنوات، Excel'), certs = chipInput(p.certs, 'شهادة مفضلة'), reqs = chipInput(p.reqs, 'مسؤولية أو متطلب'), perks = chipInput(p.perks, 'ميزة');
    const sal = inp(p.salary, { maxlength: '60', placeholder: 'اختياري' }), cl = inp(p.closes ? new Date(p.closes).toISOString().slice(0, 10) : '', { type: 'date', dir: 'ltr' });
    const desc = h('textarea', { class: 'inp', rows: '5', maxlength: '3000' }); desc.value = p.desc || '';
    const dl = h('datalist', { id: 'majl' }, CFG.majors.map(x => h('option', { value: x }))); majors.querySelector('input').setAttribute('list', 'majl');
    const m = h('p', { class: 'state', role: 'status' });
    const val = () => ({ title: t.value.trim(), city: city.value, type: type.value, exp: Math.max(0, Math.min(30, parseInt(exp.value, 10) || 0)), edu: edu.value === 'غير محدد' ? '' : edu.value,
      major: majors.val(), skills: skills.val(), must: must.val(), certs: certs.val(), reqs: reqs.val(), perks: perks.val(), salary: sal.value.trim(), desc: desc.value.trim(),
      closes: cl.value ? new Date(cl.value + 'T23:59:59+03:00').getTime() : 0 });
    const save = async status => {
      const v = val();
      if (!v.title || !v.city || !v.desc) { m.className = 'state err'; m.textContent = 'العنوان والمدينة والوصف مطلوبة.'; return; }
      if (v.closes && v.closes < Date.now()) { m.className = 'state err'; m.textContent = 'آخر موعد لازم يكون بعد اليوم.'; return; }
      m.className = 'state'; m.textContent = 'جاري الحفظ…';
      try { await savePost(id, v, status); d.close(); drawOrg(); }
      catch (e) { m.className = 'state err'; m.textContent = e.code === 'denied' ? 'ما انحفظت: الوظيفة مخفية من الإدارة أو الجلسة انتهت.' : 'ما انحفظت. حاول مرة ثانية.'; }
    };
    const st = id ? postState(id) : 'draft';
    const foot = [h('button', { type: 'button', class: 'btn', onclick: () => save('live'), text: CFG.review && !(O.mod[id] || {}).ok ? 'أرسلها للمراجعة' : st === 'live' ? 'احفظ وانشر' : 'انشر' }), h('button', { type: 'button', class: 'btn ghost', onclick: () => save('draft'), text: 'احفظ مسودة' })];
    if (id && st === 'live') foot.push(h('button', { type: 'button', class: 'btn ghost', onclick: () => save('paused'), text: 'أوقف مؤقتًا' }));
    if (id && st !== 'closed') foot.push(h('button', { type: 'button', class: 'btn ghost', onclick: () => { if (confirm('تقفل الوظيفة؟ تختفي من القائمة ويوقف التقديم.')) save('closed'); }, text: 'اقفل' }));
    foot.push(m);
    const d = sheet(id ? 'تعديل الوظيفة' : 'وظيفة جديدة', [dl,
      field('عنوان الوظيفة', t), h('div', { class: 'grid2' }, field('المدينة', city), field('النوع', type), field('سنوات الخبرة المطلوبة', exp), field('المؤهل', edu)),
      field('التخصصات المناسبة', majors), field('الوصف', desc), field('المهام والمتطلبات', reqs), field('المهارات المطلوبة', skills, 'تدخل في درجة المطابقة'),
      field('متطلبات أساسية', must, 'تظهر للمتقدم بوضوح، وتنعرض عندكم لحالها جنب كل متقدم. ما يُرفض أحد تلقائيًا.'), h('div', { class: 'grid2' }, field('شهادات مفضلة', certs), field('المزايا', perks)),
      h('div', { class: 'grid2' }, field('الراتب', sal), field('آخر موعد للتقديم', cl, 'اختياري')),
      h('p', { class: 'note', text: 'الجهة مسؤولة عن صحة إعلانها وكل إجراءات التوظيف. أي إعلان فيه رسوم على المتقدم يُحذف.' })], foot);
  }
  async function savePost(id, v, status) {
    const isNew = !id; id = id || 'j' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    if (isNew) await F.put(`jobs/jobOrg/${id}`, O.id, 'o');
    const mod = O.mod[id] || {};
    const goLive = status === 'live';
    const final = goLive && CFG.review && !mod.ok ? 'pending' : status;
    const rec = Object.assign({}, v, { status: final, up: F.NOW, at: (O.posts[id] && O.posts[id].at) || F.NOW });
    await F.put(`jobs/od/${O.id}/posts/${id}`, rec, 'o');
    if (final === 'live') {
      const pub = Object.assign(pickPub(v), { org: O.id, on: O.org.name, at: (S.jobs[id] && S.jobs[id].at) || F.NOW, up: F.NOW });
      await F.put(`jobs/pub/${id}`, pub, 'o'); S.jobs[id] = Object.assign({}, pub, { at: Date.now() });
    } else { await F.del(`jobs/pub/${id}`, 'o').catch(() => {}); delete S.jobs[id]; }
    O.posts[id] = Object.assign({}, rec, { up: Date.now(), at: (O.posts[id] && O.posts[id].at) || Date.now() });
    audit('post-' + final, { j: id });
    toast(final === 'pending' ? 'انرسلت للمراجعة. تنشر أول ما توافق الإدارة.' : final === 'live' ? 'انشرت الوظيفة.' : final === 'closed' ? 'انقفلت الوظيفة.' : 'انحفظت.');
  }
  const pickPub = v => { const r = {}; ['title', 'city', 'type', 'exp', 'edu', 'major', 'skills', 'must', 'certs', 'reqs', 'perks', 'salary', 'desc', 'closes'].forEach(k => { const x = v[k]; if (x !== '' && x != null && !(Array.isArray(x) && !x.length) && x !== 0 || k === 'exp') r[k] = x; }); return r; };

  /* applicants */
  const scoreCls = s => s >= 70 ? 'hi' : s >= 45 ? 'mid' : 'lo';
  function drawApplicants(j) {
    const p = O.posts[j], A = Object.entries(O.apps[j] || {}).map(([uid, a]) => Object.assign({ uid }, a)), ai = O.ai[j] || {};
    let L = A.filter(a => O.fil === 'all' || a.st === O.fil);
    L.sort((a, b) => O.sort === 'score' && O.org.ai ? ((ai[b.uid] || {}).score || -1) - ((ai[a.uid] || {}).score || -1) || (b.at || 0) - (a.at || 0) : (b.at || 0) - (a.at || 0));
    const segBtn = (k, t) => h('button', { type: 'button', 'aria-pressed': String(O.fil === k), onclick: () => { O.fil = k; drawApplicants(j); }, text: `${t} ${fmt.format(k === 'all' ? A.length : A.filter(a => a.st === k).length)}` });
    fill($('orgView'),
      h('div', { class: 'orgtop' }, h('button', { type: 'button', class: 'btn ghost sm', onclick: () => { O.cur = ''; O.fil = 'all'; drawOrg(); }, text: '→ وظائفكم' }), h('h1', { text: p.title }),
        O.org.ai && A.length ? h('button', { type: 'button', class: 'btn', id: 'aiAll', onclick: () => analyzeAll(j), text: 'حلّل السير' }) : null),
      h('p', { class: 'state', id: 'ostate', role: 'status' }),
      O.org.ai ? h('p', { class: 'note', text: 'درجة المطابقة تساعدكم ترتّبون، وما ترفض أحد. التحليل يصير في متصفحكم، والسيرة ما تطلع لأي خدمة خارجية. الدرجة ما تعتمد على العمر ولا الجنسية.' }) : null,
      h('div', { class: 'row', style: 'margin:10px 0' }, h('div', { class: 'seg', role: 'group', 'aria-label': 'تصفية حسب الحالة' }, segBtn('all', 'الكل'), segBtn('new', 'جديد'), segBtn('review', 'مراجعة'), segBtn('short', 'مختصرة'), segBtn('accepted', 'مقبول'), segBtn('rejected', 'مستبعد')),
        O.org.ai ? h('select', { class: 'inp', style: 'width:auto;min-height:38px', onchange: e => { O.sort = e.target.value; drawApplicants(j); } }, h('option', { value: 'score', text: 'الأعلى مطابقة', selected: O.sort === 'score' }), h('option', { value: 'new', text: 'الأحدث', selected: O.sort === 'new' })) : null,
        h('span', { style: 'flex:1' }), A.length ? h('button', { type: 'button', class: 'btn ghost sm', onclick: () => exportCsv(j), text: 'تنزيل CSV' }) : null),
      h('div', { class: 'list' }, L.length ? L.map(a => { const r = ai[a.uid], P = a.p || {};
        return h('div', { class: 'job', role: 'button', tabindex: '0', onclick: () => applicant(j, a.uid), onkeydown: e => { if (e.key === 'Enter') applicant(j, a.uid); } },
          h('div', { class: 'mono', text: (P.name || '؟').charAt(0) }),
          h('div', null, h('h3', { text: P.name || 'متقدم' }), h('div', { class: 'org', text: [P.major, P.edu, P.expYears ? `${fmt.format(P.expYears)} سنة` : 'بدون خبرة', P.city].filter(Boolean).join(' · ') }),
            h('div', { class: 'meta' }, h('span', { class: 'tag ' + (a.st === 'accepted' ? 'ok' : a.st === 'rejected' ? 'bad' : a.st === 'new' ? 'acc' : ''), text: ST[a.st] || a.st }), a.cv ? h('span', { class: 'tag', text: 'سيرة مرفقة' }) : null,
              r && r.must && r.must.length ? h('span', { class: 'tag ' + (r.mustOk ? 'ok' : 'pin'), text: r.mustOk ? 'يحقق الأساسيات' : `${fmt.format(r.must.filter(x => !x.ok).length)} من الأساسيات ناقصة` }) : null)),
          h('div', { class: 'side' }, r ? h('span', { class: 'score ' + scoreCls(r.score), text: r.score + '%' }) : O.org.ai ? h('span', { text: 'ما تحلّل' }) : null, h('span', { text: ago(a.at) })));
      }) : h('div', { class: 'empty' }, h('b', { text: A.length ? 'ما فيه متقدمين بهالحالة' : 'ما فيه متقدمين للحين' }))));
  }
  async function cvOf(uid) { const c = await F.read(`jobs/cvs/${uid}`, 'o'); if (!c || !c.d) return null; const bin = atob(c.d), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); return new File([u8], c.n || 'cv', { type: c.ty || '' }); }
  async function analyzeOne(j, uid) {
    const a = O.apps[j][uid], P = a.p || {};
    let text = '', via = 'profile';
    if (a.cv) { const f = await cvOf(uid).catch(() => null); if (f) { const r = await window.ZJobsCV.extract(f, ostate); text = r.text; via = r.via; } }
    if (!text) text = [P.about, list(P.skills).join(' '), list(P.certs).join(' '), P.major, P.edu, list(P.langs).join(' ')].join('\n');
    const res = window.ZJobsCV.score(O.posts[j], text, P, CFG.weights);
    res.via = via; res.matched = res.matched.slice(0, 20); res.must = res.must.slice(0, 12);
    await F.put(`jobs/od/${O.id}/ai/${j}/${uid}`, res, 'o');
    (O.ai[j] = O.ai[j] || {})[uid] = res; return res;
  }
  async function analyzeAll(j) {
    const b = $('aiAll'); if (b) b.disabled = true;
    const ids = Object.keys(O.apps[j] || {}); let n = 0, bad = 0;
    for (const uid of ids) { n++; ostate(`نحلّل ${fmt.format(n)} من ${fmt.format(ids.length)}…`); try { await analyzeOne(j, uid); } catch (e) { bad++; } }
    audit('ai-batch', { j }); ostate(bad ? `خلص التحليل، وما قدرنا نقرأ ${fmt.format(bad)} سيرة. راجعها بنفسك.` : 'خلص التحليل.'); drawApplicants(j);
  }
  function whyBlock(r) {
    const L = window.ZJobsCV ? window.ZJobsCV.LBL : {};
    return h('div', { class: 'why' },
      h('div', { class: 'row' }, h('span', { class: 'score ' + scoreCls(r.score), style: 'font-size:1.2rem;padding:4px 12px', text: r.score + '%' }), h('span', { class: 'muted', text: r.summary || '' })),
      r.parts.map(x => h('div', { class: 'r' }, h('span', { text: L[x.k] || x.k }), h('div', { class: 'bar' }, h('i', { style: `width:${x.w ? Math.round(x.got / x.w * 100) : 0}%` })), h('b', { text: `${x.got}/${x.w}` }))),
      r.must && r.must.length ? h('div', { class: 'must' }, h('h4', { text: 'المتطلبات الأساسية (تنعرض لحالها)' }), r.must.map(x => h('div', null, h('b', { text: (x.ok ? '✓ ' : '✗ ') + x.m }), x.ev ? h('div', { class: 'ev', text: x.ev }) : null))) : null,
      r.matched.length ? sec('مهارات مطابقة', r.matched.map(x => h('div', null, h('b', { text: x.s }), h('div', { class: 'ev', text: x.ev })))) : null,
      r.missing.length ? sec('مهارات ما لقيناها', h('div', { class: 'chips' }, r.missing.map(s => h('span', { class: 'tag', text: s })))) : null,
      r.strengths.length ? sec('نقاط قوة', ul(r.strengths)) : null,
      h('p', { class: 'note', text: (r.note ? r.note + '. ' : '') + `قرأنا ${r.via === 'ocr' ? 'السيرة كصورة (OCR)، وممكن تفوتنا كلمات' : r.via === 'profile' ? 'الملف الشخصي بس (ما فيه سيرة)' : 'نص السيرة'}. الدرجة للترتيب فقط، والقرار لكم.` }));
  }
  async function applicant(j, uid) {
    const a = O.apps[j][uid], P = a.p || {}, r = (O.ai[j] || {})[uid], note = ((O.notes[j] || {})[uid]) || '';
    if (a.st === 'new') setStatus(j, uid, 'review', true).catch(() => {});
    const stSel = h('select', { class: 'inp', style: 'width:auto' }, Object.entries(ST).map(([k, v]) => h('option', { value: k, text: v }))); stSel.value = a.st === 'new' ? 'review' : a.st;
    const nt = h('textarea', { class: 'inp', rows: '2', maxlength: '1000', placeholder: 'ملاحظة داخلية، ما يشوفها المتقدم' }); nt.value = note;
    const aiBox = h('div', null, r ? whyBlock(r) : null);
    const runAi = O.org.ai ? h('button', { type: 'button', class: 'btn ghost sm', text: r ? 'أعد التحليل' : 'حلّل السيرة', onclick: async () => { runAi.disabled = true; try { const x = await analyzeOne(j, uid); fill(aiBox, whyBlock(x)); audit('ai', { j, u: uid }); } catch (e) { toast('ما قدرنا نقرأ السيرة.'); } runAi.disabled = false; } }) : null;
    const cvBtn = a.cv ? h('button', { type: 'button', class: 'btn ghost sm', text: 'افتح السيرة', onclick: async () => { try { const f = await cvOf(uid); if (!f) return toast('ما لقينا السيرة.'); const u = URL.createObjectURL(f); const x = h('a', { href: u, download: f.name, target: '_blank', rel: 'noopener' }); document.body.appendChild(x); x.click(); x.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4); audit('cv', { j, u: uid }); } catch (e) { toast('ما قدرنا نفتح السيرة.'); } } }) : null;
    const saveB = h('button', { type: 'button', class: 'btn', text: 'احفظ', onclick: async () => {
      saveB.disabled = true;
      try { if (stSel.value !== O.apps[j][uid].st) await setStatus(j, uid, stSel.value); if (nt.value.trim() !== note) { await F.put(`jobs/od/${O.id}/notes/${j}/${uid}`, nt.value.trim() || null, 'o'); (O.notes[j] = O.notes[j] || {})[uid] = nt.value.trim(); } d.close(); drawApplicants(j); toast('انحفظ.'); }
      catch (e) { saveB.disabled = false; toast('ما انحفظ.'); } } });
    const d = sheet(P.name || 'متقدم', [
      h('div', { class: 'kv' }, [['التخصص', P.major], ['المؤهل', P.edu], ['الجامعة', P.uni], ['الجنسية', P.nat], ['العمر', P.age], ['الخبرة', P.expYears ? `${fmt.format(P.expYears)} سنة` : 'بدون'], ['المدينة', P.city], ['قدّم', ago(a.at)]].filter(x => x[1]).map(([k, v]) => h('div', null, h('small', { text: k }), h('b', { text: v })))),
      h('div', { class: 'kv' }, P.email ? h('div', null, h('small', { text: 'الإيميل' }), h('a', { class: 'en', href: 'mailto:' + P.email, text: P.email })) : null, P.phone ? h('div', null, h('small', { text: 'الجوال' }), h('a', { class: 'en', href: 'tel:' + P.phone, text: P.phone })) : null, P.links ? h('div', null, h('small', { text: 'روابط' }), h('span', { class: 'en', text: P.links })) : null),
      list(P.skills).length ? sec('المهارات', h('div', { class: 'chips' }, list(P.skills).map(s => h('span', { class: 'tag', text: s })))) : null,
      list(P.certs).length ? sec('الشهادات والدورات', ul(list(P.certs))) : null,
      P.about ? sec('نبذة', paras(P.about)) : null,
      h('div', { class: 'row' }, cvBtn, runAi),
      aiBox,
      field('ملاحظة', nt)], [h('label', { class: 'f', style: 'grid-auto-flow:column;align-items:center' }, h('span', { text: 'الحالة' }), stSel), h('span', { class: 'sp' }), saveB]);
  }
  async function setStatus(j, uid, st, quiet) {
    await F.patch(`jobs/apps/${j}/${uid}`, { st, su: F.NOW }, 'o');
    O.apps[j][uid].st = st;
    if (!quiet || st !== 'review') audit('status', { j, u: uid, s: st });
    const m = { review: 'طلبك قيد المراجعة.', short: 'مبروك، طلبك في القائمة المختصرة. انتظر تواصل الجهة.', accepted: 'مبروك! الجهة قبلت طلبك، وبتتواصل معك.', rejected: 'شكرًا لتقديمك. الجهة اختارت متقدمين آخرين هالمرة.' }[st];
    if (m) await F.push(`jobs/note/${uid}`, { j, jt: O.posts[j].title, st, m, t: F.NOW }, 'o').catch(() => {});
  }
  function exportCsv(j) {
    const A = Object.entries(O.apps[j] || {}), ai = O.ai[j] || {};
    const esc = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    const rows = [['الاسم', 'الإيميل', 'الجوال', 'الجنسية', 'العمر', 'التخصص', 'المؤهل', 'الخبرة', 'المدينة', 'المهارات', 'الحالة', 'المطابقة', 'الأساسيات', 'تاريخ التقديم']].concat(A.map(([u, a]) => { const P = a.p || {}, r = ai[u]; return [P.name, P.email, P.phone, P.nat, P.age, P.major, P.edu, P.expYears, P.city, list(P.skills).join('، '), ST[a.st], r ? r.score : '', r ? (r.mustOk ? 'تحقق' : 'ناقص') : '', a.at ? new Date(a.at).toISOString().slice(0, 10) : '']; }));
    const blob = new Blob(['\ufeff' + rows.map(r => r.map(esc).join(',')).join('\n')], { type: 'text/csv;charset=utf-8' });
    const u = URL.createObjectURL(blob), x = h('a', { href: u, download: (O.posts[j].title || 'applicants') + '.csv' }); document.body.appendChild(x); x.click(); x.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4); audit('export', { j });
  }

  window.__ZJ = { S, O, boot };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
