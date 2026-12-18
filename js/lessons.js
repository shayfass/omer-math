'use strict';
/* ===== Interactive lessons ("Numi's school"): each teaches one solving strategy ===== */

class Abort extends Error {}

function makeLessonUI(root) {
  const m = mascot('');
  const stage = h('div', { class: 'lesson-stage' });
  const actions = h('div', { class: 'lesson-actions' });
  root.append(m.el, h('div', { class: 'panel' }, stage, actions));
  const L = {
    alive: true, stage, actions, m,
    check() { if (!L.alive) throw new Abort(); },
    async say(text, pause = 0) { L.check(); m.say(text); if (pause) await sleep(pause); L.check(); },
    btn(label, cls = 'green') {
      L.check();
      return new Promise(res => {
        actions.innerHTML = '';
        actions.append(h('button', { class: 'btn big ' + cls, onclick: () => { Sound.click(); actions.innerHTML = ''; res(); } }, label));
      });
    },
    /* Ask a question with answer choices; resolves only when answered correctly */
    choose(question, answer, options) {
      L.check();
      const opts = options || choicesFor(answer, 3, 0);
      return new Promise(res => {
        actions.innerHTML = '';
        if (question) actions.append(h('div', { class: 'lesson-q', html: richText(question) }));
        const row = h('div', { class: 'choices' });
        let tries = 0;
        for (const o of opts) {
          const b = h('button', { class: 'choice' }, o);
          b.onclick = () => {
            if (o === answer) {
              b.classList.add('right'); Sound.correct(); m.happy();
              Speech.say(pick(['נכון!', 'יפה!', 'כל הכבוד!', 'מצוין!']));
              setTimeout(() => { actions.innerHTML = ''; res(tries); }, 650);
            } else {
              tries++; b.classList.add('wrong'); Sound.wrong();
              m.say(pick(ENCOURAGE));
              setTimeout(() => b.classList.remove('wrong'), 500);
            }
          };
          row.append(b);
        }
        actions.append(row);
      });
    },
    clear() { L.check(); stage.innerHTML = ''; },
    eq(html) { const e = eqLine(html); stage.append(e); return e; },
    add(el) { stage.append(el); return el; }
  };
  return L;
}

const LESSONS = [
  {
    id: 'line', icon: '🐸', title: 'הצפרדע על ציר המספרים', sub: 'מחברים בקפיצות',
    async run(L) {
      await L.say(`היי ${kidName()}! תכירי את קופי הצפרדע 🐸. היא אוהבת לקפוץ על ציר המספרים — ככה היא מחברת!`);
      const nl = new NumberLine(L.stage, 0, 15); nl.setFrog(0);
      await L.btn('נעים להכיר, קופי! 👋');
      await L.say('התרגיל שלנו: 8 + 3. הסוד הראשון: מתחילים מהמספר הגדול. מה גדול יותר, 8 או 3?');
      await L.choose('מה גדול יותר?', 8, [3, 8]);
      await L.say('נכון! קופי קופצת ישר ל-8.');
      await nl.hopTo(8, false); nl.mark(8);
      await L.say('עכשיו קופצים 3 קפיצות קדימה. בכל לחיצה — קפיצה אחת. ספרי בקול!');
      for (let i = 1; i <= 3; i++) {
        await L.btn(`🐸 קפיצה ${i}`);
        await nl.hopTo(8 + i); Speech.say(numWords(8 + i));
      }
      await L.say('קופי נחתה על 11! אז 8 + 3 = 11 🎉');
      L.eq('8 + 3 = <span class="hl">11</span>');
      await L.btn('מגניב! עכשיו אני 💪');
      for (const [a, b] of [[6, 3], [2, 9]]) {
        L.clear();
        const big = Math.max(a, b), small = Math.min(a, b);
        const nl2 = new NumberLine(L.stage, 0, 15); nl2.setFrog(0);
        L.eq(`${a} + ${b} = <span class="q">?</span>`);
        await L.say(`עכשיו את! ${a} + ${b}. מאיפה קופי מתחילה?`);
        await L.choose('מאיפה מתחילים?', big, shuffle([a, b, 0]));
        if (a < b) await L.say(`נכון! גם כשהמספר הגדול בסוף — מתחילים ממנו. ככה צריך רק ${small} קפיצות במקום ${big}!`, 300);
        await nl2.hopTo(big, false); nl2.mark(big);
        for (let i = 1; i <= small; i++) {
          await L.btn(`🐸 קפיצה ${i} מתוך ${small}`, 'blue');
          await nl2.hopTo(big + i); Speech.say(numWords(big + i));
        }
        await L.say('איפה קופי נחתה?');
        await L.choose(`${a} + ${b} = ?`, a + b);
      }
    }
  },
  {
    id: 'friends10', icon: '🤝', title: 'החברים של 10', sub: 'זוגות שיוצרים 10',
    async run(L) {
      await L.say('לכל מספר יש חבר שאיתו הוא עושה 10 בדיוק! זה סוד-על בחשבון 🤫');
      const f = tenFrame(Array(7).fill('a'), { tap: true });
      L.add(h('div', { class: 'frames' }, f));
      await L.say('במסגרת יש 10 מקומות. יש בה 7 נקודות. לחצי על כל מקום ריק כדי למלא אותו!');
      await new Promise(res => {
        let filled = 0;
        f.cells.forEach((c, i) => c.addEventListener('click', () => {
          if (c.classList.contains('filled') || !L.alive) return;
          filled++; setCell(f, i, 'b'); c.firstChild.textContent = filled; Sound.pop(); Speech.say(numWords(filled));
          if (filled === 3) res();
        }));
      });
      L.check();
      await L.say('כמה נקודות הוספת?');
      await L.choose('כמה הוספנו?', 3, [2, 3, 4]);
      L.eq('7 + <span class="hl2">3</span> = 10');
      await L.say('7 ו-3 הם חברים של 10! 🤝 בואי נראה את כל החברים.');
      await L.btn('תראי לי! 🌈');
      L.clear();
      const pairs = h('div', { class: 'frames', style: { flexDirection: 'column', alignItems: 'center', gap: '6px' } });
      L.add(pairs);
      for (let i = 0; i <= 10; i++) {
        const cells = [...Array(i).fill('a'), ...Array(10 - i).fill('b')];
        pairs.append(h('div', { style: { display: 'flex', alignItems: 'center', gap: '12px' } },
          h('span', { class: 'math', style: { fontSize: '24px', width: '110px', textAlign: 'center' } }, `${i} + ${10 - i}`),
          tenFrame(cells)));
        Sound.click(); await sleep(260); L.check();
      }
      await L.say('ראית? כשאחד גדל — החבר שלו קטן. תמיד ביחד זה 10!');
      await L.btn('בואי נשחק! 🎈');
      L.clear();
      for (const n of shuffle([6, 8, 4, 9, 5]).slice(0, 4)) {
        L.clear();
        L.add(h('div', { class: 'frames' }, tenFrame(Array(n).fill('a'))));
        L.eq(`${n} + <span class="q">?</span> = 10`);
        await L.say(`מי החבר של ${n}?`);
        await L.choose('', 10 - n, choicesFor(10 - n, 3, 0, 10));
      }
    }
  },
  {
    id: 'make10', icon: '🔟', title: 'משלימים ל-10', sub: 'טריק לתרגילים מעל 10',
    async run(L) {
      await L.say('קשה לחשב 8 + 5? יש טריק! קודם ממלאים ל-10, כי עם 10 קל לחשב.');
      const big = 8, small = 5;
      const fA = tenFrame(Array(big).fill('a')), fB = tenFrame(Array(small).fill('b'));
      L.add(h('div', { class: 'frames' }, fA, fB));
      const eq = L.eq('8 + 5');
      await L.say('במסגרת הוורודה יש 8. כמה חסר כדי שתהיה מלאה (10)?');
      await L.choose('כמה חסר ל-10?', 2, [1, 2, 3]);
      await L.say('נכון! ניקח 2 נקודות כחולות ונעביר אותן.');
      await L.btn('✨ להעביר!', 'pink');
      for (let i = 0; i < 2; i++) {
        setCell(fB, small - 1 - i, ''); setCell(fA, big + i, 'b'); Sound.pop(); await sleep(400); L.check();
      }
      eq.innerHTML = '8 + <span class="hl2">2</span> + 3';
      await L.say('עכשיו המסגרת הוורודה מלאה — 10! כמה כחולות נשארו בחוץ?');
      await L.choose('כמה נשארו?', 3, [2, 3, 4]);
      eq.innerHTML = '<span class="hl">10</span> + 3 = <span class="q">?</span>';
      await L.say('וכמה זה 10 ועוד 3?');
      await L.choose('10 + 3 = ?', 13, [12, 13, 14]);
      eq.innerHTML = '8 + 5 = 10 + 3 = <span class="hl">13</span>';
      await L.say('וואו! 8 + 5 = 13. במקום לספור הרבה, השלמנו ל-10 🎉');
      await L.btn('עכשיו אני! 🌟');
      for (const [a, b] of [[9, 4], [7, 6]]) {
        L.clear();
        const need = 10 - a, rest = b - need;
        const A = tenFrame(Array(a).fill('a')), B = tenFrame(Array(b).fill('b'));
        L.add(h('div', { class: 'frames' }, A, B));
        const e = L.eq(`${a} + ${b} = <span class="q">?</span>`);
        await L.say(`${a} + ${b}. כמה חסר ל-${a} כדי להגיע ל-10?`);
        await L.choose('כמה חסר?', need, choicesFor(need, 3, 1, 9));
        for (let i = 0; i < need; i++) { setCell(B, b - 1 - i, ''); setCell(A, a + i, 'b'); Sound.pop(); await sleep(350); L.check(); }
        e.innerHTML = `${a} + <span class="hl2">${need}</span> + ${rest}`;
        await L.say('כמה נשארו בחוץ?');
        await L.choose('כמה נשארו?', rest, choicesFor(rest, 3, 0, 9));
        e.innerHTML = `10 + ${rest} = <span class="q">?</span>`;
        await L.say(`ו-10 ועוד ${rest}?`);
        await L.choose('', 10 + rest, choicesFor(10 + rest, 3, 10, 20));
      }
    }
  },
  {
    id: 'doubles', icon: '🦋', title: 'כפולות וכמעט-כפולות', sub: 'פרפרים עוזרים לחשב',
    async run(L) {
      await L.say('לפרפר יש שתי כנפיים זהות. כשמחברים מספר עם עצמו — זו כפולה!');
      for (const n of [2, 3, 5]) {
        L.clear(); L.add(butterfly(n, n)); L.eq(`${n} + ${n} = <span class="q">?</span>`);
        await L.say(`${n} בכנף אחת, ${n} בכנף השנייה. כמה ביחד?`);
        await L.choose('', n * 2, choicesFor(n * 2, 3, 0));
      }
      L.clear();
      L.eq('1+1=2 &nbsp; 2+2=4 &nbsp; 3+3=6 &nbsp; 4+4=8 &nbsp; 5+5=10');
      L.eq('6+6=12 &nbsp; 7+7=14 &nbsp; 8+8=16 &nbsp; 9+9=18');
      await L.say('כדאי לזכור את הכפולות בעל-פה — הן עוזרות המון! עכשיו הטריק הגדול...');
      await L.btn('איזה טריק? 🤩', 'pink');
      L.clear(); L.add(butterfly(6, 7, 6));
      const e = L.eq('6 + 7 = <span class="q">?</span>');
      await L.say('6 + 7. שימי לב: 7 זה בעצם 6 ועוד 1 (הנקודה הצהובה). אז כמה זה 6 + 6?');
      await L.choose('6 + 6 = ?', 12, [11, 12, 13]);
      e.innerHTML = '6 + 7 = <span class="hl">6 + 6</span> + <span class="hl2">1</span> = 12 + 1';
      await L.say('ועכשיו מוסיפים את ה-1 הצהוב!');
      await L.choose('12 + 1 = ?', 13, [12, 13, 14]);
      await L.say('זו כמעט-כפולה! 🦋 בואי ננסה עוד.');
      for (const [a, b] of [[5, 6], [8, 7]]) {
        const m = Math.min(a, b);
        L.clear(); L.add(butterfly(m, m + 1, m)); L.eq(`${a} + ${b} = <span class="q">?</span>`);
        await L.say(`${a} + ${b}. איזו כפולה עוזרת כאן?`);
        await L.choose('איזו כפולה?', `${m}+${m}`, shuffle([`${m}+${m}`, `${m + 2}+${m + 2}`, `${m - 1}+${m - 1}`]));
        await L.say(`נכון! ${m} + ${m} = ${m * 2}, ועוד 1 זה...`);
        await L.choose('', a + b, choicesFor(a + b, 3, 0));
      }
    }
  },
  {
    id: 'tens', icon: '🧱', title: 'עשרות ואחדות', sub: 'מספרים גדולים בקלות',
    async run(L) {
      await L.say('מספרים גדולים בנויים ממקלות של 10 (עשרות) ומקוביות (אחדות). תראי את 23:');
      L.add(h('div', { class: 'blocks' }, baseTen(23)));
      await L.say('2 מקלות של 10 ועוד 3 קוביות. כמה מקלות יש ב-23?');
      await L.choose('כמה עשרות?', 2, [2, 3, 5]);
      await L.btn('ועכשיו לחבר! ➕');
      L.clear();
      L.add(h('div', { class: 'blocks' }, baseTen(23), h('span', { class: 'big-op' }, '+'), baseTen(14)));
      const e = L.eq('23 + 14 = <span class="q">?</span>');
      await L.say('23 + 14. קודם מחברים את המקלות: 2 מקלות ועוד מקל 1. כמה מקלות?');
      await L.choose('כמה מקלות?', 3, [2, 3, 4]);
      await L.say('3 מקלות של 10 = 30. עכשיו הקוביות: 3 ועוד 4?');
      await L.choose('3 + 4 = ?', 7, [6, 7, 8]);
      e.innerHTML = '23 + 14 = <span class="hl2">30</span> + <span class="hl">7</span> = <span class="q">?</span>';
      await L.say('30 ועוד 7 זה...');
      await L.choose('', 37, [37, 307, 34]);
      await L.say('מעולה! עשרות עם עשרות, אחדות עם אחדות 🧱');
      for (const [a, b] of [[32, 25], [41, 16]]) {
        L.clear();
        L.add(h('div', { class: 'blocks' }, baseTen(a), h('span', { class: 'big-op' }, '+'), baseTen(b)));
        const q = L.eq(`${a} + ${b} = <span class="q">?</span>`);
        const t = Math.floor(a / 10) * 10 + Math.floor(b / 10) * 10, o = a % 10 + b % 10;
        await L.say('כמה העשרות ביחד?');
        await L.choose('עשרות:', t, choicesFor(t, 3, 0).map(x => x));
        await L.say('וכמה האחדות ביחד?');
        await L.choose('אחדות:', o, choicesFor(o, 3, 0, 9));
        q.innerHTML = `${a} + ${b} = ${t} + ${o} = <span class="q">?</span>`;
        await L.choose('', t + o, choicesFor(t + o, 3, 0));
      }
    }
  },
  {
    id: 'subtract', icon: '🪜', title: 'שתי דרכים לחסר', sub: 'אחורה או קדימה',
    async run(L) {
      await L.say('בחיסור יש שתי דרכים. דרך 1: קופי קופצת אחורה! 11 − 3:');
      let nl = new NumberLine(L.stage, 0, 15); nl.setFrog(11); nl.mark(11);
      L.eq('11 − 3 = <span class="q">?</span>');
      for (let i = 1; i <= 3; i++) { await L.btn(`🐸 אחורה ${i}`, 'blue'); await nl.hopTo(11 - i); Speech.say(numWords(11 - i)); }
      await L.choose('11 − 3 = ?', 8, [7, 8, 9]);
      await L.say('ועכשיו דרך 2, הסודית: 12 − 9. לקפוץ 9 אחורה זה הרבה! 😵');
      await L.btn('מה עושים? 🤔', 'pink');
      L.clear();
      nl = new NumberLine(L.stage, 0, 15); nl.setFrog(9); nl.mark(9); nl.mark(12, 'good');
      L.eq('9 + <span class="q">?</span> = 12');
      await L.say('כשהמספרים קרובים — סופרים כמה חסר מ-9 עד 12! קופי מתחילה ב-9.');
      for (let i = 1; i <= 3; i++) { await L.btn(`🐸 קדימה ${i}`); await nl.hopTo(9 + i, String(i)); Speech.say(numWords(i)); }
      await L.say('כמה קפיצות קפצנו מ-9 עד 12?');
      await L.choose('', 3, [2, 3, 4]);
      L.eq('12 − 9 = <span class="hl">3</span>');
      await L.say('אז 12 − 9 = 3! רק 3 קפיצות במקום 9 🤩');
      await L.btn('בואי ננסה! 💪');
      for (const [a, b, way] of [[10, 4, 'back'], [13, 11, 'up']]) {
        L.clear();
        const n2 = new NumberLine(L.stage, 0, 15);
        L.eq(`${a} − ${b} = <span class="q">?</span>`);
        await L.say(`${a} − ${b}. איזו דרך קלה יותר כאן?`);
        await L.choose('', way === 'back' ? 'אחורה' : 'קדימה', ['אחורה', 'קדימה']);
        if (way === 'back') {
          n2.setFrog(a); n2.mark(a);
          for (let i = 1; i <= b; i++) { await L.btn(`🐸 אחורה ${i}/${b}`, 'blue'); await n2.hopTo(a - i); }
        } else {
          n2.setFrog(b); n2.mark(b); n2.mark(a, 'good');
          for (let i = 1; i <= a - b; i++) { await L.btn(`🐸 קדימה ${i}`); await n2.hopTo(b + i, String(i)); }
        }
        await L.choose(`${a} − ${b} = ?`, a - b, choicesFor(a - b, 3, 0));
      }
    }
  },
  {
    id: 'thru10', icon: '🎯', title: 'חיסור דרך 10', sub: 'עוצרים בתחנת 10',
    async run(L) {
      await L.say('13 − 5. טריק: עוצרים קודם ב-10! מ-13 עד 10 כמה מורידים?');
      const fr = framesFor([[13, 'a']]); L.add(fr);
      const e = L.eq('13 − 5 = <span class="q">?</span>');
      await L.choose('13 → 10: כמה מורידים?', 3, [2, 3, 4]);
      for (let i = 12; i >= 10; i--) { fr.dots[i].classList.add('gone'); Sound.pop(); await sleep(350); L.check(); }
      e.innerHTML = '13 − <span class="hl">3</span> = 10';
      await L.say('הגענו ל-10! אבל היינו צריכים להוריד 5. הורדנו 3. כמה עוד צריך להוריד?');
      await L.choose('5 = 3 + ?', 2, [1, 2, 3]);
      for (let i = 9; i >= 8; i--) { fr.dots[i].classList.add('gone'); Sound.pop(); await sleep(350); L.check(); }
      e.innerHTML = '13 − <span class="hl">3</span> − <span class="hl2">2</span> = <span class="q">?</span>';
      await L.say('ו-10 פחות 2?');
      await L.choose('10 − 2 = ?', 8, [7, 8, 9]);
      e.innerHTML = '13 − 5 = <span class="hl">8</span>';
      await L.say('מושלם! 13 − 5 = 8. תחנת 10 עזרה לנו 🚉');
      for (const [a, b] of [[12, 4], [15, 7]]) {
        L.clear();
        const f2 = framesFor([[a, 'a']]); L.add(f2);
        const q = L.eq(`${a} − ${b} = <span class="q">?</span>`);
        const first = a - 10, second = b - first;
        await L.say(`${a} − ${b}. כמה מורידים כדי להגיע ל-10?`);
        await L.choose('', first, choicesFor(first, 3, 1, 9));
        for (let i = a - 1; i >= 10; i--) { f2.dots[i].classList.add('gone'); await sleep(250); L.check(); }
        await L.say(`ועוד כמה נשאר להוריד מתוך ${b}?`);
        await L.choose('', second, choicesFor(second, 3, 1, 9));
        for (let i = 9; i >= 10 - second; i--) { f2.dots[i].classList.add('gone'); await sleep(250); L.check(); }
        q.innerHTML = `10 − ${second} = <span class="q">?</span>`;
        await L.choose('', a - b, choicesFor(a - b, 3, 0));
      }
    }
  }
];

Screens.lessons = root => {
  root.append(topbar(`בית הספר של ${HN()} 🎓`));
  const st = Store.get();
  const visible = LESSONS.filter(l => !l.show || l.show());
  const done = visible.filter(l => st.lessons[l.id]).length;
  root.append(mascot(done === 0
    ? 'כאן לומדים דרכים חכמות לפתור תרגילים. כל שיעור הוא הרפתקה קטנה! בחרי שיעור 👇'
    : `סיימת ${done} שיעורים מתוך ${visible.length}! אפשר לחזור על שיעור כמה פעמים שרוצים 💜`).el);
  const grid = h('div', { class: 'grid' });
  const colors = ['c-green', 'c-yellow', 'c-pink', 'c-blue', 'c-orange', 'c-purple', 'c-pink'];
  LESSONS.filter(l => !l.show || l.show()).forEach((l, i) => {
    grid.append(h('button', { class: 'card ' + colors[i % colors.length], onclick: () => App.go('lesson', l.id) },
      st.lessons[l.id] ? h('span', { class: 'badge' }, '✓ למדתי') : null,
      h('div', { class: 'emoji' }, l.icon), h('div', { class: 'title' }, l.title), h('div', { class: 'sub' }, l.sub)));
  });
  root.append(grid);
};

Screens.lesson = (root, id) => {
  const lesson = LESSONS.find(l => l.id === id);
  root.append(topbar(lesson.icon + ' ' + lesson.title, { back: 'lessons' }));
  const L = makeLessonUI(root);
  App.cleanup = () => { L.alive = false; };
  (async () => {
    try {
      await lesson.run(L);
      L.check();
      const st = Store.get(); const first = !st.lessons[id];
      st.lessons[id] = (st.lessons[id] || 0) + 1; Store.save();
      Daily.bump('lesson');
      const nDone = Object.keys(st.lessons).length;
      if (nDone >= 5) Cert.award('lessons5');
      if (LESSONS.filter(l => !l.show || l.show()).every(l => st.lessons[l.id])) Cert.award('lessonsAll');
      L.clear(); FX.confetti(); Sound.win(); L.m.happy();
      L.add(h('div', { class: 'celebrate' }, h('div', { class: 'big' }, '🎓'), h('h2', {}, 'סיימת את השיעור!'),
        h('p', { class: 'muted' }, first ? 'קיבלת 3 כוכבים ⭐⭐⭐' : 'חזרת על השיעור — קיבלת כוכב ⭐')));
      Store.addStars(first ? 3 : 1, L.stage);
      await L.say(`כל הכבוד ${kidName()}! עכשיו את יודעת דרך חדשה לפתור. נסי אותה באימון החכם!`);
      L.actions.append(h('div', { class: 'btn-row' },
        h('button', { class: 'btn green', onclick: () => App.go('practiceMenu') }, '🎯 לאימון'),
        h('button', { class: 'btn white', onclick: () => App.go('lessons') }, '📚 עוד שיעורים')));
    } catch (e) { if (!(e instanceof Abort)) console.error(e); }
  })();
};

/* ===== More lessons: big numbers, missing numbers, multiplication, division ===== */
LESSONS.push(
  {
    id: 'jump10', icon: '🦘', title: 'קפיצות של 10', sub: 'חיבור וחיסור עד 100',
    async run(L) {
      await L.say('בואי נלמד לחבר מספרים גדולים! הקנגורו קופץ קפיצות של 10. מה זה 34 + 10?');
      L.add(h('div', { class: 'blocks' }, baseTen(34), h('span', { class: 'big-op' }, '+'), baseTen(10)));
      await L.choose('34 + 10 = ?', 44, [35, 44, 54]);
      await L.say('נכון! כשמוסיפים 10, רק ספרת העשרות גדלה ב-1: 34 הופך ל-44. ועכשיו 47 + 25:');
      await L.btn('🦘 יאללה!');
      L.clear();
      const chain = L.add(h('div', { class: 'step-chain' }, h('span', { class: 'st' }, 47)));
      L.eq('47 + 25 = 47 + <span class="hl2">10</span> + <span class="hl2">10</span> + <span class="hl">5</span>');
      await L.say('מפרקים את 25 לשתי קפיצות של 10 ועוד 5. קפיצה ראשונה: 47 + 10?');
      await L.choose('47 + 10 = ?', 57, [48, 57, 67]);
      chain.append(' +10 → ', h('span', { class: 'st' }, 57)); Sound.hop();
      await L.say('עוד קפיצה של 10: 57 + 10?');
      await L.choose('57 + 10 = ?', 67, [58, 67, 77]);
      chain.append(' +10 → ', h('span', { class: 'st' }, 67)); Sound.hop();
      await L.say('ועכשיו עוד 5: 67 + 5? רמז: 67 + 3 זה 70, ועוד 2...');
      await L.choose('67 + 5 = ?', 72, [71, 72, 62]);
      chain.append(' +5 → ', h('span', { class: 'st' }, 72)); Sound.magic();
      await L.say('מושלם! 47 + 25 = 72 🦘 ובחיסור קופצים אחורה באותה דרך!');
      for (const [a, op, b] of [[36, '+', 22], [85, '-', 32], [63, '-', 18]]) {
        L.clear();
        const t = Math.floor(b / 10), o = b % 10, s = op === '+' ? 1 : -1;
        const ch = L.add(h('div', { class: 'step-chain' }, h('span', { class: 'st' }, a)));
        L.eq(`${a} ${opSym(op)} ${b} = <span class="q">?</span>`);
        let cur = a;
        await L.say(`${a} ${opSym(op)} ${b}. מפרקים: ${t} קפיצות של 10 ועוד ${o}.`);
        for (let i = 0; i < t; i++) {
          await L.choose(`${cur} ${opSym(op)} 10 = ?`, cur + s * 10, choicesFor(cur + s * 10, 3, 0));
          cur += s * 10; ch.append(` ${opSym(op)}10 → `, h('span', { class: 'st' }, cur)); Sound.hop();
        }
        await L.choose(`${cur} ${opSym(op)} ${o} = ?`, cur + s * o, choicesFor(cur + s * o, 3, 0));
        ch.append(` ${opSym(op)}${o} → `, h('span', { class: 'st' }, cur + s * o));
      }
    }
  },
  {
    id: 'missing', icon: '🔍', title: 'המספר המסתתר', sub: 'חושבים הפוך',
    async run(L) {
      await L.say('לפעמים מספר מתחבא בתרגיל! 7 + ? = 10. איזה מספר מסתתר?');
      const f = tenFrame(Array(7).fill('a'));
      L.add(h('div', { class: 'frames' }, f));
      const e = L.eq('7 + <span class="q">?</span> = 10');
      await L.choose('', 3, [2, 3, 4]);
      for (let i = 7; i < 10; i++) { setCell(f, i, 'b'); Sound.pop(); await sleep(250); L.check(); }
      e.innerHTML = '7 + <span class="hl2">3</span> = 10';
      await L.say('הטריק: חושבים הפוך! 8 + ? = 13 זה כמו לשאול: כמה חסר מ-8 עד 13? או: 13 − 8.');
      L.clear();
      const nl = new NumberLine(L.stage, 0, 15); nl.setFrog(8); nl.mark(8); nl.mark(13, 'good');
      L.eq('8 + <span class="q">?</span> = 13');
      for (let i = 1; i <= 5; i++) { await L.btn(`🐸 קפיצה ${i}`); await nl.hopTo(8 + i, String(i)); }
      await L.choose('כמה קפיצות?', 5, [4, 5, 6]);
      await L.say('ובחיסור: ? − 4 = 6. איזה מספר, אם נוריד ממנו 4, יישאר 6? חושבים הפוך: 6 + 4!');
      L.clear(); L.eq('<span class="q">?</span> − 4 = 6');
      await L.choose('6 + 4 = ?', 10, [2, 10, 9]);
      for (const p of [{ nums: [9, 6], ops: ['+'], miss: 1 }, { nums: [14, 5], ops: ['-'], miss: 0 }, { nums: [12, 4], ops: ['-'], miss: 1 }]) {
        L.clear();
        L.add(probEl(p, h('span', { class: 'answer-box' }, '?')));
        await L.say('מה מסתתר כאן? חשבי הפוך 🔍');
        await L.choose('', probAnswer(p), choicesFor(probAnswer(p), 3, 0));
      }
    }
  },
  {
    id: 'multiply', icon: '✖️', title: 'כפל זה קבוצות', sub: 'קבוצות שוות', show: () => Store.get().settings.ops.includes('×'),
    async run(L) {
      await L.say('כפל זה דרך מהירה לחבר קבוצות שוות! יש 3 צלחות, ובכל צלחת 2 עוגיות 🍪');
      L.add(h('div', { class: 'groups' }, ...[1, 2, 3].map(() => h('div', { class: 'group' }, '🍪🍪'))));
      const e = L.eq('2 + 2 + 2 = <span class="q">?</span>');
      await L.choose('כמה עוגיות?', 6, [5, 6, 8]);
      e.innerHTML = '2 + 2 + 2 = 3 × 2 = <span class="hl">6</span>';
      await L.say('3 קבוצות של 2 כותבים 3 × 2, וקוראים "שלוש כפול שתיים". שווה 6!');
      await L.btn('עוד! 🌟');
      for (const [a, b] of [[4, 2], [2, 5], [3, 3]]) {
        L.clear();
        L.add(h('div', { class: 'groups' }, ...Array.from({ length: a }, () => h('div', { class: 'group' }, '⭐'.repeat(b)))));
        L.eq(`${a} × ${b} = <span class="q">?</span>`);
        await L.say(`${a} קבוצות, בכל אחת ${b} כוכבים. כמה ביחד?`);
        await L.choose('', a * b, choicesFor(a * b, 3, 1));
      }
      await L.say('טריק: אפשר לספור בקפיצות! 5, 10, 15, 20... ככה סופרים 4 × 5.');
      L.clear(); L.add(h('div', { class: 'step-chain' }, '5 → 10 → 15 → ', h('span', { class: 'st' }, '?')));
      await L.choose('4 × 5 = ?', 20, [18, 20, 25]);
    }
  },
  {
    id: 'divide', icon: '➗', title: 'חילוק זה לחלק בשווה', sub: 'כל אחד מקבל אותו דבר', show: () => Store.get().settings.ops.includes('÷'),
    async run(L) {
      await L.say('יש 6 תותים ו-2 חברות. מחלקים בשווה, כל אחת מקבלת אותו מספר. לחצי לחלק!');
      const plates = [h('div', { class: 'group' }), h('div', { class: 'group' })];
      const left = L.add(h('div', { class: 'big-num' }, '🍓 × 6'));
      L.add(h('div', { class: 'groups' }, ...plates));
      for (let r = 1; r <= 3; r++) { await L.btn(`🍽️ סיבוב ${r}`, 'orange'); plates.forEach(p => p.append('🍓')); Sound.pop(); left.textContent = r < 3 ? `🍓 × ${6 - r * 2}` : '✔'; }
      L.eq('6 ÷ 2 = <span class="q">?</span>');
      await L.choose('כמה לכל אחת?', 3, [2, 3, 4]);
      await L.say('6 ÷ 2 = 3. קוראים "שש חלקי שתיים". חילוק הוא כפל הפוך: 2 × 3 = 6!');
      for (const [a, b] of [[8, 2], [9, 3], [10, 5]]) {
        L.clear();
        L.add(h('div', { class: 'big-num' }, '🍬'.repeat(a)));
        L.eq(`${a} ÷ ${b} = <span class="q">?</span>`);
        await L.say(`${a} סוכריות ל-${b} ילדים. כמה כל אחד מקבל? רמז: ${b} כפול כמה זה ${a}?`);
        await L.choose('', a / b, choicesFor(a / b, 3, 1));
      }
    }
  }
);
