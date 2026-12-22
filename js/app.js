'use strict';
/* ===== App shell: router, welcome, home ===== */

const App = {
  cleanup: null,
  go(screen, ...args) {
    if (this.cleanup) { try { this.cleanup(); } catch (e) { } this.cleanup = null; }
    Speech.stop();
    const root = $('#app');
    root.innerHTML = '';
    window.scrollTo(0, 0);
    const st = Store.get();
    if (!st.name && screen !== 'welcome' && screen !== 'who') screen = 'welcome';
    this.cur = screen; this.args = args;
    root.classList.toggle('no-nq', screen === 'parents' || screen === 'parentGate');
    (Screens[screen] || Screens.home)(root, ...args);
    try { history.replaceState(null, '', '#' + screen); } catch (e) { }
  },
  reload() { this.go(this.cur || 'home', ...(this.args || [])); },
  refreshStars(bump) {
    document.querySelectorAll('.star-count').forEach(e => {
      e.textContent = Store.get().totalStars;
      if (bump) { const c = e.parentElement; c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }
    });
  }
};


Screens.welcome = root => {
  const st = Store.get();
  let avatar = st.avatar || AVATARS[0];
  const m = mascot(`שלום! אני ${HN()} הינשופה 🦉 ואני אוהבת מספרים! ביחד נלמד חשבון בכיף, עם משחקים, קסמים והפתעות. איך קוראים לך?`);
  root.append(h('div', { style: { height: '20px' } }), m.el);
  const input = h('input', { class: 'text', placeholder: 'השם שלי...', maxlength: 14, value: st.name });
  const picker = h('div', { class: 'picker' });
  AVATARS.forEach(a => picker.append(h('button', { class: 'pick' + (a === avatar ? ' sel' : ''), onclick: e => {
    avatar = a; [...picker.children].forEach(c => c.classList.remove('sel')); e.currentTarget.classList.add('sel'); Sound.click();
  } }, a)));
  const go = () => {
    const n = input.value.trim();
    if (!n) { input.classList.add('shake'); setTimeout(() => input.classList.remove('shake'), 400); m.say('כתבי את השם שלך כאן למטה 👇'); return; }
    st.name = n; st.avatar = avatar; Store.save();
    Sound.win(); FX.confetti();
    App.go('home');
  };
  input.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  root.append(h('div', { class: 'panel center' },
    h('h2', {}, 'השם שלי:'), input,
    h('h2', { style: { marginTop: '18px' } }, 'בחרי חבר/ה שילווה אותך:'), picker,
    h('div', { class: 'btn-row' }, h('button', { class: 'btn big green', onclick: go }, 'יוצאות לדרך! 🚀'))));
  setTimeout(() => Speech.say(`שלום! אני ${HN()} הינשופה. איך קוראים לך?`), 400);
};

Screens.home = root => {
  const st = Store.get();
  Store.touch();
  const eggs = Store.eggs();
  root.append(h('div', { class: 'hello' },
    h('button', { class: 'avatar my-avatar', title: 'הפרופיל שלי', style: { border: 'none', background: 'none', cursor: 'pointer' }, onclick: () => profileModal() }, st.avatar),
    h('div', { class: 'who' }, h('b', {}, 'היי ', h('span', { class: 'kid-name' }, st.name), '!'),
      h('span', {}, st.streak.count > 1 ? h('span', { class: 'streak' }, `🔥 ${st.streak.count} ימים ברצף!`) : 'איזה כיף שבאת 💜')),
    h('button', { class: 'level-chip', onclick: () => levelPicker() }, levelInfo().icon + ' ' + levelInfo().name),
    h('div', { class: 'chip-stars' }, '⭐', h('span', { class: 'star-count' }, st.totalStars))));
  root.append(h('div', { class: 'center muted', style: { margin: '-8px 0 10px', fontSize: '15px' } }, 'לחצי על הדמות שלך כדי לשנות אותה, את השם שלי ואת הצבע שלי ✨'));

  const hour = new Date().getHours();
  const greet = hour < 12 ? 'בוקר טוב' : hour < 17 ? 'צהריים טובים' : 'ערב טוב';
  const lessonsDone = Object.keys(st.lessons).length;
  let msg;
  if (Daily.claimable()) msg = `${greet}! השלמת משימה היום, יש פרס שמחכה לך במשימות היום 🎁`;
  else if (eggs) msg = `${greet}! יש לך ${eggs === 1 ? 'ביצת הפתעה' : eggs + ' ביצי הפתעה'} באוסף המדבקות 🥚✨`;
  else if (!lessonsDone) msg = `${greet} ${st.name}! מומלץ להתחיל בבית הספר שלי — שם אלמד אותך טריקים מגניבים 🎓`;
  else msg = pick([`${greet}! מה בא לך היום? 😊`, 'ידעת? מוח שמתאמן נהיה חזק יותר — כמו שריר! 💪', 'היום נגלה דרך חדשה לפתור? 🔍', 'כל טעות היא צעד בדרך להצלחה 🌈']);
  const m = mascot(msg);
  root.append(m.el);
  // If the device has no Hebrew voice, explain how to add one (instead of silent or garbled speech)
  const noteSlot = h('div'); m.el.after(noteSlot);
  const showNote = () => { noteSlot.innerHTML = ''; if (st.settings.tts && Speech.supported && Speech.loaded() && !Speech.hasHebrew()) noteSlot.append(voiceHelp(false)); };
  showNote(); document.addEventListener('voices-ready', showNote);
  App.cleanup = () => document.removeEventListener('voices-ready', showNote);
  setTimeout(() => Speech.say(msg), 300);

  const card = (scr, emoji, title, sub, cls, badge) => h('button', { class: 'card ' + cls, onclick: () => { Sound.click(); App.go(scr); } },
    badge ? h('span', { class: 'badge new' }, badge) : null,
    h('div', { class: 'emoji' }, emoji), h('div', { class: 'title' }, title), h('div', { class: 'sub' }, sub));
  // today's missions banner
  const day = Daily.today(); const dn = Daily.done(); const claim = Daily.claimable();
  root.append(h('button', { class: 'daily-banner', onclick: () => App.go('daily') },
    h('span', { style: { fontSize: '34px' } }, '📅'),
    h('div', {}, h('b', {}, 'משימות היום'), h('div', { class: 'muted', style: { fontSize: '15px' } }, claim ? `🎁 יש ${claim} פרסים לאסוף!` : day.bonus ? 'השלמת הכל היום! 🌟' : day.missions.find(x => x.have < x.goal)?.text || '')),
    h('span', { class: 'dots' }, day.missions.map(x => (x.have >= x.goal ? '✅' : '⬜')).join(''))));
  // test-prep banner (from the class worksheets)
  const pd = st.prepDate ? Math.ceil((new Date(st.prepDate) - new Date(Store.today())) / 864e5) : null;
  root.append(h('button', { class: 'daily-banner prep-banner', onclick: () => App.go('prepMenu') },
    h('span', { style: { fontSize: '34px' } }, '📝'),
    h('div', {}, h('b', {}, 'הכנה למבדק בחשבון'), h('div', { class: 'muted', style: { fontSize: '15px' } }, pd != null && pd >= 0 ? (pd === 0 ? 'המבדק היום! בהצלחה 🍀' : `עוד ${pd} ימים למבדק`) : 'כל התרגילים מדף התרגול + עוד')),
    h('span', { class: 'dots' }, `${PREP.filter(s => prepScore(s.id) > 0).length}/${PREP.length}`)));
  const lastTest = st.tests[st.tests.length - 1];
  if (!lastTest || (Date.now() - new Date(lastTest.d).getTime()) > 30 * 864e5)
    root.append(h('button', { class: 'daily-banner test-banner', onclick: () => App.go('placement') },
      h('span', { style: { fontSize: '34px' } }, '🎯'), h('div', {}, h('b', {}, lastTest ? 'הגיע הזמן לבדיקת רמה חודשית' : 'בדיקת רמה'), h('div', { class: 'muted', style: { fontSize: '15px' } }, '12 תרגילים שמוצאים את הרמה שמתאימה לך'))));
  const adv = WORLDS.map(w => advOf(w.id).filter(x => x > 0).length).reduce((a, b) => a + b, 0);
  root.append(h('div', { class: 'grid' },
    card('adventure', '🗺️', 'מפת ההרפתקאות', `עולמות ושומרים (${adv}/${WORLDS.length * STATIONS.length})`, 'c-blue', !adv ? 'חדש' : null),
    card('lessons', '🎓', `בית הספר של ${HN()}`, `לומדים דרכים לפתור (${lessonsDone}/${LESSONS.filter(l => !l.show || l.show()).length})`, 'c-green', !lessonsDone ? 'מתחילים כאן' : null),
    card('practiceMenu', '🎯', 'אימון חכם', 'תרגילים עם עזרה ודרכים', 'c-purple'),
    card('games', '🎮', 'משחקים', '12 משחקים, גם לשניים', 'c-orange'),
    card('topics', '🧭', 'שעון, כסף וחידות', 'עוד עולמות של מספרים', 'c-yellow', !Object.keys(st.plays).some(k => ['clock', 'money', 'patterns', 'puzzles'].includes(k)) ? 'חדש' : null),
    card('wordProblems', '📝', 'בעיות מילוליות', 'סיפורים קצרים עם חשבון', 'c-purple', !(st.wp && st.wp.solved) ? 'חדש' : null),
    card('garden', '🌱', 'גן העובדות', 'רואים מה כבר יודעים', 'c-green'),
    card('creative', '🎨', 'המעבדה היצירתית', 'ממציאים, מציירים, יוצרים', 'c-pink'),
    card('homeTasks', '🏠', 'משימות בבית', 'חשבון בעולם האמיתי', 'c-orange'),
    card('house', '🏡', `הבית של ${HN()}`, `⭐ ${Wallet.coins()} לקניות`, 'c-green', !st.owned.length ? 'חדש' : null),
    card('stickers', '🏆', 'מדבקות ותעודות', `${st.stickers.length}/${STICKERS.length} מדבקות · ${st.certs.length} תעודות`, 'c-yellow', eggs ? `🥚 ${eggs}` : null)));
  root.append(h('div', { class: 'btn-row' },
    Profiles.list().length > 1 ? h('button', { class: 'parent-link', style: { margin: 0 }, onclick: () => App.go('who') }, '👥 החלפת ילד/ה') : null,
    h('button', { class: 'parent-link', style: { margin: 0 }, onclick: () => App.go('parentGate') }, '👨‍👩‍👧 פינת ההורים')));
  root.append(h('div', { class: 'center muted', style: { fontSize: '14px', marginTop: '8px' } }, `⏰ היום: ${ScreenTime.minutesToday()} דקות`));
};

/* ===== Boot ===== */
window.addEventListener('DOMContentLoaded', () => {
  Store.get();
  applyHelperColor();
  Niqqud.start();
  let picked = false; try { picked = !!sessionStorage.getItem('numi-picked'); } catch (e) { }
  if (Profiles.list().length > 1 && !picked) { try { sessionStorage.setItem('numi-picked', '1'); } catch (e) { } App.go('who'); return; }
  const start = (location.hash || '').slice(1);
  const allowed = ['lessons', 'practiceMenu', 'games', 'creative', 'stickers', 'balloons', 'frog', 'memory', 'numiWrong', 'ways', 'story', 'draw', 'train', 'sign', 'hiding', 'balance', 'race', 'shop', 'board', 'daily', 'house', 'adventure', 'topics', 'clock', 'money', 'patterns', 'puzzles', 'duel', 'wordProblems', 'garden', 'homeTasks', 'placement', 'prepMenu', 'prepTest'];
  App.go(allowed.includes(start) ? start : 'home');
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => { });
  }
});
