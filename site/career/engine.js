/* «مساري المهني» — the shared engine for the college career pages (career-bus.html, career-soc.html).
   Each page loads its own config (window.CBC: storage keys, database node, texts, finder questions) and its
   content (window.CBD). The admin page can change the content from study/siteFlags/<CBC.node>
   (read without a key); that copy is cached in this browser so the page opens with it at once.
   Everything the student does (picks, ratings, answers, CV, achievements) stays in this browser under KEY;
   only counters (visits, seconds per world, quiz attempts and best score, per-question right/wrong) go to the
   platform database, and only for a registered student. */
(() => {
'use strict';
const D0 = window.CBD, CF = window.CBC; if (!D0 || !CF) return;
const DB = 'https://footba-2993c-default-rtdb.firebaseio.com/study';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* Latin runs inside Arabic keep their own direction (CMA, Excel, P/E) */
const bd = s => String(s == null ? '' : s).split(/([A-Za-z][A-Za-z0-9+#.\/&\- ]*[A-Za-z0-9+#]|[A-Za-z])/).map((x, i) => i % 2 ? `<span dir="ltr">${esc(x)}</span>` : esc(x)).join('');
const fmt = n => Math.round(n).toLocaleString('en-US');
const fmt2 = n => (Math.round(n * 100) / 100).toLocaleString('en-US');
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const LV = { f: 'تأسيسي', a: 'متوسط', p: 'متقدم', e: 'خبير' }, ORDER = { f: 0, a: 1, p: 2, e: 3 };
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
/* links: https only, or a page of the platform itself */
const safeUrl = u => typeof u === 'string' && (/^https:\/\/[^\s"'<>\\]+$/.test(u) || /^[a-z0-9-]+\.html(#[A-Za-z0-9=&_-]*)?$/.test(u)) ? u : '';
const extA = u => /^https:/.test(u) ? ' target="_blank" rel="noopener noreferrer"' : '';
const norm = s => String(s || '').toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const toast = t => { let el = $('#toast'); if (!el) { el = document.createElement('div'); el.id = 'toast'; el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); } el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2200); };

/* ---------- icons */
const IP = {
  brief: '<path class="f" d="M3.5 12.5h17v5.5a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5z"/><rect x="3.5" y="7" width="17" height="12.5" rx="1.5"/><path d="M9 7V5.6c0-.9.7-1.6 1.6-1.6h2.8c.9 0 1.6.7 1.6 1.6V7M3.5 12.5h17M11 12.5v2h2v-2"/>',
  chart: '<path class="f" d="M5 20v-5h3v5zM10.5 20v-8.5h3V20zM16 20V8h3v12z"/><path d="M3.5 20.5h17M5 20v-5h3v5M10.5 20v-8.5h3V20M16 20V8h3v12"/><path d="m4.5 10.5 5-4 3.5 2.5 6-5"/>',
  mega: '<path class="f" d="M13 5 7 9H5a1 1 0 0 0-1 1v4a1 1 0 0 0 1 1h2l6 4z"/><path d="M13 5 7 9H5a1 1 0 0 0-1 1v4a1 1 0 0 0 1 1h2l6 4zM7.5 15l1.2 4.5"/><path d="M16.3 9.2a4 4 0 0 1 0 5.6M18.8 6.8a7.4 7.4 0 0 1 0 10.4"/>',
  shield: '<path class="f" d="M12 3.2 4.8 6v5.6c0 4.4 3 8 7.2 9.2 4.2-1.2 7.2-4.8 7.2-9.2V6z"/><path d="M12 3.2 4.8 6v5.6c0 4.4 3 8 7.2 9.2 4.2-1.2 7.2-4.8 7.2-9.2V6z"/><path d="m9 12.2 2.1 2.1 4-4.1"/>',
  calc: '<rect class="f" x="7.5" y="5.5" width="9" height="4" rx=".6"/><rect x="5" y="3" width="14" height="18" rx="2"/><rect x="7.5" y="5.5" width="9" height="4" rx=".6"/><path d="M8.5 13h1M11.5 13h1M14.5 13h1M8.5 16.5h1M11.5 16.5h1M14.5 16.5h1"/>',
  bank: '<path class="f" d="M3.5 9.5 12 4.2l8.5 5.3z"/><path d="M3.5 9.5 12 4.2l8.5 5.3zM5.5 10.5v6.5M9.5 10.5v6.5M14.5 10.5v6.5M18.5 10.5v6.5M3.5 17.5h17M2.5 20.5h19"/>',
  trend: '<path class="f" d="M4 20v-3.5l5-5 3.5 3L19 8v12z"/><path d="M3.5 20.5h17"/><path d="m4.5 16 5-5 3.5 3L19 7.5"/><path d="M15 7.5h4v4"/>',
  flag: '<path class="f" d="M5.5 4.5h11l-2 3.8 2 3.7h-11z"/><path d="M5.5 21V4.5h11l-2 3.8 2 3.7h-11"/>',
  gear: '<circle class="f" cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"/>',
  people: '<circle class="f" cx="9" cy="8.5" r="3"/><circle cx="9" cy="8.5" r="3"/><path d="M3.5 19.5a5.5 5.5 0 0 1 11 0"/><path d="M15.5 6a2.6 2.6 0 0 1 0 5.2M17 14.2a4.6 4.6 0 0 1 3.5 4.6"/>',
  rocket: '<path class="f" d="M14 4.5c2-2 5-2 5.5-1.5s.5 3.5-1.5 5.5L13 13.5 10.5 11z"/><path d="M10.5 11 14 4.5c2-2 5-2 5.5-1.5s.5 3.5-1.5 5.5L13 13.5z"/><path d="M10.5 11 7 10.5 4.5 13l4 .5M13 13.5l.5 3.5-2.5 2.5-.5-4M5 19l2.5-2.5"/>',
  compass: '<path class="f" d="m15.5 8.5-2 5-5 2 2-5z"/><circle cx="12" cy="12" r="8.5"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  book: '<path class="f" d="M12 6v14c-1.6-1.2-4-1.8-7.5-1.8V4.2C8 4.2 10.4 4.8 12 6z"/><path d="M12 6v14M12 6c-1.6-1.2-4-1.8-7.5-1.8v14c3.5 0 5.9.6 7.5 1.8 1.6-1.2 4-1.8 7.5-1.8v-14C16 4.2 13.6 4.8 12 6z"/>',
  scale: '<path class="f" d="M2.8 13.5h4.4a2.2 2.2 0 0 1-4.4 0zM16.8 13.5h4.4a2.2 2.2 0 0 1-4.4 0z"/><path d="M12 4v16M7 20.5h10M5 7.5h14M5 7.5l-2.2 6h4.4zM19 7.5l-2.2 6h4.4z"/>',
  db: '<ellipse class="f" cx="12" cy="6" rx="7" ry="2.7"/><ellipse cx="12" cy="6" rx="7" ry="2.7"/><path d="M5 6v12c0 1.5 3.1 2.7 7 2.7s7-1.2 7-2.7V6M5 12c0 1.5 3.1 2.7 7 2.7s7-1.2 7-2.7"/>',
  target: '<circle class="f" cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><path d="M12 12h.01"/>',
  star: '<path class="f" d="m12 3.6 2.5 5.1 5.6.8-4 3.9.9 5.6-5-2.6-5 2.6.9-5.6-4-3.9 5.6-.8z"/><path d="m12 3.6 2.5 5.1 5.6.8-4 3.9.9 5.6-5-2.6-5 2.6.9-5.6-4-3.9 5.6-.8z"/>',
  pen: '<path class="f" d="M14.5 5.5l4 4L8 20H4v-4z"/><path d="M14.5 5.5l4 4L8 20H4v-4zM12.5 7.5l4 4M4 20l4-4"/>',
  search: '<circle class="f" cx="10.5" cy="10.5" r="6"/><circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/>',
  file: '<path class="f" d="M14 3.5V8h4.5z"/><path d="M14 3.5H7A1.5 1.5 0 0 0 5.5 5v14A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5V8zM14 3.5V8h4.5M9 12.5h6M9 16h4"/>',
  check: '<circle class="f" cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="8.5"/><path d="m8.3 12.2 2.5 2.5 4.9-5"/>',
  hand: '<path d="M3 13.5h2.5v6H3zM5.5 14.5l3.8-1.6c.7-.3 1.5-.3 2.2 0l2.8 1.1a1.4 1.4 0 0 1-1 2.6H10.5M5.5 18.5H14l5.2-3.4a1.5 1.5 0 0 0-1.6-2.5l-3.8 2"/><circle class="f" cx="15.5" cy="6.5" r="3"/><circle cx="15.5" cy="6.5" r="3"/>',
  pie: '<path class="f" d="M13 3v8h8a8 8 0 0 0-8-8z"/><path d="M13 3v8h8a8 8 0 0 0-8-8zM10.5 5.2A8 8 0 1 0 18.8 13.5H10.5z"/>',
  globe: '<circle class="f" cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.3 2.4 3.4 5.3 3.4 8.5s-1.1 6.1-3.4 8.5c-2.3-2.4-3.4-5.3-3.4-8.5s1.1-6.1 3.4-8.5z"/>',
  user: '<circle class="f" cx="12" cy="8" r="4"/><circle cx="12" cy="8" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>',
  umb: '<path class="f" d="M3 12a9 9 0 0 1 18 0z"/><path d="M3 12a9 9 0 0 1 18 0zM12 12v6.5a2 2 0 0 1-4 0M12 3v.5"/>',
  brain: '<path class="f" d="M12 5.5c-1-1.6-3.6-1.8-4.8-.3-1.6-.2-3 1.3-2.6 3-1.5.8-1.6 3.2-.2 4.1-.6 1.7.6 3.6 2.4 3.6.6 1.6 2.6 2.3 4 1.4z"/><path d="M12 5.5c-1-1.6-3.6-1.8-4.8-.3-1.6-.2-3 1.3-2.6 3-1.5.8-1.6 3.2-.2 4.1-.6 1.7.6 3.6 2.4 3.6.6 1.6 2.6 2.3 4 1.4V5.5zM12 5.5c1-1.6 3.6-1.8 4.8-.3 1.6-.2 3 1.3 2.6 3 1.5.8 1.6 3.2.2 4.1.6 1.7-.6 3.6-2.4 3.6-.6 1.6-2.6 2.3-4 1.4"/><path d="M8.5 9.5c1 .2 1.7 1 1.7 2M15.5 9.5c-1 .2-1.7 1-1.7 2M9 15c.8-.6 1.8-.6 2.6 0"/>',
  city: '<path class="f" d="M4 20.5V9l5-2.5v14zM14 20.5V5h6v15.5z"/><path d="M2.5 20.5h19M4 20.5V9l5-2.5v14M9 20.5V11h5v9.5M14 20.5V5h6v15.5M16 8h2M16 11h2M16 14h2M6 11h1M6 14h1M11 14h1"/>',
  hands: '<circle class="f" cx="7.5" cy="6.5" r="2.5"/><circle class="f" cx="16.5" cy="6.5" r="2.5"/><circle cx="7.5" cy="6.5" r="2.5"/><circle cx="16.5" cy="6.5" r="2.5"/><path d="M3.5 19v-3.5A4 4 0 0 1 7.5 11.5c1.5 0 2.8.8 3.5 2l1 1.5 1-1.5c.7-1.2 2-2 3.5-2a4 4 0 0 1 4 4V19"/><path d="M9.5 16.5 12 19l2.5-2.5"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'
};
const ic = k => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IP[k] || IP.star}</svg>`;

/* ---------- the seven themes: shape of the career map, order of the sections, orb colour, icon */
const SEC = { discover: 'اكتشف مجالك', map: 'المسارات الوظيفية', certs: 'الشهادات المهنية', skills: 'المهارات المطلوبة', quiz: 'اختبر نفسك', sim: 'المحاكاة العملية', cv: 'جهّز سيرتك الذاتية', interview: 'استعد للمقابلات', opps: 'الفرص الوظيفية', gallery: 'معرض الإنجازات' };
const TH = {
  ba: { map: 'pyramid', icon: 'brief', orb: '#1D3FAF', order: ['discover', 'map', 'sim', 'skills', 'certs', 'quiz', 'cv', 'interview', 'opps', 'gallery'] },
  eco: { map: 'axis', icon: 'chart', orb: '#0B8A66', order: ['discover', 'sim', 'map', 'skills', 'quiz', 'certs', 'cv', 'interview', 'opps', 'gallery'] },
  mkt: { map: 'board', icon: 'mega', orb: '#E0306F', order: ['sim', 'gallery', 'discover', 'map', 'skills', 'certs', 'quiz', 'cv', 'interview', 'opps'] },
  ins: { map: 'rings', icon: 'shield', orb: '#0F7F86', order: ['sim', 'discover', 'map', 'skills', 'quiz', 'certs', 'interview', 'cv', 'opps', 'gallery'] },
  acc: { map: 'ledger', icon: 'calc', orb: '#24467F', order: ['discover', 'certs', 'sim', 'map', 'skills', 'quiz', 'cv', 'interview', 'opps', 'gallery'] },
  bnk: { map: 'pillars', icon: 'bank', orb: '#8C6B2A', order: ['discover', 'sim', 'map', 'certs', 'skills', 'quiz', 'interview', 'cv', 'opps', 'gallery'] },
  fin: { map: 'stairs', icon: 'trend', orb: '#0A7F5A', order: ['sim', 'map', 'discover', 'certs', 'skills', 'quiz', 'interview', 'cv', 'opps', 'gallery'] },
  psy: { map: 'neural', icon: 'brain', orb: '#5B34A6', order: ['discover', 'sim', 'map', 'skills', 'certs', 'quiz', 'interview', 'cv', 'opps', 'gallery'] },
  soc: { map: 'city', icon: 'city', orb: '#0E7A5A', order: ['sim', 'discover', 'map', 'skills', 'quiz', 'certs', 'cv', 'interview', 'opps', 'gallery'] },
  sw: { map: 'path', icon: 'hands', orb: '#0B8A8A', order: ['discover', 'map', 'sim', 'gallery', 'skills', 'certs', 'quiz', 'interview', 'cv', 'opps'] }
};
const PRINT = { psy: '#4B2A8C', soc: '#0E7A5A', sw: '#0B8A8A', ba: '#1D3FAF', eco: '#0B8A66', mkt: '#7B2FF7', ins: '#0F2A4D', acc: '#0A1F44', bnk: '#0C1B3F', fin: '#0A7F5A' };
const TRACK_CH = CF.track || {};

/* ---------- the student's state (this browser only) */
const KEY = CF.key;
const S0 = () => ({ major: '', target: null, rate: {}, quiz: {}, sim: {}, cv: {}, iv: {}, ach: [], own: [], calc: [], cmp: [], plan: [], req: {}, prof: 0 });
let S = S0();
try { S = Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}') || {}); } catch (e) {}
try { const o = JSON.parse(localStorage.getItem(CF.legacy || '-') || 'null'); if (o && !S._m1) { ['own', 'calc', 'cmp'].forEach(k => { if (Array.isArray(o[k])) S[k] = [...new Set([...(S[k] || []), ...o[k]])]; }); S._m1 = 1; } } catch (e) {}
['rate', 'quiz', 'sim', 'cv', 'iv', 'req'].forEach(k => { if (!S[k] || typeof S[k] !== 'object' || Array.isArray(S[k])) S[k] = {}; });
['ach', 'own', 'calc', 'cmp', 'plan'].forEach(k => { if (!Array.isArray(S[k])) S[k] = []; });
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
let USER = null; try { USER = JSON.parse(localStorage.getItem('study-user-v1') || 'null'); } catch (e) {}
const UID = USER && /^[A-Za-z0-9_-]{22}$/.test(USER.id || '') && !USER.banned ? USER.id : '';
const UNAME = USER && typeof USER.name === 'string' ? USER.name.trim().slice(0, 30) : '';
if (!S.major) { try { const m = localStorage.getItem('study-major-v2'); if (D0.worlds.some(w => w.id === m)) S.major = m; } catch (e) {} }

/* ---------- admin layer: study/siteFlags/careerBus, merged over the defaults */
const CFGK = CF.key + '-cfg';
let CFG = null; try { CFG = JSON.parse(localStorage.getItem(CFGK) || 'null'); } catch (e) {}
const WKEYS = ['ar', 'en', 'world', 'motto', 'intro', 'fields', 'ladder', 'jobs', 'quiz', 'sim', 'cv', 'interview', 'opps', 'certs', 'steps', 'spec', 'warn', 'license'];
const arr = v => Array.isArray(v) ? v : [];
const str = (v, n) => typeof v === 'string' ? v.slice(0, n || 400) : '';
function mergeWorld(base, o) {
  const w = JSON.parse(JSON.stringify(base));
  if (o && typeof o === 'object') {
    const p = o.patch && typeof o.patch === 'object' ? o.patch : {};
    WKEYS.forEach(k => { if (p[k] !== undefined && p[k] !== null) w[k] = p[k]; });
    w.hide = !!o.hide; w.order = typeof o.order === 'number' ? o.order : null;
    w.sec = o.sec && typeof o.sec === 'object' ? o.sec : {};
  }
  w.fields = arr(w.fields); w.ladder = arr(w.ladder).slice(0, 4); w.jobs = arr(w.jobs); w.quiz = arr(w.quiz); w.interview = arr(w.interview); w.opps = arr(w.opps); w.certs = arr(w.certs); w.steps = arr(w.steps); w.spec = arr(w.spec);
  w.cv = w.cv && typeof w.cv === 'object' ? w.cv : {}; w.sec = w.sec || {};
  return w;
}
let M = null;   // the model the page draws from
function build() {
  const cfg = CFG && typeof CFG === 'object' ? CFG : {};
  const co = cfg.certs && typeof cfg.certs === 'object' ? cfg.certs : {};
  const certs = D0.certs.map(c => {
    const o = co[c.id] && typeof co[c.id] === 'object' ? co[c.id] : {}, x = Object.assign({}, c);
    ['name', 'priceNote', 'valid', 'pre', 'note', 'code', 'org'].forEach(k => { if (typeof o[k] === 'string' && o[k].trim()) x[k] = o[k].slice(0, 300); });
    if (typeof o.usd === 'number' && o.usd >= 0) x.usd = o.usd; if (o.usd === null) x.usd = null;
    if (o.hadaf === true || o.hadaf === false || o.hadaf === null || (typeof o.hadaf === 'number' && o.hadaf >= 0)) x.hadaf = o.hadaf || (o.hadaf === 0 ? null : o.hadaf);
    if (typeof o.level === 'string' && LV[o.level]) x.level = o.level;
    x.hide = !!o.hide; return x;
  }).filter(c => !c.hide);
  const C = Object.fromEntries(certs.map(c => [c.id, c]));
  const wo = cfg.worlds && typeof cfg.worlds === 'object' ? cfg.worlds : {};
  let worlds = D0.worlds.map(w => mergeWorld(w, wo[w.id]));
  arr(cfg.extra).forEach(x => {   // a major the admin added: built on one of the seven themes
    if (!x || !/^[a-z][a-z0-9]{1,9}$/.test(x.id || '') || worlds.some(w => w.id === x.id) || !TH[x.theme]) return;
    const base = D0.worlds.find(w => w.id === x.theme);
    const w = mergeWorld(base, { patch: Object.assign({ jobs: [], quiz: [], interview: [], opps: [], fields: [], ladder: [], certs: [] }, x.patch || {}), hide: x.hide, order: x.order, sec: x.sec });
    w.id = x.id; w.theme = x.theme; w.extra = true; if (!w.ar) w.ar = str(x.ar, 60) || x.id; worlds.push(w);
  });
  worlds.forEach((w, i) => { w.theme = TH[w.theme] ? w.theme : (TH[w.id] ? w.id : 'ba'); w.certs = w.certs.filter(id => C[id]); w.jobs.forEach(j => { j.certs = arr(j.certs).filter(id => C[id]); j.tech = arr(j.tech); j.soft = arr(j.soft); }); w._i = i; });
  worlds = worlds.filter(w => !w.hide).sort((a, b) => (a.order ?? a._i) - (b.order ?? b._i));
  const home = cfg.home && typeof cfg.home === 'object' ? cfg.home : {};
  M = { certs, C, worlds, W: Object.fromEntries(worlds.map(w => [w.id, w])), home };
}
build();
const sar = c => c.usd != null ? c.usd * D0.rate : null;

/* ---------- world art: one drawing per theme (hero and cards) */
const ART = {
  ba: () => `<svg viewBox="0 0 400 340" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <g fill="none" stroke="var(--w-line)" stroke-width="1">${Array.from({ length: 11 }, (_, i) => `<path d="M${i * 40} 0V340"/>`).join('')}</g>
    <g fill="var(--w-surface)" stroke="var(--w-a)" stroke-width="1.4">
      <rect x="40" y="150" width="62" height="160"/><rect x="112" y="90" width="74" height="220"/><rect x="196" y="40" width="70" height="270"/><rect x="276" y="120" width="70" height="190"/></g>
    <g fill="var(--w-a)" opacity=".18">${[0, 1, 2, 3, 4, 5, 6, 7].map(r => [0, 1, 2].map(c => `<rect x="${206 + c * 20}" y="${60 + r * 30}" width="10" height="16"/>`).join('')).join('')}</g>
    <path class="draw" style="--len:520" d="M20 300 L120 250 L200 210 L270 140 L360 60" fill="none" stroke="var(--w-b)" stroke-width="4" stroke-linecap="round"/>
    <circle cx="360" cy="60" r="9" fill="var(--w-b)"/><path d="M0 310H400" stroke="var(--w-c)" stroke-width="3"/>
    <circle cx="231" cy="20" r="14" fill="none" stroke="var(--w-b)" stroke-width="2" class="float"/></svg>`,
  eco: () => `<svg viewBox="0 0 400 340" aria-hidden="true">
    <g stroke="var(--w-line)">${Array.from({ length: 7 }, (_, i) => `<path d="M30 ${40 + i * 42}H390"/>`).join('')}</g>
    <path d="M30 20V300H390" fill="none" stroke="var(--w-b)" stroke-width="2"/>
    ${[[60, 210, 250], [95, 190, 230], [130, 200, 160], [165, 150, 185], [200, 160, 120], [235, 110, 150], [270, 120, 90], [305, 80, 110], [340, 70, 50]].map(([x, o, c]) => `<path d="M${x} ${Math.min(o, c) - 14}V${Math.max(o, c) + 14}" stroke="var(--w-c)"/><rect x="${x - 8}" y="${Math.min(o, c)}" width="16" height="${Math.abs(o - c)}" fill="${c < o ? 'var(--w-a)' : 'var(--w-surface)'}" stroke="var(--w-a)"/>`).join('')}
    <path class="draw" style="--len:600" d="M30 260 C 100 240, 130 200, 180 190 S 280 120, 390 60" fill="none" stroke="var(--w-b)" stroke-width="3" stroke-dasharray="0"/>
    <circle cx="390" cy="60" r="6" fill="var(--w-a)" class="float"/></svg>`,
  mkt: () => `<svg viewBox="0 0 400 340" aria-hidden="true">
    <circle cx="140" cy="150" r="110" fill="var(--w-a)" opacity=".9" class="float"/>
    <circle cx="270" cy="120" r="78" fill="var(--w-c)" opacity=".85" class="float2"/>
    <rect x="200" y="190" width="150" height="110" rx="22" fill="var(--w-b)" transform="rotate(-8 275 245)"/>
    <path d="M90 160l70-40v120l-70-40z" fill="var(--w-surface)"/><rect x="70" y="148" width="22" height="34" rx="6" fill="var(--w-surface)"/>
    <path d="M180 130c22 10 22 50 0 60M196 112c40 20 40 76 0 96" fill="none" stroke="var(--w-surface)" stroke-width="7" stroke-linecap="round"/>
    <g fill="var(--w-surface)"><path d="M300 225l6 14 14 6-14 6-6 14-6-14-14-6 14-6z" class="spin1"/><circle cx="330" cy="40" r="7"/><circle cx="40" cy="60" r="5"/></g>
    <g fill="var(--w-ink)" opacity=".1">${Array.from({ length: 40 }, (_, i) => `<circle cx="${20 + (i % 8) * 14}" cy="${270 + Math.floor(i / 8) * 14}" r="3"/>`).join('')}</g></svg>`,
  ins: () => { const hx = (x, y, r) => `<path d="M${x} ${y - r}l${r * .866} ${r / 2}v${r}l-${r * .866} ${r / 2}-${r * .866}-${r / 2}v-${r}z"/>`; return `<svg viewBox="0 0 400 340" aria-hidden="true">
    <g fill="none" stroke="var(--w-line)" stroke-width="1.2">${[0, 1, 2, 3, 4, 5].map(r => [0, 1, 2, 3, 4, 5, 6, 7].map(c => hx(20 + c * 52 + (r % 2) * 26, 20 + r * 45, 30)).join('')).join('')}</g>
    <g stroke="var(--w-b)" stroke-width="1.5" opacity=".8">${[[80, 80, 200, 170], [320, 70, 200, 170], [70, 260, 200, 170], [330, 270, 200, 170], [80, 80, 70, 260], [320, 70, 330, 270]].map(([a, b, c, d]) => `<path d="M${a} ${b}L${c} ${d}"/>`).join('')}</g>
    <g fill="var(--w-b)">${[[80, 80], [320, 70], [70, 260], [330, 270]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" class="float"/>`).join('')}</g>
    <path d="M200 70 130 98v58c0 48 30 86 70 98 40-12 70-50 70-98V98z" fill="var(--w-a)" stroke="var(--w-b)" stroke-width="3"/>
    <path class="draw" style="--len:120" d="m170 165 22 22 42-46" fill="none" stroke="var(--w-surface)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></svg>`; },
  acc: () => `<svg viewBox="0 0 400 340" aria-hidden="true">
    <rect x="50" y="20" width="300" height="300" fill="var(--w-surface)" stroke="var(--w-a)" stroke-width="1.5"/>
    <g stroke="var(--w-line)">${Array.from({ length: 13 }, (_, i) => `<path d="M50 ${60 + i * 20}H350"/>`).join('')}</g>
    <path d="M290 20V320M230 20V320" stroke="var(--w-line)"/><path d="M84 20V320M88 20V320" stroke="var(--w-c)" stroke-width="1.2"/>
    <path d="M50 52H350" stroke="var(--w-a)" stroke-width="2"/>
    <g fill="var(--w-muted)" font-family="IBM Plex Sans Arabic, sans-serif" font-size="11">${[80, 100, 120, 160, 180, 220, 240].map((y, i) => `<text x="342" y="${y + 14}" text-anchor="end">${['12,500', '8,000', '3,000', '60,000', '4,000', '50,000', '9,600'][i]}</text><text x="282" y="${y + 14}" text-anchor="end">${i % 2 ? '' : '—'}</text>`).join('')}</g>
    <path d="M230 286H350M230 291H350" stroke="var(--w-a)"/>
    <text x="140" y="250" font-size="120" font-family="Noto Naskh Arabic, serif" fill="var(--w-b)" opacity=".85" class="float">Σ</text>
    <path class="draw" style="--len:80" d="m110 120 14 14 26-30" fill="none" stroke="var(--w-good)" stroke-width="5" stroke-linecap="round"/></svg>`,
  bnk: () => `<svg viewBox="0 0 400 340" aria-hidden="true">
    <path d="M40 110 200 30l160 80z" fill="var(--w-a)"/><path d="M60 110h280v16H60z" fill="var(--w-b)"/>
    <g fill="var(--w-surface)" stroke="var(--w-a)" stroke-width="1.5">${[0, 1, 2, 3, 4, 5].map(i => `<rect x="${72 + i * 46}" y="134" width="22" height="140" rx="2"/>`).join('')}</g>
    <g fill="var(--w-line)">${[0, 1, 2, 3, 4, 5].map(i => `<rect x="${78 + i * 46}" y="140" width="3" height="128"/><rect x="${86 + i * 46}" y="140" width="3" height="128"/>`).join('')}</g>
    <path d="M50 280h300v14H50zM34 296h332v16H34z" fill="var(--w-a)"/>
    <circle cx="200" cy="80" r="16" fill="none" stroke="var(--w-b)" stroke-width="3"/>
    <g class="float"><circle cx="340" cy="40" r="20" fill="var(--w-b)"/><circle cx="340" cy="40" r="13" fill="none" stroke="var(--w-a)" stroke-width="2"/></g>
    <path d="M10 330h380" stroke="var(--w-c)" stroke-width="2" stroke-dasharray="4 6"/></svg>`,
  fin: () => `<svg viewBox="0 0 400 340" aria-hidden="true">
    <rect x="10" y="10" width="380" height="320" rx="22" fill="var(--w-ink)" opacity=".92"/>
    <g stroke="rgba(255,255,255,.07)">${Array.from({ length: 6 }, (_, i) => `<path d="M30 ${60 + i * 46}H370"/>`).join('')}</g>
    ${[[60, 250, 270], [95, 235, 255], [130, 240, 215], [165, 205, 225], [200, 190, 170], [235, 175, 150], [270, 150, 165], [305, 130, 105], [340, 100, 80]].map(([x, o, c]) => `<path d="M${x} ${Math.min(o, c) - 12}V${Math.max(o, c) + 12}" stroke="rgba(255,255,255,.35)"/><rect x="${x - 7}" y="${Math.min(o, c)}" width="14" height="${Math.abs(o - c) || 2}" rx="2" fill="${c < o ? 'var(--w-a)' : '#E5484D'}"/>`).join('')}
    <path class="draw glow" style="--len:520" d="M30 280 C 120 260, 160 220, 210 180 S 300 110, 370 60" fill="none" stroke="var(--w-b)" stroke-width="3"/>
    <circle cx="370" cy="60" r="7" fill="var(--w-b)" class="float"/>
    <circle cx="318" cy="250" r="34" fill="none" stroke="rgba(255,255,255,.15)" stroke-width="12"/>
    <circle cx="318" cy="250" r="34" fill="none" stroke="var(--w-a)" stroke-width="12" stroke-dasharray="120 214" transform="rotate(-90 318 250)"/>
    <circle cx="318" cy="250" r="34" fill="none" stroke="var(--w-b)" stroke-width="12" stroke-dasharray="50 214" stroke-dashoffset="-120" transform="rotate(-90 318 250)"/></svg>`,
  psy: () => `<svg viewBox="0 0 400 340" aria-hidden="true">
    <path d="M200 60c-40-34-118-22-128 34-40 6-58 52-34 86-16 38 14 80 58 78 16 40 72 52 104 24z" fill="var(--w-soft)" stroke="var(--w-a)" stroke-width="2"/>
    <path d="M200 60c40-34 118-22 128 34 40 6 58 52 34 86 16 38-14 80-58 78-16 40-72 52-104 24z" fill="var(--w-soft)" stroke="var(--w-a)" stroke-width="2"/>
    <path d="M200 60v222" stroke="var(--w-a)" stroke-width="1.5" stroke-dasharray="3 6"/>
    <g fill="none" stroke="var(--w-b)" stroke-width="2" stroke-linecap="round">
      <path class="flow" d="M110 120 C 140 100, 170 150, 200 130 S 260 90, 290 120"/><path class="flow" d="M100 200 C 140 230, 160 170, 200 190 S 270 240, 300 200" style="animation-delay:-1.2s"/>
      <path class="flow" d="M150 260 C 170 220, 230 220, 250 260" style="animation-delay:-2.4s"/><path d="M110 120 C 120 160, 90 170, 100 200M290 120 C 280 160, 310 170, 300 200" opacity=".5"/></g>
    ${[[110, 120], [200, 130], [290, 120], [100, 200], [200, 190], [300, 200], [150, 260], [250, 260]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 7 : 10}" fill="${i % 2 ? 'var(--w-c)' : 'var(--w-a)'}" class="${i % 2 ? 'float' : 'float2'}"/>`).join('')}
    <circle cx="200" cy="130" r="18" fill="none" stroke="var(--w-c)" stroke-width="2" opacity=".7" class="float"/></svg>`,
  soc: () => `<svg viewBox="0 0 400 340" aria-hidden="true">
    <rect x="20" y="20" width="360" height="300" rx="14" fill="var(--w-c)" opacity=".35"/>
    <g fill="var(--w-surface)" stroke="var(--w-line)">${[[40, 40, 90, 60], [140, 40, 60, 100], [210, 40, 150, 50], [40, 110, 90, 90], [210, 100, 70, 80], [290, 100, 70, 120], [40, 210, 160, 90], [210, 190, 70, 110], [290, 230, 70, 70]].map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4"/>`).join('')}</g>
    <path d="M20 100H380M130 20V320M200 20V320M20 205H380" stroke="var(--w-b)" stroke-width="5" opacity=".18"/>
    <g stroke="var(--w-a)" stroke-width="1.8" fill="none">${[[85, 70, 170, 90], [170, 90, 285, 65], [170, 90, 245, 140], [245, 140, 325, 160], [85, 155, 170, 90], [85, 155, 120, 255], [120, 255, 245, 245], [245, 245, 325, 265], [245, 140, 245, 245]].map(([a, b, c, d]) => `<path d="M${a} ${b}L${c} ${d}"/>`).join('')}</g>
    <g>${[[85, 70], [170, 90], [285, 65], [245, 140], [325, 160], [85, 155], [120, 255], [245, 245], [325, 265]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i === 1 ? 11 : 7}" fill="${i % 3 ? 'var(--w-b)' : 'var(--w-a)'}" class="${i % 2 ? 'float' : ''}"/>`).join('')}</g>
    <g transform="translate(300 180)">${[[0, 30], [4, 24], [8, 18], [12, 12]].map(([o, w], i) => `<rect x="${-w}" y="${-i * 9}" width="${w * 2}" height="7" rx="2" fill="var(--w-a)" opacity="${.5 + i * .15}"/>`).join('')}</g></svg>`,
  sw: () => `<svg viewBox="0 0 400 340" aria-hidden="true">
    <circle cx="200" cy="190" r="140" fill="var(--w-soft)"/><path d="M70 190a130 130 0 0 1 260 0" fill="none" stroke="var(--w-b)" stroke-width="10" stroke-linecap="round" opacity=".55"/>
    ${[[120, 'var(--w-a)', 0], [200, 'var(--w-b)', -16], [280, 'var(--w-c)', 0]].map(([x, c, dy], i) => `<g class="${i === 1 ? 'float' : 'float2'}"><circle cx="${x}" cy="${150 + dy}" r="24" fill="${c}"/><path d="M${x - 34} ${250 + dy}c0-40 14-60 34-60s34 20 34 60z" fill="${c}"/></g>`).join('')}
    <path class="draw" style="--len:420" d="M86 242 C 130 200, 160 200, 200 226 S 270 252, 314 242" fill="none" stroke="var(--w-ink)" stroke-width="4" stroke-linecap="round" opacity=".75"/>
    <g fill="var(--w-b)"><circle cx="92" cy="70" r="6" class="float"/><circle cx="320" cy="62" r="5" class="float2"/><circle cx="350" cy="120" r="4"/></g>
    <path d="M60 300h280" stroke="var(--w-line)" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 10"/></svg>`
};
const art = t => (ART[t] || ART.ba)();

/* ---------- counters for the admin page: study/people/<id>/c/careerbus (registered students only) */
const T = (() => {
  if (!UID) return { sec() {}, quiz() {}, at() {} };
  const base = `people/${UID}/c/${CF.course}`, NOW = { '.sv': 'timestamp' }, INC = n => ({ '.sv': { increment: n } });
  const send = (u, late) => fetch(`${DB}/.json`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, referrerPolicy: 'no-referrer', keepalive: !!late, body: JSON.stringify(u) }).then(r => r.ok).catch(() => false);
  let first = false; try { first = !!localStorage.getItem(CF.course + '-first'); } catch (e) {}
  (async () => {
    const u = { [`${base}/last`]: NOW, [`${base}/visits`]: INC(1) }; if (!first) u[`${base}/first`] = NOW;
    let ok = await send(u); if (!ok && !first) { delete u[`${base}/first`]; ok = await send(u); }
    if (ok) try { localStorage.setItem(CF.course + '-first', '1'); } catch (e) {}
  })();
  const acc = {};
  function flush(late) {
    const u = {};
    Object.keys(acc).forEach(ch => { const n = Math.min(300, acc[ch]); if (n > 0) u[`${base}/sec/${ch}`] = INC(n); acc[ch] -= n; if (acc[ch] <= 0) delete acc[ch]; });
    if (Object.keys(u).length) { u[`${base}/last`] = NOW; send(u, late); }
  }
  setInterval(() => flush(false), 45000);
  addEventListener('pagehide', () => flush(true));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(true); });
  return {
    sec(ch) { acc[ch] = (acc[ch] || 0) + 1; },
    async quiz(n, right, of, answers) {   // ex/ch<n>: attempts, best, out of; q/ch<n>s1q<i>: answered and right per question
      const u = { [`${base}/ex/ch${n}/n`]: INC(1), [`${base}/ex/ch${n}/of`]: of, [`${base}/ex/ch${n}/t`]: NOW, [`${base}/last`]: NOW };
      answers.forEach((ok, i) => { u[`${base}/q/ch${n}s1q${i + 1}/a`] = INC(1); if (ok) u[`${base}/q/ch${n}s1q${i + 1}/c`] = INC(1); });
      await send(u);
      const k = CF.course + '-best-' + n; let b = -1; try { b = +(localStorage.getItem(k) || -1); } catch (e) {}
      if (right > b && await send({ [`${base}/ex/ch${n}/b`]: right })) try { localStorage.setItem(k, String(right)); } catch (e) {}
    },
    at(ch, s) { send({ [`${base}/at`]: { ch: 'ch' + ch, s: clamp(s, 1, 99), t: NOW } }); }
  };
})();
let lastAct = Date.now();
['scroll', 'pointerdown', 'keydown', 'touchstart'].forEach(ev => addEventListener(ev, () => { lastAct = Date.now(); }, { passive: true, capture: true }));
setInterval(() => {
  if (document.visibilityState !== 'visible' || Date.now() - lastAct > 120000) return;
  const w = CUR.w && M.W[CUR.w];
  T.sec(!$('#prof').hidden ? 'ch9' : w ? 'ch' + (TRACK_CH[w.id] || (10 + M.worlds.indexOf(w))) : 'ch1');
}, 1000);

/* ---------- derived numbers */
const targetW = () => S.target && M.W[S.target.w] ? M.W[S.target.w] : null;
const targetJ = () => { const w = targetW(); return w ? w.jobs.find(j => j.id === S.target.job) || null : null; };
const ratingsOf = (w, j) => { const r = (S.rate[w.id] || {})[j.id] || {}; return { tech: j.tech.map(s => r[s]), soft: j.soft.map(s => r[s]) }; };
function readiness() {
  const w = targetW(), j = targetJ();
  let rated = 0, avg = 0;
  if (w && j) { const r = ratingsOf(w, j), all = [...r.tech, ...r.soft], got = all.filter(x => typeof x === 'number'); rated = all.length ? got.length / all.length : 0; avg = got.length ? got.reduce((a, b) => a + b, 0) / all.length / 3 : 0; }
  const wq = w ? S.quiz[w.id] : null, best = wq ? wq.best / Math.max(1, wq.of || 10) : 0;
  const simDone = w && S.sim[w.id] && S.sim[w.id].done ? 1 : Object.values(S.sim).some(x => x && x.done) ? .5 : 0;
  const ivN = w ? Object.values(S.iv[w.id] || {}).filter(x => x && typeof x.s === 'number').length : 0;
  const parts = [
    ['اخترت تخصصك ووظيفتك المستهدفة', 10, (S.major ? 5 : 0) + (j ? 5 : 0)],
    ['قيّمت مهارات الوظيفة المستهدفة', 10, 10 * rated],
    ['مستوى مهاراتك حسب تقييمك', 20, 20 * avg],
    ['أفضل نتيجة في «اختبر نفسك» لتخصصك', 15, 15 * best],
    ['المحاكاة العملية', 10, 10 * simDone],
    ['اكتمال سيرتك الذاتية', 15, 15 * cvPct()],
    ['تدريب المقابلات (4 أسئلة تكفي)', 10, 10 * Math.min(1, ivN / 4)],
    ['إنجازات وشهادات موثقة في ملفك', 10, 10 * Math.min(1, (S.ach.length + S.own.filter(id => M.C[id]).length) / 3)]
  ];
  return { total: Math.round(parts.reduce((a, p) => a + p[2], 0)), parts };
}
function levels() {
  const w = targetW(), j = targetJ(); if (!w || !j) return null;
  const r = ratingsOf(w, j), av = a => { const g = a.filter(x => typeof x === 'number'); return a.length ? g.reduce((x, y) => x + y, 0) / a.length / 3 : 0; };
  const q = S.quiz[w.id], qb = q ? q.best / Math.max(1, q.of || 10) : 0;
  const ivs = Object.values(S.iv[w.id] || {}).filter(x => x && typeof x.s === 'number'), ia = ivs.length ? ivs.reduce((a, x) => a + x.s, 0) / ivs.length : 0;
  return { tech: Math.round(100 * (.7 * av(r.tech) + .3 * qb)), soft: Math.round(100 * (.7 * av(r.soft) + .3 * ia)) };
}
function gaps() {
  const w = targetW(), j = targetJ(); if (!w || !j) return [];
  const r = (S.rate[w.id] || {})[j.id] || {};
  return [...j.tech.map(s => ({ s, t: 'tech' })), ...j.soft.map(s => ({ s, t: 'soft' }))].filter(x => typeof r[x.s] === 'number' && r[x.s] < 2);
}
const HOW = { tech: 'تعلّمها بدورة قصيرة ومشروع تطبيقي صغير، وأضف المشروع لمعرض إنجازاتك.', soft: 'تدرّب عليها في عمل جماعي أو تطوع أو نادي طلابي، وسجّل موقف واحد بطريقة STAR.' };
function journey() {
  const w = targetW(), j = targetJ(), r = w && j ? ratingsOf(w, j) : null;
  const ratedFrac = r ? [...r.tech, ...r.soft].filter(x => typeof x === 'number').length / Math.max(1, r.tech.length + r.soft.length) : 0;
  const st = [
    ['اختيار التخصص', 'اختر عالمك من السبعة', !!S.major, 'major'],
    ['الوظيفة المستهدفة', 'حدّد وظيفة واحدة تبدأ فيها', !!j, 'job'],
    ['المتطلبات المهنية', 'افتح خريطة المسار وشوف المتطلبات', !!(w && S.req[w.id]), 'req'],
    ['تقييم مهاراتك', 'قيّم مهارات الوظيفة من 0 إلى 3', ratedFrac >= .7, 'rate'],
    ['المهارات الناقصة', 'شوفها في ملفك المهني', ratedFrac >= .7 && S.prof > 0, 'gaps'],
    ['خطة التطوير', 'أضف مهارة ناقصة لخطتك', S.plan.length > 0, 'plan'],
    ['متابعة الإنجاز', 'أنجز بند أو أضف إنجاز', S.plan.some(p => p.done) || S.ach.length > 0, 'track']
  ];
  const cur = st.findIndex(x => !x[2]);
  return st.map((x, i) => ({ t: x[0], d: x[1], done: x[2], cur: i === cur, go: x[3] }));
}
function cvPct() {
  const c = S.cv || {}, j = targetJ();
  const chk = [c.name || UNAME, c.title || (j && j.t), c.email || c.phone, (c.summary || '').length >= 60, c.edu, (c.skills || []).length >= 5, c.exp || S.ach.length];
  return chk.filter(Boolean).length / chk.length;
}
const tgtLabel = () => { const w = targetW(), j = targetJ(); return j ? `${j.t} · ${w.ar}` : ''; };

/* ---------- home */
const HOME_SECS = ['worlds', 'journey', 'featured', 'skills', 'finder', 'library', 'hadaf', 'sources'];
function home() {
  const h = M.home || {}, hide = h.hide || {}, order = arr(h.order).filter(x => HOME_SECS.includes(x));
  const seq = [...order, ...HOME_SECS.filter(x => !order.includes(x))].filter(x => !hide[x]);
  const n = M.worlds.length;
  const R = 40, orbs = M.worlds.map((w, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n, x = 50 + R * Math.cos(a), y = 50 + R * Math.sin(a);
    return `<button type="button" class="orb t-${w.theme}" style="left:${x}%;top:${y}%;--o:${TH[w.theme].orb}" data-w="${w.id}" aria-label="ادخل ${esc(w.world || w.ar)}">${ic(TH[w.theme].icon)}<span>${esc(w.ar.replace(/^المالية \((.+)\)$/, '$1'))}</span></button>`; }).join('');
  const nCerts = new Set(M.worlds.flatMap(w => w.certs)).size;
  $('#home').innerHTML = `
  <section class="gate" id="top">
    <div>
      <span class="kick"><i></i>زبدة · ${esc(CF.college)}</span>
      <h1>${esc(str(h.title, 80) || 'مستقبلك المهني')} <em>${esc(str(h.title2, 40) || 'يبدأ من هنا')}</em></h1>
      <p class="lead">${esc(str(h.lead, 300) || CF.lead || '')}</p>
      <div class="cta"><a class="btn pri" href="#worlds">استكشف العوالم</a><button type="button" class="btn sec" data-go="me">${ic('user')} ملفي المهني</button></div>
      <div class="gstats"><div><b>${n}</b><small>عوالم مهنية</small></div><div><b>${M.worlds.reduce((a, w) => a + w.jobs.length, 0)}</b><small>وظيفة مشروحة</small></div><div><b>${nCerts}</b><small>شهادة مهنية</small></div><div><b>${readiness().total}%</b><small>استعدادك المهني</small></div></div>
    </div>
    <div class="orbit"><svg class="rings" viewBox="0 0 100 100" aria-hidden="true"><circle class="ring" cx="50" cy="50" r="40"/><circle class="ring d" cx="50" cy="50" r="47"/><circle class="ring" cx="50" cy="50" r="30" opacity=".6"/></svg>
      <div class="core"><div><b>عوالمك<br>المهنية</b><small>اختر عالم وادخله</small></div></div><div class="lane">${orbs}</div></div>
  </section>
  ${seq.map(k => { try { return HS[k](); } catch (e) { return ''; } }).join('')}
  <footer class="ft">زبدة · مساري المهني · ${esc(CF.college)}<br><small>الفرص روابط لجهات رسمية ومنصات توظيف، والمحاكاة ببيانات تعليمية افتراضية.</small></footer>`;
  wireLib();
}
const HS = {
  worlds: () => `<section class="hs" id="worlds"><div class="sh"><span class="tag">${esc(CF.worldsTag || 'العوالم')}</span><h2>كل تخصص عالم مختلف</h2><p>ادخل عالم تخصصك: هوية خاصة، وخريطة وظائف، ومحاكاة من واقع المجال.</p></div>
    <div class="wgrid">${M.worlds.map(w => `<button type="button" class="wcard t-${w.theme}" data-w="${w.id}">
      <div class="art">${art(w.theme)}</div><span class="ic">${ic(TH[w.theme].icon)}</span><span class="wn">${esc(w.world || '')}</span><h3>${esc(w.ar)}</h3><p>${bd(w.intro)}</p>
      <div class="go"><b>ادخل العالم <i class="g g-go" aria-hidden="true"></i></b><small>${w.jobs.length} وظائف · ${w.certs.length} شهادات</small></div></button>`).join('')}</div></section>`,
  journey: () => { const J = journey(), done = J.filter(x => x.done).length;
    return `<section class="hs" id="journey"><div class="sh"><span class="tag">رحلتك المهنية</span><h2>من الجامعة إلى سوق العمل</h2><p>سبع محطات تبني ملفك خطوة خطوة. كل محطة تنحسب من نشاطك الفعلي هنا. ${S.major ? `أنجزت <b class="num">${done}</b> من 7.` : ''}</p></div>
    <div class="card journey" style="padding:24px 18px"><svg class="road" viewBox="0 0 700 100" preserveAspectRatio="none" aria-hidden="true"><path d="M50 32 C 150 -10, 200 80, 300 32 S 450 -10, 650 32"/><path class="done" d="M50 32 C 150 -10, 200 80, 300 32 S 450 -10, 650 32" pathLength="100" style="stroke-dasharray:${done / 7 * 100} 100"/></svg>
      <div class="jsteps">${J.map((x, i) => `<button type="button" class="jst${x.done ? ' done' : ''}${x.cur ? ' cur' : ''}" data-step="${x.go}"><span class="dot">${x.done ? '<i class="g g-ok" aria-hidden="true"></i>' : i + 1}</span><span><b>${x.t}</b><small>${x.d}</small></span></button>`).join('')}</div></div></section>`; },
  featured: () => { const f = M.certs.filter(c => c.hadaf && ORDER[c.level] <= 1).slice(0, 6), seen = new Set(), ops = M.worlds.flatMap(w => w.opps).filter(o => { const u = safeUrl(o.url); if (!u || seen.has(u)) return false; seen.add(u); return true; }).slice(0, 5);
    return `<section class="hs" id="featured"><div class="sh"><span class="tag">ابدأ من هنا</span><h2>شهادات وفرص تبدأ فيها</h2><p>شهادات تأسيسية مدرجة في «هدف»، ومنصات رسمية للوظائف والتدريب.</p></div>
    <div class="feat"><div class="fcl">${f.map(c => `<a class="fc" href="${esc(safeUrl(c.url))}"${extA(c.url)}><b>${esc(c.name)}</b><small>${esc(c.org)} · ${LV[c.level]}</small><span class="hd">${c.hadaf === true ? '<i class="g g-dot" aria-hidden="true"></i> مدرجة في هدف' : '<i class="g g-dot" aria-hidden="true"></i> هدف حتى ' + fmt(c.hadaf) + ' ر.س'}</span></a>`).join('')}</div>
    <div class="opl">${ops.map(o => `<a class="op" href="${esc(safeUrl(o.url))}"${extA(o.url)}><i>${ic(/coop/.test(o.url) ? 'people' : /linkedin/.test(o.url) ? 'search' : 'link')}</i><span><b>${esc(o.t)}</b><small>${esc(o.d)}</small></span></a>`).join('')}</div></div></section>`; },
  skills: () => `<section class="hs" id="skills"><div class="sh"><span class="tag">سوق العمل</span><h2>اكتشف المهارات المطلوبة</h2><p>المهارات الأساسية لكل وظيفة في كل العوالم. اضغط أي مهارة وتعرف وين تنطلب. الرقم جنبها = عدد الوظائف اللي تحتاجها.</p></div>
    <div class="card skx"><div class="bar" id="skbar"><button type="button" class="chip" data-skt="" aria-pressed="true">الكل</button><button type="button" class="chip" data-skt="tech" aria-pressed="false">مهارات تقنية ومعرفية</button><button type="button" class="chip" data-skt="soft" aria-pressed="false">مهارات شخصية</button>
      <select id="skw" aria-label="التخصص" style="border:1px solid var(--line);background:var(--surface2);border-radius:99px;padding:5px 12px"><option value="">كل التخصصات</option>${M.worlds.map(w => `<option value="${w.id}">${esc(w.ar)}</option>`).join('')}</select></div>
      <div class="skcloud" id="skcloud"></div><div class="skinfo" id="skinfo"></div></div></section>`,
  finder: () => `<section class="hs" id="finder"><div class="card finder"><div><span class="sh"><span class="tag">محتار؟</span></span><h2 style="font-size:1.5rem">وش التخصص الأقرب لك؟</h2><p class="hint" style="font-size:.95rem">10 أسئلة تتغير حسب إجاباتك، وتطلع لك أقرب 3 عوالم.</p></div><button type="button" class="btn pri" id="qzopen">ابدأ الاختبار</button></div></section>`,
  library: () => `<section class="hs lib" id="library"><div class="sh"><span class="tag">مكتبة الشهادات</span><h2>كل الشهادات المهنية</h2><p>رسوم الاختبار فقط بدون تدريب، بالدولار وبالريال (1$ = ${D0.rate} ر.س)، وحالة «هدف» من صفحة البرنامج الرسمية. علّم اللي حصلت عليها وتنضاف لملفك.</p></div>
    <div class="card filters"><input type="search" id="lq" placeholder="${esc(CF.search || 'ابحث عن شهادة…')}" aria-label="بحث"><select id="lw" aria-label="التخصص"><option value="">كل التخصصات</option>${M.worlds.map(w => `<option value="${w.id}">${esc(w.ar)}</option>`).join('')}</select>
      <select id="ll" aria-label="المستوى"><option value="">كل المستويات</option>${Object.entries(LV).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select><button type="button" class="chip" id="lh" aria-pressed="false">مدرجة في هدف</button><span class="cnt" id="lcnt"></span></div>
    <div class="cgrid" id="lgrid"></div>
    <div class="tools2"><div class="card"><h3>مقارنة (حتى 3)</h3><div id="cmp"></div></div><div class="card calc"><h3>حاسبة تكلفة مسارك</h3><div id="calc"></div></div></div></section>`,
  hadaf: () => { const H = D0.hadaf; return `<section class="hs" id="hadaf"><div class="sh"><span class="tag">دعم «هدف»</span><h2>تعويض الشهادات المهنية</h2><p>صندوق تنمية الموارد البشرية يعوّض تكلفة الشهادة بعد اجتيازها، بحد أعلى لكل شهادة.</p></div>
    <div class="hd2"><div class="card"><h3>الشروط</h3><ul>${H.rules.map(r => `<li>${bd(r)}</li>`).join('')}</ul></div><div class="card"><h3>خطوات الاستفادة</h3><ol>${H.steps.map(r => `<li>${esc(r)}</li>`).join('')}</ol></div></div>
    <div class="links">${H.links.map(([t, u]) => safeUrl(u) ? `<a class="btn sec sm" href="${esc(u)}"${extA(u)}>${esc(t)} <i class="g g-ext" aria-hidden="true"></i></a>` : '').join('')}</div><p class="disc">${esc(H.source)}. القائمة والحدود قابلة للتحديث، فتأكد من موقع هدف قبل التقديم.</p></section>`; },
  sources: () => `<section class="hs" id="sources"><div class="sh"><span class="tag">المصادر</span><h2>المصادر الرسمية</h2></div><div class="srcl">${D0.sources.map(([t, u]) => safeUrl(u) ? `<a href="${esc(u)}"${extA(u)}>${esc(t)} <i class="g g-ext" aria-hidden="true"></i></a>` : '').join('')}</div>
    <p class="disc">الأسعار تقديرية وليست عرض سعر لحظي، والعملة والضرائب قد تغيّرها. راجع الجهة المانحة وموقع «هدف» قبل الدفع أو التقديم. آخر تحقق: ${esc(D0.v)}.</p></section>`
};

/* ---------- certificate cards, library, compare, calculator */
const priceHTML = c => c.usd != null ? `<span class="num">$${fmt(c.usd)}</span> · <span class="num">${fmt(sar(c))}</span> ر.س${c.priceNote ? ` <small class="note">(${bd(c.priceNote)})</small>` : ''}` : `<small class="note">${bd(c.priceNote || 'راجع الجهة المانحة')}</small>`;
const hadafHTML = c => c.hadaf === true ? '<span class="hadaf"><i class="g g-dot" aria-hidden="true"></i> مدرجة في هدف · الحد في بطاقتها عندهم</span>' : c.hadaf ? `<span class="hadaf"><i class="g g-dot" aria-hidden="true"></i> مدعومة · حتى <span class="num">${fmt(c.hadaf)}</span> ر.س</span>` : '<span class="hadaf no">ما تأكدنا من إدراجها في هدف</span>';
const has = (k, id) => S[k].includes(id);
const toggle = (k, id, max) => { const a = S[k], i = a.indexOf(id); if (i >= 0) a.splice(i, 1); else { if (max && a.length >= max) a.shift(); a.push(id); } save(); };
const worldsOf = id => M.worlds.filter(w => w.certs.includes(id));
const certActs = c => `<div class="acts">${safeUrl(c.url) ? `<a class="mb" href="${esc(c.url)}"${extA(c.url)}>الموقع الرسمي <i class="g g-ext" aria-hidden="true"></i></a>` : ''}
  <button type="button" class="mb" data-ca="own" data-id="${c.id}" aria-pressed="${has('own', c.id)}">${has('own', c.id) ? '<i class="g g-ok" aria-hidden="true"></i> حصلت عليها' : 'حصلت عليها؟'}</button>
  <button type="button" class="mb" data-ca="calc" data-id="${c.id}" aria-pressed="${has('calc', c.id)}">للحاسبة</button>
  <button type="button" class="mb" data-ca="cmp" data-id="${c.id}" aria-pressed="${has('cmp', c.id)}">قارن</button></div>`;
const LF = { q: '', w: '', l: '', h: false };
function renderLib() {
  const g = $('#lgrid'); if (!g) return;
  const q = norm(LF.q).replace(/\s/g, '');
  const list = M.certs.filter(c => (!LF.w || (M.W[LF.w] && M.W[LF.w].certs.includes(c.id))) && (!LF.l || c.level === LF.l) && (!LF.h || c.hadaf) && (!q || norm(c.name + c.code + c.org).replace(/\s/g, '').includes(q)))
    .sort((a, b) => ORDER[a.level] - ORDER[b.level] || a.org.localeCompare(b.org));
  $('#lcnt').textContent = `${list.length} / ${M.certs.length}`;
  g.innerHTML = list.length ? list.map(c => `<article class="card cc"><div class="h"><div><h3>${esc(c.name)}</h3><span class="org">${esc(c.org)} · ${esc(c.code)}</span></div><span class="lv ${c.level}">${LV[c.level]}</span></div>
    <dl class="kv"><dt>الرسوم</dt><dd>${priceHTML(c)}</dd><dt>الصلاحية</dt><dd>${bd(c.valid)}</dd><dt>المتطلبات</dt><dd>${bd(c.pre)}</dd><dt>التخصص</dt><dd>${esc(worldsOf(c.id).map(w => w.ar).join('، ') || '—')}</dd><dt>هدف</dt><dd>${hadafHTML(c)}</dd></dl>
    ${c.note ? `<span class="note"><i class="g g-info" aria-hidden="true"></i> ${bd(c.note)}</span>` : ''}${certActs(c)}</article>`).join('') : '<div class="card" style="padding:20px;text-align:center" >ما فيه شهادة تطابق البحث.</div>';
  renderTools();
}
function hadafBest(certs) { return certs.filter(c => typeof c.hadaf === 'number' && c.usd != null).map(c => Math.min(sar(c), c.hadaf)).sort((a, b) => b - a).slice(0, 2).reduce((a, b) => a + b, 0); }
function renderTools() {
  const cb = $('#cmp'), kb = $('#calc'); if (!cb) return;
  const cm = S.cmp.map(id => M.C[id]).filter(Boolean);
  cb.innerHTML = cm.length < 2 ? `<p class="hint">اختر ${cm.length ? 'شهادة ثانية' : 'شهادتين أو ثلاث'} بزر «قارن».${cm.length ? ' المختارة: <b class="ltr">' + esc(cm[0].name) + '</b>' : ''}</p>` :
    `<div class="cmpw"><table class="cmp"><thead><tr><th></th>${cm.map(c => `<th class="ltr">${esc(c.name)}</th>`).join('')}</tr></thead><tbody>${[['الجهة', c => esc(c.org)], ['المستوى', c => `<span class="lv ${c.level}">${LV[c.level]}</span>`], ['الرسوم', priceHTML], ['الصلاحية', c => bd(c.valid)], ['المتطلبات', c => bd(c.pre)], ['هدف', hadafHTML]]
      .map(([k, f]) => `<tr><th>${k}</th>${cm.map(c => `<td>${f(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><button type="button" class="mb" data-clr="cmp" style="margin-top:10px">مسح المقارنة</button>`;
  const cl = S.calc.map(id => M.C[id]).filter(Boolean), known = cl.filter(c => c.usd != null), usd = known.reduce((a, c) => a + c.usd, 0), back = hadafBest(cl);
  kb.innerHTML = cl.length ? `<ul>${cl.map(c => `<li><b class="ltr">${esc(c.name)}</b><span class="num">${c.usd != null ? '$' + fmt(c.usd) : '—'}</span></li>`).join('')}</ul>
    <div class="tot"><div><b>$${fmt(usd)}</b><small>${fmt(usd * D0.rate)} ر.س</small></div><div><b>${back ? '−' + fmt(back) : '0'}</b><small>تعويض هدف المتوقع</small></div><div><b>${fmt(Math.max(0, usd * D0.rate - back))}</b><small>الصافي عليك (ر.س)</small></div></div>
    ${known.length < cl.length ? `<p class="hint" style="margin-top:8px">${cl.length - known.length} شهادة سعرها يختلف حسب الحزمة أو الدولة وما انحسبت.</p>` : ''}
    <p class="hint" style="margin-top:8px">تقديري: هدف يعوّض شهادتين كحد أقصى، كل وحدة حتى حدها. «المدرجة» بدون حد مذكور هنا ما انحسبت.</p><button type="button" class="mb" data-clr="calc" style="margin-top:8px">تفريغ الحاسبة</button>` : '<p class="hint">اضغط «للحاسبة» على أي شهادة.</p>';
}
function wireLib() {
  const q = $('#lq'); if (q) { q.addEventListener('input', e => { LF.q = e.target.value; renderLib(); }); $('#lw').addEventListener('change', e => { LF.w = e.target.value; renderLib(); }); $('#ll').addEventListener('change', e => { LF.l = e.target.value; renderLib(); }); $('#lh').addEventListener('click', e => { LF.h = !LF.h; e.currentTarget.setAttribute('aria-pressed', String(LF.h)); renderLib(); }); renderLib(); }
  if ($('#skcloud')) renderSkills();
}
/* skills explorer */
const SKF = { t: '', w: '', sel: '' };
function skillIndex() {
  const m = new Map();
  M.worlds.forEach(w => w.jobs.forEach(j => [['tech', j.tech], ['soft', j.soft]].forEach(([t, l]) => l.forEach(s => { const k = s; if (!m.has(k)) m.set(k, { s, t, jobs: [] }); m.get(k).jobs.push({ w, j }); }))));
  return [...m.values()];
}
function renderSkills() {
  const all = skillIndex().filter(x => (!SKF.t || x.t === SKF.t) && (!SKF.w || x.jobs.some(o => o.w.id === SKF.w))).sort((a, b) => b.jobs.length - a.jobs.length || a.s.localeCompare(b.s, 'ar'));
  $('#skcloud').innerHTML = all.slice(0, 90).map(x => `<button type="button" class="sk" data-sk="${esc(x.s)}" aria-pressed="${SKF.sel === x.s}">${bd(x.s)}<em>${x.jobs.length}</em></button>`).join('');
  const x = all.find(y => y.s === SKF.sel);
  $('#skinfo').innerHTML = x ? `<b>${bd(x.s)}</b> <small class="hint">(${x.t === 'tech' ? 'مهارة تقنية ومعرفية' : 'مهارة شخصية'})</small><ul>${x.jobs.map(o => `<li><button type="button" class="mb" data-w="${o.w.id}" data-sec="skills" data-job="${o.j.id}">${esc(o.j.t)} · ${esc(o.w.ar)} <i class="g g-go" aria-hidden="true"></i></button></li>`).join('')}</ul>` : '';
}

/* ---------- a world */
const CUR = { w: '', job: {} };
function secList(w) {
  const sec = w.sec || {}, hide = sec.hide || {}, order = arr(sec.order).filter(k => SEC[k]);
  return [...order, ...TH[w.theme].order.filter(k => !order.includes(k))].filter(k => !hide[k]);
}
function openWorld(id, opt) {
  const w = M.W[id]; if (!w) return;
  const ov = $('#world'), was = !ov.hidden;
  CUR.w = id; if (opt && opt.job) CUR.job[id] = opt.job;
  ov.className = 'ov t-' + w.theme + (was ? ' swap' : (RM ? '' : ' enter'));
  if (opt && opt.x != null) { ov.style.setProperty('--ox', opt.x + 'px'); ov.style.setProperty('--oy', opt.y + 'px'); }
  const secs = secList(w);
  ov.innerHTML = `<div class="wbar"><button type="button" class="back" data-close="world"><i class="g g-back" aria-hidden="true"></i> العوالم</button>
    <div class="wsw" role="tablist" aria-label="العوالم">${M.worlds.map(x => `<button type="button" data-w="${x.id}" aria-current="${x.id === id}" style="--sw:${TH[x.theme].orb}"><i></i>${esc(x.ar.replace(/^المالية \((.+)\)$/, '$1'))}</button>`).join('')}</div>
    <button type="button" class="back" data-go="me" aria-label="ملفي المهني">${ic('user')} <span class="num">${readiness().total}%</span></button></div>
    <nav class="wnav" aria-label="أقسام العالم">${secs.map(k => `<a href="#" data-sec="${k}">${esc(k === 'sim' && w.sim && w.sim.title ? w.sim.title : SEC[k])}</a>`).join('')}</nav>
    <div class="wbody">
      <section class="whero"><div><span class="wk">${esc(w.world || '')}</span><h1>${esc(w.ar)}</h1><p class="mot">${bd(w.motto || '')}</p><p>${bd(w.intro || '')}</p>
        <div class="wstats"><div><b>${w.jobs.length}</b><small>وظائف</small></div><div><b>${w.certs.length}</b><small>شهادات</small></div><div><b>${w.quiz.length}</b><small>سؤال في الاختبار</small></div><div><b>${S.quiz[w.id] ? S.quiz[w.id].best + '/' + (S.quiz[w.id].of || 10) : '—'}</b><small>أفضل نتيجة لك</small></div></div>
        <div class="acts"><button type="button" class="wbtn" data-sec="${secs.includes('sim') ? 'sim' : secs[0]}">${esc(w.sim && w.sim.title ? 'جرّب ' + w.sim.title.replace(/^(محاكاة|مختبر|استوديو) ?/, m => m) : 'ابدأ')}</button><button type="button" class="wbtn ghost" data-sec="map">خريطة الوظائف</button></div></div>
        <div class="wart">${art(w.theme)}</div></section>
      ${secs.map((k, i) => `<section class="wsec" id="ws-${k}" data-k="${k}"><header><div><span class="n">${String(i + 1).padStart(2, '0')} · ${esc(SEC[k])}</span><h2>${esc(k === 'sim' && w.sim && w.sim.title ? w.sim.title : SEC[k])}</h2>${SUB[k] ? `<p>${SUB[k](w)}</p>` : ''}</div></header><div class="wsb" id="wsb-${k}"></div></section>`).join('')}
    </div>`;
  ov.hidden = false; document.body.classList.add('lock');
  secs.forEach(k => drawSec(k));
  ov.scrollTop = 0;
  const cw = $('.wsw [aria-current="true"]', ov); if (cw) try { cw.scrollIntoView({ inline: 'center', block: 'nearest' }); } catch (e) {}
  if (opt && opt.sec) requestAnimationFrame(() => goSec(opt.sec));
  if (!was) setTimeout(() => ov.classList.remove('enter'), 800);
  spy();
}
const SUB = {
  discover: w => 'المجالات المهنية والوظائف. اختر وظيفة كهدف، ويتبني عليها تقييم مهاراتك وسيرتك وملفك.',
  map: w => 'التدرج من البداية إلى القيادة. اضغط أي مرحلة وتطلع متطلباتها. السنوات تقريبية وتختلف حسب الجهة.',
  certs: w => 'الشهادات المرتبطة بالمجال، والجهة المانحة ومتطلباتها ورسومها ودعم «هدف».',
  skills: w => 'لكل وظيفة مهارات تقنية ومعرفية وشخصية. قيّم نفسك من 0 إلى 3، والتقييم يدخل في ملفك المهني.',
  quiz: w => `${w.quiz.length} أسئلة في المجال، مع شرح بعد كل إجابة. أفضل نتيجة تنحفظ في ملفك.`,
  sim: w => bd((w.sim && w.sim.intro) || ''),
  cv: w => 'عبّي البيانات وتطلع لك سيرة بقالب يناسب المجال. تنحفظ في جهازك فقط، وتقدر تطبعها أو تحفظها PDF.',
  interview: w => 'أسئلة مقابلات شائعة في المجال. اكتب إجابتك، وبعدها قارنها بنموذج الإجابة وقيّم نفسك.',
  opps: w => 'روابط لجهات رسمية ومنصات توظيف وتدريب. ما نعرض وظائف بعينها لأنها تتغير يومياً.',
  gallery: w => 'مشاريعك ودوراتك وإنجازاتك. تظهر في ملفك المهني وسيرتك الذاتية.'
};
function goSec(k) {
  const el = $('#ws-' + k); if (!el) return;
  const ov = $('#world'); ov.scrollTo({ top: el.offsetTop - 100, behavior: RM ? 'auto' : 'smooth' });
  const w = M.W[CUR.w]; if (w) T.at(TRACK_CH[w.id] || 10, secList(w).indexOf(k) + 1);
}
function spy() {
  const ov = $('#world');
  ov.onscroll = () => { const y = ov.scrollTop + 140; let cur = ''; $$('.wsec', ov).forEach(s => { if (s.offsetTop <= y) cur = s.dataset.k; }); $$('.wnav a', ov).forEach(a => a.classList.toggle('on', a.dataset.sec === cur)); };
}
function closeWorld() { const ov = $('#world'); ov.hidden = true; ov.innerHTML = ''; CUR.w = ''; if ($('#prof').hidden) document.body.classList.remove('lock'); home(); }
function drawSec(k) { const w = M.W[CUR.w], box = $('#wsb-' + k); if (!w || !box) return; try { box.innerHTML = WS[k](w); if (WI[k] && !box._wired) { box._wired = 1; WI[k](w, box); } } catch (e) { box.innerHTML = '<div class="empty">ما قدرنا نعرض هذا القسم. جرّب تحدّث الصفحة.</div>'; } }
const curJob = w => { const id = CUR.job[w.id] || (S.target && S.target.w === w.id ? S.target.job : '') || (w.jobs[0] && w.jobs[0].id); return w.jobs.find(j => j.id === id) || w.jobs[0]; };

const WS = {};
const WI = {};
/* 1 · discover */
const licHTML = w => w.license && w.license.d ? `<div class="wc lic"><span class="fi">${ic('shield')}</span><div><b>${esc(w.license.t || 'الترخيص المهني')}</b><p>${bd(w.license.d)}</p>${safeUrl(w.license.url) ? `<a href="${esc(w.license.url)}"${extA(w.license.url)}>المصدر الرسمي <i class="g g-ext" aria-hidden="true"></i></a>` : ''}</div></div>` : '';
WS.discover = w => !w.fields.length && !w.jobs.length ? '<div class="empty">ما فيه محتوى مضاف لهذا القسم.</div>' : `${licHTML(w)}<div class="fgrid">${w.fields.map(f => `<div class="wc fld"><span class="fi">${ic(f.icon)}</span><b>${esc(f.t)}</b><p>${bd(f.d)}</p></div>`).join('')}</div>
  <div class="jobs">${w.jobs.map(j => { const on = S.target && S.target.w === w.id && S.target.job === j.id;
    return `<button type="button" class="wc job" data-tgt="${j.id}" aria-pressed="${on}"><span class="en">${esc(j.en)}</span><b>${esc(j.t)}</b><p>${bd(j.d)}</p><span class="tgt">${on ? '<i class="g g-star" aria-hidden="true"></i> وظيفتك المستهدفة' : 'اجعلها وظيفتي المستهدفة <i class="g g-go" aria-hidden="true"></i>'}</span></button>`; }).join('')}</div>`;
/* 2 · career map: seven shapes */
WS.map = w => {
  if (!w.ladder.length) return '<div class="empty">ما فيه خريطة مضافة.</div>';
  const L = w.ladder, t = TH[w.theme].map, rl = l => arr(l.roles).map(esc).join(' · ');
  const btn = (l, i, extra) => `<button type="button" class="mlv" data-lv="${i}" ${extra || ''}><b>${esc(l.lv)}</b><small class="num">${esc(l.yrs || '')}</small><span class="rl">${rl(l)}</span></button>`;
  let body;
  if (t === 'ledger') body = `<table class="m-ledger"><thead><tr><th>المرحلة</th><th>الخبرة</th><th>الوظائف</th></tr></thead><tbody>${L.map((l, i) => `<tr data-lv="${i}" tabindex="0"><td><b>${esc(l.lv)}</b></td><td class="yr">${esc(l.yrs || '')}</td><td>${rl(l)}</td></tr>`).join('')}</tbody></table>`;
  else if (t === 'board') body = `<div class="m-board">${L.map((l, i) => btn(l, i, `style="--rot:${[-2, 1.5, -1, 2][i % 4]}deg"`)).join('')}</div>`;
  else body = `<div class="m-${t}">${L.map((l, i) => btn(l, i)).join('')}</div>`;
  return `<div class="wc map">${body}<div class="mdet" id="mdet"><p class="wmuted">اضغط مرحلة وتطلع لك المتطلبات والشهادات المناسبة لها.</p></div></div>${licHTML(w)}${w.warn ? `<div class="warn"><i class="g g-warn" aria-hidden="true"></i> ${bd(w.warn)}</div>` : ''}`;
};
function mapDetail(w, i) {
  const l = w.ladder[i]; if (!l) return '';
  const certs = w.certs.map(id => M.C[id]).filter(Boolean), lv = [['f'], ['f', 'a'], ['a', 'p'], ['p', 'e']][i] || ['p'];
  const cs = certs.filter(c => lv.includes(c.level));
  const st = w.steps, part = i === 0 ? st.slice(0, 3) : i === 1 ? st.slice(3, 6) : st.slice(6);
  S.req[w.id] = 1; save();
  return `<h4>${esc(l.lv)} <small class="wmuted num">${esc(l.yrs || '')}</small></h4><p><b>الوظائف:</b> ${arr(l.roles).map(esc).join('، ')}</p>
    ${part.length ? `<p style="margin-top:8px"><b>وش تحتاج في هالمرحلة:</b></p><ul>${part.map(s => `<li>${bd(s)}</li>`).join('')}</ul>` : i === 3 ? '<p style="margin-top:8px">القيادة تحتاج خبرة متراكمة وسجل إنجازات وقدرة على إدارة الفرق والقرارات الكبيرة.</p>' : ''}
    ${cs.length ? `<p style="margin-top:8px"><b>شهادات تناسبها:</b> ${cs.map(c => `<span class="ltr">${esc(c.code)}</span>`).join('، ')}</p>` : ''}
    ${i === 0 && w.spec.length ? `<p style="margin-top:8px"><b>تخصصات دقيقة:</b> ${w.spec.map(bd).join('، ')}</p>` : ''}`;
}
WI.map = (w, box) => { box.addEventListener('click', e => { const b = e.target.closest('[data-lv]'); if (!b) return; $$('[data-lv]', box).forEach(x => x.setAttribute('aria-pressed', String(x === b))); $('#mdet', box).innerHTML = mapDetail(w, +b.dataset.lv); });
  box.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('tr[data-lv]')) e.target.click(); }); };
/* 3 · certificates */
WS.certs = w => { const cs = w.certs.map(id => M.C[id]).filter(Boolean).sort((a, b) => ORDER[a.level] - ORDER[b.level]);
  return cs.length ? `<div class="wcerts">${cs.map(c => `<article class="wc wcert">${has('own', c.id) ? '<span class="own"><i class="g g-ok" aria-hidden="true"></i> عندك</span>' : ''}<span class="lv ${c.level}" style="align-self:flex-start">${LV[c.level]}</span><h3>${esc(c.name)}</h3><span class="org">${esc(c.org)}</span>
    <dl class="kv"><dt>الرسوم</dt><dd>${priceHTML(c)}</dd><dt>المتطلبات</dt><dd>${bd(c.pre)}</dd><dt>الصلاحية</dt><dd>${bd(c.valid)}</dd><dt>هدف</dt><dd>${hadafHTML(c)}</dd></dl>${c.note ? `<span class="note"><i class="g g-info" aria-hidden="true"></i> ${bd(c.note)}</span>` : ''}${certActs(c)}</article>`).join('')}</div>` : '<div class="empty">ما فيه شهادات مضافة لهذا التخصص.</div>'; };
/* 4 · skills with self-rating */
const RL = ['ما أعرفها', 'مبتدئ', 'جيد', 'متمكن'];
WS.skills = w => { const j = curJob(w); if (!j) return '<div class="empty">ما فيه وظائف مضافة.</div>'; const r = (S.rate[w.id] || {})[j.id] || {};
  const row = s => `<div class="skr"><span>${bd(s)}</span><span class="rate" role="group" aria-label="${esc(s)}">${RL.map((t, i) => `<button type="button" data-rs="${esc(s)}" data-rv="${i}" class="${r[s] === i ? 'on' : ''}" title="${t}" aria-label="${t}" aria-pressed="${r[s] === i}">${i}</button>`).join('')}</span></div>`;
  return `<div class="jtabs">${w.jobs.map(x => `<button type="button" class="wchip" data-job="${x.id}" aria-pressed="${x.id === j.id}">${esc(x.t)}</button>`).join('')}</div>
    <div class="sklay"><div class="wc"><h3>مهارات تقنية ومعرفية</h3>${j.tech.map(row).join('')}</div><div class="wc"><h3>مهارات شخصية</h3>${j.soft.map(row).join('')}</div></div>
    <p class="wmuted" style="margin-top:10px;font-size:.85rem">0 ما أعرفها · 1 مبتدئ · 2 جيد · 3 متمكن. ${j.certs.length ? 'شهادات تقوّي هالوظيفة: ' + j.certs.map(id => `<span class="ltr">${esc(M.C[id].code)}</span>`).join('، ') : ''}</p>`; };
WI.skills = (w, box) => box.addEventListener('click', e => {
  const jb = e.target.closest('[data-job]'); if (jb) { CUR.job[w.id] = jb.dataset.job; drawSec('skills'); return; }
  const b = e.target.closest('[data-rs]'); if (!b) return; const j = curJob(w);
  const R = S.rate[w.id] || (S.rate[w.id] = {}), r = R[j.id] || (R[j.id] = {}); r[b.dataset.rs] = +b.dataset.rv; save();
  $$(`[data-rs="${CSS.escape(b.dataset.rs)}"]`, box).forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); });
});
/* 5 · quiz */
const QS = {};
function qShuffle(n, seed) { const a = [...Array(n).keys()]; let s = seed; for (let i = n - 1; i > 0; i--) { s = (s * 9301 + 49297) % 233280; const k = Math.floor(s / 233280 * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return a; }
WS.quiz = w => { const st = QS[w.id]; if (!w.quiz.length) return '<div class="empty">ما فيه أسئلة مضافة.</div>';
  if (!st) { const b = S.quiz[w.id]; return `<div class="wc wq"><h3>اختبر معلوماتك في ${esc(w.ar)}</h3><p class="wmuted">${w.quiz.length} أسئلة، والخيارات تترتب عشوائياً كل مرة.${b ? ` أفضل نتيجة لك: <b class="num">${b.best}/${b.of}</b> من ${b.n} محاولة.` : ''}</p><div style="margin-top:14px"><button type="button" class="wbtn" data-qz="start">${b ? 'أعد الاختبار' : 'ابدأ الاختبار'}</button></div></div>`; }
  if (st.i >= w.quiz.length) { const ok = st.ans.filter(Boolean).length, n = w.quiz.length;
    return `<div class="wc wq res"><div class="big">${ok}/${n}</div><p>${ok === n ? 'ممتاز، كل إجاباتك صح.' : ok >= n * .7 ? 'مستوى جيد. راجع الأسئلة اللي فاتتك.' : 'تحتاج مراجعة. اقرأ الشرح تحت وأعد المحاولة.'}</p>
      ${st.ans.some(x => !x) ? `<div style="text-align:start;margin-top:14px">${w.quiz.map((q, i) => st.ans[i] ? '' : `<div class="ex"><b>${bd(q.q)}</b><br>الصحيح: ${bd(q.o[q.a])}<br><span class="wmuted">${bd(q.e)}</span></div>`).join('')}</div>` : ''}
      <div style="margin-top:14px;display:flex;gap:8px;justify-content:center;flex-wrap:wrap"><button type="button" class="wbtn" data-qz="start">أعد الاختبار</button><button type="button" class="wbtn ghost" data-go="me">شوف ملفي المهني</button></div></div>`; }
  const q = w.quiz[st.i], ord = qShuffle(q.o.length, st.seed + st.i), picked = st.pick;
  return `<div class="wc wq"><div class="qp"><span>${st.i + 1} / ${w.quiz.length}</span><i><b style="width:${st.i / w.quiz.length * 100}%"></b></i></div><h3>${bd(q.q)}</h3>
    <div class="opts">${ord.map(k => `<button type="button" data-qo="${k}" ${picked != null ? 'disabled' : ''} class="${picked != null ? (k === q.a ? 'ok' : k === picked ? 'no' : '') : ''}">${bd(q.o[k])}</button>`).join('')}</div>
    ${picked != null ? `<div class="ex">${picked === q.a ? '<i class="g g-ok" aria-hidden="true"></i> صح. ' : '<i class="g g-no" aria-hidden="true"></i> مو صح. '}${bd(q.e)}</div><div style="margin-top:12px"><button type="button" class="wbtn" data-qz="next">${st.i + 1 < w.quiz.length ? 'السؤال التالي <i class="g g-go" aria-hidden="true"></i>' : 'النتيجة'}</button></div>` : ''}</div>`; };
WI.quiz = (w, box) => box.addEventListener('click', e => {
  const b = e.target.closest('[data-qz],[data-qo]'); if (!b) return;
  if (b.dataset.qz === 'start') QS[w.id] = { i: 0, ans: [], pick: null, seed: Math.floor(Math.random() * 1e6) };
  else if (b.dataset.qz === 'next') { const st = QS[w.id]; st.i++; st.pick = null;
    if (st.i >= w.quiz.length) { const ok = st.ans.filter(Boolean).length, n = w.quiz.length, p = S.quiz[w.id] || { best: 0, n: 0, of: n };
      S.quiz[w.id] = { best: Math.max(p.best || 0, ok), n: (p.n || 0) + 1, of: n, last: ok, t: Date.now() }; save(); T.quiz(TRACK_CH[w.id] || (10 + M.worlds.indexOf(w)), ok, n, st.ans); } }
  else if (b.dataset.qo != null) { const st = QS[w.id]; if (st.pick != null) return; st.pick = +b.dataset.qo; st.ans[st.i] = st.pick === w.quiz[st.i].a; }
  drawSec('quiz'); const top = $('#ws-quiz'); if (top && b.dataset.qz) $('#world').scrollTo({ top: top.offsetTop - 100 });
});

/* 7 · CV builder (this browser only) */
const CVF = [['name', 'الاسم', 'text', 40], ['title', 'المسمى المستهدف', 'text', 60], ['email', 'البريد', 'email', 60], ['phone', 'الجوال', 'tel', 20], ['city', 'المدينة', 'text', 30]];
WS.cv = w => { const c = S.cv, j = curJob(w), sk = arr(c.skills), owned = S.own.map(id => M.C[id]).filter(Boolean), pr = S.ach.filter(a => a.type === 'مشروع' || a.type === 'تطوع' || a.type === 'مسابقة').slice(0, 4);
  const pct = Math.round(cvPct() * 100), color = PRINT[w.theme] || '#333';
  const sugSk = j ? [...j.tech, ...j.soft].filter(s => !sk.includes(s)).slice(0, 10) : [];
  return `<div class="cvl"><div class="wc cvform"><div class="cvmeter"><span>اكتمال السيرة</span><i><b style="width:${pct}%"></b></i><b class="num">${pct}%</b></div>
    ${CVF.map(([k, l, t, n]) => `<label class="field"><span>${l}</span><input type="${t}" maxlength="${n}" data-cv="${k}" value="${esc(c[k] || (k === 'name' ? UNAME : k === 'title' && j ? j.t : ''))}" ${t === 'email' || t === 'tel' ? 'dir="ltr"' : ''}></label>`).join('')}
    <label class="field"><span>نبذة مختصرة</span><textarea data-cv="summary" maxlength="500">${esc(c.summary || '')}</textarea></label>
    <div class="sug">${arr(w.cv.summary).map((s, i) => `<button type="button" data-cvs="${i}">نموذج ${i + 1}: ${esc(s.slice(0, 50))}…</button>`).join('')}</div>
    <label class="field" style="margin-top:10px"><span>التعليم</span><textarea data-cv="edu" maxlength="300" placeholder="بكالوريوس ${esc(w.ar)} · سنة التخرج المتوقعة">${esc(c.edu || '')}</textarea></label>
    <label class="field"><span>الخبرات والتدريب</span><textarea data-cv="exp" maxlength="600" placeholder="التدريب التعاوني، العمل الجزئي، التطوع… سطر لكل خبرة">${esc(c.exp || '')}</textarea></label>
    <div class="field"><span>المهارات (${sk.length})</span><div class="sug">${sk.map(s => `<button type="button" data-cvk="${esc(s)}" title="شيلها"><i class="g g-x" aria-hidden="true"></i> ${esc(s)}</button>`).join('')}</div>
      ${sugSk.length ? `<small class="wmuted">اقتراحات من وظيفتك:</small><div class="sug">${sugSk.map(s => `<button type="button" data-cva="${esc(s)}">+ ${esc(s)}</button>`).join('')}</div>` : ''}</div>
    <p class="wmuted" style="font-size:.82rem">${arr(w.cv.tips).map(t => '<i class="g g-bul" aria-hidden="true"></i> ' + bd(t)).join('<br>')}</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button type="button" class="wbtn" data-cvp="1">اطبع أو احفظ PDF</button><button type="button" class="wbtn ghost" data-cvclr="1">مسح السيرة</button></div>
    <p class="wmuted" style="font-size:.78rem;margin-top:8px">بياناتك ما تطلع من جهازك.</p></div>
  <div class="cvp" id="cvprint" style="--w-a-print:${color}"><h1>${esc(c.name || UNAME || 'اسمك')}</h1><div class="ti">${esc(c.title || (j ? j.t : ''))}</div>
    <div class="ct">${[c.email, c.phone, c.city].filter(Boolean).map(esc).join(' · ')}</div>
    ${c.summary ? `<h2>نبذة</h2><p>${esc(c.summary)}</p>` : ''}${c.edu ? `<h2>التعليم</h2><p>${esc(c.edu).replace(/\n/g, '<br>')}</p>` : ''}
    ${c.exp ? `<h2>الخبرات والتدريب</h2><ul>${c.exp.split('\n').filter(x => x.trim()).map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
    ${pr.length ? `<h2>المشاريع والإنجازات</h2><ul>${pr.map(a => `<li><b>${esc(a.title)}</b>${a.desc ? ' — ' + esc(a.desc) : ''}</li>`).join('')}</ul>` : ''}
    ${owned.length ? `<h2>الشهادات المهنية</h2><ul>${owned.map(x => `<li dir="auto">${esc(x.name)} · ${esc(x.org)}</li>`).join('')}</ul>` : ''}
    ${sk.length ? `<h2>المهارات</h2><div class="sk2">${sk.map(s => `<span>${esc(s)}</span>`).join('')}</div>` : ''}</div></div>`; };
WI.cv = (w, box) => {
  let tm; box.addEventListener('input', e => { const k = e.target.dataset.cv; if (!k) return; S.cv[k] = e.target.value.slice(0, 600); save(); clearTimeout(tm); tm = setTimeout(() => { const f = document.activeElement && document.activeElement.dataset.cv, pos = document.activeElement && document.activeElement.selectionStart; drawSec('cv'); const el = f && $(`[data-cv="${f}"]`, box); if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch (x) {} } }, 500); });
  box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const sk = S.cv.skills = arr(S.cv.skills);
    if (b.dataset.cvs != null) S.cv.summary = arr(w.cv.summary)[+b.dataset.cvs] || '';
    else if (b.dataset.cva) { if (!sk.includes(b.dataset.cva) && sk.length < 16) sk.push(b.dataset.cva); }
    else if (b.dataset.cvk) S.cv.skills = sk.filter(s => s !== b.dataset.cvk);
    else if (b.dataset.cvp) { window.print(); return; }
    else if (b.dataset.cvclr) { if (!confirm('نمسح بيانات السيرة من هالجهاز؟')) return; S.cv = {}; }
    else return;
    save(); drawSec('cv'); });
};
/* 8 · interviews */
const hasKey = (ans, key) => { const a = norm(ans); return arr(key).some(k => k && a.includes(norm(k))); };
WS.interview = w => !w.interview.length ? '<div class="empty">ما فيه أسئلة مقابلات مضافة.</div>' : `<div class="ivl">${w.interview.map((q, i) => { const r = (S.iv[w.id] || {})[i] || {}, done = typeof r.s === 'number';
  return `<details class="wc iv" ${done || i === 0 ? '' : ''}><summary><span>${i + 1}. ${bd(q.q)}</span>${done ? `<em>${Math.round(r.s * 100)}%</em>` : ''}</summary>
    <textarea data-iva="${i}" maxlength="1200" placeholder="اكتب إجابتك كأنك في المقابلة…">${esc(r.a || '')}</textarea>
    <div style="margin-top:8px"><button type="button" class="wbtn sm" data-ivc="${i}">قيّم إجابتي</button></div>
    ${r.show ? `<div class="ivres"><b>النقاط المتوقعة في إجابتك</b> <small class="wmuted">(علّم اللي غطيتها)</small><div class="keys">${arr(q.keys).map((k, x) => `<label><input type="checkbox" data-ivk="${i}" data-x="${x}" ${arr(r.k)[x] ? 'checked' : ''}> ${esc(arr(k)[0])}</label>`).join('')}</div>
      <p style="margin-top:8px"><b>نموذج إجابة:</b> ${bd(q.model)}</p><p class="score" style="margin-top:6px">${Math.round((r.s || 0) * 100)}%</p></div>` : ''}</details>`; }).join('')}</div>`;
WI.interview = (w, box) => {
  box.addEventListener('input', e => { const i = e.target.dataset.iva; if (i == null) return; const R = S.iv[w.id] || (S.iv[w.id] = {}); R[i] = Object.assign(R[i] || {}, { a: e.target.value.slice(0, 1200) }); save(); });
  box.addEventListener('click', e => { const b = e.target.closest('[data-ivc]'); if (!b) return; const i = +b.dataset.ivc, q = w.interview[i], R = S.iv[w.id] || (S.iv[w.id] = {}), r = R[i] = R[i] || {};
    if (!(r.a || '').trim() || r.a.trim().length < 15) { toast('اكتب إجابة أطول شوي أول'); return; }
    r.k = arr(q.keys).map(k => hasKey(r.a, k)); r.s = r.k.filter(Boolean).length / Math.max(1, r.k.length); r.show = 1; save(); drawSec('interview'); const d = $$('details', box)[i]; if (d) d.open = true; });
  box.addEventListener('change', e => { const c = e.target.closest('[data-ivk]'); if (!c) return; const i = +c.dataset.ivk, r = S.iv[w.id][i]; r.k = arr(r.k); r.k[+c.dataset.x] = c.checked; r.s = r.k.filter(Boolean).length / Math.max(1, w.interview[i].keys.length); save(); drawSec('interview'); const d = $$('details', box)[i]; if (d) d.open = true; });
};
/* 9 · opportunities */
WS.opps = w => `<div class="wops">${w.opps.map(o => { const u = safeUrl(o.url); return u ? `<a class="wc wop" href="${esc(u)}"${extA(u)}><b>${esc(o.t)}</b><small>${bd(o.d)}</small><span class="lnk">${/^https/.test(u) ? 'افتح الموقع <i class="g g-ext" aria-hidden="true"></i>' : 'افتح <i class="g g-go" aria-hidden="true"></i>'}</span></a>` : ''; }).join('') || '<div class="empty">ما فيه فرص مضافة.</div>'}</div>`;
/* 10 · achievements */
const ATY = ['مشروع', 'دورة', 'شهادة', 'تطوع', 'مسابقة', 'تدريب'];
WS.gallery = w => { const mine = S.ach.filter(a => !a.w || a.w === w.id), other = S.ach.length - mine.length;
  return `<details class="wc achf"><summary style="cursor:pointer;font-weight:700">+ أضف إنجاز</summary><div style="margin-top:12px"><div class="row"><label class="field"><span>العنوان</span><input id="aT" maxlength="80" placeholder="مثلاً: خطة تسويقية لمشروع طلابي"></label>
    <label class="field"><span>النوع</span><select id="aY">${ATY.map(t => `<option>${t}</option>`).join('')}</select></label></div>
    <div class="row"><label class="field"><span>التاريخ</span><input id="aD" type="month"></label><label class="field"><span>رابط (اختياري، https)</span><input id="aL" type="url" dir="ltr" maxlength="200" placeholder="https://"></label></div>
    <label class="field"><span>وصف قصير</span><textarea id="aS" maxlength="300" placeholder="وش سويت ووش كانت النتيجة؟"></textarea></label>
    <button type="button" class="wbtn" data-ach="add">أضف للمعرض</button></div></details>
    ${mine.length ? `<div class="gal">${mine.map(a => `<article class="wc ach"><button type="button" class="x" data-ach="del" data-id="${esc(a.id)}" aria-label="احذف"><i class="g g-x" aria-hidden="true"></i></button><span class="ty">${esc(a.type)}${a.date ? ' · ' + esc(a.date) : ''}</span><b>${esc(a.title)}</b>${a.desc ? `<small>${esc(a.desc)}</small>` : ''}${safeUrl(a.link) ? `<a class="lnk wmuted" style="font-size:.8rem" href="${esc(a.link)}" target="_blank" rel="noopener noreferrer">الرابط <i class="g g-ext" aria-hidden="true"></i></a>` : ''}</article>`).join('')}</div>`
      : '<div class="empty">معرضك فاضي. أضف مشروع جامعي أو دورة أو تطوع، وتطلع هنا وفي سيرتك.</div>'}
    ${other ? `<p class="wmuted" style="margin-top:8px;font-size:.85rem">وعندك ${other} إنجاز في عوالم ثانية، تشوفها كلها في ملفك المهني.</p>` : ''}`; };
WI.gallery = (w, box) => box.addEventListener('click', e => { const b = e.target.closest('[data-ach]'); if (!b) return;
  if (b.dataset.ach === 'add') { const t = $('#aT', box).value.trim(); if (t.length < 3) { toast('اكتب عنوان الإنجاز'); return; } const l = $('#aL', box).value.trim();
    if (l && !safeUrl(l)) { toast('الرابط لازم يبدأ بـ https://'); return; }
    if (S.ach.length >= 60) { toast('وصلت الحد (60 إنجاز)'); return; }
    S.ach.unshift({ id: Date.now().toString(36), w: w.id, title: t.slice(0, 80), type: ATY.includes($('#aY', box).value) ? $('#aY', box).value : 'مشروع', date: /^\d{4}-\d{2}$/.test($('#aD', box).value) ? $('#aD', box).value : '', link: l, desc: $('#aS', box).value.trim().slice(0, 300) });
    save(); toast('انضاف لمعرضك'); }
  else if (b.dataset.ach === 'del') { if (!confirm('نحذف هالإنجاز؟')) return; S.ach = S.ach.filter(a => a.id !== b.dataset.id); save(); }
  drawSec('gallery'); });
/* discover clicks (target job) */
WI.discover = (w, box) => box.addEventListener('click', e => { const b = e.target.closest('[data-tgt]'); if (!b) return;
  S.target = { w: w.id, job: b.dataset.tgt }; S.major = S.major || w.id; CUR.job[w.id] = b.dataset.tgt; save(); toast('صارت وظيفتك المستهدفة'); drawSec('discover'); drawSec('skills'); drawSec('cv'); });

/* 6 · simulations: one engine per kind */
const SIMS = {};
const simDone = (w, score) => { const p = S.sim[w.id] || {}; S.sim[w.id] = { done: 1, best: Math.max(p.best || 0, Math.round(score)), last: Math.round(score), n: (p.n || 0) + 1, t: Date.now() }; save(); };
const SS = {};   // run state per world (in memory)
WS.sim = w => { const k = w.sim && SIMS[w.sim.type]; if (!k) return '<div class="empty">ما فيه محاكاة لهذا العالم.</div>'; const b = S.sim[w.id];
  return `${b ? `<p class="wmuted" style="margin-bottom:10px;font-size:.88rem">أفضل نتيجة لك: <b class="num">${b.best}%</b> · المحاولات: <span class="num">${b.n}</span></p>` : ''}<div class="wc sim" id="simbox">${k.draw(w)}</div>`; };
WI.sim = (w, box) => { const k = w.sim && SIMS[w.sim.type]; if (!k) return; const re = () => { $('#simbox', box).innerHTML = k.draw(w); }; k.wire(w, box, re); };

/* decisions (business administration) */
SIMS.decisions = {
  draw(w) { const s = w.sim, st = SS[w.id] || (SS[w.id] = { i: 0, k: arr(s.kpis).map(() => 50), pick: null, log: [] }), steps = arr(s.steps);
    const kp = `<div class="kpis">${arr(s.kpis).map((t, i) => `<div class="kpi"><small>${esc(t)}</small><b>${st.k[i]}</b><i><em style="width:${st.k[i]}%"></em></i></div>`).join('')}</div>`;
    if (st.i >= steps.length) { const avg = Math.round(st.k.reduce((a, b) => a + b, 0) / st.k.length), hi = st.k.indexOf(Math.max(...st.k)), lo = st.k.indexOf(Math.min(...st.k));
      return `${kp}<h3 style="font-family:var(--w-hfont)">النتيجة: <span class="score">${avg}%</span></h3><p style="margin-top:6px">أقوى مؤشر عندك: <b>${esc(s.kpis[hi])}</b>، وأضعفها: <b>${esc(s.kpis[lo])}</b>. المدير الناجح يوازن بين الأربعة بدل ما يكسب واحد على حساب الباقي.</p>
        <div style="margin-top:12px"><button type="button" class="wbtn" data-sim="again">أعد المحاكاة</button></div>`; }
    const sc = steps[st.i];
    return `${kp}<p class="wmuted num" style="font-size:.82rem">الموقف ${st.i + 1} من ${steps.length}</p><p class="scen">${bd(sc.s)}</p>
      <div class="sopts">${arr(sc.o).map((o, i) => `<button type="button" data-so="${i}" ${st.pick != null ? 'disabled' : ''} style="${st.pick === i ? 'border-color:var(--w-a);background:var(--w-soft)' : ''}">${bd(o.t)}</button>`).join('')}</div>
      ${st.pick != null ? `<div class="fb">${bd(sc.o[st.pick].f)}<div class="delta">${arr(sc.o[st.pick].d).map((d, i) => `<span class="${d > 0 ? 'up' : d < 0 ? 'dn' : ''}">${esc(s.kpis[i])} ${d > 0 ? '+' : ''}${d}</span>`).join('')}</div></div><div style="margin-top:10px"><button type="button" class="wbtn" data-sim="next">${st.i + 1 < steps.length ? 'الموقف التالي <i class="g g-go" aria-hidden="true"></i>' : 'النتيجة'}</button></div>` : ''}`; },
  wire(w, box, re) { box.addEventListener('click', e => { const b = e.target.closest('[data-so],[data-sim]'); if (!b) return; const st = SS[w.id], s = w.sim;
    if (b.dataset.sim === 'again') SS[w.id] = null;
    else if (b.dataset.sim === 'next') { st.i++; st.pick = null; if (st.i >= s.steps.length) simDone(w, st.k.reduce((a, c) => a + c, 0) / st.k.length); }
    else { if (st.pick != null) return; st.pick = +b.dataset.so; arr(s.steps[st.i].o[st.pick].d).forEach((d, i) => { st.k[i] = clamp(st.k[i] + d, 0, 100); }); }
    re(); }); }
};
/* market lab (economics): supply and demand, then a small data set */
SIMS.market = {
  draw(w) { const st = SS[w.id] || (SS[w.id] = { a: 100, c: 20, ans: {} }), d = w.sim.data || {};
    const Q = (st.a - st.c) / 2, P = st.a - Q, X = q => 40 + q * 3.2, Y = p => 230 - p * 1.6;
    const line = (p0, slope) => `M${X(0)} ${Y(p0)} L${X(100)} ${Y(p0 + slope * 100)}`;
    const qs = arr(d.qs), mx = Math.max(...arr(d.qty), 1);
    return `<div class="tabs2"><span class="wchip" aria-pressed="true">١ · العرض والطلب</span><span class="wchip">٢ · تحليل بيانات</span></div>
    <div class="sgrid"><div><label class="field"><span>الطلب (رغبة الناس بالشراء): <b class="num">${st.a}</b></span><input type="range" min="60" max="140" step="5" value="${st.a}" data-mk="a"></label>
      <label class="field"><span>العرض (تكلفة الإنتاج): <b class="num">${st.c}</b></span><input type="range" min="0" max="60" step="5" value="${st.c}" data-mk="c"></label>
      <div class="fb">السعر التوازني <b class="num">${fmt2(P)}</b> والكمية <b class="num">${fmt2(Q)}</b>.<br>${st.a > 100 ? 'زيادة الطلب رفعت السعر والكمية معاً.' : st.a < 100 ? 'انخفاض الطلب خفّض السعر والكمية.' : ''} ${st.c > 20 ? 'ارتفاع التكلفة رفع السعر وقلّل الكمية.' : st.c < 20 ? 'انخفاض التكلفة خفّض السعر وزاد الكمية.' : ''}</div>
      <p class="wmuted" style="font-size:.78rem;margin-top:6px">نموذج خطي تعليمي مبسط: الطلب P = الطلب − Q، والعرض P = التكلفة + Q.</p></div>
      <div class="sdk"><svg viewBox="0 0 380 250" role="img" aria-label="منحنى العرض والطلب"><path d="M40 10V230H370" fill="none" stroke="var(--w-muted)"/>
        <path d="${line(st.a, -1)}" stroke="var(--w-a)" stroke-width="3"/><path d="${line(st.c, 1)}" stroke="var(--w-b)" stroke-width="3"/>
        <path d="M${X(Q)} ${Y(P)}V230M40 ${Y(P)}H${X(Q)}" stroke="var(--w-muted)" stroke-dasharray="4 4"/><circle cx="${X(Q)}" cy="${Y(P)}" r="7" fill="var(--w-ink)"/>
        <text x="${X(96)}" y="${Y(st.a - 96) - 6}" font-size="12" fill="var(--w-a)">الطلب</text><text x="${X(78)}" y="${Y(st.c + 78) - 6}" font-size="12" fill="var(--w-b)">العرض</text>
        <text x="372" y="245" font-size="11" fill="var(--w-muted)" text-anchor="end">الكمية</text><text x="44" y="16" font-size="11" fill="var(--w-muted)">السعر</text></svg></div></div>
    <h3 style="font-family:var(--w-hfont);margin:20px 0 8px">${esc(d.title || '')}</h3>
    <table class="tbl"><thead><tr><th>الشهر</th><th>الكمية</th><th>السعر</th><th></th></tr></thead><tbody>${arr(d.months).map((m, i) => `<tr><td>${esc(m)} <small class="wmuted num">(${i + 1})</small></td><td class="n">${fmt(d.qty[i])}</td><td class="n">${d.price[i]}</td><td style="width:40%"><i style="display:block;height:8px;border-radius:9px;background:var(--w-a);width:${d.qty[i] / mx * 100}%"></i></td></tr>`).join('')}</tbody></table>
    ${qs.map((q, i) => { const a = st.ans[i]; return `<div class="ansrow"><span style="flex:1 1 260px">${i + 1}. ${bd(q.q)}</span><input type="number" step="any" data-mq="${i}" value="${a ? esc(a.v) : ''}" aria-label="الإجابة"> <small>${esc(q.u)}</small> <button type="button" class="wbtn sm" data-mc="${i}">تحقق</button></div>${a ? `<div class="fb ${a.ok ? 'wok' : 'wbad'}" style="margin-top:0">${a.ok ? '<i class="g g-ok" aria-hidden="true"></i> صح. ' : '<i class="g g-no" aria-hidden="true"></i> مو صح. '}<span style="color:var(--w-ink)">${bd(q.e)}</span></div>` : ''}`; }).join('')}`; },
  wire(w, box, re) {
    box.addEventListener('input', e => { const k = e.target.dataset.mk; if (!k) return; SS[w.id][k] = +e.target.value; const y = $('#world').scrollTop; re(); $('#world').scrollTop = y; const el = $(`[data-mk="${k}"]`, box); if (el) el.focus(); });
    box.addEventListener('click', e => { const b = e.target.closest('[data-mc]'); if (!b) return; const i = +b.dataset.mc, q = w.sim.data.qs[i], inp = $(`[data-mq="${i}"]`, box), v = parseFloat(inp.value);
      if (isNaN(v)) { toast('اكتب رقم'); return; } SS[w.id].ans[i] = { v, ok: Math.abs(v - q.a) <= (q.tol || 0) + 1e-9 };
      const A = SS[w.id].ans, n = w.sim.data.qs.length; if (Object.keys(A).length === n) simDone(w, Object.values(A).filter(x => x.ok).length / n * 100); re(); });
  }
};
/* campaign studio (marketing) */
SIMS.campaign = {
  draw(w) { const s = w.sim, st = SS[w.id] || (SS[w.id] = { g: '', a: '', ch: [], al: {}, k: '', m: '', res: null });
    const chs = arr(s.ch).filter(c => st.ch.includes(c.id)), tot = chs.reduce((x, c) => x + (st.al[c.id] || 0), 0);
    return `<div class="sgrid"><div>
      <label class="field"><span>١ · هدف الحملة</span><select data-cp="g"><option value="">اختر</option>${arr(s.goals).map(g => `<option value="${g.id}" ${st.g === g.id ? 'selected' : ''}>${esc(g.t)}</option>`).join('')}</select></label>
      <label class="field"><span>٢ · الجمهور</span><select data-cp="a"><option value="">اختر</option>${arr(s.aud).map(g => `<option value="${g.id}" ${st.a === g.id ? 'selected' : ''}>${esc(g.t)}</option>`).join('')}</select></label>
      <div class="field"><span>٣ · القنوات</span><div class="sug">${arr(s.ch).map(c => `<button type="button" class="wchip" data-cc="${c.id}" aria-pressed="${st.ch.includes(c.id)}">${esc(c.t)}</button>`).join('')}</div></div>
      ${chs.length ? `<div class="field"><span>٤ · توزيع الميزانية (${fmt(s.budget)} ريال) · المجموع <b class="num ${tot === 100 ? 'wok' : 'wbad'}">${tot}%</b></span><div class="alloc">${chs.map(c => `<span>${esc(c.t)}</span><b class="num">${st.al[c.id] || 0}% · ${fmt(s.budget * (st.al[c.id] || 0) / 100)}</b><input type="range" min="0" max="100" step="5" value="${st.al[c.id] || 0}" data-ca2="${c.id}">`).join('')}</div></div>` : ''}
      <label class="field"><span>٥ · مؤشر النجاح الرئيسي</span><select data-cp="k"><option value="">اختر</option>${arr(s.kpis).map(g => `<option value="${g.id}" ${st.k === g.id ? 'selected' : ''}>${esc(g.t)}</option>`).join('')}</select></label>
      <label class="field"><span>٦ · رسالة الإعلان</span><textarea data-cp="m" maxlength="200" placeholder="جملة قصيرة فيها دعوة لإجراء، مثل: جرّب…">${esc(st.m)}</textarea></label>
      <button type="button" class="wbtn" data-cpgo="1">أطلق الحملة وقيّمها</button></div>
      <div>${st.res ? this.result(w, st) : `<div class="brief"><h4>ملخص الحملة</h4><p class="wmuted">عبّي الخطوات وتطلع لك هنا بطاقة الحملة وتقييمها.</p></div>`}</div></div>`; },
  score(w, st) { const s = w.sim, out = [], g = arr(s.goals).find(x => x.id === st.g), chs = arr(s.ch).filter(c => st.ch.includes(c.id)), tot = chs.reduce((x, c) => x + (st.al[c.id] || 0), 0);
    let p = 0;
    if (g && st.k === g.kpi) { p += 25; out.push(['ok', 'المؤشر يناسب الهدف.']); } else out.push(['no', `المؤشر ما يناسب الهدف. لـ«${g ? g.t : 'الهدف'}» الأنسب: ${esc((arr(s.kpis).find(k => g && k.id === g.kpi) || {}).t || '')}.`]);
    const fit = chs.length ? chs.filter(c => arr(c.fit).includes(st.a)).length / chs.length : 0; p += 25 * fit; out.push([fit >= .99 ? 'ok' : 'no', fit >= .99 ? 'كل القنوات توصل لجمهورك.' : 'بعض القنوات ما تناسب هالجمهور.']);
    const good = chs.length ? chs.filter(c => arr(c.good).includes(st.g)).length / chs.length : 0; p += 20 * good; out.push([good >= .99 ? 'ok' : 'no', good >= .99 ? 'القنوات قوية لهذا الهدف.' : 'فيه قنوات أضعف لهذا الهدف.']);
    const mx = chs.length ? Math.max(...chs.map(c => st.al[c.id] || 0)) : 0;
    if (tot === 100 && (chs.length < 2 || mx <= 80)) { p += 10; out.push(['ok', 'الميزانية موزعة بشكل متوازن.']); } else out.push(['no', tot !== 100 ? 'مجموع الميزانية لازم يكون 100%.' : 'قناة وحدة أخذت أكثر من 80% من الميزانية.']);
    const m = st.m.trim(); if (m.length >= 20 && m.length <= 160) { p += 10; out.push(['ok', 'طول الرسالة مناسب.']); } else out.push(['no', 'الرسالة لازم تكون بين 20 و160 حرف.']);
    if (/(جرّب|جرب|اطلب|احصل|سجّل|سجل|زور|اشتر|حمّل|حمل|اكتشف|ذوق|تذوق)/.test(m)) { p += 10; out.push(['ok', 'فيها دعوة لإجراء.']); } else out.push(['no', 'أضف دعوة لإجراء مثل «جرّب» أو «اطلب».']);
    return { p: Math.round(p), out }; },
  result(w, st) { const s = w.sim, r = st.res, g = arr(s.goals).find(x => x.id === st.g), a = arr(s.aud).find(x => x.id === st.a), k = arr(s.kpis).find(x => x.id === st.k);
    return `<div class="brief"><h4>بطاقة حملة «بُنّة»</h4><p><b>الهدف:</b> ${esc(g ? g.t : '—')}<br><b>الجمهور:</b> ${esc(a ? a.t : '—')}<br><b>المؤشر:</b> ${esc(k ? k.t : '—')}</p>
      <div class="sumbar">${arr(s.ch).filter(c => st.ch.includes(c.id)).map((c, i) => `<i title="${esc(c.t)}" style="width:${st.al[c.id] || 0}%;background:${['var(--w-a)', 'var(--w-c)', 'var(--w-b)', 'var(--w-ink)', 'var(--w-muted)'][i % 5]}"></i>`).join('')}</div>
      <p style="font-size:1.05rem;margin:8px 0">«${esc(st.m)}»</p><p class="score">${r.p}%</p>
      <ul style="margin:6px 0 0;padding-inline-start:18px;font-size:.9rem">${r.out.map(([t, x]) => `<li class="${t === 'ok' ? 'wok' : 'wbad'}"><span style="color:var(--w-ink)">${x}</span></li>`).join('')}</ul>
      <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="wbtn sm" data-cpsave="1">أضفها لمعرض إنجازاتي</button></div></div>`; },
  wire(w, box, re) {
    const keep = f => { const y = $('#world').scrollTop; re(); $('#world').scrollTop = y; if (f) { const el = $(f, box); if (el) { el.focus(); if (el.setSelectionRange && el.value) try { el.setSelectionRange(el.value.length, el.value.length); } catch (x) {} } } };
    box.addEventListener('change', e => { const k = e.target.dataset.cp; if (k && k !== 'm') { SS[w.id][k] = e.target.value; SS[w.id].res = null; keep(); } });
    box.addEventListener('input', e => { const st = SS[w.id]; if (e.target.dataset.cp === 'm') { st.m = e.target.value.slice(0, 200); return; } const c = e.target.dataset.ca2; if (c) { st.al[c] = +e.target.value; st.res = null; keep(`[data-ca2="${c}"]`); } });
    box.addEventListener('click', e => { const st = SS[w.id], b = e.target.closest('button'); if (!b) return;
      if (b.dataset.cc) { const i = st.ch.indexOf(b.dataset.cc); if (i >= 0) { st.ch.splice(i, 1); delete st.al[b.dataset.cc]; } else st.ch.push(b.dataset.cc);
        const n = st.ch.length; st.ch.forEach((c, x) => { st.al[c] = n ? Math.floor(100 / n / 5) * 5 + (x === 0 ? 100 - Math.floor(100 / n / 5) * 5 * n : 0) : 0; }); st.res = null; keep(); }
      else if (b.dataset.cpgo) { if (!st.g || !st.a || !st.k || !st.ch.length) { toast('كمّل كل الخطوات أول'); return; } st.res = this.score(w, st); simDone(w, st.res.p); keep(); }
      else if (b.dataset.cpsave) { if (S.ach.length >= 60) return; const g = arr(w.sim.goals).find(x => x.id === st.g); S.ach.unshift({ id: Date.now().toString(36), w: w.id, title: 'حملة تسويقية افتراضية: ' + (g ? g.t : ''), type: 'مشروع', date: new Date().toISOString().slice(0, 7), link: '', desc: `رسالة: «${st.m.slice(0, 120)}» · تقييم الاستوديو ${st.res.p}%` }); save(); toast('انضافت لمعرضك'); drawSec('gallery'); }
    });
  }
};
/* risk matrix (insurance) */
const TRT = [['avoid', 'تجنّب'], ['reduce', 'تخفيف'], ['transfer', 'نقل (تأمين)'], ['accept', 'قبول']];
const heat = v => v >= 15 ? '#C93A4A' : v >= 9 ? '#E08A2E' : v >= 5 ? '#D9B23B' : '#3E9B6E';
SIMS.matrix = {
  draw(w) { const R = arr(w.sim.risks), st = SS[w.id] || (SS[w.id] = { v: R.map(() => ({ p: 0, i: 0, t: '' })), done: false });
    const cells = []; for (let i = 5; i >= 1; i--) { cells.push(`<div class="lb">${i}</div>`); for (let p = 1; p <= 5; p++) { const hits = st.v.map((x, k) => x.p === p && x.i === i ? k + 1 : 0).filter(Boolean); cells.push(`<div style="background:${heat(p * i)};opacity:${hits.length ? 1 : .35}">${hits.join('،')}</div>`); } }
    cells.push('<div class="lb"></div>', ...[1, 2, 3, 4, 5].map(p => `<div class="lb">${p}</div>`));
    const sel = (k, f, n) => `<select data-rk="${k}" data-f="${f}" ${st.done ? 'disabled' : ''}><option value="0">—</option>${Array.from({ length: n }, (_, x) => `<option ${st.v[k][f] === x + 1 ? 'selected' : ''}>${x + 1}</option>`).join('')}</select>`;
    let score = 0; if (st.done) R.forEach((r, k) => { const v = st.v[k]; score += (Math.abs(v.p - r.p) <= 1 ? 1 : 0) + (Math.abs(v.i - r.i) <= 1 ? 1 : 0) + (v.t === r.tr ? 1 : 0); });
    return `<div class="sgrid"><div>${R.map((r, k) => `<div class="risk"><b>${k + 1}. ${bd(r.t)}</b><div class="rr"><label>الاحتمالية ${sel(k, 'p', 5)}</label><label>الأثر ${sel(k, 'i', 5)}</label>
        <select data-rk="${k}" data-f="t" ${st.done ? 'disabled' : ''}><option value="">المعالجة</option>${TRT.map(([v, t]) => `<option value="${v}" ${st.v[k].t === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
        ${st.done ? `<div class="fb" style="margin-top:8px">النموذج: احتمالية <b class="num">${r.p}</b> · أثر <b class="num">${r.i}</b> · ${TRT.find(x => x[0] === r.tr)[1]}. ${bd(r.e)}</div>` : ''}</div>`).join('')}
      <div style="display:flex;gap:8px;flex-wrap:wrap">${st.done ? `<span class="score">${Math.round(score / (R.length * 3) * 100)}%</span><button type="button" class="wbtn" data-mx="again">أعد</button>` : '<button type="button" class="wbtn" data-mx="go">قارن بتقييم النموذج</button>'}</div></div>
      <div><p class="wmuted" style="font-size:.85rem;margin-bottom:6px">مصفوفتك: الأرقام = رقم الخطر. العمود الاحتمالية، والصف الأثر.</p><div class="mx">${cells.join('')}</div>
      <p class="wmuted" style="font-size:.78rem;margin-top:8px">الدرجة = الاحتمالية × الأثر. القريب من النموذج بفارق 1 ينحسب صح.</p></div></div>`; },
  wire(w, box, re) {
    box.addEventListener('change', e => { const s = e.target.closest('[data-rk]'); if (!s) return; const v = SS[w.id].v[+s.dataset.rk]; v[s.dataset.f] = s.dataset.f === 't' ? s.value : +s.value; const y = $('#world').scrollTop; re(); $('#world').scrollTop = y; });
    box.addEventListener('click', e => { const b = e.target.closest('[data-mx]'); if (!b) return; const st = SS[w.id];
      if (b.dataset.mx === 'again') SS[w.id] = null;
      else { if (st.v.some(x => !x.p || !x.i || !x.t)) { toast('قيّم كل المخاطر أول'); return; } st.done = true; let sc = 0; w.sim.risks.forEach((r, k) => { const v = st.v[k]; sc += (Math.abs(v.p - r.p) <= 1) + (Math.abs(v.i - r.i) <= 1) + (v.t === r.tr); }); simDone(w, sc / (w.sim.risks.length * 3) * 100); }
      re(); });
  }
};
/* accounting lab: find the errors, then classify the accounts */
SIMS.ledger = {
  draw(w) { const s = w.sim, st = SS[w.id] || (SS[w.id] = { tab: 0, e: {}, a: {}, ce: false, ca: false });
    const tabs = `<div class="tabs2"><button type="button" class="wchip" data-lt="0" aria-pressed="${st.tab === 0}">١ · اكتشف الأخطاء</button><button type="button" class="wchip" data-lt="1" aria-pressed="${st.tab === 1}">٢ · صنّف الحسابات</button></div>`;
    if (st.tab === 0) { const E = arr(s.entries), ok = E.filter((x, i) => (st.e[i] || '') === x.err).length;
      return `${tabs}<p class="wmuted" style="font-size:.88rem">دفتر يومية لشركة افتراضية. لكل قيد اختر: صحيح، أو نوع الخطأ.</p>
        <div class="ent h"><div>العملية</div><div>مدين</div><div>دائن</div><div>المبلغ</div><div>الحكم</div></div>
        ${E.map((x, i) => `<div class="ent"><div>${bd(x.t)}</div><div>${esc(x.dr)}</div><div>${esc(x.cr)}</div><div class="amt">${fmt(x.amt)}</div><div><select data-le="${i}" ${st.ce ? 'disabled' : ''}>${arr(s.errTypes).map(t => `<option value="${t.id}" ${(st.e[i] || '') === t.id ? 'selected' : ''}>${esc(t.t)}</option>`).join('')}</select></div></div>
          ${st.ce ? `<div class="fb ${(st.e[i] || '') === x.err ? 'wok' : 'wbad'}" style="margin:4px 0 8px">${(st.e[i] || '') === x.err ? '<i class="g g-ok" aria-hidden="true"></i>' : '<i class="g g-no" aria-hidden="true"></i>'} <span style="color:var(--w-ink)">${bd(x.e)}</span></div>` : ''}`).join('')}
        <div style="margin-top:12px;display:flex;gap:8px;align-items:center;flex-wrap:wrap">${st.ce ? `<span class="score">${ok}/${E.length}</span><button type="button" class="wbtn" data-lr="e">أعد</button><button type="button" class="wbtn ghost" data-lt="1">التالي: صنّف الحسابات <i class="g g-go" aria-hidden="true"></i></button>` : '<button type="button" class="wbtn" data-lc="e">صحّح الدفتر</button>'}</div>`; }
    const A = arr(s.accounts), ok = A.filter((x, i) => st.a[i] === x.s).length;
    return `${tabs}<p class="wmuted" style="font-size:.88rem">في أي قائمة مالية يظهر كل حساب؟</p>
      <div class="fgrid">${A.map((x, i) => `<div class="wc fld" style="padding:12px"><b>${esc(x.t)}</b><div class="sug" style="margin-top:6px">${arr(s.stmts).map(t => `<button type="button" class="wchip" data-la="${i}" data-v="${t.id}" aria-pressed="${st.a[i] === t.id}" ${st.ca ? 'disabled' : ''}>${esc(t.t)}</button>`).join('')}</div>
        ${st.ca ? `<small class="${st.a[i] === x.s ? 'wok' : 'wbad'}">${st.a[i] === x.s ? '<i class="g g-ok" aria-hidden="true"></i> صح' : '<i class="g g-no" aria-hidden="true"></i> الصحيح: ' + esc(arr(s.stmts).find(t => t.id === x.s).t)}</small>` : ''}</div>`).join('')}</div>
      <div style="margin-top:12px;display:flex;gap:8px;align-items:center">${st.ca ? `<span class="score">${ok}/${A.length}</span><button type="button" class="wbtn" data-lr="a">أعد</button>` : '<button type="button" class="wbtn" data-lc="a">تحقق</button>'}</div>`; },
  wire(w, box, re) {
    const keep = () => { const y = $('#world').scrollTop; re(); $('#world').scrollTop = y; };
    const fin = () => { const st = SS[w.id], s = w.sim; if (st.ce && st.ca) { const a = s.entries.filter((x, i) => (st.e[i] || '') === x.err).length, b = s.accounts.filter((x, i) => st.a[i] === x.s).length; simDone(w, (a + b) / (s.entries.length + s.accounts.length) * 100); } };
    box.addEventListener('change', e => { const s = e.target.closest('[data-le]'); if (s) SS[w.id].e[+s.dataset.le] = s.value; });
    box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const st = SS[w.id];
      if (b.dataset.lt != null) st.tab = +b.dataset.lt;
      else if (b.dataset.la != null) st.a[+b.dataset.la] = b.dataset.v;
      else if (b.dataset.lc === 'e') { st.ce = true; fin(); } else if (b.dataset.lc === 'a') { if (Object.keys(st.a).length < w.sim.accounts.length) { toast('صنّف كل الحسابات أول'); return; } st.ca = true; fin(); }
      else if (b.dataset.lr === 'e') { st.ce = false; st.e = {}; } else if (b.dataset.lr === 'a') { st.ca = false; st.a = {}; }
      else return; keep(); });
  }
};
/* credit files (banking) */
const DEC = [['approve', 'موافقة'], ['cond', 'موافقة بشرط'], ['decline', 'رفض']];
SIMS.credit = {
  draw(w) { const s = w.sim, F = arr(s.files), st = SS[w.id] || (SS[w.id] = { v: {}, done: {} });
    return F.map((f, i) => { const v = st.v[i] || {}, dn = st.done[i], real = (f.obl + f.req) / f.sal * 100, okR = dn && Math.abs((v.r || 0) - real) <= .6, okD = dn && v.d === f.ans;
      return `<div class="cfile"><b>${esc(f.n)}</b><dl><div><dt>الراتب الشهري</dt><dd>${fmt(f.sal)}</dd></div><div><dt>التزامات قائمة</dt><dd>${fmt(f.obl)}</dd></div><div><dt>القسط المطلوب</dt><dd>${fmt(f.req)}</dd></div><div><dt>مدة الخدمة</dt><dd>${f.mon} شهر</dd></div></dl>
        <p style="font-size:.88rem">السجل الائتماني: <b>${esc(f.hist)}</b></p>
        <div class="ansrow"><label>نسبة الاستقطاع % <input type="number" step="0.1" data-cr="${i}" value="${v.r != null ? v.r : ''}" ${dn ? 'disabled' : ''}></label>
          <select data-cd="${i}" ${dn ? 'disabled' : ''} style="border:1px solid var(--w-line);background:var(--w-soft);border-radius:9px;padding:6px 8px;color:var(--w-ink)"><option value="">القرار</option>${DEC.map(([k, t]) => `<option value="${k}" ${v.d === k ? 'selected' : ''}>${t}</option>`).join('')}</select>
          ${dn ? '' : `<button type="button" class="wbtn sm" data-cg="${i}">اعتمد القرار</button>`}</div>
        ${dn ? `<div class="fb"><span class="${okR ? 'wok' : 'wbad'}">${okR ? '<i class="g g-ok" aria-hidden="true"></i>' : '<i class="g g-no" aria-hidden="true"></i>'} النسبة: ${fmt2(real)}%</span> · <span class="${okD ? 'wok' : 'wbad'}">${okD ? '<i class="g g-ok" aria-hidden="true"></i>' : '<i class="g g-no" aria-hidden="true"></i>'} القرار: ${DEC.find(x => x[0] === f.ans)[1]}</span><br>${bd(f.e)}</div>` : ''}</div>`; }).join('') +
      (Object.keys(st.done).length === F.length ? `<div style="display:flex;gap:8px;align-items:center"><span class="score">${Math.round(this.pts(w) * 100)}%</span><button type="button" class="wbtn" data-crr="1">أعد الملفات</button></div>` : ''); },
  pts(w) { const st = SS[w.id], F = w.sim.files; let p = 0; F.forEach((f, i) => { const v = st.v[i] || {}; p += (Math.abs((v.r || 0) - (f.obl + f.req) / f.sal * 100) <= .6 ? .5 : 0) + (v.d === f.ans ? .5 : 0); }); return p / F.length; },
  wire(w, box, re) {
    box.addEventListener('input', e => { const i = e.target.dataset.cr; if (i == null) return; const v = SS[w.id].v[i] = SS[w.id].v[i] || {}; v.r = parseFloat(e.target.value); });
    box.addEventListener('change', e => { const i = e.target.dataset.cd; if (i == null) return; const v = SS[w.id].v[i] = SS[w.id].v[i] || {}; v.d = e.target.value; });
    box.addEventListener('click', e => { const b = e.target.closest('[data-cg],[data-crr]'); if (!b) return; const st = SS[w.id];
      if (b.dataset.crr) SS[w.id] = null;
      else { const i = +b.dataset.cg, v = st.v[i] || {}; if (isNaN(v.r) || v.r == null || !v.d) { toast('احسب النسبة واختر القرار'); return; } st.done[i] = 1; if (Object.keys(st.done).length === w.sim.files.length) simDone(w, this.pts(w) * 100); }
      const y = $('#world').scrollTop; re(); $('#world').scrollTop = y; });
  }
};
/* virtual portfolio (finance and investment) */
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
SIMS.portfolio = {
  draw(w) { const s = w.sim, A = arr(s.assets), st = SS[w.id] || (SS[w.id] = { al: Object.fromEntries(A.map((a, i) => [a.id, [10, 30, 30, 10, 20][i] || 0])), run: null, ans: {} });
    const tot = A.reduce((x, a) => x + (st.al[a.id] || 0), 0), er = A.reduce((x, a) => x + (st.al[a.id] || 0) / 100 * a.r, 0), vol = Math.sqrt(A.reduce((x, a) => x + Math.pow((st.al[a.id] || 0) / 100 * a.v, 2), 0)), mx = Math.max(...A.map(a => st.al[a.id] || 0));
    let chart = '';
    if (st.run) { const vals = st.run.v, lo = Math.min(...vals), hi = Math.max(...vals), X = i => 40 + i * (320 / s.years), Y = v => 200 - (v - lo) / Math.max(1, hi - lo) * 170;
      chart = `<svg viewBox="0 0 380 230" role="img" aria-label="قيمة المحفظة"><path d="M40 10V205H370" fill="none" stroke="var(--w-line)"/><path d="M${vals.map((v, i) => `${X(i)} ${Y(v)}`).join(' L')}" fill="none" stroke="var(--w-a)" stroke-width="3" class="draw" style="--len:700"/>
        ${vals.map((v, i) => `<circle cx="${X(i)}" cy="${Y(v)}" r="3" fill="var(--w-b)"/>`).join('')}<text x="40" y="222" font-size="11" fill="var(--w-muted)">السنة 0</text><text x="370" y="222" font-size="11" fill="var(--w-muted)" text-anchor="end">السنة ${s.years}</text></svg>
        <div class="kpis"><div class="kpi"><small>القيمة النهائية</small><b>${fmt(vals[vals.length - 1])}</b></div><div class="kpi"><small>أسوأ سنة</small><b class="${st.run.worst < 0 ? 'wbad' : ''}">${fmt2(st.run.worst)}%</b></div><div class="kpi"><small>أفضل سنة</small><b>${fmt2(st.run.best)}%</b></div><div class="kpi"><small>العائد السنوي المركب</small><b>${fmt2(st.run.cagr)}%</b></div></div>`; }
    return `<div class="sgrid"><div><p class="wmuted" style="font-size:.85rem">المبلغ: <b class="num">${fmt(s.cash)}</b> ريال افتراضية · المجموع <b class="num ${tot === 100 ? 'wok' : 'wbad'}">${tot}%</b></p>
      <div class="alloc">${A.map(a => `<span>${esc(a.t)} <small class="wmuted num">(عائد ${a.r}% · تذبذب ${a.v}%)</small></span><b class="num">${st.al[a.id] || 0}%</b><input type="range" min="0" max="100" step="5" value="${st.al[a.id] || 0}" data-pa="${a.id}">`).join('')}</div>
      <div class="sumbar">${A.map((a, i) => `<i style="width:${st.al[a.id] || 0}%;background:${['var(--w-muted)', 'var(--w-b)', 'var(--w-a)', '#E5484D', 'var(--w-ink)'][i % 5]}"></i>`).join('')}</div>
      <div class="fb">العائد المتوقع للمحفظة <b class="num">${fmt2(er)}%</b> سنوياً، والتذبذب التقريبي <b class="num">${fmt2(vol)}%</b>. ${mx > 60 ? '<i class="g g-warn" aria-hidden="true"></i> أكثر من 60% في فئة وحدة: التنويع ضعيف.' : 'التنويع معقول.'}</div>
      <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="wbtn" data-pr="1" ${tot === 100 ? '' : 'disabled'}>${st.run ? 'شغّل سيناريو ثاني' : 'شغّل المحاكاة'}</button></div>
      <p class="wmuted" style="font-size:.76rem;margin-top:8px">افتراضات تعليمية ثابتة وعوائد عشوائية لكل سنة. ليست بيانات سوق ولا توصية استثمارية.</p></div>
      <div>${chart || '<div class="brief"><h4>محفظتك</h4><p class="wmuted">وزّع النسب لين المجموع 100% وشغّل المحاكاة.</p></div>'}</div></div>
      <h3 style="font-family:var(--w-hfont);margin:20px 0 8px">تحدي التقييم</h3>
      ${arr(s.val).map((q, i) => { const a = st.ans[i]; return `<div class="ansrow"><span style="flex:1 1 260px">${i + 1}. ${bd(q.q)}</span><input type="number" step="any" data-pq="${i}" value="${a ? esc(a.v) : ''}" aria-label="الإجابة"> <small>${esc(q.u)}</small> <button type="button" class="wbtn sm" data-pc="${i}">تحقق</button></div>${a ? `<div class="fb ${a.ok ? 'wok' : 'wbad'}" style="margin-top:0">${a.ok ? '<i class="g g-ok" aria-hidden="true"></i> صح. ' : '<i class="g g-no" aria-hidden="true"></i> مو صح. '}<span style="color:var(--w-ink)">${bd(q.e)}</span></div>` : ''}`; }).join('')}`; },
  wire(w, box, re) {
    const keep = f => { const y = $('#world').scrollTop; re(); $('#world').scrollTop = y; if (f) { const el = $(f, box); if (el) el.focus(); } };
    box.addEventListener('input', e => { const a = e.target.dataset.pa; if (!a) return; SS[w.id].al[a] = +e.target.value; keep(`[data-pa="${a}"]`); });
    box.addEventListener('click', e => { const b = e.target.closest('[data-pr],[data-pc]'); if (!b) return; const st = SS[w.id], s = w.sim;
      if (b.dataset.pr) { const r = rng(Date.now()), nrm = () => { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
        let val = s.cash; const vs = [val], ys = [];
        for (let y = 0; y < s.years; y++) { let g = 0; arr(s.assets).forEach(a => { g += (st.al[a.id] || 0) / 100 * (a.r + a.v * nrm()); }); ys.push(g); val *= 1 + g / 100; vs.push(val); }
        st.run = { v: vs, worst: Math.min(...ys), best: Math.max(...ys), cagr: (Math.pow(val / s.cash, 1 / s.years) - 1) * 100 }; keep(); return; }
      const i = +b.dataset.pc, q = s.val[i], v = parseFloat($(`[data-pq="${i}"]`, box).value); if (isNaN(v)) { toast('اكتب رقم'); return; }
      st.ans[i] = { v, ok: Math.abs(v - q.a) <= (q.tol || 0) + 1e-9 }; if (Object.keys(st.ans).length === s.val.length) simDone(w, Object.values(st.ans).filter(x => x.ok).length / s.val.length * 100); keep(); });
  }
};

/* lab: tabs of small tasks, all from data (social sciences). kinds: mcq, multi, num, order, class, table, stroop */
const LAB = {};
const labScore = (it, a) => {
  if (a == null) return null;
  if (it.k === 'mcq') return a === it.a ? 1 : 0;
  if (it.k === 'num') return Math.abs(a - it.a) <= (it.tol || 0) + 1e-9 ? 1 : 0;
  if (it.k === 'multi') { const A = new Set(arr(it.a)), B = new Set(arr(a)); const inter = [...B].filter(x => A.has(x)).length, uni = new Set([...A, ...B]).size; return uni ? inter / uni : 0; }
  if (it.k === 'order') { const o = arr(it.o); return arr(a).filter((x, i) => x === i).length / Math.max(1, o.length); }
  if (it.k === 'class') { const its = arr(it.items); return its.filter((x, i) => arr(a)[i] === x[1]).length / Math.max(1, its.length); }
  return null;
};
const scorable = it => ['mcq', 'num', 'multi', 'order', 'class'].includes(it.k);
SIMS.lab = {
  st(w) { return SS[w.id] || (SS[w.id] = { tab: 0, a: {}, chk: {}, ord: {}, stroop: null }); },
  draw(w) { const s = w.sim, tabs = arr(s.tabs), st = this.st(w), T0 = tabs[st.tab] || tabs[0]; if (!T0) return '<div class="empty">ما فيه محطات مضافة.</div>';
    const done = ti => arr(tabs[ti].items).every((it, i) => !scorable(it) || st.chk[ti + ':' + i]);
    const tabScore = ti => { const xs = arr(tabs[ti].items).map((it, i) => scorable(it) && st.chk[ti + ':' + i] ? labScore(it, st.a[ti + ':' + i]) : null).filter(x => x != null); return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null; };
    const head = `<div class="tabs2">${tabs.map((t, i) => { const sc = tabScore(i); return `<button type="button" class="wchip" data-lt="${i}" aria-pressed="${i === st.tab}">${i + 1} · ${esc(t.t)}${done(i) && sc != null ? ` <b class="num">${Math.round(sc * 100)}%</b>` : ''}</button>`; }).join('')}</div>`;
    const body = arr(T0.items).map((it, i) => this.item(w, st, st.tab, i, it)).join('');
    const sc = tabScore(st.tab);
    return `${head}${T0.intro ? `<p class="scen">${bd(T0.intro)}</p>` : ''}${body}
      ${done(st.tab) && sc != null ? `<div class="fb" style="margin-top:12px">نتيجة المحطة: <span class="score">${Math.round(sc * 100)}%</span> <button type="button" class="wbtn sm ghost" data-lr="${st.tab}">أعد المحطة</button>${st.tab + 1 < tabs.length ? ` <button type="button" class="wbtn sm" data-lt="${st.tab + 1}">المحطة التالية <i class="g g-go" aria-hidden="true"></i></button>` : ''}</div>` : ''}
      ${s.disc ? `<p class="wmuted" style="font-size:.78rem;margin-top:12px"><i class="g g-info" aria-hidden="true"></i> ${bd(s.disc)}</p>` : ''}`; },
  item(w, st, ti, i, it) {
    const key = ti + ':' + i, a = st.a[key], chk = st.chk[key], sc = chk ? labScore(it, a) : null;
    const fb = chk && it.e ? `<div class="fb ${sc >= .99 ? 'wok' : 'wbad'}"><i class="g ${sc >= .99 ? 'g-ok' : 'g-no'}" aria-hidden="true"></i> <span style="color:var(--w-ink)">${bd(it.e)}</span></div>` : '';
    const btn = chk || !scorable(it) ? '' : `<div style="margin-top:8px"><button type="button" class="wbtn sm" data-lc="${key}">تحقق</button></div>`;
    const box = inner => `<div class="risk lab">${it.q ? `<b>${bd(it.q)}</b>` : ''}${inner}${btn}${fb}</div>`;
    if (it.k === 'table') return `<div class="wc" style="padding:8px 12px;margin-bottom:10px;overflow-x:auto"><table class="tbl"><thead><tr>${arr(it.head).map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${arr(it.rows).map(r => `<tr>${arr(r).map((c, x) => `<td class="${x ? 'n' : ''}">${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    if (it.k === 'mcq') return box(`<div class="sopts">${arr(it.o).map((o, k) => `<button type="button" data-la="${key}" data-v="${k}" ${chk ? 'disabled' : ''} class="${chk ? (k === it.a ? 'ok' : k === a ? 'no' : '') : ''}" style="${!chk && a === k ? 'border-color:var(--w-a);background:var(--w-soft)' : ''}">${bd(o)}</button>`).join('')}</div>`);
    if (it.k === 'multi') { const A = arr(a); return box(`<p class="wmuted" style="font-size:.8rem;margin:-4px 0 6px">اختر كل الإجابات المناسبة.</p><div class="sopts">${arr(it.o).map((o, k) => { const on = A.includes(k), good = arr(it.a).includes(k);
      return `<button type="button" data-lm="${key}" data-v="${k}" ${chk ? 'disabled' : ''} class="${chk ? (good ? 'ok' : on ? 'no' : '') : ''}" aria-pressed="${on}" style="${!chk && on ? 'border-color:var(--w-a);background:var(--w-soft)' : ''}"><i class="g ${on ? 'g-ok' : 'g-bul'}" aria-hidden="true"></i> ${bd(o)}</button>`; }).join('')}</div>`); }
    if (it.k === 'num') return box(`<div class="ansrow"><input type="number" step="any" data-ln="${key}" value="${a != null ? esc(a) : ''}" ${chk ? 'disabled' : ''} aria-label="الإجابة"> <small>${esc(it.u || '')}</small></div>`);
    if (it.k === 'order') { const o = arr(it.o), pick = arr(a), sh = st.ord[key] || (st.ord[key] = qShuffle(o.length, o.length * 7 + i + 3));
      return box(`<p class="wmuted" style="font-size:.8rem;margin:-4px 0 6px">اضغط الخطوات بالترتيب الصحيح.</p><ol class="ordl">${pick.map((x, n) => `<li class="${chk ? (x === n ? 'wok' : 'wbad') : ''}"><span style="color:var(--w-ink)">${bd(o[x])}</span></li>`).join('')}</ol>
        ${chk ? '' : `<div class="sug">${sh.filter(x => !pick.includes(x)).map(x => `<button type="button" data-lo="${key}" data-v="${x}">${bd(o[x])}</button>`).join('')}</div>${pick.length ? `<button type="button" class="mb" data-lox="${key}" style="margin-top:6px">ابدأ من جديد</button>` : ''}`}
        ${chk ? `<p class="wmuted" style="font-size:.85rem;margin-top:6px">الترتيب الصحيح: ${o.map((x, n) => `${n + 1}. ${esc(x)}`).join(' · ')}</p>` : ''}`); }
    if (it.k === 'class') { const A = arr(a), cats = arr(it.cats);
      return box(`<div class="fgrid" style="margin-top:6px">${arr(it.items).map((x, n) => `<div class="wc fld" style="padding:12px"><b style="font-family:var(--w-font);font-weight:600">${bd(x[0])}</b><div class="sug" style="margin-top:6px">${cats.map((c, k) => `<button type="button" class="wchip" data-lk="${key}" data-n="${n}" data-v="${k}" aria-pressed="${A[n] === k}" ${chk ? 'disabled' : ''}>${esc(c)}</button>`).join('')}</div>
        ${chk ? `<small class="${A[n] === x[1] ? 'wok' : 'wbad'}"><i class="g ${A[n] === x[1] ? 'g-ok' : 'g-no'}" aria-hidden="true"></i> ${A[n] === x[1] ? 'صح' : 'الصحيح: ' + esc(cats[x[1]])}</small>` : ''}</div>`).join('')}</div>`); }
    if (it.k === 'stroop') return this.stroop(w, st, it);
    return '';
  },
  stroop(w, st, it) {   // the classic colour-word task: congruent vs incongruent reaction time
    const C = [['أحمر', '#D7263D'], ['أزرق', '#2B59C3'], ['أخضر', '#1B9E5A'], ['أصفر', '#E0A100']], n = Math.max(8, Math.min(30, it.n || 16));
    const r = st.stroop;
    if (!r) return `<div class="risk lab"><b>جاهز؟</b><p class="wmuted" style="font-size:.88rem">بيطلع لك ${n} كلمة. اضغط زر <u>لون الحبر</u> بأسرع ما تقدر.</p><button type="button" class="wbtn" data-sp="go">ابدأ</button></div>`;
    if (r.i < r.seq.length) { const [wi, ci] = r.seq[r.i];
      return `<div class="risk lab stroop"><p class="wmuted num" style="font-size:.8rem">${r.i + 1} / ${r.seq.length}</p><div class="sword" style="color:${C[ci][1]}">${C[wi][0]}</div>
        <div class="sopts" style="grid-template-columns:repeat(2,1fr)">${C.map(([t, c], k) => `<button type="button" data-sk2="${k}"><i class="g g-dot" style="color:${c}" aria-hidden="true"></i> ${t}</button>`).join('')}</div></div>`; }
    const av = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0, con = r.res.filter(x => x.c && x.ok).map(x => x.t), inc = r.res.filter(x => !x.c && x.ok).map(x => x.t), acc = r.res.filter(x => x.ok).length;
    const d = av(inc) - av(con);
    return `<div class="risk lab"><b>نتيجتك</b><div class="kpis" style="margin-top:8px"><div class="kpi"><small>متطابق (الكلمة = اللون)</small><b>${Math.round(av(con))} ms</b></div><div class="kpi"><small>غير متطابق</small><b>${Math.round(av(inc))} ms</b></div><div class="kpi"><small>الفرق</small><b>${Math.round(d)} ms</b></div><div class="kpi"><small>الدقة</small><b>${acc}/${r.res.length}</b></div></div>
      <p style="font-size:.9rem">${d > 30 ? 'أبطأ في غير المتطابق: هذا أثر ستروب. القراءة عملية آلية تتداخل مع تسمية اللون، فيحتاج الدماغ وقت يكبحها.' : 'الفرق صغير هالمرة. عادةً الناس يكونون أبطأ في غير المتطابق لأن القراءة تتداخل مع تسمية اللون.'}</p>
      <p class="wmuted" style="font-size:.78rem">تمرين تعليمي لتوضيح مفهوم الانتباه الانتقائي، وليس اختباراً تشخيصياً.</p><button type="button" class="wbtn sm" data-sp="go">أعد التجربة</button></div>`;
  },
  wire(w, box, re) {
    const keep = () => { const y = $('#world').scrollTop; re(); $('#world').scrollTop = y; };
    const finish = () => { const tabs = arr(w.sim.tabs), st = this.st(w); let sum = 0, n = 0, all = true;
      tabs.forEach((t, ti) => arr(t.items).forEach((it, i) => { if (!scorable(it)) return; if (!st.chk[ti + ':' + i]) { all = false; return; } sum += labScore(it, st.a[ti + ':' + i]); n++; }));
      if (all && n) simDone(w, sum / n * 100); };
    box.addEventListener('input', e => { const k = e.target.dataset.ln; if (k) { const v = parseFloat(e.target.value); this.st(w).a[k] = isNaN(v) ? null : v; } });
    box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const st = this.st(w), d = b.dataset, tabs = arr(w.sim.tabs);
      const it = k => { const [ti, i] = k.split(':').map(Number); return arr(tabs[ti] && tabs[ti].items)[i]; };
      if (d.lt != null) st.tab = +d.lt;
      else if (d.la) st.a[d.la] = +d.v;
      else if (d.lm) { const A = arr(st.a[d.lm]).slice(), v = +d.v, x = A.indexOf(v); if (x >= 0) A.splice(x, 1); else A.push(v); st.a[d.lm] = A; }
      else if (d.lo) { st.a[d.lo] = [...arr(st.a[d.lo]), +d.v]; }
      else if (d.lox) st.a[d.lox] = [];
      else if (d.lk) { const A = arr(st.a[d.lk]).slice(); A[+d.n] = +d.v; st.a[d.lk] = A; }
      else if (d.lc) { const I = it(d.lc), a = st.a[d.lc];
        const ready = I.k === 'mcq' ? a != null : I.k === 'num' ? typeof a === 'number' : I.k === 'multi' ? arr(a).length > 0 : I.k === 'order' ? arr(a).length === arr(I.o).length : I.k === 'class' ? arr(I.items).every((x, n) => arr(a)[n] != null) : true;
        if (!ready) { toast(I.k === 'order' ? 'رتّب كل الخطوات أول' : I.k === 'class' ? 'صنّف كل البنود أول' : 'جاوب أول'); return; }
        st.chk[d.lc] = 1; finish(); }
      else if (d.lr != null) { const ti = +d.lr; Object.keys(st.a).concat(Object.keys(st.chk)).forEach(k => { if (k.split(':')[0] === String(ti)) { delete st.a[k]; delete st.chk[k]; delete st.ord[k]; } }); }
      else if (d.sp) { const n = 16, seq = []; for (let x = 0; x < n; x++) { const wi = Math.floor(Math.random() * 4), c = x % 2 === 0; let ci = c ? wi : (wi + 1 + Math.floor(Math.random() * 3)) % 4; seq.push([wi, ci]); }
        for (let x = seq.length - 1; x > 0; x--) { const k = Math.floor(Math.random() * (x + 1)); [seq[x], seq[k]] = [seq[k], seq[x]]; }
        st.stroop = { seq, i: 0, res: [], t0: performance.now() }; }
      else if (d.sk2 != null) { const r = st.stroop; if (!r || r.i >= r.seq.length) return; const [wi, ci] = r.seq[r.i], t = performance.now() - r.t0; r.res.push({ c: wi === ci, ok: +d.sk2 === ci, t }); r.i++; r.t0 = performance.now(); }
      else return;
      keep(); });
  }
};

/* ---------- my career profile */
function openProf(focus) {
  const ov = $('#prof'); S.prof = (S.prof || 0) + 1; save();
  const R = readiness(), L = levels(), G = gaps(), w = targetW(), j = targetJ(), J = journey();
  const tests = M.worlds.filter(x => S.quiz[x.id]).map(x => [x.ar, `${S.quiz[x.id].best}/${S.quiz[x.id].of}`, S.quiz[x.id].n]);
  const sims = M.worlds.filter(x => S.sim[x.id] && S.sim[x.id].done).map(x => [x.sim.title, S.sim[x.id].best + '%']);
  const owned = S.own.map(id => M.C[id]).filter(Boolean), ivN = Object.values(S.iv).reduce((a, o) => a + Object.values(o || {}).filter(x => x && typeof x.s === 'number').length, 0);
  const C = 2 * Math.PI * 80, off = C * (1 - R.total / 100);
  ov.className = 'ov prof'; ov.innerHTML = `<div class="wbar"><button type="button" class="back" data-close="prof"><i class="g g-back" aria-hidden="true"></i> رجوع</button><b style="font-family:var(--f-head)">ملفي المهني</b></div>
  <div class="wbody"><section style="padding-top:26px"><h1 style="font-size:clamp(1.6rem,4vw,2.4rem)">${esc(UNAME || 'ملفي المهني')}</h1><p class="wmuted">${j ? `وظيفتك المستهدفة: <b>${esc(tgtLabel())}</b>` : 'ما حددت وظيفة مستهدفة للحين. ادخل عالم تخصصك واختر وظيفة.'}</p>
    <div class="pgrid"><div class="wc" style="padding:20px"><div class="ring"><svg viewBox="0 0 180 180"><defs><linearGradient id="rg"><stop offset="0" stop-color="var(--acc)"/><stop offset="1" stop-color="var(--acc2)"/></linearGradient></defs><circle class="bgc" cx="90" cy="90" r="80"/><circle class="fgc" cx="90" cy="90" r="80" stroke-dasharray="${C}" stroke-dashoffset="${off}"/></svg><div><span><b>${R.total}%</b><small>الاستعداد المهني</small></span></div></div>
      <details class="how" style="margin-top:14px"><summary style="cursor:pointer;font-weight:700">كيف تنحسب النسبة؟</summary><table>${R.parts.map(p => `<tr><td>${p[0]}</td><td>${Math.round(p[2])} / ${p[1]}</td></tr>`).join('')}</table><p style="margin-top:6px">كل الأرقام من نشاطك في هالصفحة على هالجهاز.</p></details></div>
      <div class="wc" style="padding:20px"><h3 style="margin-bottom:12px">مستوى المهارات</h3>${L ? `<div class="pbars"><div class="pbar"><small><span>المهارات التقنية والمعرفية</span><b class="num">${L.tech}%</b></small><i><b style="width:${L.tech}%"></b></i></div><div class="pbar"><small><span>المهارات الشخصية</span><b class="num">${L.soft}%</b></small><i><b style="width:${L.soft}%"></b></i></div></div>
        <p class="hint" style="margin-top:8px">70% من تقييمك لنفسك، و30% من نتيجتك في الاختبار (للتقنية) وتدريب المقابلات (للشخصية).</p>` : '<p class="hint">حدّد وظيفة مستهدفة وقيّم مهاراتها، ويطلع مستواك هنا.</p>'}
        ${w ? `<div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="wbtn sm" data-w="${w.id}" data-sec="skills">قيّم مهاراتك</button><button type="button" class="wbtn sm ghost" data-w="${w.id}" data-sec="quiz">اختبر نفسك</button></div>` : ''}</div></div>
    <div class="pgrid"><div class="wc" style="padding:20px" id="pgaps"><h3 style="margin-bottom:10px">مهارات تحتاج تحسين</h3>${G.length ? `<ul class="plist">${G.map(g => { const inP = S.plan.some(p => p.s === g.s); return `<li><span>${bd(g.s)} <small class="hint">(${g.t === 'tech' ? 'تقنية' : 'شخصية'})</small></span>${inP ? '<small class="wok">في خطتك</small>' : `<button type="button" class="mb" data-plan="${esc(g.s)}" data-t="${g.t}">أضف لخطتي</button>`}</li>`; }).join('')}</ul>` : `<p class="hint">${j ? 'ما فيه مهارة قيّمتها أقل من 2. قيّم كل المهارات عشان تطلع الصورة كاملة.' : 'تطلع هنا بعد ما تقيّم مهارات وظيفتك المستهدفة.'}</p>`}</div>
      <div class="wc" style="padding:20px"><h3 style="margin-bottom:10px">خطتي للتطوير</h3>${S.plan.length ? `<ul class="plist">${S.plan.map((p, i) => `<li><label style="display:flex;gap:8px;align-items:flex-start"><input type="checkbox" data-pd="${i}" ${p.done ? 'checked' : ''}><span><b style="${p.done ? 'text-decoration:line-through' : ''}">${bd(p.s)}</b><br><small class="hint">${esc(p.how)}</small></span></label><button type="button" class="mb" data-px="${i}" aria-label="شيل"><i class="g g-x" aria-hidden="true"></i></button></li>`).join('')}</ul>` : '<p class="hint">أضف مهارات من القائمة جنبها.</p>'}</div></div>
    <div class="pgrid"><div class="wc" style="padding:20px"><h3 style="margin-bottom:10px">الاختبارات والمحاكاة</h3>${tests.length || sims.length ? `<ul class="plist">${tests.map(t => `<li><span>اختبر نفسك · ${esc(t[0])}</span><b class="num">${t[1]} <small class="hint">(${t[2]} محاولة)</small></b></li>`).join('')}${sims.map(t => `<li><span>${esc(t[0])}</span><b class="num">${t[1]}</b></li>`).join('')}</ul>` : '<p class="hint">ما كملت اختبار أو محاكاة للحين.</p>'}<p class="hint" style="margin-top:8px">أسئلة مقابلات قيّمتها: <b class="num">${ivN}</b> · سيرتك مكتملة <b class="num">${Math.round(cvPct() * 100)}%</b></p></div>
      <div class="wc" style="padding:20px"><h3 style="margin-bottom:10px">الشهادات والمشاريع</h3>${owned.length || S.ach.length ? `<ul class="plist">${owned.map(c => `<li><span class="ltr">${esc(c.name)}</span><small class="wok">شهادة</small></li>`).join('')}${S.ach.map(a => `<li><span>${esc(a.title)}</span><small class="hint">${esc(a.type)}</small></li>`).join('')}</ul>` : '<p class="hint">علّم الشهادات اللي عندك من مكتبة الشهادات، وأضف مشاريعك في «معرض الإنجازات».</p>'}</div></div>
    <div class="wc" style="padding:20px;margin-top:16px"><h3 style="margin-bottom:10px">رحلتك</h3><ul class="plist">${J.map((x, i) => `<li><span>${i + 1}. ${x.t}</span>${x.done ? '<small class="wok"><i class="g g-ok" aria-hidden="true"></i> تمت</small>' : x.cur ? '<button type="button" class="mb" data-step="' + x.go + '">ابدأ <i class="g g-go" aria-hidden="true"></i></button>' : '<small class="hint">لاحقاً</small>'}</li>`).join('')}</ul></div>
    <p class="hint" style="margin-top:16px;text-align:center">ملفك محفوظ في هالمتصفح. <button type="button" class="mb" data-reset="1">مسح ملفي المهني</button></p></section></div>`;
  ov.hidden = false; document.body.classList.add('lock'); ov.scrollTop = 0;
  if (focus === 'gaps') requestAnimationFrame(() => { const g = $('#pgaps'); if (g) ov.scrollTo({ top: g.offsetTop - 80 }); });
}
function closeProf() { const ov = $('#prof'); ov.hidden = true; ov.innerHTML = ''; if ($('#world').hidden) { document.body.classList.remove('lock'); home(); } else if (CUR.w) openWorld(CUR.w, {}); }
$('#prof').addEventListener('click', e => { const b = e.target.closest('[data-plan],[data-px],[data-reset]'); if (!b) return;
  if (b.dataset.plan) { if (!S.plan.some(p => p.s === b.dataset.plan)) S.plan.push({ s: b.dataset.plan, how: HOW[b.dataset.t] || HOW.tech, done: false }); }
  else if (b.dataset.px != null) S.plan.splice(+b.dataset.px, 1);
  else if (b.dataset.reset) { if (!confirm('نمسح ملفك المهني كامل من هالمتصفح (التقييمات والإجابات والسيرة والإنجازات)؟ ما يمكن التراجع.')) return; S = S0(); }
  save(); openProf(); });
$('#prof').addEventListener('change', e => { const c = e.target.closest('[data-pd]'); if (!c) return; S.plan[+c.dataset.pd].done = c.checked; save(); openProf(); });

/* ---------- «وش التخصص الأقرب لك؟» */
const QZ1 = arr(CF.qz1), QZP = CF.qzp || {};
const QZOPT = [['إي، مرة', 3], ['إي، شوي', 2], ['مو متأكد', 1], ['لا', 0]], QZN = 10, QZFULL = 9;
let QA = [], QI = 0;
const qzScore = (seq, n) => { const sc = {}; for (let i = 0; i < n && i < seq.length; i++) if (QA[i] != null) Object.entries(seq[i].w).forEach(([k, v]) => { sc[k] = (sc[k] || 0) + v * QZOPT[QA[i]][1]; }); return sc; };
const qzRank = sc => Object.keys(QZP).filter(id => M.W[id]).sort((a, b) => (sc[b] || 0) - (sc[a] || 0));
function qzSeq() { const seq = QZ1.map(([q, h, w]) => ({ q, h, w }));
  if (QA.length >= 4) qzRank(qzScore(seq, 4)).slice(0, 4).forEach(id => seq.push({ q: QZP[id][0][0], h: QZP[id][0][1], w: { [id]: 1 } }));
  if (QA.length >= 8) qzRank(qzScore(seq, 8)).slice(0, 2).forEach(id => seq.push({ q: QZP[id][1][0], h: QZP[id][1][1], w: { [id]: 1 } })); return seq; }
function qzPaint() {
  const box = $('#qzbody'), seq = qzSeq(), n = Math.min(QZN, seq.length);
  if (QI >= n) { const sc = qzScore(seq, n), top = qzRank(sc).slice(0, 3);
    box.innerHTML = `<h3>${M.worlds.length > 3 ? 'أقرب 3 عوالم لك' : 'ترتيب العوالم حسب إجاباتك'}</h3><p class="hint">${(sc[top[0]] || 0) ? 'حسب إجاباتك، ادخل أي واحد وجرّبه.' : 'ما بان ميل واضح. جرّب تتصفح العوالم.'}</p>
      <div class="qzres">${top.map((id, i) => `<div class="qzi"><h4><span>${i + 1}. ${esc(M.W[id].ar)}</span><em>${Math.min(100, Math.round((sc[id] || 0) / QZFULL * 100))}%</em></h4><p class="hint">${bd(M.W[id].intro)}</p><button type="button" class="btn ${i ? 'sec' : 'pri'} sm" data-w="${id}" data-qzc="1" style="margin-top:8px">ادخل العالم <i class="g g-go" aria-hidden="true"></i></button></div>`).join('')}</div>
      <div style="margin-top:12px"><button type="button" class="btn sec sm" id="qzagain">أعد الاختبار</button></div>`; return; }
  const { q, h } = seq[QI];
  box.innerHTML = `<small class="num hint">${QI + 1} / ${n}</small><h3 style="margin:8px 0 4px">${esc(q)}</h3><p class="hint">${bd(h)}</p>
    <div class="qzo">${QZOPT.map(([t], i) => `<button type="button" data-qi="${i}">${t}</button>`).join('')}</div>${QI ? '<button type="button" class="mb" id="qzback" style="margin-top:10px"><i class="g g-back" aria-hidden="true"></i> السابق</button>' : ''}`;
}
const qzOpen = () => { QA = []; QI = 0; $('#qzm').hidden = false; document.body.classList.add('lock'); qzPaint(); };
const qzClose = () => { $('#qzm').hidden = true; if ($('#world').hidden && $('#prof').hidden) document.body.classList.remove('lock'); };
$('#qzm').addEventListener('click', e => {
  if (e.target.id === 'qzm' || e.target.closest('.qzx')) return qzClose();
  const o = e.target.closest('[data-qi]'); if (o) { if (QA[QI] !== +o.dataset.qi) QA.length = QI; QA[QI] = +o.dataset.qi; QI++; return setTimeout(qzPaint, 160); }
  if (e.target.closest('#qzback')) { QI = Math.max(0, QI - 1); return qzPaint(); }
  if (e.target.closest('#qzagain')) { QA = []; QI = 0; return qzPaint(); }
  if (e.target.closest('[data-qzc]')) qzClose();
});

/* ---------- routing and global clicks */
function route() {
  const h = location.hash.replace(/^#/, ''), p = new URLSearchParams(h.includes('=') ? h : '');
  if (h === 'me') { if ($('#prof').hidden) openProf(); return; }
  if (!$('#prof').hidden && h !== 'me') closeProf();
  const w = p.get('w');
  if (w && M.W[w]) { if (CUR.w !== w || $('#world').hidden) openWorld(w, { sec: p.get('s') || '' }); }
  else if (!$('#world').hidden) closeWorld();
}
const setHash = h => { if (location.hash.replace(/^#/, '') !== h) location.hash = h; else route(); };
addEventListener('hashchange', route);
document.addEventListener('click', e => {
  const t = e.target.closest('button,a'); if (!t) return;
  if (t.id === 'qzopen') return qzOpen();
  if (t.dataset.close === 'world') { e.preventDefault(); if (history.length > 1 && /w=/.test(location.hash)) history.back(); else { history.replaceState(null, '', location.pathname + location.search); closeWorld(); } return; }
  if (t.dataset.close === 'prof') { e.preventDefault(); if (location.hash === '#me') history.back(); else closeProf(); return; }
  if (t.dataset.go === 'me') { e.preventDefault(); return setHash('me'); }
  if (t.dataset.ca) { toggle(t.dataset.ca, t.dataset.id, t.dataset.ca === 'cmp' ? 3 : 0); renderLib(); if (CUR.w) drawSec('certs'); if (t.dataset.ca === 'own') toast(has('own', t.dataset.id) ? 'انضافت لملفك' : 'انشالت من ملفك'); return; }
  if (t.dataset.clr) { S[t.dataset.clr] = []; save(); renderLib(); return; }
  if (t.dataset.skt != null) { SKF.t = t.dataset.skt; $$('[data-skt]').forEach(b => b.setAttribute('aria-pressed', String(b === t))); return renderSkills(); }
  if (t.dataset.sk) { SKF.sel = SKF.sel === t.dataset.sk ? '' : t.dataset.sk; return renderSkills(); }
  if (t.dataset.step) {
    const g = t.dataset.step, w = targetW() || M.W[S.major];
    if (g === 'major') return document.getElementById('worlds') && $('#worlds').scrollIntoView({ behavior: RM ? 'auto' : 'smooth' });
    if (g === 'gaps' || g === 'plan' || g === 'track') { setHash('me'); setTimeout(() => openProf('gaps'), 0); return; }
    if (w) { if (!$('#prof').hidden) closeProf(); CUR.job[w.id] = CUR.job[w.id] || (S.target && S.target.job); return setHash(`w=${w.id}&s=${{ job: 'discover', req: 'map', rate: 'skills' }[g] || 'discover'}`); }
    return $('#worlds') && $('#worlds').scrollIntoView();
  }
  if (t.dataset.w) {
    e.preventDefault(); const r = t.getBoundingClientRect(), id = t.dataset.w;
    if (t.dataset.job) CUR.job[id] = t.dataset.job;
    if (!$('#prof').hidden) { $('#prof').hidden = true; $('#prof').innerHTML = ''; }
    if (CUR.w && CUR.w !== id && !$('#world').hidden) { history.replaceState(null, '', '#w=' + id + (t.dataset.sec ? '&s=' + t.dataset.sec : '')); openWorld(id, { sec: t.dataset.sec }); return; }
    openWorld(id, { x: r.left + r.width / 2, y: r.top + r.height / 2, sec: t.dataset.sec }); history.pushState(null, '', '#w=' + id + (t.dataset.sec ? '&s=' + t.dataset.sec : '')); return;
  }
  if (t.dataset.sec && CUR.w) { e.preventDefault(); return goSec(t.dataset.sec); }
});
document.addEventListener('change', e => { if (e.target.id === 'skw') { SKF.w = e.target.value; renderSkills(); } });
document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (!$('#qzm').hidden) return qzClose(); if (!$('#prof').hidden) return $('[data-close="prof"]').click(); if (!$('#world').hidden) return $('[data-close="world"]').click(); });
const nb = $('#mebadge'); const paintMe = () => { if (nb) nb.textContent = readiness().total + '%'; };

/* ---------- start */
home(); paintMe(); route();
setInterval(paintMe, 4000);
/* fresh admin settings: redraw if they changed */
fetch(`${DB}/siteFlags/${CF.node}.json`, { cache: 'no-store', referrerPolicy: 'no-referrer' }).then(r => r.ok ? r.json() : null).then(c => {
  const a = JSON.stringify(c || null), b = JSON.stringify(CFG || null); if (a === b) return;
  CFG = c && typeof c === 'object' ? c : null; try { if (CFG) localStorage.setItem(CFGK, a); else localStorage.removeItem(CFGK); } catch (e) {}
  build(); if (!$('#world').hidden && M.W[CUR.w]) openWorld(CUR.w, {}); else if (!$('#world').hidden) closeWorld(); home();
}).catch(() => {});
})();
