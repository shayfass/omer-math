'use strict';
/* ===== Two players on one screen: each player answers their own problems, first to 10 wins ===== */

Screens.duel = root => {
  root.append(topbar('משחק לשניים 👨‍👧', { back: 'games' }));
  const st = Store.get();
  const p = [{ name: st.name, lvl: level(), face: st.avatar }, { name: st.duelName || 'אבא', lvl: Math.min(4, level() + 1), face: '🧔' }];
  root.append(mascot('שני שחקנים על אותו מסך! כל אחד פותר את התרגילים שלו, ומי שמגיע ראשון ל-10 מנצח. אפשר לתת לכל שחקן רמה אחרת 😉').el);
  const panel = h('div', { class: 'panel' });
  root.append(panel);
  const faces = ['🧔', '👩', '👦', '👧', '👵', '👴', '🦸', '🧙'];
  [0, 1].forEach(i => {
    const nameIn = h('input', { class: 'text', value: p[i].name, maxlength: 12, style: { maxWidth: '200px' } });
    nameIn.addEventListener('input', () => { p[i].name = nameIn.value.trim() || (i ? 'שחקן 2' : 'שחקנית 1'); });
    const lv = h('div', { class: 'seg' });
    LEVELS.forEach(L => lv.append(h('button', { class: L.id === p[i].lvl ? 'on' : '', onclick: e => { p[i].lvl = L.id; [...lv.children].forEach(c => c.classList.remove('on')); e.currentTarget.classList.add('on'); } }, L.icon)));
    const fc = h('div', { class: 'picker' });
    if (i === 1) faces.forEach(f => fc.append(h('button', { class: 'pick small-pick' + (f === p[1].face ? ' sel' : ''), onclick: e => { p[1].face = f; [...fc.children].forEach(c => c.classList.remove('sel')); e.currentTarget.classList.add('sel'); } }, f)));
    panel.append(h('div', { class: 'prof-sec' }, h('b', {}, i === 0 ? `שחקנית 1 ${p[0].face}` : 'שחקן 2'), nameIn, i === 1 ? fc : null, h('div', { class: 'muted', style: { margin: '6px 0' } }, 'רמה:'), lv));
  });
  panel.append(h('div', { class: 'muted center' }, 'טיפ: מניחים את הטאבלט על השולחן, ושני השחקנים יושבים משני הצדדים.'));
  panel.append(h('div', { class: 'btn-row' }, h('button', { class: 'btn green big', onclick: () => { st.duelName = p[1].name; Store.save(); App.go('duelPlay', p); } }, '🏁 מתחילים!')));
};

Screens.duelPlay = (root, players) => {
  const TARGET = 10;
  const wrap = h('div', { class: 'duel' });
  root.append(wrap);
  let over = false;
  const gen = lvl => { const prev = LEVEL_OVERRIDE; LEVEL_OVERRIDE = lvl; const f = Gen.next('mix'); LEVEL_OVERRIDE = prev; return f; };
  const halves = players.map((pl, i) => {
    const el = h('div', { class: 'half' + (i === 0 ? ' flip' : '') });
    const score = h('div', { class: 'dscore' });
    const q = h('div', { class: 'eqline', style: { fontSize: '40px' } });
    const row = h('div', { class: 'choices' });
    el.append(h('div', { class: 'dname' }, `${pl.face} ${pl.name}`), score, q, row);
    wrap.append(el);
    return { pl, el, score, q, row, pts: 0, frozen: false };
  });
  wrap.insertBefore(h('div', { class: 'duel-mid' }, h('button', { class: 'btn white small', onclick: () => App.go('duel') }, '✕ יציאה')), halves[1].el);
  function drawScore(H) { H.score.textContent = '⭐'.repeat(H.pts) + '·'.repeat(TARGET - H.pts); }
  function ask(H) {
    if (over) return;
    const f = gen(H.pl.lvl); const ans = calc(...f);
    H.q.textContent = `${f[0]} ${opSym(f[1])} ${f[2]} = ?`;
    H.row.innerHTML = '';
    choicesFor(ans, 3, 0).forEach(o => {
      const c = h('button', { class: 'choice' }, o);
      c.onclick = () => {
        if (over || H.frozen) return;
        if (o === ans) {
          H.pts++; drawScore(H); Sound.pop();
          if (H.pts >= TARGET) return win(H);
          ask(H);
        } else {
          Sound.wrong(); c.classList.add('wrong'); H.frozen = true; H.el.classList.add('frozen');
          setTimeout(() => { H.frozen = false; H.el.classList.remove('frozen'); c.classList.remove('wrong'); }, 1200);
        }
      };
      H.row.append(c);
    });
  }
  function win(H) {
    over = true; Sound.win(); FX.confetti(150);
    gameDone('duel');
    const kidWon = H === halves[0];
    Store.addStars(kidWon ? 5 : 2);
    halves.forEach(x => { x.row.innerHTML = ''; x.q.textContent = x === H ? '🏆 ניצחון!' : '👏 כל הכבוד!'; });
    Speech.say(`${H.pl.name} ${kidWon ? 'ניצחה' : 'ניצח'}! משחק מעולה לשניכם!`);
    wrap.querySelector('.duel-mid').append(h('button', { class: 'btn green small', onclick: () => App.go('duelPlay', players) }, '🔁 עוד פעם'));
  }
  halves.forEach(H => { drawScore(H); ask(H); });
};
