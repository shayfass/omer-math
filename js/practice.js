'use strict';
/* ===== Smart practice: levels, adaptive problems, challenge problems, choose-your-method helper ===== */

const Gen = {
  cache: {},
  /* All candidate facts [a, op, b] for one operation at one level */
  candidates(op, lvl) {
    const key = op + lvl;
    if (this.cache[key]) return this.cache[key];
    const out = [];
    const push = (a, b) => out.push([a, op, b]);
    if (op === '+') {
      if (lvl === 1) { for (let a = 0; a <= 10; a++) for (let b = 0; a + b <= 10; b++) if (a + b >= 2) push(a, b); }
      else if (lvl === 2) { for (let a = 0; a <= 20; a++) for (let b = 0; a + b <= 20; b++) if (a + b >= 5) push(a, b); }
      else { for (let a = 2; a <= 98; a++) for (let b = 2; a + b <= 100; b++) if (a >= 10 || b >= 10) push(a, b); }
    } else if (op === '-') {
      if (lvl === 1) { for (let a = 2; a <= 10; a++) for (let b = 0; b <= a; b++) push(a, b); }
      else if (lvl === 2) { for (let a = 5; a <= 20; a++) for (let b = 0; b <= a; b++) push(a, b); }
      else { for (let a = 20; a <= 100; a++) for (let b = 2; b < a; b++) push(a, b); }
    } else {
      // multiplication tables (division is the reverse)
      const pairs = [];
      if (lvl === 1) { for (const a of [1, 2, 5, 10]) for (let b = 1; b <= 5; b++) { pairs.push([a, b]); pairs.push([b, a]); } }
      else if (lvl === 2) { for (let a = 1; a <= 5; a++) for (let b = 1; b <= 10; b++) { pairs.push([a, b]); pairs.push([b, a]); } }
      else { for (let a = 1; a <= 10; a++) for (let b = 1; b <= 10; b++) pairs.push([a, b]); }
      const seen = new Set();
      for (const [a, b] of pairs) {
        const p = op === '×' ? [a, b] : [a * b, a];
        const k = p.join(',');
        if (!seen.has(k)) { seen.add(k); push(p[0], p[1]); }
      }
    }
    return (this.cache[key] = out);
  },
  /* How often a fact should appear: personal mistakes, focus numbers, and the level's "challenge" problems */
  weight([a, op, b], boostWeak, lvl) {
    const st = Store.get(); const res = calc(a, op, b);
    const f = st.facts[a + op + b];
    let w = 1;
    if (!f) w += 0.5;
    else {
      const tot = f.c + f.w;
      w += (boostWeak ? 8 : 4) * (f.w / tot);
      if (f.c >= 3 && f.w === 0) w *= 0.35;
      if (Date.now() - f.last < 60000) w *= 0.2;
    }
    if (st.settings.focus.some(n => n === a || n === b || n === res)) w += boostWeak ? 8 : 3;
    if (op === '+' || op === '-') {
      if (a === 0 || b === 0) w *= 0.12;
      if (a === 1 || b === 1) w *= 0.4;
      if (lvl === 2) {
        if (op === '+' && a < 10 && b < 10 && res > 10) w *= 3.5;          // crossing ten
        if (op === '-' && a > 10 && b < 10 && b > a - 10) w *= 3.5;        // subtracting across ten
        if (res <= 10 && a <= 10) w *= 0.5;
      } else if (lvl >= 3) {
        const carry = op === '+' ? (a % 10) + (b % 10) >= 10 : (a % 10) < (b % 10);
        if (carry) w *= lvl === 4 ? 3 : 2;
        if (a >= 10 && b >= 10) w *= 1.6;
        if (b < 10 || a < 10) w *= 0.6;
      }
    } else {
      if (a === 1 || b === 1) w *= 0.3;
      if (op === '×' && (a === 10 || b === 10) && lvl >= 3) w *= 0.5;
    }
    return w;
  },
  opsFor(mode) {
    const st = Store.get();
    const enabled = st.settings.ops.length ? st.settings.ops : ['+'];
    return { add: ['+'], sub: ['-'], mul: ['×'], div: ['÷'] }[mode] || enabled;
  },
  /* A single fact [a, op, b] (used by games too) */
  next(mode, recent = []) {
    const lvl = level();
    const ops = this.opsFor(mode);
    let cands = (mode === 'garden' && this.custom ? this.custom : ops.flatMap(op => this.candidates(op, lvl))).filter(p => !recent.includes(p.join('')));
    const st = Store.get();
    const boost = mode === 'weak';
    if (boost) {
      const weak = cands.filter(p => {
        const f = st.facts[p.join('')]; const res = calc(...p);
        return (f && f.w > 0) || st.settings.focus.some(n => n === p[0] || n === p[2] || n === res);
      });
      if (weak.length >= 4) cands = weak;
    }
    const ws = cands.map(p => this.weight(p, boost, lvl));
    let r = Math.random() * ws.reduce((x, y) => x + y, 0);
    for (let i = 0; i < cands.length; i++) { r -= ws[i]; if (r <= 0) return cands[i]; }
    return cands[cands.length - 1] || [2, '+', 3];
  },
  /* Three numbers in a row, e.g. 23 + 15 − 8 */
  chain(mode) {
    const lvl = level();
    const ops = this.opsFor(mode).filter(o => o === '+' || o === '-');
    const useOps = ops.length ? ops : ['+', '-'];
    const max = lvl === 1 ? 10 : lvl === 2 ? 20 : 100;
    for (let tries = 0; tries < 200; tries++) {
      const o1 = pick(useOps), o2 = pick(useOps);
      const small = lvl <= 2 ? [1, Math.max(2, Math.floor(max / 3))] : [3, 35];
      const a = o1 === '-' ? rand(Math.floor(max / 2), max) : rand(1, Math.floor(max * 0.6));
      const b = rand(...small), c = rand(...small);
      const v1 = calc(a, o1, b), v2 = calc(v1, o2, c);
      if (v1 < 0 || v1 > max || v2 < 0 || v2 > max) continue;
      return { nums: [a, b, c], ops: [o1, o2], miss: null };
    }
    return { nums: [5, 3, 2], ops: ['+', '-'], miss: null };
  },
  /* A missing number, e.g. 8 + ? = 15 */
  missing(mode, recent) {
    let f; let guard = 0;
    do { f = this.next(mode, recent); } while ((f[0] === 0 || f[2] === 0) && guard++ < 20);
    const [a, op, b] = f;
    return { nums: [a, b], ops: [op], miss: Math.random() < 0.6 ? 1 : 0 };
  },
  /* A full problem for the practice screen */
  problem(mode, recent) {
    const lvl = level();
    if (mode === 'garden' && this.custom && this.custom.length) { this.gi = ((this.gi || 0) % this.custom.length); const [a, op, b] = this.custom[this.gi++]; return { nums: [a, b], ops: [op], miss: null }; }
    if (mode === 'challenge') return Math.random() < 0.5 ? this.chain('mix') : this.missing('mix', recent);
    const r = Math.random();
    const pm = this.opsFor(mode).some(o => o === '+' || o === '-');
    if (lvl === 4 && mode !== 'weak') {
      if (r < 0.3 && pm) return this.chain(mode);
      if (r < 0.6) return this.missing(mode, recent);
    }
    if (lvl === 3 && mode !== 'weak' && r < 0.2) return this.missing(mode, recent);
    const [a, op, b] = this.next(mode, recent);
    return { nums: [a, b], ops: [op], miss: null };
  }
};

const probValue = p => evalChain(p.nums, p.ops);
const probAnswer = p => (p.miss == null ? probValue(p) : p.nums[p.miss]);
function probWords(p) {
  const s = p.nums.map((n, i) => (i === p.miss ? 'כַּמָּה' : numWords(n)) + (p.ops[i] ? ' ' + opWord(p.ops[i]) : '')).join(' ');
  return p.miss == null ? s + ' שָׁוֶה?' : s + ' שָׁוֶה ' + numWords(probValue(p)) + '?';
}
function probEl(p, box) {
  const el = h('div', { class: 'problem' });
  p.nums.forEach((n, i) => {
    el.append(i === p.miss ? box : h('span', {}, n));
    if (p.ops[i]) el.append(h('span', { class: 'op' }, opSym(p.ops[i])));
  });
  el.append(h('span', { class: 'eq' }, '='));
  el.append(p.miss == null ? box : h('span', {}, probValue(p)));
  return el;
}
function methodsForProblem(p) {
  if (p.nums.length === 3) return ['steps'];
  if (p.miss != null) return ['backwards'];
  return methodsFor(p.nums[0], p.ops[0], p.nums[1]);
}
function runMethod(key, stage, p, ui) {
  if (PMETHODS[key]) return PMETHODS[key](stage, p, ui);
  return Methods[key](stage, p.nums[0], p.ops[0], p.nums[1], ui);
}

Screens.practiceMenu = root => {
  root.append(topbar('אימון חכם 🎯', { level: true }));
  const st = Store.get();
  const focus = st.settings.focus;
  const weakFacts = Object.entries(st.facts).filter(([k, f]) => f.w > 0).length;
  root.append(mascot('בכל תרגיל אפשר לבקש עזרה ולבחור דרך לפתור. אני זוכרת מה קשה לך ומתרגלת את זה יותר. רוצה יותר קשה או יותר קל? לחצי על הרמה למעלה ☝️').el);
  const grid = h('div', { class: 'grid' });
  const L = levelInfo();
  const card = (mode, emoji, title, sub, cls) => h('button', { class: 'card ' + cls, onclick: () => App.go('practice', mode) },
    h('div', { class: 'emoji' }, emoji), h('div', { class: 'title' }, title), h('div', { class: 'sub' }, sub));
  grid.append(
    card('add', '➕', 'חיבור', `${L.icon} ${L.desc}`, 'c-green'),
    card('sub', '➖', 'חיסור', `${L.icon} ${L.desc}`, 'c-blue'));
  if (st.settings.ops.includes('×')) grid.append(card('mul', '✖️', 'כפל', 'לוח הכפל', 'c-orange'));
  if (st.settings.ops.includes('÷')) grid.append(card('div', '➗', 'חילוק', 'חלוקה שווה', 'c-purple'));
  grid.append(
    card('mix', '🔀', 'מעורב', 'כל הפעולות ביחד', 'c-yellow'),
    card('challenge', '🧩', 'תרגילי אתגר', 'שלושה מספרים ומספר חסר', 'c-orange'),
    card('weak', '💪', 'המספרים המאתגרים שלי',
      focus.length ? `מתרגלים: ${focus.join(', ')}` : (weakFacts ? 'תרגילים שהיו קשים קודם' : 'מתחזקים במה שקשה'), 'c-pink'));
  root.append(grid);
  const onLevel = () => App.go('practiceMenu');
  document.addEventListener('level-changed', onLevel);
  App.cleanup = () => document.removeEventListener('level-changed', onLevel);
};

Screens.practice = (root, mode) => {
  const titles = { garden: 'משקים את הגן 💧', add: 'חיבור ➕', sub: 'חיסור ➖', mul: 'כפל ✖️', div: 'חילוק ➗', mix: 'מעורב 🔀', challenge: 'אתגר 🧩', weak: 'מתחזקות 💪' };
  root.append(topbar(titles[mode] || 'אימון', { back: 'practiceMenu', level: true }));
  const N = 10; let idx = 0, stars = 0, firstTry = 0; const recent = [];
  const prog = h('div', { class: 'progress' });
  const m = mascot(`יאללה ${kidName()}! 10 תרגילים. לא ממהרים, חושבים בכיף 🦉`);
  const card = h('div', { class: 'panel' });
  root.append(prog, m.el, card);
  const onLevel = () => m.say(`עברנו לרמה ${levelInfo().name}! התרגיל הבא כבר יהיה ברמה החדשה ${levelInfo().icon}`);
  document.addEventListener('level-changed', onLevel);
  App.cleanup = () => document.removeEventListener('level-changed', onLevel);

  function renderProgress() {
    prog.innerHTML = '';
    for (let i = 0; i < N; i++) prog.append(h('i', { class: i < idx ? 'done' : i === idx ? 'cur' : '' }, i < idx ? '⭐' : ''));
  }

  function next() {
    if (idx >= N) return finish();
    const p = Gen.problem(mode, recent);
    recent.push(p.nums.slice(0, 2).join(p.ops[0])); if (recent.length > 5) recent.shift();
    renderProgress(); show(p);
  }

  function show(p) {
    card.innerHTML = '';
    const ans = probAnswer(p);
    const plain = p.nums.length === 2 && p.miss == null;
    let typed = '', attempts = 0, usedHelp = false, done = false, reflected = false;
    const box = h('span', { class: 'answer-box' }, '?');
    const words = probWords(p);
    if (p.nums.length === 3) card.append(h('div', { class: 'center muted' }, '🧩 שלושה מספרים: פותרים לפי הסדר'));
    else if (p.miss != null) card.append(h('div', { class: 'center muted' }, '🔍 איזה מספר מסתתר?'));
    card.append(h('div', { style: { textAlign: 'left' } },
      h('button', { class: 'btn white small say-only', onclick: () => Speech.say(words) }, '🔊 הקריאי')), probEl(p, box));
    Speech.say(words);

    const setTyped = v => { typed = v; box.textContent = typed || '?'; box.className = 'answer-box'; };
    const keypad = h('div', { class: 'keypad' });
    for (const d of [1, 2, 3, 4, 5, 6, 7, 8, 9, 0]) {
      keypad.append(h('button', { class: 'key', onclick: () => { if (done) return; Sound.click(); if (typed.length < 3) setTyped(typed === '0' ? String(d) : typed + d); } }, d));
    }
    const mic = Voice.button(n => { if (done) return; setTyped(String(n)); setTimeout(check, 300); }, () => m.say('לא שמעתי מספר. לחצי על 🎤 ואמרי את התשובה בקול 🙂'));
    keypad.append(h('button', { class: 'key del', style: { gridColumn: mic ? 'span 1' : 'span 2' }, onclick: () => { if (!done) setTyped(typed.slice(0, -1)); } }, mic ? '⌫' : '⌫ מחיקה'));
    if (mic) keypad.append(mic);
    keypad.append(h('button', { class: 'key go', style: { gridColumn: 'span 3' }, onclick: check }, '✔ בדיקה'));
    card.append(keypad);

    // helper
    const methods = methodsForProblem(p);
    const helper = h('div', { class: 'helper' });
    const chips = h('div', { class: 'method-chips' });
    const stage = h('div', { class: 'method-stage' });
    const explain = h('div', { class: 'explain' });
    const ui = { explain(t) { explain.innerHTML = richText(t); Speech.say(t); } };
    let current = null;
    function open(key) {
      if (!done) usedHelp = true;
      current = key;
      [...chips.children].forEach(c => c.classList.toggle('active', c.dataset.k === key));
      stage.innerHTML = ''; stage.append(explain);
      runMethod(key, stage, p, ui);
      chips.style.display = '';
    }
    methods.forEach((k, i) => chips.append(h('button', { class: 'method-chip' + (i === 0 ? ' rec' : ''), 'data-k': k, onclick: () => { Sound.click(); open(k); } },
      METHOD_INFO[k].icon + ' ' + METHOD_INFO[k].label)));
    const helpTitle = h('div', { class: 'helper-title' }, '🦉 צריכה עזרה? בחרי דרך לפתור:');
    chips.style.display = 'none';
    const helpBtn = h('button', { class: 'btn yellow' }, `🦉 עזרה מ${HN()}`);
    helpBtn.onclick = () => { Sound.click(); helpBtn.remove(); helper.prepend(helpTitle); chips.style.display = ''; if (methods.length === 1) open(methods[0]); };
    helper.append(helpBtn, chips, stage);
    card.append(helper);

    function check() {
      if (done || !typed) return;
      if (+typed === ans) return success();
      attempts++;
      box.classList.remove('bad'); void box.offsetWidth; box.classList.add('bad');
      Sound.wrong();
      setTimeout(() => { if (!done) setTyped(''); }, 700);
      if (attempts === 1) {
        m.say(pick(ENCOURAGE) + ' הנה דרך שיכולה לעזור 👇');
        if (helpBtn.isConnected) { helpBtn.remove(); helper.prepend(helpTitle); }
        open(methods[0]);
      } else if (attempts === 2) {
        m.say(methods[1] ? 'בואי ננסה דרך אחרת! 🌈' : 'כמעט! קראי שוב את ההסבר של העזרה 💜');
        if (methods[1]) open(methods[1]);
      } else {
        m.say(`התשובה היא ${ans}. עכשיו כשאת יודעת, הקלידי אותה. בפעם הבאה זה יהיה קל יותר 💜`);
        stage.prepend(h('div', { class: 'eqline', html: `<span class="hl">${ans}</span>` }));
      }
    }

    function success() {
      done = true;
      box.className = 'answer-box ok'; box.textContent = ans;
      Sound.correct(); m.happy();
      const cheered = Cheer.maybe();
      m.say(attempts === 0 && !usedHelp ? pick(PRAISE) : pick(['הצלחת! וביקשת עזרה כשצריך, זה חכם! 🦉', 'כל הכבוד שלא ויתרת! 💪', 'יש! התאמצת והצלחת 🌟']), !cheered);
      if (plain || p.miss != null) Store.record(p.nums[0], p.ops[0], p.nums[1], attempts === 0, usedHelp);
      else { const st = Store.get(); st.solved++; if (attempts === 0) st.correct++; Store.save(); }
      const bonus = (p.nums.length === 3 || p.miss != null) && attempts === 0 ? 1 : 0;
      Store.addStars(1 + bonus, box); stars += 1 + bonus;
      if (bonus) FX.toast('🧩 תרגיל אתגר! כוכב בונוס ⭐');
      if (attempts === 0) firstTry++;
      idx++; renderProgress();
      keypad.remove();
      const after = h('div', { class: 'reflect' });
      const reflectRow = h('div', { class: 'method-chips' });
      ['🧠 ידעתי בעל-פה', '👆 ספרתי', '🔟 השלמתי ל-10', '🦋 כפולות', '🐸 ציר מספרים', '✨ דרך משלי'].forEach(lbl => {
        reflectRow.append(h('button', { class: 'method-chip', onclick: e => {
          if (reflected) return; reflected = true;
          e.currentTarget.classList.add('active');
          const st = Store.get(); st.methods[lbl] = (st.methods[lbl] || 0) + 1; Store.save();
          Store.addStars(1, e.currentTarget); stars++;
          m.say(lbl.includes('משלי') ? 'דרך משלך? איזו יצירתית! אפשר לצייר אותה במעבדה היצירתית 🎨' : 'איזה יופי שאת יודעת להסביר איך חשבת! ⭐ בונוס');
        } }, lbl));
      });
      after.append(h('div', { class: 'lbl center' }, 'איך פתרת? (בונוס ⭐)'), reflectRow);
      const other = methods.filter(k => k !== current);
      const row = h('div', { class: 'btn-row' });
      if (other.length) {
        let oi = 0;
        row.append(h('button', { class: 'btn pink', onclick: () => {
          if (helpBtn.isConnected) helpBtn.remove();
          helpTitle.textContent = '👀 עוד דרך להגיע לאותה תשובה:';
          if (!helpTitle.isConnected) helper.prepend(helpTitle);
          open(other[oi % other.length]); oi++;
          m.say('יש הרבה דרכים להגיע לאותה תשובה, וכולן נכונות! 🌈');
        } }, '👀 עוד דרך לפתור'));
      }
      row.append(h('button', { class: 'btn green big', onclick: () => { Sound.click(); next(); } }, idx >= N ? '🏁 סיום' : 'הבא ⬅'));
      card.insertBefore(after, helper);
      card.insertBefore(row, helper);
    }
  }

  function finish() {
    card.innerHTML = '';
    prog.innerHTML = '';
    FX.confetti(90); Sound.win(); m.happy();
    const eggs = Store.eggs();
    m.say(firstTry >= 8 ? `וואו ${kidName()}! ${firstTry} תרגילים כבר בניסיון הראשון! 🏆` : 'סיימת 10 תרגילים! כל תרגיל מחזק את המוח שלך 🧠💜');
    const L = level();
    const up = firstTry >= 9 && L < 4;
    card.append(h('div', { class: 'celebrate' },
      h('div', { class: 'big' }, '🏆'), h('h2', {}, 'סיימת סבב!'),
      h('p', { style: { fontSize: '22px' } }, `הרווחת ${stars} כוכבים ⭐`),
      up ? h('p', { style: { fontSize: '20px' } }, `זה היה קל לך! רוצה לנסות רמה ${LEVELS[L].icon} ${LEVELS[L].name}?`) : null,
      eggs ? h('p', { style: { fontSize: '22px' } }, `🥚 יש לך ${eggs} ביצת הפתעה לפתוח!`) : null,
      h('div', { class: 'btn-row' },
        up ? h('button', { class: 'btn pink', onclick: () => { setLevel(L + 1); App.go('practice', mode); } }, `${LEVELS[L].icon} לרמה הבאה`) : null,
        h('button', { class: 'btn green', onclick: () => App.go('practice', mode) }, '🔁 עוד סבב'),
        eggs ? h('button', { class: 'btn yellow', onclick: () => App.go('stickers') }, '🥚 לפתוח הפתעה') : null,
        mode === 'garden' ? h('button', { class: 'btn blue', onclick: () => App.go('garden', Gen.custom && Gen.custom[0] ? Gen.custom[0][1] : '+') }, '🌱 לגן') : null,
        h('button', { class: 'btn white', onclick: () => App.go('home') }, '🏠 הביתה'))));
  }

  next();
};
