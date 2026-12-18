'use strict';
/* ===== Sticker book: every 10 stars = a surprise egg with a sticker ===== */

Screens.stickers = root => {
  root.append(topbar('אוסף המדבקות 🏆'));
  const st = Store.get();
  const m = mascot('');
  root.append(m.el);
  const eggArea = h('div', { class: 'panel center' });
  const grid = h('div', { class: 'sticker-grid' });
  const count = h('h2', {});
  const certs = h('div', { class: 'cert-list' });
  root.append(eggArea, h('div', { class: 'panel' }, count, grid), h('div', { class: 'panel' }, h('h2', {}, '📜 התעודות שלי'), certs));
  if (!st.certs.length) certs.append(h('p', { class: 'muted' }, 'עוד אין תעודות. מקבלים תעודה על 100 תרגילים, שבוע ברצף, סיום עולם במפת ההרפתקאות ועוד!'));
  st.certs.forEach(c => certs.append(h('button', { class: 'cert-chip', onclick: () => Cert.show(c) }, '📜 ' + CERTS[c.id][0])));

  function drawGrid() {
    grid.innerHTML = '';
    count.textContent = `אספתי ${st.stickers.length} מתוך ${STICKERS.length} מדבקות`;
    STICKERS.forEach(sk => grid.append(st.stickers.includes(sk) ? h('div', { class: 'sticker' }, sk) : h('div', { class: 'sticker locked' }, '❔')));
  }
  function drawEgg() {
    eggArea.innerHTML = '';
    const eggs = Store.eggs();
    if (st.stickers.length >= STICKERS.length) {
      m.say(`אספת את כל המדבקות! את אלופת העולם, ${kidName()}! 👑`);
      eggArea.append(h('div', { class: 'reveal' }, '👑'));
      return;
    }
    if (!eggs) {
      const left = 10 - (st.totalStars % 10);
      m.say(`עוד ${left} כוכבים וקיבלת ביצת הפתעה! 🥚 כל תרגיל, משחק ושיעור נותנים כוכבים.`, false);
      eggArea.append(h('div', { style: { fontSize: '70px', opacity: .35 } }, '🥚'),
        h('p', { style: { fontSize: '20px' } }, `⭐ ${st.totalStars % 10} / 10`));
      return;
    }
    m.say(`יש לך ${eggs} ${eggs === 1 ? 'ביצת הפתעה' : 'ביצי הפתעה'}! לחצי על הביצה כדי לפתוח 🥚✨`, false);
    const egg = h('button', { class: 'egg', title: 'פתחי' }, '🥚');
    egg.onclick = async () => {
      egg.classList.add('crack'); Sound.magic();
      await sleep(700);
      const avail = STICKERS.filter(sk => !st.stickers.includes(sk));
      const got = pick(avail);
      st.stickers.push(got); Store.save();
      if (st.stickers.length >= 20) Cert.award('stickers20');
      eggArea.innerHTML = '';
      eggArea.append(h('div', { class: 'reveal' }, got), h('h2', {}, 'מדבקה חדשה!'));
      FX.confetti(); Sound.win(); m.happy();
      m.say(pick(['וואו! איזו מדבקה יפה!', 'הפתעה! זו אחת האהובות עליי!', 'יש! עוד מדבקה לאוסף!']));
      drawGrid();
      eggArea.append(h('div', { class: 'btn-row' }, Store.eggs()
        ? h('button', { class: 'btn yellow', onclick: drawEgg }, '🥚 עוד ביצה!')
        : h('button', { class: 'btn green', onclick: () => App.go('home') }, '🏠 הביתה')));
    };
    eggArea.append(egg, h('p', { style: { fontSize: '20px' } }, `🥚 × ${eggs}`));
  }
  drawGrid(); drawEgg();
};
