// Intro fabularne: slajdy bajki (ilustrowane sceny SVG) + kreator własnej
// postaci: dziecko wybiera KTO to jest (typ awatara), a potem JAKI ma kolor
// włosów/sierści/grzywy — podgląd przemalowuje się na żywo przy każdym
// stuknięciu. Uruchamiane przy pierwszym wejściu; można powtórzyć z mapy (📜).

import { speak, playTap, playSuccess, NARRATOR, REWARD_VOICE } from "./audio.js";
import { sceneArt, avatarArt, avatarFigure, AVATAR_TYPES, AVATAR_COLORS } from "./art.js";
import { paintMap } from "./mapArt.js";
import { mountScene } from "./scenes.js";

const el = (id) => document.getElementById(id);

// Wybór koloru to mini-lekcja: każde stuknięcie wypowiada nazwę koloru
// w języku gry, a wybór typu — nazwę postaci (patrz strings.avatarTypeNames/
// avatarColorNames — id awatara/koloru zostaje bez zmian, bo art.js go
// używa do rysowania, tłumaczy się tylko wypowiadana etykieta).

export function runIntro(game, story, strings, onDone) {
  let idx = 0;
  let chosen = null; // { type, color } w trakcie budowania

  // Przy ponownym uruchomieniu intro (📜 w połowie poprzedniego) na
  // przyciskach mogłyby wisieć stare nasłuchy — klon czyści je wszystkie.
  for (const id of ["btn-story-next", "btn-avatar-ok"]) {
    const btn = el(id);
    btn.replaceWith(btn.cloneNode(true));
  }
  const nextBtn = el("btn-story-next");
  const okBtn = el("btn-avatar-ok");
  const grid = el("avatar-grid");
  const colors = el("color-grid");

  // Lot balonem oglądamy na tle zachodu słońca, resztę — w ogrodzie Esperantio.
  function draw(scene, avatar) {
    const box = el("story-scene");
    box.className = `story-scene talker scene-${scene}`;
    mountScene(el("story-bg"), null, scene.startsWith("balloon") || scene === "flight" ? "komenco" : "gardeno");
    if (scene === "island") { // prawdziwa mapa gry w okrągłym kadrze
      const c = document.createElement("canvas");
      box.replaceChildren(c);
      const w = c.clientWidth || 300;
      paintMap(c, w, w, { x: w * 0.21, y: w * 0.02, w: w * 0.58 }, "");
    } else box.innerHTML = sceneArt(scene, avatar);
  }

  const drawAvatar = () => {
    el("story-scene").className = "story-scene scene-avatar";
    el("story-scene").innerHTML = avatarFigure(chosen);
  };

  function showSlide() {
    const slide = story[idx];
    draw(slide.scene);
    el("story-text").textContent = slide.text;
    speak(slide.text, slide.voice ?? NARRATOR);
  }

  function showTypePick() {
    nextBtn.classList.add("hidden");
    draw("sparkle");
    el("story-text").textContent = strings.avatarPrompt;
    speak(strings.avatarPrompt);
    grid.innerHTML = "";
    grid.classList.remove("hidden");
    let picked = false; // pierwsze stuknięcie wygrywa — bez podwójnego wyboru
    for (const type of AVATAR_TYPES) {
      const btn = document.createElement("button");
      btn.className = "avatar-option";
      btn.innerHTML = avatarArt({ type: type.id, color: type.defaultColor });
      btn.addEventListener("pointerdown", async () => {
        if (picked) return;
        picked = true;
        playTap();
        chosen = { type: type.id, color: type.defaultColor };
        // Nazwa postaci musi wybrzmieć DO KOŃCA, zanim odezwie się
        // prompt koloru — kolejne speak() ucinałoby ją w pół słowa.
        await speak(strings.avatarTypeNames[type.id] ?? type.name, REWARD_VOICE);
        showColorPick();
      });
      grid.appendChild(btn);
    }
  }

  function showColorPick() {
    grid.classList.add("hidden");
    drawAvatar();
    el("story-text").textContent = strings.colorPrompt;
    speak(strings.colorPrompt);
    colors.innerHTML = "";
    colors.classList.remove("hidden");
    okBtn.classList.remove("hidden");
    for (const color of AVATAR_COLORS) {
      const dot = document.createElement("button");
      dot.className = "color-dot" + (color.hex === chosen.color ? " active" : "");
      dot.style.background = color.hex;
      dot.setAttribute("aria-label", color.id);
      dot.addEventListener("pointerdown", () => {
        playTap();
        speak(strings.avatarColorNames[color.id] ?? color.id, REWARD_VOICE);
        chosen = { ...chosen, color: color.hex };
        drawAvatar();
        for (const d of colors.children) d.classList.remove("active");
        dot.classList.add("active");
      });
      colors.appendChild(dot);
    }
    okBtn.addEventListener("pointerdown", pick, { once: true });
  }

  async function pick() {
    playSuccess();
    game.setAvatar(chosen);
    colors.classList.add("hidden");
    okBtn.classList.add("hidden");
    // Nagroda za wybór: własna postać leci balonem na wyspę.
    draw("flight", chosen);
    el("story-text").textContent = strings.avatarChosen;
    await speak(strings.avatarChosen);
    cleanup();
    onDone();
  }

  function onNext() {
    playTap();
    idx++;
    if (idx < story.length) showSlide();
    else showTypePick();
  }

  function cleanup() {
    nextBtn.removeEventListener("click", onNext);
    nextBtn.classList.remove("hidden");
    grid.classList.add("hidden");
    colors.classList.add("hidden");
    okBtn.classList.add("hidden");
  }

  nextBtn.addEventListener("click", onNext);
  showSlide();
}
