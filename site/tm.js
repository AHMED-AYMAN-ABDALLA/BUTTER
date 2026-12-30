/* «لِيَطْمَئِنَّ قَلْبِي» (طمأنينة): gentle daily adhkar for زبدة.
   A crescent button in the top bar opens a light side panel: morning adhkar and sunan in the morning,
   evening adhkar in the evening, witr and Surat al-Mulk at night, a tasbih counter and Prophetic duas.
   Reminders follow the prayer times of the student's city (Umm al-Qura method, Riyadh by default):
     Fajr to 6:00   the Fajr sunnah, morning adhkar and «قرآن الفجر»
     Duha           from a quarter hour after sunrise to ten minutes before Dhuhr
     Asr to Maghrib evening adhkar
     Isha to Fajr   witr and Surat al-Mulk
   Each shows as a small card at the top of the page and stays until the student closes it, the time ends,
   or the section is done. A short Prophetic dua shows when the student enters the platform or leaves a
   lesson. On Friday the only reminder is the salawat on the Prophet ﷺ. Nothing shows inside a lesson,
   quiz, exam or focus timer, there is no sound, and browser notifications only after the student turns them on.
   Everything is kept on this device, per student id (study-user-v1). The texts are in tm-data.js and are
   loaded when first needed, so the site's first paint does not change. */
(() => {
  'use strict';
  if (window.__TM) return; window.__TM = 1;

  const DATA_SRC = 'tm-data.js?v=09b723b536';
  const NAME = 'لِيَطْمَئِنَّ قَلْبِي';
  const MIN = 60000, HOUR = 3600000, DAY = 864e5;
  const BANNER_GAP = 15 * MIN;      // at most one dua (or Friday) card per quarter hour

  /* ---------- prayer times: Umm al-Qura (Fajr 18.5°, Isha 90 min after Maghrib, 120 in Ramadan), standard Asr ---------- */
  const PT = (() => {
    const d2r = d => d * Math.PI / 180, r2d = r => r * 180 / Math.PI;
    const sin = d => Math.sin(d2r(d)), cos = d => Math.cos(d2r(d)), tan = d => Math.tan(d2r(d));
    const asin = x => r2d(Math.asin(x)), acos = x => r2d(Math.acos(Math.max(-1, Math.min(1, x)))), atan2 = (y, x) => r2d(Math.atan2(y, x)), acot = x => r2d(Math.atan(1 / x));
    const fix = (a, b) => { a = a - b * Math.floor(a / b); return a < 0 ? a + b : a; };
    function julian(y, m, d) { if (m <= 2) { y -= 1; m += 12; } const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4); return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5; }
    function sun(jd) {
      const D = jd - 2451545.0, g = fix(357.529 + 0.98560028 * D, 360), q = fix(280.459 + 0.98564736 * D, 360);
      const L = fix(q + 1.915 * sin(g) + 0.020 * sin(2 * g), 360), e = 23.439 - 0.00000036 * D;
      const RA = fix(atan2(cos(e) * sin(L), cos(L)) / 15, 24);
      return { decl: asin(sin(e) * sin(L)), eqt: q / 15 - RA };
    }
    // hours after local midnight of `date`, for a place at lat/lng with UTC offset tz (hours)
    function times(date, lat, lng, tz) {
      const jd0 = julian(date.getFullYear(), date.getMonth() + 1, date.getDate()) - lng / (15 * 24);
      const mid = t => fix(12 - sun(jd0 + t).eqt, 24);
      const ang = (a, t, ccw) => { const s = sun(jd0 + t); const T = acos((-sin(a) - sin(s.decl) * sin(lat)) / (cos(s.decl) * cos(lat))) / 15; return mid(t) + (ccw ? -T : T); };
      const asr = t => { const s = sun(jd0 + t); return ang(-acot(1 + tan(Math.abs(lat - s.decl))), t); };
      let t = { fajr: 5, sunrise: 6, dhuhr: 12, asr: 13, maghrib: 18 };
      for (let i = 0; i < 2; i++) { const d = k => t[k] / 24; t = { fajr: ang(18.5, d('fajr'), true), sunrise: ang(0.833, d('sunrise'), true), dhuhr: mid(d('dhuhr')), asr: asr(d('asr')), maghrib: ang(0.833, d('maghrib')) }; }
      const o = {}; for (const k in t) o[k] = t[k] + tz - lng / 15;
      o.dhuhr += 1 / 60; o.asr += 1 / 60; o.maghrib += 2 / 60;      // the small margins timetables add
      let ram = false; try { ram = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { month: 'numeric' }).format(date) === '9'; } catch (e) {}
      o.isha = o.maghrib + (ram ? 2 : 1.5);
      return o;
    }
    return { times };
  })();
  const CITIES = [
    ['riyadh', 'الرياض', 24.7136, 46.6753], ['makkah', 'مكة المكرمة', 21.3891, 39.8579], ['madinah', 'المدينة المنورة', 24.4672, 39.6111],
    ['jeddah', 'جدة', 21.5433, 39.1728], ['dammam', 'الدمام', 26.4207, 50.0888], ['khobar', 'الخبر', 26.2172, 50.1971],
    ['jubail', 'الجبيل', 27.0174, 49.6225], ['hofuf', 'الأحساء', 25.3833, 49.5864], ['taif', 'الطائف', 21.2703, 40.4158],
    ['buraydah', 'بريدة', 26.3260, 43.9750], ['hail', 'حائل', 27.5114, 41.7208], ['tabuk', 'تبوك', 28.3835, 36.5662],
    ['abha', 'أبها', 18.2164, 42.5053], ['khamis', 'خميس مشيط', 18.3093, 42.7662], ['jazan', 'جازان', 16.8892, 42.5511],
    ['najran', 'نجران', 17.4924, 44.1277], ['baha', 'الباحة', 20.0129, 41.4677], ['sakaka', 'سكاكا', 29.9697, 40.2064],
    ['arar', 'عرعر', 30.9753, 41.0381], ['yanbu', 'ينبع', 24.0890, 38.0618]
  ];
  function place() {
    const s = load();
    if (s.city === 'geo' && s.geo && isFinite(s.geo.lat) && isFinite(s.geo.lng)) return { name: 'موقعك', lat: s.geo.lat, lng: s.geo.lng };
    const c = CITIES.find(x => x[0] === s.city) || CITIES[0];
    return { name: c[1], lat: c[2], lng: c[3] };
  }
  const ptCache = {};
  // the day's prayer times as timestamps, for the local calendar day that holds `ms`
  function dayTimes(ms) {
    const d = new Date(ms); d.setHours(0, 0, 0, 0);
    const p = place(), k = d.getTime() + '|' + p.lat + '|' + p.lng;
    if (ptCache[k]) return ptCache[k];
    const tz = -new Date(d.getTime() + 12 * HOUR).getTimezoneOffset() / 60;
    const h = PT.times(d, p.lat, p.lng, tz), o = { mid: d.getTime() };
    for (const n in h) o[n] = d.getTime() + Math.round(h[n] * 60) * MIN;
    return (ptCache[k] = o);
  }
  // the reminder windows that hold `now`, as [start, end) timestamps
  function windows(now = Date.now()) {
    const T = dayTimes(now), Y = dayTimes(T.mid - 12 * HOUR), N = dayTimes(T.mid + 36 * HOUR);
    return {
      fajr: [T.fajr, Math.max(T.mid + 6 * HOUR, T.fajr + 30 * MIN)],
      duha: [T.sunrise + 15 * MIN, T.dhuhr - 10 * MIN],
      evening: [T.asr, T.maghrib],
      night: now < T.fajr ? [Y.isha, T.fajr] : [T.isha, N.fajr]
    };
  }
  // the adhkar day runs from one Fajr to the next, so a late witr counts for the same night
  function dayStart(now = Date.now()) { const T = dayTimes(now); return now < T.fajr ? dayTimes(T.mid - 12 * HOUR).mid : T.mid; }
  const pad = n => String(n).padStart(2, '0');
  const dayKey = (now = Date.now()) => { const d = new Date(dayStart(now)); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const isFriday = (now = Date.now()) => new Date(dayStart(now)).getDay() === 5;
  const clock = ms => { const d = new Date(ms); let h = d.getHours(); const m = d.getMinutes(), am = h < 12; h = h % 12 || 12; return `${h}:${pad(m)} ${am ? 'ص' : 'م'}`; };

  const TYPES = {
    fajr:    { label: 'سنة الفجر وأذكار الصباح', tab: 'morning', title: 'سنة الفجر وأذكار الصباح', msg: 'ركعتا الفجر، وأذكار الصباح، وقرآن الفجر 🤍', ids: null },
    duha:    { label: 'صلاة الضحى', tab: 'morning', title: 'صلاة الضحى', msg: 'وقت صلاة الضحى الآن 🤍', ids: ['m:duha'], jump: 'm:duha' },
    evening: { label: 'أذكار المساء', tab: 'evening', title: 'أذكار المساء', msg: 'مساء الخير، أذكارك حصن لك 🤍', ids: null },
    night:   { label: 'الوتر وسورة الملك', tab: 'night', title: 'الوتر وسورة الملك', msg: 'لا تنسَ الوتر وسورة الملك الليلة 🤍', ids: ['n:witr', 'n:mulk'] }
  };
  const ORDER = ['fajr', 'duha', 'evening', 'night'];
  const DEF = () => ({
    v: 2, on: true, btn: true, quiet: true, notif: false, pauseUntil: 0, city: 'riyadh', geo: null,
    types: { fajr: true, duha: true, evening: true, night: true, dua: true, friday: true },
    day: '', closed: [], notified: [], prog: {}, done: {}, duaI: 0, lastBanner: 0,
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
    if (o && o.v !== 2) {        // the first version had fixed clock times; keep the student's progress and choices that still apply
      o = { on: o.on, btn: o.btn, quiet: o.quiet, notif: o.notif, pauseUntil: o.pauseUntil, day: o.day, prog: o.prog, done: o.done, tas: o.tas };
      Object.keys(o).forEach(x => o[x] === undefined && delete o[x]);
    }
    st = Object.assign(d, o || {}); st.v = 2;
    st.types = Object.assign(DEF().types, (o && o.types) || {}); st.tas = Object.assign(DEF().tas, (o && o.tas) || {});
    stKey = k; rollDay(); return st;
  }
  const save = () => { try { localStorage.setItem(stKey, JSON.stringify(st)); } catch (e) {} };
  function rollDay() {
    const k = dayKey();
    if (st.day !== k) { st.day = k; st.closed = []; st.notified = []; st.prog = {}; st.done = {}; st.tas.n = 0; save(); }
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
  const doneId = id => !!st.done[id] || (st.prog[id] || 0) >= 1;
  // whether a reminder's part is done today; works before the texts load, from what was saved
  function typeDone(t) {
    if (t === 'fajr') return !!st.done['m:__all'];
    if (t === 'evening') return !!st.done['e:__all'];
    return TYPES[t].ids.every(doneId);
  }
  function markSections() {   // cheap flags, so the reminder check needs no texts
    if (!D) return;
    st.done['m:__all'] = allDone(D.morning) && doneId('m:fajr') && doneId('m:qfajr');
    st.done['e:__all'] = allDone(D.evening);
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
.gear.tm-btn{width:auto;padding:0 .7rem 0 .75rem;display:inline-flex;align-items:center;gap:.4rem;white-space:nowrap}
.tm-btn svg{width:1.15rem;height:1.15rem;flex:none}.tm-btn .tm-lbl{font-size:.84rem;line-height:1;color:var(--ink-2)}.tm-btn .tm-lbl svg{width:.85rem;height:.85rem}
.tm-btn.tm-due{color:var(--accent);border-color:var(--accent)}
.tm-top{position:fixed;z-index:5;top:var(--tm-top,.75rem);inset-inline:0;display:flex;flex-direction:column;align-items:center;gap:.5rem;padding:0 .75rem;pointer-events:none;direction:rtl}
.tm-top.off{visibility:hidden}
.tm-card{pointer-events:auto;width:min(30rem,100%);display:flex;gap:.75rem;align-items:flex-start;
 padding:.8rem .9rem .75rem 1rem;border:1px solid var(--line);border-radius:16px;background:var(--surface);color:var(--ink);box-shadow:0 12px 30px -16px var(--shadow);direction:rtl;font-family:var(--font-ar,var(--font));
 opacity:0;transform:translateY(-10px);transition:opacity .35s ease,transform .35s ease}
.tm-card.on{opacity:1;transform:none}
.tm-card .tm-du{margin:.2rem 0 .1rem;color:var(--ink);font-size:1.02rem;line-height:1.9}
.tm-card .tm-cs{display:block;color:var(--muted);font-size:.76rem;margin-top:.15rem}
.tm-card .tm-acts:empty{display:none}
.tm-card .tm-ic{flex:none;color:var(--accent);margin-top:.15rem}.tm-card .tm-ic svg{width:1.35rem;height:1.35rem}
.tm-card .tm-b{flex:1;min-width:0}.tm-card b{display:block;font-size:.98rem;line-height:1.5}.tm-card p{margin:.1rem 0 .5rem;color:var(--muted);font-size:.9rem;line-height:1.6}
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
.tm-set select{font:inherit;font-size:.85rem;padding:.25rem .4rem;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--ink)}
.tm-set input[type=checkbox]{width:1.1rem;height:1.1rem;accent-color:var(--accent)}
.tm-srow .tm-pill{border:1px solid var(--line)}
.tm-foot{font-size:.78rem;color:var(--muted);line-height:1.7;margin:.6rem .1rem 0}
.tm-empty{color:var(--muted);text-align:center;padding:2rem 0}
.tm-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
@media (max-width:640px){.tm-pan{width:100vw;border:0}.tm-top{padding:0 .6rem}}
@media (max-width:400px){.gear.tm-btn{padding:0 .55rem}.tm-btn .tm-lbl{font-size:.78rem}}
@media (prefers-reduced-motion:reduce){.tm-card,.tm-pan,.tm-back{transition:none}}
.tm-times{display:grid;grid-template-columns:repeat(3,1fr);gap:.35rem;margin:.1rem 0 .2rem}.tm-times div{border:1px solid var(--line);border-radius:10px;background:var(--surface);padding:.35rem .4rem;text-align:center;font-size:.8rem;color:var(--muted)}.tm-times b{display:block;color:var(--ink);font-size:.86rem;font-weight:600}
.tm-du-it .tm-tx{font-size:1.04rem}
.tm-menu-row{margin-top:.6rem;display:flex;align-items:center;gap:.5rem;font-size:.85rem}
`;
  function injectCSS() { if (document.getElementById('tm-css')) return; const s = document.createElement('style'); s.id = 'tm-css'; s.textContent = CSS; document.head.appendChild(s); }

  /* ---------- quiet while studying ---------- */
  function studying() {
    if (document.documentElement.classList.contains('extopen')) return true;           // a course page is open
    try { if (typeof S !== 'undefined' && S && ['summary', 'special', 'review'].includes(S.screen)) return true; } catch (e) {}   // lesson, quiz or exam
    try { const t = JSON.parse(localStorage.getItem('study-timer-v1') || 'null'); if (t && t.mode === 'focus' && !t.paused) return true; } catch (e) {}
    return false;
  }
  const busy = () => load().quiet && studying();
  const signedIn = () => { try { return typeof Stats !== 'undefined' && !!Stats.name() && !Stats.banned() && !document.getElementById('nm'); } catch (e) { return false; } };
  let demo = false;      // ?tm=demo: show the button and sample cards without a student, for a look only

  /* ---------- the crescent button in the bar ---------- */
  function paintButton() {
    load();
    const tools = document.querySelector('#app .bartools');
    const old = document.querySelector('#app .tm-btn');
    if (!st.btn || !(signedIn() || demo)) { if (old) old.remove(); return; }
    if (!tools || old) { if (old) old.classList.toggle('tm-due', due().length > 0); return; }
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'gear tm-btn'; b.setAttribute('aria-label', NAME + ': الأذكار'); b.title = NAME;
    b.innerHTML = `${ICON}<span class="tm-lbl">${NAME} 🤍</span>`; b.addEventListener('click', () => openPanel());
    tools.insertBefore(b, tools.firstChild);
    b.classList.toggle('tm-due', due().length > 0);
  }
  // «المزيد» menu: a way back when the button was hidden
  function paintMenu() {
    const m = document.getElementById('menu'); if (!m || m.querySelector('.tm-menu-row')) return;
    if (load().btn) return;
    const r = document.createElement('div'); r.className = 'tm-menu-row';
    r.innerHTML = `<span class="tm-ic" style="color:var(--accent)">${ICON}</span><button type="button" class="tm-pill pri">إظهار زر «${NAME}»</button>`;
    r.querySelector('.tm-ic svg').style.cssText = 'width:1.1rem;height:1.1rem';
    r.querySelector('button').addEventListener('click', () => { st.btn = true; save(); r.remove(); paintButton(); });
    m.appendChild(r);
  }

  /* ---------- which reminders are due now ---------- */
  const paused = () => !st.on || st.pauseUntil > Date.now();
  function due(now = Date.now()) {
    load(); rollDay();
    if (paused() || isFriday(now)) return [];            // Friday: only the salawat card, on entry
    const W = windows(now);
    return ORDER.filter(t => st.types[t] && now >= W[t][0] && now < W[t][1] && !st.closed.includes(t) && !typeDone(t));
  }

  /* ---------- the cards at the top of the page ---------- */
  let top = null;
  function stack() {
    if (!top || !top.isConnected) { top = document.createElement('div'); top.className = 'tm-top'; top.dataset.v = '3'; top.setAttribute('role', 'region'); top.setAttribute('aria-label', NAME); document.body.appendChild(top); }
    // sit just under the site's top bar when it is on screen
    const bar = document.querySelector('#app .bar'); let y = 12;
    if (bar) { const r = bar.getBoundingClientRect(); if (r.bottom > 0 && r.bottom < innerHeight / 2) y = Math.round(r.bottom + 8); }
    top.style.setProperty('--tm-top', y + 'px');
    return top;
  }
  const cardOf = k => top && top.querySelector(`.tm-card[data-k="${k}"]`);
  function cardEl(k, html, opts = {}) {
    const c = document.createElement('div'); c.className = 'tm-card' + (opts.cls ? ' ' + opts.cls : ''); c.dataset.k = k; c.dir = 'rtl';
    if (opts.preview) c.dataset.preview = "1";
    c.setAttribute('role', 'status'); c.setAttribute('aria-live', 'polite');
    c.innerHTML = `<span class="tm-ic">${ICON}</span><div class="tm-b">${html}</div><button type="button" class="tm-x" data-c="x" aria-label="إغلاق" title="إغلاق">${X}</button>`;
    c.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) onCard(k, b.dataset.c, opts.preview); });
    return c;
  }
  function addCard(k, html, opts) {
    const t = stack(); if (cardOf(k)) return cardOf(k);
    const c = cardEl(k, html, opts);
    // period cards keep their order; the dua or Friday card goes last
    const after = ORDER.indexOf(k) < 0 ? null : [...t.children].find(x => ORDER.indexOf(x.dataset.k) > ORDER.indexOf(k) || ORDER.indexOf(x.dataset.k) < 0);
    t.insertBefore(c, after || null);
    requestAnimationFrame(() => requestAnimationFrame(() => c.classList.add('on')));
    return c;
  }
  function dropCard(k, now) {
    const c = cardOf(k); if (!c) return;
    if (c._t) clearTimeout(c._t);
    if (now) { c.remove(); return; }
    c.classList.remove('on'); setTimeout(() => c.remove(), 380);
  }
  const periodHTML = t => `<b>${TYPES[t].title}</b><p>${esc(TYPES[t].msg)}</p><div class="tm-acts"><button type="button" class="tm-pri" data-c="read">اضغط للقراءة</button></div>`;
  function onCard(k, c, preview) {
    if (k === 'dua') { if (c === 'x') { dropCard(k); } return; }
    if (k === 'fri') {
      if (c === 'x') dropCard(k);
      if (c === 'count') { dropCard(k, true); st.tas.k = 'd:salawat'; if (!preview) save(); openPanel('tasbih'); }
      return;
    }
    if (c === 'x') { if (!preview && !st.closed.includes(k)) { st.closed.push(k); save(); } dropCard(k); paintButton(); return; }
    if (c === 'read') openPanel(TYPES[k].tab, TYPES[k].jump);       // the card stays until it is closed or its part is done
  }
  const dropPreview = () => { if (top) [...top.querySelectorAll('.tm-card[data-preview]')].forEach(c => dropCard(c.dataset.k)); };
  // show the due period cards, take away the ones that are no longer due
  function syncCards() {
    if (top) [...top.querySelectorAll('.tm-card[data-pt]')].forEach(c => { if (Date.now() - +c.dataset.pt > 10000) dropCard(c.dataset.k); });
    const want = due();
    if (top) [...top.querySelectorAll('.tm-card')].forEach(c => { const k = c.dataset.k; if (ORDER.includes(k) && !want.includes(k) && !c.dataset.preview) dropCard(k); });
    want.forEach(t => addCard(t, periodHTML(t)));
  }
  const hideStack = on => { if (top) top.classList.toggle('off', on); };
  // the site's own menus and dialogs come first: the cards step aside while one is open
  const covered = () => document.documentElement.classList.contains('plmodal') || !!document.querySelector('#app [aria-expanded="true"], #app [role="dialog"], body > [role="dialog"]:not(.tm-pan), #app .modal, body > .modal');
  const vis = () => hideStack(!!panel || covered() || (signedIn() && busy()));

  /* a short Prophetic dua, or on Friday the salawat, when the student comes in or leaves a lesson */
  function banner() {
    load(); rollDay();
    if (paused() || !signedIn() || busy() || panel) return;
    const fri = isFriday();
    if (fri ? !st.types.friday : !st.types.dua) return;
    if (Date.now() - (st.lastBanner || 0) < BANNER_GAP || cardOf('dua') || cardOf('fri')) return;
    data().then(() => {
      if (busy() || panel || !signedIn()) return;
      st.lastBanner = Date.now();
      if (fri) { showFriday(); save(); return; }
      const u = D.duas[(st.duaI || 0) % D.duas.length]; st.duaI = ((st.duaI || 0) + 1) % D.duas.length; save();
      showDua(u);
    }).catch(() => {});
  }
  function showDua(u, preview) {
    const c = addCard('dua', `<b>دعاء من السنة 🤍</b><p class="tm-du">${esc(u.t)}</p>${u.note ? `<span class="tm-cs">${esc(u.note)}</span>` : ''}<span class="tm-cs">${esc(u.src)}</span>`, { cls: 'dua', preview });
    if (c._t) clearTimeout(c._t);
    c._t = setTimeout(() => dropCard('dua'), 30000);              // goes by itself, or with ×
  }
  function showFriday(preview) {
    const f = D.friday;
    addCard('fri', `<b>الصلاة على النبي ﷺ 🤍</b><p class="tm-du">${esc(f.t)}</p><span class="tm-cs">${esc(f.note)}</span>
      <div class="tm-acts" style="margin-top:.5rem"><button type="button" class="tm-pri" data-c="count">اضغط للعدّ</button></div>`, { cls: 'dua', preview });
  }

  /* browser notifications: only when the student turned them on, and only while زبدة is in another tab */
  function notify(t) {
    try {
      const n = new Notification(TYPES[t].title, { body: TYPES[t].msg, tag: 'tm-' + t, silent: true, icon: 'favicon.ico', lang: 'ar', dir: 'rtl' });
      n.onclick = () => { window.focus(); openPanel(TYPES[t].tab, TYPES[t].jump); n.close(); };
      if (!st.notified.includes(t)) { st.notified.push(t); save(); }
    } catch (e) {}
  }
  let wasBusy = null, entered = false;
  function tick() {
    load(); rollDay(); paintButton();
    const ok = signedIn(), b = busy();
    if (document.hidden) {
      if (ok && st.notif && 'Notification' in window && Notification.permission === 'granted' && !b) due().filter(t => !st.notified.includes(t)).slice(0, 1).forEach(notify);
      return;
    }
    if (!ok) { if (top && !demo) top.remove(); else vis(); wasBusy = null; entered = false; return; }
    vis();
    if (!b) syncCards();
    // coming into the platform, or out of a lesson, quiz, exam or focus timer
    if (!b && (!entered || wasBusy)) { entered = true; setTimeout(banner, 900); }
    wasBusy = b;
  }
  /* ---------- the panel ---------- */
  let panel = null, back = null, tab = '', reader = false, prevFocus = null;
  // Fajr to Dhuhr morning, Dhuhr to Asr dhikr and duas, Asr to Isha evening, Isha to Fajr night
  function nowTab(now = Date.now()) { const T = dayTimes(now); return now < T.fajr || now >= T.isha ? 'night' : now < T.dhuhr ? 'morning' : now < T.asr ? 'tasbih' : 'evening'; }
  const TABS = [['now', 'الآن'], ['morning', 'الصباح'], ['evening', 'المساء'], ['night', 'الليل'], ['tasbih', 'المسبحة']];
  function openPanel(which, jump) {
    load(); hideStack(true);
    if (!panel) {
      prevFocus = document.activeElement;
      back = document.createElement('div'); back.className = 'tm-back'; back.addEventListener('click', closePanel);
      panel = document.createElement('aside'); panel.className = 'tm-pan'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', NAME); panel.dir = 'rtl'; panel.lang = 'ar';
      panel.addEventListener('click', onPanelClick); panel.addEventListener('change', onPanelChange);
      document.body.appendChild(back); document.body.appendChild(panel);
      requestAnimationFrame(() => requestAnimationFrame(() => { back && back.classList.add('on'); panel && panel.classList.add('on'); }));
      document.addEventListener('keydown', onKey);
    }
    tab = which || 'now'; reader = false;
    panel.innerHTML = headHTML() + '<div class="tm-bd"><p class="tm-empty">لحظة…</p></div>';
    data().then(() => {
      markSections(); render(); if (!panel) return;
      const j = jump && panel.querySelector(`.tm-it[data-id="${jump}"]`);
      if (j) { j.scrollIntoView({ block: 'center' }); j.style.borderColor = 'var(--accent)'; }
      const f = panel.querySelector('.tm-tabs .on'); if (f) f.focus({ preventScroll: true });
    })
      .catch(() => { if (panel) panel.querySelector('.tm-bd').innerHTML = '<p class="tm-empty">تعذّر تحميل الأذكار. تأكد من الاتصال وحاول مرة ثانية.</p>'; });
  }
  function closePanel() {
    if (!panel) return;
    const p = panel, b = back; panel = null; back = null;
    p.classList.remove('on'); b.classList.remove('on'); setTimeout(() => { p.remove(); b.remove(); }, 320);
    document.removeEventListener('keydown', onKey);
    if (prevFocus && prevFocus.focus) try { prevFocus.focus({ preventScroll: true }); } catch (e) {}
    setTimeout(tick, 350);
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
    const lbl = isFriday() ? 'يوم الجمعة: أكثِر من الصلاة على النبي ﷺ' : { morning: 'وقت أذكار الصباح', tasbih: 'وقت ذكر ودعاء', evening: 'وقت أذكار المساء', night: 'وقت الوتر وسورة الملك' }[nowTab()];
    return `<div class="tm-hd"><span class="tm-ic">${ICON}</span><div><h2>${NAME} 🤍<small>${lbl}</small></h2></div><span class="tm-sp"></span>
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
    const fri = tab === 'now' && isFriday() ? `<article class="tm-it tm-du-it"><header><span class="tm-tt">يوم الجمعة</span></header><p class="tm-tx">${esc(D.friday.t)}</p><p class="tm-note">${esc(D.friday.note)}</p>
      <div class="tm-row"><button type="button" class="tm-tap" data-a="fri">اضغط للعدّ</button><button type="button" class="tm-link" data-a="src" aria-expanded="false">المصدر</button></div><p class="tm-src" hidden>${esc(D.friday.src)}</p></article>` : '';
    if (t === 'tasbih') return fri + (tab === 'now' ? '<p class="tm-lead">لحظة ذكر خفيفة وسط يومك، بدون عدد مطلوب.</p>' : '') + tasbihHTML();
    if (t === 'morning') return `${fri}${tab === 'now' ? '<p class="tm-lead">صباح الخير. هذه أذكار الصباح وسننه، خذ منها ما يتيسر لك 🤍</p>' : ''}
      <h3 class="tm-h3">سنن الصباح</h3>${D.sunanM.map(itemHTML).join('')}<h3 class="tm-h3">أذكار الصباح</h3>${D.morning.map(itemHTML).join('')}${srcFoot()}`;
    if (t === 'evening') return `${fri}${tab === 'now' ? '<p class="tm-lead">مساء الخير. أذكار المساء من حصن المسلم، والعدد بجانب كل ذكر.</p>' : ''}${D.evening.map(itemHTML).join('')}${srcFoot()}`;
    return `${fri}${tab === 'now' ? '<p class="tm-lead">قبل النوم: الوتر وسورة الملك. وإن فاتتك أذكار المساء تجدها في تبويب المساء.</p>' : ''}${D.night.map(itemHTML).join('')}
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
      <h3 class="tm-h3">أدعية من السنة</h3>${D.duas.map(duaHTML).join('')}
      <p class="tm-foot">المسبحة لا تحفظ عددًا مطلوبًا عليك، هي لك متى ما رغبت. الأدعية من الصحيحين وسنن أبي داود كما في <a href="https://sunnah.com/" target="_blank" rel="noopener">sunnah.com</a>.</p>`;
  }
  function duaHTML(u) {
    return `<article class="tm-it tm-du-it"><p class="tm-tx">${esc(u.t)}</p>${u.note ? `<p class="tm-note">${esc(u.note)}</p>` : ''}<p class="tm-src">${esc(u.src)}</p></article>`;
  }
  function settingsHTML() {
    const W = windows(), T = dayTimes(Date.now()), p = place(), on = paused();
    const span = w => `${clock(w[0])} – ${clock(w[1])}`;
    const row = (t, label, sub) => `<label><input type="checkbox" data-s="type" data-t="${t}"${st.types[t] ? ' checked' : ''}><span>${label}<small>${sub}</small></span></label>`;
    const perm = 'Notification' in window ? Notification.permission : 'none';
    const geoOK = 'geolocation' in navigator;
    return `<div class="tm-set">
      <label><input type="checkbox" data-s="on"${st.on ? ' checked' : ''}><span>التذكيرات الهادئة<small>بطاقة صغيرة أعلى الصفحة، بدون صوت، تبقى حتى تضغط ×.</small></span></label>
      <h3 class="tm-h3">أوقات الصلاة في ${esc(p.name)}</h3>
      <label><span>المدينة</span><select data-s="city">${CITIES.map(c => `<option value="${c[0]}"${st.city === c[0] ? ' selected' : ''}>${c[1]}</option>`).join('')}${geoOK ? `<option value="geo"${st.city === 'geo' ? ' selected' : ''}>موقعي الحالي</option>` : ''}</select></label>
      <div class="tm-times">${[['الفجر', T.fajr], ['الشروق', T.sunrise], ['الظهر', T.dhuhr], ['العصر', T.asr], ['المغرب', T.maghrib], ['العشاء', T.isha]].map(([n, v]) => `<div>${n}<b>${clock(v)}</b></div>`).join('')}</div>
      <p class="tm-foot" style="margin-top:0">محسوبة بطريقة أم القرى. قد تختلف دقيقة أو دقيقتين عن تقويم مسجدك.</p>
      <h3 class="tm-h3">الصباح</h3>
      ${row('fajr', 'سنة الفجر وأذكار الصباح وقرآن الفجر', 'من الفجر إلى ٦ صباحًا · ' + span(W.fajr))}
      ${row('duha', 'صلاة الضحى', 'بعد الشروق بربع ساعة إلى قبل الظهر بعشر دقائق · ' + span(W.duha))}
      <h3 class="tm-h3">المساء</h3>
      ${row('evening', 'أذكار المساء', 'من العصر إلى المغرب · ' + span(W.evening))}
      ${row('night', 'الوتر وسورة الملك', 'من العشاء إلى الفجر · ' + span(W.night))}
      <h3 class="tm-h3">خلال اليوم</h3>
      ${row('dua', 'دعاء من السنة', 'عند دخولك المنصة أو خروجك من الشابتر، ويختفي وحده بعد ثوانٍ.')}
      ${row('friday', 'الجمعة: الصلاة على النبي ﷺ', 'يوم الجمعة يكون هذا هو التذكير الوحيد.')}
      <label><input type="checkbox" data-s="quiet"${st.quiet ? ' checked' : ''}><span>وضع الهدوء أثناء المذاكرة<small>لا يظهر شيء وأنت داخل درس أو اختبار أو مؤقّت تركيز.</small></span></label>
      <label><input type="checkbox" data-s="notif"${st.notif && perm === 'granted' ? ' checked' : ''}${perm === 'none' || perm === 'denied' ? ' disabled' : ''}><span>تنبيهات المتصفح<small>${perm === 'denied' ? 'المتصفح يمنعها لهذا الموقع. تقدر تسمح بها من إعدادات المتصفح.' : perm === 'none' ? 'هذا المتصفح لا يدعمها.' : 'اختيارية، وتظهر فقط وزبدة مفتوحة في تبويب آخر. نطلب إذن المتصفح عند تفعيلها.'}</small></span></label>
      <div class="tm-srow"><span>${on && st.on ? 'التذكيرات موقفة مؤقتًا' : 'إيقاف مؤقت'}</span>${on && st.on ? '<button type="button" class="tm-pill pri" data-a="resume">استئناف</button>' : '<button type="button" class="tm-pill" data-a="p1">اليوم</button><button type="button" class="tm-pill" data-a="p7">أسبوع</button>'}</div>
      <label><input type="checkbox" data-s="btn"${st.btn ? ' checked' : ''}><span>زر الهلال في الأعلى<small>لو أخفيته، ترجّعه من قائمة «المزيد».</small></span></label>
      <div class="tm-srow"><span>شكل التذكير</span><button type="button" class="tm-pill pri" data-a="demo">عرض مثال</button></div>
      <div class="tm-srow"><span>تقدّم اليوم</span><button type="button" class="tm-pill" data-a="reset">بدء من جديد</button></div>
      <p class="tm-foot">تُحفظ إعداداتك وتقدّمك على هذا الجهاز لحسابك في زبدة، ويبدأ يوم الأذكار الجديد مع أذان الفجر. الأذكار كلها متاحة لك حتى لو أوقفت التذكيرات.</p></div>`;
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
    if (a === 'p1') { st.pauseUntil = dayTimes(dayStart() + 36 * HOUR).fajr; save(); render(); return; }   // until the next Fajr
    if (a === 'p7') { st.pauseUntil = Date.now() + 7 * 864e5; save(); render(); return; }
    if (a === 'resume') { st.pauseUntil = 0; save(); render(); return; }
    if (a === 'demo') { closePanel(); setTimeout(() => preview(), 400); return; }
    if (a === 'fri') { st.tas.k = 'd:salawat'; st.tas.n = 0; save(); tab = 'tasbih'; render(); return; }
    if (a === 'reset') { st.prog = {}; st.done = {}; st.tas.n = 0; save(); render(); return; }
  }
  function after() { markSections(); save(); render(); }
  function onPanelChange(e) {
    const el = e.target, k = el.dataset.s; if (!k) return;
    if (k === 'on' || k === 'quiet' || k === 'btn') { st[k] = el.checked; save(); if (k === 'btn') paintButton(); return; }
    if (k === 'type') { st.types[el.dataset.t] = el.checked; save(); return; }
    if (k === 'city') {
      if (el.value !== 'geo') { st.city = el.value; save(); render(); return; }
      navigator.geolocation.getCurrentPosition(p => {
        st.geo = { lat: Math.round(p.coords.latitude * 100) / 100, lng: Math.round(p.coords.longitude * 100) / 100 }; st.city = 'geo'; save(); render();
      }, () => { el.value = st.city === 'geo' ? 'geo' : st.city; }, { maximumAge: 864e5, timeout: 15000 });
      return;
    }
    if (k === 'notif') {
      if (!el.checked) { st.notif = false; save(); return; }
      if (!('Notification' in window)) { el.checked = false; return; }
      Notification.requestPermission().then(p => { st.notif = p === 'granted'; save(); render(); }).catch(() => { el.checked = false; });
    }
  }
  // a look at every card, kept apart from the student's real day
  function preview() {
    data().then(() => {
      const t = stack(); t.classList.remove('off');
      ORDER.forEach(k => { dropCard(k, true); const c = addCard(k, periodHTML(k).replace('<b>', '<b><span class="tm-cs">مثال · </span>'), { preview: true }); c.dataset.pt = Date.now(); });
      showDua(D.duas[0], true);
      // an example is only a look: the sample cards go by themselves, so only the real ones stay
      setTimeout(() => { dropPreview(); setTimeout(tick, 450); }, 10000);
    }).catch(() => {});
  }

  /* ---------- start ---------- */
  function start() {
    injectCSS(); load();
    let qp = ''; try { qp = new URLSearchParams(location.search).get('tm') || ''; } catch (e) {}
    demo = qp === 'demo' || qp === 'fri';
    const app = document.getElementById('app');
    let q = false, tq = 0;
    const kick = () => {
      if (q) return; q = true;
      requestAnimationFrame(() => { q = false; paintButton(); paintMenu(); if (top) vis(); });
      clearTimeout(tq); tq = setTimeout(tick, 400);          // leaving a lesson re-renders #app: look again soon after
    };
    if (app) new MutationObserver(kick).observe(app, { childList: true, subtree: true });
    kick();
    setTimeout(tick, 3000);                 // never on top of the first paint
    setInterval(tick, 30000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(tick, 1500); });
    addEventListener('resize', () => { if (top) stack(); });
    // a site menu or dialog can open without touching #app's children: look again after every tap and key
    const later = () => setTimeout(() => { if (top) vis(); }, 60);
    document.addEventListener('click', later, true); document.addEventListener('keyup', later, true);
    addEventListener('scroll', () => { if (top && top.children.length) stack(); }, { passive: true });
    window.addEventListener('storage', e => { if (e.key === stKey) { st = null; load(); paintButton(); } });
    if (demo) setTimeout(preview, 1500);    // ?tm=demo shows every card and the bar button, for a look
    if (qp === 'fri') setTimeout(() => data().then(() => showFriday(true)), 1500);
    if (qp === 'open') setTimeout(() => openPanel(), 1500);
    window.Tumaenina = { open: openPanel, demo: preview, times: () => dayTimes(Date.now()), windows };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
