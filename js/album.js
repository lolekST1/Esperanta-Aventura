// Album naklejek: wszystkie słówka gry pogrupowane strefami. Zebrane są
// kolorowe, brakujące czekają jako cienie — widać, czego jeszcze szukać.

import { speak, playTap, playRetry, REWARD_VOICE } from "./audio.js";
import { npcArt } from "./art.js";
import { objArt } from "./objArt.js";

const el = (id) => document.getElementById(id);

function zoneWords(zone, seen) {
  const out = [];
  const all = [...zone.tasks.map((t) => t.reward), zone.skill?.reward];
  for (const r of all) {
    if (!r?.word || seen.has(r.word)) continue;
    seen.add(r.word);
    out.push(r);
  }
  return out;
}

export function renderAlbum(game, zones, order, openEcho) {
  const grid = el("vortaro-grid");
  const bar = el("album-bar");
  bar.classList.add("hidden");
  grid.innerHTML = "";
  const owned = new Map(game.save.words.map((w) => [w.word, w]));
  const seen = new Set();
  const groups = order.map((id) => ({ zone: zones[id], words: zoneWords(zones[id], seen) }));

  for (const { zone, words } of groups) {
    const have = words.filter((w) => owned.has(w.word)).length;
    const sec = document.createElement("section");
    sec.className = `album-page zone-${zone.id}`;
    sec.innerHTML = `<header><span class="album-face">${npcArt(zone.npc.id)}</span><b>${zone.name}</b><span class="album-count">${have}/${words.length}</span></header>`;
    const list = document.createElement("div");
    list.className = "album-grid";
    words.forEach((w, i) => {
      const got = owned.has(w.word);
      const b = document.createElement("button");
      b.className = "sticker" + (got ? "" : " missing");
      b.style.setProperty("--tilt", `${((i * 37) % 9) - 4}deg`);
      b.innerHTML = `<span class="sticker-art">${objArt(w.emoji) ?? w.emoji}</span><span class="sticker-word">${got ? w.word : "?"}</span>`;
      b.addEventListener("click", () => {
        if (!got) { playRetry(); return; }
        playTap();
        speak(w.word, REWARD_VOICE);
        grid.querySelector(".sticker.sel")?.classList.remove("sel");
        b.classList.add("sel");
        bar.classList.remove("hidden");
        bar.innerHTML = `<span class="sticker-art">${objArt(w.emoji) ?? w.emoji}</span><b>${w.word}</b><button class="parrot-button" aria-label="papago">${npcArt("papago")}</button>`;
        bar.querySelector("button").addEventListener("click", () => openEcho(w.word));
      });
      list.appendChild(b);
    });
    sec.appendChild(list);
    grid.appendChild(sec);
  }
}
