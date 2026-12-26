// Łapanie (zone.catch): na koniec strefy po scenie latają rzeczy, a dziecko
// łapie pięć takich, o jakie prosi NPC. Uczy liczebników i liczby mnogiej.
// Zła rzecz tylko się zakołysze — bez kary i bez limitu czasu.

import { speak, playSuccess, playRetry, playTap, wait, REWARD_VOICE } from "./audio.js";
import { objArt } from "./objArt.js";

const el = (id) => document.getElementById(id);
const GOAL = 5;
const LANES = [0.15, 0.38, 0.62, 0.85];

export async function runCatch(game, zone, numbers) {
  const cfg = zone.catch;
  const s = game.session;
  const box = el("objects");
  const tray = el("catch-tray");
  const art = (e) => objArt(e) ?? e;
  const items = new Set();
  let caught = 0;
  let sinceGood = 0;
  let lastLane = -1;
  let speech = Promise.resolve();
  let done;
  const finished = new Promise((r) => { done = r; });

  box.innerHTML = "";
  tray.innerHTML = Array.from({ length: GOAL }, () => `<span>${art(cfg.emoji)}</span>`).join("");
  tray.classList.remove("hidden");
  game.setLine(cfg.instruction);
  el("npc").className = "npc happy";

  const spawn = () => {
    const good = sinceGood >= 2 || Math.random() < 0.6;
    sinceGood = good ? 0 : sinceGood + 1;
    let lane;
    do lane = Math.floor(Math.random() * LANES.length); while (lane === lastLane);
    lastLane = lane;
    const b = document.createElement("button");
    b.className = "catch-item";
    b.dataset.good = good ? "1" : "";
    b.innerHTML = art(good ? cfg.emoji : cfg.others[Math.floor(Math.random() * cfg.others.length)]);
    const it = { b, lane, t: 0, ph: Math.random() * 6, dur: 6.5 + Math.random() * 1.5, dir: Math.random() < 0.5 ? 1 : -1 };
    b.addEventListener("pointerdown", () => onTap(it, good));
    items.add(it);
    box.appendChild(b);
  };

  const onTap = (it, good) => {
    if (it.gone || caught >= GOAL || game.stale(s)) return;
    playTap();
    if (!good) {
      it.b.classList.remove("nope");
      it.b.offsetWidth; // restart animacji
      it.b.classList.add("nope");
      playRetry();
      return;
    }
    it.gone = true;
    // Złapana rzecz leci do swojego miejsca na tacce.
    const slot = tray.children[caught];
    const a = it.b.getBoundingClientRect();
    const c = slot.getBoundingClientRect();
    it.b.style.transition = "transform .45s cubic-bezier(.3,-.2,.6,1), opacity .15s .4s";
    it.b.style.transform += ` translate(${c.left + c.width / 2 - a.left - a.width / 2}px,${c.top + c.height / 2 - a.top - a.height / 2}px) scale(.45)`;
    it.b.style.opacity = "0";
    setTimeout(() => { slot.classList.add("full"); it.b.remove(); }, 430);
    speech = speak(numbers[caught], REWARD_VOICE);
    caught++;
    if (caught >= GOAL) done();
  };

  let last = performance.now();
  let clock = 0.2;
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (game.stale(s) || caught >= GOAL) {
      for (const it of items) if (!it.gone) it.b.classList.add("fade");
      if (game.stale(s)) { tray.classList.add("hidden"); done(); }
      return;
    }
    clock -= dt;
    if (clock <= 0 && items.size < 7) { spawn(); clock = 1; }
    const W = box.clientWidth;
    const H = box.clientHeight;
    for (const it of items) {
      if (it.gone) { items.delete(it); continue; }
      it.t += dt / it.dur;
      if (it.t > 1) { it.b.remove(); items.delete(it); continue; }
      const sway = Math.sin(it.t * 9 + it.ph);
      let x = LANES[it.lane] * W + sway * W * 0.05;
      let y = H * (0.12 + it.t * 0.95);
      let r = sway * 14;
      if (cfg.move === "rise") y = H * (1.05 - it.t * 0.95);
      if (cfg.move === "flutter") {
        x = W * (it.dir > 0 ? -0.12 + it.t * 1.24 : 1.12 - it.t * 1.24);
        y = H * (0.34 + it.lane * 0.13) + Math.sin(it.t * 16 + it.ph) * H * 0.035;
      }
      it.b.style.transform = `translate(-50%,-50%) translate(${x}px,${y}px) rotate(${r}deg)`;
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  speak(cfg.instruction, game.voice);
  await finished;
  if (game.stale(s)) return;
  await speech; // "kvin" ma wybrzmieć przed podsumowaniem
  if (game.stale(s)) return;
  box.innerHTML = "";
  el("npc").className = "npc dance";
  playSuccess();
  game.dropConfetti();
  game.addStar();
  game.setLine(cfg.done);
  await speak(cfg.done, REWARD_VOICE);
  if (game.stale(s)) return;
  await wait(700);
  tray.classList.add("hidden");
}
