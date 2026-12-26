/* «طمأنينة»: gentle daily adhkar for زبدة.
   A small crescent button in the top bar opens a light side panel: morning adhkar and sunan in the morning,
   evening adhkar in the evening, witr and Surat al-Mulk at night, and a tasbih counter any time.
   At most two quiet cards a day by default (the user picks), never during a lesson, quiz, exam or focus timer,
   no sound, and browser notifications only after the user turns them on.
   Everything is kept on this device, per student id (study-user-v1). The texts are in tm-data.js and are
   loaded the first time the panel opens, so the site's first paint does not change. */
(() => {
  'use strict';
  if (window.__TM) return; window.__TM = 1;

  const DATA_SRC = 'tm-data.js?v=2c81f8dc6c';
  const DAY_START = 240;            // the adhkar day starts at 04:00, so a late witr still counts for the same night
  const TYPES = {
    morning: { label: 'أذكار الصباح', tab: 'morning', dur: 300 },
    evening: { label: 'أذكار المساء', tab: 'evening', dur: 240 },
    night:   { label: 'الوتر وسورة الملك', tab: 'night', dur: 270 },
    dhikr:   { label: 'الاستغفار والتسبيح', tab: 'tasbih', dur: 180 }
  };
  const MSG = {
    morning: ['صباح الخير، أذكار الصباح بانتظارك 🤍', 'لحظة طمأنينة تبدأ بها يومك.', 'دقيقة مع أذكار الصباح قبل المذاكرة.'],
    evening: ['مساء الخير، أذكارك حصن لك 🤍', 'اللهم اجعل هذا المساء راحة لقلبك.'],
    night:   ['لا تنسَ الوتر وسورة الملك الليلة 🤍', 'لا تنسَ نصيبك من الوتر الليلة.', 'قبل النوم، هل قرأت سورة الملك؟'],
    dhikr:   ['دقيقة استغفار تصنع فرقًا في يومك.', 'سبحان الله وبحمده.']
  };
  const DEF = () => ({
    v: 1, on: true, btn: true, quiet: true, notif: false, max: 2, pauseUntil: 0,
    types: { morning: false, evening: true, night: true, dhikr: false },
    times: { morning: '06:30', evening: '17:00', night: '22:00', dhikr: '13:30' },
    day: '', shown: [], hidden: [], snooze: {}, prog: {}, done: {},
    tas: { k: 'd:subhan', n: 0, target: 33 }
  });

  /* ---------- storage: one record per student on this device ---------- */
  const uid = () => { try { return (JSON.parse(localStorage.getItem('study-user-v1') || 'null') || {}).id || 'guest'; } catch (e) { return 'guest'; } };
  const KEY = () => 'tm-v1:' + uid();
  let st = null, stKey = '';
  function load() {
    const k = KEY(); if (st && k === stKey) return st;
    let o = null; try { o = JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) {}
    const d = DEF();
    st = Object.assign(d, o || {}); st.types = Object.assign(d.types, (o && o.types) || {}); st.times = Object.assign(DEF().times, (o && o.times) || {});
    st.tas = Object.assign(DEF().tas, (o && o.tas) || {}); stKey = k; rollDay(); return st;
  }
  const save = () => { try { localStorage.setItem(stKey, JSON.stringify(st)); } catch (e) {} };
  const pad = n => String(n).padStart(2, '0');
  const mins = (d = new Date()) => (d.getHours() * 60 + d.getMinutes() - DAY_START + 1440) % 1440;   // minutes since 04:00
  const dayKey = () => { const d = new Date(Date.now() - DAY_START * 60000); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const tmin = s => { const m = /^(\d{1,2}):(\d{2})$/.exec(s || ''); return m ? (Number(m[1]) * 60 + Number(m[2]) - DAY_START + 1440) % 1440 : 0; };
  function rollDay() {
    const k = dayKey();
    if (st.day !== k) { st.day = k; st.shown = []; st.hidden = []; st.snooze = {}; st.prog = {}; st.done = {}; st.tas.n = 0; save(); }
  }

  /* ---------- the texts (loaded on demand) ---------- */
  let D = window.TM_DATA || null, loading = null;
  function data() {
    if (D) return Promise.resolve(D);
    if (!loading) loading = new Promise((res, rej) => {
      const s = document.createElement('script'); s.src = DATA_SRC; s.async = true;
      s.onload = () => { D = window.TM_DATA || null; D ? res(D) : rej(); };
      s.onerror = () => { loading = null; rej(); };
      document.head.appendChild(s);
    });
    return loading;
  }
  const lists = () => ({ morning: D.morning.concat(D.sunanM), evening: D.evening, night: D.night, tasbih: D.dhikr });
  const isDone = it => !!st.done[it.id] || (st.prog[it.id] || 0) >= (it.n || 1);
  const allDone = arr => arr.every(isDone);
  // whether a reminder kind is already done today; works before the texts load from what was saved
  function typeDone(t) {
    if (!D) { const pre = { morning: 'm:', evening: 'e:', night: 'n:' }[t]; if (t === 'night') return !!(st.done['n:witr'] && st.done['n:mulk']); if (t === 'dhikr') return !!st.done['d:istighfar']; return !!st.done[pre + '__all']; }
    if (t === 'morning') return allDone(D.morning);
    if (t === 'evening') return allDone(D.evening);
    if (t === 'night') return allDone(D.night);
    return isDone(D.dhikr.find(x => x.id === 'd:istighfar'));
  }
  function markSections() {   // a cheap flag so the reminder check needs no texts
    if (!D) return;
    st.done['m:__all'] = allDone(D.morning); st.done['e:__all'] = allDone(D.evening);
  }

  /* ---------- small helpers ---------- */
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19.5 15.2A8.2 8.2 0 1 1 10.3 4.1a6.6 6.6 0 0 0 9.2 11.1z"/><path d="M17.2 3.2l.55 1.45 1.45.55-1.45.55-.55 1.45-.55-1.45-1.45-.55 1.45-.55z" fill="currentColor" stroke="none"/></svg>';
  const X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  const GEARI = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>';
  const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
  const BOOK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/></svg>';

  /* ---------- styles: the site's own tokens, so light, dark and neon all follow ---------- */
  const CSS = `
.tm-btn svg{width:1.15rem;height:1.15rem}.tm-btn.tm-due{color:var(--accent);border-color:var(--accent)}
.tm-card{position:fixed;z-index:45;bottom:max(1rem,env(safe-area-inset-bottom));inset-inline-start:1rem;width:min(26rem,calc(100vw - 2rem));display:flex;gap:.75rem;align-items:flex-start;
 padding:.9rem 1rem .85rem;border:1px solid var(--line);border-radius:16px;background:var(--surface);color:var(--ink);box-shadow:0 10px 30px -14px var(--shadow);direction:rtl;font-family:var(--font-ar,var(--font));
 opacity:0;transform:translateY(10px);transition:opacity .35s ease,transform .35s ease}
.tm-card.on{opacity:1;transform:none}
.tm-card .tm-ic{flex:none;color:var(--accent);margin-top:.15rem}.tm-card .tm-ic svg{width:1.35rem;height:1.35rem}
.tm-card .tm-b{flex:1;min-width:0}.tm-card b{display:block;font-size:1rem;line-height:1.5}.tm-card p{margin:.15rem 0 .6rem;color:var(--muted);font-size:.92rem;line-height:1.6}
.tm-acts{display:flex;flex-wrap:wrap;gap:.45rem;align-items:center}
.tm-acts button,.tm-pill{font:inherit;font-size:.86rem;border-radius:999px;padding:.38rem .9rem;border:1px solid transparent;background:transparent;color:var(--ink-2);cursor:pointer}
.tm-acts .tm-pri,.tm-pill.pri{background:var(--accent-soft);color:var(--accent-ink);border-color:transparent;font-weight:600}
.tm-acts button:hover,.tm-pill:hover{border-color:var(--line)}
.tm-x{flex:none;width:1.9rem;height:1.9rem;display:grid;place-items:center;border:0;background:transparent;color:var(--muted);border-radius:50%;cursor:pointer}
.tm-x:hover{background:var(--accent-soft);color:var(--ink)}.tm-x svg{width:1rem;height:1rem}
.tm-back{position:fixed;inset:0;z-index:46;background:rgba(0,0,0,.18);opacity:0;transition:opacity .25s}.tm-back.on{opacity:1}
.tm-pan{position:fixed;z-index:47;top:0;bottom:0;inset-inline-end:0;width:min(27rem,100vw);display:flex;flex-direction:column;background:var(--bg);color:var(--ink);
 border-inline-start:1px solid var(--line);box-shadow:0 0 40px -18px var(--shadow);direction:rtl;font-family:var(--font-ar,var(--font));transform:translateX(-100%);transition:transform .3s ease}
.tm-pan.on{transform:none}
.tm-hd{display:flex;align-items:center;gap:.6rem;padding:.85rem 1rem .6rem;border-bottom:1px solid var(--line)}
.tm-hd .tm-ic{color:var(--accent)}.tm-hd .tm-ic svg{width:1.4rem;height:1.4rem}
.tm-hd h2{font-size:1.1rem;margin:0;line-height:1.3}.tm-hd small{display:block;color:var(--muted);font-size:.8rem;font-weight:400}
.tm-hd .tm-sp{flex:1}
.tm-ring{width:2.6rem;height:2.6rem;position:relative;flex:none}.tm-ring svg{width:100%;height:100%;transform:rotate(-90deg)}
.tm-ring span{position:absolute;inset:0;display:grid;place-items:center;font-size:.7rem;font-weight:600;color:var(--ink-2)}
.tm-ib{width:2.1rem;height:2.1rem;display:grid;place-items:center;border:1px solid var(--line);border-radius:12px;background:var(--surface);color:var(--muted);cursor:pointer}
.tm-ib svg{width:1.05rem;height:1.05rem}.tm-ib:hover,.tm-ib.on{color:var(--accent);border-color:var(--accent)}
.tm-tabs{display:flex;gap:.3rem;padding:.55rem .8rem;overflow-x:auto;scrollbar-width:none;border-bottom:1px solid var(--line)}
.tm-tabs button{flex:none;font:inherit;font-size:.85rem;padding:.35rem .8rem;border-radius:999px;border:1px solid var(--line);background:var(--surface);color:var(--ink-2);cursor:pointer}
.tm-tabs button.on{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}
.tm-tabs i{font-style:normal;font-size:.72rem;opacity:.75;margin-inline-start:.25rem}
.tm-bd{flex:1;overflow-y:auto;padding:.8rem .9rem 2rem;overscroll-behavior:contain}
.tm-lead{color:var(--muted);font-size:.86rem;margin:.1rem .1rem .7rem;line-height:1.6}
.tm-h3{font-size:.95rem;margin:1rem .1rem .5rem;color:var(--ink-2)}
.tm-it{border:1px solid var(--line);border-radius:14px;background:var(--surface);padding:.75rem .85rem .7rem;margin-bottom:.6rem;transition:border-color .2s,opacity .2s}
.tm-it.done{border-color:var(--ok);opacity:.78}
.tm-it header{display:flex;align-items:center;gap:.5rem;margin-bottom:.35rem}
.tm-it .tm-tt{flex:1;font-weight:600;font-size:.9rem;color:var(--ink-2)}
.tm-cnt{font-size:.78rem;font-weight:600;padding:.12rem .55rem;border-radius:999px;background:var(--accent-soft);color:var(--accent-ink);white-space:nowrap}
.tm-it.done .tm-cnt{background:var(--ok-soft);color:var(--ok)}
.tm-tx{font-size:1.08rem;line-height:2.05;margin:0;color:var(--ink)}
.tm-tx.clip{display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}
.tm-pre{font-size:.9rem;color:var(--muted);margin:0 0 .2rem}
.tm-q{margin:.2rem 0 .35rem}.tm-q .tm-sn{display:block;font-size:.78rem;color:var(--muted);margin-top:.25rem}
.tm-av{color:var(--accent);font-size:.9em;white-space:nowrap}
.tm-tag{font-size:.82rem;color:var(--muted);margin:.25rem 0 0}
.tm-note{font-size:.8rem;color:var(--muted);margin:.2rem 0 0}
.tm-row{display:flex;flex-wrap:wrap;gap:.4rem;align-items:center;margin-top:.55rem}
.tm-row button{font:inherit;font-size:.84rem;border-radius:999px;padding:.36rem .85rem;border:1px solid var(--line);background:transparent;color:var(--ink-2);cursor:pointer;display:inline-flex;gap:.3rem;align-items:center}
.tm-row button svg{width:.95rem;height:.95rem}
.tm-row .tm-tap{background:var(--accent-soft);color:var(--accent-ink);border-color:transparent;font-weight:600;min-width:7.5rem;justify-content:center}
.tm-row .tm-ok{border-color:var(--ok);color:var(--ok)}
.tm-row .tm-link{border:0;padding-inline:.3rem;color:var(--muted);font-size:.8rem}
.tm-src{font-size:.78rem;color:var(--muted);margin:.45rem 0 0;line-height:1.6}
.tm-src a,.tm-foot a{color:var(--accent);text-decoration:underline;text-underline-offset:2px}
.tm-reader .tm-tx{font-size:1.15rem;line-height:2.25}
.tm-bas{text-align:center;font-size:1.1rem;margin:.3rem 0 .6rem;color:var(--ink-2)}
.tm-tas{display:grid;justify-items:center;gap:.7rem;padding:.6rem 0 1rem}
.tm-chips{display:flex;flex-wrap:wrap;gap:.35rem;justify-content:center}
.tm-chips button{font:inherit;font-size:.84rem;padding:.32rem .75rem;border-radius:999px;border:1px solid var(--line);background:var(--surface);color:var(--ink-2);cursor:pointer}
.tm-chips button.on{border-color:var(--accent);color:var(--accent-ink);background:var(--accent-soft)}
.tm-big{width:11rem;height:11rem;border-radius:50%;border:1px solid var(--line);background:var(--surface);color:var(--ink);display:grid;place-items:center;cursor:pointer;position:relative;
 font:inherit;box-shadow:0 12px 30px -20px var(--shadow);touch-action:manipulation;-webkit-tap-highlight-color:transparent;transition:transform .08s}
.tm-big:active{transform:scale(.97)}.tm-big svg{position:absolute;inset:0;width:100%;height:100%;transform:rotate(-90deg)}
.tm-big b{font-size:2.4rem;line-height:1;font-weight:600}.tm-big small{display:block;color:var(--muted);font-size:.8rem;margin-top:.35rem}
.tm-big .tm-in{position:relative;text-align:center}
.tm-word{font-size:1.15rem;text-align:center;margin:0;line-height:1.9}
.tm-set{display:grid;gap:.55rem}
.tm-set label,.tm-srow{display:flex;align-items:center;gap:.6rem;padding:.6rem .75rem;border:1px solid var(--line);border-radius:12px;background:var(--surface);font-size:.9rem}
.tm-set label span,.tm-srow span{flex:1;line-height:1.5}.tm-set small{display:block;color:var(--muted);font-size:.78rem}
.tm-set input[type=time],.tm-set select{font:inherit;font-size:.85rem;padding:.25rem .4rem;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--ink)}
.tm-set input[type=checkbox]{width:1.1rem;height:1.1rem;accent-color:var(--accent)}
.tm-srow .tm-pill{border:1px solid var(--line)}
.tm-foot{font-size:.78rem;color:var(--muted);line-height:1.7;margin:.6rem .1rem 0}
.tm-empty{color:var(--muted);text-align:center;padding:2rem 0}
.tm-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
@media (max-width:640px){.tm-card{inset-inline:.75rem;width:auto;bottom:max(.75rem,env(safe-area-inset-bottom))}.tm-pan{width:100vw;border:0}}
@media (prefers-reduced-motion:reduce){.tm-card,.tm-pan,.tm-back{transition:none}}
.tm-menu-row{margin-top:.6rem;display:flex;align-items:center;gap:.5rem;font-size:.85rem}
`;
  function injectCSS() { if (document.getElementById('tm-css')) return; const s = document.createElement('style'); s.id = 'tm-css'; s.textContent = CSS; document.head.appendChild(s); }

  /* ---------- quiet while studying ---------- */
  function busy() {
    if (!load().quiet) return false;
    if (document.documentElement.classList.contains('extopen')) return true;           // a course page is open
    try { if (typeof S !== 'undefined' && S && ['summary', 'special', 'review'].includes(S.screen)) return true; } catch (e) {}   // lesson, quiz or exam
    try { const t = JSON.parse(localStorage.getItem('study-timer-v1') || 'null'); if (t && t.mode === 'focus' && !t.paused) return true; } catch (e) {}
    return false;
  }
  const signedIn = () => { try { return typeof Stats !== 'undefined' && !!Stats.name() && !Stats.banned() && !document.getElementById('nm'); } catch (e) { return false; } };

  /* ---------- the crescent button in the bar ---------- */
  function paintButton() {
    load();
    const tools = document.querySelector('#app .bartools');
    const old = document.querySelector('#app .tm-btn');
    if (!st.btn || !signedIn()) { if (old) old.remove(); return; }
    if (!tools || old) { if (old) old.classList.toggle('tm-due', !!dueType(true)); return; }
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'gear tm-btn'; b.setAttribute('aria-label', 'طمأنينة: الأذكار'); b.title = 'طمأنينة';
    b.innerHTML = ICON; b.addEventListener('click', () => openPanel());
    tools.insertBefore(b, tools.firstChild);
    b.classList.toggle('tm-due', !!dueType(true));
  }
  // «المزيد» menu: a way back when the button was hidden
  function paintMenu() {
    const m = document.getElementById('menu'); if (!m || m.querySelector('.tm-menu-row')) return;
    if (load().btn) return;
    const r = document.createElement('div'); r.className = 'tm-menu-row';
    r.innerHTML = `<span class="tm-ic" style="color:var(--accent)">${ICON}</span><button type="button" class="tm-pill pri">إظهار زر طمأنينة</button>`;
    r.querySelector('.tm-ic svg').style.cssText = 'width:1.1rem;height:1.1rem';
    r.querySelector('button').addEventListener('click', () => { st.btn = true; save(); r.remove(); paintButton(); });
    m.appendChild(r);
  }

  /* ---------- which reminder is due now ---------- */
  function dueType(peek) {
    load(); rollDay();
    if (!st.on || st.pauseUntil > Date.now()) return null;
    const m = mins(), now = Date.now();
    for (const t of ['night', 'evening', 'morning', 'dhikr']) {
      if (!st.types[t]) continue;
      const a = tmin(st.times[t]), b = Math.min(1439, a + TYPES[t].dur);
      if (m < a || m > b) continue;
      if (st.hidden.includes(t) || typeDone(t)) continue;
      const sn = st.snooze[t] || 0;
      if (st.shown.includes(t)) { if (sn && sn <= now) return t; continue; }
      if (sn > now) continue;
      if (st.shown.length >= st.max) continue;
      return t;
    }
    return null;
  }

  /* ---------- the reminder card ---------- */
  let card = null, cardType = '';
  const pick = t => { const a = MSG[t]; const n = Number(dayKey().slice(-2)) + st.shown.length; return a[n % a.length]; };
  function showCard(t, preview) {
    hideCard(true);
    cardType = t; card = document.createElement('div'); card.className = 'tm-card'; card.setAttribute('role', 'status'); card.setAttribute('aria-live', 'polite'); card.dir = 'rtl';
    card.innerHTML = `<span class="tm-ic">${ICON}</span><div class="tm-b"><b>لحظة طمأنينة 🤍</b><p>${esc(pick(t))}</p>
      <div class="tm-acts"><button type="button" class="tm-pri" data-c="open">عرض الأذكار</button><button type="button" data-c="later" aria-expanded="false">ذكّرني لاحقًا</button></div>
      <div class="tm-acts" data-later hidden style="margin-top:.45rem"><button type="button" data-c="s30">بعد ٣٠ دقيقة</button><button type="button" data-c="s60">بعد ساعة</button></div></div>
      <button type="button" class="tm-x" data-c="hide" aria-label="إخفاء" title="إخفاء">${X}</button>`;
    card.addEventListener('click', e => {
      const c = e.target.closest('[data-c]'); if (!c) return;
      const k = c.dataset.c;
      if (k === 'later') { const l = card.querySelector('[data-later]'); l.hidden = !l.hidden; c.setAttribute('aria-expanded', String(!l.hidden)); return; }
      if (!preview) {
        if (k === 's30' || k === 's60') { st.snooze[t] = Date.now() + (k === 's30' ? 30 : 60) * 60000; save(); }
        if (k === 'hide') { if (!st.hidden.includes(t)) st.hidden.push(t); delete st.snooze[t]; save(); }
        if (k === 'open') { if (!st.hidden.includes(t)) st.hidden.push(t); delete st.snooze[t]; save(); }
      }
      hideCard();
      if (k === 'open') openPanel(TYPES[t].tab);
    });
    document.body.appendChild(card);
    requestAnimationFrame(() => requestAnimationFrame(() => card && card.classList.add('on')));
    if (!preview) { if (!st.shown.includes(t)) st.shown.push(t); delete st.snooze[t]; save(); }
  }
  function hideCard(now) {
    const c = card; card = null; cardType = ''; if (!c) return;
    if (now) { c.remove(); return; }
    c.classList.remove('on'); setTimeout(() => c.remove(), 380);
  }
  function notify(t) {
    try {
      const n = new Notification('لحظة طمأنينة', { body: pick(t), tag: 'tm-' + t, silent: true, icon: 'favicon.ico', lang: 'ar', dir: 'rtl' });
      n.onclick = () => { window.focus(); openPanel(TYPES[t].tab); n.close(); };
      if (!st.shown.includes(t)) st.shown.push(t); delete st.snooze[t]; save();
    } catch (e) {}
  }
  function tick() {
    load(); rollDay(); paintButton();
    if (card) { if (busy() || panel) hideCard(true); return; }
    const t = dueType(); if (!t || panel) return;
    if (document.hidden) {
      if (st.notif && 'Notification' in window && Notification.permission === 'granted' && !busy()) notify(t);
      return;
    }
    if (!signedIn() || busy()) return;
    showCard(t);
  }

  /* ---------- the panel ---------- */
  let panel = null, back = null, tab = '', reader = false, prevFocus = null;
  function nowTab() { const m = mins(); return m < 480 ? 'morning' : m < 660 ? 'tasbih' : m < 960 ? 'evening' : 'night'; }   // 04–12 morning, 12–15 dhikr, 15–20 evening, 20–04 night
  const TABS = [['now', 'الآن'], ['morning', 'الصباح'], ['evening', 'المساء'], ['night', 'الليل'], ['tasbih', 'المسبحة']];
  function openPanel(which) {
    load(); hideCard(true);
    if (!panel) {
      prevFocus = document.activeElement;
      back = document.createElement('div'); back.className = 'tm-back'; back.addEventListener('click', closePanel);
      panel = document.createElement('aside'); panel.className = 'tm-pan'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'طمأنينة'); panel.dir = 'rtl'; panel.lang = 'ar';
      panel.addEventListener('click', onPanelClick); panel.addEventListener('change', onPanelChange);
      document.body.appendChild(back); document.body.appendChild(panel);
      requestAnimationFrame(() => requestAnimationFrame(() => { back && back.classList.add('on'); panel && panel.classList.add('on'); }));
      document.addEventListener('keydown', onKey);
    }
    tab = which || 'now'; reader = false;
    panel.innerHTML = headHTML() + '<div class="tm-bd"><p class="tm-empty">لحظة…</p></div>';
    data().then(() => { markSections(); render(); const f = panel && panel.querySelector('.tm-tabs .on'); if (f) f.focus({ preventScroll: true }); })
      .catch(() => { if (panel) panel.querySelector('.tm-bd').innerHTML = '<p class="tm-empty">تعذّر تحميل الأذكار. تأكد من الاتصال وحاول مرة ثانية.</p>'; });
  }
  function closePanel() {
    if (!panel) return;
    const p = panel, b = back; panel = null; back = null;
    p.classList.remove('on'); b.classList.remove('on'); setTimeout(() => { p.remove(); b.remove(); }, 320);
    document.removeEventListener('keydown', onKey);
    if (prevFocus && prevFocus.focus) try { prevFocus.focus({ preventScroll: true }); } catch (e) {}
    paintButton();
  }
  const onKey = e => { if (e.key === 'Escape') { if (reader) { reader = false; render(); } else closePanel(); } };

  function progress() {
    if (!D) return { done: 0, all: 0, pct: 0 };
    const all = D.morning.concat(D.sunanM, D.evening, D.night);
    const done = all.filter(isDone).length;
    return { done, all: all.length, pct: Math.round(done / all.length * 100) };
  }
  function ringSVG(p, r = 16, w = 3.2) {
    const c = 2 * Math.PI * r;
    return `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="${r}" fill="none" stroke="var(--line)" stroke-width="${w}"/>${p > 0 ? `<circle cx="20" cy="20" r="${r}" fill="none" stroke="var(--accent)" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${(c * p / 100).toFixed(2)} ${c.toFixed(2)}"/>` : ''}</svg>`;
  }
  function headHTML() {
    const p = progress(), set = tab === 'settings';
    const lbl = { morning: 'وقت أذكار الصباح', tasbih: 'وقت ذكر وتسبيح', evening: 'وقت أذكار المساء', night: 'وقت الوتر وسورة الملك' }[nowTab()];
    return `<div class="tm-hd"><span class="tm-ic">${ICON}</span><div><h2>طمأنينة <small>${lbl}</small></h2></div><span class="tm-sp"></span>
      <div class="tm-ring" title="إنجاز اليوم" aria-label="إنجاز اليوم ${p.pct}٪">${ringSVG(p.pct)}<span>${p.pct}٪</span></div>
      <button type="button" class="tm-ib${set ? ' on' : ''}" data-a="settings" aria-label="إعدادات طمأنينة" title="الإعدادات">${GEARI}</button>
      <button type="button" class="tm-ib" data-a="close" aria-label="إغلاق" title="إغلاق">${X}</button></div>
      <nav class="tm-tabs" aria-label="أقسام الأذكار">${TABS.map(([k, t]) => `<button type="button" data-tab="${k}" class="${tab === k ? 'on' : ''}"${tab === k ? ' aria-current="true"' : ''}>${t}${secCount(k)}</button>`).join('')}</nav>`;
  }
  function secCount(k) {
    if (!D || k === 'now' || k === 'tasbih') return '';
    const L = lists()[k]; const d = L.filter(isDone).length;
    return `<i>${d === L.length ? '✓' : d + '/' + L.length}</i>`;
  }
  function render() {
    if (!panel || !D) return;
    const y = panel.querySelector('.tm-bd') ? panel.querySelector('.tm-bd').scrollTop : 0, same = panel.dataset.t === tab + (reader ? 'r' : '');
    panel.innerHTML = headHTML() + `<div class="tm-bd">${bodyHTML()}</div>`;
    panel.dataset.t = tab + (reader ? 'r' : '');
    if (same) panel.querySelector('.tm-bd').scrollTop = y;
  }
  function bodyHTML() {
    if (reader) return readerHTML();
    if (tab === 'settings') return settingsHTML();
    const t = tab === 'now' ? nowTab() : tab;
    if (t === 'tasbih') return (tab === 'now' ? '<p class="tm-lead">لحظة ذكر خفيفة وسط يومك، بدون عدد مطلوب.</p>' : '') + tasbihHTML();
    if (t === 'morning') return `${tab === 'now' ? '<p class="tm-lead">صباح الخير. هذه أذكار الصباح وسننه، خذ منها ما يتيسر لك 🤍</p>' : ''}
      <h3 class="tm-h3">سنن الصباح</h3>${D.sunanM.map(itemHTML).join('')}<h3 class="tm-h3">أذكار الصباح</h3>${D.morning.map(itemHTML).join('')}${srcFoot()}`;
    if (t === 'evening') return `${tab === 'now' ? '<p class="tm-lead">مساء الخير. أذكار المساء من حصن المسلم، والعدد بجانب كل ذكر.</p>' : ''}${D.evening.map(itemHTML).join('')}${srcFoot()}`;
    return `${tab === 'now' ? '<p class="tm-lead">قبل النوم: الوتر وسورة الملك. وإن فاتتك أذكار المساء تجدها في تبويب المساء.</p>' : ''}${D.night.map(itemHTML).join('')}
      ${tab === 'now' && !allDone(D.evening) ? `<div class="tm-row"><button type="button" data-tab="evening">أذكار المساء (${D.evening.filter(isDone).length}/${D.evening.length})</button></div>` : ''}${srcFoot()}`;
  }
  const srcFoot = () => `<p class="tm-foot">نصوص الأذكار وأعدادها من «حصن المسلم» لسعيد بن وهف القحطاني (الباب 27: أذكار الصباح والمساء) كما في <a href="https://sunnah.com/hisn" target="_blank" rel="noopener">sunnah.com</a>، ونصوص القرآن من مشروع <a href="https://tanzil.net/" target="_blank" rel="noopener">تنزيل</a>. اضغط «المصدر» تحت أي ذكر لترى تخريجه.</p>`;
  function itemHTML(it) {
    const n = it.n || 1, c = Math.min(st.prog[it.id] || 0, n), done = isDone(it), long = (it.t || '').length > 230;
    const q = it.quran ? it.quran.map(x => x.v
      ? `<div class="tm-q"><p class="tm-pre">${esc(D.mulk.basmala)}</p><p class="tm-tx">${x.v.map((v, i) => `${esc(v)} <span class="tm-av">﴿${AR(i + 1)}﴾</span>`).join(' ')}</p><span class="tm-sn">سورة ${esc(x.s)}</span></div>`
      : `<div class="tm-q"><p class="tm-tx">${esc(x.t)} <span class="tm-av">﴿${AR(x.a)}﴾</span></p><span class="tm-sn">سورة ${esc(x.s)}، الآية ${AR(x.a)}</span></div>`).join('') : '';
    const body = it.quran ? (it.pre ? `<p class="tm-pre">${esc(it.pre)}</p>` : '') + q : `<p class="tm-tx${long ? ' clip' : ''}">${esc(it.t)}</p>`;
    const cnt = n > 1 ? `${it.each ? 'كل سورة ' : ''}${done ? '✓ ' : ''}${c}/${n}` : (done ? '✓ تم' : 'مرة');
    const tapBtn = n > 1 && !done ? `<button type="button" class="tm-tap" data-a="tap" data-id="${it.id}" aria-label="عدّ مرة، ${c} من ${n}">اضغط للعدّ · ${c}/${n}</button>` : '';
    const doneBtn = done ? `<button type="button" class="tm-ok" data-a="undo" data-id="${it.id}">${CHECK}تم</button>` : `<button type="button" data-a="done" data-id="${it.id}">${CHECK}تم</button>`;
    return `<article class="tm-it${done ? ' done' : ''}" data-id="${it.id}"><header><span class="tm-tt">${esc(it.title || '')}</span><span class="tm-cnt">${cnt}</span></header>
      ${body}${it.tag ? `<p class="tm-tag">${esc(it.tag)}</p>` : ''}${it.note ? `<p class="tm-note">${esc(it.note)}</p>` : ''}
      <div class="tm-row">${it.reader ? `<button type="button" data-a="read">${BOOK}اقرأ السورة</button>` : ''}${tapBtn}${doneBtn}${long ? '<button type="button" class="tm-link" data-a="more">اقرأ كاملًا</button>' : ''}<button type="button" class="tm-link" data-a="src" aria-expanded="false">المصدر</button></div>
      <p class="tm-src" hidden>${esc(it.src || '')}</p></article>`;
  }
  function readerHTML() {
    const it = D.night.find(x => x.id === 'n:mulk'), done = isDone(it);
    return `<div class="tm-reader"><div class="tm-row" style="margin:0 0 .6rem"><button type="button" data-a="back">→ رجوع</button></div>
      <h3 class="tm-h3" style="text-align:center;margin-top:0">سورة الملك</h3><p class="tm-bas">${esc(D.mulk.basmala)}</p>
      <p class="tm-tx">${D.mulk.v.map((v, i) => `${esc(v)} <span class="tm-av">﴿${AR(i + 1)}﴾</span>`).join(' ')}</p>
      <div class="tm-row" style="justify-content:center;margin-top:1rem">${done ? `<button type="button" class="tm-ok" data-a="undo" data-id="${it.id}">${CHECK}تم</button>` : `<button type="button" class="tm-tap" data-a="done" data-id="${it.id}">${CHECK}قرأتها، تم</button>`}</div>
      <p class="tm-foot">نص السورة من مشروع <a href="https://tanzil.net/" target="_blank" rel="noopener">تنزيل Tanzil.net</a> (الرسم المبسّط، الإصدار 1.0.2) كما هو دون تعديل، وقوبل حرفًا حرفًا على نسخة عثمانية مستقلة. ${esc(it.src.split(' · ')[0])}.</p></div>`;
  }
  function tasbihHTML() {
    const cur = D.dhikr.find(x => x.id === st.tas.k) || D.dhikr[2], tg = st.tas.target, n = st.tas.n;
    const p = tg ? Math.min(100, n / tg * 100) : 0;
    return `<div class="tm-tas"><div class="tm-chips" role="group" aria-label="اختر الذكر">${D.dhikr.map(x => `<button type="button" data-a="tk" data-id="${x.id}" class="${x.id === cur.id ? 'on' : ''}">${esc(x.title)}</button>`).join('')}</div>
      <p class="tm-word">${esc(cur.t)}</p>
      <button type="button" class="tm-big" data-a="tc" aria-label="عدّ مرة. العدد ${n}">${tg ? ringSVG(p, 18.5, 1.6) : ''}<span class="tm-in"><b>${n}</b><small>${tg ? (n >= tg ? 'أتممت ' + tg + ' 🤍' : 'من ' + tg) : 'بدون حد'}</small></span></button>
      <div class="tm-chips" role="group" aria-label="الهدف">${[33, 100, 0].map(v => `<button type="button" data-a="tg" data-v="${v}" class="${tg === v ? 'on' : ''}">${v ? v : 'بلا حد'}</button>`).join('')}<button type="button" data-a="tr">تصفير</button></div></div>
      <h3 class="tm-h3">أذكار اليوم</h3>${D.dhikr.filter(x => !x.free).map(itemHTML).join('')}
      <p class="tm-foot">المسبحة لا تحفظ عددًا مطلوبًا عليك، هي لك متى ما رغبت.</p>`;
  }
  function settingsHTML() {
    const tRow = t => `<label><input type="checkbox" data-s="type" data-t="${t}"${st.types[t] ? ' checked' : ''}><span>${TYPES[t].label}</span><input type="time" data-s="time" data-t="${t}" value="${esc(st.times[t])}" aria-label="وقت ${TYPES[t].label}"></label>`;
    const paused = st.pauseUntil > Date.now();
    const perm = 'Notification' in window ? Notification.permission : 'none';
    return `<div class="tm-set">
      <label><input type="checkbox" data-s="on"${st.on ? ' checked' : ''}><span>التذكيرات الهادئة<small>بطاقة صغيرة في زاوية الصفحة، بدون صوت، وتقدر تخفيها بضغطة.</small></span></label>
      <h3 class="tm-h3">متى أذكّرك؟</h3>${['morning', 'evening', 'night', 'dhikr'].map(tRow).join('')}
      <label><span>أقصى عدد للتذكيرات في اليوم</span><select data-s="max">${[1, 2, 3, 4].map(v => `<option value="${v}"${st.max === v ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
      <label><input type="checkbox" data-s="quiet"${st.quiet ? ' checked' : ''}><span>وضع الهدوء أثناء المذاكرة<small>لا تظهر أي بطاقة وأنت داخل درس أو اختبار أو مؤقّت تركيز.</small></span></label>
      <label><input type="checkbox" data-s="notif"${st.notif && perm === 'granted' ? ' checked' : ''}${perm === 'none' || perm === 'denied' ? ' disabled' : ''}><span>تنبيهات المتصفح<small>${perm === 'denied' ? 'المتصفح يمنعها لهذا الموقع. تقدر تسمح بها من إعدادات المتصفح.' : perm === 'none' ? 'هذا المتصفح لا يدعمها.' : 'اختيارية، وتظهر فقط وزبدة مفتوحة في تبويب آخر. نطلب إذن المتصفح عند تفعيلها.'}</small></span></label>
      <div class="tm-srow"><span>${paused ? 'التذكيرات موقفة مؤقتًا' : 'إيقاف مؤقت'}</span>${paused ? '<button type="button" class="tm-pill pri" data-a="resume">استئناف</button>' : '<button type="button" class="tm-pill" data-a="p1">اليوم</button><button type="button" class="tm-pill" data-a="p7">أسبوع</button>'}</div>
      <label><input type="checkbox" data-s="btn"${st.btn ? ' checked' : ''}><span>زر الهلال في الأعلى<small>لو أخفيته، ترجّعه من قائمة «المزيد».</small></span></label>
      <div class="tm-srow"><span>شكل التذكير</span><button type="button" class="tm-pill pri" data-a="demo">عرض مثال</button></div>
      <div class="tm-srow"><span>تقدّم اليوم</span><button type="button" class="tm-pill" data-a="reset">بدء من جديد</button></div>
      <p class="tm-foot">تُحفظ إعداداتك وتقدّمك على هذا الجهاز لحسابك في زبدة، ويبدأ يوم الأذكار الجديد الساعة 4 الفجر. الأذكار كلها متاحة لك حتى لو أوقفت التذكيرات.</p></div>`;
  }
  function onPanelClick(e) {
    const tb = e.target.closest('[data-tab]'); if (tb) { tab = tb.dataset.tab; reader = false; render(); return; }
    const b = e.target.closest('[data-a]'); if (!b) return;
    const a = b.dataset.a, id = b.dataset.id;
    const all = () => lists().morning.concat(D.evening, D.night, D.dhikr);
    const it = id ? all().find(x => x.id === id) : null;
    if (a === 'close') return closePanel();
    if (a === 'settings') { tab = tab === 'settings' ? 'now' : 'settings'; reader = false; render(); return; }
    if (a === 'tap' && it) { st.prog[id] = Math.min((st.prog[id] || 0) + 1, it.n); after(); return; }
    if (a === 'done' && it) { st.done[id] = 1; st.prog[id] = it.n || 1; after(); return; }
    if (a === 'undo' && it) { delete st.done[id]; st.prog[id] = 0; after(); return; }
    if (a === 'src') { const p = b.closest('.tm-it').querySelector('.tm-src'); p.hidden = !p.hidden; b.setAttribute('aria-expanded', String(!p.hidden)); return; }
    if (a === 'more') { const p = b.closest('.tm-it').querySelector('.tm-tx'); p.classList.remove('clip'); b.remove(); return; }
    if (a === 'read') { reader = true; render(); panel.querySelector('.tm-bd').scrollTop = 0; return; }
    if (a === 'back') { reader = false; render(); return; }
    if (a === 'tk') { st.tas.k = id; st.tas.n = 0; save(); render(); return; }
    if (a === 'tc') { st.tas.n++; save(); const big = panel.querySelector('.tm-big'); render(); const nb = panel.querySelector('.tm-big'); if (nb && big) nb.focus({ preventScroll: true }); return; }
    if (a === 'tg') { st.tas.target = Number(b.dataset.v); save(); render(); return; }
    if (a === 'tr') { st.tas.n = 0; save(); render(); return; }
    if (a === 'p1') { const d = new Date(Date.now() - DAY_START * 60000); d.setHours(24 + 3, 0, 0, 0); st.pauseUntil = d.getTime(); save(); render(); return; }
    if (a === 'p7') { st.pauseUntil = Date.now() + 7 * 864e5; save(); render(); return; }
    if (a === 'resume') { st.pauseUntil = 0; save(); render(); return; }
    if (a === 'demo') { closePanel(); setTimeout(() => showCard('night', true), 350); return; }
    if (a === 'reset') { st.prog = {}; st.done = {}; st.tas.n = 0; save(); render(); return; }
  }
  function after() { markSections(); save(); render(); }
  function onPanelChange(e) {
    const el = e.target, s = el.dataset.s; if (!s) return;
    if (s === 'on' || s === 'quiet' || s === 'btn') { st[s] = el.checked; save(); if (s === 'btn') paintButton(); return; }
    if (s === 'type') { st.types[el.dataset.t] = el.checked; save(); return; }
    if (s === 'time') { if (/^\d{2}:\d{2}$/.test(el.value)) { st.times[el.dataset.t] = el.value; save(); } return; }
    if (s === 'max') { st.max = Math.max(1, Math.min(4, Number(el.value) || 2)); save(); return; }
    if (s === 'notif') {
      if (!el.checked) { st.notif = false; save(); return; }
      if (!('Notification' in window)) { el.checked = false; return; }
      Notification.requestPermission().then(p => { st.notif = p === 'granted'; save(); render(); }).catch(() => { el.checked = false; });
    }
  }

  /* ---------- start ---------- */
  function start() {
    injectCSS(); load();
    const app = document.getElementById('app');
    let q = false;
    const kick = () => { if (q) return; q = true; requestAnimationFrame(() => { q = false; paintButton(); paintMenu(); }); };
    if (app) new MutationObserver(kick).observe(app, { childList: true, subtree: true });
    kick();
    setTimeout(tick, 4000);                 // never on top of the first paint
    setInterval(tick, 30000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(tick, 1500); });
    window.addEventListener('storage', e => { if (e.key === stKey) { st = null; load(); paintButton(); } });
    let qp = ''; try { qp = new URLSearchParams(location.search).get('tm') || ''; } catch (e) {}
    if (qp === 'demo') setTimeout(() => showCard('night', true), 1500);   // ?tm=demo shows a sample card
    if (qp === 'open') setTimeout(() => openPanel(), 1500);
    window.Tumaenina = { open: openPanel, demo: t => showCard(t || 'night', true) };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
