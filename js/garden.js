// Mia ĝardeno: dziecko urządza ogród rzeczami, których nazwy już zna.
// Z tacki przeciąga się (albo stuka) na trawę; upuszczenie na tackę zabiera.
// Pozycje zapisujemy we współrzędnych sceny, więc pasują do każdego ekranu.

import { speak, playTap, REWARD_VOICE, NARRATOR } from "./audio.js";
import { avatarFigure } from "./art.js";
import { objArt } from "./objArt.js";
import { mountScene, sceneToPx } from "./scenes.js";

const el = (id) => document.getElementById(id);
const MAX = 24;
const HORIZON = 505; // wyżej jest niebo: rzeczy unoszą się zamiast stać

// Rzeczy, które mają sens w ogrodzie (bez min, kolorów i pojęć).
const THINGS = new Set("🍎 🍌 🍐 🍞 🍰 🥛 🥤 🏠 🌳 🐦 🐤 🐰 🐿️ 🐸 🦋 🐭 🐘 🐻 🦊 🦜 🦉 🦀 🐉 🌸 🌻 🌱 ⭐ 🌙 ☀️ ☁️ 🌧️ ⚡ 🌈 🪁 🎈 ✈️ 👑 🔑 🗝️ ⚔️ 🛡️ 🗼 🏯 🔥 💧 ⛰️ 🧺 🪣 🚪 🪟 🎁 💰 🔭 🪶 🐚".split(" "));

export function openGarden(game, strings) {
  const box = el("garden-items");
  const tray = el("garden-tray");
  const items = game.save.garden;
  mountScene(el("garden-bg"), el("garden-front"), "gardeno");
  const W = () => box.clientWidth;
  const H = () => box.clientHeight;
  const art = (e) => objArt(e) ?? e;

  const toScene = (px, py) => {
    const o = sceneToPx(0, 0, W(), H());
    return { x: (px - o.x) / o.s, y: (py - o.y) / o.s };
  };

  const place = (node, it) => {
    const p = sceneToPx(it.x, it.y, W(), H());
    const sky = it.y < HORIZON;
    const k = sky ? 0.8 : 0.62 + 0.62 * Math.min(1, (it.y - HORIZON) / 340);
    const size = Math.max(44, 104 * p.s * k);
    node.classList.toggle("sky", sky);
    node.style.cssText = `left:${p.x}px;top:${p.y}px;width:${size}px;height:${size}px;z-index:${Math.round(it.y)}`;
  };

  const overTray = (y) => y > tray.getBoundingClientRect().top;

  // Wspólne przeciąganie: rzeczy z ogrodu i świeżo wyjętej z tacki.
  const drag = (node, it, e, isNew) => {
    const r0 = box.getBoundingClientRect();
    let moved = isNew;
    const x0 = e.clientX;
    const y0 = e.clientY;
    const move = (ev) => {
      if (!moved && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return;
      moved = true;
      node.classList.add("held");
      Object.assign(it, toScene(ev.clientX - r0.left, ev.clientY - r0.top));
      place(node, it);
      node.style.zIndex = 2000;
      tray.classList.toggle("hot", !isNew && overTray(ev.clientY));
    };
    const up = (ev) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      node.classList.remove("held");
      tray.classList.remove("hot");
      if (!moved) return speak(it.w, REWARD_VOICE);
      const gone = overTray(ev.clientY);
      const at = items.indexOf(it);
      if (gone) {
        if (at >= 0) items.splice(at, 1);
        node.remove();
      } else {
        it.x = Math.round(Math.max(20, Math.min(580, it.x)));
        it.y = Math.round(Math.max(110, Math.min(850, it.y)));
        place(node, it);
        if (at < 0) items.push(it);
      }
      playTap();
      game.persist();
      renderTray();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  const add = (it) => {
    const node = document.createElement("button");
    node.className = "garden-item";
    node.innerHTML = art(it.e);
    place(node, it);
    node.addEventListener("pointerdown", (e) => { e.preventDefault(); drag(node, it, e, false); });
    box.appendChild(node);
    return node;
  };

  function renderTray() {
    tray.innerHTML = "";
    const seen = new Set();
    for (const w of game.save.words) {
      if (!THINGS.has(w.emoji) || seen.has(w.emoji)) continue;
      seen.add(w.emoji);
      const b = document.createElement("button");
      b.className = "tray-item";
      b.innerHTML = art(w.emoji);
      b.addEventListener("pointerdown", (e) => {
        const x0 = e.clientX;
        const y0 = e.clientY;
        const stop = () => {
          b.removeEventListener("pointermove", move);
          b.removeEventListener("pointerup", tap);
          b.removeEventListener("pointercancel", stop);
        };
        const tap = () => { // stuknięcie: rzecz sama znajduje miejsce na trawie, obok postaci
          stop();
          speak(w.word, REWARD_VOICE);
          if (items.length >= MAX) return;
          const it = { e: w.emoji, w: w.word, x: 125 + Math.round(Math.random() * 90) + (Math.random() < 0.5 ? 0 : 260), y: 560 + Math.round(Math.random() * 180) };
          items.push(it);
          add(it).classList.add("pop");
          game.persist();
        };
        const move = (ev) => { // ruch w górę wyjmuje rzecz, w bok — przewija tackę
          if (y0 - ev.clientY < 12 || Math.abs(ev.clientX - x0) > y0 - ev.clientY) return;
          stop();
          if (items.length >= MAX) return;
          if (b.hasPointerCapture?.(ev.pointerId)) b.releasePointerCapture(ev.pointerId);
          speak(w.word, REWARD_VOICE);
          const r = box.getBoundingClientRect();
          const it = { e: w.emoji, w: w.word, ...toScene(ev.clientX - r.left, ev.clientY - r.top) };
          drag(add(it), it, ev, true);
        };
        b.addEventListener("pointermove", move);
        b.addEventListener("pointerup", tap);
        b.addEventListener("pointercancel", stop);
      });
      tray.appendChild(b);
    }
    if (!seen.size) tray.innerHTML = `<p class="tray-empty">${strings.vortaroEmpty}</p>`;
  }

  box.innerHTML = "";
  const me = document.createElement("button");
  me.className = "garden-me";
  me.innerHTML = avatarFigure(game.save.avatar);
  const p = sceneToPx(300, 690, W(), H());
  const h = 230 * p.s;
  me.style.cssText = `left:${p.x}px;top:${p.y - h}px;height:${h}px;z-index:690`;
  me.addEventListener("pointerdown", () => { playTap(); me.classList.remove("hop"); me.offsetWidth; me.classList.add("hop"); });
  box.appendChild(me);
  items.forEach(add);
  renderTray();
  return () => speak(strings.gardenHello, NARRATOR);
}
