'use strict';
/* ===== Wallet, daily missions, certificates, parent voice recordings, spoken answers ===== */

/* ---------- Wallet: stars earned minus stars spent in the helper's shop ---------- */
const Wallet = {
  coins: () => Math.max(0, Store.get().totalStars - (Store.get().spent || 0)),
  spend(n) { if (Wallet.coins() < n) return false; Store.get().spent = (Store.get().spent || 0) + n; Store.save(); App.refreshStars(); return true; }
};

/* ---------- Daily missions (3 a day, the same all day) ---------- */
const GAME_NAMES = { board: 'מסלול המטמון', train: 'רכבת המספרים', shop: 'חנות הממתקים', race: 'מרוץ 60 שניות', balance: 'המאזניים',
  sign: 'הסימן החסר', hiding: 'מי מתחבא?', balloons: 'בלונים של חברים', frog: 'הצפרדע', memory: 'משחק הזיכרון', prep: 'הכנה למבדק', wordProblems: 'בעיות מילוליות', clock: 'השעון', money: 'הכסף', patterns: 'סדרות', puzzles: 'חידות' };
const Daily = {
  templates() {
    const g = pick(['board', 'train', 'shop', 'race', 'balance', 'sign', 'hiding', 'memory']);
    const t = pick(['clock', 'money', 'patterns', 'puzzles']);
    return [
      { id: 'solve10', icon: '🎯', text: 'לפתור 10 תרגילים', kind: 'solve', goal: 10 },
      { id: 'solve20', icon: '🎯', text: 'לפתור 20 תרגילים', kind: 'solve', goal: 20 },
      { id: 'stars15', icon: '⭐', text: 'להרוויח 15 כוכבים', kind: 'stars', goal: 15 },
      { id: 'game:' + g, icon: '🎮', text: `לשחק ב"${GAME_NAMES[g]}"`, kind: 'game:' + g, goal: 1, go: g },
      { id: 'games2', icon: '🎮', text: 'לסיים 2 משחקים', kind: 'game', goal: 2, go: 'games' },
      { id: 'lesson', icon: '🎓', text: 'לעשות שיעור אחד', kind: 'lesson', goal: 1, go: 'lessons' },
      { id: 'adventure', icon: '🗺️', text: 'לעבור תחנה במפת ההרפתקאות', kind: 'adventure', goal: 1, go: 'adventure' },
      { id: 'game:wordProblems', icon: '📝', text: 'לפתור בעיות מילוליות', kind: 'game:wordProblems', goal: 1, go: 'wordProblems' },
      { id: 'topic:' + t, icon: '🧭', text: `לשחק ב"${GAME_NAMES[t]}"`, kind: 'game:' + t, goal: 1, go: t }
    ];
  },
  today() {
    const st = Store.get(); const d = Store.today();
    if (st.daily.date !== d) {
      // seeded shuffle so the day's missions stay the same after reload
      let seed = [...d].reduce((x, c) => x * 31 + c.charCodeAt(0), 7) >>> 0;
      const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
      const all = Daily.templates();
      const chosen = [];
      const solve = all.filter(x => x.kind === 'solve'); chosen.push(solve[Math.floor(rnd() * solve.length)]);
      const rest = all.filter(x => x.kind !== 'solve');
      while (chosen.length < 3) { const x = rest.splice(Math.floor(rnd() * rest.length), 1)[0]; if (x) chosen.push(x); }
      st.daily = { date: d, missions: chosen.map(m => ({ ...m, have: 0, claimed: false })), bonus: false };
      Store.save();
    }
    return st.daily;
  },
  bump(kind, n = 1) {
    const day = Daily.today(); let changed = false;
    for (const m of day.missions) {
      if (m.claimed || m.have >= m.goal) continue;
      if (m.kind === kind || (m.kind === 'game' && kind.startsWith('game:'))) {
        m.have = Math.min(m.goal, m.have + n); changed = true;
        if (m.have >= m.goal) setTimeout(() => FX.toast(`✅ משימה הושלמה: ${m.text}! אפשר לאסוף פרס במשימות היום`), 600);
      }
    }
    if (changed) Store.save();
  },
  done() { return Daily.today().missions.filter(m => m.have >= m.goal).length; },
  claimable() { return Daily.today().missions.filter(m => m.have >= m.goal && !m.claimed).length; }
};
/* called when any game finishes */
function gameDone(id) {
  Daily.bump('game:' + id);
  const st = Store.get(); st.plays[id] = (st.plays[id] || 0) + 1; Store.save();
}

Screens.daily = root => {
  root.append(topbar('משימות היום 📅'));
  const st = Store.get(); const day = Daily.today();
  const m = mascot(`${kidName()}, אלה המשימות של היום! על כל משימה מקבלים 3 כוכבים, ועל כל השלוש יחד יש פרס מיוחד 🎁`);
  root.append(m.el);
  const list = h('div', { class: 'panel' });
  root.append(list);
  function draw() {
    list.innerHTML = '';
    day.missions.forEach(ms => {
      const pct = Math.round(100 * ms.have / ms.goal);
      const done = ms.have >= ms.goal;
      list.append(h('div', { class: 'mission' + (ms.claimed ? ' claimed' : '') },
        h('span', { class: 'mi' }, ms.claimed ? '✅' : ms.icon),
        h('div', { class: 'mt' }, h('b', {}, ms.text), h('div', { class: 'mbar' }, h('i', { style: { width: pct + '%' } })), h('small', {}, `${ms.have}/${ms.goal}`)),
        ms.claimed ? h('span', { class: 'muted' }, 'נאסף') :
          done ? h('button', { class: 'btn yellow small', onclick: e => { ms.claimed = true; Store.save(); Store.addStars(3, e.currentTarget); Sound.magic(); m.happy(); m.say('הפרס שלך! ⭐⭐⭐'); draw(); checkBonus(); } }, '🎁 לאסוף') :
            ms.go ? h('button', { class: 'btn white small', onclick: () => App.go(ms.go) }, 'יאללה ⬅') : null));
    });
  }
  function checkBonus() {
    if (day.bonus || !day.missions.every(x => x.claimed)) return;
    day.bonus = true; st.dailyDone[day.date] = true; Store.save();
    Store.addStars(5); FX.confetti(120); Sound.win();
    m.say('השלמת את כל משימות היום! קיבלת עוד 5 כוכבים ויום זהב בלוח 🌟');
    if (Object.keys(st.dailyDone).length >= 7) Cert.award('daily7');
  }
  draw();
  // calendar of the current month
  const now = new Date(); const y = now.getFullYear(), mo = now.getMonth();
  const first = new Date(y, mo, 1).getDay(), days = new Date(y, mo + 1, 0).getDate();
  const cal = h('div', { class: 'cal' });
  ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'].forEach(d => cal.append(h('b', {}, d)));
  for (let i = 0; i < first; i++) cal.append(h('span'));
  for (let d = 1; d <= days; d++) {
    const key = `${y}-${String(mo + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const gold = st.dailyDone[key], played = st.days[key];
    cal.append(h('span', { class: 'cd' + (gold ? ' gold' : played ? ' played' : '') + (d === now.getDate() ? ' today' : '') }, gold ? '🌟' : played ? '⭐' : d));
  }
  const months = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
  root.append(h('div', { class: 'panel' }, h('h2', {}, `📆 ${months[mo]}: ⭐ יום תרגול · 🌟 כל המשימות`), cal,
    h('p', { class: 'center streak' }, st.streak.count > 1 ? `🔥 ${st.streak.count} ימים ברצף!` : 'כל יום של תרגול מוסיף כוכב ללוח')));
};

/* ---------- Certificates ---------- */
const CERTS = {
  solve100: ['100 תרגילים!', 'על פתרון 100 תרגילי חשבון'], solve500: ['500 תרגילים!', 'על פתרון 500 תרגילי חשבון'],
  streak7: ['שבוע ברצף', 'על תרגול 7 ימים ברצף'], lessons5: ['תלמידה מצטיינת', 'על סיום 5 שיעורים בבית הספר'],
  lessonsAll: ['בוגרת בית הספר', 'על סיום כל השיעורים'], daily7: ['אלופת המשימות', 'על השלמת כל משימות היום 7 פעמים'],
  prep: ['מוכנה למבדק!', 'על הצלחה במבחן הניסיון בחשבון'],
  race20: ['ברק מהיר', 'על 20 תרגילים במרוץ של דקה'], stickers20: ['אספנית', 'על איסוף 20 מדבקות'],
  'world:forest': ['גיבורת היער הקסום', 'על השלמת עולם היער'], 'world:sea': ['גיבורת מעמקי הים', 'על השלמת עולם הים'],
  'world:space': ['גיבורת החלל', 'על השלמת עולם החלל'], 'world:castle': ['אלופת הטירה', 'על השלמת טירת האלופות']
};
const Cert = {
  award(id) {
    const st = Store.get();
    if (!CERTS[id] || st.certs.some(c => c.id === id)) return;
    const c = { id, d: Store.today() }; st.certs.push(c); Store.save();
    setTimeout(() => {
      Sound.win(); FX.confetti(120);
      const mm = modal(h('div', { class: 'center', style: { fontSize: '80px' } }, '📜'), h('h2', {}, 'קיבלת תעודה!'),
        h('p', { class: 'center', style: { fontSize: '20px' } }, CERTS[id][0]),
        h('div', { class: 'btn-row' }, h('button', { class: 'btn green', onclick: () => { mm.close(); Cert.show(c); } }, '👀 לראות ולהדפיס')));
      Speech.say(`כל הכבוד ${kidName()}! קיבלת תעודה: ${CERTS[id][0]}`);
    }, 400);
  },
  el(c) {
    const [title, why] = CERTS[c.id];
    const [y, m, d] = c.d.split('-');
    return h('div', { class: 'cert' },
      h('div', { class: 'cert-in' },
        h('div', { class: 'cert-top' }, '🏆 תעודת הצטיינות 🏆'),
        h('div', { class: 'cert-name' }, Store.get().name),
        h('div', { class: 'cert-title' }, title),
        h('div', { class: 'cert-why' }, why),
        h('div', { class: 'cert-foot' }, h('span', {}, `${d}.${m}.${y}`), h('span', { html: owlSVG(60) }), h('span', {}, `✍️ ${HN()}`))));
  },
  show(c) {
    const m = modal(Cert.el(c), h('div', { class: 'btn-row' }, h('button', { class: 'btn', onclick: () => Cert.print(c) }, '🖨️ הדפסה')));
    return m;
  },
  print(c) {
    const area = h('div', { class: 'print-area' }, Cert.el(c));
    document.body.append(area); document.body.classList.add('printing');
    setTimeout(() => { window.print(); setTimeout(() => { area.remove(); document.body.classList.remove('printing'); }, 500); }, 100);
  }
};

/* ---------- Parent voice recordings ("כל הכבוד!" in your own voice) ---------- */
const Cheer = (() => {
  let db = null, clips = [];
  function open() {
    return new Promise(res => {
      if (db) return res(db);
      try {
        const r = indexedDB.open('numi-cheers', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('clips', { keyPath: 'id' });
        r.onsuccess = () => { db = r.result; res(db); };
        r.onerror = () => res(null);
      } catch (e) { res(null); }
    });
  }
  async function load() {
    const d = await open(); if (!d) return [];
    return new Promise(res => {
      const q = d.transaction('clips').objectStore('clips').getAll();
      q.onsuccess = () => { clips = q.result || []; res(clips); }; q.onerror = () => res([]);
    });
  }
  async function add(blob, label) {
    const d = await open(); if (!d) return;
    const c = { id: Date.now(), label, blob };
    await new Promise(r => { const tx = d.transaction('clips', 'readwrite'); tx.objectStore('clips').put(c); tx.oncomplete = r; tx.onerror = r; });
    await load();
  }
  async function remove(id) {
    const d = await open(); if (!d) return;
    await new Promise(r => { const tx = d.transaction('clips', 'readwrite'); tx.objectStore('clips').delete(id); tx.oncomplete = r; tx.onerror = r; });
    await load();
  }
  function play(c) { try { const a = new Audio(URL.createObjectURL(c.blob)); a.play(); return true; } catch (e) { return false; } }
  /* sometimes play a parent's recording instead of the spoken praise; returns true if it played */
  function maybe() {
    if (!clips.length || Math.random() > 0.45) return false;
    Speech.stop(); return play(pick(clips));
  }
  load();
  return { load, add, remove, play, maybe, list: () => clips, supported: () => !!(window.MediaRecorder && navigator.mediaDevices) };
})();

/* ---------- Spoken answers (speech recognition, Hebrew) ---------- */
const HEB_UNITS = { 'אפס': 0, 'אחת': 1, 'אחד': 1, 'שתיים': 2, 'שתים': 2, 'שניים': 2, 'שני': 2, 'שתי': 2, 'שלוש': 3, 'שלושה': 3, 'ארבע': 4, 'ארבעה': 4,
  'חמש': 5, 'חמישה': 5, 'שש': 6, 'שישה': 6, 'שבע': 7, 'שבעה': 7, 'שמונה': 8, 'תשע': 9, 'תשעה': 9 };
const HEB_TENS = { 'עשר': 10, 'עשרה': 10, 'עשרים': 20, 'שלושים': 30, 'ארבעים': 40, 'חמישים': 50, 'שישים': 60, 'שבעים': 70, 'שמונים': 80, 'תשעים': 90, 'מאה': 100 };
function parseHebrewNumber(text) {
  const t = String(text).replace(/[\u0591-\u05C7]/g, '').replace(/[.,!?״"'-]/g, ' ').trim();
  const dm = t.match(/\d+/); if (dm) return +dm[0];
  let total = 0, found = false;
  const words = t.split(/\s+/).map(w => (w.length > 2 && w.startsWith('ו') && !HEB_UNITS[w] && !HEB_TENS[w]) ? w.slice(1) : w);
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (w in HEB_UNITS) {
      found = true;
      if (words[i + 1] === 'עשרה' || words[i + 1] === 'עשר') { total += HEB_UNITS[w] + 10; i++; }
      else total += HEB_UNITS[w];
    } else if (w in HEB_TENS) { found = true; total += HEB_TENS[w]; }
  }
  return found ? total : null;
}
const Voice = {
  supported: () => !!(window.SpeechRecognition || window.webkitSpeechRecognition),
  /* a 🎤 button: listens once and calls onNumber(n) */
  button(onNumber, onFail) {
    if (!Voice.supported()) return null;
    const b = h('button', { class: 'key mic', title: 'לענות בקול' }, '🎤');
    b.onclick = () => {
      Speech.stop();
      const R = window.SpeechRecognition || window.webkitSpeechRecognition;
      const r = new R(); r.lang = 'he-IL'; r.interimResults = false; r.maxAlternatives = 5;
      b.classList.add('listening');
      r.onresult = e => {
        const alts = [...e.results[0]].map(a => a.transcript);
        let n = null; for (const a of alts) { n = parseHebrewNumber(a); if (n != null) break; }
        if (n != null) onNumber(n); else onFail && onFail(alts[0]);
      };
      r.onerror = () => { onFail && onFail(''); };
      r.onend = () => b.classList.remove('listening');
      try { r.start(); } catch (e) { b.classList.remove('listening'); }
    };
    return b;
  }
};
