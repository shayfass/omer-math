'use strict';
/* ===== Visual building blocks: number line, ten-frames, objects, base-ten blocks, butterfly ===== */

const SVGNS = 'http://www.w3.org/2000/svg';
function s(tag, attrs = {}, text) {
  const el = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  if (text != null) el.textContent = text;
  return el;
}

class NumberLine {
  constructor(parent, min, max, opts = {}) {
    this.min = min; this.max = max;
    this.count = max - min;
    this.step = opts.step || 44;
    this.pad = 26;
    this.W = this.pad * 2 + this.count * this.step;
    this.H = 150; this.base = 112;
    const svg = this.svg = s('svg', { class: 'numline', viewBox: `0 0 ${this.W} ${this.H}` });
    svg.style.minWidth = Math.min(this.W, (this.count + 1) * 30) + 'px';
    svg.append(s('line', { x1: this.pad - 10, y1: this.base, x2: this.W - this.pad + 10, y2: this.base, stroke: '#5b45b8', 'stroke-width': 4, 'stroke-linecap': 'round' }));
    this.bgs = {}; this.hits = {};
    for (let n = min; n <= max; n++) {
      const x = this.x(n);
      const hit = s('rect', { class: 'tick-hit', x: x - this.step / 2, y: 0, width: this.step, height: this.H });
      const bg = s('circle', { class: 'tick-bg', cx: x, cy: this.base + 24, r: 17 });
      svg.append(hit, bg);
      svg.append(s('line', { x1: x, y1: this.base - 9, x2: x, y2: this.base + 9, stroke: '#5b45b8', 'stroke-width': n % 5 === 0 ? 4 : 2.5 }));
      svg.append(s('text', { class: 'tick-label', x, y: this.base + 31 }, n));
      this.bgs[n] = bg; this.hits[n] = hit;
    }
    this.arcs = s('g'); svg.append(this.arcs);
    this.frog = s('text', { class: 'frog', x: this.x(min), y: this.base - 6 }, opts.emoji || '🐸');
    svg.append(this.frog);
    this.pos = min;
    this.wrap = h('div', { class: 'nl-wrap' }, svg);
    parent.append(this.wrap);
  }
  x(n) { return this.pad + (n - this.min) * this.step; }
  setFrog(n) {
    this.pos = n;
    this.frog.setAttribute('x', this.x(n)); this.frog.setAttribute('y', this.base - 6);
    this.scrollTo(n);
  }
  scrollTo(n) {
    const w = this.wrap; if (w.scrollWidth <= w.clientWidth) return;
    const ratio = this.svg.getBoundingClientRect().width / this.W;
    w.scrollLeft = this.x(n) * ratio - w.clientWidth / 2;
  }
  clearArcs() { this.arcs.innerHTML = ''; }
  mark(n, cls = 'mark') { if (this.bgs[n]) this.bgs[n].setAttribute('class', 'tick-bg ' + cls); }
  unmarkAll() { Object.values(this.bgs).forEach(b => b.setAttribute('class', 'tick-bg')); }
  onTap(cb) { for (const [n, hit] of Object.entries(this.hits)) hit.addEventListener('click', () => cb(+n)); }
  hopTo(n, label) {
    return new Promise(res => {
      const from = this.pos, x1 = this.x(from), x2 = this.x(n);
      const back = n < from;
      const hgt = 26 + Math.min(62, Math.abs(x2 - x1) * 0.32);
      const midX = (x1 + x2) / 2, topY = this.base - 14 - hgt;
      const path = s('path', { class: 'arc' + (back ? ' back' : ''), d: `M${x1} ${this.base - 12} Q${midX} ${topY - hgt * 0.6} ${x2} ${this.base - 12}` });
      path.style.opacity = 0;
      this.arcs.append(path);
      if (label !== false) {
        const d = n - from;
        this.arcs.append(s('text', { class: 'arc-label' + (back ? ' back' : ''), x: midX, y: topY - hgt * 0.15 - 4 }, label || (d > 0 ? '+' + d : '−' + (-d))));
      }
      Sound.hop();
      const dur = Math.min(900, 380 + Math.abs(n - from) * 50), t0 = performance.now();
      const frame = now => {
        const t = Math.min(1, (now - t0) / dur);
        const x = x1 + (x2 - x1) * t, y = this.base - 6 - 4 * (hgt + 10) * t * (1 - t);
        this.frog.setAttribute('x', x); this.frog.setAttribute('y', y);
        path.style.opacity = t;
        if (t < 1) requestAnimationFrame(frame);
        else { this.setFrog(n); res(); }
      };
      requestAnimationFrame(frame);
    });
  }
}

/* cells: array of up to 10 strings (dot classes) or '' */
function tenFrame(cells = [], opts = {}) {
  const f = h('div', { class: 'tenframe' + (opts.tap ? ' tap' : '') });
  f.cells = [];
  for (let i = 0; i < 10; i++) {
    const c = h('div', { class: 'cell' });
    if (cells[i]) { c.append(h('div', { class: 'dot ' + cells[i] })); c.classList.add('filled'); }
    f.cells.push(c); f.append(c);
  }
  return f;
}
function setCell(frame, i, cls, extra = 'pop') {
  const c = frame.cells[i]; c.innerHTML = '';
  if (cls) { c.append(h('div', { class: `dot ${cls} ${extra}` })); c.classList.add('filled'); }
  else c.classList.remove('filled');
  return c.firstChild;
}
/* Frames for a then b (b continues where a stops) */
function framesFor(parts) {
  const cells = [];
  for (const [n, cls] of parts) for (let i = 0; i < n; i++) cells.push(cls);
  const nFrames = Math.max(1, Math.ceil(cells.length / 10));
  const wrap = h('div', { class: 'frames' });
  const frames = [];
  for (let f = 0; f < nFrames; f++) { const fr = tenFrame(cells.slice(f * 10, f * 10 + 10)); frames.push(fr); wrap.append(fr); }
  wrap.frames = frames;
  wrap.dots = frames.flatMap(fr => fr.cells.map(c => c.firstChild).filter(Boolean));
  return wrap;
}

const OBJ_SETS = ['🍓', '🍎', '🧁', '⭐', '🐞', '🌸', '🍪', '🐠', '🎈', '🦋'];

function objectsGroup(n, emoji, opts = {}) {
  const g = h('div', { class: 'obj-group' });
  g.items = [];
  for (let i = 0; i < n; i++) {
    const o = h('button', { class: 'obj', type: 'button' }, emoji);
    g.items.push(o); g.append(o);
  }
  return g;
}

function baseTen(n, opts = {}) {
  const tens = Math.floor(n / 10), ones = n % 10;
  const set = h('div', { class: 'block-set' });
  set.rods = []; set.cubes = [];
  for (let i = 0; i < tens; i++) {
    const r = h('div', { class: 'rod' }); for (let k = 0; k < 10; k++) r.append(h('i'));
    set.rods.push(r); set.append(r);
  }
  const cubes = h('div', { class: 'cubes' });
  for (let i = 0; i < ones; i++) { const c = h('div', { class: 'cube' }); set.cubes.push(c); cubes.append(c); }
  if (ones) set.append(cubes);
  set.append(h('div', { class: 'block-label' }, opts.label != null ? opts.label : n));
  return set;
}

function butterfly(left, right, extraIdx) {
  const wingL = h('div', { class: 'wing l' }), wingR = h('div', { class: 'wing r' });
  for (let i = 0; i < left; i++) wingL.append(h('div', { class: 'dot a' }));
  for (let i = 0; i < right; i++) wingR.append(h('div', { class: 'dot ' + (extraIdx != null && i >= extraIdx ? 'c' : 'b') }));
  return h('div', { class: 'butterfly' }, wingL, h('div', { class: 'bodyb' }), wingR);
}

function eqLine(html) { return h('div', { class: 'eqline', html }); }

/* ===== Solving methods used by the practice helper =====
   Each method renders an interactive explanation into `stage` for a problem (a op b)
   without simply printing the answer — the child still finishes the last step. */
const METHOD_INFO = {
  line: { icon: '🐸', label: 'ציר מספרים' },
  make10: { icon: '🔟', label: 'משלימים ל-10' },
  frames: { icon: '🟣', label: 'מסגרת עשר' },
  doubles: { icon: '🦋', label: 'כפולות' },
  tens: { icon: '🧱', label: 'עשרות ואחדות' },
  objects: { icon: '🍓', label: 'סופרים חפצים' },
  back: { icon: '🐸', label: 'קופצים אחורה' },
  countup: { icon: '🪜', label: 'סופרים קדימה' },
  thru10: { icon: '🔟', label: 'חיסור דרך 10' },
  tensjump: { icon: '🦘', label: 'קפיצות של 10' },
  line10: { icon: '🦘', label: 'קופצים בעשרות' },
  groups: { icon: '🧺', label: 'קבוצות שוות' },
  skip: { icon: '🐰', label: 'ספירה בקפיצות' },
  array: { icon: '🟦', label: 'שורות וטורים' },
  swap: { icon: '🔄', label: 'הופכים את הסדר' },
  share: { icon: '🍪', label: 'מחלקים בשווה' },
  skipdiv: { icon: '🐰', label: 'כמה קפיצות?' },
  inverse: { icon: '✖️', label: 'חושבים בכפל' },
  backwards: { icon: '🔍', label: 'חושבים הפוך' },
  steps: { icon: '🪜', label: 'צעד אחרי צעד' },
  crossout: { icon: '❌', label: 'מוחקים חפצים' }
};

function methodsFor(a, op, b) {
  const m = []; const res = calc(a, op, b);
  if (op === '+') {
    const big = Math.max(a, b), small = Math.min(a, b);
    if (res > 20) {
      if (small >= 10) m.push('tensjump');
      m.push('tens');
      if (small < 10) m.push('line');
      if (small >= 10) m.push('line10');
      return m;
    }
    if (big < 10 && res > 10) m.push('make10');
    if (Math.abs(a - b) <= 1 && small > 0 && big <= 10) m.push('doubles');
    m.push('line');
    if (a >= 10 && b >= 10) m.push('tens');
    m.push('frames');
    if (res <= 12) m.push('objects');
    if (big >= 10 && small < 10 && !m.includes('tens')) m.push('tens');
    if (a === b && m.includes('doubles')) { m.splice(m.indexOf('doubles'), 1); m.unshift('doubles'); }
  } else if (op === '-') {
    if (a > 20) {
      if (b >= 10) m.push('tensjump');
      if (b > 0 && res <= 15) m.push('countup');
      if (b < 10) m.push('back');
      if (a % 10 >= b % 10) m.push('tens');
      if (b >= 10 && !m.includes('countup')) m.push('line10');
      return m;
    }
    if (b > 0 && b >= a / 2) m.push('countup');
    if (a > 10 && res < 10 && b > a - 10) m.push('thru10');
    m.push('back');
    if (a <= 15) m.push('crossout');
    if (a >= 10 && b >= 10) m.push('tens');
  } else if (op === '×') {
    m.push('groups', 'skip', 'array');
    if (a !== b) m.push('swap');
  } else {
    m.push('share', 'skipdiv', 'inverse');
  }
  return m;
}

const Methods = {
  /* Counting on along the number line, starting from the bigger number */
  line(stage, a, op, b, ui) {
    const big = Math.max(a, b), small = Math.min(a, b), res = a + b;
    const max = Math.max(10, Math.ceil((res + 1) / 5) * 5);
    const min = big > 20 ? Math.floor(big / 5) * 5 - 5 : 0;
    ui.explain(`מתחילים מהמספר הגדול — ${big}, וקופצים ${small} קפיצות קדימה. לחצי על הכפתור וספרי בקול!`);
    const nl = new NumberLine(stage, min, max);
    nl.setFrog(big); nl.mark(big);
    let hops = 0;
    const btn = h('button', { class: 'btn green' }, '🐸 קפיצה!');
    btn.onclick = async () => {
      if (hops >= small) return;
      btn.disabled = true; hops++;
      await nl.hopTo(big + hops);
      Speech.say(numWords(big + hops));
      btn.disabled = false;
      if (hops >= small) { btn.remove(); ui.explain(`קפצנו ${small} קפיצות. על איזה מספר הצפרדע עומדת? זו התשובה! 🎯`); }
      else btn.textContent = `🐸 קפיצה! (${hops}/${small})`;
    };
    stage.append(h('div', { class: 'btn-row' }, btn));
  },

  /* Make ten: move dots from the small number to fill the frame of the big number */
  make10(stage, a, op, b, ui) {
    const big = Math.max(a, b), small = Math.min(a, b), need = 10 - big, rest = small - need;
    ui.explain(`במסגרת יש ${big} נקודות ורודות. כמה חסר כדי למלא אותה ל-10? ${need}! נעביר ${need} כחולות.`);
    const fA = tenFrame(Array(big).fill('a')), fB = tenFrame(Array(small).fill('b'));
    stage.append(h('div', { class: 'frames' }, fA, fB));
    const eq = eqLine(`${big} + ${small}`); stage.append(eq);
    const btn = h('button', { class: 'btn pink' }, `✨ העבירי ${need} נקודות`);
    btn.onclick = async () => {
      btn.remove();
      for (let i = 0; i < need; i++) {
        const idx = small - 1 - i;
        const d = fB.cells[idx].firstChild; if (d) d.classList.add('gone');
        await sleep(260);
        setCell(fB, idx, '');
        setCell(fA, big + i, 'b'); Sound.pop();
        await sleep(160);
      }
      eq.innerHTML = `${big} + <span class="hl2">${need}</span> + ${rest} = <span class="hl">10</span> + ${rest} = <span class="q">?</span>`;
      ui.explain(`עכשיו יש 10 מלא ועוד ${rest}. כמה זה 10 ועוד ${rest}? 🤔`);
    };
    stage.append(h('div', { class: 'btn-row' }, btn));
  },

  /* Ten-frames: count on from the first number */
  frames(stage, a, op, b, ui) {
    ui.explain(`הנה ${a} נקודות ורודות ו-${b} נקודות כחולות. בואי נספור יחד — מתחילים מ-${a} וממשיכים!`);
    const fr = framesFor([[a, 'a'], [b, 'b']]);
    stage.append(fr);
    const btn = h('button', { class: 'btn blue' }, '🔢 ספרי איתי');
    btn.onclick = async () => {
      btn.disabled = true;
      fr.dots.slice(0, a).forEach(d => d.classList.add('lit'));
      if (a) { fr.dots[a - 1].textContent = a; Speech.say(numWords(a)); await sleep(900); }
      fr.dots.slice(0, a).forEach(d => d.classList.remove('lit'));
      for (let i = a; i < a + b; i++) {
        const d = fr.dots[i]; d.classList.add('lit'); d.textContent = i + 1; Sound.click();
        await sleep(650); d.classList.remove('lit');
      }
      fr.dots[a + b - 1].classList.add('lit');
      ui.explain('המספר האחרון שספרנו — זו התשובה! 🌟');
      btn.remove();
    };
    stage.append(h('div', { class: 'btn-row' }, btn));
  },

  /* Doubles and near doubles (butterfly wings are the same on both sides) */
  doubles(stage, a, op, b, ui) {
    const m = Math.min(a, b);
    if (a === b) {
      ui.explain(`${a} + ${a} זו כפולה! לפרפר יש ${a} נקודות בכל כנף. כמה בסך הכל?`);
      stage.append(butterfly(a, a));
      stage.append(eqLine(`${a} + ${a} = <span class="q">?</span>`));
    } else {
      ui.explain(`זה כמעט כפולה! ${Math.max(a, b)} זה ${m} ועוד 1. אז קודם ${m} + ${m}, ואז מוסיפים עוד 1 (הנקודה הצהובה).`);
      stage.append(butterfly(m, m + 1, m));
      stage.append(eqLine(`${a} + ${b} = <span class="hl">${m} + ${m}</span> + <span class="hl2">1</span> = <span class="q">?</span>`));
    }
  },

  /* Tens and ones with base-ten blocks */
  tens(stage, a, op, b, ui) {
    const ta = Math.floor(a / 10), oa = a % 10, tb = Math.floor(b / 10), ob = b % 10;
    if (op === '+') {
      ui.explain(`מפרקים לעשרות (מקלות כחולים) ולאחדות (קוביות כתומות). מחברים עשרות עם עשרות, ואחדות עם אחדות.`);
      stage.append(h('div', { class: 'blocks' }, baseTen(a), h('span', { class: 'big-op' }, '+'), baseTen(b)));
      stage.append(eqLine(`עשרות: <span class="hl2">${ta * 10} + ${tb * 10} = <span class="q">?</span></span>`));
      stage.append(eqLine(`אחדות: <span class="hl">${oa} + ${ob} = <span class="q">?</span></span>`));
      stage.append(h('div', { class: 'explain' }, 'ועכשיו מחברים את שתי התוצאות! 🧩'));
    } else {
      ui.explain(`ב-${a} יש ${ta} מקלות (עשרות) ו-${oa} קוביות (אחדות). מורידים ${tb} מקלות ו-${ob} קוביות. לחצי על הכפתור!`);
      const set = baseTen(a);
      stage.append(h('div', { class: 'blocks' }, set));
      const btn = h('button', { class: 'btn pink' }, `➖ הורידי ${b}`);
      btn.onclick = async () => {
        btn.remove();
        for (let i = 0; i < tb; i++) { set.rods[set.rods.length - 1 - i].classList.add('out'); Sound.pop(); await sleep(300); }
        for (let i = 0; i < ob; i++) { set.cubes[set.cubes.length - 1 - i].classList.add('out'); Sound.pop(); await sleep(220); }
        ui.explain('ספרי מה שנשאר: כמה מקלות (כל אחד 10) וכמה קוביות? 🧱');
      };
      stage.append(h('div', { class: 'btn-row' }, btn));
    }
  },

  /* Counting real things — tap each one to count */
  objects(stage, a, op, b, ui) {
    const e = pick(OBJ_SETS);
    ui.explain(`לחצי על כל ${e} כדי לספור אותם. כמה יש ביחד?`);
    const g1 = objectsGroup(a, e), g2 = objectsGroup(b, e);
    stage.append(h('div', { class: 'objects' }, g1, h('span', { class: 'big-op' }, '+'), g2));
    let count = 0;
    [...g1.items, ...g2.items].forEach(o => o.onclick = () => {
      if (o.classList.contains('counted')) return;
      count++; o.classList.add('counted'); o.append(h('span', { class: 'n' }, count));
      Sound.click(); Speech.say(numWords(count));
      if (count === a + b) ui.explain('ספרת את כולם! המספר האחרון הוא התשובה 🌟');
    });
  },

  /* Subtraction: jump backwards */
  back(stage, a, op, b, ui) {
    const max = Math.max(10, Math.ceil((a + 1) / 5) * 5);
    ui.explain(`מתחילים ב-${a} וקופצים ${b} קפיצות אחורה. לחצי וספרי!`);
    const lo = a - b, min = lo > 20 ? Math.floor(lo / 5) * 5 - 5 : 0;
    const nl = new NumberLine(stage, min, max);
    nl.setFrog(a); nl.mark(a);
    let hops = 0;
    const btn = h('button', { class: 'btn blue' }, '🐸 קפיצה אחורה');
    btn.onclick = async () => {
      if (hops >= b) return;
      btn.disabled = true; hops++;
      await nl.hopTo(a - hops);
      Speech.say(numWords(a - hops));
      btn.disabled = false;
      if (hops >= b) { btn.remove(); ui.explain(`קפצנו ${b} אחורה. איפה הצפרדע נחתה? 🎯`); }
      else btn.textContent = `🐸 קפיצה אחורה (${hops}/${b})`;
    };
    stage.append(h('div', { class: 'btn-row' }, btn));
  },

  /* Subtraction as "how far from b to a" */
  countup(stage, a, op, b, ui) {
    const max = Math.max(10, Math.ceil((a + 1) / 5) * 5);
    ui.explain(`טריק! במקום להוריד, נשאל: כמה צריך להוסיף ל-${b} כדי להגיע ל-${a}? הצפרדע מתחילה ב-${b}. ספרי את הקפיצות!`);
    const min = b > 20 ? Math.floor(b / 5) * 5 - 5 : 0;
    const nl = new NumberLine(stage, min, max);
    nl.setFrog(b); nl.mark(b); nl.mark(a, 'good');
    let hops = 0;
    const counter = h('div', { class: 'explain' }, 'קפיצות: 0');
    const btn = h('button', { class: 'btn green' }, '🐸 קפיצה קדימה');
    btn.onclick = async () => {
      if (b + hops >= a) return;
      btn.disabled = true; hops++;
      await nl.hopTo(b + hops, String(hops));
      counter.textContent = `קפיצות: ${hops}`; Speech.say(numWords(hops));
      btn.disabled = false;
      if (b + hops >= a) { btn.remove(); ui.explain(`הגענו ל-${a}! כמה קפיצות קפצנו? זו התשובה 🎯`); }
    };
    stage.append(counter, h('div', { class: 'btn-row' }, btn));
  },

  /* Subtraction through 10: first get down to 10, then the rest */
  thru10(stage, a, op, b, ui) {
    const first = a - 10, second = b - first;
    ui.explain(`מפרקים את ${b} לשני חלקים: קודם יורדים ל-10 (מורידים ${first}), ואז מורידים עוד ${second}.`);
    const nl = new NumberLine(stage, 0, 20);
    nl.setFrog(a); nl.mark(a); nl.mark(10, 'good');
    stage.append(eqLine(`${a} − ${b} = ${a} − <span class="hl">${first}</span> − <span class="hl2">${second}</span>`));
    const btn = h('button', { class: 'btn pink' }, `קפיצה 1: −${first} עד 10`);
    let stepN = 0;
    btn.onclick = async () => {
      btn.disabled = true;
      if (stepN === 0) {
        await nl.hopTo(10); stepN = 1; btn.textContent = `קפיצה 2: עוד −${second}`; btn.disabled = false;
        ui.explain(`הגענו ל-10! עכשיו מורידים עוד ${second}.`);
      } else {
        await nl.hopTo(10 - second); btn.remove();
        ui.explain('איפה הצפרדע עכשיו? זו התשובה! 🎯');
      }
    };
    stage.append(h('div', { class: 'btn-row' }, btn));
  },

  /* Cross out objects */
  crossout(stage, a, op, b, ui) {
    const e = pick(OBJ_SETS);
    ui.explain(`יש ${a} ${e}. לחצי על ${b} מהם כדי למחוק אותם. כמה נשארו?`);
    const g = objectsGroup(a, e);
    stage.append(h('div', { class: 'objects' }, g));
    let crossed = 0;
    const status = h('div', { class: 'explain' }, `מחקת 0 מתוך ${b}`);
    stage.append(status);
    g.items.forEach(o => o.onclick = () => {
      if (o.classList.contains('crossed') || crossed >= b) return;
      crossed++; o.classList.add('crossed'); Sound.pop();
      status.textContent = `מחקת ${crossed} מתוך ${b}`;
      if (crossed === b) ui.explain('יופי! עכשיו ספרי את מה שנשאר (בלי ה-✕). זו התשובה! 🌟');
    });
  }
};


/* ===== Methods for big numbers, multiplication and division ===== */
Object.assign(Methods, {
  /* 47 + 25: jump by tens, then by ones */
  tensjump(stage, a, op, b, ui) {
    const tens = Math.floor(b / 10), ones = b % 10, sign = op === '+' ? 1 : -1, s = op === '+' ? '+' : '−';
    ui.explain(`מפרקים את ${b} ל-${tens * 10} ו-${ones}. קודם קופצים ${tens} קפיצות של 10, ואחר כך עוד ${ones}.`);
    const chain = h('div', { class: 'step-chain' }, h('span', { class: 'st' }, a));
    stage.append(chain);
    let cur = a, k = 0;
    const btn = h('button', { class: 'btn green' }, `🦘 קפיצה של ${s}10`);
    btn.onclick = () => {
      Sound.hop();
      if (k < tens) {
        cur += sign * 10; k++;
        chain.append(` ${s}10 → `, h('span', { class: 'st' }, cur));
        Speech.say(numWords(cur));
        if (k === tens) btn.textContent = ones ? `🐸 עכשיו ${s}${ones}` : '🎯 סיימנו!';
      } else {
        btn.remove();
        if (ones) { chain.append(` ${s}${ones} → `, h('span', { class: 'st' }, '?')); ui.explain(`עכשיו רק ${cur} ${s} ${ones}. כמה זה? 🤔`); }
        else ui.explain(`הגענו ל-${cur}! זו התשובה 🎯`);
      }
    };
    stage.append(h('div', { class: 'btn-row' }, btn));
  },
  /* 30 + 40 or 70 − 30: count in tens like small numbers */
  line10(stage, a, op, b, ui) {
    const s = op === '+' ? '+' : '−';
    const at = Math.floor(a / 10), bt = Math.floor(b / 10), ao = a % 10, bo = b % 10;
    ui.explain(`טריק: ${a} זה ${at} עשרות ו-${ao} אחדות, ${b} זה ${bt} עשרות ו-${bo} אחדות. מחשבים עשרות עם עשרות, ואחדות עם אחדות.`);
    stage.append(eqLine(`עשרות: ${at} ${s} ${bt} = <span class="q">?</span> עשרות`));
    stage.append(eqLine(`אחדות: ${ao} ${s} ${bo} = <span class="q">?</span>`));
    if (op === '-' && ao < bo) stage.append(h('div', { class: 'explain' }, `אין מספיק אחדות (${ao} פחות ${bo})? פורטים עשרת אחת ל-10 אחדות: אז יש ${ao + 10} אחדות ועשרת אחת פחות.`));
    if (op === '+' && ao + bo >= 10) stage.append(h('div', { class: 'explain' }, `האחדות יצאו ${ao + bo}, יותר מ-10! מעבירים 10 מהן לעוד עשרת אחת.`));
  },
  /* a × b as a groups of b */
  groups(stage, a, op, b, ui) {
    const e = pick(OBJ_SETS);
    ui.explain(`${a} × ${b} זה ${a} קבוצות, ובכל קבוצה ${b} ${e}. כמה יש בסך הכל?`);
    const g = h('div', { class: 'groups' });
    for (let i = 0; i < a; i++) g.append(h('div', { class: 'group' }, e.repeat(b)));
    stage.append(g);
    if (a <= 10) stage.append(eqLine(Array(a).fill(b).join(' + ') + ' = <span class="q">?</span>'));
  },
  /* skip counting: b, 2b, 3b ... */
  skip(stage, a, op, b, ui) {
    ui.explain(`סופרים בקפיצות של ${b}, ${a} פעמים. לחצי על הארנב בכל קפיצה!`);
    const chain = h('div', { class: 'step-chain' }, h('span', { class: 'st' }, 0));
    stage.append(chain);
    let k = 0;
    const btn = h('button', { class: 'btn green' }, `🐰 קפיצה של ${b}`);
    btn.onclick = () => {
      k++; Sound.hop();
      if (k < a) { chain.append(' → ', h('span', { class: 'st' }, k * b)); Speech.say(numWords(k * b)); btn.textContent = `🐰 קפיצה ${k + 1} מתוך ${a}`; }
      else { chain.append(' → ', h('span', { class: 'st' }, '?')); btn.remove(); ui.explain(`זו הקפיצה האחרונה: ${(a - 1) * b} ועוד ${b}. לאן הארנב הגיע? 🎯`); }
    };
    stage.append(h('div', { class: 'btn-row' }, btn));
  },
  /* rows × columns */
  array(stage, a, op, b, ui) {
    ui.explain(`${a} שורות, ובכל שורה ${b} נקודות. אפשר לספור שורה אחרי שורה: ${b}, ${b * 2}...`);
    const arr = h('div', { class: 'array', style: { gridTemplateColumns: `repeat(${b}, 22px)` } });
    for (let i = 0; i < a * b; i++) arr.append(h('div', { class: 'dot ' + (Math.floor(i / b) % 2 ? 'b' : 'a') }));
    stage.append(h('div', { class: 'center' }, arr));
  },
  swap(stage, a, op, b, ui) {
    const lo = Math.min(a, b), hi = Math.max(a, b);
    ui.explain(`בכפל אפשר להפוך את הסדר: ${a} × ${b} זה בדיוק כמו ${b} × ${a}. לפעמים צד אחד קל יותר! למשל ${hi} קבוצות של ${lo}.`);
    stage.append(eqLine(`${a} × ${b} = ${b} × ${a} = <span class="q">?</span>`));
  },
  /* a ÷ b: share a things between b plates */
  share(stage, a, op, b, ui) {
    const e = pick(['🍪', '🍓', '🍬', '⭐', '🍎']);
    ui.explain(`יש ${a} ${e} ו-${b} צלחות. מחלקים בשווה: בכל לחיצה כל צלחת מקבלת אחד. כמה יהיו בכל צלחת?`);
    const left = h('div', { class: 'big-num' }, `${e} × ${a}`);
    const plates = h('div', { class: 'groups' });
    const pl = [];
    for (let i = 0; i < b; i++) { const p = h('div', { class: 'group' }); pl.push(p); plates.append(p); }
    stage.append(left, plates);
    let remaining = a;
    const btn = h('button', { class: 'btn orange' }, '🍽️ לחלק סיבוב');
    btn.onclick = () => {
      pl.forEach(p => p.append(e)); remaining -= b; Sound.pop();
      left.textContent = remaining ? `${e} × ${remaining}` : '✔';
      if (remaining <= 0) { btn.remove(); ui.explain('חילקנו הכל! ספרי כמה יש בצלחת אחת. זו התשובה 🎯'); }
    };
    stage.append(h('div', { class: 'btn-row' }, btn));
  },
  /* how many jumps of b reach a */
  skipdiv(stage, a, op, b, ui) {
    ui.explain(`כמה קפיצות של ${b} צריך כדי להגיע ל-${a}? לחצי על הארנב וספרי את הקפיצות.`);
    const chain = h('div', { class: 'step-chain' }, h('span', { class: 'st' }, 0));
    const counter = h('div', { class: 'explain' }, 'קפיצות: 0');
    stage.append(chain, counter);
    let k = 0;
    const btn = h('button', { class: 'btn green' }, `🐰 קפיצה של ${b}`);
    btn.onclick = () => {
      k++; Sound.hop(); chain.append(' → ', h('span', { class: 'st' }, k * b)); counter.textContent = `קפיצות: ${k}`;
      if (k * b >= a) { btn.remove(); ui.explain(`הגענו ל-${a}! כמה קפיצות היו? זו התשובה 🎯`); }
    };
    stage.append(h('div', { class: 'btn-row' }, btn));
  },
  inverse(stage, a, op, b, ui) {
    ui.explain(`חילוק הוא כפל הפוך! ${a} ÷ ${b} = ? זה כמו לשאול: ${b} כפול כמה שווה ${a}?`);
    stage.append(eqLine(`${b} × <span class="q">?</span> = ${a}`));
    const row = h('div', { class: 'step-chain' });
    for (let i = 1; i <= 10 && b * i <= a + b * 2; i++) row.append(h('span', { class: 'st' }, `${b}×${i}=${b * i}`), ' ');
    stage.append(h('div', { class: 'explain' }, 'רמז: לוח הכפל של ' + b), row);
  }
});

/* ===== Methods for whole problems (missing number, three numbers) ===== */
const PMETHODS = {
  backwards(stage, p, ui) {
    const [a, b] = p.nums, op = p.ops[0], r = probValue(p), missFirst = p.miss === 0;
    let text, eq, range = null;
    if (op === '+') {
      const known = missFirst ? b : a;
      text = `מה מסתתר? חושבים הפוך: כמה צריך להוסיף ל-${known} כדי להגיע ל-${r}? אפשר גם לחשב ${r} − ${known}.`;
      eq = `${r} − ${known} = <span class="q">?</span>`; range = [known, r];
    } else if (op === '-') {
      if (missFirst) { text = `איזה מספר, אם נוריד ממנו ${b}, יישאר ${r}? חושבים הפוך: ${r} + ${b}.`; eq = `${r} + ${b} = <span class="q">?</span>`; }
      else { text = `${a} פחות כמה נותן ${r}? כמה יש מ-${r} עד ${a}?`; eq = `${a} − ${r} = <span class="q">?</span>`; range = [r, a]; }
    } else if (op === '×') {
      const known = missFirst ? b : a;
      text = `${known} כפול כמה שווה ${r}? סופרים בקפיצות של ${known} עד שמגיעים ל-${r}.`;
      eq = `${r} ÷ ${known} = <span class="q">?</span>`;
    } else {
      if (missFirst) { text = `איזה מספר מחלקים ל-${b} ויוצא ${r}? חושבים הפוך: ${r} × ${b}.`; eq = `${r} × ${b} = <span class="q">?</span>`; }
      else { text = `לכמה מחלקים את ${a} כדי לקבל ${r}? ${r} כפול כמה זה ${a}?`; eq = `${a} ÷ ${r} = <span class="q">?</span>`; }
    }
    ui.explain(text);
    stage.append(eqLine(eq));
    if (range && range[1] - range[0] <= 20 && range[1] - range[0] > 0) {
      const [lo, hi] = range;
      const min = lo > 20 ? Math.floor(lo / 5) * 5 : 0, max = Math.max(10, Math.ceil((hi + 1) / 5) * 5);
      const nl = new NumberLine(stage, min, max);
      nl.setFrog(lo); nl.mark(lo); nl.mark(hi, 'good');
      let hops = 0;
      const btn = h('button', { class: 'btn green' }, '🐸 קפיצה');
      btn.onclick = async () => {
        if (lo + hops >= hi) return;
        btn.disabled = true; hops++; await nl.hopTo(lo + hops, String(hops)); btn.disabled = false;
        if (lo + hops >= hi) { btn.remove(); ui.explain('כמה קפיצות קפצנו? זה המספר שהסתתר! 🔍'); }
      };
      stage.append(h('div', { class: 'btn-row' }, btn));
    }
  },
  steps(stage, p, ui) {
    const [a, b, c] = p.nums, [o1, o2] = p.ops, v1 = calc(a, o1, b);
    ui.explain(`פותרים צעד אחרי צעד, לפי הסדר. קודם ${a} ${opSym(o1)} ${b}, ואחר כך ממשיכים.`);
    const e1 = eqLine(`צעד 1: ${a} ${opSym(o1)} ${b} = <span class="q">?</span>`);
    stage.append(e1);
    const btn = h('button', { class: 'btn blue' }, '👀 הראי לי את צעד 1');
    btn.onclick = () => {
      btn.remove(); Sound.magic();
      e1.innerHTML = `צעד 1: ${a} ${opSym(o1)} ${b} = <span class="hl">${v1}</span>`;
      stage.append(eqLine(`צעד 2: ${v1} ${opSym(o2)} ${c} = <span class="q">?</span>`));
      ui.explain(`יצא ${v1}. עכשיו צעד 2: ${v1} ${opSym(o2)} ${c}. כמה זה?`);
    };
    stage.append(h('div', { class: 'btn-row' }, btn));
  }
};
