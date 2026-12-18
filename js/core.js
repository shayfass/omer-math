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
const calc = (a, op, b) => (op === '+' ? a + b : op === '-' ? a - b : op === '×' ? a * b : a / b);
const opSym = op => ({ '-': '−', '+': '+', '×': '×', '÷': '÷' }[op] || op);
/* Evaluate a chain left to right: nums [a,b,c], ops ['+','-'] */
const evalChain = (nums, ops) => ops.reduce((v, op, i) => calc(v, op, nums[i + 1]), nums[0]);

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
const ONES = ['אֶפֶס', 'אַחַת', 'שְׁתַּיִם', 'שָׁלוֹשׁ', 'אַרְבַּע', 'חָמֵשׁ', 'שֵׁשׁ', 'שֶׁבַע', 'שְׁמוֹנֶה', 'תֵּשַׁע'];
const TEENS = ['עֶשֶׂר', 'אַחַת עֶשְׂרֵה', 'שְׁתֵּים עֶשְׂרֵה', 'שְׁלוֹשׁ עֶשְׂרֵה', 'אַרְבַּע עֶשְׂרֵה', 'חֲמֵשׁ עֶשְׂרֵה', 'שֵׁשׁ עֶשְׂרֵה', 'שְׁבַע עֶשְׂרֵה', 'שְׁמוֹנֶה עֶשְׂרֵה', 'תְּשַׁע עֶשְׂרֵה'];
const TENS = ['', 'עֶשֶׂר', 'עֶשְׂרִים', 'שְׁלוֹשִׁים', 'אַרְבָּעִים', 'חֲמִשִּׁים', 'שִׁשִּׁים', 'שִׁבְעִים', 'שְׁמוֹנִים', 'תִּשְׁעִים'];
function numWords(n) {
  if (n < 0) return 'מינוס ' + numWords(-n);
  if (n < 10) return ONES[n];
  if (n < 20) return TEENS[n - 10];
  if (n < 100) { const t = Math.floor(n / 10), o = n % 10; return o ? `${TENS[t]} וְ${ONES[o]}` : TENS[t]; }
  if (n === 100) return 'מֵאָה';
  return String(n);
}
const opWord = op => ({ '-': 'פָּחוֹת', '+': 'וְעוֹד', '×': 'כָּפוּל', '÷': 'חֶלְקֵי' }[op]);
const exprWords = (a, op, b) => `${numWords(a)} ${opWord(op)} ${numWords(b)}`;

/* ===== Storage ===== */
/* ===== Profiles: several children on one device, each with their own progress ===== */
const Profiles = {
  IDX: 'numi-profiles',
  read() { try { return JSON.parse(localStorage.getItem(this.IDX)) || { list: [{ id: 'main' }], cur: 'main' }; } catch (e) { return { list: [{ id: 'main' }], cur: 'main' }; } },
  write(x) { try { localStorage.setItem(this.IDX, JSON.stringify(x)); } catch (e) { } },
  key(id) { return id === 'main' ? 'numi-math-v1' : 'numi-math-v1-' + id; },
  cur() { return this.read().cur; },
  list() { return this.read().list; },
  add() { const x = this.read(); const id = 'p' + Date.now().toString(36); x.list.push({ id, name: '', avatar: '🐱' }); x.cur = id; this.write(x); return id; },
  use(id) { const x = this.read(); x.cur = id; this.write(x); try { sessionStorage.setItem('numi-picked', '1'); } catch (e) { } location.reload(); },
  remove(id) { const x = this.read(); if (id === 'main' || x.list.length < 2) return; x.list = x.list.filter(p => p.id !== id); if (x.cur === id) x.cur = 'main'; this.write(x); try { localStorage.removeItem(this.key(id)); } catch (e) { } },
  sync(st) { const x = this.read(); const p = x.list.find(p => p.id === x.cur); if (p && (p.name !== st.name || p.avatar !== st.avatar)) { p.name = st.name; p.avatar = st.avatar; this.write(x); } },
  info(id) { try { const s = JSON.parse(localStorage.getItem(this.key(id))) || {}; return { name: s.name || 'חדש', avatar: s.avatar || '🐱', stars: s.totalStars || 0 }; } catch (e) { return { name: '?', avatar: '🐱', stars: 0 }; } }
};

const Store = (() => {
  const KEY = Profiles.key(Profiles.cur());
  const def = () => ({
    name: '', avatar: '🦄', totalStars: 0, stickers: [], facts: {}, nums: {},
    settings: { max: 20, level: 2, ops: ['+', '-'], focus: [], tts: true, sound: true, rate: 0.9, niqqud: true, breakMin: 20, dailyMin: 0 },
    helper: { name: 'נומי', color: 'purple', gender: 'f', acc: {} }, records: {},
    spent: 0, owned: [], room: [], daily: {}, dailyDone: {}, adv: {}, certs: [], plays: {},
    dayStats: {}, screen: {}, extra: {}, tests: [], homeDone: {}, wp: { solved: 0 },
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
      s.helper = { ...d.helper, ...(s.helper || {}) };
      if (!raw || !JSON.parse(raw).settings || JSON.parse(raw).settings.level == null) s.settings.level = s.settings.max <= 10 ? 1 : s.settings.max <= 20 ? 2 : 3;
    } catch (e) { s = d; }
    return s;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(s)); Profiles.sync(s); } catch (e) { /* storage full or blocked */ } }
  function get() { return s || load(); }
  const fmt = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  function today() { return fmt(new Date()); }
  function touch() {
    const st = get(); const t = today();
    if (st.streak.last !== t) {
      const y = new Date(); y.setDate(y.getDate() - 1);
      st.streak.count = st.streak.last === fmt(y) ? st.streak.count + 1 : 1;
      st.streak.last = t; save();
      if (st.streak.count >= 7 && typeof Cert !== 'undefined') setTimeout(() => Cert.award('streak7'), 1500);
    }
  }
  function addStars(n, fromEl) {
    get().totalStars += n; save();
    if (typeof Daily !== 'undefined') Daily.bump('stars', n);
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
    if (typeof Daily !== 'undefined') Daily.bump('solve');
    if (typeof Cert !== 'undefined') { if (st.solved >= 100) Cert.award('solve100'); if (st.solved >= 500) Cert.award('solve500'); }
    const t = today(); st.days[t] = (st.days[t] || 0) + 1;
    const ds = st.dayStats[t] || (st.dayStats[t] = { s: 0, c: 0 }); ds.s++; if (ok) ds.c++;
    save();
  }
  function eggs() { const st = get(); return Math.max(0, Math.min(STICKERS.length, Math.floor(st.totalStars / 10)) - st.stickers.length); }
  return { get, save, touch, addStars, record, today, eggs, fmt, key: () => KEY, reset() { s = def(); save(); } };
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
  const ok = 'speechSynthesis' in window;
  let voice = null, loaded = false, timer = null;
  // Prefer the clearest Hebrew voices that ship with common devices
  const score = v => (/natural|online|neural|premium|enhanced/i.test(v.name) ? 8 : 0) + (/carmit/i.test(v.name) ? 5 : 0) + (/google/i.test(v.name) ? 4 : 0) + (/hila|asaf|avri/i.test(v.name) ? 3 : 0) + (v.localService ? 1 : 0);
  function pickVoice() {
    if (!ok) return;
    const vs = speechSynthesis.getVoices();
    if (vs.length) loaded = true;
    const he = vs.filter(v => /^(he|iw)/i.test(v.lang || ''));
    voice = he.sort((a, b) => score(b) - score(a))[0] || null;
    document.dispatchEvent(new Event('voices-ready'));
  }
  if (ok) { pickVoice(); speechSynthesis.addEventListener ? speechSynthesis.addEventListener('voiceschanged', pickVoice) : (speechSynthesis.onvoiceschanged = pickVoice); setTimeout(pickVoice, 1200); }
  function clean(text, plainOnly) {
    const out = String(text)
      .replace(/[\u{1F000}-\u{1FAFF}\u{2190}-\u{21FF}\u{2300}-\u{23FF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}\u{20E3}]/gu, '')
      .replace(/_{2,}/g, ' משהו ')
      .replace(/(\d+)\s*\+\s*(\d+)/g, (m, a, b) => `${numWords(+a)} וְעוֹד ${numWords(+b)}`)
      .replace(/(\d+)\s*[−-]\s*(\d+)/g, (m, a, b) => `${numWords(+a)} פָּחוֹת ${numWords(+b)}`)
      .replace(/(\d+)\s*×\s*(\d+)/g, (m, a, b) => `${numWords(+a)} כָּפוּל ${numWords(+b)}`)
      .replace(/(\d+)\s*÷\s*(\d+)/g, (m, a, b) => `${numWords(+a)} חֶלְקֵי ${numWords(+b)}`)
      .replace(/\s*=\s*\?/g, ' שָׁוֶה?').replace(/=/g, ' שָׁוֶה ')
      .replace(/(^|[\s"(])([בהולמכש])-(?=\d)/g, '$1$2')   // "ל-10" -> "ל10" -> "לעשר"
      .replace(/(\d{1,3})/g, (m, n) => numWords(+n))
      .replace(/\s*\+\s*/g, ' וְעוֹד ').replace(/\s+[−]\s+/g, ' פָּחוֹת ')
      .replace(/[—–]/g, ', ').replace(/[״"]/g, '').replace(/\s+/g, ' ').trim();
    return plainOnly || typeof pronounce !== 'function' ? out : pronounce(out);
  }
  // plain spelling (no niqqud): numbers and math words written the usual way
  function cleanPlain(text) {
    return clean(text, true).replace(/[\u0591-\u05C7]/g, '')
      .replace(/שתים(?! עשרה)/g, 'שתיים').replace(/שוה/g, 'שווה').replace(/ששים/g, 'שישים').replace(/חמשים/g, 'חמישים');
  }
  // Short sentences are read more reliably (Chrome cuts long utterances)
  function chunks(text) {
    const parts = text.split(/(?<=[.!?…:])\s+/).filter(Boolean);
    const out = [];
    for (const p of parts) {
      if (p.length <= 160) { out.push(p); continue; }
      let cur = '';
      for (const w of p.split(/(?<=,)\s+|\s+/)) { if ((cur + ' ' + w).length > 140) { out.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; }
      if (cur) out.push(cur);
    }
    return out;
  }
  // Same approach as the first version (which worked on Mac Chrome): one utterance, started directly.
  // Extra safety: if the vocalized (niqqud) text fails or never starts, read the plain text instead.
  let current = 0;
  function speakOnce(text, st, useVoice, id, onFail) {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'he-IL';
    if (useVoice && voice) { u.voice = voice; u.lang = voice.lang; }
    u.rate = st.rate || 0.9; u.pitch = 1.1;
    let started = false, failed = false;
    const fail = () => { if (failed || started || id !== current) return; failed = true; onFail && onFail(); };
    u.onstart = () => { started = true; };
    u.onerror = e => { if (e.error !== 'interrupted' && e.error !== 'canceled') fail(); };
    speechSynthesis.speak(u);
    if (onFail) setTimeout(() => { if (!started && id === current) { speechSynthesis.cancel(); fail(); } }, 2500);
  }
  function say(text) {
    const st = Store.get().settings;
    if (!ok || !st.tts || !text) return;
    try {
      if (!voice) pickVoice();
      const id = ++current;
      speechSynthesis.cancel();
      const fancy = clean(text), plain = cleanPlain(text);
      speakOnce(fancy, st, true, id, () => speakOnce(plain, st, false, id, null));
    } catch (e) { /* ignore */ }
  }
  return {
    say, clean,
    stop() { current++; if (ok) try { speechSynthesis.cancel(); } catch (e) { } },
    hasHebrew: () => !!voice, loaded: () => loaded, voiceName: () => (voice ? voice.name : ''), supported: ok
  };
})();

/* Text that mixes Hebrew with equations: keep each equation left-to-right so "8 + 3 = 11" never shows reversed */
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const MATH_RE = /(?:\d+|\?|_{2,})(?:\s*[+\-−=×÷<>]\s*(?:\d+|\?|_{2,}))+/g;
function richText(t) { return esc(t).replace(MATH_RE, m => `<bdi dir="ltr" class="math-inline">${m}</bdi>`); }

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
/* accessories the child bought for the helper, drawn on top of the owl */
const ACC_POS = { hat: [60, 22, 40], face: [60, 63, 44], neck: [60, 92, 26], hand: [110, 104, 30] };
function owlAccessories(acc) {
  acc = acc || (Store.get().helper.acc || {});
  return Object.entries(ACC_POS).map(([slot, [x, y, fs]]) => acc[slot] ? `<text x="${x}" y="${y}" font-size="${fs}" text-anchor="middle">${acc[slot]}</text>` : '').join('');
}
function owlSVG(size = 110, acc) {
  return `<svg class="owl" style="overflow:visible" viewBox="0 0 120 130" width="${size}" height="${Math.round(size * 130 / 120)}" aria-hidden="true">
  <ellipse cx="60" cy="124" rx="34" ry="5" fill="rgba(45,34,80,.12)"/>
  <g class="owl-body">
    <path d="M24 34 L30 8 L46 22 Z" fill="var(--owl1)"/><path d="M96 34 L90 8 L74 22 Z" fill="var(--owl1)"/>
    <path d="M20 52 Q20 16 60 16 Q100 16 100 52 L100 90 Q100 118 60 118 Q20 118 20 90 Z" fill="var(--owl1)"/>
    <ellipse cx="60" cy="88" rx="27" ry="25" fill="var(--owl3)"/>
    <path d="M47 80 q4 4 8 0 M63 80 q4 4 8 0 M51 92 q4 4 8 0 M61 92 q4 4 8 0 M55 103 q4 4 8 0" stroke="var(--owl4)" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <path d="M20 60 Q4 80 22 102 Z" fill="var(--owl2)" class="wing-l"/><path d="M100 60 Q116 80 98 102 Z" fill="var(--owl2)" class="wing-r"/>
    <circle cx="42" cy="49" r="17" fill="#fff"/><circle cx="78" cy="49" r="17" fill="#fff"/>
    <g class="owl-eyes"><circle cx="44" cy="51" r="8.5" fill="#2d2250"/><circle cx="80" cy="51" r="8.5" fill="#2d2250"/>
    <circle cx="47" cy="47.5" r="3" fill="#fff"/><circle cx="83" cy="47.5" r="3" fill="#fff"/></g>
    <path d="M53 63 L67 63 L60 74 Z" fill="#ffb02e"/>
    <circle cx="29" cy="68" r="5.5" fill="#ff9ec7" opacity=".75"/><circle cx="91" cy="68" r="5.5" fill="#ff9ec7" opacity=".75"/>
    <path d="M30 24 Q60 6 90 24" stroke="#ffc93c" stroke-width="5" fill="none" stroke-linecap="round"/>
    <circle cx="60" cy="13" r="5" fill="#ff6fa8"/>
    <path d="M48 118 l-4 6 M52 118 l0 7 M56 118 l4 6 M64 118 l-4 6 M68 118 l0 7 M72 118 l4 6" stroke="#ffb02e" stroke-width="3" stroke-linecap="round"/>
    ${owlAccessories(acc)}
  </g></svg>`;
}

/* Mascot with speech bubble. Returns { el, say(text), happy() } */
function mascot(text, size = 96) {
  const owlBox = h('div', { html: owlSVG(size) });
  const textEl = h('span');
  let plain = '';
  const sayBtn = h('button', { class: 'say-btn', title: 'הקריאי לי', onclick: () => Speech.say(plain) }, '🔊');
  const bubble = h('div', { class: 'bubble' }, sayBtn, textEl);
  const el = h('div', { class: 'mascot' }, owlBox, bubble);
  const api = {
    el,
    say(t, speak = true) {
      plain = t; textEl.innerHTML = richText(t);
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
const HN = () => (Store.get().helper.name || 'נומי').trim() || 'נומי';
const G = (male, female) => (Store.get().helper.gender === 'm' ? male : female);

/* ===== Levels (difficulty can be changed at any time) ===== */
const LEVELS = [
  { id: 1, icon: '🌱', name: 'קל', desc: 'עד 10', max: 10 },
  { id: 2, icon: '🌟', name: 'בינוני', desc: 'עד 20, עם מעבר עשרת', max: 20 },
  { id: 3, icon: '🔥', name: 'מאתגר', desc: 'עד 100, עם המרה ופריטה', max: 100 },
  { id: 4, icon: '🚀', name: 'אלופה', desc: 'עד 100 + שלושה מספרים ומספר חסר', max: 100 }
];
let LEVEL_OVERRIDE = null;
const level = () => LEVEL_OVERRIDE || Math.min(4, Math.max(1, Store.get().settings.level || 2));
const levelInfo = () => LEVELS[level() - 1];
function setLevel(n) {
  const st = Store.get(); st.settings.level = n; st.settings.max = LEVELS[n - 1].max; Store.save();
  if (typeof Gen !== 'undefined') Gen.cache = {};
  document.querySelectorAll('.level-chip').forEach(c => c.textContent = LEVELS[n - 1].icon + ' ' + LEVELS[n - 1].name);
  document.dispatchEvent(new Event('level-changed'));
}

/* ===== Helper look (colors of the owl) ===== */
const OWL_COLORS = {
  purple: ['#8e6cff', '#7454e6', '#e3d9ff', '#bba8ff'], pink: ['#ff77b4', '#e0559a', '#ffe0ef', '#ffb3d6'],
  blue: ['#46a8ff', '#2b86e0', '#dcefff', '#a3d2ff'], green: ['#3cc98a', '#24a66c', '#dcf7ea', '#9fe3c2'],
  orange: ['#ff9d45', '#e57c20', '#ffe9d4', '#ffc794'], teal: ['#2fc4c9', '#1d9fa4', '#d8f6f7', '#94e3e6']
};
function applyHelperColor() {
  const c = OWL_COLORS[Store.get().helper.color] || OWL_COLORS.purple;
  const r = document.documentElement.style;
  r.setProperty('--owl1', c[0]); r.setProperty('--owl2', c[1]); r.setProperty('--owl3', c[2]); r.setProperty('--owl4', c[3]);
}

/* ===== Screens registry + shared top bar ===== */
const Screens = {};
function topbar(title, opts = {}) {
  const back = opts.back === undefined ? 'home' : opts.back;
  const st = Store.get();
  const chip = opts.level ? h('button', { class: 'level-chip', title: 'רמת קושי', onclick: () => { Sound.click(); levelPicker(); } }, levelInfo().icon + ' ' + levelInfo().name) : null;
  return h('div', { class: 'topbar' },
    back ? h('button', { class: 'icon-btn', title: 'חזרה', onclick: () => { Sound.click(); App.go(back); } }, back === 'home' ? '🏠' : '➡️') : h('span', { style: { width: '54px' } }),
    h('h1', {}, title),
    chip,
    h('button', { class: 'icon-btn my-avatar', title: 'הפרופיל שלי', onclick: () => { Sound.click(); profileModal(); } }, st.avatar),
    h('div', { class: 'chip-stars' }, '⭐', h('span', { class: 'star-count' }, st.totalStars)));
}

/* ===== Modal helper ===== */
function modal(...content) {
  const opts = content[0] && !content[0].nodeType && typeof content[0] === 'object' ? content.shift() : {};
  const close = () => { wrap.remove(); };
  const box = h('div', { class: 'modal-box' }, opts.sticky ? null : h('button', { class: 'modal-x', title: 'סגירה', onclick: close }, '✕'), ...content);
  const wrap = h('div', { class: 'modal', onclick: e => { if (e.target === wrap && !opts.sticky) close(); } }, box);
  document.body.append(wrap);
  return { close, box };
}

function levelPicker() {
  const m = modal(h('h2', {}, 'בחרי רמת קושי'),
    h('p', { class: 'muted center' }, 'אפשר לשנות מתי שרוצים. השינוי מתחיל מהתרגיל הבא.'));
  LEVELS.forEach(L => m.box.append(h('button', { class: 'level-opt' + (L.id === level() ? ' on' : ''), onclick: () => {
    setLevel(L.id); Sound.magic(); FX.toast(`${L.icon} רמה: ${L.name} (${L.desc})`); m.close();
  } }, h('span', { class: 'ic' }, L.icon), h('b', {}, L.name), h('small', {}, L.desc))));
}

const AVATARS = ['🦄', '🐱', '🦊', '🐼', '🐰', '🦋', '🐬', '👸', '🧚‍♀️', '🐯', '🐨', '🐵', '🐲', '🦖', '🧜‍♀️', '🦸‍♀️', '🐙', '🐧', '🌈', '🚀'];
const HELPER_NAMES = ['נומי', 'ינשופי', 'פלפלת', 'זוהר', 'קשתית', 'מיצי'];

/* Profile: change my name, my character, and the helper's name and color — from any screen */
function profileModal() {
  const st = Store.get();
  const nameIn = h('input', { class: 'text', value: st.name, maxlength: 14 });
  const helperIn = h('input', { class: 'text', value: HN(), maxlength: 12 });
  const av = h('div', { class: 'picker' });
  AVATARS.forEach(a => av.append(h('button', { class: 'pick' + (a === st.avatar ? ' sel' : ''), onclick: e => {
    st.avatar = a; Store.save(); [...av.children].forEach(c => c.classList.remove('sel')); e.currentTarget.classList.add('sel');
    document.querySelectorAll('.my-avatar').forEach(x => x.textContent = a); Sound.pop();
  } }, a)));
  const sugg = h('div', { class: 'picker' });
  HELPER_NAMES.forEach(n => sugg.append(h('button', { class: 'pick small-pick', onclick: () => { helperIn.value = n; saveHelper(); } }, n)));
  const colors = h('div', { class: 'palette' });
  Object.entries(OWL_COLORS).forEach(([k, c]) => colors.append(h('button', { class: 'swatch' + (k === st.helper.color ? ' sel' : ''), style: { background: c[0] }, onclick: e => {
    st.helper.color = k; Store.save(); applyHelperColor(); [...colors.children].forEach(x => x.classList.remove('sel')); e.currentTarget.classList.add('sel'); Sound.pop();
  } })));
  const preview = h('div', { class: 'center', html: owlSVG(90) });
  const nqSeg = h('div', { class: 'seg no-nq' });
  [[true, 'עִם נִקּוּד'], [false, 'בלי ניקוד']].forEach(([v, l]) => nqSeg.append(h('button', { class: (st.settings.niqqud !== false) === v ? 'on' : '', onclick: e => {
    st.settings.niqqud = v; Store.save(); [...nqSeg.children].forEach(c => c.classList.remove('on')); e.currentTarget.classList.add('on'); Sound.click();
    if (v) Niqqud.refresh(); else App.reload();
  } }, l)));
  const genderSeg = h('div', { class: 'seg', style: { marginTop: '8px' } });
  [['f', 'היא (בת)'], ['m', 'הוא (בן)']].forEach(([g, l]) => genderSeg.append(h('button', { class: st.helper.gender === g ? 'on' : '', onclick: e => {
    st.helper.gender = g; Store.save(); [...genderSeg.children].forEach(c => c.classList.remove('on')); e.currentTarget.classList.add('on'); Sound.click();
  } }, l)));
  function saveHelper() {
    const v = helperIn.value.trim(); if (!v) return;
    st.helper.name = v; Store.save();
    document.querySelectorAll('.helper-name').forEach(x => x.textContent = v);
  }
  helperIn.addEventListener('input', saveHelper);
  nameIn.addEventListener('input', () => { const v = nameIn.value.trim(); if (v) { st.name = v; Store.save(); document.querySelectorAll('.kid-name').forEach(x => x.textContent = v); } });
  const m = modal(
    h('h2', {}, '✨ הפרופיל שלי'),
    h('div', { class: 'prof-sec' }, h('b', {}, 'השם שלי'), nameIn),
    h('div', { class: 'prof-sec' }, h('b', {}, 'אוֹתִיּוֹת עִם נִקּוּד'), nqSeg),
    h('div', { class: 'prof-sec' }, h('b', {}, 'הדמות שלי'), av),
    h('div', { class: 'prof-sec' }, h('b', {}, 'החבר/ה שעוזר/ת לי'), preview,
      h('div', { class: 'muted' }, 'איך קוראים לו/לה?'), helperIn, sugg, genderSeg,
      h('div', { class: 'muted', style: { marginTop: '8px' } }, 'איזה צבע?'), colors),
    h('div', { class: 'btn-row' }, h('button', { class: 'btn green', onclick: () => {
      m.close(); Speech.say(`שלום ${kidName()}! אני ${HN()}!`);
    } }, 'שמירה 👍')));
}

/* Help for parents when the device has no Hebrew voice */
function voiceHelp(open) {
  return h('details', { class: 'voice-note', open: open || null },
    h('summary', {}, '🔇 לא מצאתי במכשיר קול בעברית, אז ייתכן שההקראה לא תישמע טוב. איך מתקינים? (להורים)'),
    h('ul', {},
      h('li', {}, 'אייפד / אייפון: הגדרות ← נגישות ← תוכן מוקרא ← קולות ← עברית ← להוריד את "כרמית".'),
      h('li', {}, 'אנדרואיד: הגדרות ← נגישות (או ניהול כללי) ← פלט המרת טקסט לדיבור ← מנוע Google ← התקנת נתוני קול ← עברית.'),
      h('li', {}, 'מחשב Windows: הגדרות ← זמן ושפה ← דיבור ← הוספת קולות ← עברית. אחרי ההתקנה צריך לסגור ולפתוח מחדש את הדפדפן.'),
      h('li', {}, 'מק: הגדרות מערכת ← נגישות ← תוכן מוקרא ← קול המערכת ← ניהול קולות ← עברית (כרמית).'),
      h('li', {}, 'אחרי ההתקנה צריך לרענן את הדף. בפינת ההורים אפשר לבדוק את הקול ולשנות את מהירות ההקראה.')));
}
