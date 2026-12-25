/* «زبدة» icons: every emoji that reaches the page's text is drawn as a line icon before it is painted,
   then the icon comes alive: it draws itself in the first time it shows, moves when its button or card is
   hovered or focused, and pops when tapped. Shared by every page and by the framed course pages. */
(() => {
  'use strict';
  if (window.__ZI) return; window.__ZI = 1;
  const P = {"sprout": "<path d=\"M12 21v-9\"/><path d=\"M12 12C12 7.5 9 5 4.5 5 4.5 9.5 7.5 12 12 12z\"/><path d=\"M12 14c0-4 2.6-6.5 7-6.5 0 4-2.6 6.5-7 6.5z\"/>", "party": "<path d=\"M4 20l4.5-12 7.5 7.5z\"/><path d=\"M14 4.5c.6 1 .6 2.2 0 3.2M18.5 9.5c1-.6 2.2-.6 3.2 0M16 3l.5 1.5M20.5 5.5 19 6M19.5 13.5l1 .8\"/><path d=\"M7 14.5l2.5 2.5\"/>", "bolt": "<path d=\"M13 2 4.5 13.5H11L10 22l8.5-11.5H12z\"/>", "cup": "<path d=\"M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z\"/><path d=\"M16 10h1.5a2.5 2.5 0 0 1 0 5H16\"/><path d=\"M8 2.8c-.6.8-.6 1.6 0 2.4M12 2.8c-.6.8-.6 1.6 0 2.4\"/>", "checkc": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"m8 12.3 2.7 2.7L16.2 9.4\"/>", "check": "<path d=\"m5 12.5 4.5 4.5L19 7.5\"/>", "star": "<path d=\"m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z\" fill=\"currentColor\" fill-opacity=\".18\"/>", "moon": "<path d=\"M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a7 7 0 0 0 11 11z\"/>", "sun": "<circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4\"/>", "suncloud": "<path d=\"M9 3v1.5M3.5 9H5M4.9 4.9 6 6M13.1 4.9 12 6\"/><path d=\"M5.6 12.3A4 4 0 1 1 12.6 8\"/><path d=\"M8 20h9a4 4 0 0 0 0-8 5 5 0 0 0-9.6 1.8A3.1 3.1 0 0 0 8 20z\"/>", "gift": "<rect x=\"3.5\" y=\"8\" width=\"17\" height=\"4\" rx=\"1\"/><path d=\"M5 12v8h14v-8M12 8v12\"/><path d=\"M12 8C12 5 10.5 3.5 8.8 3.5a2.2 2.2 0 0 0 0 4.5zM12 8c0-3 1.5-4.5 3.2-4.5a2.2 2.2 0 0 1 0 4.5z\"/>", "grad": "<path d=\"m2 9 10-5 10 5-10 5z\"/><path d=\"M6 11v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5M22 9v5\"/>", "target": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><circle cx=\"12\" cy=\"12\" r=\"5\"/><circle cx=\"12\" cy=\"12\" r=\"1.3\" fill=\"currentColor\"/>", "medal": "<path d=\"M8 2.5 10.5 9M16 2.5 13.5 9M6 2.5h4M14 2.5h4\"/><circle cx=\"12\" cy=\"15\" r=\"6\"/><path d=\"m12 12.2.9 1.8 2 .3-1.5 1.4.4 2L12 16.8l-1.8.9.4-2L9.1 14.3l2-.3z\"/>", "press": "<path d=\"M9 11V5a1.8 1.8 0 0 1 3.6 0v5.5\"/><path d=\"M12.6 10.5v-1a1.8 1.8 0 0 1 3.6 0v1.5M16.2 10.8a1.8 1.8 0 0 1 3.6 0V15a7 7 0 0 1-7 7h-1.2a6 6 0 0 1-4.9-2.5L4 15.8a1.7 1.7 0 0 1 2.6-2.2L9 16\"/>", "crown": "<path d=\"M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z\"/><path d=\"M5.5 16h13\"/>", "chat": "<path d=\"M20.5 12a8 8 0 0 1-11.7 7.1L3.5 20.5l1.4-4.8A8 8 0 1 1 20.5 12z\"/>", "book": "<path d=\"M4 19.5V5a2 2 0 0 1 2-2h14v15H6a2 2 0 0 0-2 2 2 2 0 0 0 2 2h14\"/><path d=\"M8.5 7.5h7\"/>", "books": "<rect x=\"3\" y=\"4\" width=\"5\" height=\"16\" rx=\"1\"/><rect x=\"9\" y=\"4\" width=\"5\" height=\"16\" rx=\"1\"/><path d=\"m15 5.2 3.9-1 3 14.6-3.9 1z\"/><path d=\"M3 8h5M9 8h5\"/>", "note": "<path d=\"M14.5 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8.5z\"/><path d=\"M14.5 3v5.5H20M8 13h8M8 17h5\"/>", "lock": "<rect x=\"4.5\" y=\"10.5\" width=\"15\" height=\"10.5\" rx=\"2\"/><path d=\"M8 10.5V7a4 4 0 0 1 8 0v3.5\"/><path d=\"M12 14.5v2.5\"/>", "radio": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><circle cx=\"12\" cy=\"12\" r=\"4\" fill=\"currentColor\"/>", "flame": "<path d=\"M12 22c4 0 7-2.8 7-7 0-4.5-3.5-7-4.5-11C12 6 10.5 8.5 10.5 11 9 10.5 8 9 8 7.5 6 9.5 5 12 5 15c0 4.2 3 7 7 7z\"/><path d=\"M12 22c-1.7 0-3-1.3-3-3.2 0-2 1.6-3 3-5 1.4 2 3 3 3 5 0 1.9-1.3 3.2-3 3.2z\"/>", "cal": "<rect x=\"3.5\" y=\"5\" width=\"17\" height=\"16\" rx=\"2\"/><path d=\"M3.5 10h17M8 3v4M16 3v4M8 14h2M14 14h2M8 17.5h2\"/>", "dizzy": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"m7.8 8.3 2.4 2.4M10.2 8.3l-2.4 2.4M13.8 8.3l2.4 2.4M16.2 8.3l-2.4 2.4\"/><circle cx=\"12\" cy=\"16\" r=\"1.6\"/>", "rocket": "<path d=\"M14 4c3-1 6-1 6-1s0 3-1 6l-6.5 6.5-5-5z\"/><path d=\"M7.5 10.5 4 10l3-4h5M13.5 16.5 14 20l4-3v-5\"/><path d=\"M6.5 15.5c-1.5.5-2.5 2.5-2.5 4.5 2 0 4-1 4.5-2.5\"/><circle cx=\"15\" cy=\"9\" r=\"1.3\"/>", "broom": "<path d=\"M19.5 3.5 12 11\"/><path d=\"M12.8 10.2 9.5 7.5 4 13l6.8 7.5 3.2-3.5-1.2-6.8z\"/><path d=\"m6.5 15.5 2 2M9 13l2.5 2.5\"/>", "timer": "<circle cx=\"12\" cy=\"13.5\" r=\"7.5\"/><path d=\"M12 9.5v4l2.5 1.5M9.5 2.5h5M12 2.5V6M18.5 6.5l1.5-1.5\"/>", "warn": "<path d=\"M10.3 4 2.6 17.5A2 2 0 0 0 4.3 20.5h15.4a2 2 0 0 0 1.7-3L13.7 4a2 2 0 0 0-3.4 0z\"/><path d=\"M12 9.5v4.5M12 17.2v.1\"/>", "starf": "<path d=\"m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z\" fill=\"currentColor\" fill-opacity=\".18\"/>", "staro": "<path d=\"m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z\" fill=\"currentColor\" fill-opacity=\".18\"/>", "megaphone": "<path d=\"M3.5 10v4a1 1 0 0 0 1 1h2l5.5 4V5L6.5 9h-2a1 1 0 0 0-1 1z\"/><path d=\"M15.5 9.2a3.8 3.8 0 0 1 0 5.6M18.3 6.6a7.6 7.6 0 0 1 0 10.8\"/>", "compass": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path class=\"zf\" d=\"m15.6 8.4-2.2 5-5 2.2 2.2-5z\"/><path d=\"m15.6 8.4-2.2 5-5 2.2 2.2-5z\"/>", "clap": "<path d=\"M7.6 12.4 5.4 10.2a1.5 1.5 0 0 1 2.1-2.1l3.3 3.3M9.3 8.3 8 7a1.5 1.5 0 0 1 2.1-2.1l5 5a5.2 5.2 0 0 1-7.3 7.3l-3.2-3.2a1.5 1.5 0 0 1 2.1-2.1l1.4 1.4\"/><path d=\"M16.5 3.6l.4-1.4M19.2 5.4l1.2-.8M20.2 8.6h1.4\"/>", "pin": "<path class=\"zf\" d=\"M9 3.5h6l-1 5.2 3 3V14H7v-2.3l3-3z\"/><path d=\"M9 3.5h6l-1 5.2 3 3V14H7v-2.3l3-3z\"/><path d=\"M12 14v7\"/>", "search": "<circle cx=\"10.8\" cy=\"10.8\" r=\"6.3\"/><path d=\"m20 20-4.6-4.6\"/>", "heart": "<path class=\"zf\" d=\"M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.2a4.2 4.2 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z\"/><path d=\"M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.2a4.2 4.2 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z\"/>", "stop": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M7.5 12h9\"/>", "pencil": "<path d=\"M4.5 19.5 5.6 15 16 4.6a2 2 0 0 1 2.8 0l.6.6a2 2 0 0 1 0 2.8L9 18.4z\"/><path d=\"m14.5 6.2 3.3 3.3\"/>", "box": "<rect x=\"4.5\" y=\"4.5\" width=\"15\" height=\"15\" rx=\"3\"/>", "quote": "<path d=\"M10 7c-3 .9-4.5 3-4.5 6v4h4.5v-4.5H7.6c.1-1.7.9-2.8 2.4-3.4M19 7c-3 .9-4.5 3-4.5 6v4H19v-4.5h-2.4c.1-1.7.9-2.8 2.4-3.4\"/>", "phone": "<path d=\"M5.2 3.8h3.2l1.9 4.8-2.4 1.5a11 11 0 0 0 6 6l1.5-2.4 4.8 1.9v3.2a2 2 0 0 1-2 2A16.5 16.5 0 0 1 3.2 5.8a2 2 0 0 1 2-2z\"/>", "sparkle": "<path class=\"zf\" d=\"M11 3.5l1.9 5.6 5.6 1.9-5.6 1.9L11 18.5l-1.9-5.6-5.6-1.9 5.6-1.9z\"/><path d=\"M11 3.5l1.9 5.6 5.6 1.9-5.6 1.9L11 18.5l-1.9-5.6-5.6-1.9 5.6-1.9z\"/><path d=\"M18.5 15.5v4M16.5 17.5h4\"/>", "bulb": "<path d=\"M9.2 17.5h5.6M10.2 20.5h3.6\"/><path class=\"zf\" d=\"M12 3a6 6 0 0 0-3.6 10.8c.7.6 1 1.4 1 2.2h5.2c0-.8.3-1.6 1-2.2A6 6 0 0 0 12 3z\"/><path d=\"M12 3a6 6 0 0 0-3.6 10.8c.7.6 1 1.4 1 2.2h5.2c0-.8.3-1.6 1-2.2A6 6 0 0 0 12 3z\"/>", "trophy": "<path class=\"zf\" d=\"M7.5 4h9v5a4.5 4.5 0 0 1-9 0z\"/><path d=\"M7.5 4h9v5a4.5 4.5 0 0 1-9 0z\"/><path d=\"M7.5 6H4.5a3 3 0 0 0 3.2 4M16.5 6h3a3 3 0 0 1-3.2 4M12 13.5V17M8.5 20.5h7M10 17h4v3.5h-4z\"/>", "thumb": "<path d=\"M7.5 11v9h-3v-9zM7.5 11l3.8-7a2 2 0 0 1 3.2 2.1L13.5 10h5a2 2 0 0 1 2 2.4l-1.3 6A2 2 0 0 1 17.2 20H7.5\"/>", "chart": "<path d=\"M4 20h16\"/><path d=\"M7 16.5V12M12 16.5V7.5M17 16.5V10\"/>", "bell": "<path class=\"zf\" d=\"M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z\"/><path d=\"M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z\"/><path d=\"M10 21a2 2 0 0 0 4 0\"/>", "brain": "<path d=\"M9.5 4.5A3 3 0 0 0 6.6 8 3.2 3.2 0 0 0 5 13.7a3 3 0 0 0 2.4 4.6A2.8 2.8 0 0 0 12 19.5V5.6a2.6 2.6 0 0 0-2.5-1.1zM14.5 4.5A3 3 0 0 1 17.4 8a3.2 3.2 0 0 1 1.6 5.7 3 3 0 0 1-2.4 4.6A2.8 2.8 0 0 1 12 19.5\"/>", "link": "<path d=\"M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1\"/>", "brief": "<rect x=\"3.5\" y=\"7\" width=\"17\" height=\"12.5\" rx=\"2.5\"/><path d=\"M8.5 7V5.5A1.5 1.5 0 0 1 10 4h4a1.5 1.5 0 0 1 1.5 1.5V7M3.5 12.5h17\"/>", "flag": "<path d=\"M5 21V4M5 4.5h11l-2 4 2 4H5\"/>"}, M = {"🌱": "sprout", "🎉": "party", "💪": "bolt", "☕": "cup", "✅": "checkc", "✔": "check", "⭐": "star", "🌙": "moon", "☾": "moon", "☀": "sun", "🌤": "suncloud", "🎁": "gift", "🎓": "grad", "🎯": "target", "🏅": "medal", "👆": "press", "👑": "crown", "💬": "chat", "📘": "book", "📚": "books", "📝": "note", "🔒": "lock", "🔘": "radio", "🔥": "flame", "🗓": "cal", "😵": "dizzy", "🚀": "rocket", "🧹": "broom", "⏱": "timer", "⚠": "warn", "★": "starf", "☆": "staro", "✦": "sparkle", "✨": "sparkle", "🌟": "star", "💫": "sparkle", "📢": "megaphone", "📣": "megaphone", "🧭": "compass", "👏": "clap", "🙌": "clap", "📌": "pin", "📍": "pin", "🔎": "search", "🔍": "search", "💛": "heart", "❤": "heart", "💙": "heart", "💚": "heart", "🤍": "heart", "⛔": "stop", "🚫": "stop", "✎": "pencil", "✏": "pencil", "✍": "pencil", "🖊": "pencil", "☐": "box", "❝": "quote", "☎": "phone", "📞": "phone", "📱": "phone", "💡": "bulb", "🏆": "trophy", "🥇": "medal", "👍": "thumb", "📊": "chart", "📈": "chart", "🔔": "bell", "⚡": "bolt", "🧠": "brain", "🔗": "link", "💼": "brief", "🏁": "flag", "📅": "cal", "📆": "cal", "⏰": "timer", "⌛": "timer", "⏳": "timer", "📖": "book", "📕": "book", "📗": "book", "📙": "book", "📄": "note", "📋": "note", "🗒": "note", "✔️": "check", "☑": "checkc", "⚠️": "warn", "🎊": "party", "🥳": "party", "🌞": "sun", "🔐": "lock", "🎒": "books", "🏫": "grad", "🙂": "chat", "💭": "chat", "🗨": "chat"};
  /* icons drawn filled (rating stars), and the colour family of each icon */
  const FILL = { starf: 1 };
  const TONE = { flame: 'hot', rocket: 'acc', target: 'hot', party: 'joy', gift: 'joy', medal: 'gold', crown: 'gold', trophy: 'gold', star: 'gold', starf: 'gold', staro: 'gold', sparkle: 'gold',
    sprout: 'ok', checkc: 'ok', check: 'ok', heart: 'hot', warn: 'warn', stop: 'bad', bulb: 'gold', moon: 'acc', sun: 'gold', suncloud: 'gold', bell: 'warn', pin: 'hot', thumb: 'acc', clap: 'joy', bolt: 'warn',
    book: 'acc', books: 'acc', note: 'acc', grad: 'acc', cal: 'acc', timer: 'acc', chat: 'acc', compass: 'acc', search: 'acc', megaphone: 'hot', lock: 'acc', cup: 'warm', chart: 'acc', brain: 'joy', link: 'acc', brief: 'acc', flag: 'ok' };
  const CSS = `
svg.zi{width:1.08em;height:1.08em;display:inline-block;vertical-align:-.16em;flex:none;overflow:visible;transform-origin:50% 60%;transform-box:fill-box;--zi-c:currentColor;color:var(--zi-c)}
svg.zi.zt-hot{--zi-c:color-mix(in srgb,#E8590C 82%,currentColor)}
svg.zi.zt-gold{--zi-c:color-mix(in srgb,#D99A06 85%,currentColor)}
svg.zi.zt-joy{--zi-c:color-mix(in srgb,#C2398F 78%,currentColor)}
svg.zi.zt-ok{--zi-c:color-mix(in srgb,#14966B 85%,currentColor)}
svg.zi.zt-warn{--zi-c:color-mix(in srgb,#C77700 85%,currentColor)}
svg.zi.zt-bad{--zi-c:color-mix(in srgb,#C92A3A 85%,currentColor)}
svg.zi.zt-warm{--zi-c:color-mix(in srgb,#9A5B2E 80%,currentColor)}
svg.zi.zt-acc{--zi-c:color-mix(in srgb,var(--accent,#4F46E5) 85%,currentColor)}
:root[data-theme="dark"] svg.zi{filter:brightness(1.25) saturate(.9)}
:is(button,.btn,[role="tab"],[aria-pressed="true"],[aria-selected="true"],.on,.pri,.chip,.tag) svg.zi{--zi-c:currentColor;filter:none}
svg.zi .zf{fill:currentColor;fill-opacity:.16;stroke:none}
svg.zi.zi-starf path{fill:currentColor;fill-opacity:1}
svg.zi.zi-staro{opacity:.55}
/* draws itself in, once per place */
svg.zi.zi-draw :is(path,circle,rect,line,polyline,ellipse):not(.zf){stroke-dasharray:1;stroke-dashoffset:1;animation:zi-draw .9s cubic-bezier(.6,.1,.2,1) forwards}
svg.zi.zi-draw .zf{opacity:0;animation:zi-fade .5s .55s forwards}
svg.zi.zi-draw.zi-starf path{animation:zi-draw .9s cubic-bezier(.6,.1,.2,1) forwards,zi-fillin .4s .6s both}
@keyframes zi-draw{to{stroke-dashoffset:0}}
@keyframes zi-fade{to{opacity:1}}
@keyframes zi-fillin{from{fill-opacity:0}to{fill-opacity:1}}
/* moves when you reach for it */
.zi-hot svg.zi.zi-flame,svg.zi.zi-flame:hover{animation:zi-flicker .9s ease-in-out infinite}
.zi-hot svg.zi.zi-rocket,svg.zi.zi-rocket:hover{animation:zi-launch .8s ease-in-out infinite}
.zi-hot svg.zi:is(.zi-star,.zi-starf,.zi-sparkle,.zi-medal),svg.zi:is(.zi-star,.zi-starf,.zi-sparkle,.zi-medal):hover{animation:zi-twinkle .9s ease-in-out}
.zi-hot svg.zi:is(.zi-bell,.zi-megaphone,.zi-warn),svg.zi:is(.zi-bell,.zi-megaphone,.zi-warn):hover{animation:zi-ring .7s ease-in-out}
.zi-hot svg.zi.zi-heart,svg.zi.zi-heart:hover{animation:zi-beat .8s ease-in-out infinite}
.zi-hot svg.zi:is(.zi-gift,.zi-party,.zi-clap),svg.zi:is(.zi-gift,.zi-party,.zi-clap):hover{animation:zi-shake .6s ease-in-out}
.zi-hot svg.zi:is(.zi-moon,.zi-sun,.zi-suncloud,.zi-compass,.zi-timer),svg.zi:is(.zi-moon,.zi-sun,.zi-suncloud,.zi-compass,.zi-timer):hover{animation:zi-turn .8s cubic-bezier(.3,1.4,.5,1)}
.zi-hot svg.zi:is(.zi-sprout,.zi-bulb,.zi-target,.zi-crown,.zi-trophy,.zi-grad),svg.zi:is(.zi-sprout,.zi-bulb,.zi-target,.zi-crown,.zi-trophy,.zi-grad):hover{animation:zi-rise .7s cubic-bezier(.3,1.5,.5,1)}
.zi-hot svg.zi:is(.zi-book,.zi-books,.zi-note,.zi-cal,.zi-chat,.zi-pin,.zi-search,.zi-lock,.zi-cup,.zi-broom,.zi-press,.zi-radio,.zi-dizzy,.zi-check,.zi-checkc,.zi-bolt,.zi-thumb,.zi-chart,.zi-brain,.zi-link,.zi-brief,.zi-flag,.zi-pencil,.zi-phone,.zi-quote,.zi-box,.zi-stop),
svg.zi:is(.zi-book,.zi-books,.zi-note,.zi-cal,.zi-chat,.zi-pin,.zi-search,.zi-lock,.zi-cup,.zi-broom,.zi-press,.zi-radio,.zi-dizzy,.zi-check,.zi-checkc,.zi-bolt,.zi-thumb,.zi-chart,.zi-brain,.zi-link,.zi-brief,.zi-flag,.zi-pencil,.zi-phone,.zi-quote,.zi-box,.zi-stop):hover{animation:zi-tilt .6s ease-in-out}
svg.zi.zi-pop{animation:zi-pop .45s cubic-bezier(.3,1.8,.5,1)!important}
@keyframes zi-flicker{0%,100%{transform:scale(1) rotate(0)}25%{transform:scale(1.08,.95) rotate(-4deg)}50%{transform:scale(.96,1.08) rotate(3deg)}75%{transform:scale(1.05,.97) rotate(-2deg)}}
@keyframes zi-launch{0%,100%{transform:translate(0,0)}50%{transform:translate(2px,-3px)}}
@keyframes zi-twinkle{0%{transform:scale(1) rotate(0)}40%{transform:scale(1.25) rotate(18deg)}100%{transform:scale(1) rotate(0)}}
@keyframes zi-ring{0%,100%{transform:rotate(0)}20%{transform:rotate(14deg)}40%{transform:rotate(-12deg)}60%{transform:rotate(8deg)}80%{transform:rotate(-4deg)}}
@keyframes zi-beat{0%,100%{transform:scale(1)}30%{transform:scale(1.2)}50%{transform:scale(.96)}70%{transform:scale(1.1)}}
@keyframes zi-shake{0%,100%{transform:rotate(0) scale(1)}25%{transform:rotate(-10deg) scale(1.1)}50%{transform:rotate(9deg) scale(1.12)}75%{transform:rotate(-5deg) scale(1.05)}}
@keyframes zi-turn{from{transform:rotate(-40deg) scale(.85)}to{transform:rotate(0) scale(1)}}
@keyframes zi-rise{0%{transform:translateY(0) scale(1)}45%{transform:translateY(-3px) scale(1.15)}100%{transform:translateY(0) scale(1)}}
@keyframes zi-tilt{0%,100%{transform:rotate(0)}35%{transform:rotate(-9deg) scale(1.08)}70%{transform:rotate(5deg)}}
@keyframes zi-pop{0%{transform:scale(1)}40%{transform:scale(1.35)}100%{transform:scale(1)}}
@media (prefers-reduced-motion:reduce){svg.zi,svg.zi *{animation:none!important;stroke-dashoffset:0!important;opacity:1!important}}
@media print{svg.zi{color:#000!important;filter:none!important}}`;
  const st = document.createElement('style'); st.id = 'zi-css'; st.textContent = CSS; (document.head || document.documentElement).appendChild(st);

  const RE = new RegExp('(' + Object.keys(M).sort((a, b) => b.length - a.length).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')\uFE0F?', 'g');
  const SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, TITLE: 1, NOSCRIPT: 1, OPTION: 1, CODE: 1, PRE: 1, INPUT: 1 };
  const NS = 'http://www.w3.org/2000/svg';
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const seen = new Set();
  let io = null;
  if (!RM && 'IntersectionObserver' in window) io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; const s = e.target; io.unobserve(s);
    s.classList.add('zi-draw'); setTimeout(() => s.classList.remove('zi-draw'), 1300);
  }), { rootMargin: '0px 0px -8% 0px' });
  const icon = (ch, ctx) => {
    const name = M[ch], s = document.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'zi zi-' + name + (TONE[name] ? ' zt-' + TONE[name] : '')); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false');
    s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '1.8'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round');
    s.innerHTML = P[name];
    s.querySelectorAll('path,circle,rect,line,polyline,ellipse').forEach(n => { if (!n.classList.contains('zf')) n.setAttribute('pathLength', '1'); });
    /* draw in only the first time an icon shows in a given place, so pages that re-render stay calm */
    const key = name + '|' + (ctx || '').slice(0, 48);
    if (io && !seen.has(key)) { seen.add(key); io.observe(s); }
    return s;
  };
  function fixText(t) {
    const v = t.data; RE.lastIndex = 0; if (!RE.test(v)) return;
    const p = t.parentNode; if (!p || SKIP[p.nodeName] || (p.closest && p.closest('svg,[contenteditable="true"],code,pre,[data-zi="off"]'))) return;
    if (p.nodeName === 'OPTION' || p.nodeName === 'SELECT') { t.data = v.replace(RE, '').replace(/\s{2,}/g, ' '); return; }
    const ctx = (p.textContent || '').replace(RE, '').trim();
    const f = document.createDocumentFragment(); let last = 0; RE.lastIndex = 0; let m;
    while ((m = RE.exec(v))) { if (m.index > last) f.appendChild(document.createTextNode(v.slice(last, m.index))); f.appendChild(icon(m[1], ctx)); last = m.index + m[0].length; }
    if (last < v.length) f.appendChild(document.createTextNode(v.slice(last)));
    p.replaceChild(f, t);
  }
  function walk(n) {
    if (n.nodeType === 3) return fixText(n);
    if (n.nodeType !== 1 || SKIP[n.nodeName] || n.namespaceURI === NS) return;
    RE.lastIndex = 0; if (!RE.test(n.textContent)) { RE.lastIndex = 0; return; } RE.lastIndex = 0;
    const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT), list = [];
    for (let t = w.nextNode(); t; t = w.nextNode()) list.push(t);
    list.forEach(fixText);
  }
  const strip = el => { ['title', 'aria-label', 'placeholder'].forEach(a => { const v = el.getAttribute && el.getAttribute(a); if (v && (RE.lastIndex = 0, RE.test(v))) { RE.lastIndex = 0; el.setAttribute(a, v.replace(RE, '').replace(/\s{2,}/g, ' ').trim()); } }); };
  new MutationObserver(ms => {
    for (const m of ms) {
      if (m.type === 'characterData') fixText(m.target);
      else if (m.type === 'attributes') strip(m.target);
      else m.addedNodes.forEach(walk);
    }
    if (document.title && (RE.lastIndex = 0, RE.test(document.title))) { RE.lastIndex = 0; document.title = document.title.replace(RE, '').trim(); }
  }).observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['title', 'aria-label', 'placeholder'] });
  const all = () => { if (!document.body) return; walk(document.body); document.querySelectorAll('[title],[aria-label],[placeholder]').forEach(strip); };
  if (document.body) all(); document.addEventListener('DOMContentLoaded', all);

  /* hover / focus on the thing that holds the icon makes it move; a tap makes it pop */
  if (RM) return;
  const HOLD = 'a,button,summary,label,[role="button"],[role="tab"],[tabindex],li,.card,.tile,.job';
  let hot = null;
  const setHot = el => { if (hot === el) return; if (hot) hot.classList.remove('zi-hot'); hot = el && el.querySelector && el.querySelector('svg.zi') ? el : null; if (hot) hot.classList.add('zi-hot'); };
  document.addEventListener('pointerover', e => { if (e.pointerType === 'touch') return; setHot(e.target.closest && e.target.closest(HOLD)); }, { passive: true });
  document.addEventListener('pointerleave', () => setHot(null), { passive: true });
  document.addEventListener('focusin', e => setHot(e.target.closest && e.target.closest(HOLD)));
  document.addEventListener('focusout', () => setHot(null));
  document.addEventListener('pointerdown', e => {
    const el = e.target.closest && e.target.closest(HOLD); if (!el) return;
    el.querySelectorAll('svg.zi').forEach((s, i) => { if (i > 5) return; s.classList.remove('zi-pop'); void s.getBoundingClientRect(); s.classList.add('zi-pop'); setTimeout(() => s.classList.remove('zi-pop'), 500); });
  }, { passive: true });
})();
