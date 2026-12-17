/* زبدة للتدريب التعاوني
   Pages are drawn from the address (#/dir, #/track …). Accounts: Firebase sign-in with e-mail and password (REST, no SDK).
   Data lives in the Realtime Database under coop/ and the database rules decide who may read or write it:
   - the public list of organisations (names, sectors, cities) ships in orgs.js;
   - how to apply to each organisation (coop/dir) is readable only while a subscription is active;
   - a subscription opens with an activation code that the admin issues (coop/codes), once per code. */
(function () {
'use strict';
const CFG = window.ZBC_CFG, ORGS = (window.ZBC_ORGS || []).map((r, i) => ({ id: 'o' + i, name: r[0], sector: r[1], city: r[2] || '', aka: r[3] || '', mail: !!r[4] }));
const $ = (s, el) => (el || document).querySelector(s), $$ = (s, el) => [...(el || document).querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DAY = 864e5;
const fmtD = t => t ? new Date(t).toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
const money = n => n + ' ر.س';
const norm = s => String(s || '').toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[ًٌٍَُِّْـ]/g, '').replace(/\s+/g, ' ').trim();
const store = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }, del(k) { try { localStorage.removeItem(k); } catch (e) {} } };
function toast(t) { const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2600); }
const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
document.getElementById('yr').textContent = new Date().getFullYear();

/* ---------- account (Firebase Auth over REST) ---------- */
const AUTH_KEY = 'zbc-auth';
let S = store.get(AUTH_KEY, null);          // { uid, email, idToken, refreshToken, exp }
const ready = !!CFG.apiKey;
const AERR = {
  EMAIL_EXISTS: 'هذا الإيميل مسجّل من قبل. سجّل دخولك أو استرجع كلمة المرور.',
  EMAIL_NOT_FOUND: 'الإيميل أو كلمة المرور غير صحيحة.', INVALID_PASSWORD: 'الإيميل أو كلمة المرور غير صحيحة.', INVALID_LOGIN_CREDENTIALS: 'الإيميل أو كلمة المرور غير صحيحة.',
  USER_DISABLED: 'هذا الحساب موقوف. تواصل معنا.', TOO_MANY_ATTEMPTS_TRY_LATER: 'محاولات كثيرة. انتظر شوي وجرّب مرة ثانية.',
  INVALID_EMAIL: 'اكتب إيميل صحيح.', WEAK_PASSWORD: 'كلمة المرور لازم تكون 8 أحرف أو أكثر.', MISSING_PASSWORD: 'اكتب كلمة المرور.'
};
async function idp(path, body) {
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:${path}?key=${CFG.apiKey}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const code = ((j.error && j.error.message) || '').split(' ')[0]; throw new Error(AERR[code] || 'ما قدرنا نكمل الطلب. تأكد من اتصالك وجرّب مرة ثانية.'); }
  return j;
}
function keep(j) { S = { uid: j.localId || j.user_id, email: j.email || (S && S.email), idToken: j.idToken || j.id_token, refreshToken: j.refreshToken || j.refresh_token, exp: Date.now() + (+(j.expiresIn || j.expires_in || 3600) - 120) * 1000 }; store.set(AUTH_KEY, S); }
async function token() {
  if (!S) return null;
  if (Date.now() < S.exp) return S.idToken;
  const r = await fetch(`https://securetoken.googleapis.com/v1/token?key=${CFG.apiKey}`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(S.refreshToken) });
  if (!r.ok) { signOut(true); return null; }
  keep(await r.json()); return S.idToken;
}
function signOut(quiet) { S = null; U = blankUser(); store.del(AUTH_KEY); if (!quiet) toast('سجّلت خروجك'); go('#/'); paintNav(); }

/* ---------- database (REST) ---------- */
async function db(path, method, body) {
  const t = await token();
  const r = await fetch(`${CFG.db}/${path}.json${t ? '?auth=' + t : ''}`, { method: method || 'GET', headers: body ? { 'Content-Type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined });
  if (r.status === 401 || r.status === 403) { const e = new Error('denied'); e.denied = true; throw e; }
  if (!r.ok) throw new Error('net');
  return r.json();
}

/* ---------- the signed-in student ---------- */
const blankUser = () => ({ loaded: false, profile: {}, sub: null, track: {}, admin: false });
let U = blankUser(), DIR = null;
const active = () => !!(U.sub && U.sub.until > Date.now());
async function loadUser() {
  if (!S) { U = blankUser(); return; }
  try {
    const me = await db(`coop/users/${S.uid}`) || {};
    U = { loaded: true, profile: me.profile || {}, sub: me.sub || null, track: me.track || {}, lastOrder: me.lastOrder || null, admin: false };
    if (!U.profile.name) { const zb = store.get('study-user-v1', null); if (zb && zb.name) U.profile.name = zb.name; }
  } catch (e) { if (e.denied) signOut(true); }
}
async function loadDir() {
  if (DIR || !active()) return DIR;
  try { DIR = await db('coop/dir') || {}; } catch (e) { DIR = null; }
  return DIR;
}

/* ---------- navigation ---------- */
const PUBLIC_NAV = [['#/dir', 'دليل الجهات'], ['#/reviews', 'تجارب الطلاب'], ['#/pricing', 'الأسعار'], ['#/faq', 'الأسئلة']];
const APP_NAV = [['#/me', 'لوحتي', '🏠'], ['#/track', 'طلباتي', '📋'], ['#/dir', 'دليل الجهات', '🏢'], ['#/mail', 'إيميل التقديم', '✉️'], ['#/steps', 'الخطوات والنماذج', '🧭'], ['#/review', 'شارك تجربتك', '⭐'], ['#/sub', 'الاشتراك', '💳'], ['#/account', 'حسابي', '⚙️']];
function paintNav() {
  const h = location.hash || '#/';
  const links = PUBLIC_NAV.map(([k, t]) => `<a href="${k}"${h === k ? ' aria-current="page"' : ''}>${t}</a>`).join('');
  $('#nav').innerHTML = links + (S ? `<a class="btn p sm" href="#/me">لوحتي</a>` : `<a href="#/login">تسجيل الدخول</a><a class="btn p sm" href="#/signup">ابدأ مجاناً</a>`);
}
$('#menuBtn').addEventListener('click', () => { const n = $('#nav'), o = n.classList.toggle('open'); $('#menuBtn').setAttribute('aria-expanded', o); });
$('#nav').addEventListener('click', e => { if (e.target.closest('a')) { $('#nav').classList.remove('open'); $('#menuBtn').setAttribute('aria-expanded', 'false'); } });
function go(h) { if (location.hash === h) route(); else location.hash = h; }
function shell(active, html) {
  return `<div class="wrap app"><aside class="side" aria-label="أقسام حسابي">
    <div class="who"><b>${esc(U.profile.name || 'طالب')}</b><small>${esc(S ? S.email : '')}</small><div style="margin-top:6px">${subBadge()}</div></div>
    ${APP_NAV.map(([k, t, i]) => `<a href="${k}"${k === active ? ' aria-current="page"' : ''}><span aria-hidden="true">${i}</span>${t}</a>`).join('')}
  </aside><section class="page">${html}</section></div>`;
}
const subBadge = () => active() ? `<span class="badge ok">مشترك حتى ${fmtD(U.sub.until)}</span>` : `<span class="badge warn">بدون اشتراك</span>`;
const lockCard = what => `<div class="card"><div class="empty"><div class="ic" aria-hidden="true">🔒</div><h3>${what} للمشتركين</h3><p style="margin:6px 0 14px">اشتراك ترم واحد يفتح لك كل الأدوات: طريقة التقديم لكل جهة، متابعة الطلبات، وإيميل التقديم الجاهز.</p><div class="row" style="justify-content:center"><a class="btn p" href="#/sub">فعّل اشتراكك</a><a class="btn s" href="#/pricing">شوف الأسعار</a></div></div></div>`;

/* ---------- status of an application ---------- */
const ST = [['saved', 'محفوظة', ''], ['prep', 'أجهّز', 'acc'], ['sent', 'قدّمت', 'acc'], ['follow', 'أتابع', 'warn'], ['interview', 'مقابلة', 'warn'], ['accepted', 'قبول 🎉', 'ok'], ['declined', 'اعتذار', 'bad']];
const stName = k => (ST.find(s => s[0] === k) || ST[0])[1], stCls = k => (ST.find(s => s[0] === k) || ST[0])[2];
async function saveTrack(id, val) {
  if (!S) return go('#/login');
  if (val) U.track[id] = val; else delete U.track[id];
  try { await db(`coop/users/${S.uid}/track/${id}`, val ? 'PUT' : 'DELETE', val || undefined); } catch (e) { toast('ما انحفظ التغيير، جرّب مرة ثانية'); }
}

/* ---------- pages ---------- */
const R = {};
const sectors = (() => { const m = {}; ORGS.forEach(o => m[o.sector] = (m[o.sector] || 0) + 1); return Object.entries(m).sort((a, b) => b[1] - a[1]); })();
const cities = (() => { const m = {}; ORGS.forEach(o => { if (o.city) m[o.city] = (m[o.city] || 0) + 1; }); return Object.entries(m).sort((a, b) => b[1] - a[1]).map(x => x[0]); })();

R.home = () => `
<section class="hero"><div class="wrap">
  <div>
    <span class="kick">منصة مستقلة للطلاب</span>
    <h1>تدريبك التعاوني، <em>من البحث إلى القبول</em> في مكان واحد</h1>
    <p class="lead">بدل ما تدوّر بين قوائم متفرقة وتضيع بين الإيميلات: لقِ الجهات المناسبة لتخصصك، اعرف طريقة التقديم لكل جهة، جهّز إيميلك بضغطة، وتابع كل طلب لين توصلك النتيجة.</p>
    <div class="row"><a class="btn p" href="#/signup">ابدأ مجاناً</a><a class="btn s" href="#/dir">تصفّح الجهات</a></div>
    <div class="stats"><div><b>${ORGS.length}</b><span>جهة في الدليل</span></div><div><b>${sectors.length}</b><span>مجال</span></div><div><b>${ORGS.filter(o => o.mail).length}</b><span>جهة تقدّم لها بالإيميل</span></div></div>
  </div>
  <div class="mock" aria-hidden="true"><h4>طلباتي</h4>
    <div class="mi"><span class="av">ت</span><div><b>جهة تقنية</b><small>قدّمت · متابعة بعد 5 أيام</small></div><span class="badge acc" style="margin-inline-start:auto">قدّمت</span></div>
    <div class="mi"><span class="av">ح</span><div><b>جهة حكومية</b><small>مقابلة الأحد 10:00 ص</small></div><span class="badge warn" style="margin-inline-start:auto">مقابلة</span></div>
    <div class="mi"><span class="av">ب</span><div><b>بنك محلي</b><small>وصلك الرد</small></div><span class="badge ok" style="margin-inline-start:auto">قبول 🎉</span></div>
  </div>
</div></section>
<section class="sec"><div class="wrap">
  <span class="kick">وش تحصل</span><h2>كل أداة تخدم خطوة تمر فيها فعلاً</h2><p class="lead">ما فيه شي زايد. كل اللي هنا يشتغل اليوم، ومصمم لطالب يدوّر على تدريب.</p>
  <div class="grid g3">
    ${[['🏢', 'دليل الجهات', `${ORGS.length} جهة حكومية وخاصة، مرتبة بالمجال والمدينة، مع بحث سريع.`], ['📮', 'طريقة التقديم لكل جهة', 'الإيميل أو الموقع أو التقديم عن طريق الجامعة، مع ملاحظات الجهة.'], ['📋', 'متابعة طلباتك', 'كل جهة بحالتها: أجهّز، قدّمت، أتابع، مقابلة، قبول. مع موعد المتابعة.'], ['✉️', 'إيميل التقديم جاهز', 'إيميل احترافي بالعربي أو الإنجليزي بياناتك فيه، وترسله لجهة أو لعدة جهات مرة وحدة.'], ['⭐', 'تجارب الطلاب', 'تجارب كتبها طلاب تدربوا فعلاً، تنراجع قبل النشر وبدون اسم الكاتب.'], ['🧭', 'الخطوات والنماذج', 'خطوات التدريب من البداية للنهاية، وكل النماذج وقالب السيرة الذاتية.']].map(([i, t, p]) => `<div class="card ft"><div class="ic" aria-hidden="true">${i}</div><h3>${t}</h3><p>${p}</p></div>`).join('')}
  </div>
</div></section>
<section class="sec"><div class="wrap steps">
  <span class="kick">كيف تبدأ</span><h2>أربع خطوات وتكون جاهز</h2>
  <div class="grid g4">
    ${[['سجّل مجاناً', 'بإيميلك وتخصصك، وتصفّح الدليل والخطوات والنماذج.'], ['فعّل اشتراكك', 'اطلب اشتراكك، ويوصلك كود التفعيل على إيميلك.'], ['قدّم باحتراف', 'اختر الجهات، وأرسل إيميل التقديم من بريدك بضغطة.'], ['تابع لين القبول', 'سجّل كل خطوة، وشوف مواعيد المتابعة قدامك.']].map(([t, p], i) => `<div class="card"><div class="n">${i + 1}</div><h3>${t}</h3><p>${p}</p></div>`).join('')}
  </div>
</div></section>
${pricingSec()}
${faqSec(6)}
<section class="sec"><div class="wrap"><div class="card" style="text-align:center;padding:34px 20px">
  <h2>فرصتك تبدأ من استعدادك</h2><p class="lead" style="margin:8px auto 18px">سجّل الحين، وخل البحث والتنظيم علينا.</p>
  <div class="row" style="justify-content:center"><a class="btn p" href="#/signup">ابدأ مجاناً</a><a class="btn s" href="#/pricing">الأسعار</a></div>
</div></div></section>`;

function pricingSec() {
  return `<section class="sec" id="pricing"><div class="wrap">
  <span class="kick">الاشتراك لترم واحد</span><h2>ابدأ استعدادك بأقل تكلفة</h2>
  <p class="lead">اشترك لحالك أو مع أصحابك ووفّروا. الاشتراك ${CFG.days} يوم، تدفع مرة وحدة وبدون تجديد تلقائي. التسجيل نفسه مجاني.</p>
  <div class="grid g3">${CFG.plans.map(p => `<div class="card plan${p.best ? ' best' : ''}">${p.best ? '<span class="tag">أفضل سعر</span>' : ''}
    <h3>${p.name}</h3><p class="hint">${p.sub}</p>
    <div class="price">${p.price} <small>ر.س لكل طالب</small></div>
    ${p.n > 1 ? `<p class="hint">${p.n} طلاب · الإجمالي ${money(p.price * p.n)} · توفير ${money(CFG.plans[0].price - p.price)} لكل طالب</p>` : `<p class="hint">طالب واحد · دفعة وحدة</p>`}
    <ul><li>طريقة التقديم لكل جهة</li><li>متابعة الطلبات والمواعيد</li><li>إيميل التقديم بالعربي والإنجليزي</li><li>كتابة تجربتك بعد التدريب</li></ul>
    <a class="btn ${p.best ? 'p' : 's'}" href="#/sub?plan=${p.id}">اطلب ${p.n > 1 ? 'لمجموعتك' : 'اشتراكك'}</a></div>`).join('')}</div>
  <p class="hint" style="margin-top:12px">الأسعار شاملة الضريبة. كل طالب في المجموعة يوصله كود تفعيل خاص فيه. تفاصيل الاسترداد في <a href="#/refund">سياسة الاشتراك والاسترداد</a>.</p>
</div></section>`;
}
const FAQ = [
  ['هل المنصة تابعة لجامعة؟', 'لا. زبدة للتدريب التعاوني منصة مستقلة وغير رسمية، ما تتبع أي جامعة ولا تمثلها. نساعدك في البحث والتنظيم والاستعداد، والقرار في قبولك أو تسجيل المقرر للجهة وللجامعة.'],
  ['هل تضمنون لي تدريب؟', 'لا نضمن القبول في أي جهة. نوفر لك دليل منظم، وأدوات لتجهيز طلباتك ومتابعتها، وتجارب طلاب سبقوك، عشان ترفع فرصك وتوفر وقتك.'],
  ['كيف أفعّل اشتراكي؟', 'من صفحة الاشتراك اطلب الباقة اللي تناسبك. نتواصل معك على إيميلك بطريقة الدفع، وبعد الدفع يوصلك كود التفعيل. تكتبه في صفحة الاشتراك ويتفعّل على طول.'],
  ['كيف يشتغل اشتراك الأصدقاء والقروب؟', 'تكتب إيميلات أصحابك في الطلب. كل واحد يدفع حصته، وكل واحد يوصله كود خاص فيه يفعّله من حسابه.'],
  ['هل يتجدد الاشتراك تلقائياً؟', 'لا. ما نخصم أي مبلغ تلقائياً. تقدر تجدد يدوياً متى ما احتجت.'],
  ['وش يصير لبياناتي بعد انتهاء الاشتراك؟', 'تبقى كلها: ملفك وطلباتك وملاحظاتك. يتوقف بس الوصول لطريقة التقديم والإيميل الجاهز لين تجدد.'],
  ['هل تطلبون كلمة مرور الجامعة؟', 'أبداً. ما نحتاج أي بيانات دخول لأنظمة الجامعة. احذر من أي أحد يطلبها منك.'],
  ['من وين معلومات الجهات؟', 'من قوائم التدريب المتداولة بين الطلاب ومواقع الجهات الرسمية، ونحدّثها باستمرار. لو لقيت معلومة غلط، بلغنا من صفحة التواصل.']
];
function faqSec(n) { return `<section class="sec faq" id="faq"><div class="wrap"><span class="kick">أسئلة تتكرر</span><h2>الأسئلة الشائعة</h2><p class="lead">ما لقيت إجابتك؟ <a href="#/contact">راسلنا</a>.</p>${FAQ.slice(0, n || FAQ.length).map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></section>`; }
R.pricing = () => pricingSec() + faqSec(5);
R.faq = () => faqSec();

/* directory */
let F = { q: '', sec: '', city: '', mail: false, n: 30 };
R.dir = () => `<section class="sec"><div class="wrap">
  <span class="kick">الدليل</span><h2>دليل جهات التدريب</h2>
  <p class="lead">${ORGS.length} جهة. ${active() ? 'اضغط على أي جهة تشوف طريقة التقديم لها.' : 'تصفّح الجهات مجاناً، وطريقة التقديم لكل جهة تنفتح مع الاشتراك.'}</p>
  <div class="tools no-print">
    <label class="sr" for="q">ابحث</label><input class="in" id="q" type="search" placeholder="ابحث باسم الجهة أو المجال" value="${esc(F.q)}" autocomplete="off">
    <label class="sr" for="city">المدينة</label><select class="in" id="city"><option value="">كل المدن</option>${cities.map(c => `<option${F.city === c ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select>
    <button class="chip" id="onlyMail" aria-pressed="${F.mail}">تقدّم بالإيميل</button>
  </div>
  <div class="chips" role="group" aria-label="المجال"><button class="chip" data-sec="" aria-pressed="${!F.sec}">الكل</button>${sectors.map(([s, n]) => `<button class="chip" data-sec="${esc(s)}" aria-pressed="${F.sec === s}">${esc(s)} · ${n}</button>`).join('')}</div>
  <p class="hint" id="cnt" aria-live="polite"></p>
  <div class="grid g2" id="orgList"></div>
  <div class="more" id="more"></div>
</div></section>`;
function dirList() {
  const q = norm(F.q);
  const list = ORGS.filter(o => (!F.sec || o.sector === F.sec) && (!F.city || o.city === F.city) && (!F.mail || o.mail) && (!q || norm(o.name + ' ' + o.sector + ' ' + o.aka).includes(q)));
  $('#cnt').textContent = `${list.length} جهة`;
  $('#orgList').innerHTML = list.slice(0, F.n).map(orgCard).join('') || `<div class="card empty" style="grid-column:1/-1"><div class="ic">🔎</div><p>ما لقينا جهة بهذا البحث.</p></div>`;
  $('#more').innerHTML = list.length > F.n ? `<button class="btn s" id="moreBtn">اعرض المزيد (${list.length - F.n})</button>` : '';
}
function orgCard(o) {
  const t = U.track[o.id];
  return `<button class="card org" data-org="${o.id}"><span class="av" aria-hidden="true">${esc(o.name.replace(/^(شركة|مؤسسة|مجموعة|هيئة|وزارة|مكتب|بنك|مصرف|مركز|الشركة|المؤسسة|الهيئة)\s+/, '').trim().charAt(0))}</span>
    <span style="flex:1;min-width:0"><b>${esc(o.name)}</b><small>${esc(o.sector)}${o.city ? ' · ' + esc(o.city) : ''}</small>
    <span class="row" style="gap:6px;margin-top:6px">${o.mail ? '<span class="badge acc">تقديم بالإيميل</span>' : '<span class="badge">طريقة تقديم أخرى</span>'}${t ? `<span class="badge ${stCls(t.st)}">${stName(t.st)}</span>` : ''}</span></span></button>`;
}
async function openOrg(id) {
  const o = ORGS.find(x => x.id === id); if (!o) return;
  const t = U.track[id];
  let body = '';
  if (!S) body = `<div class="msg info">سجّل مجاناً واشترك عشان تشوف طريقة التقديم لهذي الجهة وتتابع طلبك.</div><div class="row"><a class="btn p" href="#/signup">ابدأ مجاناً</a><a class="btn s" href="#/login">تسجيل الدخول</a></div>`;
  else if (!active()) body = `<div class="msg warn">طريقة التقديم لهذي الجهة تنفتح مع الاشتراك.</div><div class="row"><a class="btn p" href="#/sub">فعّل اشتراكك</a>${trackBtn(id, t)}</div>`;
  else {
    body = '<p class="hint">نجيب طريقة التقديم…</p>';
    showDlg(o, body);
    const d = (await loadDir() || {})[id] || {};
    body = applyHTML(o, d) + `<div class="row" style="margin-top:14px">${trackBtn(id, t)}${o.mail ? `<a class="btn s" href="#/mail?to=${id}">جهّز إيميل لها</a>` : ''}</div>` + await reviewsFor(id);
  }
  showDlg(o, body);
}
const trackBtn = (id, t) => t ? `<a class="btn s" href="#/track">في طلباتي: ${stName(t.st)}</a>` : `<button class="btn s" data-save="${id}">＋ أضفها لطلباتي</button>`;
function applyHTML(o, d) {
  const A = d.apply || [];
  const rows = A.map(a => {
    if (a.t === 'mail') return `<div class="contact"><span>✉️ <code>${esc(a.v)}</code></span><span class="row" style="gap:6px"><button class="btn sm s" data-copy="${esc(a.v)}">نسخ</button></span></div>`;
    if (a.t === 'web') return `<div class="contact"><span>🌐 صفحة التقديم</span><a class="btn sm s" href="${esc(/^https?:/.test(a.v) ? a.v : 'https://' + a.v)}" target="_blank" rel="noopener noreferrer">افتح</a></div>`;
    if (a.t === 'tel') return `<div class="contact"><span>☎ <code>${esc(a.v)}</code></span><a class="btn sm s" href="tel:${esc(a.v.replace(/[^\d+]/g, ''))}">اتصال</a></div>`;
    if (a.t === 'uni') return `<div class="contact"><span>🎓 التقديم عن طريق الجامعة (بخطاب من موقع التدريب)</span></div>`;
    if (a.t === 'walk') return `<div class="contact"><span>🚶 التقديم حضورياً في مقر الجهة</span></div>`;
    return '';
  }).join('') || `<div class="contact"><span>📄 التقديم بخطاب من موقع التدريب في جامعتك</span></div>`;
  const xp = d.xp ? `<div class="card" style="margin-top:12px;padding:14px"><b>من تجارب الطلاب هنا</b>${d.xp.n ? `<p class="hint">تدرب فيها ${d.xp.n} ${d.xp.n > 2 ? 'طلاب' : 'طالب'} على الأقل</p>` : ''}${(d.xp.depts || []).length ? `<p class="hint">الأقسام: ${esc(d.xp.depts.join('، '))}</p>` : ''}${(d.xp.how || []).length ? `<p class="hint">كيف قدّموا: ${esc(d.xp.how.join('، '))}</p>` : ''}${(d.xp.pos || []).slice(0, 2).map(p => `<p style="margin-top:6px">❝${esc(p)}❞</p>`).join('')}</div>` : '';
  return `${d.note ? `<p class="msg info">${esc(d.note)}</p>` : ''}${rows}${d.dom ? `<p class="hint" style="margin-top:8px">موقع الجهة: <a href="https://${esc(d.dom)}" target="_blank" rel="noopener noreferrer" class="ltr">${esc(d.dom)}</a></p>` : ''}${xp}`;
}
function showDlg(o, body) {
  const dlg = $('#dlg');
  $('#dlgBody').innerHTML = `<button class="iconbtn x" data-close aria-label="إغلاق">✕</button><h3 id="dlgT">${esc(o.name)}</h3><p class="hint" style="margin-bottom:12px">${esc(o.sector)}${o.city ? ' · ' + esc(o.city) : ''}</p>${body}`;
  if (!dlg.open) dlg.showModal();
}
$('#dlg').addEventListener('click', e => { if (e.target.id === 'dlg' || e.target.closest('[data-close]') || e.target.closest('a[href^="#/"]')) $('#dlg').close(); });

/* reviews */
let PUB = null;
async function loadPub() { if (PUB) return PUB; try { PUB = await db('coop/reviews/pub') || {}; } catch (e) { PUB = {}; } return PUB; }
const stars = n => '★'.repeat(n) + '☆'.repeat(5 - n);
const rvCard = r => { const o = ORGS.find(x => x.id === r.org); return `<div class="card rv"><div class="row" style="justify-content:space-between"><b>${esc(o ? o.name : 'جهة')}</b><span class="stars" aria-label="${r.rate} من 5">${stars(r.rate || 0)}</span></div><q>${esc(r.text)}</q><span class="meta">${esc(r.major || 'طالب')}${r.dept ? ' · قسم ' + esc(r.dept) : ''}${r.at ? ' · ' + fmtD(r.at) : ''}</span></div>`; };
async function reviewsFor(id) { const p = Object.values(await loadPub()).filter(r => r.org === id); return p.length ? `<h4 style="margin-top:16px">تجارب الطلاب</h4><div class="grid" style="margin-top:8px">${p.map(rvCard).join('')}</div>` : ''; }
R.reviews = () => `<section class="sec"><div class="wrap"><span class="kick">من طلاب سبقوك</span><h2>تجارب الطلاب</h2><p class="lead">كل تجربة كتبها طالب تدرب فعلاً، ونراجعها قبل النشر. ما ننشر اسم الكاتب.</p><div class="grid g2" id="rvList"><p class="hint">نجيب التجارب…</p></div><p style="margin-top:16px"><a class="btn s" href="#/review">شارك تجربتك</a></p></div></section>`;
async function afterReviews() { const p = Object.values(await loadPub()).sort((a, b) => (b.at || 0) - (a.at || 0)); $('#rvList').innerHTML = p.length ? p.map(rvCard).join('') : `<div class="card empty" style="grid-column:1/-1"><div class="ic">⭐</div><h3>كن أول من يشارك تجربته</h3><p>إذا خلصت تدريبك، اكتب تجربتك وساعد زملاءك يختارون.</p></div>`; }

/* sign up / in / reset */
const notReady = `<div class="msg warn">التسجيل يفتح قريباً. تقدر تتصفّح الدليل والخطوات الحين.</div>`;
R.signup = () => `<section class="sec"><div class="wrap" style="max-width:480px"><div class="card">
  <h2>أنشئ حسابك مجاناً</h2><p class="lead">التسجيل مجاني. الاشتراك تختاره بعدين.</p>${ready ? '' : notReady}
  <form id="fSignup" novalidate>
    <label class="f"><span>اسمك</span><input class="in" name="name" required maxlength="40" autocomplete="name" value="${esc((store.get('study-user-v1', {}) || {}).name || '')}"></label>
    <label class="f"><span>تخصصك</span><input class="in" name="major" required maxlength="60" placeholder="مثلاً: تقنية المعلومات"></label>
    <label class="f"><span>الإيميل</span><input class="in ltr" name="email" type="email" required autocomplete="email"></label>
    <label class="f"><span>كلمة المرور</span><input class="in ltr" name="pass" type="password" required minlength="8" autocomplete="new-password"><small class="hint">8 أحرف أو أكثر</small></label>
    <label class="row" style="margin-bottom:12px;font-size:14px"><input type="checkbox" name="ok" required> <span>أوافق على <a href="#/terms" target="_blank">الشروط</a> و<a href="#/privacy" target="_blank">سياسة الخصوصية</a></span></label>
    <div id="err" aria-live="polite"></div>
    <button class="btn p" style="width:100%"${ready ? '' : ' disabled'}>أنشئ حسابي</button>
  </form><p class="hint" style="margin-top:12px">عندك حساب؟ <a href="#/login">سجّل دخولك</a></p></div></div></section>`;
R.login = () => `<section class="sec"><div class="wrap" style="max-width:480px"><div class="card">
  <h2>تسجيل الدخول</h2>${ready ? '' : notReady}
  <form id="fLogin" novalidate>
    <label class="f"><span>الإيميل</span><input class="in ltr" name="email" type="email" required autocomplete="email"></label>
    <label class="f"><span>كلمة المرور</span><input class="in ltr" name="pass" type="password" required autocomplete="current-password"></label>
    <div id="err" aria-live="polite"></div>
    <button class="btn p" style="width:100%"${ready ? '' : ' disabled'}>دخول</button>
  </form><p class="hint" style="margin-top:12px"><a href="#/reset">نسيت كلمة المرور؟</a> · ما عندك حساب؟ <a href="#/signup">سجّل مجاناً</a></p></div></div></section>`;
R.reset = () => `<section class="sec"><div class="wrap" style="max-width:480px"><div class="card">
  <h2>استرجاع كلمة المرور</h2><p class="lead">نرسل لك رابط تغيير كلمة المرور على إيميلك.</p>
  <form id="fReset" novalidate><label class="f"><span>الإيميل</span><input class="in ltr" name="email" type="email" required autocomplete="email"></label><div id="err" aria-live="polite"></div><button class="btn p" style="width:100%"${ready ? '' : ' disabled'}>أرسل الرابط</button></form>
  <p class="hint" style="margin-top:12px"><a href="#/login">رجوع لتسجيل الدخول</a></p></div></div></section>`;
const err = (t, k) => { const e = $('#err'); if (e) e.innerHTML = t ? `<div class="msg ${k || 'bad'}">${esc(t)}</div>` : ''; };
const busy = (f, on) => { const b = $('button:not([type="button"])', f); if (b) b.disabled = on; };

/* the student's pages */
R.me = async () => {
  const tr = Object.entries(U.track), soon = tr.filter(([, t]) => t.fu && t.fu < Date.now() + 3 * DAY && !['accepted', 'declined'].includes(t.st)).sort((a, b) => a[1].fu - b[1].fu);
  const cnt = k => tr.filter(([, t]) => t.st === k).length;
  return shell('#/me', `<h2>أهلاً ${esc((U.profile.name || '').split(' ')[0])} 👋</h2><p class="lead">هذي خطواتك في التدريب التعاوني.</p>
  <div class="card subbox${active() ? ' on' : ''}" style="margin-bottom:14px"><div><b>${active() ? 'اشتراكك فعّال' : 'ما عندك اشتراك فعّال'}</b><p class="hint">${active() ? `ينتهي ${fmtD(U.sub.until)} · باقي ${Math.ceil((U.sub.until - Date.now()) / DAY)} يوم` : 'فعّل اشتراكك عشان تشوف طريقة التقديم لكل جهة وتستخدم الإيميل الجاهز.'}</p></div>${active() ? '' : '<a class="btn p" href="#/sub">فعّل اشتراكك</a>'}</div>
  <div class="grid k" style="margin-bottom:14px">${[['كل الطلبات', tr.length], ['قدّمت', cnt('sent') + cnt('follow')], ['مقابلات', cnt('interview')], ['قبول', cnt('accepted')]].map(([t, n]) => `<div class="card kpi"><b>${n}</b><span>${t}</span></div>`).join('')}</div>
  <div class="card"><h3 style="font-size:17px;margin-bottom:8px">متابعات قريبة</h3>${soon.length ? soon.map(([id, t]) => { const o = ORGS.find(x => x.id === id) || { name: id }; return `<div class="contact"><span><b>${esc(o.name)}</b><br><small class="hint">${t.fu < Date.now() ? 'موعد المتابعة فات' : 'تابع ' + fmtD(t.fu)}</small></span><a class="btn sm s" href="#/track">افتح</a></div>`; }).join('') : `<p class="hint">ما عندك متابعة خلال الأيام الجاية. ${tr.length ? '' : '<a href="#/dir">ابدأ بإضافة جهات من الدليل</a>.'}</p>`}</div>`);
};
let TF = '';
R.track = () => {
  if (!active() && !Object.keys(U.track).length) return shell('#/track', `<h2>طلباتي</h2><p class="lead">تابع كل جهة قدّمت لها لين توصلك النتيجة.</p>${lockCard('متابعة الطلبات')}`);
  const all = Object.entries(U.track).sort((a, b) => (b[1].at || 0) - (a[1].at || 0)), list = all.filter(([, t]) => !TF || t.st === TF);
  return shell('#/track', `<h2>طلباتي</h2><p class="lead">غيّر حالة كل جهة، وحدد موعد المتابعة عشان ما تفوتك.</p>
  <div class="pipe" role="group" aria-label="فلترة بالحالة"><button class="chip" data-tf="" aria-pressed="${!TF}">الكل · ${all.length}</button>${ST.map(([k, t]) => `<button class="chip" data-tf="${k}" aria-pressed="${TF === k}">${t} · ${all.filter(([, x]) => x.st === k).length}</button>`).join('')}</div>
  ${list.length ? `<div class="grid">${list.map(([id, t]) => { const o = ORGS.find(x => x.id === id) || { name: id, sector: '' }; return `<div class="card trk" data-tid="${id}"><div><b>${esc(o.name)}</b><div class="meta">${esc(o.sector)}${t.at ? ' · آخر تحديث ' + fmtD(t.at) : ''}${t.fu ? ' · المتابعة ' + fmtD(t.fu) : ''}</div>${t.note ? `<p style="margin-top:6px;font-size:14.5px">${esc(t.note)}</p>` : ''}
    <div class="acts"><button class="btn sm s" data-open="${id}">طريقة التقديم</button><button class="btn sm s" data-edit="${id}">ملاحظة وموعد</button>${t.fu ? `<button class="btn sm s" data-ics="${id}">أضف للتقويم</button>` : ''}<button class="btn sm g" data-del="${id}">حذف</button></div></div>
    <label class="sr" for="st-${id}">الحالة</label><select class="in" id="st-${id}" data-st="${id}">${ST.map(([k, n]) => `<option value="${k}"${t.st === k ? ' selected' : ''}>${n}</option>`).join('')}</select></div>`; }).join('')}</div>`
    : `<div class="card empty"><div class="ic">📋</div><h3>${TF ? 'ما فيه جهات بهذي الحالة' : 'ما أضفت جهات للحين'}</h3><p>افتح الدليل واضغط «أضفها لطلباتي» على الجهات اللي تبيها.</p><a class="btn p" href="#/dir" style="margin-top:12px">افتح الدليل</a></div>`}`);
};
function editTrack(id) {
  const o = ORGS.find(x => x.id === id), t = U.track[id] || {};
  const d = t.fu ? new Date(t.fu).toISOString().slice(0, 10) : '';
  $('#dlgBody').innerHTML = `<button class="iconbtn x" data-close aria-label="إغلاق">✕</button><h3 id="dlgT">${esc(o ? o.name : '')}</h3>
  <form id="fTrack" data-id="${id}"><label class="f"><span>موعد المتابعة</span><input class="in" type="date" name="fu" value="${d}"></label>
  <label class="f"><span>ملاحظات (من كلمته، وش قالوا…)</span><textarea class="in" name="note" maxlength="500">${esc(t.note || '')}</textarea></label>
  <button class="btn p">احفظ</button></form>`;
  if (!$('#dlg').open) $('#dlg').showModal();
}
function ics(id) {
  const o = ORGS.find(x => x.id === id), t = U.track[id]; if (!t || !t.fu) return;
  const d = new Date(t.fu), ds = d.toISOString().slice(0, 10).replace(/-/g, '');
  const txt = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//zobdah//coop//AR', 'BEGIN:VEVENT', 'UID:' + id + '-' + ds + '@zobdah', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z', 'DTSTART;VALUE=DATE:' + ds, 'SUMMARY:متابعة طلب التدريب: ' + (o ? o.name : ''), 'DESCRIPTION:' + (t.note || '').replace(/\n/g, '\\n'), 'BEGIN:VALARM', 'TRIGGER:-PT9H', 'ACTION:DISPLAY', 'DESCRIPTION:متابعة طلب التدريب', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/calendar' })); a.download = 'متابعة.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/* e-mail */
let M = { lang: 'ar', to: [] };
const TERMS = { sum: ['الفصل الصيفي', 'the summer term'], t1: ['الفصل الدراسي الأول', 'the first semester'], t2: ['الفصل الدراسي الثاني', 'the second semester'] };
R.mail = (qs) => {
  if (!active()) return shell('#/mail', `<h2>إيميل التقديم</h2><p class="lead">إيميل احترافي بياناتك فيه، وترسله لجهة أو لعدة جهات مرة وحدة.</p>${lockCard('إيميل التقديم')}`);
  const pre = qs.get('to'); if (pre && !M.to.includes(pre)) M.to = [pre];
  const p = U.profile, mine = Object.keys(U.track).filter(id => (ORGS.find(o => o.id === id) || {}).mail);
  return shell('#/mail', `<h2>إيميل التقديم</h2><p class="lead">عبّ بياناتك مرة وحدة، واختر الجهات. لو اخترت أكثر من جهة، الإيميل ينرسل لها كلها كنسخ مخفية (BCC)، فما تشوف كل جهة الثانية.</p>
  <div class="grid g2"><div class="card"><form id="fMail">
    <label class="f"><span>اسمك</span><input class="in" name="name" value="${esc(p.name || '')}" maxlength="40"></label>
    <div class="grid g2" style="gap:10px"><label class="f"><span>تخصصك (بالعربي)</span><input class="in" name="major" value="${esc(p.major || '')}" maxlength="60"></label><label class="f"><span>تخصصك (بالإنجليزي)</span><input class="in ltr" name="majorEn" value="${esc(p.majorEn || '')}" maxlength="60" placeholder="Information Technology"></label></div>
    <div class="grid g2" style="gap:10px"><label class="f"><span>جامعتك</span><input class="in" name="uni" value="${esc(p.uni || '')}" maxlength="80"></label><label class="f"><span>جوالك</span><input class="in ltr" name="phone" value="${esc(p.phone || '')}" maxlength="20" inputmode="tel"></label></div>
    <div class="grid g2" style="gap:10px"><label class="f"><span>الترم</span><select class="in" name="term">${Object.entries(TERMS).map(([k, v]) => `<option value="${k}"${p.term === k ? ' selected' : ''}>${v[0]}</option>`).join('')}</select></label><label class="f"><span>أنت</span><select class="in" name="g"><option value="m"${p.g !== 'f' ? ' selected' : ''}>طالب</option><option value="f"${p.g === 'f' ? ' selected' : ''}>طالبة</option></select></label></div>
    <label class="f"><span>مهاراتك أو المجال اللي تبيه (اختياري)</span><input class="in" name="skills" value="${esc(p.skills || '')}" maxlength="120" placeholder="مثلاً: الشبكات، تطوير الويب"></label>
    <label class="f"><span>الجهات (من طلباتي اللي تقدّم بالإيميل)</span><select class="in" name="to" multiple size="${Math.min(6, Math.max(3, mine.length))}">${mine.map(id => `<option value="${id}"${M.to.includes(id) ? ' selected' : ''}>${esc(ORGS.find(o => o.id === id).name)}</option>`).join('')}</select><small class="hint">${mine.length ? 'اضغط Ctrl (أو اضغط مطولاً في الجوال) لاختيار أكثر من جهة.' : 'أضف جهات من الدليل لطلباتي، وتطلع هنا.'}</small></label>
  </form></div>
  <div class="card"><div class="row" style="justify-content:space-between;margin-bottom:10px"><div class="seg" role="group" aria-label="لغة الإيميل"><button data-ml="ar" aria-pressed="${M.lang === 'ar'}">عربي</button><button data-ml="en" aria-pressed="${M.lang === 'en'}">English</button></div><span class="hint" id="mto"></span></div>
    <p class="hint">الموضوع</p><div class="mailout${M.lang === 'en' ? ' en' : ''}" id="msubj" style="margin-bottom:10px"></div><p class="hint">النص</p><div class="mailout${M.lang === 'en' ? ' en' : ''}" id="mbody"></div>
    <div class="row" style="margin-top:12px"><button class="btn p" id="msend" type="button">افتح في بريدك</button><button class="btn s" id="mcopy" type="button">نسخ النص</button></div>
    <p class="hint" style="margin-top:8px">لا تنسى ترفق سيرتك الذاتية وخطاب التدريب من جامعتك قبل الإرسال.</p></div></div>`);
};
function mailVals() { const f = $('#fMail'); if (!f) return null; const v = Object.fromEntries(new FormData(f)); v.to = $$('select[name="to"] option:checked', f).map(o => o.value); return v; }
function mailText(v) {
  const many = v.to.length !== 1, one = !many && ORGS.find(o => o.id === v.to[0]);
  const name = v.name || (M.lang === 'en' ? '[Your name]' : '[اسمك]'), term = TERMS[v.term] || TERMS.sum, f = v.g === 'f';
  if (M.lang === 'ar') return { s: `طلب تدريب تعاوني · ${v.major || 'تخصصي'} · ${name}`, b: `السلام عليكم ورحمة الله وبركاته،\n\nأنا ${name}، ${f ? 'طالبة' : 'طالب'} في تخصص ${v.major || '[تخصصك]'}${v.uni ? ' في ' + v.uni : ''}، ويسعدني أن أتقدم بطلب التدريب التعاوني لدى ${one ? one.name : 'جهتكم الموقرة'} خلال ${term[0]}.\n\n${v.skills ? `أتطلع إلى التدريب في مجالات ${v.skills}، والمساهمة في أعمال الفريق واكتساب خبرة عملية.\n\n` : ''}أرفقت لكم سيرتي الذاتية وخطاب التدريب من الجامعة، ويسعدني تزويدكم بأي معلومات إضافية.\n\n${f ? 'شاكرة' : 'شاكر'} لكم وقتكم واهتمامكم،\n${name}${v.phone ? '\nجوال: ' + v.phone : ''}` };
  const mj = v.majorEn || 'Information Technology';
  return { s: `Cooperative Training Request · ${mj} · ${name}`, b: `Dear Hiring Team,\n\nMy name is ${name}, ${/^[AEIOU]/i.test(mj) ? 'an' : 'a'} ${mj} student${v.uni ? ' at ' + v.uni : ''}. I would like to apply for a cooperative training position at ${one ? 'your organization' : 'your organization'} during ${term[1]}.\n\n${v.skills ? `I am keen to contribute in areas such as ${v.skills}, and to gain hands-on experience with your team.\n\n` : ''}Please find attached my CV and the university training letter. I would be glad to provide any further information.\n\nThank you for your time and consideration.\n\nBest regards,\n${name}${v.phone ? '\nMobile: ' + v.phone : ''}` };
}
async function paintMail() {
  const v = mailVals(); if (!v) return; M.to = v.to;
  const t = mailText(v); $('#msubj').textContent = t.s; $('#mbody').textContent = t.b;
  $('#mto').textContent = v.to.length ? `${v.to.length} جهة` : 'ما اخترت جهة';
}
async function sendMail() {
  const v = mailVals(); if (!v.to.length) return toast('اختر جهة وحدة على الأقل');
  const d = await loadDir() || {}, addr = [...new Set(v.to.map(id => ((d[id] || {}).apply || []).find(a => a.t === 'mail')).filter(Boolean).map(a => a.v))];
  if (!addr.length) return toast('ما لقينا إيميل للجهات المختارة');
  const t = mailText(v), q = s => encodeURIComponent(s);
  const href = addr.length === 1 ? `mailto:${addr[0]}?subject=${q(t.s)}&body=${q(t.b)}` : `mailto:?bcc=${addr.slice(0, 40).join(',')}&subject=${q(t.s)}&body=${q(t.b)}`;
  location.href = href;
  v.to.forEach(id => { const tr = U.track[id]; if (tr && ['saved', 'prep'].includes(tr.st)) saveTrack(id, Object.assign({}, tr, { st: 'sent', at: Date.now(), fu: tr.fu || Date.now() + 5 * DAY })); });
  if (addr.length > 40) toast('فتحنا أول 40 جهة. أرسلها وارجع للباقي.');
  const p = Object.assign({}, U.profile, { name: v.name, major: v.major, majorEn: v.majorEn, uni: v.uni, phone: v.phone, term: v.term, g: v.g, skills: v.skills });
  U.profile = p; db(`coop/users/${S.uid}/profile`, 'PUT', p).catch(() => {});
}

/* steps & forms */
const FORMS = [
  ['قبل التدريب', [['guide.pdf', 'دليل التدريب العملي'], ['conditions.pdf', 'الشروط والخطوات'], ['entity-form.pdf', 'استمارة بيانات جهة التدريب'], ['timeline.pdf', 'الخطة الزمنية لالتزامات المتدرب']]],
  ['البداية', [['start-form.pdf', 'نموذج مباشرة التدريب'], ['../CV_Template.docx', 'قالب السيرة الذاتية', 'doc']]],
  ['أثناء التدريب', [['attendance.pdf', 'كشف حضور المتدرب'], ['weekly-report.pdf', 'تقرير المتابعة الأسبوعي']]],
  ['الختام', [['final-report.pdf', 'نموذج التقرير النهائي'], ['final-evaluation.pdf', 'التقييم النهائي من جهة التدريب'], ['change-entity.pdf', 'طلب تغيير جهة التدريب'], ['withdrawal.pdf', 'طلب الانسحاب'], ['faq.pdf', 'الأسئلة المتكررة']]]];
const ROAD = [
  ['قبل التقديم', ['تأكد إن التدريب للترم الجاي فتح من موقع التدريب في جامعتك.', 'جهّز سيرتك الذاتية (فيه قالب جاهز تحت) وصدّرها PDF باسمك.', 'اختر جهات تناسب تخصصك من الدليل، وأضفها لطلباتي.', 'طلّع خطاب التدريب للجهات اللي تطلبه.']],
  ['التقديم', ['أرسل إيميل التقديم مع السيرة والخطاب، لجهة أو لعدة جهات.', 'سجّل في «طلباتي» إنك قدّمت، وحدد موعد متابعة بعد 5 أيام تقريباً.', 'لو ما ردّوا، تابع بإيميل قصير أو اتصال.', 'جهّز نفسك للمقابلة: عرّف بنفسك، ومشاريعك، ولماذا هذي الجهة.']],
  ['بعد القبول', ['عبّ نموذج المباشرة مع الجهة واطلب ختمه.', 'أرسله لوحدة التدريب في جامعتك قبل آخر موعد للمباشرة.', 'تابع إيميلك الجامعي لين يوصلك تأكيد القبول.']],
  ['أثناء التدريب وبعده', ['أرسل التقرير الأسبوعي لمشرفك في الجامعة.', 'خلّ الجهة توقّع كشف الحضور وتختمه.', 'اكتب مهامك كل يوم بسطرين، تسهّل عليك التقرير النهائي.', 'بعد ما تخلص: التقرير النهائي، وتقييم الجهة، وشارك تجربتك هنا.']]];
R.steps = () => (S ? shell : (a, h) => `<section class="sec"><div class="wrap">${h}</div></section>`)('#/steps', `<h2>الخطوات والنماذج</h2><p class="lead">رحلة التدريب من أول خطوة لآخر تقرير، وكل النماذج اللي تحتاجها.</p>
  <div class="grid g2 steps" style="margin-bottom:18px">${ROAD.map(([h, l], i) => `<div class="card"><div class="n">${i + 1}</div><h3>${h}</h3><ul style="margin:6px 0 0;padding-inline-start:18px;color:var(--muted)">${l.map(x => `<li>${x}</li>`).join('')}</ul></div>`).join('')}</div>
  <h3 style="margin:8px 0 10px">النماذج</h3><p class="hint" style="margin-bottom:10px">نماذج عامة للتدريب التعاوني. لو جامعتك عندها نماذج خاصة، استخدم نماذجها.</p>
  <div class="grid g2">${FORMS.map(([h, fs]) => `<div class="card"><h3 style="font-size:16px;margin-bottom:8px">${h}</h3><div class="grid" style="gap:8px">${fs.map(([f, t, k]) => `<a class="file" href="../coop/${f.startsWith('../') ? f.slice(3) : 'forms/' + f}" ${k ? 'download' : 'target="_blank" rel="noopener"'}><span class="ic${k ? ' doc' : ''}">${k ? 'DOCX' : 'PDF'}</span><span><b>${t}</b><small>${k ? 'Word' : 'PDF'}</small></span></a>`).join('')}</div></div>`).join('')}</div>`);

/* write a review */
R.review = () => {
  if (!S) return R.login();
  if (!active()) return shell('#/review', `<h2>شارك تجربتك</h2>${lockCard('كتابة التجارب')}`);
  const mine = Object.keys(U.track);
  return shell('#/review', `<h2>شارك تجربتك</h2><p class="lead">تجربتك تساعد زملاءك يختارون. نراجعها قبل النشر، وما ننشر اسمك. لا تكتب أسماء أشخاص أو معلومات سرية عن الجهة.</p>
  <div class="card"><form id="fReview">
    <label class="f"><span>الجهة</span><select class="in" name="org" required><option value="">اختر الجهة</option>${(mine.length ? mine.map(id => ORGS.find(o => o.id === id)).filter(Boolean) : ORGS).map(o => `<option value="${o.id}">${esc(o.name)}</option>`).join('')}</select></label>
    <div class="grid g2" style="gap:10px"><label class="f"><span>القسم اللي تدربت فيه</span><input class="in" name="dept" maxlength="60"></label><label class="f"><span>التقييم</span><select class="in" name="rate">${[5, 4, 3, 2, 1].map(n => `<option value="${n}">${stars(n)}</option>`).join('')}</select></label></div>
    <label class="f"><span>تجربتك (كيف قدّمت، وش سويت، نصيحتك)</span><textarea class="in" name="text" required minlength="40" maxlength="1200"></textarea></label>
    <div id="err" aria-live="polite"></div><button class="btn p">أرسل للمراجعة</button></form></div>`);
};

/* subscription: request a plan, or type the activation code */
R.sub = (qs) => {
  if (!S) return R.signup();
  const plan = CFG.plans.find(p => p.id === qs.get('plan')) || CFG.plans[0];
  return shell('#/sub', `<h2>الاشتراك</h2><p class="lead">${active() ? `اشتراكك فعّال حتى ${fmtD(U.sub.until)}.` : 'خطوتين: اطلب اشتراكك، وبعد الدفع يوصلك كود التفعيل على إيميلك.'}</p>
  <div class="grid g2">
  <div class="card"><h3 style="font-size:17px;margin-bottom:8px">عندك كود تفعيل؟</h3>
    <form id="fCode"><label class="f"><span>كود التفعيل</span><input class="in ltr" name="code" required maxlength="20" autocomplete="off" placeholder="XXXX-XXXX-XXXX" style="text-transform:uppercase;letter-spacing:2px"></label><div id="err" aria-live="polite"></div><button class="btn p">فعّل</button></form>
    <p class="hint" style="margin-top:8px">كل كود يُستخدم مرة وحدة، ويفتح ${CFG.days} يوم من يوم التفعيل.</p></div>
  <div class="card"><h3 style="font-size:17px;margin-bottom:8px">اطلب اشتراكك</h3>
    ${U.lastOrder ? `<div class="msg info">وصلنا طلبك. بنتواصل معك على <b class="ltr">${esc(S.email)}</b> بطريقة الدفع.</div>` : ''}
    <form id="fOrder"><label class="f"><span>الباقة</span><select class="in" name="plan">${CFG.plans.map(p => `<option value="${p.id}"${p.id === plan.id ? ' selected' : ''}>${p.name}: ${p.n} × ${money(p.price)} = ${money(p.n * p.price)}</option>`).join('')}</select></label>
    <label class="f" id="memWrap"${plan.n > 1 ? '' : ' hidden'}><span>إيميلات أصحابك (كل إيميل في سطر)</span><textarea class="in ltr" name="members" maxlength="600" placeholder="friend@example.com"></textarea><small class="hint">كل واحد يوصله كود خاص فيه.</small></label>
    <label class="f"><span>ملاحظة (اختياري)</span><input class="in" name="note" maxlength="200"></label>
    <div id="err2" aria-live="polite"></div><button class="btn s">أرسل الطلب</button></form></div></div>`);
};

R.account = () => {
  const p = U.profile;
  return shell('#/account', `<h2>حسابي</h2>
  <div class="card" style="margin-bottom:14px"><form id="fProfile">
    <div class="grid g2" style="gap:10px"><label class="f"><span>اسمك</span><input class="in" name="name" value="${esc(p.name || '')}" maxlength="40" required></label><label class="f"><span>تخصصك</span><input class="in" name="major" value="${esc(p.major || '')}" maxlength="60"></label>
    <label class="f"><span>جامعتك</span><input class="in" name="uni" value="${esc(p.uni || '')}" maxlength="80"></label><label class="f"><span>مدينتك</span><input class="in" name="city" value="${esc(p.city || '')}" maxlength="30"></label></div>
    <button class="btn p">احفظ</button></form></div>
  <div class="card"><div class="row"><button class="btn s" id="pwReset" type="button">غيّر كلمة المرور</button><button class="btn s" id="out" type="button">تسجيل الخروج</button><a class="btn g" href="#/contact">طلب حذف الحساب</a></div><p class="hint" style="margin-top:8px">الإيميل: <span class="ltr">${esc(S.email)}</span></p></div>`);
};
R.contact = () => `<section class="sec"><div class="wrap" style="max-width:620px"><div class="card">
  <h2>تواصل معنا</h2><p class="lead">اقتراح، مشكلة، معلومة غلط عن جهة، أو طلب حذف حساب. نرد على إيميلك.</p>
  ${S ? `<form id="fMsg"><label class="f"><span>الموضوع</span><select class="in" name="kind"><option>استفسار</option><option>مشكلة تقنية</option><option>معلومة غلط عن جهة</option><option>الاشتراك والدفع</option><option>طلب حذف الحساب</option></select></label>
    <label class="f"><span>رسالتك</span><textarea class="in" name="text" required minlength="10" maxlength="1500"></textarea></label><div id="err" aria-live="polite"></div><button class="btn p">أرسل</button></form>`
  : `<p>سجّل دخولك عشان ترسل رسالة ونرد عليك، أو تواصل معنا في <a href="${CFG.telegram}" target="_blank" rel="noopener">قروب التيليجرام</a>.</p><div class="row" style="margin-top:12px"><a class="btn p" href="#/login">تسجيل الدخول</a></div>`}
</div></div></section>`;

/* policies */
const legal = (t, body) => `<section class="sec legal"><div class="wrap" style="max-width:780px"><div class="card"><h2>${t}</h2><p class="hint">آخر تحديث: ديسمبر 2026</p>${body}</div></div></section>`;
R.terms = () => legal('الشروط والأحكام', `<h3>عن المنصة</h3><p>زبدة للتدريب التعاوني منصة مستقلة وغير رسمية تساعد الطلاب في البحث عن جهات التدريب التعاوني والاستعداد للتقديم ومتابعته. ما تتبع أي جامعة أو جهة تدريب ولا تمثلها.</p>
<h3>حدود الخدمة</h3><p>ما نضمن القبول أو المقابلة في أي جهة. معلومات الجهات من مصادر عامة ومن الطلاب، ونحدّثها باستمرار، لكن تأكد دائماً من القناة الرسمية للجهة قبل ما تقدّم.</p>
<h3>حسابك</h3><p>أنت مسؤول عن سرية كلمة مرورك. الحساب شخصي، وكود التفعيل لصاحبه ويُستخدم مرة وحدة.</p>
<h3>المحتوى</h3><p>التجارب اللي يكتبها الطلاب تنراجع قبل النشر. نحذف أي محتوى فيه إساءة أو أسماء أشخاص أو معلومات سرية.</p>
<h3>الاستخدام المقبول</h3><p>ممنوع نسخ الدليل أو إعادة نشره أو بيعه، وممنوع إرسال رسائل مزعجة للجهات. نقدر نوقف أي حساب يخالف هذي الشروط.</p>`);
R.privacy = () => legal('سياسة الخصوصية', `<h3>وش نجمع</h3><p>اسمك وإيميلك وتخصصك، والبيانات اللي تكتبها بنفسك (طلباتك وملاحظاتك وتجاربك). ما نطلب كلمة مرور الجامعة أبداً، وما نخزن بيانات بطاقات.</p>
<h3>ليش نجمعها</h3><p>عشان نشغّل حسابك ونحفظ طلباتك ونتواصل معك بخصوص اشتراكك.</p>
<h3>من يشوفها</h3><p>بياناتك ما يشوفها غيرك، إلا إدارة المنصة عند الحاجة لخدمتك. التجارب المنشورة تظهر بدون اسمك.</p>
<h3>الحذف</h3><p>تقدر تطلب حذف حسابك وبياناتك في أي وقت من صفحة التواصل، ونحذفها خلال 30 يوم.</p>`);
R.refund = () => legal('سياسة الاشتراك والاسترداد', `<h3>مدة الاشتراك</h3><p>الاشتراك ${CFG.days} يوم من يوم تفعيل الكود، بدون تجديد تلقائي.</p>
<h3>الاسترداد</h3><p>إذا واجهتك مشكلة تقنية تمنعك من استخدام المزايا المدفوعة وما قدرنا نحلها، تقدر تطلب استرداد المبلغ خلال 7 أيام من الدفع. والكود اللي ما انستخدم يُسترد كاملاً خلال 7 أيام.</p>
<h3>المجموعات</h3><p>كل طالب في المجموعة يدفع حصته ويوصله كوده. إذا ما اكتملت المجموعة، يتحوّل اشتراك من دفع إلى فردي بدفع الفرق، أو يسترد المبلغ.</p>
<h3>وش ما يشمله الضمان</h3><p>عدم القبول في جهة، أو تأخر رد الجهات، أو تغيّر طريقة التقديم عندها.</p>`);
R.notfound = () => `<section class="sec"><div class="wrap"><div class="card empty"><div class="ic">🧭</div><h3>الصفحة مو موجودة</h3><a class="btn p" href="#/" style="margin-top:12px">الرئيسية</a></div></div></section>`;

/* ---------- router ---------- */
const NEED = ['me', 'track', 'mail', 'review', 'sub', 'account'];
async function route() {
  const raw = (location.hash || '#/').slice(2), [p, q] = raw.split('?'), qs = new URLSearchParams(q || ''), name = p || 'home';
  if (NEED.includes(name) && !S) { store.set('zbc-next', '#/' + raw); return go('#/login'); }
  if (['login', 'signup'].includes(name) && S) return go('#/me');
  if (S && !U.loaded) await loadUser();
  const fn = R[name] || R.notfound;
  $('#main').innerHTML = await fn(qs);
  paintNav();
  document.title = (({ home: '', dir: 'دليل الجهات · ', track: 'طلباتي · ', mail: 'إيميل التقديم · ', me: 'لوحتي · ', steps: 'الخطوات والنماذج · ', pricing: 'الأسعار · ', reviews: 'تجارب الطلاب · ' })[name] || '') + 'زبدة للتدريب التعاوني';
  if (name === 'dir') dirList();
  if (name === 'reviews') afterReviews();
  if (name === 'mail' && active()) paintMail();
  if (name === 'pricing' || name === 'faq') { const el = $('#' + name); if (el) el.scrollIntoView(); } else window.scrollTo(0, 0);
  $('#main').focus({ preventScroll: true });
}
window.addEventListener('hashchange', route);

/* ---------- events ---------- */
document.addEventListener('input', e => {
  if (e.target.id === 'q') { F.q = e.target.value; F.n = 30; dirList(); }
  if (e.target.closest('#fMail')) paintMail();
});
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.id === 'city') { F.city = t.value; F.n = 30; dirList(); }
  if (t.closest('#fMail')) paintMail();
  if (t.name === 'plan' && t.closest('#fOrder')) { const p = CFG.plans.find(x => x.id === t.value); $('#memWrap').hidden = !(p && p.n > 1); }
  if (t.dataset.st) { const id = t.dataset.st, old = U.track[id] || {}; await saveTrack(id, Object.assign({}, old, { st: t.value, at: Date.now() })); if (t.value === 'accepted') toast('مبروك القبول! 🎉 لا تنسى تشارك تجربتك بعدين'); route(); }
});
document.addEventListener('click', async e => {
  const b = e.target.closest('button, a'); if (!b) return;
  if (b.dataset.sec !== undefined && b.classList.contains('chip')) { F.sec = b.dataset.sec; F.n = 30; $$('[data-sec]').forEach(x => x.setAttribute('aria-pressed', x === b)); dirList(); }
  else if (b.id === 'onlyMail') { F.mail = !F.mail; b.setAttribute('aria-pressed', F.mail); F.n = 30; dirList(); }
  else if (b.id === 'moreBtn') { F.n += 30; dirList(); }
  else if (b.dataset.org) openOrg(b.dataset.org);
  else if (b.dataset.open) openOrg(b.dataset.open);
  else if (b.dataset.save) { if (!S) return go('#/login'); await saveTrack(b.dataset.save, { st: 'saved', at: Date.now() }); toast('انضافت لطلباتي'); b.outerHTML = trackBtn(b.dataset.save, U.track[b.dataset.save]); if ($('#orgList')) dirList(); }
  else if (b.dataset.copy) { try { await navigator.clipboard.writeText(b.dataset.copy); toast('انسخ'); } catch (x) { toast(b.dataset.copy); } }
  else if (b.dataset.tf !== undefined) { TF = b.dataset.tf; route(); }
  else if (b.dataset.edit) editTrack(b.dataset.edit);
  else if (b.dataset.ics) ics(b.dataset.ics);
  else if (b.dataset.del) { if (confirm('تحذف هذي الجهة من طلباتك؟')) { await saveTrack(b.dataset.del, null); route(); } }
  else if (b.dataset.ml) { M.lang = b.dataset.ml; $$('[data-ml]').forEach(x => x.setAttribute('aria-pressed', x === b)); $$('.mailout').forEach(x => x.classList.toggle('en', M.lang === 'en')); paintMail(); }
  else if (b.id === 'msend') sendMail();
  else if (b.id === 'mcopy') { const v = mailVals(), t = mailText(v); try { await navigator.clipboard.writeText(t.s + '\n\n' + t.b); toast('انسخ الإيميل'); } catch (x) {} }
  else if (b.id === 'out') signOut();
  else if (b.id === 'pwReset') { try { await idp('sendOobCode', { requestType: 'PASSWORD_RESET', email: S.email }); toast('أرسلنا رابط تغيير كلمة المرور على إيميلك'); } catch (x) { toast(x.message); } }
});
document.addEventListener('submit', async e => {
  const f = e.target; e.preventDefault();
  const v = Object.fromEntries(new FormData(f));
  try {
    if (f.id === 'fSignup') {
      if (!v.ok) return err('لازم توافق على الشروط وسياسة الخصوصية.');
      if ((v.name || '').trim().length < 2) return err('اكتب اسمك.');
      if ((v.pass || '').length < 8) return err('كلمة المرور لازم تكون 8 أحرف أو أكثر.');
      busy(f, true); keep(await idp('signUp', { email: v.email.trim(), password: v.pass, returnSecureToken: true }));
      const prof = { name: v.name.trim().slice(0, 40), major: (v.major || '').trim().slice(0, 60), email: S.email, at: Date.now() };
      await db(`coop/users/${S.uid}/profile`, 'PUT', prof);
      idp('sendOobCode', { requestType: 'VERIFY_EMAIL', idToken: S.idToken }).catch(() => {});
      U = blankUser(); await loadUser(); toast('أهلاً فيك! حسابك جاهز'); go(store.get('zbc-next', '#/me')); store.del('zbc-next');
    } else if (f.id === 'fLogin') {
      busy(f, true); keep(await idp('signInWithPassword', { email: v.email.trim(), password: v.pass, returnSecureToken: true }));
      U = blankUser(); await loadUser(); go(store.get('zbc-next', '#/me')); store.del('zbc-next');
    } else if (f.id === 'fReset') {
      busy(f, true); await idp('sendOobCode', { requestType: 'PASSWORD_RESET', email: v.email.trim() }).catch(() => {});
      err('إذا الإيميل مسجّل عندنا، يوصلك رابط تغيير كلمة المرور خلال دقائق.', 'ok');
    } else if (f.id === 'fTrack') {
      const id = f.dataset.id, old = U.track[id] || { st: 'saved' };
      await saveTrack(id, Object.assign({}, old, { note: (v.note || '').slice(0, 500), fu: v.fu ? new Date(v.fu + 'T09:00:00').getTime() : null, at: Date.now() }));
      $('#dlg').close(); toast('انحفظ'); route();
    } else if (f.id === 'fCode') {
      const code = (v.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (code.length < 10) return err('الكود ناقص. تأكد منه.');
      busy(f, true);
      let days = null; try { days = await db(`coop/codes/${code}/days`); } catch (x) {}
      if (!days) { busy(f, false); return err('الكود غير صحيح. تأكد منه أو تواصل معنا.'); }
      const until = (active() ? U.sub.until : Date.now()) + days * DAY;   /* a second code adds its days to a running subscription */
      const up = {}; up[`coop/codes/${code}/usedBy`] = S.uid; up[`coop/codes/${code}/usedAt`] = { '.sv': 'timestamp' };
      up[`coop/users/${S.uid}/sub`] = { code, until, at: { '.sv': 'timestamp' } };
      try { await db('', 'PATCH', up); } catch (x) { busy(f, false); return err(x.denied ? 'هذا الكود مستخدم من قبل.' : 'ما قدرنا نفعّل الكود. جرّب مرة ثانية.'); }
      DIR = null; await loadUser(); toast('تفعّل اشتراكك 🎉'); go('#/me');
    } else if (f.id === 'fOrder') {
      const p = CFG.plans.find(x => x.id === v.plan) || CFG.plans[0];
      const mem = (v.members || '').split(/[\s,;]+/).map(x => x.trim().toLowerCase()).filter(x => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x)).slice(0, p.n - 1);
      if (p.n > 1 && mem.length < p.n - 1) { const e2 = $('#err2'); e2.innerHTML = `<div class="msg bad">اكتب ${p.n - 1} إيميلات لأصحابك.</div>`; return; }
      busy(f, true); const id = rid();
      await db(`coop/orders/${id}`, 'PUT', { uid: S.uid, email: S.email, name: U.profile.name || '', plan: p.id, n: p.n, total: p.n * p.price, members: mem.join(','), note: (v.note || '').slice(0, 200), at: { '.sv': 'timestamp' }, st: 'new' });
      await db(`coop/users/${S.uid}/lastOrder`, 'PUT', id); U.lastOrder = id;
      toast('وصلنا طلبك. بنتواصل معك على إيميلك'); route();
    } else if (f.id === 'fReview') {
      if ((v.text || '').trim().length < 40) return err('اكتب تجربتك بشكل أوضح (40 حرف على الأقل).');
      busy(f, true);
      await db(`coop/reviews/pending/${rid()}`, 'PUT', { uid: S.uid, org: v.org, dept: (v.dept || '').slice(0, 60), rate: +v.rate || 5, text: v.text.trim().slice(0, 1200), major: (U.profile.major || '').slice(0, 60), at: { '.sv': 'timestamp' } });
      f.reset(); busy(f, false); err('وصلتنا تجربتك. بتنشر بعد المراجعة، شكراً لك 🌟', 'ok');
    } else if (f.id === 'fProfile') {
      const p = Object.assign({}, U.profile, { name: (v.name || '').trim().slice(0, 40), major: (v.major || '').slice(0, 60), uni: (v.uni || '').slice(0, 80), city: (v.city || '').slice(0, 30), email: S.email });
      await db(`coop/users/${S.uid}/profile`, 'PUT', p); U.profile = p; toast('انحفظت بياناتك'); route();
    } else if (f.id === 'fMsg') {
      busy(f, true);
      await db(`coop/msgs/${rid()}`, 'PUT', { uid: S.uid, email: S.email, name: U.profile.name || '', kind: v.kind, text: v.text.trim().slice(0, 1500), at: { '.sv': 'timestamp' } });
      f.reset(); busy(f, false); err('وصلتنا رسالتك، ونرد عليك على إيميلك.', 'ok');
    }
  } catch (x) { busy(f, false); err(x.denied ? 'ما عندك صلاحية لهذا الطلب. سجّل دخولك مرة ثانية.' : x.message === 'net' ? 'مشكلة في الاتصال. جرّب مرة ثانية.' : x.message); }
});

paintNav(); route();
})();
