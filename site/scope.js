/* زبدة · «تحديد الاختبار» (exam scope)
   One store for every course on the platform. The student picks the chapters, lessons, chapter tests and
   models that are in their exam; everything else is hidden from them in that course only.
   - Saved on this device under 'study-scope-v1' as {courseId: {off: [ids not in the exam], t}}.
     Storing what is OFF keeps new lessons visible if a course grows later.
   - Backed up in the student's own plan backup (study/plans/{uid}, field d.scope), next to the study plan:
     no new database path and no new rules. Only the student's own 22-character id is used.
   - Ids are the platform's own: lesson ids are the study-plan unit ids (course:chapter:lesson) and chapter ids
     are the plan chapter keys, so the plan, its practice and its mocks read the same selection. */
(() => {
  'use strict';
  const KEY = 'study-scope-v1', DB = 'https://footba-2993c-default-rtdb.firebaseio.com/study';
  const ID_OK = s => typeof s === 'string' && s.length > 0 && s.length <= 160;
  const load = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const clean = o => {
    const out = {};
    if (!o || typeof o !== 'object' || Array.isArray(o)) return out;
    Object.keys(o).slice(0, 300).forEach(cid => {
      const e = o[cid];
      if (!/^[A-Za-z0-9_-]{1,40}$/.test(cid) || !e || !Array.isArray(e.off)) return;
      const off = [...new Set(e.off.filter(ID_OK))].slice(0, 3000);
      if (off.length) out[cid] = { off, t: +e.t || Date.now() };
    });
    return out;
  };
  let D = clean(load(KEY));
  const sets = {};
  const offSet = cid => { if (!D[cid]) return null; return sets[cid] || (sets[cid] = new Set(D[cid].off)); };
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); return true; } catch (e) { return false; } };
  const emit = cid => { try { window.dispatchEvent(new CustomEvent('zscope', { detail: { cid } })); } catch (e) {} };
  const uid = () => { const u = load('study-user-v1'); return u && typeof u.id === 'string' && /^[A-Za-z0-9_-]{22}$/.test(u.id) ? u.id : ''; };

  /* ---------- reading ---------- */
  const active = cid => !!D[cid];
  // an item is in the exam unless it, or its chapter, was taken out
  function on(cid, id, ch) { const s = offSet(cid); return !s || (!s.has(id) && !(ch && s.has(ch))); }

  /* ---------- writing ---------- */
  // ids: every id the editor showed for this course; off: the ones left unticked. Ids the editor did not show keep their state.
  function put(cid, ids, off) {
    const shown = new Set(ids), keep = (D[cid] ? D[cid].off : []).filter(x => !shown.has(x));
    const next = [...new Set(keep.concat(off))];
    delete sets[cid];
    if (next.length) D[cid] = { off: next, t: Date.now() }; else delete D[cid];
  }
  function commit(cids) { const ok = persist(); cids.forEach(emit); backupSoon(); return ok; }
  function clear(cid) { delete D[cid]; delete sets[cid]; return commit([cid]); }
  // bring a whole chapter back (used when the study plan picks a chapter the exam scope had taken out)
  function revive(cid, ch, ids) {
    if (!D[cid]) return false;
    const drop = new Set([ch].concat(ids || []));
    const next = D[cid].off.filter(x => !drop.has(x));
    if (next.length === D[cid].off.length) return false;
    delete sets[cid]; if (next.length) D[cid] = { off: next, t: Date.now() }; else delete D[cid];
    return commit([cid]);
  }

  /* ---------- backup in the student's plan copy ---------- */
  let bt = null;
  const backupSoon = () => { clearTimeout(bt); bt = setTimeout(backup, 2500); };
  async function backup() {
    // the platform page backs up through the study plan when a plan exists (one copy, one writer)
    try { if (typeof ZScope.hook === 'function' && ZScope.hook()) return; } catch (e) {}
    const id = uid(); if (!id) return;
    try {
      let plan = load('study-plan-v1'), ev = load('study-evidence-v1');
      if (!plan) {   // no plan on this device: keep the plan already in the backup, never overwrite it
        const r = await fetch(`${DB}/plans/${id}.json`, { cache: 'no-store' });
        if (!r.ok) return;
        const o = await r.json();
        if (o && typeof o.d === 'string') { try { const d = JSON.parse(o.d); plan = d.plan || null; ev = d.ev || ev; } catch (e) { return; } }
      }
      const body = JSON.stringify({ d: JSON.stringify({ plan: plan || null, ev: ev || {}, scope: D }), t: { '.sv': 'timestamp' } });
      if (body.length > 270000) return;
      await fetch(`${DB}/plans/${id}.json`, { method: 'PUT', body });
    } catch (e) {}
  }
  // a new device: bring the selection back from the backup once, only if this device has none
  async function restore() {
    const id = uid(); if (!id || Object.keys(D).length) return;
    try { if (sessionStorage.getItem('zscope-r') === id) return; sessionStorage.setItem('zscope-r', id); } catch (e) {}
    try {
      const r = await fetch(`${DB}/plans/${id}.json`, { cache: 'no-store' }); if (!r.ok) return;
      const o = await r.json(); if (!o || typeof o.d !== 'string') return;
      const d = JSON.parse(o.d), s = clean(d && d.scope);
      if (!Object.keys(s).length || Object.keys(D).length) return;
      D = s; Object.keys(sets).forEach(k => delete sets[k]); persist(); Object.keys(D).forEach(emit);
    } catch (e) {}
  }

  /* ---------- the editor ---------- */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const CSS = `
.zs-ov{position:fixed;inset:0;z-index:2000;background:rgba(10,14,25,.45);display:flex;align-items:flex-end;justify-content:center;animation:zsf .18s ease}
@media(min-width:720px){.zs-ov{align-items:center}}
@keyframes zsf{from{opacity:0}}@keyframes zsu{from{transform:translateY(24px);opacity:.6}}
.zs-sheet{background:var(--surface,var(--bg,#fff));color:var(--ink,#16202f);width:100%;max-width:640px;max-height:92vh;display:flex;flex-direction:column;border-radius:20px 20px 0 0;box-shadow:0 -10px 40px rgba(0,0,0,.22);animation:zsu .22s ease;font:inherit;text-align:start}
@media(min-width:720px){.zs-sheet{border-radius:20px;max-height:86vh}}
.zs-hd{display:flex;align-items:flex-start;gap:.8rem;padding:1.1rem 1.2rem .4rem}
.zs-hd>div{flex:1;min-width:0}
.zs-k{margin:0;color:var(--muted,#667);font-size:.8rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.zs-hd h2{margin:.15rem 0 0;font-size:1.25rem;line-height:1.3}
.zs-x{border:0;background:var(--accent-soft,#eef);color:var(--ink,#123);width:2.2rem;height:2.2rem;border-radius:50%;font-size:1rem;cursor:pointer;flex:none}
.zs-lead{margin:0 1.2rem .7rem;color:var(--muted,#667);font-size:.88rem;line-height:1.6}
.zs-quick{display:flex;gap:.5rem;padding:0 1.2rem .7rem;flex-wrap:wrap}
.zs-pill{border:1px solid var(--line,#dde);background:transparent;color:var(--ink,#123);border-radius:999px;padding:.38rem .85rem;font:inherit;font-size:.82rem;cursor:pointer}
.zs-pill:hover{border-color:var(--accent,#36c)}
.zs-body{overflow:auto;padding:0 1.2rem .6rem;flex:1;overscroll-behavior:contain}
.zs-sec h3{font-size:.8rem;letter-spacing:.02em;color:var(--muted,#667);margin:.8rem 0 .45rem;font-weight:700}
.zs-ch{border:1px solid var(--line,#dde);border-radius:14px;margin-bottom:.5rem;overflow:hidden;transition:border-color .15s,background .15s}
.zs-ch.on{border-color:var(--accent,#36c);background:var(--accent-soft,#eef3ff)}
.zs-ch.part{border-color:var(--accent,#36c);border-style:dashed}
.zs-ch.off{opacity:.62}
.zs-chh{display:flex;align-items:center;gap:.4rem;padding:.25rem .3rem .25rem .6rem}
.zs-row{display:flex;align-items:center;gap:.65rem;flex:1;min-width:0;padding:.55rem .3rem;cursor:pointer;line-height:1.45}
.zs-row input{width:1.15rem;height:1.15rem;accent-color:var(--accent,#36c);flex:none;margin:0;cursor:pointer}
.zs-row .zs-t{flex:1;min-width:0}
.zs-row b{font-weight:700}
.zs-row small{display:block;color:var(--muted,#667);font-size:.78rem}
.zs-cnt{font-size:.76rem;color:var(--muted,#667);white-space:nowrap;font-variant-numeric:tabular-nums}
.zs-exp{border:0;background:transparent;color:var(--muted,#667);width:2.2rem;height:2.2rem;border-radius:10px;cursor:pointer;font-size:.95rem;flex:none;transition:transform .15s}
.zs-exp[aria-expanded="true"]{transform:rotate(180deg)}
.zs-ls{list-style:none;margin:0;padding:0 .6rem .45rem;border-top:1px solid var(--line,#dde)}
.zs-ls li{border-radius:10px}
.zs-ls li.off .zs-t{color:var(--muted,#667);text-decoration:line-through;text-decoration-color:rgba(127,127,127,.5)}
.zs-tag{display:inline-block;font-size:.7rem;border-radius:6px;padding:.05rem .4rem;margin-inline-start:.35rem;background:var(--accent-soft,#eef);color:var(--accent,#36c);vertical-align:middle}
.zs-ft{border-top:1px solid var(--line,#dde);padding:.75rem 1.2rem calc(.85rem + env(safe-area-inset-bottom));background:inherit;border-radius:0 0 20px 20px}
.zs-sum{margin:0 0 .55rem;font-size:.84rem;color:var(--muted,#667)}
.zs-sum b{color:var(--ink,#123)}
.zs-err{margin:0 0 .5rem;color:var(--bad,#c0392b);font-size:.84rem;font-weight:700}
.zs-err:empty{display:none}
.zs-btns{display:flex;gap:.55rem;flex-wrap:wrap}
.zs-save{flex:1;min-width:10rem;border:0;border-radius:12px;padding:.8rem 1rem;background:var(--accent,#36c);color:var(--on-accent,#fff);font:inherit;font-weight:800;font-size:.98rem;cursor:pointer}
.zs-save:active{transform:scale(.99)}
.zs-clr{border:1px solid var(--line,#dde);background:transparent;color:var(--ink,#123);border-radius:12px;padding:.8rem 1rem;font:inherit;font-size:.88rem;cursor:pointer}
.zs-toast{position:fixed;left:50%;bottom:calc(1.2rem + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:2100;background:var(--ink,#16202f);color:var(--bg,#fff);padding:.75rem 1.1rem;border-radius:14px;box-shadow:0 8px 30px rgba(0,0,0,.25);font-size:.9rem;max-width:calc(100vw - 2rem);animation:zsu .2s ease;line-height:1.5}
.zs-btn{display:inline-flex;align-items:center;gap:.35rem;border:1px solid var(--accent,#36c);color:var(--accent,#36c);background:transparent;border-radius:999px;padding:.32rem .8rem;font:inherit;font-size:.82rem;font-weight:700;cursor:pointer;white-space:nowrap}
.zs-btn.set{background:var(--accent,#36c);color:var(--on-accent,#fff)}
.zs-wrap{margin:.5rem 0 .9rem}
.hero .zs-wrap{margin:.8rem 0 0}.hero .zs-btn{border-color:rgba(255,255,255,.75);color:#fff}
.hero .zs-ban{background:rgba(255,255,255,.14);border-color:rgba(255,255,255,.55);color:#fff;margin:.8rem 0 0}.hero .zs-ban button{background:#fff;color:var(--accent,#36c)}
#extscope{flex:none;font-size:.78rem;padding:.28rem .65rem}
.zs-ban{display:flex;align-items:center;gap:.6rem;flex-wrap:wrap;margin:.6rem 0;padding:.6rem .85rem;border-radius:12px;background:var(--accent-soft,#eef3ff);border:1px dashed var(--accent,#36c);font-size:.86rem;line-height:1.5}
.zs-ban span{flex:1;min-width:12rem}
.zs-ban button{border:0;background:var(--accent,#36c);color:var(--on-accent,#fff);border-radius:999px;padding:.3rem .8rem;font:inherit;font-size:.8rem;font-weight:700;cursor:pointer}
`;
  function style(doc) {
    if (doc.getElementById('zs-css')) return;
    const s = doc.createElement('style'); s.id = 'zs-css'; s.textContent = CSS; (doc.head || doc.documentElement).appendChild(s);
  }
  function toast(msg, doc) {
    doc = doc || document; style(doc);
    const old = doc.querySelector('.zs-toast'); if (old) old.remove();
    const t = doc.createElement('div'); t.className = 'zs-toast'; t.setAttribute('role', 'status'); t.dir = 'auto'; t.textContent = msg;
    doc.body.appendChild(t); setTimeout(() => t.remove(), 3600);
  }

  /* counts of what is in the exam, for buttons and banners */
  function count(tree) {
    let ls = 0, lsOn = 0, chOn = 0, ts = 0, tsOn = 0, ms = 0, msOn = 0;
    tree.chapters.forEach(c => {
      const cc = c.course || tree.cid;
      const l = c.lessons.filter(x => on(cc, x.id, c.id)).length, t = (c.tests || []).filter(x => on(cc, x.id, c.id)).length;
      ls += c.lessons.length; lsOn += l; ts += (c.tests || []).length; tsOn += t; if (l + t) chOn++;
    });
    (tree.models || []).forEach(g => g.items.forEach(x => { ms++; if (on(x.course || tree.cid, x.id)) msOn++; }));
    return { ch: tree.chapters.length, chOn, ls, lsOn, ts, tsOn, ms, msOn };
  }
  const anyActive = tree => [tree.cid].concat(tree.chapters.map(c => c.course || tree.cid)).some(active);

  /* opts: {cid, name, en, tree:{cid, chapters:[{id, course?, label, title, lessons:[{id,title}], tests:[{id,title}]}], models:[{group, items:[{id,title,course?}]}]}, onSaved, doc} */
  function open(opts) {
    const doc = opts.doc || document, en = !!opts.en, T = (a, e) => en ? e : a, tree = opts.tree;
    if (!tree || !tree.chapters || !tree.chapters.length) { toast(T('ما قدرنا نقرأ محتوى المادة. حدّث الصفحة وجرّب مرة ثانية.', 'Could not read the course contents. Reload and try again.'), doc); return; }
    style(doc);
    const prev = doc.querySelector('.zs-ov'); if (prev) prev.remove();
    const cidOf = (x, c) => x.course || (c && c.course) || tree.cid;
    const state = new Map();   // id -> {course, on, ch}
    tree.chapters.forEach(c => {
      c.lessons.concat(c.tests || []).forEach(x => state.set(x.id, { course: cidOf(x, c), on: on(cidOf(x, c), x.id, c.id), ch: c.id }));
    });
    (tree.models || []).forEach(g => g.items.forEach(x => state.set(x.id, { course: cidOf(x), on: on(cidOf(x), x.id) })));
    const had = anyActive(tree);
    const ov = doc.createElement('div'); ov.className = 'zs-ov'; ov.dir = en ? 'ltr' : 'rtl'; ov.lang = en ? 'en' : 'ar';
    const row = (x, kind) => `<li class="${state.get(x.id).on ? 'on' : 'off'}"><label class="zs-row"><input type="checkbox" data-it="${esc(x.id)}"${state.get(x.id).on ? ' checked' : ''}><span class="zs-t">${esc(x.title)}${kind ? `<span class="zs-tag">${kind}</span>` : ''}</span></label></li>`;
    ov.innerHTML = `<div class="zs-sheet" role="dialog" aria-modal="true" aria-labelledby="zs-h">
      <div class="zs-hd"><div><p class="zs-k">${esc(opts.name || '')}</p><h2 id="zs-h">🎯 ${T('تحديد الاختبار', 'Exam scope')}</h2></div><button type="button" class="zs-x" data-zs="x" aria-label="${T('إغلاق', 'Close')}">✕</button></div>
      <p class="zs-lead">${T('علّم على الشابترات والدروس والنماذج اللي داخلة في اختبارك. بعد الحفظ نخفي عنك الباقي في الشرح والمراجعة والاختبارات والتدريب، وتقدر تعدّله أو تلغيه بأي وقت.', 'Tick the chapters, lessons and models in your exam. After saving, everything else is hidden from you in lessons, review, tests and practice. You can change or remove it any time.')}</p>
      <div class="zs-quick"><button type="button" class="zs-pill" data-zs="all">✓ ${T('تحديد الكل', 'Select all')}</button><button type="button" class="zs-pill" data-zs="none">${T('إلغاء الكل', 'Clear all')}</button><button type="button" class="zs-pill" data-zs="open">${T('افتح الدروس', 'Show lessons')}</button></div>
      <div class="zs-body">
        <section class="zs-sec"><h3>${T('الشابترات والدروس', 'Chapters and lessons')}</h3>
        ${tree.chapters.map((c, i) => `<div class="zs-ch" data-ci="${i}"><div class="zs-chh"><label class="zs-row"><input type="checkbox" data-ch="${i}"><span class="zs-t"><b>${esc(c.label)}</b><small>${esc(c.title)}</small></span></label><span class="zs-cnt" data-cnt="${i}"></span><button type="button" class="zs-exp" data-exp="${i}" aria-expanded="false" aria-label="${T('الدروس', 'Lessons')}">▾</button></div>
          <ul class="zs-ls" data-ls="${i}" hidden>${c.lessons.map(x => row(x)).join('')}${(c.tests || []).map(x => row(x, T('اختبار', 'Test'))).join('')}</ul></div>`).join('')}
        </section>
        ${(tree.models || []).filter(g => g.items.length).length ? `<section class="zs-sec"><h3>${T('نماذج الاختبارات', 'Exam models')}</h3>
          ${tree.models.filter(g => g.items.length).map(g => `<div class="zs-ch on"><div class="zs-chh"><span class="zs-row" style="cursor:default"><span class="zs-t"><b>${esc(g.group)}</b></span></span></div><ul class="zs-ls">${g.items.map(x => row(x)).join('')}</ul></div>`).join('')}</section>` : ''}
      </div>
      <div class="zs-ft"><p class="zs-sum" aria-live="polite"></p><p class="zs-err" role="alert"></p>
        <div class="zs-btns"><button type="button" class="zs-save" data-zs="save">${T('حفظ التحديد', 'Save selection')}</button>${had ? `<button type="button" class="zs-clr" data-zs="reset">${T('إلغاء التحديد', 'Remove scope')}</button>` : ''}</div></div></div>`;
    doc.body.appendChild(ov);
    const $ = s => ov.querySelector(s), $$ = s => [...ov.querySelectorAll(s)];
    const chItems = i => { const c = tree.chapters[i]; return c.lessons.concat(c.tests || []); };
    function paint() {
      tree.chapters.forEach((c, i) => {
        const it = chItems(i), n = it.filter(x => state.get(x.id).on).length, box = $(`[data-ch="${i}"]`), card = $(`.zs-ch[data-ci="${i}"]`);
        box.checked = n === it.length && n > 0; box.indeterminate = n > 0 && n < it.length;
        card.classList.toggle('on', n === it.length && n > 0); card.classList.toggle('part', n > 0 && n < it.length); card.classList.toggle('off', n === 0);
        const nl = c.lessons.filter(x => state.get(x.id).on).length;
        $(`[data-cnt="${i}"]`).textContent = n === 0 ? T('غير محدد', 'Not in exam') : T(`${nl}/${c.lessons.length} درس`, `${nl}/${c.lessons.length} lessons`);
      });
      $$('[data-it]').forEach(b => { const on1 = state.get(b.dataset.it).on; b.checked = on1; b.closest('li').className = on1 ? 'on' : 'off'; });
      let chOn = 0, lsOn = 0, ls = 0, mOn = 0, m = 0;
      tree.chapters.forEach((c, i) => { if (chItems(i).some(x => state.get(x.id).on)) chOn++; ls += c.lessons.length; lsOn += c.lessons.filter(x => state.get(x.id).on).length; });
      (tree.models || []).forEach(g => g.items.forEach(x => { m++; if (state.get(x.id).on) mOn++; }));
      $('.zs-sum').innerHTML = T(`المحدد: <b>${chOn}</b> من ${tree.chapters.length} شابتر · <b>${lsOn}</b> من ${ls} درس${m ? ` · <b>${mOn}</b> من ${m} نموذج` : ''}`,
        `Selected: <b>${chOn}</b> of ${tree.chapters.length} chapters · <b>${lsOn}</b> of ${ls} lessons${m ? ` · <b>${mOn}</b> of ${m} models` : ''}`);
      $('.zs-err').textContent = '';
    }
    paint();
    const close = () => { ov.remove(); doc.removeEventListener('keydown', onKey, true); if (opts.focus) try { opts.focus.focus(); } catch (e) {} };
    const onKey = e => { if (e.key === 'Escape') { e.preventDefault(); close(); } };
    doc.addEventListener('keydown', onKey, true);
    ov.addEventListener('click', e => { if (e.target === ov) close(); });
    ov.addEventListener('change', e => {
      const t = e.target;
      if (t.dataset.it) { state.get(t.dataset.it).on = t.checked; paint(); }
      else if (t.dataset.ch !== undefined) { const v = t.checked; chItems(+t.dataset.ch).forEach(x => state.get(x.id).on = v); paint(); }
    });
    ov.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || !ov.contains(b)) return;
      if (b.dataset.exp !== undefined) { const ul = $(`[data-ls="${b.dataset.exp}"]`); ul.hidden = !ul.hidden; b.setAttribute('aria-expanded', !ul.hidden); return; }
      const k = b.dataset.zs;
      if (k === 'x') close();
      else if (k === 'all' || k === 'none') { state.forEach(v => v.on = k === 'all'); paint(); }
      else if (k === 'open') { const any = $$('[data-ls]').some(u => u.hidden); $$('[data-ls]').forEach(u => u.hidden = !any); $$('[data-exp]').forEach(x => x.setAttribute('aria-expanded', any)); }
      else if (k === 'reset') {
        const cids = [...new Set([...state.values()].map(v => v.course))];
        cids.forEach(c => { delete D[c]; delete sets[c]; });
        const ok = commit(cids); close();
        toast(ok ? T('تم إلغاء تحديد الاختبار. ترجع لك المادة كاملة.', 'Exam scope removed. The whole course is back.') : T('ما قدرنا نحفظ في جهازك. تأكد إن التخزين مسموح.', 'Could not save on this device.'), doc);
        if (opts.onSaved) opts.onSaved(false);
      } else if (k === 'save') {
        const lessonsOn = tree.chapters.some(c => c.lessons.some(x => state.get(x.id).on));
        const anyOn = [...state.values()].some(v => v.on);
        if (!anyOn || !lessonsOn) { $('.zs-err').textContent = T('اختر درس واحد على الأقل داخل اختبارك.', 'Pick at least one lesson in your exam.'); return; }
        const by = {};
        state.forEach((v, id) => { (by[v.course] = by[v.course] || { ids: [], off: [] }).ids.push(id); if (!v.on) by[v.course].off.push(id); });
        // a chapter with nothing ticked is out as a whole (so lessons added to it later stay out too)
        tree.chapters.forEach((c, i) => { const cc = cidOf(c); by[cc] = by[cc] || { ids: [], off: [] }; by[cc].ids.push(c.id); if (!chItems(i).some(x => state.get(x.id).on)) by[cc].off.push(c.id); });
        Object.keys(by).forEach(c => put(c, by[c].ids, by[c].off));
        const ok = commit(Object.keys(by)); close();
        const all = [...state.values()].every(v => v.on);
        toast(!ok ? T('ما قدرنا نحفظ في جهازك. تأكد إن التخزين مسموح.', 'Could not save on this device.')
          : all ? T('✓ تم حفظ التحديد: المادة كاملة داخلة في اختبارك.', '✓ Saved: the whole course is in your exam.')
          : T('✓ تم حفظ تحديد الاختبار. يظهر لك الحين المحدد فقط.', '✓ Exam scope saved. Only your selection is shown now.'), doc);
        if (opts.onSaved) opts.onSaved(true);
      }
    });
    setTimeout(() => { const f = $('.zs-save'); if (f) f.focus({ preventScroll: true }); }, 30);
  }

  /* ---------- site switches from the admin page (study/siteFlags, read-only for everyone) ---------- */
  const FK = 'zb-flags-v1';
  /* Fail closed: collections stay hidden unless the admin page has explicitly set hidePast to false and the flag is readable. */
  let FL = (() => { const o = load(FK); return { hidePast: !(o && o.hidePast === false), jobs: !!(o && o.jobs) }; })();
  async function flagsLoad() {
    try {
      const r = await fetch(`${DB}/siteFlags.json`, { cache: 'no-store' });
      const o = r.ok ? await r.json() : null, n = { hidePast: !(o && o.hidePast === false), jobs: !!(o && o.jobs && o.jobs.on === true) };
      if (n.hidePast !== FL.hidePast || n.jobs !== FL.jobs) { FL = n; try { localStorage.setItem(FK, JSON.stringify(FL)); } catch (e) {} try { window.dispatchEvent(new CustomEvent('zflags')); } catch (e) {} }
    } catch (e) {}
  }
  /* Controlled only from the private admin page (it alone can write study/siteFlags). */
  const hidePast = () => FL.hidePast;
  /* «الوظائف» stays hidden until the admin page turns study/siteFlags/jobs/on to true */
  const jobsOn = () => FL.jobs;

  const ZScope = { KEY, hidePast, jobsOn, active, on, put, clear, revive, all: () => D, count, anyActive, open, toast, style, backup, restore, hook: null };
  window.ZScope = ZScope;
  setTimeout(restore, 1500);
  flagsLoad();
})();
