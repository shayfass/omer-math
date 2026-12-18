'use strict';
/* ===== Word problems: read (or listen to) a short story, pick the matching exercise, then solve it ===== */

const WP_NAMES = [['נועה', 1], ['יואב', 0], ['מאיה', 1], ['איתי', 0], ['שירה', 1], ['דניאל', 0], ['תמר', 1], ['אורי', 0], ['ליה', 1], ['עומר', 0]];
const gv = (P, fem, masc) => (P.f ? fem : masc);
const WP_ITEMS = [
  { e: '🎈', n: 'בלונים' }, { e: '🍎', n: 'תפוחים' }, { e: '⭐', n: 'מדבקות' }, { e: '🐟', n: 'דגים' }, { e: '🧁', n: 'עוגיות' },
  { e: '🖍️', n: 'צבעים' }, { e: '🌸', n: 'פרחים' }, { e: '🚗', n: 'מכוניות' }, { e: '🐚', n: 'צדפים' }, { e: '🍓', n: 'תותים' }
];
/* Each template: the story, the right exercise, and the "clue word" that tells which operation to use */
const WP_TEMPLATES = {
  '+': [
    (P, a, b, it) => ({ text: `ל${P.n} היו ${a} ${it.n}. סבתא נתנה ל${P.n} עוד ${b}. כמה ${it.n} יש ל${P.n} עכשיו?`, clue: 'עוד' }),
    (P, a, b, it) => ({ text: `בגינה היו ${a} ${it.n}. הגיעו עוד ${b} ${it.n}. כמה ${it.n} יש בגינה ביחד?`, clue: 'ביחד' }),
    (P, a, b, it) => ({ text: `${P.n} ${gv(P, 'אספה', 'אסף')} ${a} ${it.n} בבוקר ו-${b} ${it.n} בערב. כמה ${it.n} ${gv(P, 'אספה', 'אסף')} בסך הכל?`, clue: 'בסך הכל' })
  ],
  '-': [
    (P, a, b, it) => ({ text: `ל${P.n} היו ${a} ${it.n}. ${b} ${it.n} אבדו. כמה ${it.n} נשארו ל${P.n}?`, clue: 'נשארו' }),
    (P, a, b, it) => ({ text: `על השולחן היו ${a} ${it.n}. ${P.n} ${gv(P, 'נתנה', 'נתן')} ${b} ${gv(P, 'לחברה', 'לחבר')}. כמה ${it.n} נשארו על השולחן?`, clue: 'נשארו' }),
    (P, a, b, it) => ({ text: `ל${P.n} יש ${a} ${it.n} ולאח ${gv(P, 'שלה', 'שלו')} יש ${b}. בכמה ${it.n} יש ל${P.n} יותר?`, clue: 'יותר' })
  ],
  '×': [
    (P, a, b, it) => ({ text: `ל${P.n} יש ${a} קופסאות. בכל קופסה יש ${b} ${it.n}. כמה ${it.n} יש בכל הקופסאות?`, clue: 'בכל קופסה' })
  ],
  '÷': [
    (P, a, b, it) => ({ text: `${P.n} ${gv(P, 'חילקה', 'חילק')} ${a} ${it.n} בשווה ל-${b} חברים. כמה ${it.n} קיבל כל חבר?`, clue: 'בשווה' })
  ]
};

function makeWordProblem() {
  const ops = Store.get().settings.ops.length ? Store.get().settings.ops : ['+', '-'];
  const lvl = level();
  const pn = Math.random() < 0.3 ? [kidName(), 1] : pick(WP_NAMES);
  const P = { n: pn[0], f: pn[1] };
  const it = pick(WP_ITEMS);
  // champion level: two-step stories
  if (lvl === 4 && Math.random() < 0.35) {
    const a = rand(10, 40), b = rand(3, 15), c = rand(2, Math.min(15, a + b - 1));
    return { text: `ל${P.n} היו ${a} ${it.n}. ${P.n} ${gv(P, 'קיבלה', 'קיבל')} עוד ${b}, ואחר כך ${gv(P, 'נתנה', 'נתן')} ${c} ${gv(P, 'לחברה', 'לחבר')}. כמה ${it.n} יש ל${P.n} עכשיו?`, clue: gv(P, 'קיבלה ... נתנה', 'קיבל ... נתן'),
      nums: [a, b, c], ops: ['+', '-'], ans: a + b - c, it };
  }
  let [a, op, b] = Gen.next('mix');
  if (!ops.includes(op)) op = '+';
  if ((op === '+' || op === '-') && (a === 0 || b === 0)) { a = a || rand(3, 9); b = b || rand(1, 5); if (op === '-' && b > a) [a, b] = [b, a]; }
  const tpl = pick(WP_TEMPLATES[op] || WP_TEMPLATES['+']);
  const s = tpl(P, a, b, it);
  return { ...s, nums: [a, b], ops: [op], ans: calc(a, op, b), it };
}

Screens.wordProblems = root => {
  root.append(topbar('בעיות מילוליות 📝', { level: true }));
  const m = mascot('קוראים סיפור קצר, בוחרים איזה תרגיל מתאים לו, ואז פותרים! אפשר ללחוץ על 🔊 כדי לשמוע את הסיפור.');
  root.append(m.el);
  const panel = h('div', { class: 'panel' }); root.append(panel);
  const R = 6; let r = 0, good = 0;
  levelListener(() => {});
  function next() {
    if (r >= R) { Store.get().wp.solved += R; Store.save(); return gameEnd(panel, m, '📝🏆', `פתרת ${R} סיפורים! ${good} מהם בלי טעויות. את קוראת וחושבת נהדר 📚`, 'wordProblems'); }
    r++;
    const q = makeWordProblem();
    panel.innerHTML = '';
    panel.append(progressDots(R, r - 1));
    // story with the clue words highlighted
    const html = richText(q.text).replace(new RegExp(q.clue.split(' ... ').map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g'), x => `<mark class="clue">${x}</mark>`);
    const story = h('div', { class: 'story-box' }, h('button', { class: 'say-btn', onclick: () => Speech.say(q.text) }, '🔊'), h('span', { html }));
    panel.append(story);
    const show = q.nums.length === 2 && q.ops[0] !== '×' && q.ops[0] !== '÷' && Math.max(...q.nums) <= 12;
    if (show) panel.append(h('div', { class: 'objects' }, objectsGroup(q.nums[0], q.it.e), h('span', { class: 'big-op' }, '?'), objectsGroup(q.nums[1], q.it.e)));
    Speech.say(q.text);
    const step = h('div'); panel.append(step);
    // step 1: which exercise matches the story?
    const right = q.nums.map((n, i) => n + (q.ops[i] ? ' ' + opSym(q.ops[i]) + ' ' : '')).join('');
    const wrongs = new Set();
    const altOps = ['+', '-', '×', '÷'].filter(o => Store.get().settings.ops.includes(o) || o === '+' || o === '-');
    for (const o of altOps) {
      const alt = q.nums.length === 2 ? `${q.nums[0]} ${opSym(o)} ${q.nums[1]}` : `${q.nums[0]} ${opSym(q.ops[0] === '+' ? '-' : '+')} ${q.nums[1]} ${opSym(q.ops[1] === '+' ? '-' : '+')} ${q.nums[2]}`;
      if (alt !== right && !(o === '-' && q.nums[1] > q.nums[0]) && !(o === '÷' && q.nums[0] % q.nums[1])) wrongs.add(alt);
    }
    const options = shuffle([right, ...[...wrongs].slice(0, 2)]);
    step.append(h('div', { class: 'lesson-q' }, '1️⃣ איזה תרגיל מתאים לסיפור?'));
    let firstTry = true;
    const r1 = choiceRow(options, right, ok => {
      if (!ok) firstTry = false;
      m.say(`נכון! המילים "${q.clue.replace(' ... ', ', ')}" רומזות לנו מה לעשות 🔍`);
      setTimeout(() => solve(), 900);
    }, m);
    r1.classList.add('wp-choices');
    step.append(r1);
    const hint = h('button', { class: 'btn small yellow' }, '💡 רמז');
    hint.onclick = () => { hint.remove(); story.querySelectorAll('.clue').forEach(c => c.classList.add('pulse')); m.say(`שימי לב למילה המודגשת: "${q.clue}". ${q.ops[0] === '+' ? 'כשמשהו מתווסף, מחברים.' : q.ops[0] === '-' ? 'כשמשהו הולך או משווים, מחסרים.' : q.ops[0] === '×' ? 'כמה קבוצות שוות: כופלים.' : 'חלוקה בשווה: מחלקים.'}`); };
    step.append(h('div', { class: 'btn-row' }, hint));
    function solve() {
      step.innerHTML = '';
      step.append(h('div', { class: 'lesson-q' }, '2️⃣ ועכשיו פתרי:'), eqLine(`${right} = <span class="q">?</span>`));
      step.append(choiceRow(choicesFor(q.ans, 4, 0), q.ans, ok => {
        if (ok && firstTry) { good++; Store.addStars(2); } else Store.addStars(1);
        m.say(`נכון! ${right} = ${q.ans} ${q.it.e}`);
        step.append(h('div', { class: 'btn-row' }, h('button', { class: 'btn green big', onclick: next }, r >= R ? '🏁 סיום' : 'סיפור הבא 📖')));
      }, m));
    }
  }
  next();
};
