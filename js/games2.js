'use strict';
/* ===== More games mixing + and − (and × ÷ when turned on) ===== */

const lvlMax = () => (level() === 1 ? 10 : level() === 2 ? 20 : 100);
function progressDots(n, cur) { return h('div', { class: 'progress' }, Array.from({ length: n }, (_, i) => h('i', { class: i < cur ? 'done' : i === cur ? 'cur' : '' }))); }
function gameEnd(panel, m, emoji, msg, again) {
  gameDone(again);
  FX.confetti(); Sound.win(); m.happy(); m.say(msg);
  panel.innerHTML = '';
  panel.append(h('div', { class: 'celebrate' }, h('div', { class: 'big' }, emoji),
    h('div', { class: 'btn-row' },
      h('button', { class: 'btn green', onclick: () => App.go(again) }, '🔁 שוב'),
      h('button', { class: 'btn white', onclick: () => App.go('games') }, '🎮 משחקים'))));
}
/* choice buttons; onRight(firstTry) called once */
function choiceRow(options, answer, onRight, m) {
  const row = h('div', { class: 'choices' }); let tries = 0, done = false;
  for (const o of options) {
    const c = h('button', { class: 'choice' }, o);
    c.onclick = () => {
      if (done) return;
      if (String(o) === String(answer)) { done = true; c.classList.add('right'); Sound.correct(); Cheer.maybe(); Daily.bump('solve'); countDay(tries === 0); onRight(tries === 0, c); }
      else { tries++; c.classList.add('wrong'); Sound.wrong(); if (m) m.say(pick(ENCOURAGE)); setTimeout(() => c.classList.remove('wrong'), 500); }
    };
    row.append(c);
  }
  return row;
}
/* count answers from games in the daily statistics too */
function countDay(first) { const st = Store.get(); const t = Store.today(); const ds = st.dayStats[t] || (st.dayStats[t] = { s: 0, c: 0 }); ds.s++; if (first) ds.c++; Store.save(); }
const levelListener = (fn) => { document.addEventListener('level-changed', fn); App.cleanup = () => document.removeEventListener('level-changed', fn); };

/* ---------- 🚂 Number train: keep a running total through + and − wagons ---------- */
Screens.train = root => {
  root.append(topbar('רכבת המספרים 🚂', { back: 'games', level: true }));
  const m = mascot('הרכבת יוצאת לדרך! בכל קרון יש פעולה. חשבי כמה יש אחרי כל קרון 🚂');
  root.append(m.el);
  const panel = h('div', { class: 'panel' }); root.append(panel);
  const TRAINS = 3; let t = 0, good = 0;
  levelListener(() => m.say(`רמה ${levelInfo().name}! הרכבת הבאה תהיה ברמה החדשה ${levelInfo().icon}`));
  const colors = ['#42a5f5', '#2ec37f', '#ff9a3c', '#8e6cff', '#ff6fa8', '#ffc93c'];
  function makeTrain() {
    const max = lvlMax(), lvl = level(), ops = Store.get().settings.ops;
    const len = lvl === 4 ? 6 : lvl === 3 ? 5 : 4;
    const step = lvl === 1 ? [1, 4] : lvl === 2 ? [2, 9] : [5, 30];
    let cur = rand(Math.floor(max / 4), Math.floor(max / 2));
    const start = cur, wagons = [];
    while (wagons.length < len) {
      const cand = [];
      const s = rand(...step);
      if (cur + s <= max) cand.push(['+', s]);
      if (cur - s >= 0) cand.push(['-', s]);
      if (ops.includes('×') && cur >= 2 && cur <= 10 && cur * 2 <= max) cand.push(['×', 2]);
      if (ops.includes('÷') && cur >= 4 && cur % 2 === 0) cand.push(['÷', 2]);
      if (!cand.length) continue;
      const [op, n] = pick(cand); cur = calc(cur, op, n); wagons.push([op, n, cur]);
    }
    return { start, wagons };
  }
  function nextTrain() {
    if (t >= TRAINS) return gameEnd(panel, m, '🚂🎉', `כל הרכבות הגיעו לתחנה! ענית נכון בניסיון ראשון ${good} פעמים 🏆`, 'train');
    t++;
    const tr = makeTrain();
    panel.innerHTML = '';
    panel.append(progressDots(TRAINS, t - 1));
    const strip = h('div', { class: 'train' });
    const engine = h('div', { class: 'wagon engine' }, '🚂' + tr.start);
    const wEls = tr.wagons.map(([op, n], i) => h('div', { class: 'wagon hidden', style: { background: colors[i % colors.length] } }, `${opSym(op)}${n}`));
    strip.append(engine, ...wEls);
    const q = h('div'); panel.append(strip, q);
    let cur = tr.start, i = 0;
    const ask = () => {
      if (i >= tr.wagons.length) {
        m.say(`הרכבת הגיעה לתחנה עם ${cur}! 🚉`); Sound.magic();
        q.innerHTML = '';
        q.append(h('div', { class: 'btn-row' }, h('button', { class: 'btn green big', onclick: nextTrain }, t >= TRAINS ? '🏁 סיום' : 'הרכבת הבאה 🚂')));
        return;
      }
      const [op, n, res] = tr.wagons[i];
      wEls.forEach((w, k) => { w.classList.toggle('cur', k === i); if (k <= i) w.classList.remove('hidden'); if (k < i) w.classList.add('done'); });
      wEls[i].scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
      q.innerHTML = '';
      q.append(eqLine(`${cur} ${opSym(op)} ${n} = <span class="q">?</span>`));
      Speech.say(`${exprWords(cur, op, n)} שָׁוֶה?`);
      q.append(choiceRow(choicesFor(res, 3, 0), res, first => {
        if (first) { good++; Store.addStars(1, wEls[i]); }
        wEls[i].textContent = `${opSym(op)}${n}=${res}`;
        cur = res; i++; setTimeout(ask, 650);
      }, m));
    };
    ask();
  }
  nextTrain();
};

/* ---------- ❓ Missing sign: 7 ? 3 = 4 ---------- */
Screens.sign = root => {
  root.append(topbar('הסימן החסר ❓', { back: 'games', level: true }));
  const m = mascot('איזה סימן חסר? פלוס או מינוס? חשבי מה קרה למספר: הוא גדל או קטן? 🤔');
  root.append(m.el);
  const panel = h('div', { class: 'panel center' }); root.append(panel);
  const R = 10; let r = 0, good = 0;
  levelListener(() => {});
  function next() {
    if (r >= R) return gameEnd(panel, m, '❓✨', `מצאת ${good} סימנים בניסיון הראשון! בלשית מספרים 🕵️‍♀️`, 'sign');
    r++;
    const ops = Store.get().settings.ops.length ? Store.get().settings.ops : ['+', '-'];
    const signOps = [...new Set(['+', '-', ...ops])];
    let f, val, guard = 0;
    do { f = Gen.next('mix'); val = calc(...f); guard++; }
    while (guard < 50 && (f[2] === 0 || signOps.filter(o => { const v = calc(f[0], o, f[2]); return v === val; }).length > 1));
    const [a, op, b] = f;
    panel.innerHTML = '';
    panel.append(progressDots(R, r - 1));
    const hole = h('span', { class: 'answer-box' }, '?');
    panel.append(h('div', { class: 'problem' }, h('span', {}, a), hole, h('span', {}, b), h('span', { class: 'eq' }, '='), h('span', {}, val)));
    Speech.say(`${numWords(a)} מה ${numWords(b)} שָׁוֶה ${numWords(val)}?`);
    const row = choiceRow(signOps.map(opSym), opSym(op), first => {
      hole.textContent = opSym(op); hole.className = 'answer-box ok';
      if (first) { good++; Store.addStars(1, hole); }
      m.say(op === '+' || op === '×' ? `נכון! ${val} גדול מ-${a}, אז המספר גדל 📈` : `נכון! ${val} קטן מ-${a}, אז המספר קטן 📉`);
      setTimeout(next, 1500);
    }, m);
    row.classList.add('sign-choices');
    panel.append(row);
  }
  next();
};

/* ---------- 🔍 Who is hiding? missing numbers ---------- */
Screens.hiding = root => {
  root.append(topbar('מי מתחבא? 🔍', { back: 'games', level: true }));
  const m = mascot('מספר אחד התחבא מאחורי סימן שאלה! מצאי אותו. טיפ: חשבי הפוך 🔍');
  root.append(m.el);
  const panel = h('div', { class: 'panel center' }); root.append(panel);
  const R = 8; let r = 0, good = 0;
  levelListener(() => {});
  function next() {
    if (r >= R) return gameEnd(panel, m, '🔍🏆', `מצאת ${good} מספרים מתחבאים בניסיון הראשון!`, 'hiding');
    r++;
    const p = Gen.missing('mix', []);
    const ans = probAnswer(p);
    panel.innerHTML = '';
    panel.append(progressDots(R, r - 1));
    const box = h('span', { class: 'answer-box' }, '?');
    panel.append(probEl(p, box));
    Speech.say(probWords(p));
    panel.append(choiceRow(choicesFor(ans, 4, 0), ans, first => {
      box.textContent = ans; box.className = 'answer-box ok';
      if (first) { good++; Store.addStars(1, box); }
      m.say(pick(['מצאת אותו! 🔍', 'תפסת את המתחבא! 🙌', 'בלשית אמיתית! 🕵️‍♀️']));
      setTimeout(next, 1200);
    }, m));
    const hint = h('button', { class: 'btn small yellow' }, '💡 רמז');
    hint.onclick = () => { hint.remove(); const st = h('div', { class: 'method-stage' }); const ex = h('div', { class: 'explain' }); st.append(ex); panel.append(st); PMETHODS.backwards(st, p, { explain(t) { ex.innerHTML = richText(t); Speech.say(t); } }); };
    panel.append(h('div', { class: 'btn-row' }, hint));
  }
  next();
};

/* ---------- ⚖️ Balance scale: compare two sides ---------- */
Screens.balance = root => {
  root.append(topbar('המאזניים ⚖️', { back: 'games', level: true }));
  const m = mascot('איזה צד כבד יותר? חשבי כל צד, ובחרי: גדול מ-, קטן מ-, או שווה ⚖️');
  root.append(m.el);
  const panel = h('div', { class: 'panel center' }); root.append(panel);
  const R = 8; let r = 0, good = 0;
  levelListener(() => {});
  const side = () => { const f = Gen.next('mix'); return { text: `${f[0]} ${opSym(f[1])} ${f[2]}`, v: calc(...f) }; };
  function sameSide(v) {
    for (let i = 0; i < 300; i++) { const f = Gen.next('mix'); if (calc(...f) === v) return { text: `${f[0]} ${opSym(f[1])} ${f[2]}`, v }; }
    return { text: String(v), v };
  }
  function next() {
    if (r >= R) return gameEnd(panel, m, '⚖️🏆', `שקלת ${good} מאזניים נכון בניסיון הראשון!`, 'balance');
    r++;
    const L = side();
    let Rt = Math.random() < 0.3 ? sameSide(L.v) : side();
    if (Rt.text === L.text) Rt = side();
    const ans = L.v > Rt.v ? '>' : L.v < Rt.v ? '<' : '=';
    panel.innerHTML = '';
    panel.append(progressDots(R, r - 1));
    const pl = h('div', { class: 'pan' }, L.text), pr = h('div', { class: 'pan' }, Rt.text), mid = h('div', { class: 'scale-mid' }, '?');
    panel.append(h('div', { class: 'scale' }, pl, mid, pr));
    panel.append(h('div', { class: 'muted' }, 'הסימן > פתוח לצד הגדול, כמו פה של תנין שאוכל את המספר הגדול 🐊'));
    panel.append(choiceRow(['<', '=', '>'], ans, first => {
      mid.textContent = ans;
      if (ans === '>') { pl.classList.add('down'); pr.classList.add('up'); }
      if (ans === '<') { pr.classList.add('down'); pl.classList.add('up'); }
      if (first) { good++; Store.addStars(1, mid); }
      m.say(`${L.text} = ${L.v}, ו-${Rt.text} = ${Rt.v}. ${ans === '=' ? 'שווים! המאזניים מאוזנים ⚖️' : 'יפה מאוד!'}`);
      setTimeout(next, 2200);
    }, m));
  }
  next();
};

/* ---------- ⏱️ 60-second race against your own record ---------- */
Screens.race = root => {
  root.append(topbar('מרוץ 60 שניות ⏱️', { back: 'games', level: true }));
  const st = Store.get();
  const key = () => 'race' + level();
  const m = mascot(`כמה תרגילים תספיקי בדקה? מתחרות רק בשיא של עצמך! השיא שלך ברמה הזאת: ${st.records[key()] || 0} 🏁`);
  root.append(m.el);
  const panel = h('div', { class: 'panel center' }); root.append(panel);
  levelListener(() => m.say(`השיא שלך ברמה ${levelInfo().name}: ${st.records[key()] || 0}`));
  let timer = null;
  const prevCleanup = App.cleanup;
  App.cleanup = () => { clearInterval(timer); prevCleanup && prevCleanup(); };
  function startScreen() {
    panel.innerHTML = '';
    panel.append(h('div', { style: { fontSize: '80px' } }, '⏱️'),
      h('div', { class: 'btn-row' }, h('button', { class: 'btn green big', onclick: start }, '🏁 מתחילות!')));
  }
  function start() {
    let left = 60, score = 0;
    panel.innerHTML = '';
    const bar = h('i', { style: { width: '100%' } });
    const scoreEl = h('div', { class: 'big-num' }, '0');
    const q = h('div');
    panel.append(h('div', { class: 'timer-bar' }, bar), scoreEl, q);
    const ask = () => {
      const f = Gen.next('mix'); const ans = calc(...f);
      q.innerHTML = '';
      q.append(eqLine(`${f[0]} ${opSym(f[1])} ${f[2]} = <span class="q">?</span>`));
      const row = h('div', { class: 'choices' });
      for (const o of choicesFor(ans, 3, 0)) {
        const c = h('button', { class: 'choice' }, o);
        c.onclick = () => {
          if (o === ans) { score++; scoreEl.textContent = score; Sound.correct(); ask(); }
          else { c.classList.add('wrong'); Sound.wrong(); c.disabled = true; }
        };
        row.append(c);
      }
      q.append(row);
    };
    ask();
    timer = setInterval(() => {
      left--; bar.style.width = (left / 60 * 100) + '%';
      if (left <= 0) {
        clearInterval(timer);
        const best = st.records[key()] || 0;
        const record = score > best;
        if (record) { st.records[key()] = score; Store.save(); }
        gameDone('race'); if (score >= 20) Cert.award('race20');
        Store.addStars(Math.max(1, Math.round(score / 3)), scoreEl);
        FX.confetti(); Sound.win(); m.happy();
        m.say(record ? `שיא חדש! ${score} תרגילים בדקה! 🏆🎉` : `${score} תרגילים! השיא שלך הוא ${best}. כל אימון מקרב אותך אליו 💪`);
        panel.innerHTML = '';
        panel.append(h('div', { class: 'celebrate' }, h('div', { class: 'big' }, record ? '🏆' : '⏱️'), h('h2', {}, `${score} תרגילים`),
          h('div', { class: 'btn-row' },
            h('button', { class: 'btn green', onclick: start }, '🔁 עוד מרוץ'),
            h('button', { class: 'btn white', onclick: () => App.go('games') }, '🎮 משחקים'))));
      }
    }, 1000);
  }
  startScreen();
};

/* ---------- 🍭 Candy shop: add prices, then work out the change ---------- */
const CANDY = ['🍭', '🍫', '🍩', '🧁', '🍪', '🍦', '🍬', '🥤', '🍿', '🍰', '🎈', '🧸'];
Screens.shop = root => {
  root.append(topbar('חנות הממתקים 🍭', { back: 'games', level: true }));
  const m = mascot('ברוכה הבאה לחנות! בחרי 2 דברים לקנות, ואז נחשב כמה זה עולה וכמה כסף נשאר 🪙');
  root.append(m.el);
  const panel = h('div', { class: 'panel' }); root.append(panel);
  const R = 5; let r = 0, good = 0;
  levelListener(() => {});
  function next() {
    if (r >= R) return gameEnd(panel, m, '🛍️🎉', `קנית ${R} פעמים וחישבת ${good} חשבונות בניסיון הראשון! מוכרת מומחית 🏪`, 'shop');
    r++;
    const lvl = level();
    const wallet = lvl === 1 ? 10 : lvl === 2 ? 20 : lvl === 3 ? 50 : 100;
    const pr = lvl === 1 ? [1, 5] : lvl === 2 ? [2, 12] : lvl === 3 ? [5, 30] : [8, 60];
    const items = shuffle(CANDY).slice(0, 6).map(e => ({ e, p: rand(...pr) }));
    panel.innerHTML = '';
    panel.append(progressDots(R, r - 1), h('div', { class: 'wallet' }, `👛 יש לך ${wallet} 🪙`));
    const shop = h('div', { class: 'shop' }); panel.append(shop);
    const q = h('div'); panel.append(q);
    const sel = [];
    items.forEach(it => {
      const el = h('button', { class: 'shop-item' }, h('div', { class: 'e' }, it.e), h('div', { class: 'p' }, `${it.p} 🪙`));
      el.onclick = () => {
        if (sel.length >= 2 || sel.includes(it)) return;
        sel.push(it); el.classList.add('sel'); Sound.pop();
        if (sel.length === 2) askTotal();
      };
      shop.append(el);
    });
    function askTotal() {
      const [x, y] = sel, total = x.p + y.p;
      q.innerHTML = '';
      q.append(eqLine(`${x.e} ${x.p} + ${y.e} ${y.p} = <span class="q">?</span>`));
      m.say(`כמה עולים ${x.e} ו-${y.e} ביחד?`);
      q.append(choiceRow(choicesFor(total, 3, 0), total, first => {
        if (first) { good++; Store.addStars(1); }
        setTimeout(() => askChange(total), 700);
      }, m));
    }
    function askChange(total) {
      q.innerHTML = '';
      if (total <= wallet) {
        const ch = wallet - total;
        q.append(eqLine(`${wallet} − ${total} = <span class="q">?</span>`));
        m.say(`נכון, ${total}! היו לך ${wallet}. כמה כסף נשאר?`);
        q.append(choiceRow(choicesFor(ch, 3, 0), ch, first => {
          if (first) { good++; Store.addStars(1); }
          m.say(`בדיוק! נשאר לך ${ch} 🪙. תתחדשי ${sel[0].e}${sel[1].e}!`); Sound.magic();
          q.append(h('div', { class: 'btn-row' }, h('button', { class: 'btn green big', onclick: next }, r >= R ? '🏁 סיום' : 'קנייה הבאה 🛒')));
        }, m));
      } else {
        const miss = total - wallet;
        q.append(eqLine(`${total} − ${wallet} = <span class="q">?</span>`));
        m.say(`אוי! ${total} זה יותר מ-${wallet}. כמה כסף חסר לך?`);
        q.append(choiceRow(choicesFor(miss, 3, 0), miss, first => {
          if (first) { good++; Store.addStars(1); }
          m.say(`נכון! חסרים ${miss} 🪙. בפעם הבאה נבחר משהו זול יותר 😉`);
          q.append(h('div', { class: 'btn-row' }, h('button', { class: 'btn green big', onclick: next }, r >= R ? '🏁 סיום' : 'קנייה הבאה 🛒')));
        }, m));
      }
    }
  }
  next();
};

/* ---------- 🎲 Treasure path: roll the die, solve, move ---------- */
Screens.board = root => {
  root.append(topbar('מסלול המטמון 🎲', { back: 'games', level: true }));
  const st = Store.get();
  const m = mascot('מטילים קובייה, פותרים תרגיל, ומתקדמים! מי שמגיעה לאוצר 🏆 מנצחת. ⭐ = כוכב, 🪜 = קפיצה קדימה, 🌀 = מערבולת אחורה');
  root.append(m.el);
  const N = 24;
  const SPECIAL = { 4: '🪜', 7: '⭐', 10: '🌀', 13: '🪜', 16: '⭐', 19: '🌀', 21: '🪜', [N]: '🏆' };
  let pos = 1, turns = 0;
  const board = h('div', { class: 'board' });
  const sqs = [];
  for (let i = 1; i <= N; i++) {
    const s = h('div', { class: 'sq' + (i === N ? ' goal' : '') }, SPECIAL[i] ? h('span', { class: 'sp' }, SPECIAL[i]) : i);
    sqs.push(s); board.append(s);
  }
  const me = h('span', { class: 'me' }, st.avatar);
  const dice = h('div', { class: 'dice' }, '🎲');
  const q = h('div', { class: 'center' });
  const panel = h('div', { class: 'panel center' }, board, dice, q);
  root.append(panel);
  levelListener(() => {});
  const place = () => { sqs[pos - 1].append(me); };
  place();
  const FACES = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
  function turn() {
    q.innerHTML = '';
    q.append(h('div', { class: 'btn-row' }, h('button', { class: 'btn pink big', onclick: roll }, '🎲 להטיל קובייה')));
  }
  async function roll() {
    q.innerHTML = '';
    const n = rand(1, 6); turns++;
    dice.classList.remove('roll'); void dice.offsetWidth; dice.classList.add('roll'); Sound.pop();
    await sleep(600);
    dice.textContent = FACES[n - 1];
    const f = Gen.next('mix'); const ans = calc(...f);
    m.say(`יצא ${n}! פתרי את התרגיל כדי להתקדם ${n} משבצות.`);
    q.append(eqLine(`${f[0]} ${opSym(f[1])} ${f[2]} = <span class="q">?</span>`));
    q.append(choiceRow(choicesFor(ans, 3, 0), ans, async () => {
      await move(n);
    }, null));
    // a wrong answer still lets her try again: choiceRow only resolves on the right answer
  }
  async function move(n) {
    for (let i = 0; i < n && pos < N; i++) { pos++; place(); Sound.hop(); await sleep(260); }
    const sp = SPECIAL[pos];
    if (pos >= N) {
      Store.addStars(5, me);
      return gameEnd(panel, m, '🏆💎', `הגעת לאוצר ב-${turns} תורות! קיבלת 5 כוכבים 🎉`, 'board');
    }
    if (sp === '🪜') { m.say('סולם! קופצים 3 קדימה 🪜'); await sleep(700); for (let i = 0; i < 3 && pos < N; i++) { pos++; place(); Sound.hop(); await sleep(220); } if (pos >= N) return move(0); }
    else if (sp === '⭐') { m.say('מצאת כוכב! ⭐'); Store.addStars(1, me); Sound.magic(); }
    else if (sp === '🌀') { m.say('מערבולת! חוזרים 2 אחורה 🌀 לא נורא!'); await sleep(700); for (let i = 0; i < 2; i++) { pos--; place(); await sleep(220); } }
    else m.say(pick(PRAISE));
    turn();
  }
  turn();
};
