'use strict';
/* ===== New topics: clock, money, patterns (sequences + odd/even), logic puzzles ===== */

Screens.topics = root => {
  root.append(topbar('עוד עולמות של מספרים 🧭', { level: true }));
  root.append(mascot('בואי נגלה עוד דברים שאפשר לעשות עם מספרים! שעון, כסף, סדרות וחידות 🧭').el);
  const g = h('div', { class: 'grid' });
  const card = (scr, emoji, title, sub, cls) => h('button', { class: 'card ' + cls, onclick: () => App.go(scr) },
    h('div', { class: 'emoji' }, emoji), h('div', { class: 'title' }, title), h('div', { class: 'sub' }, sub));
  g.append(card('clock', '🕐', 'מה השעה?', 'קוראים שעון ומזיזים מחוגים', 'c-blue'),
    card('money', '🪙', 'הכסף שלי', 'שקלים, משלמים וסופרים', 'c-yellow'),
    card('patterns', '🔢', 'סדרות וזוגיים', 'מה בא אחר כך? זוגי או אי-זוגי?', 'c-green'),
    card('puzzles', '🧩', 'חידות מספרים', 'פירמידה וריבוע קסם', 'c-purple'));
  root.append(g);
};

/* ---------- 🕐 Clock ---------- */
const HOUR_WORDS = ['שתים עשרה', 'אחת', 'שתיים', 'שלוש', 'ארבע', 'חמש', 'שש', 'שבע', 'שמונה', 'תשע', 'עשר', 'אחת עשרה', 'שתים עשרה'];
const hw = hh => HOUR_WORDS[((hh - 1) % 12) + 1];
function timeWords(hh, mm) {
  const plain = n => String(numWords(n)).replace(/[\u0591-\u05C7]/g, '');
  if (mm === 0) return hw(hh);
  if (mm === 30) return `${hw(hh)} וחצי`;
  if (mm === 15) return `${hw(hh)} ורבע`;
  if (mm === 45) return `רבע ל${hw(hh + 1)}`;
  if (mm < 30) return `${hw(hh)} ו${plain(mm)} דקות`;
  return `${plain(60 - mm)} דקות ל${hw(hh + 1)}`;
}
const digital = (hh, mm) => `${hh}:${String(mm).padStart(2, '0')}`;
function clockSVG(hh, mm, size = 230) {
  const ha = ((hh % 12) + mm / 60) * 30, ma = mm * 6;
  let nums = '';
  for (let i = 1; i <= 12; i++) { const a = i * 30 * Math.PI / 180; nums += `<text x="${100 + 72 * Math.sin(a)}" y="${100 - 72 * Math.cos(a) + 7}" text-anchor="middle" font-size="20" font-weight="800" font-family="Rubik, sans-serif" fill="#2d2250">${i}</text>`; }
  let ticks = '';
  for (let i = 0; i < 60; i++) { const a = i * 6 * Math.PI / 180, r1 = i % 5 ? 88 : 84; ticks += `<line x1="${100 + r1 * Math.sin(a)}" y1="${100 - r1 * Math.cos(a)}" x2="${100 + 92 * Math.sin(a)}" y2="${100 - 92 * Math.cos(a)}" stroke="#b9a6ff" stroke-width="${i % 5 ? 1.5 : 3}"/>`; }
  return `<svg viewBox="0 0 200 200" width="${size}" height="${size}" class="clock">
    <circle cx="100" cy="100" r="96" fill="#fff" stroke="var(--owl1)" stroke-width="7"/>${ticks}${nums}
    <line class="hand-h" x1="100" y1="100" x2="100" y2="52" stroke="#ff6fa8" stroke-width="8" stroke-linecap="round" transform="rotate(${ha} 100 100)"/>
    <line class="hand-m" x1="100" y1="100" x2="100" y2="24" stroke="#42a5f5" stroke-width="5" stroke-linecap="round" transform="rotate(${ma} 100 100)"/>
    <circle cx="100" cy="100" r="7" fill="#2d2250"/></svg>`;
}
Screens.clock = root => {
  root.append(topbar('מה השעה? 🕐', { back: 'topics', level: true }));
  const m = mascot('המחוג הקצר והוורוד מראה את השעה. המחוג הארוך והכחול מראה את הדקות. כשהארוך על 12, זו שעה עגולה! 🕐');
  root.append(m.el);
  const panel = h('div', { class: 'panel center' }); root.append(panel);
  const R = 8; let r = 0, good = 0;
  levelListener(() => {});
  const step = () => [60, 30, 15, 5][level() - 1];
  const randTime = () => [rand(1, 12), rand(0, 60 / step() - 1) * step()];
  function next() {
    if (r >= R) return gameEnd(panel, m, '🕐🏆', `קראת ${good} שעונים נכון בניסיון הראשון! 🕐`, 'clock');
    r++;
    panel.innerHTML = '';
    panel.append(progressDots(R, r - 1));
    if (r % 2) readRound(); else setRound();
  }
  function readRound() {
    const [hh, mm] = randTime();
    panel.append(h('div', { class: 'lesson-q' }, 'מה השעה בשעון?'), h('div', { html: clockSVG(hh, mm) }));
    Speech.say('מה השעה בשעון?');
    const opts = new Set([digital(hh, mm)]);
    let guard = 0;
    while (opts.size < 3 && guard++ < 50) {
      const alt = pick([[hh % 12 + 1, mm], [hh, (mm + step()) % 60], [(hh + 10) % 12 + 1, mm], [Math.round(mm / 5) || 12, hh * 5 % 60]]);
      if (alt[0] >= 1 && alt[0] <= 12) opts.add(digital(alt[0], alt[1] - alt[1] % step()));
    }
    panel.append(choiceRow(shuffle([...opts]), digital(hh, mm), first => {
      if (first) { good++; Store.addStars(1); }
      m.say(`נכון! השעה ${timeWords(hh, mm)} ⏰`);
      setTimeout(next, 1700);
    }, m));
  }
  function setRound() {
    const [th, tm] = randTime();
    let hh = rand(1, 12), mm = 0;
    panel.append(h('div', { class: 'lesson-q' }, 'כווני את השעון ל:'), h('div', { class: 'big-num' }, digital(th, tm)),
      h('div', { class: 'muted' }, timeWords(th, tm)));
    Speech.say(`כווני את השעון ל${timeWords(th, tm)}`);
    const cl = h('div', { html: clockSVG(hh, mm) });
    const draw = () => { cl.innerHTML = clockSVG(hh, mm); };
    panel.append(cl);
    const st = step();
    panel.append(h('div', { class: 'btn-row' },
      h('button', { class: 'btn pink small', onclick: () => { hh = hh % 12 + 1; draw(); Sound.click(); } }, 'שעה +1 🩷'),
      h('button', { class: 'btn pink small', onclick: () => { hh = (hh + 10) % 12 + 1; draw(); Sound.click(); } }, 'שעה −1 🩷')),
      st < 60 ? h('div', { class: 'btn-row' },
        h('button', { class: 'btn blue small', onclick: () => { mm = (mm + st) % 60; draw(); Sound.click(); } }, `דקות +${st} 💙`),
        h('button', { class: 'btn blue small', onclick: () => { mm = (mm - st + 60) % 60; draw(); Sound.click(); } }, `דקות −${st} 💙`)) : null);
    let tries = 0;
    panel.append(h('div', { class: 'btn-row' }, h('button', { class: 'btn green big', onclick: e => {
      if (hh === th && mm === tm) { Sound.correct(); if (!tries) { good++; Store.addStars(1, e.currentTarget); } m.say('בדיוק! כיוונת נכון ⏰'); e.currentTarget.disabled = true; setTimeout(next, 1400); }
      else { tries++; Sound.wrong(); m.say(hh !== th ? `המחוג הוורוד הקצר צריך להצביע על ${th}${tm >= 30 ? ' (או קצת אחריו)' : ''}` : `השעה נכונה! עכשיו המחוג הכחול: ${tm} דקות זה על המספר ${tm / 5 || 12}`); }
    } }, '✔ בדיקה')));
  }
  next();
};

/* ---------- 🪙 Money (Israeli shekels) ---------- */
const MONEY = [
  { v: 1, cls: 'coin silver' }, { v: 2, cls: 'coin silver' }, { v: 5, cls: 'coin silver big' }, { v: 10, cls: 'coin gold' },
  { v: 20, cls: 'bill b20' }, { v: 50, cls: 'bill b50' }, { v: 100, cls: 'bill b100' }
];
const moneyEl = (c, onclick) => h('button', { class: c.cls, onclick }, `${c.v}₪`);
Screens.money = root => {
  root.append(topbar('הכסף שלי 🪙', { back: 'topics', level: true }));
  const m = mascot('בואי נלמד על שקלים! יש מטבעות של 1, 2, 5 ו-10 שקלים, וגם שטרות 🪙');
  root.append(m.el);
  const panel = h('div', { class: 'panel center' }); root.append(panel);
  const R = 8; let r = 0, good = 0;
  levelListener(() => {});
  const kinds = () => MONEY.slice(0, [3, 4, 6, 7][level() - 1]);
  const maxP = () => [10, 20, 60, 100][level() - 1];
  function next() {
    if (r >= R) return gameEnd(panel, m, '💰🎉', `סיימת! ${good} תשובות נכונות בניסיון הראשון. את יודעת להשתמש בכסף 💰`, 'money');
    r++;
    panel.innerHTML = '';
    panel.append(progressDots(R, r - 1));
    if (r % 2) payRound(); else countRound();
  }
  function payRound() {
    const items = ['🧸', '📒', '🍦', '⚽', '🖍️', '🎈', '🧃', '🪀'];
    const it = pick(items), price = rand(Math.max(2, Math.floor(maxP() / 4)), maxP());
    const showSum = level() <= 2;
    panel.append(h('div', { class: 'lesson-q' }, `${it} עולה ${price}₪. שלמי בדיוק!`));
    Speech.say(`זה עולה ${numWords(price)} שקלים. שלמי בדיוק`);
    const tray = h('div', { class: 'tray' });
    const sumEl = h('div', { class: 'wallet' });
    const paid = [];
    const draw = () => {
      tray.innerHTML = '';
      if (!paid.length) tray.append(h('span', { class: 'muted' }, 'לחצי על מטבעות כדי לשים כאן'));
      paid.forEach((c, i) => tray.append(moneyEl(c, () => { paid.splice(i, 1); Sound.click(); draw(); })));
      const s = paid.reduce((a, c) => a + c.v, 0);
      sumEl.textContent = showSum ? `שמת ${s}₪ מתוך ${price}₪` : 'לחצי על כסף בקופה כדי להחזיר';
    };
    const purse = h('div', { class: 'purse' });
    kinds().forEach(c => purse.append(moneyEl(c, () => { paid.push(c); Sound.pop(); draw(); })));
    panel.append(h('div', { class: 'muted' }, '👛 הארנק שלך:'), purse, h('div', { class: 'muted' }, '🧾 בקופה:'), tray, sumEl);
    draw();
    let tries = 0;
    panel.append(h('div', { class: 'btn-row' }, h('button', { class: 'btn green big', onclick: e => {
      const s = paid.reduce((a, c) => a + c.v, 0);
      if (s === price) { Sound.correct(); if (!tries) { good++; Store.addStars(1, e.currentTarget); } m.say(`מושלם! ${paid.map(c => c.v).join(' + ')} = ${price} 🎉`); e.currentTarget.disabled = true; setTimeout(next, 1800); }
      else { tries++; Sound.wrong(); m.say(s > price ? `שמת ${s}, זה יותר מ-${price}. הורידי משהו 🙂` : `שמת ${s}. חסרים עוד ${price - s} שקלים`); }
    } }, '💳 לשלם')));
  }
  function countRound() {
    const ks = kinds(); const coins = [];
    const n = rand(2, level() <= 2 ? 4 : 5);
    let total = 0;
    for (let i = 0; i < n; i++) { const c = pick(ks); if (total + c.v > maxP()) continue; coins.push(c); total += c.v; }
    if (!coins.length) { coins.push(ks[0]); total = ks[0].v; }
    panel.append(h('div', { class: 'lesson-q' }, 'כמה כסף יש כאן?'));
    Speech.say('כמה כסף יש כאן?');
    const p = h('div', { class: 'purse' }); coins.sort((a, b) => b.v - a.v).forEach(c => p.append(moneyEl(c)));
    panel.append(p, h('div', { class: 'muted' }, 'טיפ: מתחילים מהגדול ומוסיפים'));
    panel.append(choiceRow(choicesFor(total, 3, 1).map(x => x + '₪'), total + '₪', first => {
      if (first) { good++; Store.addStars(1); }
      m.say(`נכון! ${coins.map(c => c.v).join(' + ')} = ${total} שקלים`);
      setTimeout(next, 1800);
    }, m));
  }
  next();
};

/* ---------- 🔢 Patterns: what comes next? + odd and even ---------- */
Screens.patterns = root => {
  root.append(topbar('סדרות וזוגיים 🔢', { back: 'topics', level: true }));
  const m = mascot('מספרים אוהבים לעשות דפוסים! גלי מה בא אחר כך 🔍');
  root.append(m.el);
  const panel = h('div', { class: 'panel center' }); root.append(panel);
  const R = 10; let r = 0, good = 0;
  levelListener(() => {});
  function makeSeq() {
    const L = level();
    if (L === 4 && Math.random() < 0.4) {
      if (Math.random() < 0.5) { const s = rand(1, 3); return { terms: [s, s * 2, s * 4, s * 8], next: s * 16, rule: 'כל מספר כפול 2' }; }
      const s = rand(1, 10); return { terms: [s, s + 1, s + 3, s + 6], next: s + 10, rule: 'מוסיפים כל פעם אחד יותר: +1, +2, +3, +4' };
    }
    const steps = [[1, 2], [1, 2, 5, 10, -1, -2], [3, 4, 5, 10, -5, -10, -2, 20], [3, 4, 6, 7, 9, 11, -3, -4, -6]][L - 1];
    const max = [20, 40, 100, 100][L - 1];
    for (let g = 0; g < 100; g++) {
      const d = pick(steps); const s = d > 0 ? rand(0, max - 4 * d) : rand(-4 * d, max);
      const terms = [s, s + d, s + 2 * d, s + 3 * d];
      if (terms.every(x => x >= 0 && x <= max) && s + 4 * d >= 0) return { terms, next: s + 4 * d, rule: d > 0 ? `מוסיפים ${d} כל פעם` : `מורידים ${-d} כל פעם` };
    }
    return { terms: [2, 4, 6, 8], next: 10, rule: 'מוסיפים 2 כל פעם' };
  }
  function next() {
    if (r >= R) return gameEnd(panel, m, '🔢🎉', `גילית ${good} דפוסים בניסיון הראשון! עין של בלשית 🕵️‍♀️`, 'patterns');
    r++;
    panel.innerHTML = '';
    panel.append(progressDots(R, r - 1));
    if (r % 3 === 0) oddEven(); else seqRound();
  }
  function seqRound() {
    const q = makeSeq();
    panel.append(h('div', { class: 'lesson-q' }, 'מה המספר הבא בסדרה?'),
      h('div', { class: 'seq' }, ...q.terms.map(t => h('span', {}, t)), h('span', { class: 'q' }, '?')));
    Speech.say(`${q.terms.map(numWords).join(', ')}. מה בא אחר כך?`);
    panel.append(choiceRow(choicesFor(q.next, 3, 0), q.next, first => {
      if (first) { good++; Store.addStars(1); }
      panel.querySelector('.seq .q').textContent = q.next;
      m.say(`נכון! ${q.rule} 🎯`); setTimeout(next, 1800);
    }, m));
  }
  function oddEven() {
    const n = rand(1, level() === 1 ? 10 : level() === 2 ? 20 : 99);
    const isEven = n % 2 === 0;
    panel.append(h('div', { class: 'lesson-q' }, `${n}: זוגי או אי-זוגי?`));
    Speech.say(`${numWords(n)}. זוגי או אי זוגי?`);
    if (n <= 20) {
      const pairs = h('div', { class: 'pairs' });
      for (let i = 0; i < n; i += 2) pairs.append(h('div', { class: 'pair' }, h('div', { class: 'dot a' }), i + 1 < n ? h('div', { class: 'dot b' }) : h('div', { class: 'dot ghost' })));
      panel.append(pairs, h('div', { class: 'muted' }, 'זוגי = לכל נקודה יש חבר. אי-זוגי = נשארת נקודה לבד'));
    } else panel.append(h('div', { class: 'muted' }, `טיפ: מסתכלים רק על הספרה האחרונה (${n % 10}). 0, 2, 4, 6, 8 = זוגי`));
    panel.append(choiceRow(['זוגי', 'אי-זוגי'], isEven ? 'זוגי' : 'אי-זוגי', first => {
      if (first) { good++; Store.addStars(1); }
      m.say(isEven ? `נכון! ${n} זוגי, אפשר לחלק אותו לזוגות 👯` : `נכון! ${n} אי-זוגי, תמיד נשאר אחד לבד 🙋‍♀️`);
      setTimeout(next, 1700);
    }, m));
  }
  next();
};

/* ---------- 🧩 Logic puzzles: number pyramid and magic square ---------- */
Screens.puzzles = root => {
  root.append(topbar('חידות מספרים 🧩', { back: 'topics', level: true }));
  const m = mascot('');
  root.append(m.el);
  const panel = h('div', { class: 'panel center' }); root.append(panel);
  const plan = level() === 1 ? ['pyr', 'pyr', 'pyr', 'pyr'] : ['pyr', 'magic', 'pyr', 'magic'];
  let r = 0;
  levelListener(() => {});
  function next() {
    if (r >= plan.length) return gameEnd(panel, m, '🧩🏆', `פתרת ${plan.length} חידות! המוח שלך עובד מצוין 🧠✨`, 'puzzles');
    const type = plan[r++];
    panel.innerHTML = '';
    panel.append(progressDots(plan.length, r - 1));
    type === 'pyr' ? pyramid() : magic();
  }
  /* fill the cells: tap a "?" cell, then pick its number */
  function solveGrid(cells, onDone) {
    const pickArea = h('div');
    let active = null;
    const left = () => cells.filter(c => c.hidden && !c.solved).length;
    cells.forEach(c => {
      if (!c.hidden) return;
      c.el.textContent = '?'; c.el.classList.add('hole');
      c.el.onclick = () => {
        if (c.solved) return;
        cells.forEach(x => x.el.classList.remove('active')); c.el.classList.add('active'); active = c; Sound.click();
        pickArea.innerHTML = '';
        pickArea.append(choiceRow(choicesFor(c.v, 4, 0), c.v, () => {
          c.solved = true; c.el.textContent = c.v; c.el.classList.remove('hole', 'active'); c.el.classList.add('solved');
          pickArea.innerHTML = '';
          if (!left()) { Store.addStars(2); m.happy(); m.say('פתרת את החידה! ⭐⭐'); Sound.magic(); setTimeout(onDone, 1500); }
          else m.say('יופי! בחרי עוד סימן שאלה 👆');
        }, m));
      };
    });
    return pickArea;
  }
  function pyramid() {
    const L = level(); const rows = L <= 2 ? 3 : 4; const maxB = [3, 5, 8, 12][L - 1];
    const bottom = Array.from({ length: rows }, () => rand(1, maxB));
    const grid = [bottom];
    while (grid[0].length > 1) { const b = grid[0]; grid.unshift(b.slice(1).map((x, i) => x + b[i])); }
    m.say('בפירמידה, כל לבנה שווה לחיבור של שתי הלבנים שמתחתיה. גלי מה מסתתר מאחורי סימני השאלה!');
    const cells = [];
    const pyr = h('div', { class: 'pyramid' });
    grid.forEach((row, ri) => {
      const rowEl = h('div', { class: 'prow' });
      row.forEach((v, ci) => { const el = h('button', { class: 'brick' }, v); cells.push({ v, el, ri, ci, hidden: false }); rowEl.append(el); });
      pyr.append(rowEl);
    });
    const upper = cells.filter(c => c.ri < rows - 1);
    if (L >= 3) {
      // one bottom brick too (needs subtraction): keep the brick above it and its neighbour visible
      const b0 = cells.find(c => c.ri === rows - 1 && c.ci === 0); b0.hidden = true;
      const keep = cells.find(c => c.ri === rows - 2 && c.ci === 0);
      shuffle(upper.filter(c => c !== keep)).slice(0, 2).forEach(c => c.hidden = true);
    } else shuffle(upper).slice(0, 2).forEach(c => c.hidden = true);
    panel.append(pyr);
    panel.append(solveGrid(cells, next));
  }
  function magic() {
    const L = level(); const k = L === 2 ? 0 : rand(0, L === 3 ? 5 : 10);
    let sq = [[2, 7, 6], [9, 5, 1], [4, 3, 8]];
    for (let t = rand(0, 3); t > 0; t--) sq = sq[0].map((_, i) => sq.map(row => row[i]).reverse());
    if (Math.random() < 0.5) sq = sq.map(row => [...row].reverse());
    sq = sq.map(row => row.map(v => v + k));
    const S = 15 + 3 * k;
    m.say(`ריבוע קסם! בכל שורה ובכל טור, הסכום הוא ${S}. מצאי את המספרים החסרים 🔮`);
    const cells = [];
    const box = h('div', { class: 'magic' });
    sq.forEach((row, ri) => row.forEach((v, ci) => { const el = h('button', { class: 'brick' }, v); cells.push({ v, el, ri, ci, hidden: false }); box.append(el); }));
    const nHide = L === 2 ? 3 : 4;
    for (let g = 0; g < 200; g++) {
      cells.forEach(c => c.hidden = false);
      shuffle(cells).slice(0, nHide).forEach(c => c.hidden = true);
      // solvable step by step: some row or column always has exactly one hidden cell
      const hid = new Set(cells.filter(c => c.hidden));
      let progress = true;
      while (hid.size && progress) {
        progress = false;
        for (const c of [...hid]) {
          const rowH = [...hid].filter(x => x.ri === c.ri).length, colH = [...hid].filter(x => x.ci === c.ci).length;
          if (rowH === 1 || colH === 1) { hid.delete(c); progress = true; }
        }
      }
      if (!hid.size) break;
    }
    panel.append(h('div', { class: 'big-num', style: { fontSize: '26px' } }, `כל שורה וכל טור = ${S}`), box);
    panel.append(solveGrid(cells, next));
  }
  next();
};
