'use strict';
/* ===== Level test, facts garden, home tasks, child picker, screen time, backup, weekly report ===== */

/* ---------- 🎯 Level test: adapts up and down, then suggests the right level ---------- */
Screens.placement = root => {
  root.append(topbar('בדיקת רמה 🎯', { back: 'home' }));
  const m = mascot(`בואי נבדוק איזו רמה הכי מתאימה לך! 12 תרגילים: אם יהיה קל, התרגילים יהיו קשים יותר, ואם יהיה קשה, הם יהיו קלים יותר. אין פה ציון, רק משחק 🙂`);
  root.append(m.el);
  const card = h('div', { class: 'panel' }); root.append(card);
  const N = 12; let i = 0, lv = 2, streak = 0, correct = 0; const path = [];
  App.cleanup = () => { LEVEL_OVERRIDE = null; };
  card.append(h('div', { class: 'btn-row' }, h('button', { class: 'btn green big', onclick: () => ask() }, '🏁 מתחילות')));
  function ask() {
    if (i >= N) return finish();
    LEVEL_OVERRIDE = lv;
    const p = Gen.problem('mix', []);
    LEVEL_OVERRIDE = null;
    const ans = probAnswer(p);
    path.push(lv);
    card.innerHTML = '';
    card.append(h('div', { class: 'progress' }, Array.from({ length: N }, (_, k) => h('i', { class: k < i ? 'done' : k === i ? 'cur' : '' }))),
      h('div', { class: 'center muted' }, `${LEVELS[lv - 1].icon} ${LEVELS[lv - 1].name}`));
    const box = h('span', { class: 'answer-box' }, '?');
    card.append(probEl(p, box)); Speech.say(probWords(p));
    let typed = '', done = false;
    const set = v => { typed = v; box.textContent = v || '?'; };
    const go = (gaveUp) => {
      if (done || (!typed && !gaveUp)) return;
      done = true; i++;
      const ok = !gaveUp && +typed === ans;
      if (ok) { correct++; streak = Math.max(0, streak) + 1; box.className = 'answer-box ok'; Sound.correct(); if (streak >= 2 && lv < 4) { lv++; streak = 0; } }
      else { streak = 0; box.className = 'answer-box'; box.textContent = ans; Sound.click(); if (lv > 1) lv--; }
      setTimeout(ask, ok ? 600 : 1200);
    };
    const mic = Voice.button(n => { set(String(n)); setTimeout(() => go(false), 300); });
    card.append(makeKeypad(d => { if (!done && typed.length < 3) set(typed + d); }, () => set(typed.slice(0, -1)), () => go(false), mic));
    card.append(h('div', { class: 'btn-row' }, h('button', { class: 'btn white small', onclick: () => go(true) }, '🤷‍♀️ עוד לא יודעת')));
  }
  function finish() {
    const last = path.slice(-5);
    const rec = Math.round(last.reduce((a, b) => a + b, 0) / last.length);
    const st = Store.get();
    st.tests.push({ d: Store.today(), level: rec, score: correct, total: N }); Store.save();
    Store.addStars(3); FX.confetti(); Sound.win(); m.happy();
    const L = LEVELS[rec - 1];
    m.say(`סיימנו! ${correct} מתוך ${N} נכונות. הרמה שהכי מתאימה לך עכשיו: ${L.icon} ${L.name} (${L.desc})`);
    card.innerHTML = '';
    card.append(h('div', { class: 'celebrate' }, h('div', { class: 'big' }, L.icon), h('h2', {}, `רמה מומלצת: ${L.name}`), h('p', { class: 'muted' }, L.desc),
      h('div', { class: 'btn-row' },
        h('button', { class: 'btn green', onclick: () => { setLevel(rec); FX.toast(`${L.icon} עברנו לרמה ${L.name}`); App.go('home'); } }, `✔ לעבור לרמה ${L.name}`),
        h('button', { class: 'btn white', onclick: () => App.go('home') }, 'להשאיר כמו שהיה'))));
  }
};

/* ---------- 🌱 Facts garden: every fact of the addition table is a plant ---------- */
function plantOf(key) {
  const f = Store.get().facts[key];
  if (!f) return { e: '🟫', s: 0 };
  const mastered = f.c >= 3 && f.c >= f.w * 3;
  if (mastered && Date.now() - f.last > 7 * 864e5) return { e: '🥀', s: 1 };
  if (mastered) return { e: pick(['🌷', '🌻', '🌼']), s: 4 };
  if (f.c >= 1) return { e: '🌿', s: 2 };
  return { e: '🌱', s: 1 };
}
Screens.garden = (root, kind = '+') => {
  root.append(topbar('גן העובדות 🌱'));
  const m = mascot('כל תרגיל הוא צמח! 🟫 אדמה = עוד לא ניסינו, 🌱 נבט, 🌿 גדל, 🌷 פורח = יודעת בעל-פה, 🥀 צריך מים. לחצי על משבצת כדי לתרגל אותה, או השקי את כל הגן 💧');
  root.append(m.el);
  const seg = h('div', { class: 'seg' });
  [['+', 'גן החיבור'], ['-', 'גן החיסור']].forEach(([k, l]) => seg.append(h('button', { class: k === kind ? 'on' : '', onclick: () => App.go('garden', k) }, l)));
  root.append(h('div', { class: 'center', style: { marginBottom: '10px' } }, seg));
  const grid = h('div', { class: 'garden-grid' });
  const counts = { 4: 0, 1: 0 };
  grid.append(h('b', {}, kind));
  for (let c = 1; c <= 10; c++) grid.append(h('b', {}, c));
  for (let r = 1; r <= 10; r++) {
    grid.append(h('b', {}, kind === '+' ? r : r + '+'));
    for (let c = 1; c <= 10; c++) {
      const fact = kind === '+' ? [r, '+', c] : [r + c, '-', c];
      const pl = plantOf(fact.join(''));
      if (pl.s === 4) counts[4]++;
      if (pl.e === '🥀') counts[1]++;
      grid.append(h('button', { class: 'plant', title: `${fact[0]} ${opSym(fact[1])} ${fact[2]}`, onclick: () => quick(fact) }, pl.e));
    }
  }
  const wilting = Object.keys(Store.get().facts).filter(k => plantOf(k).e === '🥀').length;
  root.append(h('div', { class: 'panel center' },
    h('div', { class: 'wallet' }, `🌷 ${counts[4]} מתוך 100 פורחים${counts[1] ? ` · 🥀 ${counts[1]} צריכים מים` : ''}`),
    h('div', { class: 'garden-wrap' }, grid),
    h('div', { class: 'muted' }, kind === '-' ? 'בגן החיסור, השורה היא המספר שמוסיפים לו (למשל 3+ בטור 5 = 8 − 5)' : 'שורה + טור. למשל שורה 3 וטור 5 = 3 + 5'),
    h('div', { class: 'btn-row' }, h('button', { class: 'btn blue big', onclick: () => water(kind) }, `💧 להשקות את הגן${wilting ? ` (${wilting} 🥀)` : ''}`))));
  function quick(fact) {
    const [a, op, b] = fact, ans = calc(a, op, b);
    const mm = modal(h('h2', {}, '🌱 תרגול מהיר'), eqLine(`${a} ${opSym(op)} ${b} = <span class="q">?</span>`));
    Speech.say(exprWords(a, op, b) + ' שָׁוֶה?');
    const row = choiceRow(choicesFor(ans, 4, 0), ans, first => {
      Store.record(a, op, b, first, false); Store.addStars(1);
      setTimeout(() => { mm.close(); App.go('garden', kind); }, 700);
    }, null);
    mm.box.append(row);
  }
};
/* watering = practice session made of wilting, growing and never-tried facts */
function water(kind) {
  const all = [];
  for (let r = 1; r <= 10; r++) for (let c = 1; c <= 10; c++) all.push(kind === '+' ? [r, '+', c] : [r + c, '-', c]);
  const score = f => { const p = plantOf(f.join('')); return p.e === '🥀' ? 0 : p.s === 2 ? 1 : p.s === 1 ? 2 : p.s === 0 ? 3 : 9; };
  const list = shuffle(all).sort((x, y) => score(x) - score(y)).slice(0, 20);
  Gen.custom = list; Gen.gi = 0;
  App.go('practice', 'garden');
}

/* ---------- 🏠 Home tasks: real-world math, approved by a parent ---------- */
const HOME_TASKS = [
  ['🍴', 'ספרי כמה מזלגות וכפות יש במגירה. כמה ביחד?'], ['👟', 'ספרי כמה זוגות נעליים יש בבית. כמה נעליים זה בסך הכל?'],
  ['🛒', 'בקניות: עזרי לבחור 3 מוצרים ולחשב כמה הם עולים ביחד'], ['🍎', 'ספרי כמה פירות יש בבית. אכלו 2, כמה נשארו?'],
  ['🕐', 'כתבי באיזו שעה קמת היום ובאיזו שעה הלכת לגן או לבית הספר'], ['🧦', 'מייני את הגרביים לזוגות. כמה זוגות יצאו?'],
  ['🪙', 'ספרי את המטבעות בקופה או בארנק. כמה שקלים יש?'], ['📏', 'מדדי בצעדים: כמה צעדים מהחדר שלך למטבח?'],
  ['🍽️', 'ערכי שולחן: כמה צלחות צריך לכל המשפחה? וכמה כוסות?'], ['🧱', 'בני מגדל מ-10 קוביות. הורידי 3. כמה נשארו?'],
  ['🍪', 'חלקי 6 עוגיות בשווה בין 3 אנשים. כמה כל אחד מקבל?'], ['🚗', 'בנסיעה: ספרי 10 מכוניות אדומות. כמה מכוניות כחולות ספרת?']
];
Screens.homeTasks = root => {
  root.append(topbar('משימות בבית 🏠'));
  const st = Store.get();
  const today = st.homeDone[Store.today()] || [];
  root.append(mascot('חשבון יש בכל מקום! בחרי משימה, עשי אותה בבית, ובקשי מאמא או מאבא לאשר. כל משימה = 5 כוכבים ⭐ (עד 2 ביום)').el);
  const list = h('div', { class: 'panel' });
  HOME_TASKS.forEach(([e, text], idx) => {
    const done = today.includes(idx);
    list.append(h('div', { class: 'mission' + (done ? ' claimed' : '') }, h('span', { class: 'mi' }, done ? '✅' : e), h('div', { class: 'mt' }, h('b', {}, text)),
      done ? h('span', { class: 'muted' }, 'בוצע') : h('button', { class: 'btn small green', onclick: () => approve(idx) }, 'סיימתי! 👍')));
  });
  root.append(list);
  function approve(idx) {
    if (today.length >= 2) { FX.toast('היום כבר עשית 2 משימות! מחר יש עוד 🌙'); return; }
    const a = rand(6, 9), b = rand(3, 9);
    const input = h('input', { class: 'text', type: 'number', inputmode: 'numeric', placeholder: '?' });
    const mm = modal(h('h2', {}, '👨‍👩‍👧 אישור הורה'), h('p', { class: 'center' }, 'הורה, האם המשימה בוצעה? כדי לאשר, פתרו:'),
      h('div', { class: 'eqline' }, `${a} × ${b} = ?`), h('div', { class: 'center' }, input),
      h('div', { class: 'btn-row' }, h('button', { class: 'btn green', onclick: () => {
        if (+input.value !== a * b) { input.classList.add('shake'); setTimeout(() => input.classList.remove('shake'), 400); return; }
        st.homeDone[Store.today()] = [...today, idx]; Store.save(); Store.addStars(5); Sound.win(); FX.confetti();
        mm.close(); App.go('homeTasks');
      } }, 'אישור ✔')));
    setTimeout(() => input.focus(), 100);
  }
};

/* ---------- 👥 Child picker (when there is more than one child) ---------- */
Screens.who = root => {
  root.append(h('div', { style: { height: '30px' } }), mascot('שלום! מי משחק היום? 👋').el);
  const g = h('div', { class: 'grid' });
  Profiles.list().forEach(p => {
    const inf = Profiles.info(p.id);
    g.append(h('button', { class: 'card c-purple', onclick: () => Profiles.use(p.id) }, h('div', { class: 'emoji' }, inf.avatar), h('div', { class: 'title' }, inf.name), h('div', { class: 'sub' }, `⭐ ${inf.stars}`)));
  });
  root.append(g);
};

/* ---------- ⏰ Screen time: break reminders and an optional daily limit ---------- */
const ScreenTime = (() => {
  let session = 0, lastInput = Date.now(), shown = false, locked = false;
  ['pointerdown', 'keydown'].forEach(ev => window.addEventListener(ev, () => { lastInput = Date.now(); }, true));
  const STRETCH = ['🙆‍♀️ למתוח ידיים למעלה, גבוה גבוה!', '🦘 לקפוץ 5 קפיצות במקום', '👀 להסתכל רחוק מהחלון ולספור עד 10', '💧 לשתות כוס מים', '🤸‍♀️ לגעת באצבעות הרגליים 3 פעמים', '🌬️ לנשום עמוק 3 פעמים'];
  function tick() {
    if (document.visibilityState !== 'visible' || Date.now() - lastInput > 90000) return;
    const st = Store.get(); const t = Store.today();
    st.screen[t] = (st.screen[t] || 0) + 15; session += 15;
    if (st.screen[t] % 60 === 0) Store.save();
    const lim = st.settings.dailyMin;
    if (lim && st.screen[t] >= (lim + (st.extra[t] || 0)) * 60 && !locked) return lock();
    const br = st.settings.breakMin;
    if (br && session >= br * 60 && !shown) breakTime();
  }
  function breakTime() {
    shown = true; Speech.say(`${kidName()}, הגיע הזמן להפסקה קטנה! בואי נזוז קצת`);
    let left = 60;
    const cnt = h('div', { class: 'big-num' }, left);
    const btn = h('button', { class: 'btn green', disabled: true }, 'חוזרות למשחק ⬅');
    const mm = modal({ sticky: true }, h('div', { class: 'center', html: owlSVG(110) }), h('h2', {}, 'הפסקה קטנה! 🧘‍♀️'),
      h('p', { class: 'center', style: { fontSize: '20px' } }, `התאמנת ${Math.round(session / 60)} דקות. הנה רעיון להפסקה:`),
      h('p', { class: 'center', style: { fontSize: '24px', fontWeight: 800 } }, pick(STRETCH)), cnt, h('div', { class: 'btn-row' }, btn));
    const iv = setInterval(() => { left--; cnt.textContent = left; if (left <= 0) { clearInterval(iv); btn.disabled = false; cnt.textContent = '✔'; Sound.magic(); } }, 1000);
    btn.onclick = () => { session = 0; shown = false; mm.close(); };
  }
  function lock() {
    locked = true; Speech.stop();
    const st = Store.get();
    const a = rand(6, 9), b = rand(6, 9);
    const input = h('input', { class: 'text', type: 'number', inputmode: 'numeric', placeholder: 'הורים' });
    const wrap = h('div', { class: 'lock' }, h('div', { class: 'lock-in' },
      h('div', { html: owlSVG(130) }), h('h2', {}, 'סיימנו להיום! 🌙'),
      h('p', {}, `${kidName()}, התאמנת היום ${st.settings.dailyMin} דקות. המוח שלך עבד קשה וצריך לנוח. נתראה מחר! 💜`),
      h('details', {}, h('summary', {}, 'להורים: עוד 15 דקות'), h('div', { class: 'eqline' }, `${a} × ${b} = ?`), input,
        h('button', { class: 'btn small', onclick: () => { if (+input.value === a * b) { const t = Store.today(); st.extra[t] = (st.extra[t] || 0) + 15; Store.save(); wrap.remove(); locked = false; } } }, 'אישור'))));
    document.body.append(wrap);
  }
  setInterval(tick, 15000);
  return { minutesToday: () => Math.round((Store.get().screen[Store.today()] || 0) / 60) };
})();

/* ---------- 💾 Backup and restore ---------- */
const Backup = {
  download() {
    const st = Store.get();
    const data = { app: 'numi-math', v: 1, saved: new Date().toISOString(), state: st };
    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    const a = h('a', { href: URL.createObjectURL(blob), download: `numi-backup-${(st.name || 'child').replace(/[^\u0590-\u05FFa-zA-Z0-9]/g, '')}-${Store.today()}.json` });
    document.body.append(a); a.click(); setTimeout(() => a.remove(), 500);
    FX.toast('💾 קובץ הגיבוי ירד למכשיר');
  },
  restore(file, onDone) {
    const r = new FileReader();
    r.onload = () => {
      try {
        const data = JSON.parse(r.result);
        if (data.app !== 'numi-math' || !data.state) throw new Error('bad');
        localStorage.setItem(Store.key(), JSON.stringify(data.state));
        FX.toast('✔ ההתקדמות שוחזרה'); setTimeout(() => location.reload(), 800);
      } catch (e) { FX.toast('הקובץ הזה לא נראה כמו גיבוי של נומי'); }
      onDone && onDone();
    };
    r.readAsText(file);
  }
};

/* ---------- 📊 Weekly report ---------- */
function weekData() {
  const st = Store.get(); const out = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const k = Store.fmt(d);
    const ds = st.dayStats[k] || { s: st.days[k] || 0, c: 0 };
    out.push({ k, label: ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'][d.getDay()], s: ds.s, c: ds.c, min: Math.round((st.screen[k] || 0) / 60) });
  }
  return out;
}
function weeklyReportText() {
  const st = Store.get(); const w = weekData();
  const total = w.reduce((a, d) => a + d.s, 0), corr = w.reduce((a, d) => a + d.c, 0), days = w.filter(d => d.s > 0 || d.min > 0).length, min = w.reduce((a, d) => a + d.min, 0);
  const weak = Object.entries(st.facts).filter(([, f]) => f.w > 0 && Date.now() - f.last < 7 * 864e5).sort((a, b) => b[1].w - a[1].w).slice(0, 5).map(([k]) => k.replace('-', '−'));
  const strong = Object.entries(st.facts).filter(([, f]) => f.c >= 3 && f.w === 0 && Date.now() - f.last < 7 * 864e5).length;
  return `📊 הדוח השבועי של ${st.name} בנומי וחשבון\n` +
    `📅 תרגלה ${days} ימים מתוך 7 (${min} דקות)\n` +
    `🎯 פתרה ${total} תרגילים${total ? `, ${Math.round(100 * corr / Math.max(1, total))}% נכון בניסיון ראשון` : ''}\n` +
    `🌷 ${strong} תרגילים שהיא כבר שולטת בהם\n` +
    (weak.length ? `💪 כדאי לחזק: ${weak.join(', ')}\n` : '') +
    `${levelInfo().icon} רמה נוכחית: ${levelInfo().name} · ⭐ ${st.totalStars} כוכבים · 🔥 רצף ${st.streak.count} ימים`;
}
function weeklyReportEl() {
  const w = weekData(); const max = Math.max(5, ...w.map(d => d.s));
  const chart = h('div', { class: 'bars' });
  w.forEach(d => chart.append(h('div', { class: 'bar' }, h('small', {}, d.s || ''), h('i', { style: { height: Math.round(100 * d.s / max) + '%' } }), h('b', {}, d.label))));
  const text = weeklyReportText();
  return h('div', {}, chart, h('pre', { class: 'report-text' }, text),
    h('div', { class: 'btn-row' },
      h('button', { class: 'btn green small', onclick: () => { if (navigator.share) navigator.share({ text }).catch(() => { }); else window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank'); } }, '📤 שיתוף / וואטסאפ'),
      h('button', { class: 'btn white small', onclick: () => { navigator.clipboard && navigator.clipboard.writeText(text); FX.toast('📋 הדוח הועתק'); } }, '📋 העתקה')));
}
function testsChart() {
  const t = Store.get().tests;
  if (!t.length) return h('p', { class: 'muted' }, 'עוד לא נעשתה בדיקת רמה. כדאי לעשות אחת עכשיו ואחת בכל חודש, כדי לראות את ההתקדמות.');
  const row = h('div', { class: 'bars tests' });
  t.slice(-8).forEach(x => row.append(h('div', { class: 'bar' }, h('small', {}, LEVELS[x.level - 1].icon), h('i', { style: { height: (x.level * 25) + '%' } }), h('b', {}, x.d.slice(5).split('-').reverse().join('.')))));
  return row;
}
