/* زبدة للتدريب التعاوني: one page, the same look and flow as coop.html
   1 readiness · 2 steps · 3 CV and e-mail · 4 directory · 5 subscription · 6 forms · 7 questions
   Accounts: Firebase sign-in with e-mail and password (REST). The student's progress lives in the database
   (coop/users/<uid>/state) and on the device. How to apply to each organisation (coop/dir) opens with a subscription,
   and a subscription opens with an activation code from the admin (coop/codes). The database rules check all of it. */
(function () {
'use strict';
const CFG = window.ZBC_CFG, DAY = 864e5;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmtD = t => t ? new Date(t).toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }, del(k) { try { localStorage.removeItem(k); } catch (e) {} } };
const toast = t => { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2200); };
const copy = t => { (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('تم النسخ ✓'), () => { const a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); toast('تم النسخ ✓'); } catch (e) {} a.remove(); }); };

/* ---------- the account (Firebase Auth, REST) ---------- */
const AK = 'zbc-auth';
let S = ls.get(AK, null);
const READY = !!CFG.apiKey;
const AERR = { EMAIL_EXISTS: 'هذا الإيميل مسجّل من قبل. سجّل دخولك.', EMAIL_NOT_FOUND: 'الإيميل أو كلمة المرور غير صحيحة.', INVALID_PASSWORD: 'الإيميل أو كلمة المرور غير صحيحة.', INVALID_LOGIN_CREDENTIALS: 'الإيميل أو كلمة المرور غير صحيحة.', USER_DISABLED: 'هذا الحساب موقوف. تواصل معنا.', TOO_MANY_ATTEMPTS_TRY_LATER: 'محاولات كثيرة. انتظر شوي وجرّب مرة ثانية.', INVALID_EMAIL: 'اكتب إيميل صحيح.', WEAK_PASSWORD: 'كلمة المرور لازم تكون 8 أحرف أو أكثر.', MISSING_PASSWORD: 'اكتب كلمة المرور.' };
async function idp(path, body) {
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:${path}?key=${CFG.apiKey}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const c = ((j.error && j.error.message) || '').split(' ')[0]; throw new Error(AERR[c] || 'ما قدرنا نكمل. تأكد من اتصالك وجرّب مرة ثانية.'); }
  return j;
}
function keep(j) { S = { uid: j.localId || j.user_id, email: j.email || (S && S.email), idToken: j.idToken || j.id_token, refreshToken: j.refreshToken || j.refresh_token, exp: Date.now() + (+(j.expiresIn || j.expires_in || 3600) - 120) * 1000 }; ls.set(AK, S); }
async function token() {
  if (!S) return null;
  if (Date.now() < S.exp) return S.idToken;
  const r = await fetch(`https://securetoken.googleapis.com/v1/token?key=${CFG.apiKey}`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(S.refreshToken) });
  if (!r.ok) { signOut(true); return null; }
  keep(await r.json()); return S.idToken;
}
async function db(path, method, body) {
  const t = await token();
  const r = await fetch(`${CFG.db}/${path}.json${t ? '?auth=' + t : ''}`, { method: method || 'GET', headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined, body: body !== undefined ? JSON.stringify(body) : undefined });
  if (r.status === 401 || r.status === 403) { const e = new Error('denied'); e.denied = true; throw e; }
  if (!r.ok) throw new Error('net');
  return r.json();
}

/* ---------- the student: progress on the device, and in the account ---------- */
const KEY = 'zbc-state-v1';
let ST = { done: {}, saved: {}, status: {}, form: {}, lang: 'ar', multi: {}, t: 0 };
Object.assign(ST, ls.get(KEY, {}));
['done', 'saved', 'status', 'form', 'multi'].forEach(k => { if (!ST[k] || typeof ST[k] !== 'object') ST[k] = {}; });
if (!ST.form.name) { const zb = ls.get('study-user-v1', null); if (zb && zb.name) ST.form.name = zb.name; }
let U = { profile: {}, sub: null, lastOrder: null, blocked: false }, DIR = null;
const active = () => !!(U.sub && U.sub.until > Date.now());
let pushT = null;
function save() {
  ST.t = Date.now(); ls.set(KEY, ST);
  if (!S) return;
  clearTimeout(pushT);
  pushT = setTimeout(() => { const keepST = Object.assign({}, ST, { multi: {} }); db(`coop/users/${S.uid}/state`, 'PUT', JSON.stringify(keepST).slice(0, 30000)).catch(() => {}); }, 1200);
}
async function loadUser() {
  if (!S) return;
  try {
    const me = await db(`coop/users/${S.uid}`) || {};
    U = { profile: me.profile || {}, sub: me.sub || null, lastOrder: me.lastOrder || null, blocked: !!me.blocked };
    let remote = null; try { remote = me.state ? JSON.parse(me.state) : null; } catch (e) {}
    if (remote && (remote.t || 0) > (ST.t || 0)) { Object.assign(ST, remote, { multi: ST.multi }); ls.set(KEY, ST); }
    else if (ST.t) save();
    if (U.profile.name && !ST.form.name) ST.form.name = U.profile.name;
    if (active()) await loadDir();
  } catch (e) { if (e.denied) signOut(true); }
}
async function loadDir() {
  if (DIR || !active()) return DIR;
  try { DIR = await db('coop/dir') || {}; ORGS.forEach(o => { const d = DIR[o.id]; if (d) { o.apply = d.apply || []; o.xp = d.xp || null; } }); } catch (e) { DIR = null; }
  return DIR;
}
function signOut(quiet) {
  S = null; ls.del(AK); U = { profile: {}, sub: null, lastOrder: null }; DIR = null;
  ORGS.forEach(o => { o.apply = []; o.xp = null; });
  if (!quiet) toast('سجّلت خروجك'); everything();
}

async function startAs(name, major, uni) {
  keep(await idp('signUp', { returnSecureToken: true }));
  const prof = { name: String(name).trim().slice(0, 40), at: Date.now() }; if (major && String(major).trim()) prof.major = String(major).trim().slice(0, 60); if (uni && CFG.unis.includes(uni)) prof.uni = uni;
  await db(`coop/users/${S.uid}/profile`, 'PUT', prof); U.profile = prof;
  if (!ST.form.name) ST.form.name = prof.name; if (prof.major && !ST.form.major) ST.form.major = prof.major; save();
}
/* a student already registered in «زبدة» on this device: the same name, no question */
async function autoStart() {
  if (S || !READY || ls.get('zbc-auto-v1', 0)) return;
  const zb = ls.get('study-user-v1', null);
  if (!zb || typeof zb.name !== 'string' || zb.name.trim().length < 2) return;
  ls.set('zbc-auto-v1', 1);
  try { await startAs(zb.name); everything(); toast(`أهلاً ${zb.name.trim().split(' ')[0]}! خطواتك تنحفظ لك تلقائياً`); } catch (e) {}
}
/* ---------- confetti, for the good moments ---------- */
function confetti() {
  if (RM) return;
  const c = $('#fx'), x = c.getContext('2d'), W = c.width = innerWidth, H = c.height = innerHeight, cols = ['#4F46E5', '#3B6FE8', '#22A6C9', '#E9B44C', '#F6D27A', '#43E8B0'];
  const P = Array.from({ length: 140 }, () => ({ x: W / 2 + (Math.random() - .5) * 120, y: H * .35, vx: (Math.random() - .5) * 12, vy: Math.random() * -12 - 4, s: Math.random() * 7 + 4, r: Math.random() * 6, c: cols[Math.random() * cols.length | 0], vr: (Math.random() - .5) * .3 }));
  let t = 0;
  (function f() { x.clearRect(0, 0, W, H); P.forEach(p => { p.vy += .35; p.x += p.vx; p.y += p.vy; p.r += p.vr; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore(); }); if (++t < 110) requestAnimationFrame(f); else x.clearRect(0, 0, W, H); })();
}

/* ---------- organisations ---------- */
const SC = { 'تقنية واتصالات': ['#4F46E5', '#6366F1'], 'أمن سيبراني': ['#0E7490', '#0891B2'], 'سياحة وترفيه': ['#C2410C', '#EA580C'], 'جهات حكومية': ['#0F8F86', '#14B8A6'], 'بنوك ومالية': ['#B7791F', '#D69E2E'], 'صحة': ['#BE3A63', '#DB5F7E'],
  'جامعات وكليات': ['#6D3FD8', '#8B6CF0'], 'النقل': ['#1D4ED8', '#3B82F6'], 'صناعة': ['#A85A12', '#C9781F'], 'البتروكيماويات': ['#8A4A10', '#B06A1E'], 'محاسبة ومراجعة': ['#0F766E', '#0D9488'], 'دعاية وإعلان': ['#A21CAF', '#C026D3'], 'قطاع خاص': ['#334155', '#475569'] };
const sc = s => SC[s] || ['#475569', '#64748B'];
const ORGS = (window.ZBC_ORGS || []).map((r, i) => ({ id: 'o' + i, name: r.n, sector: r.s, city: r.c || '', aka: r.a || '', dom: r.d || '', wiki: r.w || '', note: r.t || '', pin: r.p || 0, loveN: r.x || 0, love: !!r.x, hasMail: !!r.m, direct: !!r.r, logo: r.l ? 'logos/' + r.l : '', logoWide: !!r.lw, apply: [], xp: null }));
const loved = ORGS.filter(o => o.love).length;
const mailOf = o => (o.apply.find(a => a.t === 'mail') || {}).v;

/* hero */
function hero() {
  const STATS = [[ORGS.length, 'جهة في الدليل'], [ORGS.filter(o => o.hasMail).length, 'جهة تقدّم لها بالإيميل'], [loved, 'جهة عليها تقييم الطلاب'], [new Set(ORGS.map(o => o.sector)).size, 'مجال'], [12, 'نموذج وقالب']];
  if (!$('#stats').children.length) {
    $('#stats').innerHTML = STATS.map(([n, t]) => `<div class="stat"><b data-n="${n}">${RM ? n : 0}</b><span>${t}</span></div>`).join('');
    if (!RM) { const t0 = performance.now(); (function f(t) { const k = Math.min(1, (t - t0) / 1200), e = 1 - Math.pow(1 - k, 3); $$('.stat b').forEach(b => b.textContent = Math.round(+b.dataset.n * e)); if (k < 1) requestAnimationFrame(f); })(t0); }
  }
  const I = { mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>', find: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>', key: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="15" r="4"/><path d="m10.8 12.2 8.2-8.2M17 6l2 2M15 8l2 2"/></svg>', dl: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14"/></svg>' };
  $('#cta').innerHTML = !S
    ? `<button type="button" class="btn glass" data-auth="start">${I.key}ابدأ مجاناً</button><a class="btn ghost" href="#dir">${I.find}تصفّح الجهات</a><a class="btn ghost" href="#plans">الأسعار</a>`
    : `<a class="btn glass" href="#kit">${I.mail}جهّز إيميل التقديم</a><a class="btn ghost" href="#dir">${I.find}تصفّح الجهات</a>${active() ? `<a class="btn ghost" href="../coop/CV_Template.docx" download>${I.dl}قالب السيرة الذاتية</a>` : `<a class="btn glass" href="#plans">${I.key}فعّل اشتراكك</a>`}`;
}
function acct() {
  const b = $('#acct');
  if (!S) { b.className = 'acct out'; b.innerHTML = '<span>تسجيل الدخول</span>'; b.setAttribute('aria-label', 'تسجيل الدخول'); return; }
  const n = (U.profile.name || ST.form.name || S.email || '؟').trim() || '؟';
  b.className = 'acct'; b.innerHTML = `<i aria-hidden="true">${esc(n.charAt(0))}</i><span>${esc(n.split(' ')[0])}</span><b class="dot${active() ? '' : ' off'}" aria-hidden="true"></b>`;
  b.setAttribute('aria-label', 'حسابي');
}

/* ---------- 1. readiness, and 2. the stepper that follows it ---------- */
const CHECKS = [
  ['elig', 'خلّصت المواد المطلوبة قبل التدريب', 'شرط التقديم في أغلب الجامعات: مقررات محددة قبل فصل التدريب.', 0],
  ['cv', 'سيرتي الذاتية جاهزة PDF', 'من القالب تحت، صفحة وحدة وباسمك.', 0],
  ['list', 'اخترت الجهات اللي أبيها', 'احفظها بالنجمة في دليل الجهات.', 0],
  ['letter', 'طلّعت خطابات التدريب', 'من موقع التدريب في جامعتك، للجهات اللي تطلبه.', 0],
  ['sent', 'أرسلت طلباتي للجهات', 'الإيميل الجاهز يختصر عليك الوقت.', 0],
  ['accept', 'وصلني قبول', 'مبروك! جهّز نموذج المباشرة.', 0],
  ['start', 'أرسلت نموذج المباشرة لوحدة التدريب', 'مختوم، قبل آخر موعد.', 1],
  ['final', 'سلّمت التقارير والتقييم النهائي', 'الحضور، الأسبوعي، النهائي، وتقييم الجهة.', 2]];
const PH = ['التقديم والقبول', 'المباشرة والتسجيل', 'المتابعة مع المشرف'];
const MSG = ['يلا نبدأ 💪', 'بداية قوية', 'ماشي صح', 'نص الطريق!', 'أداء ممتاز', 'قربت', 'على وشك', 'الخطوة الأخيرة', 'جاهز 100% 🎉'];
let phase = null;
function ready() {
  $('#checks').innerHTML = CHECKS.map(([k, t, s, p]) => `<li><label><input type="checkbox" data-k="${k}" ${ST.done[k] ? 'checked' : ''}><span class="box"><svg viewBox="0 0 24 24" fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg></span><span><b>${t}</b><small>${s}</small></span><span class="ph">${PH[p]}</span></label></li>`).join('');
  paint();
}
const phaseDone = i => CHECKS.filter(c => c[3] === i).every(c => ST.done[c[0]]);
function paint() {
  const n = CHECKS.filter(c => ST.done[c[0]]).length, p = Math.round(100 * n / CHECKS.length);
  $('#ringfg').style.strokeDashoffset = String(477.5 * (1 - n / CHECKS.length));
  $('#pct').textContent = p + '%'; $('#pcount').textContent = `${n} من ${CHECKS.length}`; $('#pmsg').textContent = MSG[n];
  if (phase === null) { phase = [0, 1, 2].find(i => !phaseDone(i)); if (phase === undefined) phase = 2; }
  $('#stepper').innerHTML = PH.map((t, i) => `${i ? '<span class="bar" aria-hidden="true"></span>' : ''}<button type="button" role="tab" aria-selected="${i === phase}" class="${i === phase ? 'on' : ''}${phaseDone(i) ? ' done' : ''}" data-ph="${i}"><i>${phaseDone(i) ? '✓' : i + 1}</i><span>${t}</span></button>`).join('');
  $$('.phase').forEach(a => a.classList.toggle('on', +a.dataset.ph === phase));
}
let nudged = false;
const nudge = () => { if (!S && !nudged) { nudged = true; setTimeout(() => toast('سجّل مجاناً عشان تنحفظ خطواتك في حسابك'), 900); } };
$('#checks').addEventListener('change', e => {
  const k = e.target.dataset.k; if (!k) return;
  if (e.target.checked) ST.done[k] = 1; else delete ST.done[k];
  save(); phase = null; paint(); nudge();
  if (e.target.checked && CHECKS.every(c => ST.done[c[0]])) { confetti(); toast('جاهز 100%! بالتوفيق 🎉'); }
  else if (e.target.checked && k === 'accept') { confetti(); toast('مبروك القبول! 🎉'); }
});
$('#stepper').addEventListener('click', e => { const b = e.target.closest('[data-ph]'); if (!b) return; phase = +b.dataset.ph; paint(); });

/* ---------- 3. the application e-mail ---------- */
const TERM = { sum: ['الفصل الصيفي', 'the summer term'], t1: ['الفصل الدراسي الأول', 'the first semester'], t2: ['الفصل الدراسي الثاني', 'the second semester'] };
let target = null, multi = false, lastItems = [];
/* who the e-mail is from: the account's own name, major and university (written once; fixed while subscribed, so a
   subscription is used only for its owner) */
const ID = ['name', 'major', 'uni'];
const F = ['g', 'majorEn', 'term', 'phone', 'skills'];
F.forEach(k => { const el = $('#f-' + k); if (ST.form[k] != null && ST.form[k] !== '') el.value = ST.form[k]; el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => { ST.form[k] = el.value.slice(0, 160); save(); mail(); }); });
const idv = k => String((U.profile || {})[k] || '').trim();
const v = k => ID.includes(k) ? idv(k) : ($('#f-' + k).value || '').trim();
const locked = () => active();   // while subscribed, the name, major and university stay as they are
function mailText() {
  const ar = ST.lang !== 'en', name = v('name') || (ar ? '[اسمك]' : '[Your name]'), major = v('major') || (ar ? '[تخصصك]' : ''), term = TERM[v('term')] || TERM.sum, skills = v('skills'), phone = v('phone'), uni = v('uni'), f = v('g') === 'f';
  if (ar) return {
    subject: `طلب تدريب تعاوني · ${major} · ${name}`,
    body: `السلام عليكم ورحمة الله وبركاته،\n\nأنا ${name}، ${f ? 'طالبة' : 'طالب'} في تخصص ${major}${uni ? ` في ${uni}` : ''}، ويسعدني أن أتقدم بطلب التدريب التعاوني لدى ${target ? target.name : 'جهتكم الموقرة'} خلال ${term[0]}.\n\n${skills ? `أتطلع إلى التدريب في مجالات ${skills}، والمساهمة في أعمال الفريق واكتساب خبرة عملية تضيف لي ولكم.\n\n` : ''}أرفقت لكم سيرتي الذاتية وخطاب التدريب من الجامعة، ويسعدني تزويدكم بأي معلومات إضافية.\n\n${f ? 'شاكرة' : 'شاكر'} لكم وقتكم واهتمامكم،\n${name}${phone ? `\nجوال: ${phone}` : ''}`
  };
  const mj = v('majorEn') || 'Information Technology';
  return {
    subject: `Cooperative Training Request · ${mj} · ${name}`,
    body: `Dear Hiring Team,\n\nMy name is ${name}, ${/^[AEIOU]/i.test(mj) ? 'an' : 'a'} ${mj} student${uni ? ` at ${uni}` : ''}. I would like to apply for a cooperative training position at ${target ? 'your organization' : 'your organization'} during ${term[1]}.\n\n${skills ? `I am keen to contribute in areas such as ${skills}, and to gain hands-on experience with your team.\n\n` : ''}Please find attached my CV and the university training letter. I would be glad to provide any further information.\n\nThank you for your time and consideration.\n\nBest regards,\n${name}${phone ? `\nMobile: ${phone}` : ''}`
  };
}
const MAILABLE = () => ORGS.filter(o => o.hasMail);
const picked = () => MAILABLE().filter(o => ST.multi[o.id]);
const BATCH = 25;
const BSEC = (() => { const m = {}; ORGS.filter(o => o.hasMail).forEach(o => (m[o.sector] = m[o.sector] || []).push(o));
  const e = Object.entries(m).sort((a, b) => b[1].length - a[1].length), big = e.filter(x => x[1].length >= 4), rest = e.filter(x => x[1].length < 4).flatMap(x => x[1]);
  return rest.length ? [...big, ['مجالات أخرى', rest]] : big; })();
function batches() { const a = [...new Set(picked().map(mailOf).filter(Boolean))], out = []; for (let i = 0; i < a.length; i += BATCH) out.push(a.slice(i, i + BATCH)); return out; }
function bulkBar() {
  const n = picked().length, shownMail = lastItems.filter(o => o.hasMail).length, lock = !active();
  const chip = (k, t) => `<button type="button" class="btn sm" data-bulk="${k}">${t}</button>`;
  $('#bulk').innerHTML = `<div class="bulkin">
    <div class="bhead"><div><h3>قدّم على أكثر من جهة بإيميل واحد</h3>
      <p>اختر الجهات، ونجهّز لك إيميل واحد ينرسل لها كلها من بريدك. كل جهة توصلها نسخة مخفية، فما تشوف الجهات الثانية.</p></div>
      <span class="bcount${n ? ' on' : ''}" aria-live="polite"><b>${n}</b>جهة مختارة</span></div>
    <ol class="bsteps">
      <li><span class="bn">1</span><div><b>اختر الجهات</b>
        <div class="brow">${chip('all', `كل الجهات اللي لها إيميل (${MAILABLE().length})`)}${shownMail && shownMail < MAILABLE().length ? chip('shown', `الجهات المعروضة تحت (${shownMail})`) : ''}${Object.keys(ST.saved).length ? chip('mine', 'قائمتي ★') : ''}${n ? chip('none', 'امسح الاختيار') : ''}</div>
        <div class="bsec" role="group" aria-label="اختر حسب المجال"><span class="hint">أو اختر مجال أو أكثر:</span>${BSEC.map(([s, os]) => { const k = os.filter(o => ST.multi[o.id]).length, on = k === os.length;
          return `<button type="button" class="btn sm chipsec${on ? ' on' : k ? ' part' : ''}" data-bsec="${esc(s)}" aria-pressed="${on}" style="--sc:${sc(s)[0]}">${on ? '✓ ' : ''}${esc(s)} <small>${k && !on ? k + '/' : ''}${os.length}</small></button>`; }).join('')}</div></div></li>
      <li><span class="bn">2</span><div><b>جهّز الإيميل</b>
        <div class="brow"><button type="button" class="btn sm pri${lock ? ' lock' : ''}" data-bulk="go" ${n ? '' : 'disabled'}>${n ? `جهّز الإيميل لـ ${n} جهة` : 'اختر جهة أول'}</button></div></div></li>
      <li><span class="bn">3</span><div><b>أرسل من بريدك</b>
        <p class="hint">يفتح بريدك والإيميل جاهز، أرفق السيرة الذاتية وخطاب التدريب واضغط إرسال. إذا الجهات أكثر من ${BATCH} نقسمها دفعات.</p></div></li>
    </ol></div>`;
}
function mail() {
  ID.forEach(k => { $('#f-' + k).value = idv(k) || '—'; });
  const on = active();
  $('#idnote').innerHTML = !S ? '' : on ? '🔒 الإيميل باسمك وبياناتك المسجّلة في حسابك، وما تتغيّر طول الاشتراك.' : `<span>الاسم والتخصص والجامعة من حسابك.</span><button type="button" class="linkb" data-acct>عدّلها</button>`;
  const comp = $('#composer'); let ml = $('.mlock', comp);
  if (!on) { if (!ml) { ml = document.createElement('div'); ml.className = 'mlock'; comp.appendChild(ml); } ml.innerHTML = `<b>🔒 إيميل التقديم للمشتركين</b><p>بعد الاشتراك يتجهّز إيميلك باسمك وجامعتك وتخصصك، لجهة وحدة أو لعدة جهات مرة وحدة.</p><button type="button" class="btn pri" data-go="plans">${S ? 'فعّل اشتراكك' : 'ابدأ واشترك'}</button>`; }
  else if (ml) ml.remove();
  $('#preview').classList.toggle('locked', !on); $('#copy').classList.toggle('lock', !on); $('#mailto').classList.toggle('lock', !on);
  const m = mailText(), ar = ST.lang !== 'en', addr = target && mailOf(target);
  const p = $('#preview'); p.dir = ar ? 'rtl' : 'ltr';
  let body = esc(m.body);
  if (target) body = body.split(esc(target.name)).join(`<mark>${esc(target.name)}</mark>`);
  p.innerHTML = `<span class="subj">${esc(m.subject)}</span>${body}`;
  $('#to').innerHTML = target
    ? `<b>إلى:</b> <span class="who" style="--sc:${sc(target.sector)[0]};--sc2:${sc(target.sector)[1]}">${avatar(target)}${esc(target.name)}</span> ${addr ? `<span class="chipmail"><code>${esc(addr)}</code><button type="button" data-copy="${esc(addr)}">نسخ</button></span>` : `<span class="hint">${target.apply.some(x => x.t === 'web') ? 'التقديم من صفحة التقديم في موقع الجهة، وانسخ الإيميل لو احتجته' : via(target, true)}</span>`}<button type="button" class="btn sm" id="untarget">إلغاء الاختيار</button>`
    : `<span class="hint">اختر جهة من الدليل بزر «جهّز الإيميل» ويتعبّى اسمها وعنوانها تلقائيًا.</span>`;
  paintLogos($('#to'));
  $('#mailto').href = on ? `mailto:${addr || ''}?subject=${encodeURIComponent(m.subject)}&body=${encodeURIComponent(m.body)}` : '#plans';
  $('#mailto').style.display = '';
  if (multi && picked().length && active()) {
    const B = batches(), q = `subject=${encodeURIComponent(m.subject)}&body=${encodeURIComponent(m.body)}`, all = B.flat();
    $('#to').innerHTML = `<div class="multi"><div><b>إلى:</b> ${picked().length} جهة <span class="hint">· العناوين بنسخة مخفية (BCC)</span> <button type="button" class="btn sm" id="untarget">رجوع لجهة وحدة</button></div>
      <div class="batches">${B.map((b, i) => `<span class="batch"><a class="btn sm pri" data-sent="${i}" href="mailto:?bcc=${b.map(encodeURIComponent).join(',')}&${q}">${B.length > 1 ? `افتح الدفعة ${i + 1}` : 'افتح في البريد'} (${b.length})</a><button type="button" class="btn sm" data-copy="${esc(b.join(', '))}">انسخ العناوين</button></span>`).join('')}</div>
      ${B.length > 1 ? `<p class="hint">قسّمناها على ${B.length} دفعات كل وحدة ${BATCH} عنوان، لأن برامج البريد ما تفتح عدد أكبر مرة وحدة.</p>` : ''}
      <button type="button" class="btn sm" style="align-self:flex-start" data-copy="${esc(all.join(', '))}">انسخ كل العناوين (${all.length})</button></div>`;
    $('#mailto').style.display = 'none';
  }
  $$('.seg button').forEach(b => b.classList.toggle('on', b.dataset.lang === (ar ? 'ar' : 'en')));
}
$('.seg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; ST.lang = b.dataset.lang; save(); mail(); });
$('#copy').addEventListener('click', () => { if (!need('إيميل التقديم')) return; const m = mailText(); copy(m.subject + '\n\n' + m.body); });
$('#mailto').addEventListener('click', e => { if (!active()) { e.preventDefault(); need('إيميل التقديم'); } });

/* ---------- 4. the directory ---------- */
const initials = n => {
  const w = String(n).replace(/^(شركة|الشركة|مجموعة|هيئة|الهيئة|وزارة|جامعة|الجامعة|مستشفى|بنك|مصرف|مدينة|المؤسسة|مؤسسة|مركز|المركز|الكلية|كلية|جمعية|مكتب|مصنع|معهد|صندوق)\s+/, '').trim();
  if (/^[A-Za-z0-9]/.test(w) || !/[؀-ۿ]/.test(w)) return w.replace(/[^A-Za-z0-9 ]/g, '').split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toUpperCase() || '•';
  return ((w.split(/\s+/).find(x => !/^(الملك|الأمير|الأميرة|الإمام|العامة|العام|و)$/.test(x)) || '').replace(/^(ال|لل)/, '')).charAt(0) || '•';
};
/* logos: the site owner's logo first, then the organisation's official logo (Wikidata), then a large site icon;
   kept on this device, «none» looked up again after a week */
const LKEY = 'coop-logos-v3';
let LC = ls.get(LKEY, {}) || {};
const lkey = o => o.dom || o.wiki || '';
const avatar = o => {
  if (o.logo) return `<span class="av logo${o.logoWide ? ' wide' : ''}"><img src="${o.logo}" alt="" decoding="async"></span>`;
  const k = lkey(o);
  if (!k || (LC[k] === '' && Date.now() - (LC['~' + k] || 0) < 7 * DAY)) return `<span class="av" aria-hidden="true">${esc(initials(o.name))}</span>`;
  return LC[k] ? `<span class="av logo"><img src="${esc(LC[k])}" alt="" referrerpolicy="no-referrer" decoding="async"></span>` : `<span class="av logo wait" data-logo="${esc(o.id)}" aria-hidden="true"></span>`;
};
const tryImg = (url, min, st) => new Promise(res => { const im = new Image(); let done = false; const end = x => { if (!done) { done = true; res(x); } }; im.referrerPolicy = 'no-referrer'; im.onload = () => end(im.naturalWidth >= min ? url : null); im.onerror = () => end(null); im.src = url; setTimeout(() => { if (!done && st) st.slow = true; end(null); }, 12000); });
let WDp = null;
const wdLoad = () => WDp || (WDp = (async () => {
  const c = ls.get('coop-wd-v2', null); if (c && c.t > Date.now() - 30 * DAY && c.m) return c.m;
  const doms = [...new Set(ORGS.map(o => o.dom).filter(Boolean))], arts = [...new Set(ORGS.map(o => o.wiki).filter(Boolean))];
  const urls = doms.flatMap(d => ['https://', 'http://'].flatMap(sch => ['', 'www.'].flatMap(w => [`<${sch}${w}${d}/>`, `<${sch}${w}${d}>`]))).join(' ');
  const wiki = arts.map(t => `<https://en.wikipedia.org/wiki/${encodeURIComponent(t).replace(/%28/g, '(').replace(/%29/g, ')').replace(/%2C/g, ',')}>`).join(' ');
  const q = `SELECT ?k ?logo WHERE { { VALUES ?k { ${urls} } ?item wdt:P856 ?k . } UNION { VALUES ?k { ${wiki} } ?k schema:about ?item . } ?item wdt:P154 ?logo . }`;
  const m = {};
  try {
    const r = await fetch('https://query.wikidata.org/sparql', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/sparql-results+json' }, body: 'query=' + encodeURIComponent(q) });
    if (r.ok) { (await r.json()).results.bindings.forEach(b => { const k = b.k.value, logo = b.logo.value.replace(/^http:/, 'https:') + '?width=256'; const key = /wikipedia\.org\/wiki\//.test(k) ? decodeURIComponent(k.split('/wiki/')[1]) : k.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''); if (!m[key]) m[key] = logo; }); ls.set('coop-wd-v2', { t: Date.now(), m }); }
  } catch (e) {}
  return m;
})());
const PEND = {};
function findLogo(o) {
  const k = lkey(o); if (PEND[k]) return PEND[k];
  const st = {};
  return PEND[k] = (async () => {
    const wd = await wdLoad();
    for (const u of [o.dom && wd[o.dom], o.wiki && wd[o.wiki]]) if (u && await tryImg(u, 24, st)) return u;
    if (o.dom) { const d = o.dom, g = h => `https://t1.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&url=https://${h}&size=256`;
      for (const [u, min] of [[g(d), 64], [g('www.' + d), 64], [`https://${d}/apple-touch-icon.png`, 96], [`https://www.google.com/s2/favicons?domain=${d}&sz=128`, 32]]) if (await tryImg(u, min, st)) return u; }
    return '';
  })().then(u => { if (u || !st.slow) { LC[k] = u; if (u) delete LC['~' + k]; else LC['~' + k] = Date.now(); ls.set(LKEY, LC); } else delete PEND[k]; return u; });
}
function paintLogos(root) {
  $$('.av.logo.wait', root).forEach(box => {
    const o = ORGS.find(x => x.id === box.dataset.logo); if (!o) return box.remove();
    findLogo(o).then(u => $$(`.av.logo.wait[data-logo="${o.id}"]`).forEach(b => { if (!u) { b.className = 'av'; b.removeAttribute('data-logo'); b.textContent = initials(o.name); return; } b.classList.remove('wait'); b.removeAttribute('data-logo'); b.innerHTML = `<img src="${esc(u)}" alt="" referrerpolicy="no-referrer">`; }));
  });
}
const STATUS = [['', 'لم أقدّم بعد'], ['1', 'قدّمت'], ['2', 'مقابلة'], ['3', 'قبول ✓']];
const SECTORS = (() => { const c = {}; ORGS.forEach(o => c[o.sector] = (c[o.sector] || 0) + 1); return Object.entries(c).sort((a, b) => b[1] - a[1]); })();
const TOP = SECTORS.filter(s => s[1] >= 6).map(s => s[0]);
let tab = 'all', filt = '', shown = 24;
const norm = s => String(s).toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[ًٌٍَُِّْـ]/g, '');
const site = o => /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i.test(o.dom || '') ? 'https://' + o.dom.toLowerCase() + '/' : '';
function via(o, plain) {
  if (!active()) return plain ? 'طريقة التقديم للمشتركين' : `<p class="lockline">🔒 طريقة التقديم لهذي الجهة للمشتركين <button type="button" class="btn sm" data-go="plans">الاشتراك</button></p>`;
  if (o.apply.some(a => a.t === 'mail' || a.t === 'web')) return '';
  const uni = o.apply.find(a => a.t === 'uni'), walk = o.apply.find(a => a.t === 'walk');
  const t = uni ? 'التقديم عن طريق الجامعة بخطاب التدريب' : walk ? 'التقديم حضوريًا في مقر الجهة' : 'التقديم بخطاب من موقع التدريب في جامعتك';
  return plain ? t : `<p class="via"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>${t}</p>`;
}
function actions(o, big) {
  const saved = !!ST.saved[o.id], st = ST.status[o.id] || '', on = active(), m = on && o.apply.find(a => a.t === 'mail'), w = on && o.apply.find(a => a.t === 'web'), tel = on && o.apply.find(a => a.t === 'tel');
  return `<div class="acts">
      <button type="button" class="btn sm pri${on ? '' : ' lock'}" data-target="${o.id}">جهّز الإيميل</button>
      ${w || site(o) ? `<a class="btn sm" href="${esc(w ? w.v : site(o))}" target="_blank" rel="noopener">${w ? 'صفحة التقديم ↗' : 'موقع الجهة ↗'}</a>` : ''}
      ${tel ? `<a class="btn sm" href="tel:${esc(tel.v)}" dir="ltr">☎ ${esc(tel.v)}</a>` : ''}
      ${o.hasMail ? `<button type="button" class="btn sm pick${ST.multi[o.id] ? ' on' : ''}" data-pick="${o.id}" aria-pressed="${!!ST.multi[o.id]}">${ST.multi[o.id] ? '✓ ضمن الإرسال الجماعي' : '+ للإرسال الجماعي'}</button>` : ''}
      ${big ? `<button type="button" class="btn sm" data-star="${o.id}">${saved ? '★ في قائمتي' : '☆ احفظها في قائمتي'}</button>` : ''}
      ${saved ? `<select class="status st${st}" data-status="${o.id}" aria-label="حالة الطلب">${STATUS.map(([k, t]) => `<option value="${k}" ${k === st ? 'selected' : ''}>${t}</option>`).join('')}</select>` : ''}
    </div>`;
}
function orgCard(o) {
  const saved = !!ST.saved[o.id], [c1, c2] = sc(o.sector);
  return `<article class="card org has${saved ? ' saved' : ''}" style="--sc:${c1};--sc2:${c2}" data-id="${o.id}" tabindex="0" role="button" aria-label="${esc(o.name)}: التفاصيل">
    <button type="button" class="star" data-star="${o.id}" aria-pressed="${saved}" aria-label="${saved ? 'شيلها من قائمتي' : 'احفظها في قائمتي'}: ${esc(o.name)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" fill="${saved ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg></button>
    <div class="oh">${avatar(o)}<div><h3>${esc(o.name)}</h3><div class="meta"><span class="pill s">${esc(o.sector)}</span>${o.city ? `<span class="pill">${esc(o.city)}</span>` : ''}</div></div></div>
    ${o.love ? `<span class="love"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/></svg>تقييم الطلاب (${o.loveN}) <em>· اضغط لعرضه</em></span>` : ''}
    ${o.note ? `<p class="note">${esc(o.note)}</p>` : ''}
    ${via(o)}
    ${actions(o)}
  </article>`;
}
function list() {
  const qs = norm($('#q').value.trim()).split(/\s+/).filter(Boolean), savedN = Object.keys(ST.saved).length;
  $('#n-mine').textContent = savedN;
  const counts = [1, 2, 3].map(k => Object.keys(ST.saved).filter(id => ST.status[id] === String(k)).length);
  $('#pipe').innerHTML = savedN ? `<span><i style="background:#F5B400"></i>محفوظة <b>${savedN}</b></span><span><i style="background:#2F8CFF"></i>قدّمت <b>${counts[0]}</b></span><span><i style="background:var(--amber)"></i>مقابلة <b>${counts[1]}</b></span><span><i style="background:var(--ok)"></i>قبول <b>${counts[2]}</b></span>` : '';
  const items = ORGS.filter(o => (tab !== 'mine' || ST.saved[o.id])
      && (!filt || (filt === '_love' ? o.love : filt === '_direct' ? o.direct : filt === '_other' ? !TOP.includes(o.sector) : o.sector === filt))
      && (!qs.length || (h => qs.every(t => h.includes(t)))(norm([o.name, o.aka, o.sector, o.city, o.note, o.dom].join(' ')))))
    .sort((a, b) => ((b.pin || 0) - (a.pin || 0)) || (b.love - a.love) || (b.direct - a.direct));
  lastItems = items; bulkBar();
  $('#list').innerHTML = items.slice(0, shown).map(orgCard).join('') || `<div class="empty">${tab === 'mine' ? 'قائمتك فاضية. احفظ الجهات اللي تعجبك بالنجمة ☆ وتطلع هنا.' : 'ما لقينا شي بهالبحث. جرّب كلمة ثانية.'}</div>`;
  $('#more').hidden = items.length <= shown;
  paintLogos($('#list'));
  if (!RM) $$('#list .org').forEach((c, i) => { c.style.animation = `fadein .35s ${Math.min(i, 12) * 25}ms both`; });
}
const chipList = [['', 'الكل', ORGS.length], ['_love', '★ عليها تقييم', loved, 'lovechip'], ['_direct', 'إيميل أو صفحة تقديم', ORGS.filter(o => o.direct).length]]
  .concat(TOP.map(s => [s, s, SECTORS.find(x => x[0] === s)[1]]), [['_other', 'قطاعات أخرى', ORGS.filter(o => !TOP.includes(o.sector)).length]]);
$('#chips').innerHTML = chipList.map(([k, t, n, cls]) => `<button type="button" class="chip${cls ? ' ' + cls : ''}${k === filt ? ' on' : ''}" data-f="${esc(k)}" ${SC[k] ? `style="--sc:linear-gradient(120deg,${SC[k][0]},${SC[k][1]})"` : ''}>${SC[k] || cls ? '<i></i>' : ''}${esc(t)} <small>${n}</small></button>`).join('');
$('#n-all').textContent = ORGS.length;
$('#chips').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (!b) return; filt = b.dataset.f; shown = 24; $$('.chip').forEach(c => c.classList.toggle('on', c === b)); list(); });
$$('.tab', $('#dir')).forEach(t => t.addEventListener('click', () => { tab = t.dataset.tab; shown = 24; $$('.tab', $('#dir')).forEach(x => { x.classList.toggle('on', x === t); x.setAttribute('aria-selected', x === t); }); list(); }));
$('#q').addEventListener('input', () => { shown = 24; list(); });
$('#more').addEventListener('click', () => { shown += 24; list(); });

/* ---------- the sheet: an organisation, the sign-in, the account, the policies ---------- */
let lastFocus = null, openId = null;
function sheet(html, cls, colors) {
  const s = $('#sheet2'); s.className = 'sheet2' + (cls ? ' ' + cls : '');
  s.style.setProperty('--sc', (colors || [])[0] || 'var(--c1)'); s.style.setProperty('--sc2', (colors || [])[1] || 'var(--c2)');
  s.innerHTML = html;
  const d = $('#dlg'); if (!d.classList.contains('on')) { lastFocus = document.activeElement; d.classList.add('on'); d.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden'; }
  paintLogos(s); setTimeout(() => { const f = $('input, .x', s); if (f) f.focus(); }, 40);
}
function closeSheet() { const d = $('#dlg'); if (!d.classList.contains('on')) return; d.classList.remove('on'); d.setAttribute('aria-hidden', 'true'); document.body.style.overflow = ''; openId = null; if (lastFocus) lastFocus.focus(); }
const head = (t, sub, av) => `<div class="hd"><button type="button" class="x" data-close aria-label="إغلاق">×</button><div class="oh">${av || ''}<div><h3 id="dlg-t">${t}</h3>${sub ? `<div class="meta">${sub}</div>` : ''}</div></div></div>`;
let PUB = null;
async function loadPub() { if (PUB) return PUB; try { PUB = await db('coop/reviews/pub') || {}; } catch (e) { PUB = {}; } return PUB; }
async function openOrg(id) {
  const o = ORGS.find(x => x.id === id); if (!o) return;
  openId = id;
  const x = o.xp, yrs = x && x.years && x.years.length ? (x.years.length > 1 ? `${x.years[0]}–${x.years[x.years.length - 1]}` : String(x.years[0])) : '';
  const draw = (pub) => {
    const quotes = [...((x && x.pos) || []), ...pub.map(r => r.text)];
    const chans = active() ? o.apply.map(a => a.t === 'mail' ? `<span class="chipmail"><code>${esc(a.v)}</code><button type="button" data-copy="${esc(a.v)}">نسخ</button></span>` : a.t === 'tel' ? `<span class="chipmail">☎ <code>${esc(a.v)}</code></span>` : '').join('') : '';
    return head(esc(o.name), `<span class="pill">${esc(o.sector)}</span>${o.city ? `<span class="pill">${esc(o.city)}</span>` : ''}${yrs ? `<span class="pill en">${yrs}</span>` : ''}`, avatar(o))
      + `<div class="bd">
        ${o.note ? `<p class="note">${esc(o.note)}</p>` : ''}
        ${active() ? `<div><h4><i>➜</i>طريقة التقديم</h4>${chans ? `<div class="row">${chans}</div>` : ''}${via(o)}</div>` : via(o)}
        ${quotes.length ? `<div><h4><i>★</i>تقييم الطلاب</h4><div class="quotes">${quotes.map((p, i) => `<p class="qt" style="animation-delay:${i * 70}ms">${esc(p)}</p>`).join('')}</div></div>` : o.love ? `<p class="lockline">★ عليها ${o.loveN} ${o.loveN > 2 ? 'تقييمات' : 'تقييم'} من الطلاب، تنفتح مع الاشتراك</p>` : ''}
        ${x && x.depts && x.depts.length ? `<div><h4><i>✦</i>أقسام تدرّبوا فيها</h4><div class="tagz">${x.depts.slice(0, 8).map(d => `<span class="pill s">${esc(d)}</span>`).join('')}</div></div>` : ''}
        ${x && x.how && x.how.length ? `<div><h4><i>➜</i>كيف قدّموا</h4><div class="tagz">${x.how.map(h => `<span class="pill">${esc(h)}</span>`).join('')}</div></div>` : ''}
        ${actions(o, true)}
        ${active() && ST.status[o.id] === '3' ? `<form class="rvform" id="fReview" data-org="${o.id}"><b>تدربت هنا؟ شارك تجربتك</b><label class="fld">تجربتك (كيف قدّمت، وش سويت، نصيحتك)<textarea name="text" minlength="40" maxlength="1200" required></textarea></label><div class="fgrid"><label class="fld">القسم<input name="dept" maxlength="60"></label><label class="fld">التقييم<select name="rate"><option value="5">★★★★★</option><option value="4">★★★★</option><option value="3">★★★</option><option value="2">★★</option><option value="1">★</option></select></label></div><div class="err"></div><button class="btn pri">أرسل للمراجعة</button><p class="hint">نراجعها قبل النشر، وما ننشر اسمك. لا تكتب أسماء أشخاص.</p></form>` : ''}
      </div>`;
  };
  sheet(draw([]), '', sc(o.sector));
  const pub = Object.values(await loadPub()).filter(r => r.org === id);
  if (pub.length && openId === id) { $('#sheet2').innerHTML = draw(pub); paintLogos($('#sheet2')); }
}
const uniSel = (val, dis) => `<select name="uni"${dis ? ' disabled' : ''} required><option value="">اختر جامعتك</option>${CFG.unis.map(u => `<option${u === val ? ' selected' : ''}>${esc(u)}</option>`).join('')}</select>`;
const notReady = `<p class="msgbox info">التسجيل يفتح قريباً. تقدر تتصفّح الدليل والخطوات الحين.</p>`;
/* the account: the student writes the name once. That opens an account on this device right away (anonymous sign-in),
   and it stays signed in. Adding an e-mail and a password keeps the same account and opens it on any other device. */
function openAuth(mode, why) {
  const login = mode === 'login';
  sheet(head(login ? 'دخول بالإيميل' : 'أهلاً فيك 👋', why ? `<span class="hint">${esc(why)}</span>` : (login ? '<span class="hint">لحساب حفظته بإيميل من قبل</span>' : '<span class="hint">اكتب اسمك مرة وحدة، وخطواتك تنحفظ لك على طول</span>'))
    + `<div class="bd auth">${READY ? '' : notReady}
    ${login ? `<form id="fLogin" novalidate>
      <label class="fld">الإيميل<input name="email" type="email" required autocomplete="email" dir="ltr"></label>
      <label class="fld">كلمة المرور<input name="pass" type="password" required autocomplete="current-password" dir="ltr"></label>
      <div class="err" aria-live="polite"></div><button class="btn pri"${READY ? '' : ' disabled'}>دخول</button>
      <button type="button" class="linkb hint" data-reset>نسيت كلمة المرور؟</button>
      <button type="button" class="linkb hint" data-auth="start">ما عندي حساب: أبدأ باسمي</button></form>`
    : `<form id="fStart" novalidate>
      <label class="fld">اسمك<input name="name" required maxlength="40" autocomplete="name" value="${esc(ST.form.name || '')}"></label>
      <label class="fld">تخصصك<input name="major" maxlength="60" value="${esc(ST.form.major || '')}" placeholder="مثال: تقنية المعلومات"></label>
      <label class="fld">جامعتك${uniSel(ST.form.uni)}</label>
      <label class="row hint"><input type="checkbox" name="ok" checked> أوافق على <button type="button" class="linkb" data-legal="terms">الشروط</button> و<button type="button" class="linkb" data-legal="privacy">الخصوصية</button></label>
      <div class="err" aria-live="polite"></div><button class="btn pri"${READY ? '' : ' disabled'}>يلا نبدأ</button>
      <ul class="why"><li>بدون إيميل ولا كلمة مرور، وتبقى مسجّل على هالجهاز</li><li>تبي حسابك على جهاز ثاني؟ احفظه بإيميلك من «حسابي» متى ما بغيت</li></ul>
      <button type="button" class="linkb hint" data-auth="login">عندي حساب محفوظ بإيميل</button></form>`}</div>`, 'auth');
}
const linkForm = why => `<form id="fLink" novalidate><p class="msgbox info">${why || 'حسابك محفوظ على هالجهاز بس. أضف إيميلك وكلمة مرور عشان تفتحه من أي جهاز، وما يضيع اشتراكك.'}</p>
  <label class="fld">الإيميل<input name="email" type="email" required autocomplete="email" dir="ltr"></label>
  <label class="fld">كلمة المرور (8 أحرف أو أكثر)<input name="pass" type="password" required minlength="8" autocomplete="new-password" dir="ltr"></label>
  <div class="err" aria-live="polite"></div><button class="btn pri">احفظ حسابي</button></form>`;
function openAccount(why) {
  const p = U.profile, n = p.name || ST.form.name || 'حسابي';
  sheet(head(esc(n), `${S.email ? `<span class="pill en">${esc(S.email)}</span>` : '<span class="pill">محفوظ على هالجهاز</span>'}${active() ? `<span class="pill s">مشترك حتى ${fmtD(U.sub.until)}</span>` : '<span class="pill">بدون اشتراك</span>'}`, `<span class="av" aria-hidden="true">${esc(n.charAt(0))}</span>`)
    + `<div class="bd auth">${S.email ? '' : linkForm(why)}<form id="fProfile">${locked() ? '<p class="msgbox info">🔒 اسمك وتخصصك وجامعتك مقفلة طول الاشتراك، عشان الإيميلات تطلع باسمك أنت بس.</p>' : ''}<div class="fgrid"><label class="fld">اسمك الكامل<input name="name" required maxlength="40" value="${esc(n === 'حسابي' ? '' : n)}"${locked() ? ' disabled' : ''}></label><label class="fld">تخصصك<input name="major" maxlength="60" value="${esc(p.major || '')}"${locked() ? ' disabled' : ''}></label><label class="fld">جامعتك${uniSel(p.uni, locked())}</label></div><div class="err"></div>${locked() ? '' : '<button class="btn">احفظ بياناتي</button>'}</form>
    <div class="row">${active() ? '' : '<button type="button" class="btn sm pri" data-go="plans">فعّل اشتراكك</button>'}${S.email ? '<button type="button" class="btn sm" data-reset>غيّر كلمة المرور</button>' : ''}<button type="button" class="btn sm" data-contact>تواصل معنا</button><button type="button" class="btn sm" data-out>تسجيل الخروج</button></div></div>`, 'auth');
}
function openContact() {
  sheet(head('تواصل معنا', '<span class="hint">اقتراح، مشكلة، معلومة غلط عن جهة، أو طلب حذف حسابك.</span>')
    + `<div class="bd auth">${S ? `<form id="fMsg"><label class="fld">الموضوع<select name="kind"><option>استفسار</option><option>مشكلة تقنية</option><option>معلومة غلط عن جهة</option><option>الاشتراك والدفع</option><option>طلب حذف الحساب</option></select></label><label class="fld">رسالتك<textarea name="text" required minlength="10" maxlength="1500"></textarea></label><div class="err"></div><button class="btn pri">أرسل</button><p class="hint">${S.email ? `نرد عليك على ${esc(S.email)}.` : 'احفظ حسابك بإيميلك من «حسابي» عشان نقدر نرد عليك.'}</p></form>`
      : `<p>سجّل دخولك عشان ترسل رسالة ونرد عليك، أو تواصل معنا في <a href="${CFG.telegram}" target="_blank" rel="noopener">قروب التيليجرام</a>.</p><button type="button" class="btn pri" data-auth="login">تسجيل الدخول</button>`}</div>`, 'auth');
}
const LEGAL = {
  terms: ['الشروط والأحكام', [['عن المنصة', 'زبدة للتدريب التعاوني منصة مستقلة وغير رسمية تساعد الطلاب في البحث عن جهات التدريب التعاوني والاستعداد للتقديم ومتابعته. ما تتبع أي جامعة أو جهة تدريب ولا تمثلها.'], ['حدود الخدمة', 'ما نضمن القبول أو المقابلة في أي جهة. معلومات الجهات من مصادر عامة ومن الطلاب ونحدّثها باستمرار، لكن تأكد دائماً من القناة الرسمية للجهة.'], ['حسابك', 'أنت مسؤول عن سرية كلمة مرورك. الحساب شخصي، وكود التفعيل لصاحبه ويُستخدم مرة وحدة.'], ['الاستخدام المقبول', 'ممنوع نسخ الدليل أو إعادة نشره أو بيعه، وممنوع إرسال رسائل مزعجة للجهات. نقدر نوقف أي حساب يخالف هذي الشروط.']]],
  privacy: ['سياسة الخصوصية', [['وش نجمع', 'اسمك وإيميلك وتخصصك، وخطواتك وقائمتك اللي تحفظها. ما نطلب كلمة مرور الجامعة أبداً، وما نخزن بيانات بطاقات.'], ['من يشوفها', 'بياناتك ما يشوفها غيرك، إلا إدارة المنصة عند الحاجة لخدمتك. التجارب المنشورة تظهر بدون اسمك.'], ['الحذف', 'تقدر تطلب حذف حسابك وبياناتك في أي وقت من «تواصل معنا»، ونحذفها خلال 30 يوم.']]],
  refund: ['الاشتراك والاسترداد', [['المدة', `الاشتراك ${CFG.days} يوم من يوم تفعيل الكود، بدون تجديد تلقائي.`], ['الاسترداد', 'إذا واجهتك مشكلة تقنية تمنعك من استخدام المزايا المدفوعة وما قدرنا نحلها، تقدر تطلب الاسترداد خلال 7 أيام من الدفع. والكود اللي ما انستخدم يُسترد كاملاً خلال 7 أيام.'], ['المجموعات', 'كل طالب في المجموعة يدفع حصته ويوصله كوده. إذا ما اكتملت المجموعة، يتحوّل اشتراك من دفع إلى فردي بدفع الفرق أو يسترد المبلغ.'], ['ما يشمله', 'عدم القبول في جهة، أو تأخر رد الجهات، أو تغيّر طريقة التقديم عندها، ما يعتبر مشكلة تقنية.']]]
};
const openLegal = k => { const [t, L] = LEGAL[k]; sheet(head(t, '<span class="hint">آخر تحديث: ديسمبر 2026</span>') + `<div class="bd legal">${L.map(([h, p]) => `<div><h4>${h}</h4><p>${p}</p></div>`).join('')}</div>`); };
$('#dlg').addEventListener('click', e => { if (e.target.id === 'dlg' || e.target.closest('[data-close]')) closeSheet(); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeSheet();
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.org.has')) { e.preventDefault(); openOrg(e.target.dataset.id); }
  if (e.key === 'Tab' && $('#dlg').classList.contains('on')) { const f = $$('#sheet2 button, #sheet2 a, #sheet2 select, #sheet2 input, #sheet2 textarea'); if (!f.length) return; if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); } }
});

/* ---------- 5. subscription ---------- */
function plans() {
  $('#plansLead').textContent = active() ? `اشتراكك فعّال لين ${fmtD(U.sub.until)}.` : `التسجيل مجاني. الاشتراك ترم واحد (${CFG.days} يوم) يفتح طريقة التقديم لكل جهة، والإيميل الجاهز لأي جهة، والإرسال الجماعي، وتجارب الطلاب. تدفع مرة وحدة وبدون تجديد تلقائي.`;
  if (active()) {
    const left = Math.ceil((U.sub.until - Date.now()) / DAY);
    $('#planBox').innerHTML = `<div class="card subon"><span class="big">${left}</span><div><b>يوم باقي على اشتراكك</b><p class="hint">ينتهي ${fmtD(U.sub.until)}. عندك كود ثاني؟ يضيف أيامه على اشتراكك.</p></div><form id="fCode" class="row code" style="margin-inline-start:auto"><input class="btn" name="code" maxlength="20" placeholder="XXXX-XXXX-XXXX" aria-label="كود التفعيل" autocomplete="off"><button class="btn sm pri">فعّل</button><div class="err" style="flex-basis:100%"></div></form></div>`;
    return;
  }
  const P = CFG.plans;
  $('#planBox').innerHTML = `<div class="plans">${P.map(p => `<div class="card plan${p.best ? ' best' : ''}">${p.best ? '<span class="tagb">أفضل سعر</span>' : ''}<h3>${p.name}</h3><p class="hint">${p.sub}</p><div class="pr">${p.price} <small>ر.س لكل طالب</small></div><p class="hint">${p.n > 1 ? `${p.n} طلاب · الإجمالي ${p.price * p.n} ر.س · توفّر ${P[0].price - p.price} ر.س` : 'طالب واحد · دفعة وحدة'}</p><ul><li>طريقة التقديم لكل جهة</li><li>الإيميل الجاهز والإرسال الجماعي</li><li>تجارب الطلاب كاملة</li></ul><button type="button" class="btn ${p.best ? 'pri' : ''}" data-plan="${p.id}">${p.n > 1 ? 'اطلب لمجموعتك' : 'اطلب اشتراكك'}</button></div>`).join('')}</div>
  <div class="subcard">
    <div class="card"><h3 style="font-size:17px;margin-bottom:4px">عندك كود تفعيل؟</h3><p class="hint" style="margin-bottom:10px">اكتبه هنا ويتفعّل اشتراكك على طول. كل كود يُستخدم مرة وحدة.</p><form id="fCode" class="code" style="display:grid;gap:10px"><input class="btn" name="code" maxlength="20" placeholder="XXXX-XXXX-XXXX" aria-label="كود التفعيل" autocomplete="off"><div class="err"></div><button class="btn pri">فعّل اشتراكي</button></form></div>
    <div class="card" id="orderCard"><h3 style="font-size:17px;margin-bottom:4px">كيف أشترك؟</h3><ol class="steps" style="margin-top:8px"><li><span class="n">1</span>اختر الباقة واطلبها من هنا.</li><li><span class="n">2</span>نرسل لك طريقة الدفع على إيميلك.</li><li><span class="n">3</span>بعد الدفع يوصلك كود لكل طالب، وتكتبه في المربع.</li></ol>${U.lastOrder ? `<p class="msgbox info">وصلنا طلبك، بنتواصل معك على إيميلك.</p>` : ''}</div>
  </div>`;
}
function openOrder(pid) {
  if (!S) return openAuth('start', 'اكتب اسمك أول، وبعدها اطلب اشتراكك');
  if (!S.email) return openAccount('قبل الطلب: احفظ حسابك بإيميلك. عليه نرسل لك طريقة الدفع والكود، وما يضيع اشتراكك لو غيّرت جهازك.');
  const p = CFG.plans.find(x => x.id === pid) || CFG.plans[0];
  sheet(head(`طلب ${p.name}`, `<span class="pill s">${p.n} × ${p.price} ر.س = ${p.n * p.price} ر.س</span>`)
    + `<div class="bd auth"><form id="fOrder" data-plan="${p.id}">${p.n > 1 ? `<label class="fld">إيميلات أصحابك (${p.n - 1})<textarea name="members" dir="ltr" maxlength="600" placeholder="friend@example.com" required></textarea></label><p class="hint">كل واحد يوصله كود خاص فيه، ويفعّله من حسابه.</p>` : ''}<label class="fld">ملاحظة (اختياري)<input name="note" maxlength="200"></label><div class="err"></div><button class="btn pri">أرسل الطلب</button><p class="hint">نرسل طريقة الدفع على ${esc(S.email)}. الأسعار شاملة الضريبة.</p></form></div>`, 'auth');
}

/* ---------- 6. forms, 7. questions ---------- */
const FORMS = [
  ['قبل التدريب', [['guide.pdf', 'دليل التدريب العملي'], ['conditions.pdf', 'الشروط والخطوات'], ['entity-form.pdf', 'استمارة بيانات جهة التدريب'], ['timeline.pdf', 'الخطة الزمنية لالتزامات المتدرب']]],
  ['البداية', [['start-form.pdf', 'نموذج مباشرة التدريب'], ['../CV_Template.docx', 'قالب السيرة الذاتية', 'w']]],
  ['أثناء التدريب', [['attendance.pdf', 'كشف حضور المتدرب'], ['weekly-report.pdf', 'تقرير المتابعة الأسبوعي']]],
  ['الختام', [['final-report.pdf', 'نموذج التقرير النهائي'], ['final-evaluation.pdf', 'التقييم النهائي من جهة التدريب'], ['change-entity.pdf', 'طلب تغيير جهة التدريب'], ['faq.pdf', 'الأسئلة المتكررة']]]];
$('#formsgrid').innerHTML = FORMS.map(([h, fs], i) => `<div class="card fcol" data-n="${i + 1}"><h3><i></i>${h}</h3>${fs.map(([f, t, k]) => `<a class="file" href="../coop/${f.startsWith('../') ? f.slice(3) : 'forms/' + f}" ${k ? 'download' : 'target="_blank" rel="noopener"'}><span class="ic${k ? ' w' : ''}">${k ? 'DOCX' : 'PDF'}</span><span>${t}</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14"/></svg></a>`).join('')}</div>`).join('');
const FAQ = [
  ['هل المنصة تابعة لجامعة؟', 'لا. منصة مستقلة وغير رسمية، ما تتبع أي جامعة ولا تمثلها. نساعدك في البحث والتنظيم والاستعداد، والقرار في قبولك أو تسجيل المقرر للجهة وللجامعة.'],
  ['هل تضمنون لي تدريب؟', 'لا نضمن القبول في أي جهة. نوفر لك دليل منظم، وأدوات لتجهيز طلباتك ومتابعتها، وتجارب طلاب سبقوك، عشان ترفع فرصك وتوفر وقتك.'],
  ['وش المجاني ووش اللي بالاشتراك؟', 'مجاناً: الدليل بأسماء الجهات ومجالاتها، جاهزيتك وخطواتك، قائمتك وحالة طلباتك، قالب السيرة، الإيميل، والنماذج. بالاشتراك: طريقة التقديم لكل جهة (الإيميل والصفحة والهاتف)، الإيميل الجاهز لأي جهة، الإرسال الجماعي، وتجارب الطلاب كاملة.'],
  ['كيف أفعّل اشتراكي؟', 'من قسم الاشتراك اطلب الباقة. نرسل لك طريقة الدفع على إيميلك، وبعد الدفع يوصلك كود التفعيل، تكتبه في قسم الاشتراك ويتفعّل على طول.'],
  ['كيف يشتغل اشتراك الأصدقاء والقروب؟', 'تكتب إيميلات أصحابك في الطلب. كل واحد يدفع حصته، ويوصله كود خاص فيه يفعّله من حسابه.'],
  ['هل يتجدد الاشتراك تلقائياً؟', 'لا. ما نخصم أي مبلغ تلقائياً، وبعد انتهائه تبقى خطواتك وقائمتك كلها.'],
  ['هل تطلبون كلمة مرور الجامعة؟', 'أبداً. ما نحتاج أي بيانات دخول لأنظمة الجامعة. احذر من أي أحد يطلبها منك.'],
  ['من وين معلومات الجهات؟', 'من قوائم التدريب المتداولة بين الطلاب ومواقع الجهات الرسمية، ونحدّثها باستمرار. لو لقيت معلومة غلط، بلّغنا من «تواصل معنا».'],
  ['وين ألقى النماذج الرسمية؟', 'في موقع التدريب في جامعتك. والنماذج هنا نسخ عامة تساعدك تعرف وش المطلوب في كل مرحلة.'],
  ['التقرير النهائي فردي؟', 'نعم، كل متدرب يكتب تقريره بنفسه عن تجربته ومهامه حتى لو كنتوا في نفس الجهة.']];
$('#faqs').innerHTML = FAQ.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('');

/* ---------- clicks ---------- */
const need = (what) => { if (!S) { openAuth('start', what + ' للمشتركين. ابدأ باسمك وفعّل اشتراكك'); return false; } if (!active()) { closeSheet(); toast(what + ' للمشتركين'); $('#plans').scrollIntoView({ behavior: RM ? 'auto' : 'smooth' }); return false; } return true; };
document.addEventListener('click', async e => {
  const el = e.target;
  const c = el.closest('[data-copy]'); if (c) return copy(c.dataset.copy);
  if (el.closest('#acct')) return S ? openAccount() : openAuth('start');
  const au = el.closest('[data-auth]'); if (au) return openAuth(au.dataset.auth);
  const lg = el.closest('[data-legal]'); if (lg) return openLegal(lg.dataset.legal);
  if (el.closest('[data-contact]')) return openContact();
  if (el.closest('[data-acct]')) return S ? openAccount() : openAuth('start');
  if (el.closest('[data-out]')) { if (S && !S.email && !confirm('حسابك ما فيه إيميل. لو طلعت ما تقدر ترجع له. متأكد؟')) return; closeSheet(); return signOut(); }
  const gp = el.closest('[data-go]'); if (gp) { closeSheet(); $('#' + gp.dataset.go).scrollIntoView({ behavior: RM ? 'auto' : 'smooth' }); return; }
  const pl = el.closest('[data-plan]'); if (pl) return openOrder(pl.dataset.plan);
  if (el.closest('[data-reset]')) {
    const em = S ? S.email : ($('#sheet2 [name=email]') || {}).value;
    if (!em) return toast('اكتب إيميلك أول');
    try { await idp('sendOobCode', { requestType: 'PASSWORD_RESET', email: em.trim() }); } catch (x) {}
    return toast('إذا الإيميل مسجّل، يوصلك رابط تغيير كلمة المرور');
  }
  const s = el.closest('[data-star]');
  if (s) {
    const id = s.dataset.star;
    if (ST.saved[id]) { delete ST.saved[id]; delete ST.status[id]; toast('انشالت من قائمتك'); } else { ST.saved[id] = 1; toast('انحفظت في قائمتك ★'); nudge(); }
    save(); list();
    const ns = $(`#list .star[data-star="${id}"]`); if (ns && ST.saved[id]) ns.classList.add('pop');
    if (openId === id) openOrg(id);
    return;
  }
  const t = el.closest('[data-target]');
  if (t) { if (!need('الإيميل الجاهز لأي جهة')) return; target = ORGS.find(o => o.id === t.dataset.target) || null; multi = false; closeSheet(); mail(); $('#composer').scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' }); toast('جهزنا الإيميل لـ ' + (target ? target.name : '')); return; }
  if (el.id === 'untarget') { target = null; multi = false; mail(); return; }
  const pk = el.closest('[data-pick]');
  if (pk) { const id = pk.dataset.pick; if (ST.multi[id]) delete ST.multi[id]; else ST.multi[id] = 1; save(); list(); if (multi) mail(); return; }
  const bs = el.closest('[data-bsec]');
  if (bs) { const os = (BSEC.find(x => x[0] === bs.dataset.bsec) || [0, []])[1], all = os.every(o => ST.multi[o.id]); os.forEach(o => { if (all) delete ST.multi[o.id]; else ST.multi[o.id] = 1; }); toast(all ? `انشال مجال ${bs.dataset.bsec}` : `انضاف مجال ${bs.dataset.bsec} (${os.length} جهة)`); save(); list(); if (multi) mail(); return; }
  const bk = el.closest('[data-bulk]');
  if (bk) {
    const k = bk.dataset.bulk;
    if (k === 'all') MAILABLE().forEach(o => ST.multi[o.id] = 1);
    else if (k === 'shown') lastItems.filter(o => o.hasMail).forEach(o => ST.multi[o.id] = 1);
    else if (k === 'mine') MAILABLE().filter(o => ST.saved[o.id]).forEach(o => ST.multi[o.id] = 1);
    else if (k === 'none') { ST.multi = {}; multi = false; }
    if (k === 'go') { if (!need('الإرسال الجماعي')) return; multi = true; target = null; mail(); $('#composer').scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' }); toast(`جهزنا إيميل واحد لـ ${picked().length} جهة`); }
    else if (k !== 'none') toast(`صار المختار ${picked().length} جهة`);
    save(); list(); if (multi || k === 'none') mail(); return;
  }
  const sent = el.closest('[data-sent]');
  if (sent) { picked().forEach(o => { if (ST.saved[o.id] && !ST.status[o.id]) ST.status[o.id] = '1'; }); save(); }
  const card = el.closest('.org.has');
  if (card && !el.closest('button, a, select')) openOrg(card.dataset.id);
});
document.addEventListener('change', e => {
  const s = e.target.closest('[data-status]'); if (!s) return;
  if (s.value) ST.status[s.dataset.status] = s.value; else delete ST.status[s.dataset.status];
  save(); list(); if (openId === s.dataset.status) openOrg(openId);
  if (s.value === '3') { confetti(); toast('مبروك القبول! 🎉'); if (!ST.done.accept) { ST.done.accept = 1; save(); ready(); } }
});

/* ---------- forms ---------- */
document.addEventListener('submit', async e => {
  const f = e.target; e.preventDefault();
  const err = (t, k) => { const x = $('.err', f); if (x) x.innerHTML = t ? `<p class="msgbox ${k || 'bad'}">${esc(t)}</p>` : ''; };
  const busy = on => { const b = $('button:not([type="button"])', f); if (b) b.disabled = on; };
  const val = Object.fromEntries(new FormData(f));
  try {
    if (f.id === 'fStart') {
      if ((val.name || '').trim().length < 2) return err('اكتب اسمك.');
      if (!val.ok) return err('لازم توافق على الشروط والخصوصية.');
      if (!val.uni) return err('اختر جامعتك.');
      busy(true); await startAs(val.name, val.major, val.uni);
      closeSheet(); toast(`أهلاً ${val.name.trim().split(' ')[0]}! خطواتك صارت تنحفظ لك 🎉`); confetti(); everything();
    } else if (f.id === 'fLink') {
      if ((val.pass || '').length < 8) return err('كلمة المرور لازم تكون 8 أحرف أو أكثر.');
      busy(true); const t = await token();
      keep(Object.assign(await idp('update', { idToken: t, email: val.email.trim(), password: val.pass, returnSecureToken: true }), { localId: S.uid }));
      const p = Object.assign({}, U.profile, { email: S.email }); if (!p.name) p.name = ST.form.name || 'طالب';
      await db(`coop/users/${S.uid}/profile`, 'PUT', p); U.profile = p;
      idp('sendOobCode', { requestType: 'VERIFY_EMAIL', idToken: S.idToken }).catch(() => {});
      openAccount(); toast('انحفظ حسابك ✓ تقدر تدخل من أي جهاز بإيميلك');
    } else if (f.id === 'fLogin') {
      busy(true); keep(await idp('signInWithPassword', { email: val.email.trim(), password: val.pass, returnSecureToken: true }));
      closeSheet(); await loadUser(); everything(); toast('أهلاً ' + ((U.profile.name || '').split(' ')[0] || ''));
    } else if (f.id === 'fCode') {
      if (!S) return openAuth('start', 'اكتب اسمك أول، وبعدها فعّل الكود');
      if (!S.email) return openAccount('قبل التفعيل: احفظ حسابك بإيميلك، عشان ما يضيع اشتراكك لو غيّرت جهازك.');
      if (!(idv('name').length >= 2 && idv('major') && CFG.unis.includes(idv('uni')))) return openAccount('قبل التفعيل: كمّل اسمك الكامل وتخصصك وجامعتك. الإيميلات تطلع بهالبيانات.');
      if (!active() && !confirm(`بعد التفعيل تنقفل بياناتك طول الاشتراك، والإيميلات تطلع باسمك بس:\n${idv('name')} · ${idv('major')} · ${idv('uni')}\n\nبياناتك صحيحة؟`)) return;
      const code = (val.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (code.length < 10) return err('الكود ناقص. تأكد منه.');
      busy(true);
      let days = null; try { days = await db(`coop/codes/${code}/days`); } catch (x) {}
      if (!days) { busy(false); return err('الكود غير صحيح. تأكد منه أو تواصل معنا.'); }
      const until = (active() ? U.sub.until : Date.now()) + days * DAY;
      const up = {}; up[`coop/codes/${code}/usedBy`] = S.uid; up[`coop/codes/${code}/usedAt`] = { '.sv': 'timestamp' }; up[`coop/users/${S.uid}/sub`] = { code, until, at: { '.sv': 'timestamp' } };
      try { await db('', 'PATCH', up); } catch (x) { busy(false); return err(x.denied ? 'هذا الكود مستخدم من قبل.' : 'ما قدرنا نفعّل الكود. جرّب مرة ثانية.'); }
      DIR = null; await loadUser(); everything(); confetti(); toast('تفعّل اشتراكك 🎉 طريقة التقديم صارت مفتوحة');
    } else if (f.id === 'fOrder') {
      const p = CFG.plans.find(x => x.id === f.dataset.plan) || CFG.plans[0];
      const mem = (val.members || '').split(/[\s,;]+/).map(x => x.trim().toLowerCase()).filter(x => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x)).slice(0, p.n - 1);
      if (p.n > 1 && mem.length < p.n - 1) return err(`اكتب ${p.n - 1} إيميلات لأصحابك.`);
      busy(true); const id = rid();
      await db(`coop/orders/${id}`, 'PUT', { uid: S.uid, email: S.email, name: U.profile.name || ST.form.name || '', plan: p.id, n: p.n, total: p.n * p.price, members: mem.join(','), note: (val.note || '').slice(0, 200), at: { '.sv': 'timestamp' }, st: 'new' });
      await db(`coop/users/${S.uid}/lastOrder`, 'PUT', id); U.lastOrder = id;
      closeSheet(); plans(); toast('وصلنا طلبك. بنتواصل معك على إيميلك');
    } else if (f.id === 'fReview') {
      if ((val.text || '').trim().length < 40) return err('اكتب تجربتك بشكل أوضح (40 حرف على الأقل).');
      busy(true);
      await db(`coop/reviews/pending/${rid()}`, 'PUT', { uid: S.uid, org: f.dataset.org, dept: (val.dept || '').slice(0, 60), rate: +val.rate || 5, text: val.text.trim().slice(0, 1200), major: (U.profile.major || ST.form.major || '').slice(0, 60), at: { '.sv': 'timestamp' } });
      f.reset(); busy(false); err('وصلتنا تجربتك، وبتنشر بعد المراجعة. شكراً لك 🌟', 'ok');
    } else if (f.id === 'fProfile') {
      if (locked()) return err('بياناتك مقفلة طول الاشتراك.');
      const p = Object.assign({}, U.profile, { name: (val.name || '').trim().slice(0, 40), major: (val.major || '').trim().slice(0, 60) });
      if (S.email) p.email = S.email;
      if (CFG.unis.includes(val.uni)) p.uni = val.uni;
      if (p.name.length < 2) return err('اكتب اسمك.');
      if (!p.major) return err('اكتب تخصصك.');
      if (!p.uni) return err('اختر جامعتك.');
      await db(`coop/users/${S.uid}/profile`, 'PUT', p); U.profile = p; acct(); mail(); err('انحفظ ✓', 'ok');
    } else if (f.id === 'fMsg') {
      busy(true);
      await db(`coop/msgs/${rid()}`, 'PUT', { uid: S.uid, email: S.email, name: U.profile.name || '', kind: val.kind, text: val.text.trim().slice(0, 1500), at: { '.sv': 'timestamp' } });
      f.reset(); busy(false); err('وصلتنا رسالتك، ونرد عليك على إيميلك.', 'ok');
    }
  } catch (x) { busy(false); err(x.denied ? 'ما عندك صلاحية لهذا الطلب. سجّل دخولك مرة ثانية.' : x.message === 'net' ? 'مشكلة في الاتصال. جرّب مرة ثانية.' : x.message); }
});

/* ---------- scroll: the section in view, the progress line, the reveal ---------- */
const links = $$('.top nav a'), secs = links.map(a => $(a.getAttribute('href')));
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + en.target.id)); }), { rootMargin: '-45% 0px -50% 0px' });
  secs.forEach(s => s && io.observe(s));
  const rv = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); rv.unobserve(en.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.rv').forEach(el => rv.observe(el));
} else $$('.rv').forEach(el => el.classList.add('in'));
addEventListener('scroll', () => { const h = document.documentElement; $('#prog').style.transform = `scaleX(${Math.min(1, h.scrollTop / Math.max(1, h.scrollHeight - innerHeight))})`; }, { passive: true });

/* day / night: the same setting as the platform */
function paintMode() { const dark = document.documentElement.dataset.theme === 'dark'; $('#mode span').textContent = dark ? 'نهاري' : 'ليلي'; $('#mode').setAttribute('aria-label', dark ? 'الوضع النهاري' : 'الوضع الليلي'); }
$('#mode').addEventListener('click', () => {
  const h = document.documentElement, t = h.dataset.theme === 'dark' ? 'light' : 'dark';
  h.classList.add('swap'); h.dataset.theme = t; setTimeout(() => h.classList.remove('swap'), 400);
  const p = ls.get('study-prefs', {}) || {}; p.theme = t; ls.set('study-prefs', p); paintMode();
});

function fillForm() { F.forEach(k => { const el = $('#f-' + k); if (el && document.activeElement !== el && ST.form[k] != null) el.value = ST.form[k]; }); }
function everything() { fillForm(); hero(); acct(); plans(); ready(); mail(); list(); }
paintMode(); everything();
if (S) loadUser().then(everything); else autoStart().then(() => { if (!S && READY && !ls.get('zbc-asked-v1', 0)) setTimeout(() => { if (!S && !$('#dlg').classList.contains('on')) { ls.set('zbc-asked-v1', 1); openAuth('start'); } }, 2500); });
})();
