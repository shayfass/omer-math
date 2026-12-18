'use strict';
/* ===== Adventure map: worlds that open one after another, stations and a guardian at the end ===== */

const WORLDS = [
  { id: 'forest', name: 'היער הקסום', icon: '🌳', level: 1, deco: ['🌲', '🍄', '🦔', '🌼', '🐿️', '🌳'], boss: ['🐻', 'הדוב המנומנם'], bg: 'linear-gradient(#e3fadf, #b8e8a9)' },
  { id: 'sea', name: 'מעמקי הים', icon: '🌊', level: 2, deco: ['🐠', '🐚', '🪸', '🐙', '🦀', '🐡'], boss: ['🦈', 'הכריש הרעב'], bg: 'linear-gradient(#d4f0ff, #7cc4f0)' },
  { id: 'space', name: 'החלל הרחוק', icon: '🚀', level: 3, deco: ['🪐', '⭐', '☄️', '🛸', '🌙', '🌟'], boss: ['👾', 'החייזר החידתי'], bg: 'linear-gradient(#5a4b9c, #2d2250)' },
  { id: 'castle', name: 'טירת האלופות', icon: '🏰', level: 4, deco: ['🛡️', '🗝️', '🕯️', '🦄', '💎', '🏰'], boss: ['🐉', 'הדרקון החכם'], bg: 'linear-gradient(#ffe6f1, #d9ccff)' }
];
const STATIONS = [
  { mode: 'add', name: 'שביל החיבור', icon: '➕' }, { mode: 'sub', name: 'גשר החיסור', icon: '➖' },
  { mode: 'mix', name: 'צומת הערבוב', icon: '🔀' }, { mode: 'challenge', name: 'מערת האתגר', icon: '🧩' },
  { mode: 'mix', name: 'מגדל המהירות', icon: '⚡' }, { mode: 'boss', name: 'השומר', icon: '👑' }
];
const advOf = id => (Store.get().adv[id] = Store.get().adv[id] || Array(STATIONS.length).fill(0));
const worldOpen = i => i === 0 || advOf(WORLDS[i - 1].id)[STATIONS.length - 1] > 0;

Screens.adventure = root => {
  root.append(topbar('מפת ההרפתקאות 🗺️'));
  root.append(mascot(`בכל עולם יש תחנות, ובסוף מחכה שומר עם תרגילי אתגר. מנצחים אותו ונפתח העולם הבא! יוצאות לדרך, ${kidName()}? 🧭`).el);
  const g = h('div', { class: 'grid' });
  WORLDS.forEach((w, i) => {
    const prog = advOf(w.id); const done = prog.filter(x => x > 0).length; const stars = prog.reduce((a, b) => a + b, 0);
    const open = worldOpen(i);
    g.append(h('button', { class: 'card world-card' + (open ? '' : ' locked'), style: { background: w.bg }, onclick: () => {
      if (!open) { Sound.wrong(); FX.toast(`🔒 קודם צריך לנצח את ${WORLDS[i - 1].boss[1]} ב${WORLDS[i - 1].name}`); return; }
      App.go('world', w.id);
    } },
      done === STATIONS.length ? h('span', { class: 'badge' }, '✓ הושלם') : null,
      h('div', { class: 'emoji' }, open ? w.icon : '🔒'),
      h('div', { class: 'title' }, w.name),
      h('div', { class: 'sub' }, `${LEVELS[w.level - 1].icon} ${LEVELS[w.level - 1].name} · ${done}/${STATIONS.length} תחנות · ⭐${stars}`)));
  });
  root.append(g);
};

Screens.world = (root, id) => {
  const w = WORLDS.find(x => x.id === id);
  root.append(topbar(w.icon + ' ' + w.name, { back: 'adventure' }));
  const prog = advOf(id);
  const next = prog.findIndex(x => x === 0);
  root.append(mascot(next === -1 ? `ניצחת את כל העולם! אפשר לחזור לתחנות ולאסוף עוד כוכבים ⭐` : `התחנה הבאה: ${STATIONS[next].name} ${STATIONS[next].icon}`).el);
  const map = h('div', { class: 'map', style: { background: w.bg } });
  STATIONS.forEach((s, i) => {
    const open = i === 0 || prog[i - 1] > 0;
    const boss = s.mode === 'boss';
    const node = h('button', { class: 'node' + (open ? '' : ' locked') + (prog[i] ? ' done' : '') + (i === next ? ' next' : '') + (boss ? ' boss' : ''),
      style: { marginInlineStart: (i % 2 ? 46 : 8) + '%' }, onclick: () => {
        if (!open) { Sound.wrong(); FX.toast('🔒 קודם עוברים את התחנה הקודמת'); return; }
        App.go('station', id, i);
      } },
      h('span', { class: 'ne' }, open ? (boss ? w.boss[0] : s.icon) : '🔒'),
      h('span', { class: 'nl' }, boss ? `${w.boss[1]}` : s.name),
      h('span', { class: 'ns' }, prog[i] ? '⭐'.repeat(prog[i]) : ''));
    map.append(node);
    if (i < STATIONS.length - 1) map.append(h('div', { class: 'deco', style: { marginInlineStart: (i % 2 ? 20 : 70) + '%' } }, w.deco[i % w.deco.length]));
  });
  root.append(map);
};

/* A number keypad shared by the adventure and other screens */
function makeKeypad(onDigit, onDel, onGo, mic) {
  const k = h('div', { class: 'keypad' });
  for (const d of [1, 2, 3, 4, 5, 6, 7, 8, 9, 0]) k.append(h('button', { class: 'key', onclick: () => { Sound.click(); onDigit(d); } }, d));
  k.append(h('button', { class: 'key del', style: { gridColumn: mic ? 'span 1' : 'span 2' }, onclick: onDel }, mic ? '⌫' : '⌫ מחיקה'));
  if (mic) k.append(mic);
  k.append(h('button', { class: 'key go', style: { gridColumn: 'span 3' }, onclick: onGo }, '✔ בדיקה'));
  return k;
}

Screens.station = (root, id, idx) => {
  const w = WORLDS.find(x => x.id === id), s = STATIONS[idx];
  const boss = s.mode === 'boss';
  root.append(topbar(boss ? `${w.boss[0]} ${w.boss[1]}` : `${s.icon} ${s.name}`, { back: null }));
  LEVEL_OVERRIDE = w.level;
  App.cleanup = () => { LEVEL_OVERRIDE = null; };
  const N = boss ? 8 : 5;
  let i = 0, first = 0;
  const m = mascot(boss ? `${w.boss[1]} שומר על השער! כל תשובה נכונה מורידה לו לב ❤️ ניצחון פותח את העולם הבא!` : `${N} תרגילים בתחנה. בהצלחה! 🍀`);
  root.append(m.el);
  const bossEl = boss ? h('div', { class: 'boss-box' }, h('div', { class: 'boss-e' }, w.boss[0]), h('div', { class: 'hearts' }, '❤️'.repeat(N))) : null;
  const prog = h('div', { class: 'progress' });
  const card = h('div', { class: 'panel' });
  root.append(bossEl || prog, card);
  const exitRow = h('div', { class: 'btn-row' }, h('button', { class: 'btn white small', onclick: () => App.go('world', id) }, '🗺️ חזרה למפה'));
  root.append(exitRow);

  function drawProg() { prog.innerHTML = ''; for (let k = 0; k < N; k++) prog.append(h('i', { class: k < i ? 'done' : k === i ? 'cur' : '' }, k < i ? '⭐' : '')); }
  function nextQ() {
    if (i >= N) return finish();
    drawProg();
    const p = boss ? (Math.random() < 0.5 ? Gen.problem('challenge', []) : Gen.problem('mix', [])) : Gen.problem(s.mode, []);
    const ans = probAnswer(p);
    let typed = '', tries = 0, done = false;
    card.innerHTML = '';
    const box = h('span', { class: 'answer-box' }, '?');
    card.append(probEl(p, box));
    Speech.say(probWords(p));
    const set = v => { typed = v; box.textContent = v || '?'; box.className = 'answer-box'; };
    const check = () => {
      if (done || !typed) return;
      if (+typed === ans) {
        done = true; box.className = 'answer-box ok'; Sound.correct(); Cheer.maybe(); Daily.bump('solve');
        if (tries === 0) first++;
        i++;
        if (boss) {
          bossEl.querySelector('.hearts').textContent = '❤️'.repeat(N - i) + '🤍'.repeat(i);
          const be = bossEl.querySelector('.boss-e'); be.classList.remove('hit'); void be.offsetWidth; be.classList.add('hit');
          m.say(i < N ? pick(['אאוץ׳! עוד לב ירד! 💥', 'השומר מתחיל להתעייף! 😵', 'יופי! תמשיכי ככה! ⚡']) : 'ניצחת את השומר! 🏆');
        } else m.say(pick(PRAISE));
        setTimeout(nextQ, 900);
      } else {
        tries++; box.classList.add('bad'); Sound.wrong(); setTimeout(() => set(''), 600);
        m.say(boss ? `${w.boss[1]} צוחק: חחח! אבל את לא מוותרת! נסי שוב 💪` : pick(ENCOURAGE));
        if (tries === 2) hintBtn.click();
      }
    };
    const mic = Voice.button(n => { if (!done) { set(String(n)); setTimeout(check, 300); } }, () => m.say('לא שמעתי מספר, נסי שוב 🎤'));
    card.append(makeKeypad(d => { if (!done && typed.length < 3) set(typed === '0' ? String(d) : typed + d); }, () => { if (!done) set(typed.slice(0, -1)); }, check, mic));
    const stage = h('div', { class: 'method-stage' });
    const ex = h('div', { class: 'explain' });
    const hintBtn = h('button', { class: 'btn yellow small' }, `💡 רמז מ${HN()}`);
    hintBtn.onclick = () => { hintBtn.remove(); stage.append(ex); runMethod(methodsForProblem(p)[0], stage, p, { explain(t) { ex.innerHTML = richText(t); Speech.say(t); } }); };
    card.append(h('div', { class: 'btn-row' }, hintBtn), stage);
  }
  function finish() {
    const stars = first >= N ? 3 : first >= N - 2 ? 2 : 1;
    const pr = advOf(id); const was = pr[idx];
    pr[idx] = Math.max(pr[idx], stars); Store.save();
    Store.addStars(stars + (boss ? 5 : 0));
    Daily.bump('adventure');
    FX.confetti(110); Sound.win(); m.happy();
    card.innerHTML = '';
    const lastWorld = WORLDS.indexOf(w) === WORLDS.length - 1;
    if (boss && !was) {
      Cert.award('world:' + id);
      m.say(lastWorld ? `ניצחת את ${w.boss[1]} וסיימת את כל ההרפתקה! את אלופת החשבון! 👑` : `ניצחת את ${w.boss[1]}! העולם הבא נפתח: ${WORLDS[WORLDS.indexOf(w) + 1].name} ${WORLDS[WORLDS.indexOf(w) + 1].icon}`);
    } else m.say(`עברת את התחנה עם ${'⭐'.repeat(stars)}! ${stars < 3 ? 'אפשר לחזור ולנסות לקבל 3 כוכבים.' : 'מושלם!'}`);
    card.append(h('div', { class: 'celebrate' }, h('div', { class: 'big' }, boss ? '🏆' : '⭐'.repeat(stars)),
      h('h2', {}, boss ? 'ניצחון!' : 'התחנה הושלמה!'),
      h('div', { class: 'btn-row' },
        boss && !lastWorld && !was ? h('button', { class: 'btn pink', onclick: () => App.go('world', WORLDS[WORLDS.indexOf(w) + 1].id) }, `${WORLDS[WORLDS.indexOf(w) + 1].icon} לעולם הבא`) : null,
        h('button', { class: 'btn green', onclick: () => App.go('world', id) }, '🗺️ למפה'))));
    exitRow.remove();
  }
  nextQ();
};
