'use strict';
/* ===== Parents' corner: progress, struggling numbers, settings, tips ===== */

Screens.parentGate = root => {
  root.append(topbar('פינת ההורים 🔒'));
  const a = rand(6, 9), b = rand(6, 9);
  const input = h('input', { class: 'text', type: 'number', inputmode: 'numeric', placeholder: '?' });
  const go = () => { if (+input.value === a * b) App.go('parents'); else { input.classList.add('shake'); setTimeout(() => input.classList.remove('shake'), 400); } };
  input.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  root.append(h('div', { class: 'panel center' },
    h('p', { style: { fontSize: '20px' } }, 'האזור הזה מיועד להורים. כדי להיכנס, פתרו:'),
    h('div', { class: 'eqline', style: { fontSize: '40px' } }, `${a} × ${b} = ?`),
    input, h('div', { class: 'btn-row' }, h('button', { class: 'btn', onclick: go }, 'כניסה'))));
  setTimeout(() => input.focus(), 100);
};

Screens.parents = root => {
  root.append(topbar('פינת ההורים 👨‍👩‍👧'));
  const st = Store.get();
  const acc = st.solved ? Math.round(100 * st.correct / st.solved) : 0;
  const days = Object.keys(st.days).length;
  root.append(h('div', { class: 'panel' }, h('h2', {}, `📊 ההתקדמות של ${st.name || 'הילדה'}`),
    h('div', { class: 'stats' },
      stat(st.solved, 'תרגילים נפתרו'), stat(acc + '%', 'נכון בניסיון ראשון'),
      stat(st.totalStars, 'כוכבים'), stat(days, 'ימי תרגול'),
      stat(st.streak.count, 'ימים ברצף'), stat(Object.keys(st.lessons).length + '/' + LESSONS.filter(l => !l.show || l.show()).length, 'שיעורים'))));

  // Heat map of numbers
  const heat = h('div', { class: 'heat' });
  const top = Math.min(20, st.settings.max);
  for (let n = 0; n <= top; n++) {
    const ns = st.nums[n]; let cls = '', sub = '—';
    if (ns && ns.c + ns.w > 0) {
      const r = ns.c / (ns.c + ns.w);
      cls = r >= 0.85 ? 'h-good' : r >= 0.6 ? 'h-mid' : 'h-bad';
      sub = `${ns.c}/${ns.c + ns.w}`;
    }
    heat.append(h('div', { class: cls, title: sub }, n, h('small', {}, sub)));
  }
  const hard = Object.entries(st.facts).filter(([, f]) => f.w > 0)
    .sort((x, y) => (y[1].w / (y[1].c + y[1].w)) - (x[1].w / (x[1].c + x[1].w)) || y[1].w - x[1].w).slice(0, 12);
  root.append(h('div', { class: 'panel' },
    h('h2', {}, '🔢 מפת המספרים'),
    h('p', { class: 'muted' }, 'כמה פעמים כל מספר הופיע בתרגיל שנפתר נכון בניסיון הראשון. ירוק = שולטת, צהוב = בדרך, ורוד = כדאי לתרגל.'),
    heat,
    h('h2', { style: { marginTop: '16px' } }, '😓 תרגילים שהיו מאתגרים'),
    hard.length ? h('div', { class: 'facts-list' }, hard.map(([k, f]) => h('span', {}, `${k.replace('-', ' − ').replace('+', ' + ')}  (${f.w}✗ ${f.c}✓)`)))
      : h('p', { class: 'muted' }, 'עדיין אין מספיק נתונים — אחרי כמה סבבי אימון יופיעו כאן התרגילים שדורשים חיזוק.'),
    Object.keys(st.methods).length ? h('div', {},
      h('h2', { style: { marginTop: '16px' } }, '🧠 דרכי פתרון שהיא בחרה'),
      h('div', { class: 'facts-list' }, Object.entries(st.methods).sort((x, y) => y[1] - x[1]).map(([k, v]) => h('span', { style: { background: '#f0ebff' } }, `${k}: ${v}`)))) : null));

  // Settings
  const set = st.settings;
  const save = () => { if (!set.ops.length) set.ops = ['+', '-']; Store.save(); Gen.cache = {}; };
  const seg = (options, cur, onPick) => {
    const el = h('div', { class: 'seg' });
    options.forEach(([v, l]) => el.append(h('button', { class: v === cur ? 'on' : '', onclick: e => { [...el.children].forEach(c => c.classList.remove('on')); e.currentTarget.classList.add('on'); onPick(v); save(); } }, l)));
    return el;
  };
  const toggle = (val, onT) => { const t = h('button', { class: 'toggle' + (val ? ' on' : '') }); t.onclick = () => { t.classList.toggle('on'); onT(t.classList.contains('on')); save(); }; return t; };
  const pm = set.ops.filter(o => o === '+' || o === '-');
  const opsCur = pm.length === 2 || !pm.length ? 'both' : pm[0];
  const focus = h('div', { class: 'focus-chips' });
  for (let n = 0; n <= 20; n++) {
    focus.append(h('button', { class: 'focus-chip' + (set.focus.includes(n) ? ' on' : ''), onclick: e => {
      const i = set.focus.indexOf(n);
      if (i >= 0) set.focus.splice(i, 1); else set.focus.push(n);
      set.focus.sort((x, y) => x - y);
      e.currentTarget.classList.toggle('on'); save();
    } }, n));
  }
  const nameIn = h('input', { class: 'text', value: st.name, style: { maxWidth: '220px' } });
  nameIn.addEventListener('change', () => { st.name = nameIn.value.trim(); save(); });
  let resetArmed = false;
  const resetBtn = h('button', { class: 'btn pink small' }, '🗑️ איפוס כל ההתקדמות');
  resetBtn.onclick = () => {
    if (!resetArmed) { resetArmed = true; resetBtn.textContent = 'בטוחים? לחצו שוב לאיפוס'; setTimeout(() => { resetArmed = false; resetBtn.textContent = '🗑️ איפוס כל ההתקדמות'; }, 4000); return; }
    Store.reset(); App.go('home');
  };
  const voiceNote = !Speech.supported ? 'הדפדפן לא תומך בהקראה.' : Speech.hasHebrew() ? `✓ קול בעברית: ${Speech.voiceName()}` : 'לא נמצא קול עברי במכשיר (ראו הוראות למטה).';

  root.append(h('div', { class: 'panel' }, h('h2', {}, '⚙️ הגדרות'),
    h('div', { class: 'row' }, h('label', {}, 'שם הילדה'), nameIn),
    h('div', { class: 'row' }, h('label', {}, 'רמת קושי'), seg(LEVELS.map(L => [L.id, L.icon + ' ' + L.name]), level(), v => setLevel(v))),
    h('p', { class: 'muted', style: { margin: '0 0 6px' } }, LEVELS.map(L => `${L.icon} ${L.name}: ${L.desc}`).join(' · ') + '. הילדה יכולה לשנות רמה בעצמה מכל משחק.'),
    h('div', { class: 'row' }, h('label', {}, 'פעולות'), seg([['both', 'חיבור וחיסור'], ['+', 'רק חיבור'], ['-', 'רק חיסור']], opsCur, v => { const extra = set.ops.filter(o => o === '×' || o === '÷'); set.ops = (v === 'both' ? ['+', '-'] : [v]).concat(extra); })),
    h('div', { class: 'row' }, h('label', {}, '✖️ כפל'), toggle(set.ops.includes('×'), v => { set.ops = set.ops.filter(o => o !== '×'); if (v) set.ops.push('×'); }), h('span', { class: 'muted', style: { fontSize: '15px' } }, 'מוסיף שיעור, אימון ותרגילי כפל למשחקים')),
    h('div', { class: 'row' }, h('label', {}, '➗ חילוק'), toggle(set.ops.includes('÷'), v => { set.ops = set.ops.filter(o => o !== '÷'); if (v) set.ops.push('÷'); }), h('span', { class: 'muted', style: { fontSize: '15px' } }, 'מוסיף שיעור, אימון ותרגילי חילוק למשחקים')),
    h('div', { class: 'row', style: { alignItems: 'flex-start', flexDirection: 'column' } },
      h('label', {}, '🎯 מספרים שקשה לה איתם'),
      h('p', { class: 'muted', style: { margin: 0 } }, 'סמנו מספרים — הם יופיעו יותר באימון ובמצב "המספרים המאתגרים שלי". האפליקציה גם מזהה בעצמה תרגילים שהיו קשים.'),
      focus),
    h('div', { class: 'row' }, h('label', {}, '🔊 הקראה בקול'), toggle(set.tts, v => set.tts = v), h('span', { class: 'muted', style: { fontSize: '15px' } }, voiceNote)),
    h('div', { class: 'row' }, h('label', {}, '🐢 מהירות הקראה'), seg([[0.75, 'איטי'], [0.9, 'רגיל'], [1.05, 'מהיר']], set.rate || 0.9, v => set.rate = v),
      h('button', { class: 'btn small white say-only', onclick: () => Speech.say(`שלום! אני ${HN()}. שמונה ועוד שלוש שווה אחת עשרה.`) }, '▶️ בדיקת קול')),
    Speech.supported && !Speech.hasHebrew() ? voiceHelp(true) : null,
    h('div', { class: 'row' }, h('label', {}, '🎵 צלילים'), toggle(set.sound, v => set.sound = v)),
    h('div', { class: 'row' }, resetBtn)));

  // weekly report + level tests
  root.append(h('div', { class: 'panel' }, h('h2', {}, '📊 הדוח השבועי'), weeklyReportEl()));
  root.append(h('div', { class: 'panel' }, h('h2', {}, '🎯 בדיקות רמה'), testsChart(),
    h('div', { class: 'btn-row' }, h('button', { class: 'btn small', onclick: () => App.go('placement') }, '🎯 בדיקת רמה עכשיו'))));

  // screen time + reading
  const st2 = Store.get().settings;
  root.append(h('div', { class: 'panel' }, h('h2', {}, '⏰ זמן מסך וקריאה'),
    h('div', { class: 'row' }, h('label', {}, 'תזכורת להפסקה'), seg([[0, 'כבוי'], [15, '15 דק׳'], [20, '20 דק׳'], [30, '30 דק׳']], st2.breakMin, v => st2.breakMin = v)),
    h('div', { class: 'row' }, h('label', {}, 'מגבלה יומית'), seg([[0, 'בלי'], [20, '20'], [30, '30'], [45, '45'], [60, '60']], st2.dailyMin, v => st2.dailyMin = v)),
    h('p', { class: 'muted', style: { margin: 0 } }, `היום: ${ScreenTime.minutesToday()} דקות. כשמגיעים למגבלה, נומי אומרת "סיימנו להיום" (הורים יכולים להוסיף 15 דקות).`),
    h('div', { class: 'row' }, h('label', {}, 'ניקוד על המסך'), toggle(st2.niqqud !== false, v => { st2.niqqud = v; if (v) Niqqud.refresh(); }), h('span', { class: 'muted', style: { fontSize: '15px' } }, 'מוסיף ניקוד לטקסטים, עוזר לקוראים מתחילים'))));

  // children + backup
  const kids = h('div');
  Profiles.list().forEach(p => {
    const inf = Profiles.info(p.id); const me = p.id === Profiles.cur();
    kids.append(h('div', { class: 'row' }, h('span', { style: { fontSize: '28px' } }, inf.avatar), h('b', {}, inf.name + (me ? ' (עכשיו)' : '')), h('span', { class: 'muted' }, `⭐ ${inf.stars}`),
      !me ? h('button', { class: 'btn small white', onclick: () => Profiles.use(p.id) }, 'לעבור') : null,
      !me && p.id !== 'main' ? h('button', { class: 'btn small white', onclick: e => { if (e.currentTarget.dataset.arm) { Profiles.remove(p.id); App.go('parents'); } else { e.currentTarget.dataset.arm = 1; e.currentTarget.textContent = 'בטוחים? לחצו שוב'; } } }, '🗑️') : null));
  });
  const fileIn = h('input', { type: 'file', accept: 'application/json,.json', style: { display: 'none' } });
  fileIn.addEventListener('change', () => { if (fileIn.files[0]) Backup.restore(fileIn.files[0]); });
  root.append(h('div', { class: 'panel' }, h('h2', {}, '👧👦 ילדים וגיבוי'),
    h('p', { class: 'muted' }, 'לכל ילד יש התקדמות, דמות ובית משלו. ההתקדמות נשמרת רק במכשיר הזה, לכן כדאי לגבות מדי פעם (גם כדי להעביר למכשיר אחר).'),
    kids,
    h('div', { class: 'btn-row' },
      h('button', { class: 'btn small green', onclick: () => { Profiles.add(); try { sessionStorage.setItem('numi-picked', '1'); } catch (e) { } location.reload(); } }, '➕ הוספת ילד/ה'),
      h('button', { class: 'btn small', onclick: () => Backup.download() }, '💾 גיבוי לקובץ'),
      h('button', { class: 'btn small white', onclick: () => fileIn.click() }, '📂 שחזור מקובץ'), fileIn),
    h('p', { class: 'muted', style: { fontSize: '14px' } }, 'הגיבוי כולל את ההתקדמות של הילד/ה הנוכחי/ת (בלי הקלטות הקול).')));

  // recordings
  const recPanel = h('div', { class: 'panel' }, h('h2', {}, '🎙️ הקלטות עידוד בקול שלכם'),
    h('p', { class: 'muted' }, 'הקליטו משפטים קצרים כמו "כל הכבוד, אני גאה בך!". האפליקציה תשמיע אותם לפעמים כשהיא מצליחה. ההקלטות נשמרות רק במכשיר הזה.'));
  const recList = h('div');
  const recBtn = h('button', { class: 'btn pink' }, '⏺️ להקליט');
  let rec = null, chunks = [];
  recBtn.onclick = async () => {
    if (rec) { rec.stop(); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      rec = new MediaRecorder(stream); chunks = [];
      rec.ondataavailable = e => chunks.push(e.data);
      rec.onstop = async () => {
        stream.getTracks().forEach(tr => tr.stop());
        await Cheer.add(new Blob(chunks, { type: rec.mimeType || 'audio/webm' }), `הקלטה ${Cheer.list().length + 1}`);
        rec = null; recBtn.textContent = '⏺️ להקליט'; drawRecs();
      };
      rec.start(); recBtn.textContent = '⏹️ לעצור';
      setTimeout(() => { if (rec && rec.state === 'recording') rec.stop(); }, 8000);
    } catch (e) { FX.toast('אין גישה למיקרופון'); }
  };
  function drawRecs() {
    recList.innerHTML = '';
    Cheer.list().forEach(c => recList.append(h('div', { class: 'row' }, h('span', {}, '🎵 ' + c.label),
      h('button', { class: 'btn small white', onclick: () => Cheer.play(c) }, '▶️'),
      h('button', { class: 'btn small white', onclick: async () => { await Cheer.remove(c.id); drawRecs(); } }, '🗑️'))));
    if (!Cheer.list().length) recList.append(h('p', { class: 'muted' }, 'עוד אין הקלטות.'));
  }
  if (Cheer.supported()) { recPanel.append(h('div', { class: 'btn-row' }, recBtn), recList); Cheer.load().then(drawRecs); }
  else recPanel.append(h('p', { class: 'muted' }, 'הדפדפן הזה לא תומך בהקלטה.'));
  root.append(recPanel);

  root.append(h('div', { class: 'panel' }, h('h2', {}, '💡 טיפים להורים'),
    h('ul', { class: 'tips' },
      h('li', {}, 'עדיף 10–15 דקות ביום מאשר שעה פעם בשבוע. רצף קטן ויומי בונה ביטחון.'),
      h('li', {}, 'שבחו מאמץ ודרך חשיבה ("איך חשבת על זה?") ולא רק תשובה נכונה. כך מתפתחת "תודעת צמיחה".'),
      h('li', {}, 'כשמספר מסוים קשה — התחילו בשיעור "החברים של 10" או "משלימים ל-10", ואז סמנו את המספר כאן לתרגול ממוקד.'),
      h('li', {}, 'בקשו ממנה ללמד אתכם דרך שהיא מצאה במעבדה היצירתית. ללמד אחרים זו הדרך הכי טובה ללמוד.'),
      h('li', {}, `המשחק "${HN()} ${G('מתבלבל', 'מתבלבלת')}" מצוין לביטחון עצמי: הילדה בודקת ומתקנת.`),
      h('li', {}, 'שימוש בחפצים אמיתיים (קוביות, מטבעות, פירות) לצד האפליקציה מחזק את ההבנה.'))));

  function stat(v, l) { return h('div', { class: 'stat' }, h('b', {}, v), l); }
};
