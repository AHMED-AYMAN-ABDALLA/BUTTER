/* «الوظائف» · a tiny Firebase client over REST (Authentication + Realtime Database). No SDK, no secret in the page:
   the Web API key is public by design and is read from study/siteFlags/jobs/apiKey, which the admin sets. */
(function (G) {
  'use strict';
  const DB = 'https://footba-2993c-default-rtdb.firebaseio.com';
  const ID = 'https://identitytoolkit.googleapis.com/v1/accounts:';
  const ST = 'https://securetoken.googleapis.com/v1/token';
  /* the project's public Web API key (safe to ship: access is decided by the database rules, not by this key).
     The admin page can also set or replace it at study/siteFlags/jobs/apiKey without a new upload. */
  const KEY0 = 'AIzaSyBwkif7Na1hKj5AZDUFdDs9oxpAHla1NeQ';
  let KEY = KEY0;
  const store = (remember) => remember ? localStorage : sessionStorage;
  const enc = p => p.split('/').map(encodeURIComponent).join('/');

  async function flags() {
    try { const r = await fetch(`${DB}/study/siteFlags/jobs.json`, { cache: 'no-store' }); const j = r.ok ? await r.json() : null; if (j && typeof j.apiKey === 'string' && j.apiKey) KEY = j.apiKey; return j || {}; }
    catch (e) { return {}; }
  }
  async function idt(path, body) {
    if (!KEY) throw new Error('nokey');
    const r = await fetch(`${ID}${path}?key=${encodeURIComponent(KEY)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error((j.error && j.error.message) || 'auth'); e.code = (j.error && j.error.message) || ''; throw e; }
    return j;
  }
  /* one session per role: «a» = applicant (anonymous), «o» = organization (username + password) */
  const SK = { a: 'zj-sess-a', o: 'zj-sess-o' };
  function get(role) { for (const s of [localStorage, sessionStorage]) { try { const v = JSON.parse(s.getItem(SK[role]) || 'null'); if (v && v.rt) return v; } catch (e) {} } return null; }
  function put(role, v) { const s = store(v.remember !== false); try { (s === localStorage ? sessionStorage : localStorage).removeItem(SK[role]); s.setItem(SK[role], JSON.stringify(v)); } catch (e) {} }
  function drop(role) { try { localStorage.removeItem(SK[role]); sessionStorage.removeItem(SK[role]); } catch (e) {} }
  function fromAuth(j, extra) { return Object.assign({ uid: j.localId || j.user_id, it: j.idToken || j.id_token, rt: j.refreshToken || j.refresh_token, exp: Date.now() + (+(j.expiresIn || j.expires_in || 3600) - 120) * 1000 }, extra || {}); }
  async function token(role) {
    const s = get(role); if (!s) return null;
    if (Date.now() < s.exp) return s;
    const r = await fetch(`${ST}?key=${encodeURIComponent(KEY)}`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(s.rt) });
    if (!r.ok) { drop(role); return null; }
    const n = fromAuth(await r.json(), { remember: s.remember, sid: s.sid, org: s.org, user: s.user }); put(role, n); return n;
  }
  async function anon() { let s = await token('a'); if (s) return s; const j = await idt('signUp', { returnSecureToken: true }); s = fromAuth(j, { remember: true }); put('a', s); return s; }
  async function login(email, password, remember) { const j = await idt('signInWithPassword', { email, password, returnSecureToken: true }); const s = fromAuth(j, { remember: !!remember }); put('o', s); return s; }
  async function loginAs(role, email, password, remember) { const j = await idt('signInWithPassword', { email, password, returnSecureToken: true }); const s = fromAuth(j, { remember: !!remember }); put(role, s); return s; }
  async function link(email, password) { const s = await anon(); const j = await idt('update', { idToken: s.it, email, password, returnSecureToken: true }); const n = fromAuth(j, { remember: true }); put('a', n); return n; }
  async function setPassword(role, password) { const s = await token(role); const j = await idt('update', { idToken: s.it, password, returnSecureToken: true }); const n = fromAuth(j, { remember: s.remember, sid: s.sid, org: s.org, user: s.user }); put(role, n); return n; }
  function patchSess(role, extra) { const s = get(role); if (s) put(role, Object.assign(s, extra)); }

  async function req(method, path, role, body, q) {
    const s = role ? await token(role) : null;
    const qs = new URLSearchParams(q || {}); if (s) qs.set('auth', s.it);
    const r = await fetch(`${DB}/${enc(path)}.json${qs.toString() ? '?' + qs : ''}`, { method, cache: 'no-store', headers: body !== undefined ? { 'Content-Type': 'application/json' } : {}, body: body !== undefined ? JSON.stringify(body) : undefined });
    if (r.status === 401 || r.status === 403) { const e = new Error('denied'); e.code = 'denied'; throw e; }
    if (!r.ok) throw new Error('db ' + r.status);
    return r.json();
  }
  const NOW = { '.sv': 'timestamp' };
  G.ZFB = { DB, flags, anon, login, loginAs, link, logout: drop, token, get, setPassword, patchSess, NOW,
    read: (p, role, q) => req('GET', p, role, undefined, q), put: (p, v, role) => req('PUT', p, role, v),
    patch: (p, v, role) => req('PATCH', p, role, v), push: (p, v, role) => req('POST', p, role, v), del: (p, role) => req('DELETE', p, role),
    key: () => KEY };
})(window);
