/* emoji -> line icons: every emoji that reaches the page's text is drawn as an SVG icon (before it is painted) */
(() => {
  const P = {"sprout": "<path d=\"M12 21v-9\"/><path d=\"M12 12C12 7.5 9 5 4.5 5 4.5 9.5 7.5 12 12 12z\"/><path d=\"M12 14c0-4 2.6-6.5 7-6.5 0 4-2.6 6.5-7 6.5z\"/>", "party": "<path d=\"M4 20l4.5-12 7.5 7.5z\"/><path d=\"M14 4.5c.6 1 .6 2.2 0 3.2M18.5 9.5c1-.6 2.2-.6 3.2 0M16 3l.5 1.5M20.5 5.5 19 6M19.5 13.5l1 .8\"/><path d=\"M7 14.5l2.5 2.5\"/>", "bolt": "<path d=\"M13 2 4.5 13.5H11L10 22l8.5-11.5H12z\"/>", "cup": "<path d=\"M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z\"/><path d=\"M16 10h1.5a2.5 2.5 0 0 1 0 5H16\"/><path d=\"M8 2.8c-.6.8-.6 1.6 0 2.4M12 2.8c-.6.8-.6 1.6 0 2.4\"/>", "checkc": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"m8 12.3 2.7 2.7L16.2 9.4\"/>", "check": "<path d=\"m5 12.5 4.5 4.5L19 7.5\"/>", "star": "<path d=\"m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z\" fill=\"currentColor\" fill-opacity=\".18\"/>", "moon": "<path d=\"M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a7 7 0 0 0 11 11z\"/>", "sun": "<circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4\"/>", "suncloud": "<path d=\"M9 3v1.5M3.5 9H5M4.9 4.9 6 6M13.1 4.9 12 6\"/><path d=\"M5.6 12.3A4 4 0 1 1 12.6 8\"/><path d=\"M8 20h9a4 4 0 0 0 0-8 5 5 0 0 0-9.6 1.8A3.1 3.1 0 0 0 8 20z\"/>", "gift": "<rect x=\"3.5\" y=\"8\" width=\"17\" height=\"4\" rx=\"1\"/><path d=\"M5 12v8h14v-8M12 8v12\"/><path d=\"M12 8C12 5 10.5 3.5 8.8 3.5a2.2 2.2 0 0 0 0 4.5zM12 8c0-3 1.5-4.5 3.2-4.5a2.2 2.2 0 0 1 0 4.5z\"/>", "grad": "<path d=\"m2 9 10-5 10 5-10 5z\"/><path d=\"M6 11v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5M22 9v5\"/>", "target": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><circle cx=\"12\" cy=\"12\" r=\"5\"/><circle cx=\"12\" cy=\"12\" r=\"1.3\" fill=\"currentColor\"/>", "medal": "<path d=\"M8 2.5 10.5 9M16 2.5 13.5 9M6 2.5h4M14 2.5h4\"/><circle cx=\"12\" cy=\"15\" r=\"6\"/><path d=\"m12 12.2.9 1.8 2 .3-1.5 1.4.4 2L12 16.8l-1.8.9.4-2L9.1 14.3l2-.3z\"/>", "press": "<path d=\"M9 11V5a1.8 1.8 0 0 1 3.6 0v5.5\"/><path d=\"M12.6 10.5v-1a1.8 1.8 0 0 1 3.6 0v1.5M16.2 10.8a1.8 1.8 0 0 1 3.6 0V15a7 7 0 0 1-7 7h-1.2a6 6 0 0 1-4.9-2.5L4 15.8a1.7 1.7 0 0 1 2.6-2.2L9 16\"/>", "crown": "<path d=\"M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z\"/><path d=\"M5.5 16h13\"/>", "chat": "<path d=\"M20.5 12a8 8 0 0 1-11.7 7.1L3.5 20.5l1.4-4.8A8 8 0 1 1 20.5 12z\"/>", "book": "<path d=\"M4 19.5V5a2 2 0 0 1 2-2h14v15H6a2 2 0 0 0-2 2 2 2 0 0 0 2 2h14\"/><path d=\"M8.5 7.5h7\"/>", "books": "<rect x=\"3\" y=\"4\" width=\"5\" height=\"16\" rx=\"1\"/><rect x=\"9\" y=\"4\" width=\"5\" height=\"16\" rx=\"1\"/><path d=\"m15 5.2 3.9-1 3 14.6-3.9 1z\"/><path d=\"M3 8h5M9 8h5\"/>", "note": "<path d=\"M14.5 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8.5z\"/><path d=\"M14.5 3v5.5H20M8 13h8M8 17h5\"/>", "lock": "<rect x=\"4.5\" y=\"10.5\" width=\"15\" height=\"10.5\" rx=\"2\"/><path d=\"M8 10.5V7a4 4 0 0 1 8 0v3.5\"/><path d=\"M12 14.5v2.5\"/>", "radio": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><circle cx=\"12\" cy=\"12\" r=\"4\" fill=\"currentColor\"/>", "flame": "<path d=\"M12 22c4 0 7-2.8 7-7 0-4.5-3.5-7-4.5-11C12 6 10.5 8.5 10.5 11 9 10.5 8 9 8 7.5 6 9.5 5 12 5 15c0 4.2 3 7 7 7z\"/><path d=\"M12 22c-1.7 0-3-1.3-3-3.2 0-2 1.6-3 3-5 1.4 2 3 3 3 5 0 1.9-1.3 3.2-3 3.2z\"/>", "cal": "<rect x=\"3.5\" y=\"5\" width=\"17\" height=\"16\" rx=\"2\"/><path d=\"M3.5 10h17M8 3v4M16 3v4M8 14h2M14 14h2M8 17.5h2\"/>", "dizzy": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"m7.8 8.3 2.4 2.4M10.2 8.3l-2.4 2.4M13.8 8.3l2.4 2.4M16.2 8.3l-2.4 2.4\"/><circle cx=\"12\" cy=\"16\" r=\"1.6\"/>", "rocket": "<path d=\"M14 4c3-1 6-1 6-1s0 3-1 6l-6.5 6.5-5-5z\"/><path d=\"M7.5 10.5 4 10l3-4h5M13.5 16.5 14 20l4-3v-5\"/><path d=\"M6.5 15.5c-1.5.5-2.5 2.5-2.5 4.5 2 0 4-1 4.5-2.5\"/><circle cx=\"15\" cy=\"9\" r=\"1.3\"/>", "broom": "<path d=\"M19.5 3.5 12 11\"/><path d=\"M12.8 10.2 9.5 7.5 4 13l6.8 7.5 3.2-3.5-1.2-6.8z\"/><path d=\"m6.5 15.5 2 2M9 13l2.5 2.5\"/>", "timer": "<circle cx=\"12\" cy=\"13.5\" r=\"7.5\"/><path d=\"M12 9.5v4l2.5 1.5M9.5 2.5h5M12 2.5V6M18.5 6.5l1.5-1.5\"/>", "warn": "<path d=\"M10.3 4 2.6 17.5A2 2 0 0 0 4.3 20.5h15.4a2 2 0 0 0 1.7-3L13.7 4a2 2 0 0 0-3.4 0z\"/><path d=\"M12 9.5v4.5M12 17.2v.1\"/>"}, M = {"🌱": "sprout", "🎉": "party", "💪": "bolt", "☕": "cup", "✅": "checkc", "✔": "check", "⭐": "star", "🌙": "moon", "☾": "moon", "☀": "sun", "🌤": "suncloud", "🎁": "gift", "🎓": "grad", "🎯": "target", "🏅": "medal", "👆": "press", "👑": "crown", "💬": "chat", "📘": "book", "📚": "books", "📝": "note", "🔒": "lock", "🔘": "radio", "🔥": "flame", "🗓": "cal", "😵": "dizzy", "🚀": "rocket", "🧹": "broom", "⏱": "timer", "⚠": "warn"};
  const RE = new RegExp('(' + Object.keys(M).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')\uFE0F?', 'g');
  const SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, TITLE: 1, NOSCRIPT: 1, OPTION: 1 };
  const NS = 'http://www.w3.org/2000/svg';
  const icon = ch => {
    const s = document.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'zi zi-' + M[ch]); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false');
    s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '1.8'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round');
    s.innerHTML = P[M[ch]]; return s;
  };
  function fixText(t) {
    const v = t.data; RE.lastIndex = 0; if (!RE.test(v)) return;
    const p = t.parentNode; if (!p || SKIP[p.nodeName] || (p.closest && p.closest('svg,[contenteditable="true"]'))) return;
    if (p.nodeName === 'OPTION' || p.nodeName === 'SELECT') { t.data = v.replace(RE, '').replace(/\s{2,}/g, ' '); return; }
    const f = document.createDocumentFragment(); let last = 0; RE.lastIndex = 0; let m;
    while ((m = RE.exec(v))) { if (m.index > last) f.appendChild(document.createTextNode(v.slice(last, m.index))); f.appendChild(icon(m[1])); last = m.index + m[0].length; }
    if (last < v.length) f.appendChild(document.createTextNode(v.slice(last)));
    p.replaceChild(f, t);
  }
  function walk(n) {
    if (n.nodeType === 3) return fixText(n);
    if (n.nodeType !== 1 || SKIP[n.nodeName] || n.namespaceURI === NS) return;
    if (!RE.test(n.textContent)) { RE.lastIndex = 0; return; } RE.lastIndex = 0;
    const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT), list = [];
    for (let t = w.nextNode(); t; t = w.nextNode()) list.push(t);
    list.forEach(fixText);
  }
  const strip = el => { ['title', 'aria-label', 'placeholder'].forEach(a => { const v = el.getAttribute && el.getAttribute(a); if (v && (RE.lastIndex = 0, RE.test(v))) { RE.lastIndex = 0; el.setAttribute(a, v.replace(RE, '').trim()); } }); };
  new MutationObserver(ms => {
    for (const m of ms) {
      if (m.type === 'characterData') fixText(m.target);
      else if (m.type === 'attributes') strip(m.target);
      else m.addedNodes.forEach(walk);
    }
    if (document.title && (RE.lastIndex = 0, RE.test(document.title))) { RE.lastIndex = 0; document.title = document.title.replace(RE, '').trim(); }
  }).observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['title', 'aria-label', 'placeholder'] });
  const all = () => { walk(document.body); document.querySelectorAll('[title],[aria-label],[placeholder]').forEach(strip); };
  if (document.body) all(); document.addEventListener('DOMContentLoaded', all);
})();
