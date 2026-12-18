'use strict';
/* ===== The helper's house: spend stars on accessories and room decorations ===== */

const SHOP = {
  hat: { label: '🎩 כובעים', items: [['🎀', 8], ['🌸', 8], ['🧢', 12], ['🎩', 18], ['🎓', 20], ['👑', 30], ['⛑️', 15], ['🪖', 15]] },
  face: { label: '👓 משקפיים', items: [['👓', 12], ['🕶️', 18], ['🥽', 15]] },
  neck: { label: '🧣 צוואר', items: [['🎗️', 8], ['🧣', 12], ['📿', 15], ['🏅', 25]] },
  hand: { label: '🪄 ביד', items: [['🎈', 8], ['🍭', 8], ['🌂', 12], ['🪄', 20], ['🌻', 10], ['🏆', 35]] },
  room: { label: '🏠 לבית', items: [['🪴', 8], ['🖼️', 10], ['🧸', 12], ['📚', 12], ['🛋️', 18], ['🛏️', 20], ['🐠', 22], ['🎹', 28], ['🪁', 10], ['🕰️', 15], ['🌈', 25], ['🎠', 40]] }
};
const ROOM_SPOTS = [
  [8, 60, 46], [80, 62, 46], [20, 18, 40], [70, 14, 40], [86, 34, 38], [4, 30, 40],
  [32, 70, 44], [60, 72, 44], [46, 10, 38], [14, 78, 40], [88, 80, 40], [50, 84, 36]
];

Screens.house = root => {
  root.append(topbar(`הבית של ${HN()} 🏡`));
  const st = Store.get();
  st.helper.acc = st.helper.acc || {};
  const m = mascot(`ברוכה הבאה לבית שלי! עם הכוכבים שלך אפשר לקנות לי בגדים ולקשט את הבית 🛍️`);
  root.append(m.el);
  const wallet = h('div', { class: 'wallet' });
  const room = h('div', { class: 'room' });
  root.append(h('div', { class: 'panel' }, wallet, room));
  const tabs = h('div', { class: 'seg', style: { flexWrap: 'wrap', justifyContent: 'center' } });
  const shelf = h('div', { class: 'shop' });
  root.append(h('div', { class: 'panel center' }, tabs, shelf));
  let tab = 'hat';
  Object.entries(SHOP).forEach(([k, s]) => tabs.append(h('button', { class: k === tab ? 'on' : '', onclick: e => {
    tab = k; [...tabs.children].forEach(c => c.classList.remove('on')); e.currentTarget.classList.add('on'); drawShelf(); Sound.click();
  } }, s.label)));

  function drawRoom() {
    wallet.textContent = `⭐ יש לך ${Wallet.coins()} כוכבים לקניות`;
    room.innerHTML = '';
    st.room.forEach((e, i) => { const [x, y, fs] = ROOM_SPOTS[i % ROOM_SPOTS.length]; room.append(h('span', { class: 'room-item', style: { left: x + '%', top: y + '%', fontSize: fs + 'px' } }, e)); });
    room.append(h('div', { class: 'room-owl', html: owlSVG(150) }));
  }
  function drawShelf() {
    shelf.innerHTML = '';
    SHOP[tab].items.forEach(([e, price]) => {
      const key = tab + ':' + e;
      const owned = st.owned.includes(key);
      const on = tab === 'room' ? st.room.includes(e) : st.helper.acc[tab] === e;
      const btn = h('button', { class: 'shop-item' + (on ? ' sel' : '') },
        h('div', { class: 'e' }, e),
        h('div', { class: 'p' }, owned ? (on ? (tab === 'room' ? 'בבית ✔' : G('לובש ✔', 'לובשת ✔')) : 'שלי') : `⭐ ${price}`));
      btn.onclick = () => {
        if (!owned) {
          if (!Wallet.spend(price)) { Sound.wrong(); m.say(`צריך עוד ${price - Wallet.coins()} כוכבים בשביל ${e}. אפשר להרוויח באימון ובמשחקים! 💪`); return; }
          st.owned.push(key); Sound.magic(); FX.confetti(40); m.happy();
          m.say(pick([`וואו, ${e} חדש! תודה ${kidName()}! 💜`, `איזה יופי! ${e} בדיוק מה שרציתי!`, `${e}! אני ${G('הכי מגניב', 'הכי מגניבה')} עכשיו 😎`]));
        }
        if (tab === 'room') {
          if (st.room.includes(e)) st.room = st.room.filter(x => x !== e); else st.room.push(e);
        } else {
          st.helper.acc[tab] = st.helper.acc[tab] === e && owned ? null : e;
        }
        Store.save(); Sound.pop(); drawRoom(); drawShelf();
        m.el.querySelector('div').innerHTML = owlSVG(96);
      };
      shelf.append(btn);
    });
  }
  drawRoom(); drawShelf();
};
