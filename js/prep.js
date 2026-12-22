'use strict';
/* ===== Test prep (grade 2 math): built from the class worksheets.
   Each station starts with the exact exercises from the worksheet, then adds new ones of the same kind. ===== */

const plainNum = n => String(numWords(n)).replace(/[\u0591-\u05C7]/g, '');
const evenRand = (lo, hi) => { let n; do { n = rand(lo, hi); } while (n % 2); return n; };

const PREP = [
  {
    id: 'solve', icon: '✏️', title: 'פתרו', sub: '42 + 10, 7 + 8 − 5',
    tip: 'בתרגיל עם שלושה מספרים פותרים לפי הסדר, משמאל לימין: קודם 7 + 8, ואז ממשיכים.',
    originals: () => [
      { t: 'calc', p: { nums: [42, 10], ops: ['+'], miss: null } }, { t: 'calc', p: { nums: [68, 60], ops: ['-'], miss: null } },
      { t: 'calc', p: { nums: [18, 12], ops: ['-'], miss: null } }, { t: 'calc', p: { nums: [7, 8, 5], ops: ['+', '-'], miss: null } },
      { t: 'calc', p: { nums: [14, 8, 31], ops: ['-', '+'], miss: null } }],
    extra() {
      const k = rand(0, 3);
      if (k === 0) { const a = rand(11, 79); return { t: 'calc', p: { nums: [a, pick([10, 20, 30])], ops: ['+'], miss: null } }; }
      if (k === 1) { const t = rand(2, 9) * 10, o = rand(1, 9); return { t: 'calc', p: { nums: [t + o, t], ops: ['-'], miss: null } }; }
      if (k === 2) { const a = rand(13, 19), b = rand(10, a); return { t: 'calc', p: { nums: [a, b], ops: ['-'], miss: null } }; }
      for (;;) {
        const a = rand(4, 15), b = rand(2, 9), c = rand(2, 30), o1 = pick(['+', '-']), o2 = pick(['+', '-']);
        const v1 = calc(a, o1, b), v2 = calc(v1, o2, c);
        if (v1 >= 0 && v2 >= 0 && v2 <= 60) return { t: 'calc', p: { nums: [a, b, c], ops: [o1, o2], miss: null } };
      }
    }
  },
  {
    id: 'seq', icon: '🔢', title: 'השלימו סדרות', sub: '16, 18, __, __, 24',
    tip: 'בודקים בכמה המספרים עולים או יורדים כל פעם, וממשיכים באותו צעד.',
    originals: () => [{ t: 'seq', terms: [16, 18, null, null, 24, 26] }, { t: 'seq', terms: [65, null, null, 50, 45, 40] }],
    extra() {
      const d = pick([2, 5, 10, 3, -2, -5, -10, 4]);
      const s = d > 0 ? rand(0, 99 - 5 * d) : rand(-5 * d, 99);
      const terms = Array.from({ length: 6 }, (_, i) => s + i * d);
      const at = rand(1, 3); terms[at] = null; terms[at + 1] = null;
      return { t: 'seq', terms, full: Array.from({ length: 6 }, (_, i) => s + i * d) };
    }
  },
  {
    id: 'to20', icon: '⭕', title: 'השלימו ל-20', sub: 'מוסיפים עיגולים עד 20',
    tip: 'מסגרת של 20 = שתי מסגרות של 10. סופרים כמה מקומות ריקים נשארו.',
    originals: () => [{ t: 'to20', n: 13 }],
    extra: () => ({ t: 'to20', n: rand(5, 18) })
  },
  {
    id: 'missing', icon: '🔍', title: 'מספרים חסרים', sub: '7 + □ = 19',
    tip: 'חושבים הפוך: 7 + □ = 19 זה כמו לשאול כמה חסר מ-7 עד 19.',
    originals: () => [
      { t: 'calc', p: { nums: [7, 12], ops: ['+'], miss: 1 } }, { t: 'calc', p: { nums: [14, 6], ops: ['+'], miss: 1 } },
      { t: 'calc', p: { nums: [15, 6], ops: ['-'], miss: 1 } }, { t: 'calc', p: { nums: [8, 0], ops: ['-'], miss: 1 } }],
    extra() {
      if (Math.random() < 0.5) { const a = rand(3, 15), r = rand(a + 2, 20); return { t: 'calc', p: { nums: [a, r - a], ops: ['+'], miss: 1 } }; }
      const a = rand(8, 20), b = rand(1, a); return { t: 'calc', p: { nums: [a, b], ops: ['-'], miss: 1 } };
    }
  },
  {
    id: 'compare', icon: '⚖️', title: 'גדול, קטן או שווה', sub: '14 + 5 ○ 14 + 8',
    tip: 'טריק: אם המספר הראשון זהה, מספיק להשוות את המספר השני! 14 + 5 קטן מ-14 + 8.',
    originals: () => [{ t: 'compare', L: [14, '+', 5], R: [14, '+', 8] }, { t: 'compare', L: [30, '-', 3], R: [30, '-', 6] }],
    extra() {
      const k = rand(0, 2), a = rand(10, 40);
      if (k === 0) return { t: 'compare', L: [a, '+', rand(1, 9)], R: [a, '+', rand(1, 9)] };
      if (k === 1) return { t: 'compare', L: [a, '-', rand(1, 9)], R: [a, '-', rand(1, 9)] };
      const x = rand(2, 9), y = rand(2, 9); return { t: 'compare', L: [a, '+', x], R: [a + x - y + rand(-1, 1), '+', y] };
    }
  },
  {
    id: 'sign', icon: '➕', title: 'סימן הפעולה', sub: '12 □ 5 = 17',
    tip: 'אם התוצאה גדולה מהמספר הראשון, חיברנו (+). אם קטנה, חיסרנו (−).',
    originals: () => [{ t: 'sign', a: 12, op: '+', b: 5 }, { t: 'sign', a: 17, op: '-', b: 5 }],
    extra() { const op = pick(['+', '-']); const a = rand(6, 40), b = rand(1, op === '-' ? Math.min(a - 1, 20) : 20); return { t: 'sign', a, op, b }; }
  },
  {
    id: 'words', icon: '🔤', title: 'מילים ומספרים', sub: 'תשע עשרה = 19',
    tip: 'קודם העשרות (עשרים, שלושים, ארבעים...), ואחר כך האחדות.',
    originals: () => [{ t: 'words', n: 19, dir: 'w2d' }, { t: 'words', n: 80, dir: 'w2d' }, { t: 'words', n: 66, dir: 'w2d' }],
    extra: () => ({ t: 'words', n: rand(11, 99), dir: Math.random() < 0.7 ? 'w2d' : 'd2w' })
  },
  {
    id: 'even', icon: '👯', title: 'תוצאה זוגית', sub: 'הקיפו את הזוגיים',
    tip: 'מספר זוגי נגמר ב-0, 2, 4, 6 או 8. פותרים כל תרגיל ובודקים את הספרה האחרונה.',
    originals: () => [{ t: 'even', ex: [[9, '+', 16], [31, '+', 1], [13, '+', 13]] }],
    extra() {
      const ex = [];
      while (ex.length < 3) { const a = rand(3, 40), b = rand(1, 20), op = pick(['+', '-']); if (op === '-' && b > a) continue; ex.push([a, op, b]); }
      if (!ex.some(e => calc(...e) % 2 === 0)) ex[0] = [10, '+', 10];
      return { t: 'even', ex };
    }
  },
  {
    id: 'between', icon: '📍', title: 'מספר בין...', sub: 'זוגי בין 80 ל-90',
    tip: 'בין 80 ל-90 יש את 81, 82... 89. זוגיים: 82, 84, 86, 88.',
    originals: () => [{ t: 'between', lo: 80, hi: 90, par: 'even' }],
    extra() { const lo = rand(1, 8) * 10 + pick([0, 0, 5]); return { t: 'between', lo, hi: lo + 10, par: pick(['even', 'odd']) }; }
  },
  {
    id: 'family', icon: '👨‍👩‍👧', title: 'משפחת תרגילים', sub: '9, 8, 17: ארבעה תרגילים',
    tip: 'עם 3 מספרים אפשר לכתוב 2 תרגילי חיבור ו-2 תרגילי חיסור. המספר הגדול הוא תמיד התוצאה בחיבור, והמספר הראשון בחיסור.',
    originals: () => [{ t: 'family', a: 9, b: 8 }],
    extra() { const a = rand(3, 15); let b; do { b = rand(2, 15); } while (b === a); return { t: 'family', a, b }; }
  },
  {
    id: 'story', icon: '📖', title: 'בעיות מילוליות', sub: 'תרגיל ותשובה',
    tip: 'קוראים לאט, מחפשים את המילה הרומזת (נשארו = מחסרים, יחד = מחברים), כותבים תרגיל ופותרים.',
    originals: () => [
      { t: 'story', text: 'בסלסלה יש 18 תותים. נועה אכלה 4 תותים. כמה תותים נשארו בסלסלה?', clue: 'נשארו', e: '🍓', nums: [18, 4], op: '-' },
      { t: 'story', text: 'לנעמה יש 7 מדבקות. לאחותה יש 8 מדבקות. כמה מדבקות יש לשתיהן יחד?', clue: 'יחד', e: '⭐', nums: [7, 8], op: '+' }],
    extra() {
      const P = pick(WP_NAMES); const f = P[1], n = P[0];
      const it = pick(WP_ITEMS);
      if (Math.random() < 0.5) {
        const a = rand(9, 30), b = rand(2, Math.min(9, a - 1));
        return { t: 'story', text: `ל${n} היו ${a} ${it.n}. ${n} ${f ? 'נתנה' : 'נתן'} ${b} ${it.n} ${f ? 'לחברה' : 'לחבר'}. כמה ${it.n} נשארו ל${n}?`, clue: 'נשארו', e: it.e, nums: [a, b], op: '-' };
      }
      const a = rand(5, 20), b = rand(3, 15);
      return { t: 'story', text: `ל${n} יש ${a} ${it.n}, ולאח ${f ? 'שלה' : 'שלו'} יש ${b} ${it.n}. כמה ${it.n} יש לשניהם יחד?`, clue: 'יחד', e: it.e, nums: [a, b], op: '+' };
    }
  }
];

/* the correct answer as text (shown after a wrong answer in the practice test) */
function prepAnswerText(it) {
  if (it.t === 'calc') return String(probAnswer(it.p));
  if (it.t === 'seq') { const full = it.full || (it.terms[0] === 65 ? [65, 60, 55, 50, 45, 40] : [16, 18, 20, 22, 24, 26]); return full.join(', '); }
  if (it.t === 'to20') return `${20 - it.n} (כי ${it.n} + ${20 - it.n} = 20)`;
  if (it.t === 'compare') { const l = calc(...it.L), r = calc(...it.R); return `${l} ${l > r ? '>' : l < r ? '<' : '='} ${r}`; }
  if (it.t === 'sign') return `${it.a} ${opSym(it.op)} ${it.b} = ${calc(it.a, it.op, it.b)}`;
  if (it.t === 'words') return `${plainNum(it.n)} = ${it.n}`;
  if (it.t === 'even') return it.ex.filter(e => calc(...e) % 2 === 0).map(e => `${e[0]} ${opSym(e[1])} ${e[2]} = ${calc(...e)}`).join(', ');
  if (it.t === 'between') { const a = []; for (let x = it.lo + 1; x < it.hi; x++) if ((x % 2 === 0) === (it.par === 'even')) a.push(x); return a.join(', '); }
  if (it.t === 'family') { const c = it.a + it.b; return `${it.a} + ${it.b} = ${c}, ${it.b} + ${it.a} = ${c}, ${c} − ${it.a} = ${it.b}, ${c} − ${it.b} = ${it.a}`; }
  if (it.t === 'story') return `${it.nums[0]} ${opSym(it.op)} ${it.nums[1]} = ${calc(it.nums[0], it.op, it.nums[1])}`;
  return '';
}

/* ---------- rendering one exercise of any kind; calls done(firstTry) when solved ---------- */
function renderPrepItem(card, it, m, done, opts = {}) {
  card.innerHTML = '';
  let tries = 0;
  const fail = (msg) => { tries++; Sound.wrong(); m.say(msg || pick(ENCOURAGE)); if (opts.test) finish(false); };
  let finished = false;
  const finish = ok => { if (finished) return; finished = true; [...card.children].forEach(c => { c.style.pointerEvents = 'none'; }); done(ok && tries === 0, tries); };
  const win = (msg) => { Sound.correct(); Cheer.maybe(); countDay(tries === 0); Daily.bump('solve'); if (!opts.test) m.say(msg || pick(PRAISE)); finish(true); };
  const numPad = (onNum) => {
    let typed = '';
    const api = { set(v) { typed = v; onNum.show(typed); }, typedReset() { typed = ''; } };
    const mic = Voice.button(n => { api.set(String(n)); setTimeout(() => onNum.check(typed), 300); });
    card.append(makeKeypad(d => { if (typed.length < 3) api.set(typed === '0' ? String(d) : typed + d); }, () => api.set(typed.slice(0, -1)), () => typed && onNum.check(typed), mic));
    return api;
  };
  /* wrong taps on answer buttons count as tries (and end the question in a test) */
  const watchWrong = row => { row.addEventListener('click', e => { if (e.target.classList.contains('wrong')) { tries++; if (opts.test) finish(false); } }); return row; };
  const hintBtn = (fn) => { if (opts.test) return; const b = h('button', { class: 'btn small yellow' }, `💡 רמז`); b.onclick = () => { b.remove(); fn(); }; card.append(h('div', { class: 'btn-row' }, b)); };

  if (it.t === 'calc') {
    const p = it.p, ans = probAnswer(p);
    const box = h('span', { class: 'answer-box' }, '?');
    card.append(probEl(p, box)); Speech.say(probWords(p));
    const pad = numPad({ show: v => { box.textContent = v || '?'; box.className = 'answer-box'; }, check: v => {
      if (+v === ans) { box.className = 'answer-box ok'; box.textContent = ans; win(); }
      else { box.classList.add('bad'); setTimeout(() => pad.set(''), 600); fail(); }
    } });
    const stage = h('div', { class: 'method-stage' }), ex = h('div', { class: 'explain' });
    hintBtn(() => { card.append(stage); stage.append(ex); runMethod(methodsForProblem(p)[0], stage, p, { explain(t) { ex.innerHTML = richText(t); Speech.say(t); } }); });
  }

  else if (it.t === 'seq') {
    const full = it.full || (() => { const d = (it.terms[5] - it.terms[4]) || (it.terms[1] - it.terms[0]); const base = it.terms.find(x => x != null); const i0 = it.terms.indexOf(base); return it.terms.map((_, i) => base + (i - i0) * d); })();
    const blanks = it.terms.map((x, i) => (x == null ? i : -1)).filter(i => i >= 0);
    let k = 0;
    const row = h('div', { class: 'seq' });
    const cells = it.terms.map(x => h('span', { class: x == null ? 'q' : '' }, x == null ? '__' : x));
    row.append(...cells);
    card.append(h('div', { class: 'lesson-q' }, 'השלימו את המספרים בסדרה:'), row);
    Speech.say('השלימו את המספרים בסדרה');
    const mark = () => cells.forEach((c, i) => c.classList.toggle('active-blank', i === blanks[k]));
    mark();
    const pad = numPad({ show: v => { cells[blanks[k]].textContent = v || '__'; }, check: v => {
      if (+v === full[blanks[k]]) {
        cells[blanks[k]].className = 'ok-cell'; cells[blanks[k]].textContent = full[blanks[k]]; Sound.pop(); k++; pad.typedReset();
        if (k >= blanks.length) { const d = full[1] - full[0]; win(`נכון! הסדרה ${d > 0 ? 'עולה' : 'יורדת'} ב-${Math.abs(d)} כל פעם`); } else mark();
      } else { pad.set(''); fail('נסי שוב: בכמה המספרים משתנים כל פעם? 🤔'); }
      if (k < blanks.length) mark();
    } });
    hintBtn(() => { const d = full[1] - full[0]; m.say(`רמז: כל פעם ${d > 0 ? 'מוסיפים' : 'מורידים'} ${Math.abs(d)}`); });
  }

  else if (it.t === 'to20') {
    const need = 20 - it.n;
    card.append(h('div', { class: 'lesson-q' }, `יש ${it.n} עיגולים. השלימו ל-20 עיגולים: לחצו על מקום ריק כדי לצייר עיגול`));
    Speech.say(`יש ${it.n} עיגולים. השלימו לעשרים`);
    const cells = Array(20).fill(''); for (let i = 0; i < it.n; i++) cells[i] = 'a';
    const f1 = tenFrame(cells.slice(0, 10), { tap: true }), f2 = tenFrame(cells.slice(10), { tap: true });
    card.append(h('div', { class: 'frames' }, f1, f2));
    let added = 0;
    const counter = h('div', { class: 'explain' }, 'הוספת 0 עיגולים');
    card.append(counter);
    [...f1.cells, ...f2.cells].forEach((c, i) => c.addEventListener('click', () => {
      if (c.classList.contains('filled') || finished) return;
      added++; setCell(i < 10 ? f1 : f2, i % 10, 'b'); c.firstChild.textContent = added; Sound.pop();
      counter.textContent = `הוספת ${added} עיגולים`;
      if (it.n + added === 20) {
        card.append(h('div', { class: 'lesson-q' }, 'כמה עיגולים הוספת?'));
        card.append(watchWrong(choiceRow(choicesFor(need, 3, 0, 20), need, () => win(`נכון! ${it.n} + ${need} = 20`), m)));
      }
    }));
    hintBtn(() => m.say(`רמז: ספרי את המקומות הריקים. ${it.n >= 10 ? 'המסגרת הראשונה מלאה, אז מסתכלים רק על השנייה.' : ''}`));
  }

  else if (it.t === 'compare') {
    const lv = calc(...it.L), rv = calc(...it.R);
    const ans = lv > rv ? '>' : lv < rv ? '<' : '=';
    const mid = h('div', { class: 'scale-mid' }, '?');
    card.append(h('div', { class: 'lesson-q' }, 'רשמו את הסימן המתאים: < , > , ='),
      h('div', { class: 'scale' }, h('div', { class: 'pan' }, `${it.L[0]} ${opSym(it.L[1])} ${it.L[2]}`), mid, h('div', { class: 'pan' }, `${it.R[0]} ${opSym(it.R[1])} ${it.R[2]}`)));
    card.append(h('div', { class: 'muted center' }, 'הפה של התנין 🐊 פתוח תמיד לצד הגדול'));
    Speech.say('איזה סימן מתאים? גדול, קטן או שווה?');
    const row = choiceRow(['<', '=', '>'], ans, () => { mid.textContent = ans; win(`נכון! ${lv} ${ans} ${rv}`); }, m);
    watchWrong(row);
    card.append(row);
    hintBtn(() => m.say(it.L[0] === it.R[0] ? `רמז: המספר הראשון זהה (${it.L[0]}), אז משווים רק את ${it.L[2]} ו-${it.R[2]}` : `רמז: חשבי כל צד: ${it.L[0]} ${opSym(it.L[1])} ${it.L[2]} = ?`));
  }

  else if (it.t === 'sign') {
    const res = calc(it.a, it.op, it.b);
    const hole = h('span', { class: 'answer-box' }, '?');
    card.append(h('div', { class: 'lesson-q' }, 'השלימו את סימן הפעולה (+ או −):'),
      h('div', { class: 'problem' }, h('span', {}, it.a), hole, h('span', {}, it.b), h('span', { class: 'eq' }, '='), h('span', {}, res)));
    Speech.say(`${numWords(it.a)} מה ${numWords(it.b)} שָׁוֶה ${numWords(res)}?`);
    const row = choiceRow(['+', '−'], opSym(it.op), () => { hole.textContent = opSym(it.op); hole.className = 'answer-box ok'; win(res > it.a ? `נכון! ${res} גדול מ-${it.a}, אז חיברנו` : `נכון! ${res} קטן מ-${it.a}, אז חיסרנו`); }, m);
    row.classList.add('sign-choices');
    watchWrong(row);
    card.append(row);
    hintBtn(() => m.say(`רמז: ${res} ${res > it.a ? 'גדול' : 'קטן'} מ-${it.a}. המספר ${res > it.a ? 'גדל' : 'קטן'}...`));
  }

  else if (it.t === 'words') {
    const w = plainNum(it.n);
    if (it.dir === 'w2d') {
      const box = h('span', { class: 'answer-box' }, '?');
      card.append(h('div', { class: 'lesson-q' }, 'כתבו בספרות:'), h('div', { class: 'big-word' }, w), h('div', { class: 'problem' }, box));
      Speech.say(w);
      const pad = numPad({ show: v => { box.textContent = v || '?'; box.className = 'answer-box'; }, check: v => {
        if (+v === it.n) { box.className = 'answer-box ok'; win(`נכון! ${w} = ${it.n}`); } else { box.classList.add('bad'); setTimeout(() => pad.set(''), 600); fail(); }
      } });
      hintBtn(() => m.say(it.n >= 20 ? `רמז: "${plainNum(Math.floor(it.n / 10) * 10)}" זה ${Math.floor(it.n / 10)} עשרות` : 'רמז: "עשרה" בסוף אומר שזה בין 11 ל-19'));
    } else {
      const opts2 = shuffle([it.n, ...choicesFor(it.n, 4, 10, 99).filter(x => x !== it.n).slice(0, 2)]).map(plainNum);
      card.append(h('div', { class: 'lesson-q' }, 'איך כותבים במילים?'), h('div', { class: 'big-num' }, it.n));
      const row = choiceRow(opts2, w, () => win(), m);
      row.classList.add('word-choices');
      watchWrong(row);
      card.append(row);
    }
  }

  else if (it.t === 'even') {
    const sel = new Set();
    card.append(h('div', { class: 'lesson-q' }, 'סמנו את התרגילים שהתוצאה שלהם זוגית (אפשר יותר מאחד):'));
    Speech.say('סמנו את התרגילים שהתוצאה שלהם זוגית');
    const row = h('div', { class: 'even-cards' });
    it.ex.forEach((e, i) => {
      const b = h('button', { class: 'even-card' }, `${e[0]} ${opSym(e[1])} ${e[2]}`);
      b.onclick = () => { if (finished) return; sel.has(i) ? sel.delete(i) : sel.add(i); b.classList.toggle('on'); Sound.click(); };
      row.append(b);
    });
    card.append(row);
    card.append(h('div', { class: 'btn-row' }, h('button', { class: 'btn green big', onclick: () => {
      const right = it.ex.map((e, i) => (calc(...e) % 2 === 0 ? i : -1)).filter(i => i >= 0);
      if (right.length === sel.size && right.every(i => sel.has(i))) {
        row.querySelectorAll('.even-card').forEach((b, i) => b.textContent += ` = ${calc(...it.ex[i])}`);
        win(`נכון! ${right.map(i => calc(...it.ex[i])).join(', ')} ${right.length > 1 ? 'זוגיים' : 'זוגי'}`);
      } else fail('עוד לא. פתרי כל תרגיל ובדקי אם התוצאה נגמרת ב-0, 2, 4, 6 או 8');
    } }, '✔ בדיקה')));
    hintBtn(() => m.say(`רמז: ${it.ex[0][0]} ${opSym(it.ex[0][1])} ${it.ex[0][2]} = ${calc(...it.ex[0])}. האם ${calc(...it.ex[0])} זוגי?`));
  }

  else if (it.t === 'between') {
    const pw = it.par === 'even' ? 'זוגי' : 'אי-זוגי';
    const box = h('span', { class: 'answer-box' }, '?');
    card.append(h('div', { class: 'lesson-q' }, `כתבו מספר ${pw} בין ${it.lo} ל-${it.hi}:`), h('div', { class: 'problem' }, box));
    Speech.say(`כתבו מספר ${pw} בין ${plainNum(it.lo)} ל${plainNum(it.hi)}`);
    const pad = numPad({ show: v => { box.textContent = v || '?'; box.className = 'answer-box'; }, check: v => {
      const n = +v;
      if (n > it.lo && n < it.hi && (n % 2 === 0) === (it.par === 'even')) {
        const all = []; for (let x = it.lo + 1; x < it.hi; x++) if ((x % 2 === 0) === (it.par === 'even')) all.push(x);
        box.className = 'answer-box ok'; win(`נכון! אפשר גם: ${all.filter(x => x !== n).join(', ')}`);
      } else { box.classList.add('bad'); setTimeout(() => pad.set(''), 600); fail(n <= it.lo || n >= it.hi ? `המספר צריך להיות גדול מ-${it.lo} וקטן מ-${it.hi}` : `${n} הוא לא ${pw}. בדקי את הספרה האחרונה`); }
    } });
    hintBtn(() => m.say(`רמז: המספרים בין ${it.lo} ל-${it.hi} הם ${it.lo + 1}, ${it.lo + 2}, ${it.lo + 3}... ${pw} נגמר ב-${it.par === 'even' ? '0, 2, 4, 6, 8' : '1, 3, 5, 7, 9'}`));
  }

  else if (it.t === 'family') {
    const c = it.a + it.b, nums = shuffle([it.a, it.b, c]);
    card.append(h('div', { class: 'lesson-q' }, `בעזרת המספרים ${nums.join(', ')} כתבו 2 תרגילי חיבור ו-2 תרגילי חיסור`),
      h('div', { class: 'muted center' }, 'לחצו על משבצת כדי להחליף את המספר שבה'));
    Speech.say('כתבו שני תרגילי חיבור ושני תרגילי חיסור');
    const rows = ['+', '+', '-', '-'].map(op => {
      const slots = [0, 1, 2].map(() => ({ v: null, el: h('button', { class: 'brick hole' }, '?') }));
      slots.forEach(s => s.el.onclick = () => { if (finished) return; const i = s.v == null ? 0 : (nums.indexOf(s.v) + 1) % 3; s.v = nums[i]; s.el.textContent = s.v; s.el.classList.remove('hole'); Sound.click(); });
      const rowEl = h('div', { class: 'fam-row' }, slots[0].el, h('span', { class: 'big-op' }, opSym(op)), slots[1].el, h('span', { class: 'big-op' }, '='), slots[2].el);
      card.append(rowEl);
      return { op, slots, rowEl };
    });
    card.append(h('div', { class: 'btn-row' }, h('button', { class: 'btn green big', onclick: () => {
      let ok = true; const seen = new Set();
      rows.forEach(r => {
        const [x, y, z] = r.slots.map(s => s.v);
        const good = x != null && y != null && z != null && new Set([x, y, z]).size === 3 && calc(x, r.op, y) === z && !seen.has(`${x}${r.op}${y}`);
        if (good) seen.add(`${x}${r.op}${y}`);
        r.rowEl.classList.toggle('fam-ok', good); r.rowEl.classList.toggle('fam-bad', !good);
        if (!good) ok = false;
      });
      if (ok) win('מצוין! זו משפחת תרגילים: אותם שלושה מספרים, ארבעה תרגילים 👨‍👩‍👧');
      else fail('יש שורה שעוד לא נכונה (באדום). בחיבור, המספר הגדול הוא התוצאה. בחיסור, מתחילים מהגדול. וכל תרגיל צריך להיות שונה.');
    } }, '✔ בדיקה')));
    hintBtn(() => m.say(`רמז: ${it.a} + ${it.b} = ${c}, ועכשיו הפכי את הסדר. בחיסור: ${c} − ${it.a} = ?`));
  }

  else if (it.t === 'story') {
    const right = `${it.nums[0]} ${opSym(it.op)} ${it.nums[1]}`;
    const wrongOp = `${it.nums[0]} ${opSym(it.op === '+' ? '-' : '+')} ${it.nums[1]}`;
    const ans = calc(it.nums[0], it.op, it.nums[1]);
    const html = richText(it.text).replace(it.clue, `<mark class="clue">${it.clue}</mark>`);
    card.append(h('div', { class: 'story-box' }, h('button', { class: 'say-btn', onclick: () => Speech.say(it.text) }, '🔊'), h('span', { html })));
    Speech.say(it.text);
    const step = h('div'); card.append(step);
    step.append(h('div', { class: 'lesson-q' }, 'תרגיל:'));
    const r1 = choiceRow(shuffle([right, wrongOp]), right, () => {
      step.innerHTML = '';
      step.append(h('div', { class: 'lesson-q' }, 'תשובה:'), eqLine(`${right} = <span class="q">?</span>`));
      const disp = h('span', { class: 'answer-box' }, '?');
      step.append(h('div', { class: 'problem' }, disp));
      const pad = numPad({ show: v => { disp.textContent = v || '?'; disp.className = 'answer-box'; }, check: v => {
        if (+v === ans) { disp.className = 'answer-box ok'; win(`נכון! ${right} = ${ans} ${it.e}`); }
        else { disp.classList.add('bad'); setTimeout(() => pad.set(''), 600); fail(); }
      } });
    }, m);
    r1.classList.add('wp-choices');
    watchWrong(r1);
    step.append(r1);
    hintBtn(() => m.say(`רמז: המילה "${it.clue}" אומרת לנו ${it.op === '+' ? 'לחבר' : 'לחסר'}`));
  }
}

/* ---------- screens ---------- */
const prepScore = id => (Store.get().prep || {})[id] || 0;

Screens.prepMenu = root => {
  root.append(topbar('הכנה למבדק בחשבון 📝'));
  const st = Store.get(); st.prep = st.prep || {};
  let days = null;
  if (st.prepDate) days = Math.ceil((new Date(st.prepDate) - new Date(Store.today())) / 864e5);
  const done = PREP.filter(s => prepScore(s.id) > 0).length;
  root.append(mascot(days != null && days >= 0
    ? (days === 0 ? `המבדק היום! את מוכנה, ${kidName()}! נשימה עמוקה, קוראים כל שאלה לאט, ובודקים בסוף 💜` : `עוד ${days} ימים למבדק! כל יום קצת תרגול, ואת תגיעי מוכנה 💪`)
    : `${kidName()}, הנה כל סוגי התרגילים מדף התרגול למבדק. בכל תחנה מתחילים בתרגילים מהדף, ואחר כך יש עוד תרגילים דומים. בסוף אפשר לעשות מבחן ניסיון!`).el);
  const dateIn = h('input', { type: 'date', class: 'text', value: st.prepDate || '', style: { maxWidth: '200px', fontSize: '18px' } });
  dateIn.addEventListener('change', () => { st.prepDate = dateIn.value; Store.save(); App.go('prepMenu'); });
  root.append(h('div', { class: 'panel center' },
    h('div', { class: 'row', style: { justifyContent: 'center' } }, h('b', {}, '📅 מתי המבדק?'), dateIn),
    h('div', { class: 'wallet' }, `התקדמות: ${done} מתוך ${PREP.length} תחנות`),
    h('div', { class: 'mbar', style: { height: '16px' } }, h('i', { style: { width: Math.round(100 * done / PREP.length) + '%' } }))));
  const g = h('div', { class: 'grid' });
  const colors = ['c-green', 'c-blue', 'c-yellow', 'c-pink', 'c-purple', 'c-orange'];
  PREP.forEach((s, i) => {
    const sc = prepScore(s.id);
    g.append(h('button', { class: 'card ' + colors[i % colors.length], onclick: () => App.go('prep', s.id) },
      sc ? h('span', { class: 'badge' }, '⭐'.repeat(sc)) : null,
      h('div', { class: 'emoji' }, s.icon), h('div', { class: 'title' }, `${i + 1}. ${s.title}`), h('div', { class: 'sub math-sub' }, s.sub)));
  });
  root.append(g);
  const last = (st.prepTests || []).slice(-1)[0];
  root.append(h('div', { class: 'panel center' },
    h('h2', {}, '🏁 מבחן ניסיון'),
    h('p', { class: 'muted' }, 'שאלה אחת מכל סוג, בלי רמזים, כמו במבדק אמיתי. בסוף רואים מה כבר יודעים ומה כדאי לחזק.'),
    last ? h('p', {}, `בפעם האחרונה: ${last.score} מתוך ${last.total} ✨`) : null,
    h('div', { class: 'btn-row' }, h('button', { class: 'btn pink big', onclick: () => App.go('prepTest') }, '📝 להתחיל מבחן ניסיון'))));
};

Screens.prep = (root, id) => {
  const s = PREP.find(x => x.id === id);
  root.append(topbar(`${s.icon} ${s.title}`, { back: 'prepMenu' }));
  const items = [...s.originals().map(x => ({ ...x, orig: true }))];
  while (items.length < 6) items.push(s.extra());
  const m = mascot(`💡 ${s.tip}`);
  root.append(m.el);
  const prog = h('div', { class: 'progress' });
  const tag = h('div', { class: 'center muted' });
  const card = h('div', { class: 'panel' });
  root.append(prog, tag, card);
  let i = 0, first = 0;
  function next() {
    if (i >= items.length) return end();
    prog.innerHTML = ''; items.forEach((_, k) => prog.append(h('i', { class: k < i ? 'done' : k === i ? 'cur' : '' }, k < i ? '⭐' : '')));
    tag.textContent = items[i].orig ? '📄 תרגיל מדף התרגול' : '✨ תרגיל נוסף מאותו סוג';
    renderPrepItem(card, items[i], m, ok => {
      if (ok) first++;
      Store.addStars(1);
      i++;
      card.append(h('div', { class: 'btn-row' }, h('button', { class: 'btn green big', onclick: next }, i >= items.length ? '🏁 סיום' : 'הבא ⬅')));
    });
  }
  function end() {
    const st = Store.get(); st.prep = st.prep || {};
    const stars = first >= items.length ? 3 : first >= items.length - 2 ? 2 : 1;
    st.prep[id] = Math.max(st.prep[id] || 0, stars); Store.save();
    Daily.bump('game:prep');
    FX.confetti(); Sound.win(); m.happy();
    m.say(`סיימת את התחנה עם ${'⭐'.repeat(stars)}! ${stars < 3 ? 'אפשר לחזור ולתרגל עוד, כל פעם יש תרגילים חדשים.' : 'מושלם!'}`);
    card.innerHTML = ''; prog.innerHTML = ''; tag.textContent = '';
    const idx = PREP.indexOf(s);
    card.append(h('div', { class: 'celebrate' }, h('div', { class: 'big' }, '⭐'.repeat(stars)),
      h('div', { class: 'btn-row' },
        h('button', { class: 'btn green', onclick: () => App.go('prep', id) }, '🔁 עוד תרגילים'),
        PREP[idx + 1] ? h('button', { class: 'btn pink', onclick: () => App.go('prep', PREP[idx + 1].id) }, `${PREP[idx + 1].icon} לתחנה הבאה`) : h('button', { class: 'btn pink', onclick: () => App.go('prepTest') }, '📝 למבחן ניסיון'),
        h('button', { class: 'btn white', onclick: () => App.go('prepMenu') }, '📋 לכל התחנות'))));
  }
  next();
};

Screens.prepTest = root => {
  root.append(topbar('מבחן ניסיון 📝', { back: 'prepMenu' }));
  const m = mascot('מבחן ניסיון! קוראים כל שאלה לאט. אין רמזים, אבל אין גם לחץ. בהצלחה! 🍀');
  root.append(m.el);
  const items = PREP.map(s => ({ s, it: Math.random() < 0.35 ? pick(s.originals()) : s.extra() }));
  const prog = h('div', { class: 'progress' });
  const tag = h('div', { class: 'center muted' });
  const card = h('div', { class: 'panel' });
  root.append(prog, tag, card);
  const results = [];
  let i = 0;
  function next() {
    if (i >= items.length) return end();
    prog.innerHTML = ''; items.forEach((_, k) => prog.append(h('i', { class: k < i ? 'done' : k === i ? 'cur' : '' })));
    tag.textContent = `שאלה ${i + 1} מתוך ${items.length}: ${items[i].s.title}`;
    renderPrepItem(card, items[i].it, m, ok => {
      results.push(ok); i++;
      if (!ok) { m.say(`התשובה הנכונה: ${prepAnswerText(items[i - 1].it)}. נמשיך 💜`); card.append(h('div', { class: 'explain', html: '✏️ ' + richText('התשובה הנכונה: ' + prepAnswerText(items[i - 1].it)) })); }
      card.append(h('div', { class: 'btn-row' }, h('button', { class: 'btn green big', onclick: next }, i >= items.length ? '🏁 לתוצאות' : 'השאלה הבאה ⬅')));
    }, { test: true });
  }
  function end() {
    const score = results.filter(Boolean).length;
    const st = Store.get(); st.prepTests = st.prepTests || []; st.prepTests.push({ d: Store.today(), score, total: items.length }); Store.save();
    Store.addStars(score + 2);
    if (score >= items.length - 1) Cert.award('prep');
    FX.confetti(score * 12); Sound.win(); m.happy();
    m.say(score === items.length ? `וואו! ${score} מתוך ${score}! את מוכנה למבדק! 🏆` : `${score} מתוך ${items.length}! ${score >= items.length - 2 ? 'כמעט מושלם, את כמעט מוכנה!' : 'כל אימון מקרב אותך. בואי נחזק את מה שהיה קשה 💪'}`);
    prog.innerHTML = ''; tag.textContent = ''; card.innerHTML = '';
    const list = h('div', { class: 'cert-list', style: { justifyContent: 'center' } });
    items.forEach((x, k) => list.append(h('button', { class: 'cert-chip', style: { background: results[k] ? '#dcf7ea' : '#ffe6f1' }, onclick: () => App.go('prep', x.s.id) }, `${results[k] ? '✅' : '🔁'} ${x.s.title}`)));
    card.append(h('div', { class: 'celebrate' }, h('div', { class: 'big' }, score === items.length ? '🏆' : score >= items.length - 2 ? '🌟' : '💪'),
      h('h2', {}, `${score} מתוך ${items.length}`), h('p', { class: 'muted' }, 'לחצי על נושא עם 🔁 כדי לתרגל אותו'), list,
      h('div', { class: 'btn-row' }, h('button', { class: 'btn pink', onclick: () => App.go('prepTest') }, '🔁 מבחן נוסף'), h('button', { class: 'btn white', onclick: () => App.go('prepMenu') }, '📋 לתחנות'))));
  }
  next();
};
