'use strict';
/* ===== Games: balloons (number bonds), frog jumps, memory, "Is Numi right?" ===== */

Screens.games = root => {
  root.append(topbar('משחקים 🎮', { level: true }));
  root.append(mascot('בחרי משחק! בכל משחק מרוויחים כוכבים ⭐ רוצה יותר קשה? לחצי על הרמה למעלה ☝️').el);
  const g = h('div', { class: 'grid' });
  const card = (scr, emoji, title, sub, cls, badge) => h('button', { class: 'card ' + cls, onclick: () => App.go(scr) },
    badge ? h('span', { class: 'badge new' }, badge) : null,
    h('div', { class: 'emoji' }, emoji), h('div', { class: 'title' }, title), h('div', { class: 'sub' }, sub));
  g.append(
    card('duel', '👨‍👧', 'משחק לשניים', 'מרוץ מול אבא, אמא או אח', 'c-pink', 'חדש'),
    card('board', '🎲', 'מסלול המטמון', 'קובייה, תרגיל, ומתקדמים לאוצר', 'c-yellow'),
    card('train', '🚂', 'רכבת המספרים', 'פלוס ומינוס ברצף', 'c-blue'),
    card('shop', '🍭', 'חנות הממתקים', 'מחירים ועודף', 'c-pink'),
    card('race', '⏱️', 'מרוץ 60 שניות', 'לשבור את השיא שלך', 'c-orange'),
    card('balance', '⚖️', 'המאזניים', 'איזה צד גדול יותר?', 'c-purple'),
    card('sign', '❓', 'הסימן החסר', 'פלוס או מינוס?', 'c-green'),
    card('hiding', '🔍', 'מי מתחבא?', 'מוצאים את המספר החסר', 'c-blue'),
    card('balloons', '🎈', 'בלונים של חברים', 'מי משלים למספר הקסם?', 'c-blue'),
    card('frog', '🐸', 'לאן הצפרדע תקפוץ?', 'ניחוש על ציר המספרים', 'c-green'),
    card('memory', '🃏', 'משחק זיכרון', 'מוצאים תרגיל ותשובה', 'c-purple'),
    card('numiWrong', '🤔', `${HN()} ${G('מתבלבל', 'מתבלבלת')}`, `האם ${HN()} ${G('צדק', 'צדקה')}?`, 'c-orange'));
  root.append(g);
};

/* ---------- Balloons: number bonds to a target ---------- */
Screens.balloons = (root, target = 10) => {
  root.append(topbar('בלונים של חברים 🎈', { back: 'games', level: true }));
  const m = mascot(`מספר הקסם הוא ${target}! על כל בלון יש מספר. מי החבר שלו שיחד הם ${target}?`);
  root.append(m.el);
  const tchips = h('div', { class: 'btn-row' });
  [5, 10, 20].forEach(t => tchips.append(h('button', { class: 'btn small ' + (t === target ? 'pink' : 'white'), onclick: () => App.go('balloons', t) }, `מספר הקסם: ${t}`)));
  root.append(tchips);
  const sky = h('div', { class: 'balloon-sky' });
  const badge = h('div', { class: 'target-badge' }, `🎯 ${target}`);
  const score = h('div', { class: 'target-badge', style: { right: 'auto', left: '12px' } }, '🎈 0/10');
  sky.append(badge, score);
  const panel = h('div', { class: 'panel center' });
  root.append(sky, panel);
  const colors = ['#ff6fa8', '#42a5f5', '#2ec37f', '#ff9a3c', '#8e6cff', '#ffc93c'];
  let round = 0, popped = 0, last = -1;

  function next() {
    if (round >= 10) return end();
    round++;
    sky.querySelectorAll('.balloon').forEach(b => b.remove());
    let n; do { n = target === 20 ? rand(4, 16) : rand(target === 5 ? 0 : 1, target - (target === 5 ? 0 : 1)); } while (n === last); last = n;
    const ans = target - n;
    const col = pick(colors);
    const b = h('div', { class: 'balloon', style: { background: col, borderBottomColor: col } }, n);
    b.style.color = col === '#ffc93c' ? '#2d2250' : '#fff';
    sky.append(b);
    panel.innerHTML = '';
    panel.append(h('div', { class: 'eqline' }, `${n} + `, h('span', { class: 'q' }, '?'), ` = ${target}`));
    const row = h('div', { class: 'choices' }); let tries = 0;
    for (const o of choicesFor(ans, 3, 0, target)) {
      const c = h('button', { class: 'choice' }, o);
      c.onclick = () => {
        if (o === ans) {
          c.classList.add('right'); b.classList.add('popped'); Sound.pop(); setTimeout(() => Sound.correct(), 120);
          popped++; score.textContent = `🎈 ${popped}/10`;
          if (tries === 0) Store.addStars(1, c);
          m.say(`${pick(PRAISE)} ${n} ו-${ans} הם חברים של ${target}!`);
          row.querySelectorAll('button').forEach(x => x.disabled = true);
          setTimeout(next, 1300);
        } else {
          tries++; c.classList.add('wrong'); Sound.wrong(); b.classList.add('wobble');
          setTimeout(() => { c.classList.remove('wrong'); b.classList.remove('wobble'); }, 500);
          if (target === 10 && !panel.querySelector('.tenframe')) {
            panel.append(h('div', { class: 'frames' }, tenFrame(Array(n).fill('a'))));
            m.say(`רמז: כמה מקומות ריקים יש במסגרת? 🤔`);
          } else m.say(pick(ENCOURAGE));
        }
      };
      row.append(c);
    }
    panel.append(row);
  }
  function end() {
    sky.querySelectorAll('.balloon').forEach(b => b.remove());
    FX.confetti(); Sound.win(); m.happy();
    gameDone('balloons');
    m.say(`פוצצת ${popped} בלונים! את מכירה את החברים של ${target} 🎉`);
    panel.innerHTML = '';
    panel.append(h('div', { class: 'celebrate' }, h('div', { class: 'big' }, '🎈🎉🎈'),
      h('div', { class: 'btn-row' },
        h('button', { class: 'btn green', onclick: () => App.go('balloons', target) }, '🔁 שוב'),
        h('button', { class: 'btn white', onclick: () => App.go('games') }, '🎮 משחקים'))));
  }
  next();
};

/* ---------- Frog: predict where the frog lands ---------- */
Screens.frog = root => {
  root.append(topbar('לאן הצפרדע תקפוץ? 🐸', { back: 'games', level: true }));
  const m = mascot('קופי עומדת לקפוץ! לחצי על המספר שבו לדעתך היא תנחת 🎯');
  root.append(m.el);
  const panel = h('div', { class: 'panel' });
  root.append(panel);
  let round = 0, good = 0;
  const R = 8;
  function next() {
    if (round >= R) return end();
    round++;
    panel.innerHTML = '';
    const op = Math.random() < 0.5 ? '+' : '-';
    const top = level() === 1 ? 10 : 20;
    const b = level() === 1 ? rand(1, 4) : level() === 2 ? rand(2, 7) : rand(4, 9);
    const a = op === '+' ? rand(0, top - b) : rand(b, top);
    const res = calc(a, op, b);
    panel.append(h('div', { class: 'progress' }, Array.from({ length: R }, (_, i) => h('i', { class: i < round - 1 ? 'done' : i === round - 1 ? 'cur' : '' }))));
    panel.append(eqLine(`${a} ${opSym(op)} ${b} = <span class="q">?</span>`));
    panel.append(h('div', { class: 'center muted' }, op === '+' ? `קופי ב-${a} ותקפוץ ${b} קדימה` : `קופי ב-${a} ותקפוץ ${b} אחורה`));
    const nl = new NumberLine(panel, 0, level() === 1 ? 10 : 20, { step: 40 });
    nl.setFrog(a); nl.mark(a);
    Speech.say(`קופי ב${numWords(a)}. ${op === '+' ? 'קופצת קדימה' : 'קופצת אחורה'} ${numWords(b)}. איפה היא תנחת?`);
    let locked = false;
    nl.onTap(async n => {
      if (locked) return; locked = true;
      nl.mark(n, 'mark'); Sound.click();
      const dir = op === '+' ? 1 : -1;
      for (let i = 1; i <= b; i++) await nl.hopTo(a + dir * i);
      if (n === res) {
        nl.mark(n, 'good'); good++; Sound.correct(); m.happy(); Store.addStars(1, nl.frog);
        m.say(`${pick(PRAISE)} ${a} ${opSym(op)} ${b} = ${res}`);
      } else {
        nl.mark(n, 'bad'); nl.mark(res, 'good'); Sound.wrong();
        m.say(`קופי נחתה על ${res}. ניחשת ${n} — ${Math.abs(n - res) <= 2 ? 'ממש קרוב!' : 'בפעם הבאה נספור את הקפיצות באצבע 👆'} ${a} ${opSym(op)} ${b} = ${res}`);
      }
      panel.append(h('div', { class: 'btn-row' }, h('button', { class: 'btn green big', onclick: next }, round >= R ? '🏁 סיום' : 'עוד קפיצה ⬅')));
    });
  }
  function end() {
    FX.confetti(); Sound.win();
    gameDone('frog');
    m.say(`ניחשת נכון ${good} מתוך ${R}! הצפרדע גאה בך 🐸💚`);
    panel.innerHTML = '';
    panel.append(h('div', { class: 'celebrate' }, h('div', { class: 'big' }, '🐸🏆'),
      h('div', { class: 'btn-row' },
        h('button', { class: 'btn green', onclick: () => App.go('frog') }, '🔁 שוב'),
        h('button', { class: 'btn white', onclick: () => App.go('games') }, '🎮 משחקים'))));
  }
  next();
};

/* ---------- Memory: match problem cards with answer cards ---------- */
Screens.memory = root => {
  root.append(topbar('משחק זיכרון 🃏', { back: 'games', level: true }));
  const m = mascot('הפכי שני קלפים. אם התרגיל והתשובה מתאימים — זה זוג! 🧠');
  root.append(m.el);
  const st = Store.get();
  const used = new Set(); const pairs = [];
  let guard = 0;
  while (pairs.length < 6 && guard++ < 500) {
    const [a, op, b] = Gen.next('mix');
    const r = calc(a, op, b);
    if (used.has(r)) continue; used.add(r);
    pairs.push({ q: `${a}${opSym(op)}${b}`, r });
  }
  const cards = shuffle(pairs.flatMap((p, i) => [{ id: i, text: p.q }, { id: i, text: String(p.r) }]));
  const board = h('div', { class: 'memory' });
  let open = [], found = 0, moves = 0, busy = false;
  const info = h('div', { class: 'center muted', style: { margin: '10px', fontSize: '18px' } }, 'ניסיונות: 0');
  cards.forEach(c => {
    const el = h('button', { class: 'mcard' }, h('div', { class: 'inner' }, h('div', { class: 'face front' }, '🦉'), h('div', { class: 'face back' }, c.text)));
    el.onclick = () => {
      if (busy || el.classList.contains('open') || el.classList.contains('done')) return;
      el.classList.add('open'); Sound.click(); open.push({ el, c });
      if (open.length === 2) {
        moves++; info.textContent = `ניסיונות: ${moves}`;
        const [x, y] = open;
        if (x.c.id === y.c.id) {
          setTimeout(() => {
            x.el.classList.add('done'); y.el.classList.add('done'); Sound.correct(); found++;
            m.say(`${pick(PRAISE)} ${pairs[x.c.id].q} = ${pairs[x.c.id].r}`);
            if (found === pairs.length) win();
          }, 450);
          open = [];
        } else {
          busy = true;
          setTimeout(() => { x.el.classList.remove('open'); y.el.classList.remove('open'); open = []; busy = false; }, 1100);
        }
      }
    };
    board.append(el);
  });
  root.append(h('div', { class: 'panel' }, board, info));
  function win() {
    gameDone('memory');
    FX.confetti(); Sound.win(); Store.addStars(4, board); m.happy();
    m.say(`מצאת את כל הזוגות ב-${moves} ניסיונות! זיכרון של פיל 🐘 קיבלת 4 כוכבים`);
    root.append(h('div', { class: 'btn-row' },
      h('button', { class: 'btn green', onclick: () => App.go('memory') }, '🔁 שוב'),
      h('button', { class: 'btn white', onclick: () => App.go('games') }, '🎮 משחקים')));
  }
};

/* ---------- Is Numi right? The child becomes the teacher ---------- */
Screens.numiWrong = root => {
  root.append(topbar(`${HN()} ${G('מתבלבל', 'מתבלבלת')} 🤔`, { back: 'games', level: true }));
  const m = mascot(`היום את המורה! ${HN()} ${G('פתר', 'פתרה')} תרגילים, אבל לפעמים ${G('מתבלבל', 'מתבלבלת')}. בדקי!`);
  root.append(m.el);
  const panel = h('div', { class: 'panel center' });
  root.append(panel);
  const st = Store.get();
  let round = 0, good = 0; const R = 8;
  function next() {
    if (round >= R) return end();
    round++;
    panel.innerHTML = '';
    const p = Gen.next('mix', []);
    const [a, op, b] = p; const right = calc(a, op, b);
    const isRight = Math.random() < 0.45;
    let shown = right;
    if (!isRight) { do { shown = right + pick([-2, -1, 1, 2, 10, -10]); } while (shown < 0 || shown === right); }
    panel.append(h('div', { class: 'progress' }, Array.from({ length: R }, (_, i) => h('i', { class: i < round - 1 ? 'done' : i === round - 1 ? 'cur' : '' }))));
    panel.append(h('div', { class: 'muted', style: { fontSize: '20px' } }, `🦉 ${HN()} ${G('כתב', 'כתבה')}:`));
    const box = h('span', { class: 'answer-box' }, shown);
    panel.append(h('div', { class: 'problem' }, h('span', {}, a), h('span', { class: 'op' }, opSym(op)), h('span', {}, b), h('span', { class: 'eq' }, '='), box));
    Speech.say(`${HN()} ${G('כתב', 'כתבה')}: ${exprWords(a, op, b)} שווה ${numWords(shown)}. זה נכון?`);
    const row = h('div', { class: 'btn-row' });
    const yes = h('button', { class: 'btn green big' }, '✔ נכון');
    const no = h('button', { class: 'btn pink big' }, '✘ טעות');
    row.append(yes, no); panel.append(row);
    const after = () => panel.append(h('div', { class: 'btn-row' }, h('button', { class: 'btn big', onclick: next }, round >= R ? '🏁 סיום' : 'הבא ⬅')));
    yes.onclick = () => {
      row.remove();
      if (isRight) { good++; Sound.correct(); box.classList.add('ok'); Store.addStars(1, box); m.say(`נכון! ${HN()} ${G('צדק', 'צדקה')} הפעם 🦉✨`); after(); }
      else { Sound.wrong(); m.say(`אופס, ${HN()} ${G('טעה', 'טעתה')}! ${a} ${opSym(op)} ${b} לא שווה ${shown}. מה התשובה הנכונה?`); fix(); }
    };
    no.onclick = () => {
      row.remove();
      if (!isRight) { Sound.correct(); m.say('תפסת אותה! 🕵️‍♀️ ומה התשובה הנכונה?'); fix(true); }
      else { Sound.wrong(); box.classList.add('ok'); m.say(`דווקא הפעם ${HN()} ${G('צדק', 'צדקה')}: ${a} ${opSym(op)} ${b} = ${right}. נבדוק ביחד בפעם הבאה 💜`); after(); }
    };
    function fix(caught) {
      const r = h('div', { class: 'choices' });
      for (const o of choicesFor(right, 3, 0)) {
        const c = h('button', { class: 'choice' }, o);
        c.onclick = () => {
          if (o === right) {
            c.classList.add('right'); Sound.correct(); box.textContent = right; box.className = 'answer-box ok';
            if (caught) { good++; Store.addStars(2, c); m.say(`את מורה מעולה! תיקנת את ${HN()} ⭐⭐`); } else m.say(`יופי! עכשיו ${HN()} ${G('יודע', 'יודעת')} 🦉`);
            r.remove(); after();
          } else { c.classList.add('wrong'); Sound.wrong(); setTimeout(() => c.classList.remove('wrong'), 500); }
        };
        r.append(c);
      }
      panel.append(r);
    }
  }
  function end() {
    FX.confetti(); Sound.win(); m.happy();
    gameDone('numiWrong');
    m.say(`בדקת ${R} תרגילים וצדקת ב-${good}! ${HN()} ${G('אומר', 'אומרת')} תודה למורה ${kidName()} 🍎`);
    panel.innerHTML = '';
    panel.append(h('div', { class: 'celebrate' }, h('div', { class: 'big' }, '👩‍🏫🦉'),
      h('div', { class: 'btn-row' },
        h('button', { class: 'btn green', onclick: () => App.go('numiWrong') }, '🔁 שוב'),
        h('button', { class: 'btn white', onclick: () => App.go('games') }, '🎮 משחקים'))));
  }
  next();
};
