'use strict';
/* ===== Creative lab: many ways to make a number, story maker, drawing pad ===== */

Screens.creative = root => {
  root.append(topbar('המעבדה היצירתית 🎨'));
  root.append(mascot('במעבדה אין תשובה אחת נכונה — יש המון! כאן את הממציאה 💡').el);
  const g = h('div', { class: 'grid' });
  const card = (scr, emoji, title, sub, cls) => h('button', { class: 'card ' + cls, onclick: () => App.go(scr) },
    h('div', { class: 'emoji' }, emoji), h('div', { class: 'title' }, title), h('div', { class: 'sub' }, sub));
  g.append(
    card('ways', '🌸', 'כמה דרכים יש?', 'בונים מספר בהרבה דרכים ומגדלים גינה', 'c-pink'),
    card('story', '📖', 'ממציאה סיפור', 'סיפור חשבון משלך', 'c-yellow'),
    card('draw', '🖍️', 'ציירי איך פתרת', 'דף ציור לתרגילים', 'c-blue'));
  root.append(g);
};

/* ---------- Many ways to make a number ---------- */
Screens.ways = (root, target) => {
  const st = Store.get();
  target = target || pick([6, 7, 8, 9, 10, 12]);
  root.append(topbar('כמה דרכים יש? 🌸', { back: 'creative' }));
  const m = mascot(`בואי נמצא כמה שיותר דרכים להגיע ל-${target}! אפשר חיבור, חיסור, ואפילו שלושה מספרים. כל דרך חדשה = פרח בגינה 🌷`);
  root.append(m.el);
  const tRow = h('div', { class: 'btn-row' });
  [5, 7, 10, 12, 15, 20].forEach(t => tRow.append(h('button', { class: 'btn small ' + (t === target ? 'pink' : 'white'), onclick: () => App.go('ways', t) }, t)));
  tRow.append(h('button', { class: 'btn small yellow', onclick: () => App.go('ways', rand(4, 20)) }, '🎲'));
  root.append(tRow);

  const found = st.ways[target] || (st.ways[target] = []);
  const panel = h('div', { class: 'panel' });
  root.append(panel);
  panel.append(h('div', { class: 'magic-box' }, h('span', {}, target)));

  let tokens = []; // numbers and ops alternating
  const expr = h('div', { class: 'expr' });
  const render = () => {
    expr.innerHTML = '';
    if (!tokens.length) expr.append(h('span', { class: 'ph' }, 'בחרי מספרים וסימנים 👇'));
    tokens.forEach(t => expr.append(h('span', { style: { color: typeof t === 'string' ? 'var(--pink)' : 'var(--ink)' } }, typeof t === 'string' ? opSym(t) : t)));
    if (tokens.length) expr.append(h('span', { style: { color: 'var(--ink-soft)' } }, '= ?'));
  };
  render();
  panel.append(expr);

  const tiles = h('div', { class: 'tiles' });
  const top = Math.max(20, target + 5);
  for (let n = 0; n <= top; n++) tiles.append(h('button', { class: 'tile', onclick: () => addNum(n) }, n));
  tiles.append(h('button', { class: 'tile op', onclick: () => addOp('+') }, '+'));
  tiles.append(h('button', { class: 'tile op', onclick: () => addOp('-') }, '−'));
  panel.append(tiles);

  const garden = h('div', { class: 'garden' });
  const counter = h('h2', {}, '');
  const flowers = ['🌸', '🌷', '🌻', '🌼', '🌺', '💐', '🪻', '🌹'];
  const drawGarden = () => {
    garden.innerHTML = '';
    counter.textContent = `הגינה שלי: ${found.length} דרכים ל-${target}`;
    if (!found.length) garden.append(h('span', { class: 'muted' }, 'עוד אין פרחים... בואי נשתול את הראשון!'));
    found.forEach((f, i) => garden.append(h('div', { class: 'flower' }, h('span', { class: 'f' }, flowers[i % flowers.length]), h('span', { class: 'lbl' }, f))));
  };

  panel.append(h('div', { class: 'btn-row' },
    h('button', { class: 'btn white', onclick: () => { tokens.pop(); render(); } }, '⌫ מחיקה'),
    h('button', { class: 'btn green big', onclick: check }, '✔ בדיקה'),
    h('button', { class: 'btn yellow', onclick: hint }, '💡 רעיון')));
  root.append(h('div', { class: 'panel' }, counter, garden));
  drawGarden();

  function addNum(n) {
    Sound.click();
    const last = tokens[tokens.length - 1];
    if (typeof last === 'number') return FX.toast('צריך סימן + או − בין המספרים');
    if (tokens.filter(t => typeof t === 'number').length >= 3) return FX.toast('עד שלושה מספרים 🙂');
    tokens.push(n); render();
  }
  function addOp(op) {
    Sound.click();
    const last = tokens[tokens.length - 1];
    if (typeof last !== 'number') return FX.toast('קודם בוחרים מספר');
    if (tokens.filter(t => typeof t === 'number').length >= 3) return FX.toast('עד שלושה מספרים 🙂');
    tokens.push(op); render();
  }
  function check() {
    if (tokens.length < 3 || typeof tokens[tokens.length - 1] !== 'number') { m.say('צריך לפחות שני מספרים וסימן ביניהם, למשל 4 + 6'); return; }
    let val = tokens[0], neg = false;
    for (let i = 1; i < tokens.length; i += 2) { val = calc(val, tokens[i], tokens[i + 1]); if (val < 0) neg = true; }
    const str = tokens.map(t => typeof t === 'string' ? opSym(t) : t).join(' ');
    if (neg) { Sound.wrong(); m.say('אופס, באמצע יצא מספר קטן מאפס. נסי לשנות את הסדר 🔄'); return; }
    if (val !== target) {
      Sound.wrong(); expr.classList.add('shake'); setTimeout(() => expr.classList.remove('shake'), 400);
      m.say(`יצא ${val}, ולא ${target}. ${val > target ? 'קצת יותר מדי — נסי מספר קטן יותר' : 'חסר עוד קצת — נסי מספר גדול יותר'} 🤏`);
      return;
    }
    if (found.includes(str)) { m.say('את הדרך הזאת כבר מצאת! נסי משהו חדש 🌱'); Sound.click(); return; }
    const nums = tokens.filter(t => typeof t === 'number');
    const hasMinus = tokens.includes('-');
    const reversed = nums.length === 2 && !hasMinus && found.includes(`${nums[1]} + ${nums[0]}`);
    found.push(str); Store.save();
    Sound.magic(); m.happy(); Store.addStars(1, expr);
    let msg = pick(['פרח חדש! 🌸', 'איזה רעיון יפה! 💡', 'עוד דרך! את ממציאה אמיתית 🧪']);
    if (reversed) msg = 'הפכת את הסדר — וזה עדיין נכון! זה נקרא חוק החילוף 🔄';
    else if (nums.length === 3) msg = 'שלושה מספרים! איזו יצירתיות! 🤩';
    else if (hasMinus && !found.slice(0, -1).some(f => f.includes('−'))) msg = 'וואו! גם בחיסור אפשר להגיע! 🚀';
    else if (nums.includes(0)) msg = 'עם אפס! אפס לא משנה כלום — חכם! 😄';
    if (found.length === 5 || found.length === 10 || found.length === 15) { msg += ` ${found.length} דרכים! קיבלת 3 כוכבים בונוס!`; Store.addStars(3); FX.confetti(); }
    m.say(msg);
    tokens = []; render(); drawGarden();
  }
  const HINTS = [
    () => `נסי חיבור של שני מספרים: ___ + ___ = ${target}`,
    () => `נסי להתחיל ממספר גדול מ-${target} ולהוריד: ___ − ___ = ${target}`,
    () => 'נסי שלושה מספרים! למשל ___ + ___ + ___',
    () => 'מצאת 3 + 4? נסי גם 4 + 3 — מה קורה כשהופכים?',
    () => `ומה עם אפס? ${target} + 0...`,
    () => 'אפשר גם לשלב: ___ + ___ − ___'
  ];
  let hi = 0;
  function hint() { Sound.click(); m.say('💡 ' + HINTS[hi++ % HINTS.length]()); }
};

/* ---------- Story maker ---------- */
const STORY_ITEMS = [
  { e: '🍎', n: 'תפוחים', gone: 'נאכלו' }, { e: '🧁', n: 'קאפקייקס', gone: 'נאכלו' },
  { e: '🐶', n: 'כלבלבים', gone: 'הלכו לישון' }, { e: '⭐', n: 'כוכבים', gone: 'נעלמו בשמיים' },
  { e: '🦋', n: 'פרפרים', gone: 'עפו' }, { e: '🎈', n: 'בלונים', gone: 'התפוצצו' },
  { e: '🍓', n: 'תותים', gone: 'נאכלו' }, { e: '🐠', n: 'דגים', gone: 'שחו משם' },
  { e: '🦄', n: 'חדי קרן', gone: 'דהרו לקשת' }, { e: '🍭', n: 'סוכריות', gone: 'נאכלו' }
];
const FRIENDS = ['סבתא', 'אמא', 'אבא', 'החברה הכי טובה', 'נומי הינשופה', 'הגננת', 'דודה'];

Screens.story = root => {
  root.append(topbar('ממציאה סיפור 📖', { back: 'creative' }));
  const m = mascot('בחרי דמויות ומספרים, ואני אעזור לך לכתוב סיפור חשבון. אפשר גם לשנות את המילים איך שבא לך! ✍️');
  root.append(m.el);
  const st = Store.get();
  let item = STORY_ITEMS[0], op = '+', a = 4, b = 3, friend = pick(FRIENDS), edited = false;
  const panel = h('div', { class: 'panel' });
  root.append(panel);

  const picker = h('div', { class: 'picker' });
  STORY_ITEMS.forEach(it => picker.append(h('button', { class: 'pick' + (it === item ? ' sel' : ''), onclick: e => {
    item = it; [...picker.children].forEach(c => c.classList.remove('sel')); e.currentTarget.classList.add('sel'); edited = false; update();
  } }, it.e)));
  const opSeg = h('div', { class: 'seg' });
  [['+', 'קיבלו עוד ➕'], ['-', 'חלק הלכו ➖']].forEach(([o, l]) => opSeg.append(h('button', { class: o === op ? 'on' : '', onclick: e => {
    op = o; [...opSeg.children].forEach(c => c.classList.remove('on')); e.currentTarget.classList.add('on'); if (op === '-' && b > a) b = a; edited = false; update();
  } }, l)));
  const stepper = (get, set, min, max) => {
    const v = h('b', {}, get());
    const el = h('div', { class: 'stepper' },
      h('button', { onclick: () => { set(Math.max(min(), get() - 1)); v.textContent = get(); edited = false; update(); } }, '−'), v,
      h('button', { onclick: () => { set(Math.min(max(), get() + 1)); v.textContent = get(); edited = false; update(); } }, '+'));
    el.refresh = () => v.textContent = get();
    return el;
  };
  const sa = stepper(() => a, x => { a = x; if (op === '-' && b > a) { b = a; sb.refresh(); } }, () => 1, () => 10);
  const sb = stepper(() => b, x => { b = x; }, () => 1, () => (op === '-' ? a : 10));
  const scene = h('div', { class: 'objects' });
  const text = h('textarea', { class: 'story-text', rows: 4, oninput: () => { edited = true; } });

  panel.append(
    h('h2', {}, '1. במה הסיפור? '), picker,
    h('h2', { style: { marginTop: '14px' } }, '2. מה קורה?'), h('div', { class: 'center' }, opSeg),
    h('div', { class: 'row', style: { justifyContent: 'center', gap: '18px' } },
      h('div', { class: 'row', style: { margin: 0, gap: '8px' } }, h('span', {}, 'בהתחלה:'), sa),
      h('div', { class: 'row', style: { margin: 0, gap: '8px' } }, h('span', { class: 'lbl-b' }, op === '+' ? 'ועוד:' : 'הלכו:'), sb)),
    scene,
    h('h2', {}, '3. הסיפור שלי ✍️'), text,
    h('div', { class: 'btn-row' },
      h('button', { class: 'btn white say-only', onclick: () => Speech.say(text.value) }, '🔊 הקריאי'),
      h('button', { class: 'btn yellow', onclick: () => { friend = pick(FRIENDS); edited = false; update(); } }, '🎲 סיפור אחר'),
      h('button', { class: 'btn green', onclick: solve }, '🧮 לפתור ולשמור')));
  const solveArea = h('div');
  panel.append(solveArea);
  const book = h('div');
  root.append(h('div', { class: 'panel' }, h('h2', {}, '📚 ספר הסיפורים שלי'), book));

  function storyText() {
    const nm = kidName();
    if (op === '+') return pick([
      `ל${nm} היו ${a} ${item.n}. ${friend} הביאה לה עוד ${b}. כמה ${item.n} יש ל${nm} עכשיו?`,
      `בגינה היו ${a} ${item.n}. הגיעו עוד ${b}. כמה ${item.n} יש בגינה עכשיו?`
    ]);
    return pick([
      `ל${nm} היו ${a} ${item.n}. ${b} ${item.n} ${item.gone}. כמה ${item.n} נשארו?`,
      `על השולחן היו ${a} ${item.n}. ${b} מהם ${item.gone}. כמה נשארו?`
    ]);
  }
  function update() {
    panel.querySelector('.lbl-b').textContent = op === '+' ? 'ועוד:' : 'הלכו:';
    sb.refresh();
    scene.innerHTML = '';
    const g1 = objectsGroup(a, item.e);
    if (op === '+') scene.append(g1, h('span', { class: 'big-op' }, '+'), objectsGroup(b, item.e));
    else { g1.items.slice(a - b).forEach(o => o.classList.add('crossed')); scene.append(g1); }
    if (!edited) text.value = storyText();
    solveArea.innerHTML = '';
  }
  function solve() {
    const ans = calc(a, op, b);
    solveArea.innerHTML = '';
    m.say('קראי את הסיפור שלך — כמה יוצא?');
    const r = h('div', { class: 'choices' });
    for (const o of choicesFor(ans, 3, 0)) {
      const c = h('button', { class: 'choice' }, o);
      c.onclick = () => {
        if (o !== ans) { c.classList.add('wrong'); Sound.wrong(); setTimeout(() => c.classList.remove('wrong'), 500); return; }
        c.classList.add('right'); Sound.correct(); m.happy();
        st.stories.unshift({ text: text.value, e: item.e, a, op, b, ans, d: Store.today() });
        st.stories = st.stories.slice(0, 30); Store.save();
        Store.addStars(2, c);
        m.say(`נכון! ${a} ${opSym(op)} ${b} = ${ans}. הסיפור נשמר בספר שלך 📚 ⭐⭐`);
        r.querySelectorAll('button').forEach(x => x.disabled = true);
        drawBook();
      };
      r.append(c);
    }
    solveArea.append(eqLine(`${a} ${opSym(op)} ${b} = <span class="q">?</span>`), r);
  }
  function drawBook() {
    book.innerHTML = '';
    if (!st.stories.length) { book.append(h('p', { class: 'muted' }, 'עוד אין סיפורים. הסיפור הראשון שלך יופיע כאן!')); return; }
    st.stories.forEach(sty => book.append(h('div', { class: 'story-card' },
      h('div', { class: 'scene' }, sty.op === '+' ? sty.e.repeat(sty.a) + ' + ' + sty.e.repeat(sty.b) : sty.e.repeat(sty.a - sty.b) + ' ' + '✖️'.repeat(sty.b)),
      h('p', { style: { fontSize: '19px', margin: '8px 0' } }, sty.text),
      h('div', { class: 'eqline', style: { fontSize: '22px', margin: 0 } }, `${sty.a} ${opSym(sty.op)} ${sty.b} = ${sty.ans}`))));
  }
  update(); drawBook();
};

/* ---------- Drawing pad: show how you solved it ---------- */
Screens.draw = root => {
  root.append(topbar('ציירי איך פתרת 🖍️', { back: 'creative' }));
  const st = Store.get();
  let p = Gen.next('mix', []);
  const m = mascot('ציירי איך את פותרת את התרגיל — נקודות, קפיצות, אצבעות, ציורים... כל דרך שלך היא דרך טובה! 🎨');
  root.append(m.el);
  const probEl = h('div', { class: 'eqline', style: { fontSize: '44px' } });
  const showP = () => { probEl.innerHTML = `${p[0]} ${opSym(p[1])} ${p[2]} = ?`; };
  showP();
  const canvas = h('canvas', { class: 'pad' });
  const wrap = h('div', { class: 'canvas-wrap' }, canvas);
  const colors = ['#2d2250', '#ff6fa8', '#42a5f5', '#2ec37f', '#ffc93c', '#ff9a3c', '#8e6cff'];
  let color = colors[1], size = 6, erasing = false;
  const pal = h('div', { class: 'palette' });
  colors.forEach(c => pal.append(h('button', { class: 'swatch' + (c === color ? ' sel' : ''), style: { background: c }, onclick: e => {
    color = c; erasing = false; [...pal.children].forEach(x => x.classList.remove('sel')); e.currentTarget.classList.add('sel');
  } })));
  pal.append(h('button', { class: 'btn small white', onclick: e => { erasing = true; [...pal.children].forEach(x => x.classList.remove('sel')); e.currentTarget.classList.add('sel'); } }, '🧽 מחק'));
  pal.append(h('button', { class: 'btn small white', onclick: () => { size = size === 6 ? 14 : 6; } }, '✏️ עובי'));
  const gallery = h('div', { class: 'gallery' });
  root.append(h('div', { class: 'panel' }, probEl, pal, wrap,
    h('div', { class: 'btn-row' },
      h('button', { class: 'btn white', onclick: clear }, '🗑️ דף חדש'),
      h('button', { class: 'btn yellow', onclick: () => { p = Gen.next('mix', []); showP(); clear(); } }, '🎲 תרגיל אחר'),
      h('button', { class: 'btn green', onclick: saveDrawing }, '💾 שמרי בגלריה'))),
    h('div', { class: 'panel' }, h('h2', {}, '🖼️ הגלריה שלי'), gallery));

  const ctx = canvas.getContext('2d');
  function fit() {
    const r = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, r.width, r.height);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  }
  function clear() { fit(); }
  requestAnimationFrame(fit);
  let drawing = false, lx = 0, ly = 0;
  const pos = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  canvas.addEventListener('pointerdown', e => { drawing = true; [lx, ly] = pos(e); canvas.setPointerCapture(e.pointerId); dot(lx, ly); });
  canvas.addEventListener('pointermove', e => {
    if (!drawing) return;
    const [x, y] = pos(e);
    ctx.strokeStyle = erasing ? '#fff' : color; ctx.lineWidth = erasing ? 28 : size;
    ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(x, y); ctx.stroke();
    lx = x; ly = y;
  });
  const stop = () => { drawing = false; };
  canvas.addEventListener('pointerup', stop); canvas.addEventListener('pointercancel', stop);
  function dot(x, y) { ctx.fillStyle = erasing ? '#fff' : color; ctx.beginPath(); ctx.arc(x, y, (erasing ? 28 : size) / 2, 0, Math.PI * 2); ctx.fill(); }

  function saveDrawing() {
    const small = document.createElement('canvas');
    const w = 360, hgt = Math.round(w * canvas.height / canvas.width);
    small.width = w; small.height = hgt + 50;
    const c2 = small.getContext('2d');
    c2.fillStyle = '#fff'; c2.fillRect(0, 0, w, hgt + 50);
    c2.fillStyle = '#2d2250'; c2.font = 'bold 30px Rubik, sans-serif'; c2.textAlign = 'center';
    c2.fillText(`${p[0]} ${opSym(p[1])} ${p[2]}`, w / 2, 36);
    c2.drawImage(canvas, 0, 50, w, hgt);
    st.drawings.unshift(small.toDataURL('image/jpeg', 0.6));
    st.drawings = st.drawings.slice(0, 8); Store.save();
    Store.addStars(2, wrap); Sound.magic(); m.happy();
    m.say('איזה ציור נהדר! שמרתי אותו בגלריה ⭐⭐');
    drawGallery();
  }
  function drawGallery() {
    gallery.innerHTML = '';
    if (!st.drawings.length) gallery.append(h('p', { class: 'muted' }, 'הציורים שתשמרי יופיעו כאן'));
    st.drawings.forEach(src => gallery.append(h('img', { src, alt: 'ציור' })));
  }
  drawGallery();
  window.addEventListener('resize', fit);
  App.cleanup = () => window.removeEventListener('resize', fit);
};
