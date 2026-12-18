'use strict';
/* ===== Core helpers: DOM, random, storage, sound, speech, effects ===== */

const $ = (sel, root = document) => root.querySelector(sel);

function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'html') el.innerHTML = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat(Infinity)) {
    if (kid == null || kid === false) continue;
    el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const shuffle = arr => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
const sleep = ms => new Promise(r => setTimeout(r, ms));
const calc = (a, op, b) => (op === '+' ? a + b : a - b);
const opSym = op => (op === '-' ? '−' : '+');

function choicesFor(ans, n = 3, min = 0, max = Infinity) {
  const set = new Set([ans]);
  const deltas = shuffle([-1, 1, -2, 2, 3, -3, 10, -10, 1, -1]);
  for (const d of deltas) {
    if (set.size >= n) break;
    const v = ans + d;
    if (v >= min && v <= max) set.add(v);
  }
  let k = 1;
  while (set.size < n) { if (ans + k <= max) set.add(ans + k); k++; if (k > 50) break; }
  return shuffle([...set]);
}

/* ===== Hebrew number words (counting form) ===== */
const ONES = ['אפס', 'אחת', 'שתיים', 'שלוש', 'ארבע', 'חמש', 'שש', 'שבע', 'שמונה', 'תשע'];
const TEENS = ['עשר', 'אחת עשרה', 'שתים עשרה', 'שלוש עשרה', 'ארבע עשרה', 'חמש עשרה', 'שש עשרה', 'שבע עשרה', 'שמונה עשרה', 'תשע עשרה'];
const TENS = ['', 'עשר', 'עשרים', 'שלושים', 'ארבעים', 'חמישים', 'שישים', 'שבעים', 'שמונים', 'תשעים'];
function numWords(n) {
  if (n < 0) return 'מינוס ' + numWords(-n);
  if (n < 10) return ONES[n];
  if (n < 20) return TEENS[n - 10];
  if (n < 100) { const t = Math.floor(n / 10), o = n % 10; return o ? `${TENS[t]} ו${ONES[o]}` : TENS[t]; }
  if (n === 100) return 'מאה';
  return String(n);
}
const opWord = op => (op === '-' ? 'פחות' : 'ועוד');
const exprWords = (a, op, b) => `${numWords(a)} ${opWord(op)} ${numWords(b)}`;

/* ===== Storage ===== */
const Store = (() => {
  const KEY = 'numi-math-v1';
  const def = () => ({
    name: '', avatar: '🦄', totalStars: 0, stickers: [], facts: {}, nums: {},
    settings: { max: 20, ops: ['+', '-'], focus: [], tts: true, sound: true },
    streak: { last: '', count: 0 }, lessons: {}, stories: [], ways: {}, drawings: [],
    solved: 0, correct: 0, days: {}, methods: {}
  });
  let s = null;
  function load() {
    const d = def();
    try {
      const raw = localStorage.getItem(KEY);
      s = raw ? { ...d, ...JSON.parse(raw) } : d;
      s.settings = { ...d.settings, ...(s.settings || {}) };
    } catch (e) { s = d; }
    return s;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* storage full or blocked */ } }
  function get() { return s || load(); }
  const fmt = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  function today() { return fmt(new Date()); }
  function touch() {
    const st = get(); const t = today();
    if (st.streak.last !== t) {
      const y = new Date(); y.setDate(y.getDate() - 1);
      st.streak.count = st.streak.last === fmt(y) ? st.streak.count + 1 : 1;
      st.streak.last = t; save();
    }
  }
  function addStars(n, fromEl) {
    get().totalStars += n; save();
    if (typeof App !== 'undefined') App.refreshStars(true);
    if (fromEl) FX.floatStar(fromEl);
  }
  function record(a, op, b, ok, usedHelp) {
    const st = get(); const key = `${a}${op}${b}`;
    const f = st.facts[key] || (st.facts[key] = { c: 0, w: 0, h: 0, last: 0 });
    ok ? f.c++ : f.w++;
    if (usedHelp) f.h++;
    f.last = Date.now();
    for (const n of new Set([a, b, calc(a, op, b)])) {
      const ns = st.nums[n] || (st.nums[n] = { c: 0, w: 0 });
      ok ? ns.c++ : ns.w++;
    }
    st.solved++; if (ok) st.correct++;
    const t = today(); st.days[t] = (st.days[t] || 0) + 1;
    save();
  }
  function eggs() { const st = get(); return Math.max(0, Math.min(STICKERS.length, Math.floor(st.totalStars / 10)) - st.stickers.length); }
  return { get, save, touch, addStars, record, today, eggs, reset() { s = def(); save(); } };
})();

const STICKERS = ['🦄', '🐬', '🌈', '🦋', '🍓', '🐱', '🐼', '🦊', '🐰', '🐸', '🐢', '🦉', '🐝', '🌻', '🌸', '🍦', '🧁', '🍩', '🎀', '👑',
  '💎', '⭐', '🌙', '☀️', '🚀', '🎨', '🎪', '🎠', '🐙', '🦀', '🐳', '🦒', '🐘', '🦁', '🐧', '🍉', '🍒', '🌵', '🍄', '🎸'];

/* ===== Sound (Web Audio, no files needed) ===== */
const Sound = (() => {
  let ctx = null;
  const ac = () => {
    if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; } }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  };
  const on = () => Store.get().settings.sound;
  function tone(freq, start, dur, type = 'sine', vol = 0.13, slide = 0) {
    const a = ac(); if (!a) return;
    const t = a.currentTime + start;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination);
    o.start(t); o.stop(t + dur + 0.05);
  }
  return {
    correct() { if (on()) [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.08, 0.28, 'triangle')); },
    wrong() { if (on()) { tone(330, 0, 0.18, 'sine', 0.1); tone(262, 0.15, 0.25, 'sine', 0.1); } },
    click() { if (on()) tone(880, 0, 0.06, 'triangle', 0.06); },
    pop() { if (on()) tone(600, 0, 0.15, 'square', 0.06, 2.5); },
    hop() { if (on()) tone(400, 0, 0.18, 'sine', 0.1, 1.8); },
    win() { if (on()) [523, 659, 784, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.11, 0.3, 'triangle', 0.12)); },
    magic() { if (on()) [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * 0.06, 0.4, 'sine', 0.08)); }
  };
})();

/* ===== Speech (Hebrew text to speech when the device has a Hebrew voice) ===== */
const Speech = (() => {
  let voice = null;
  const ok = 'speechSynthesis' in window;
  function pickVoice() {
    if (!ok) return;
    const vs = speechSynthesis.getVoices();
    voice = vs.find(v => /^he|^iw/i.test(v.lang)) || null;
  }
  if (ok) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  function clean(text) {
    return String(text)
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '')
      .replace(/(\d+)\s*\+\s*(\d+)/g, (m, a, b) => `${numWords(+a)} ועוד ${numWords(+b)}`)
      .replace(/(\d+)\s*[−-]\s*(\d+)/g, (m, a, b) => `${numWords(+a)} פחות ${numWords(+b)}`)
      .replace(/=/g, ' שווה ').replace(/\?/g, '?')
      .replace(/\b(\d{1,3})\b/g, (m, n) => numWords(+n));
  }
  function say(text) {
    if (!ok || !Store.get().settings.tts) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(clean(text));
      u.lang = 'he-IL'; if (voice) u.voice = voice;
      u.rate = 0.92; u.pitch = 1.15;
      speechSynthesis.speak(u);
    } catch (e) { /* ignore */ }
  }
  return { say, stop() { if (ok) try { speechSynthesis.cancel(); } catch (e) { } }, hasHebrew: () => !!voice, supported: ok };
})();

/* ===== Visual effects ===== */
const FX = {
  confetti(n = 70) {
    const fx = $('#fx'); const colors = ['#ff6fa8', '#ffc93c', '#2ec37f', '#42a5f5', '#8e6cff', '#ff9a3c'];
    for (let i = 0; i < n; i++) {
      const c = h('i', { class: 'confetti', style: {
        left: Math.random() * 100 + 'vw', background: pick(colors),
        animationDuration: (1.6 + Math.random() * 1.6) + 's', animationDelay: (Math.random() * 0.4) + 's',
        transform: `rotate(${Math.random() * 360}deg)`
      } });
      fx.append(c); setTimeout(() => c.remove(), 3600);
    }
  },
  floatStar(el, emoji = '⭐') {
    const r = el.getBoundingClientRect ? el.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
    const s = h('span', { class: 'float-star', style: { left: (r.left + r.width / 2 - 20) + 'px', top: (r.top + r.height / 2 - 20) + 'px' } }, emoji);
    $('#fx').append(s); setTimeout(() => s.remove(), 1100);
  },
  toast(text, ms = 2200) {
    const t = h('div', { class: 'toast' }, text); document.body.append(t); setTimeout(() => t.remove(), ms);
  }
};

/* ===== Mascot (Numi the owl, original drawing) ===== */
function owlSVG(size = 110) {
  return `<svg class="owl" viewBox="0 0 120 130" width="${size}" height="${Math.round(size * 130 / 120)}" aria-hidden="true">
  <ellipse cx="60" cy="124" rx="34" ry="5" fill="rgba(45,34,80,.12)"/>
  <g class="owl-body">
    <path d="M24 34 L30 8 L46 22 Z" fill="#8e6cff"/><path d="M96 34 L90 8 L74 22 Z" fill="#8e6cff"/>
    <path d="M20 52 Q20 16 60 16 Q100 16 100 52 L100 90 Q100 118 60 118 Q20 118 20 90 Z" fill="#8e6cff"/>
    <ellipse cx="60" cy="88" rx="27" ry="25" fill="#e3d9ff"/>
    <path d="M47 80 q4 4 8 0 M63 80 q4 4 8 0 M51 92 q4 4 8 0 M61 92 q4 4 8 0 M55 103 q4 4 8 0" stroke="#bba8ff" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <path d="M20 60 Q4 80 22 102 Z" fill="#7454e6" class="wing-l"/><path d="M100 60 Q116 80 98 102 Z" fill="#7454e6" class="wing-r"/>
    <circle cx="42" cy="49" r="17" fill="#fff"/><circle cx="78" cy="49" r="17" fill="#fff"/>
    <g class="owl-eyes"><circle cx="44" cy="51" r="8.5" fill="#2d2250"/><circle cx="80" cy="51" r="8.5" fill="#2d2250"/>
    <circle cx="47" cy="47.5" r="3" fill="#fff"/><circle cx="83" cy="47.5" r="3" fill="#fff"/></g>
    <path d="M53 63 L67 63 L60 74 Z" fill="#ffb02e"/>
    <circle cx="29" cy="68" r="5.5" fill="#ff9ec7" opacity=".75"/><circle cx="91" cy="68" r="5.5" fill="#ff9ec7" opacity=".75"/>
    <path d="M30 24 Q60 6 90 24" stroke="#ffc93c" stroke-width="5" fill="none" stroke-linecap="round"/>
    <circle cx="60" cy="13" r="5" fill="#ff6fa8"/>
    <path d="M48 118 l-4 6 M52 118 l0 7 M56 118 l4 6 M64 118 l-4 6 M68 118 l0 7 M72 118 l4 6" stroke="#ffb02e" stroke-width="3" stroke-linecap="round"/>
  </g></svg>`;
}

/* Mascot with speech bubble. Returns { el, say(text), happy() } */
function mascot(text, size = 96) {
  const owlBox = h('div', { html: owlSVG(size) });
  const textEl = h('span');
  const sayBtn = h('button', { class: 'say-btn', title: 'הקריאי לי', onclick: () => Speech.say(textEl.textContent) }, '🔊');
  const bubble = h('div', { class: 'bubble' }, sayBtn, textEl);
  const el = h('div', { class: 'mascot' }, owlBox, bubble);
  const api = {
    el,
    say(t, speak = true) {
      textEl.textContent = t;
      bubble.classList.remove('pop'); void bubble.offsetWidth; bubble.classList.add('pop');
      if (speak) Speech.say(t);
    },
    happy() {
      const o = owlBox.querySelector('.owl'); if (!o) return;
      o.classList.remove('happy'); void o.getBoundingClientRect(); o.classList.add('happy');
      setTimeout(() => o.classList.remove('happy'), 1300);
    }
  };
  if (text) api.say(text, false);
  return api;
}

const PRAISE = ['כל הכבוד! 🌟', 'מדהים! 🎉', 'וואו, איזו אלופה! 🏆', 'יפה מאוד! 💜', 'בדיוק! ✨', 'את חושבת נהדר! 🧠', 'נכון! איזה כיף! 🎈', 'מושלם! 🦄', 'יש! הצלחת! 🙌'];
const ENCOURAGE = ['כמעט! נסי שוב 💪', 'טעויות עוזרות למוח לגדול! 🧠', 'לא נורא, ננסה ביחד 🦉', 'קרוב מאוד! עוד ניסיון 🌈', 'אני בטוחה שתצליחי! 💜'];
const kidName = () => Store.get().name || 'חמודה';

/* ===== Screens registry + shared top bar ===== */
const Screens = {};
function topbar(title, opts = {}) {
  const back = opts.back === undefined ? 'home' : opts.back;
  return h('div', { class: 'topbar' },
    back ? h('button', { class: 'icon-btn', title: 'חזרה', onclick: () => { Sound.click(); App.go(back); } }, back === 'home' ? '🏠' : '➡️') : h('span', { style: { width: '54px' } }),
    h('h1', {}, title),
    h('div', { class: 'chip-stars' }, '⭐', h('span', { class: 'star-count' }, Store.get().totalStars)));
}
