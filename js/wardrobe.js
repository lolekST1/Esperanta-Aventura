// Garderoba: gwiazdki zamieniają się w ubrania. Stuknięcie przymierza rzecz
// i wymawia jej nazwę; osobny przycisk z ceną kupuje — nic nie kupuje się
// przypadkiem. Kupione rzeczy zakłada się i zdejmuje stuknięciem.

import { speak, playTap, playSuccess, playRetry, REWARD_VOICE } from "./audio.js";
import { avatarFigure, starIcon, uiIcon } from "./art.js";
import { CLOTHES, clothesArt } from "./characters.js";
import { mountScene } from "./scenes.js";

const el = (id) => document.getElementById(id);

export function openWardrobe(game, strings) {
  const save = game.save;
  let trying = null; // rzecz przymierzana, jeszcze niekupiona

  const figure = (hop = false) => {
    const wear = { ...save.avatar.wear };
    if (trying) wear[trying.slot] = trying.id;
    const box = el("wardrobe-figure");
    box.innerHTML = avatarFigure({ ...save.avatar, wear });
    box.classList.remove("hop");
    if (hop) { box.offsetWidth; box.classList.add("hop"); }
  };

  const bar = (item) => {
    const box = el("wardrobe-word");
    if (!item) { box.innerHTML = `<span>${strings.wardrobe}</span>`; return; }
    box.innerHTML = `<span>${strings.clothes[item.id]}</span>`;
    if (item !== trying) return;
    const ok = game.balance >= item.price;
    const buy = document.createElement("button");
    buy.className = "buy-button" + (ok ? "" : " poor");
    buy.innerHTML = `${starIcon(24)} ${item.price}`;
    buy.addEventListener("click", () => {
      if (game.balance < item.price) {
        playRetry();
        buy.classList.remove("nope"); buy.offsetWidth; buy.classList.add("nope");
        return;
      }
      game.buy(item);
      trying = null;
      playSuccess();
      game.dropConfetti();
      figure(true);
      shelf();
      bar(item);
    });
    box.appendChild(buy);
  };

  const shelf = () => {
    const box = el("wardrobe-shelf");
    box.innerHTML = "";
    for (const item of CLOTHES) {
      const owned = save.clothes.includes(item.id);
      const on = save.avatar.wear[item.slot] === item.id;
      const b = document.createElement("button");
      b.className = "cloth" + (owned ? " owned" : "") + (on ? " on" : "") + (trying === item ? " trying" : "");
      b.dataset.id = item.id;
      b.innerHTML = clothesArt(item.id) + (on ? `<span class="tag ok">${uiIcon("check", 14)}</span>` : owned ? "" : `<span class="tag">${starIcon(13)}${item.price}</span>`);
      b.addEventListener("click", () => {
        playTap();
        speak(strings.clothes[item.id], REWARD_VOICE);
        if (owned) {
          trying = null;
          game.toggleWear(item);
        } else trying = item;
        figure(true);
        shelf();
        bar(item);
      });
      box.appendChild(b);
    }
  };

  mountScene(el("wardrobe-bg"), null, "komenco");
  figure();
  shelf();
  bar(null);
}
