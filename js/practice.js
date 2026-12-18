'use strict';
/* ===== Smart practice: adaptive problems + choose-your-method helper ===== */

const Gen = {
  cache: {},
  candidates(ops, max) {
    const key = ops.join('') + max;
    if (this.cache[key]) return this.cache[key];
    const out = [];
    if (max <= 20) {
      for (const op of ops) for (let a = 0; a <= max; a++) for (let b = 0; b <= max; b++) {
        if (op === '+' && a + b <= max && a + b >= 2) out.push([a, op, b]);
        if (op === '-' && b <= a && a >= 2) out.push([a, op, b]);
      }
    } else {
      // up to 100: mostly no carrying / borrowing (age-appropriate), plus small facts
      for (const op of ops) {
        for (let a = 10; a <= 99; a++) for (let b = 1; b <= 99; b++) {
          if (op === '+' && a + b <= max && (a % 10) + (b % 10) < 10 && (a + b) % 3 === 0) out.push([a, op, b]);
          if (op === '-' && b < a && (a % 10) >= (b % 10) && (a + b) % 3 === 0) out.push([a, op, b]);
        }
        for (let a = 2; a <= 20; a++) for (let b = 1; b <= 10; b++) {
          if (op === '+' && a + b <= 20) out.push([a, op, b]);
          if (op === '-' && b <= a) out.push([a, op, b]);
        }
      }
    }
    return (this.cache[key] = out);
  },
  weight([a, op, b], boostWeak) {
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
    if (a === 0 || b === 0) w *= 0.15;
    if (b === 1 || a === 1) w *= 0.5;
    return w;
  },
  next(mode, recent) {
    const st = Store.get();
    const ops = mode === 'add' ? ['+'] : mode === 'sub' ? ['-'] : (st.settings.ops.length ? st.settings.ops : ['+']);
    let cands = this.candidates(ops, st.settings.max).filter(p => !recent.includes(p.join('')));
    const boost = mode === 'weak';
    if (boost) {
      const weak = cands.filter(p => {
        const f = st.facts[p.join('')]; const res = calc(...p);
        return (f && f.w > 0) || st.settings.focus.some(n => n === p[0] || n === p[2] || n === res);
      });
      if (weak.length >= 4) cands = weak;
    }
    const ws = cands.map(p => this.weight(p, boost));
    let r = Math.random() * ws.reduce((x, y) => x + y, 0);
    for (let i = 0; i < cands.length; i++) { r -= ws[i]; if (r <= 0) return cands[i]; }
    return cands[cands.length - 1] || [2, '+', 3];
  }
};

Screens.practiceMenu = root => {
  root.append(topbar('אימון חכם 🎯'));
  const st = Store.get();
  const focus = st.settings.focus;
  const weakFacts = Object.entries(st.facts).filter(([k, f]) => f.w > 0).length;
  root.append(mascot('בכל תרגיל אפשר לבקש עזרה ולבחור דרך לפתור. אני זוכרת מה קשה לך ומתרגלת את זה יותר — ככה המוח מתחזק! 💪').el);
  const grid = h('div', { class: 'grid' });
  const card = (mode, emoji, title, sub, cls) => h('button', { class: 'card ' + cls, onclick: () => App.go('practice', mode) },
    h('div', { class: 'emoji' }, emoji), h('div', { class: 'title' }, title), h('div', { class: 'sub' }, sub));
  grid.append(
    card('add', '➕', 'חיבור', `תרגילים עד ${st.settings.max}`, 'c-green'),
    card('sub', '➖', 'חיסור', `תרגילים עד ${st.settings.max}`, 'c-blue'),
    card('mix', '🔀', 'מעורב', 'גם חיבור וגם חיסור', 'c-yellow'),
    card('weak', '💪', 'המספרים המאתגרים שלי',
      focus.length ? `מתרגלים: ${focus.join(', ')}` : (weakFacts ? 'תרגילים שהיו קשים קודם' : 'מתחזקים במה שקשה'), 'c-pink'));
  root.append(grid);
};

Screens.practice = (root, mode) => {
  const titles = { add: 'חיבור ➕', sub: 'חיסור ➖', mix: 'מעורב 🔀', weak: 'מתחזקות 💪' };
  root.append(topbar(titles[mode] || 'אימון', { back: 'practiceMenu' }));
  const N = 10; let idx = 0, stars = 0, firstTry = 0; const recent = [];
  const prog = h('div', { class: 'progress' });
  const m = mascot(`יאללה ${kidName()}! 10 תרגילים. לא ממהרים — חושבים בכיף 🦉`);
  const card = h('div', { class: 'panel' });
  root.append(prog, m.el, card);

  function renderProgress() {
    prog.innerHTML = '';
    for (let i = 0; i < N; i++) prog.append(h('i', { class: i < idx ? 'done' : i === idx ? 'cur' : '' }, i < idx ? '⭐' : ''));
  }

  function next() {
    if (idx >= N) return finish();
    const p = Gen.next(mode, recent);
    recent.push(p.join('')); if (recent.length > 5) recent.shift();
    renderProgress(); show(...p);
  }

  function show(a, op, b) {
    card.innerHTML = '';
    const ans = calc(a, op, b);
    let typed = '', attempts = 0, usedHelp = false, done = false, reflected = false;
    const box = h('span', { class: 'answer-box' }, '?');
    const prob = h('div', { class: 'problem' }, h('span', {}, a), h('span', { class: 'op' }, opSym(op)), h('span', {}, b), h('span', { class: 'eq' }, '='), box);
    card.append(h('div', { style: { textAlign: 'left' } },
      h('button', { class: 'btn white small say-only', onclick: () => Speech.say(exprWords(a, op, b) + ' שווה?') }, '🔊 הקריאי')), prob);
    Speech.say(exprWords(a, op, b) + ' שווה?');

    const setTyped = v => { typed = v; box.textContent = typed || '?'; box.className = 'answer-box'; };
    const keypad = h('div', { class: 'keypad' });
    for (const d of [1, 2, 3, 4, 5, 6, 7, 8, 9, 0]) {
      keypad.append(h('button', { class: 'key', onclick: () => { if (done) return; Sound.click(); if (typed.length < 3) setTyped(typed === '0' ? String(d) : typed + d); } }, d));
    }
    keypad.append(h('button', { class: 'key del', style: { gridColumn: 'span 2' }, onclick: () => { if (!done) setTyped(typed.slice(0, -1)); } }, '⌫ מחיקה'));
    keypad.append(h('button', { class: 'key go', style: { gridColumn: 'span 3' }, onclick: check }, '✔ בדיקה'));
    card.append(keypad);

    // helper
    const methods = methodsFor(a, op, b);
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
      Methods[key](stage, a, op, b, ui);
      chips.style.display = '';
    }
    methods.forEach((k, i) => chips.append(h('button', { class: 'method-chip' + (i === 0 ? ' rec' : ''), 'data-k': k, onclick: () => { Sound.click(); open(k); } },
      METHOD_INFO[k].icon + ' ' + METHOD_INFO[k].label)));
    const helpTitle = h('div', { class: 'helper-title' }, '🦉 צריכה עזרה? בחרי דרך לפתור:');
    chips.style.display = 'none';
    const helpBtn = h('button', { class: 'btn yellow' }, '🦉 עזרה מנומי');
    helpBtn.onclick = () => { Sound.click(); helpBtn.remove(); helper.prepend(helpTitle); chips.style.display = ''; };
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
        m.say('בואי ננסה דרך אחרת! 🌈');
        open(methods[1] || methods[0]);
      } else {
        m.say(`התשובה היא ${ans}. עכשיו כשאת יודעת — הקלידי אותה, ובפעם הבאה זה יהיה קל יותר 💜`);
        stage.prepend(eqLine(`${a} ${opSym(op)} ${b} = <span class="hl">${ans}</span>`));
      }
    }

    function success() {
      done = true;
      box.className = 'answer-box ok'; box.textContent = ans;
      Sound.correct(); m.happy();
      m.say(attempts === 0 && !usedHelp ? pick(PRAISE) : pick(['הצלחת! וביקשת עזרה כשצריך — זה חכם! 🦉', 'כל הכבוד שלא ויתרת! 💪', 'יש! התאמצת והצלחת 🌟']));
      Store.record(a, op, b, attempts === 0, usedHelp);
      Store.addStars(1, box); stars++;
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
          m.say('יש הרבה דרכים להגיע לאותה תשובה — וכולן נכונות! 🌈');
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
    m.say(firstTry >= 8 ? `וואו ${kidName()}! ${firstTry} תרגילים כבר בניסיון הראשון! 🏆` : `סיימת 10 תרגילים! כל תרגיל מחזק את המוח שלך 🧠💜`);
    card.append(h('div', { class: 'celebrate' },
      h('div', { class: 'big' }, '🏆'), h('h2', {}, 'סיימת סבב!'),
      h('p', { style: { fontSize: '22px' } }, `הרווחת ${stars} כוכבים ⭐`),
      eggs ? h('p', { style: { fontSize: '22px' } }, `🥚 יש לך ${eggs} ביצת הפתעה לפתוח!`) : null,
      h('div', { class: 'btn-row' },
        h('button', { class: 'btn green', onclick: () => App.go('practice', mode) }, '🔁 עוד סבב'),
        eggs ? h('button', { class: 'btn yellow', onclick: () => App.go('stickers') }, '🥚 לפתוח הפתעה') : null,
        h('button', { class: 'btn white', onclick: () => App.go('home') }, '🏠 הביתה'))));
  }

  next();
};
