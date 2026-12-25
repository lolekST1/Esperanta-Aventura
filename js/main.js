import {
  initAudio,
  speak,
  stopSpeech,
  getVoiceChoices,
  setVoiceOverride,
  setContentLang,
  diagnostics,
  testVoice,
  previewSpeech,
} from "./audio.js";
import { Game } from "./game.js";
import { renderMap } from "./map.js";
import { openWardrobe } from "./wardrobe.js";
import { openGarden } from "./garden.js";
import { renderAlbum } from "./album.js";
import { initEcho } from "./echo.js";
import { mountScene } from "./scenes.js";
import { repairCanvases } from "./paint.js";
import { CHARACTER_DEFS } from "./characters.js";
import { runIntro } from "./story.js";
import { loadContent, getLang, setLang } from "./data/content.js";
import { UI_STRINGS, CONTENT_STRINGS, LANGS } from "./data/i18n.js";
import { npcArt, npcFull, avatarFigure, starIcon, uiIcon } from "./art.js";

const el = (id) => document.getElementById(id);

const lang = getLang();
const ui = UI_STRINGS[lang] ?? UI_STRINGS.eo;
const strings = CONTENT_STRINGS[lang] ?? CONTENT_STRINGS.eo;
setContentLang(lang);

// Wczytanie właściwej wersji językowej treści PRZED zbudowaniem reszty
// interfejsu — top-level await jest tu bezpieczny, bo to jedyny <script
// type="module"> strony i nic nie czeka na main.js poza przeglądarką.
const { ZONES, ZONE_ORDER, STORY } = await loadContent(lang);

// Statyczne ozdobniki interfejsu.
el("character-defs").innerHTML = `<defs>${CHARACTER_DEFS}</defs>`;
el("start-npc").innerHTML = npcFull("vulpo");
el("star-icon").innerHTML = starIcon(24);
el("btn-map").innerHTML = uiIcon("island", 34);
el("btn-story-replay").innerHTML = uiIcon("scroll", 28);
el("btn-voice").innerHTML = uiIcon("gear", 28);
el("btn-speak").innerHTML = uiIcon("speaker", 28);
el("btn-story-next").innerHTML = uiIcon("next", 34);
el("btn-avatar-ok").innerHTML = uiIcon("check", 34);
el("btn-close-vortaro").innerHTML = uiIcon("close", 26);
el("btn-close-echo").innerHTML = uiIcon("close", 26);
el("btn-echo-say").innerHTML = uiIcon("speaker", 32);
el("btn-echo-next").innerHTML = uiIcon("next", 30);
el("btn-echo-mic").innerHTML = uiIcon("mic", 46);
el("ghost-hand").innerHTML = uiIcon("hand", 56);
el("btn-start").innerHTML = `${uiIcon("play", 26)} ${strings.play}`;
el("btn-map-win").innerHTML = `${uiIcon("island", 26)} ${strings.map}`;
el("btn-replay").innerHTML = `${uiIcon("replay", 24)} ${strings.replay}`;
el("btn-island-continue").innerHTML = `${uiIcon("island", 26)} ${strings.islandContinue}`;
el("vortaro-title").innerHTML = `${uiIcon("book", 30)} ${strings.vortaroTitle}`;
el("btn-wardrobe").innerHTML = `${uiIcon("hanger", 40)}<span>${strings.wardrobe}</span>`;
el("btn-vortaro").innerHTML = `${uiIcon("book", 40)}<span>${strings.vortaroTitle}</span>`;
el("btn-echo").innerHTML = `<i>${npcArt("papago")}</i><span>Papago</span>`;
el("voice-title").innerHTML = `${uiIcon("gear", 24)} ${ui.voiceTitle}`;
el("voice-hint-1").textContent = ui.voiceHint;
el("voice-hint-2").textContent = ui.trickyHint;
el("btn-toggle-diagnostics").textContent = ui.diagToggle;
el("btn-close-voice").textContent = ui.voiceClose;
el("island-win-title").textContent = strings.islandWinTitle;
el("island-win-text").innerHTML = strings.islandWinText;
const SCREENS = [
  "start-screen", "story-screen", "map-screen", "game-screen",
  "win-screen", "island-win-screen", "wardrobe-screen", "garden-screen",
];

renderLangSwitch();

const game = new Game(lang);

function renderLangSwitch() {
  const box = el("lang-switch");
  box.innerHTML = "";
  const LABELS = { eo: "EO", pl: "PL", en: "EN" };
  for (const l of LANGS) {
    const btn = document.createElement("button");
    btn.className = "lang-button" + (l === lang ? " active" : "");
    btn.textContent = LABELS[l];
    btn.addEventListener("click", () => {
      if (l === lang) return;
      setLang(l);
      location.reload();
    });
    box.appendChild(btn);
  }
}

let screen = "start-screen";
let resume = null; // przerysowanie bieżącego ekranu po zmianie rozmiaru okna

function showScreen(name) {
  screen = name;
  resume = null;
  for (const s of SCREENS) el(s).classList.toggle("hidden", s !== name);
  repairCanvases();
  const bareScreen = name === "start-screen" || name === "story-screen";
  el("topbar").classList.toggle("hidden", bareScreen);
  el("btn-map").classList.toggle("hidden", name === "map-screen");
  el("topbar").classList.toggle("on-map", name === "map-screen");
}

document.addEventListener("visibilitychange", () => { if (!document.hidden) repairCanvases(); });
window.addEventListener("pageshow", repairCanvases);

function paintStart() {
  mountScene(el("start-bg"), el("start-front"), "komenco");
}
paintStart();
document.fonts?.load("700 20px 'Baloo 2'");

function allZonesDone(save) {
  return ZONE_ORDER.every((id) => save.zones[id]?.done);
}

function showRealMap(arrival = false) {
  showScreen("map-screen"); // najpierw widoczna — mapa maluje się pod rozmiar ekranu
  const draw = (landing) => renderMap(game, ZONES, ZONE_ORDER, strings, { onSelect: enterZone, onGarden: showGarden, arrival: landing });
  draw(arrival);
  resume = () => draw(false);
}

function showGarden() {
  showScreen("garden-screen");
  openGarden(game, strings)();
  resume = () => openGarden(game, strings);
}

function showWardrobe() {
  showScreen("wardrobe-screen");
  openWardrobe(game, strings);
  resume = () => openWardrobe(game, strings);
  speak(strings.wardrobe);
}

// arrival=true tylko po bajce wprowadzającej: balon z awatarem
// ląduje na wyspie, zanim postać stanie na drodze.
function goToMap(arrival = false) {
  game.deactivate();
  stopSpeech();

  // Pierwszy raz, gdy dziecko ukończy WSZYSTKIE obecne strefy — wspólne
  // świętowanie całej wyspy, zamiast po prostu wracać na mapę.
  if (allZonesDone(game.save) && !game.save.islandCelebrated) {
    showIslandCelebration();
    return;
  }
  showRealMap(arrival);
}

function showIslandCelebration() {
  game.markIslandCelebrated();
  el("island-win-npcs").innerHTML = `<span class="me">${avatarFigure(game.save.avatar)}</span>` +
    ZONE_ORDER.map((id) => `<span>${npcFull(ZONES[id].npc.id)}</span>`).join("");
  el("island-win-stars").innerHTML = `${starIcon(28)} ${game.save.stars}`;
  showScreen("island-win-screen");
  resume = () => mountScene(el("island-bg"), null, "komenco");
  resume();
  game.dropConfetti();
  speak(strings.islandWinSpoken);
}

el("btn-island-continue").addEventListener("click", () => {
  stopSpeech();
  showRealMap();
});

function showGame() {
  showScreen("game-screen");
  game.layout();
  resume = () => game.layout();
}

function enterZone(zone) {
  game.loadZone(zone);
  showGame();
  game.intro();
}

function startStory() {
  showScreen("story-screen");
  runIntro(game, STORY, strings, () => goToMap(true));
}

game.onWin = () => {
  showScreen("win-screen");
  resume = () => mountScene(el("win-bg"), null, game.zone.id);
  resume();
};

let resizeTimer = 0;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (screen === "start-screen") paintStart();
    else resume?.();
  }, 150);
});

// Start wymaga gestu użytkownika — to odblokowuje audio na urządzeniach mobilnych.
el("btn-start").addEventListener("click", () => {
  initAudio();
  if (game.save.avatar) goToMap();
  else startStory();
});

// Uwaga: nie podpinamy goToMap bezpośrednio — handler dostałby obiekt
// zdarzenia jako (truthy) argument `arrival` i balon lądowałby co kliknięcie.
el("btn-map").addEventListener("click", () => goToMap());
el("btn-map-win").addEventListener("click", () => goToMap());
el("btn-story-replay").addEventListener("click", () => {
  game.deactivate();
  stopSpeech();
  startStory();
});

el("btn-replay").addEventListener("click", () => {
  showGame();
  game.replay();
});

el("btn-speak").addEventListener("pointerdown", () => {
  if (game.line && !game.locked) speak(game.line, game.voice);
});

function logVoiceEvent(kind, detail) {
  const log = el("voice-log");
  log.classList.remove("hidden");
  const time = new Date().toLocaleTimeString();
  const line = document.createElement("div");
  line.className = "voice-log-line";
  line.textContent = `${time} — ${kind}: ${detail}`;
  log.prepend(line);
  while (log.children.length > 8) log.removeChild(log.lastChild);
}

function renderDiagnostics() {
  const d = diagnostics();
  const box = el("voice-diagnostics");
  const t = ui.diag;
  box.innerHTML = `
    ${t.version}: ${d.version}<br>
    ${t.synthLabel}: ${d.hasSynth ? t.synthYes : t.synthNo}<br>
    ${t.voiceCount}: ${d.voiceCount}<br>
    ${t.browserLang}: ${d.lang}<br>
    ${t.pwaMode}: ${d.standalone ? t.yes : t.no}<br>
    ${t.audioCtx}: ${d.audioCtxState ?? t.none}
    ${d.likelyInAppBrowser ? `<br><strong>${t.inAppWarning}</strong>` : ""}
  `;
}

// Podgląd fonetycznych obejść (transliteracja esperanta) ma sens tylko
// w trybie "eo" — w pl/en treść jest już naturalnym tekstem tego języka,
// więc test "trudnych słówek" nic ciekawego by nie pokazał.
const TRICKY_WORDS = lang === "eo" ? [
  "Trovu la birdon!",
  "Trovu la sciuron!",
  "Tuŝu la dormantan beston!",
  "Tuŝu la saltantan beston!",
  "Donu la akvon al Strigo!",
  "Unue tuŝu la sunon, poste la lunon!",
  "Trovu la ĉielarkon!",
  "Tuŝu la feliĉan vizaĝon!",
  "Trovu la ŝlosilon!",
  "Unue tuŝu la ŝlosilon, poste la pordon, fine la kronon!",
  "Trovu la aviadilon!",
  "Memoru, kie estas la fulmo!",
] : [];

function renderTrickyWords() {
  const box = el("tricky-words");
  box.innerHTML = "";
  el("tricky-words-section").classList.toggle("hidden", TRICKY_WORDS.length === 0);
  for (const phrase of TRICKY_WORDS) {
    const { text } = previewSpeech(phrase);
    const btn = document.createElement("button");
    btn.className = "tricky-item";
    btn.innerHTML = `${phrase} <span class="voice-item-sub">→ „${text}"</span>`;
    btn.addEventListener("click", () => {
      const { current } = getVoiceChoices();
      testVoice(current, phrase, logVoiceEvent);
    });
    box.appendChild(btn);
  }
}

const VOICE_SAMPLE = ZONES[ZONE_ORDER[0]].npc.greeting;

function renderVoiceList() {
  renderDiagnostics();
  const { voices, current, saved } = getVoiceChoices();
  const list = el("voice-list");
  list.innerHTML = "";

  const addItem = (label, id, voiceObj, active) => {
    const btn = document.createElement("button");
    btn.className = "voice-item" + (active ? " active" : "");
    btn.textContent = label;
    btn.addEventListener("click", () => {
      setVoiceOverride(id);
      testVoice(voiceObj, VOICE_SAMPLE, logVoiceEvent);
      renderVoiceList(); // odśwież zaznaczenie aktywnego głosu, log zostaje
    });
    list.appendChild(btn);
  };

  addItem(
    `🔄 ${ui.autoVoice}${!saved && current ? ` — ${current.name}` : ""}`,
    null,
    current,
    !saved,
  );
  for (const v of voices) {
    const id = v.voiceURI ?? v.name;
    addItem(`${v.name} — ${v.lang}`, id, v, saved === id);
  }
  if (!voices.length) {
    list.innerHTML = `<p class="vortaro-empty">${ui.noVoices}</p>`;
  }
}

el("btn-voice").addEventListener("click", () => {
  el("voice-log").innerHTML = "";
  el("voice-log").classList.add("hidden");
  el("voice-diagnostics").classList.add("hidden");
  renderVoiceList();
  renderTrickyWords();
  el("voice-screen").classList.remove("hidden");
});

el("btn-toggle-diagnostics").addEventListener("click", () => {
  el("voice-diagnostics").classList.toggle("hidden");
});

el("btn-close-voice").addEventListener("click", () => {
  stopSpeech();
  el("voice-screen").classList.add("hidden");
});

const openEcho = initEcho({ strings, ui });
const echo = (word) => { stopSpeech(); openEcho(game.save.words, word); };

el("btn-echo").addEventListener("click", () => echo(null));
el("btn-wardrobe").addEventListener("click", showWardrobe);

el("btn-vortaro").addEventListener("click", () => {
  renderAlbum(game, ZONES, ZONE_ORDER, echo);
  el("vortaro-screen").classList.remove("hidden");
});

el("btn-close-vortaro").addEventListener("click", () => {
  stopSpeech();
  el("vortaro-screen").classList.add("hidden");
});

// Bez czekania na "load": ten moduł najpierw pobiera treści (await), więc
// zdarzenie potrafi minąć, zanim tu dojdziemy — i gra nigdy nie działałaby
// offline.
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
