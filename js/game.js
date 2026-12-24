// Silnik gry: pętla NPC-instrukcja → interakcja dziecka → reakcja świata → nagroda.
// Silnik nie zna żadnych konkretnych słówek — wszystko pochodzi z js/data/zones.js.
//
// Tempo gry jest sterowane mową: każda kwestia NPC wybrzmiewa do końca,
// a celebracje mają czas na animacje. `session` unieważnia trwające
// sekwencje async, gdy dziecko wyjdzie do mapy w połowie zadania.

import { speak, playSuccess, playRetry, playTap, wait, NARRATOR, REWARD_VOICE } from "./audio.js";
import { npcFull, avatarArt, avatarFigure, migrateAvatar, starIcon, sparkIcon } from "./art.js";
import { objArt, objSceneArt } from "./objArt.js";
import { mountScene, placeObjects, sceneToPx } from "./scenes.js";
import { runCatch } from "./catch.js";
import { UI_STRINGS, CONTENT_STRINGS } from "./data/i18n.js";

// Ikona zamiast emoji tam, gdzie ją mamy; emoji jako bezpieczny fallback
// (nowe strefy z nowymi emoji działają od razu, zanim powstanie grafika).
function setGlyph(node, emoji) {
  const art = objArt(emoji);
  if (art) node.innerHTML = art;
  else node.textContent = emoji;
}

// Zapis osobny na wersję językową — postępy/słowniczek w "pl"/"en" to inna
// gra (inne słówka) niż w oryginalnym "eo", więc nie powinny się mieszać.
const SAVE_KEY_BASE = "esperanta-aventuro-save-v1";

const el = (id) => document.getElementById(id);

// Konfetti: malowane gwiazdki w dwóch rozmiarach zamiast emoji.
const CONFETTI = [starIcon(34), sparkIcon(26), starIcon(24), sparkIcon(34), starIcon(28)];

// Duszek ręki: ile dziecko ma czasu, zanim pokażemy demonstrację.
const HINT_DELAY_MS = 4000;

// Adaptacyjne powtórki: ile słówek maksymalnie dokłada się na koniec strefy.
const MAX_REVIEW_TASKS = 2;

// Kaŝludo (type "memory"): ile czasu dziecko widzi obiekty, zanim
// zakryją je chmurki.
const MEMORY_PEEK_MS = 2600;

// Rozmiary w jednostkach sceny (600×900, patrz scenes.js).
const OBJ_SIZE = 118;
const NPC_H = 262;
const NPC_AT = { x: 192, y: 862 };

function loadSave(saveKey) {
  let save;
  try {
    save = JSON.parse(localStorage.getItem(saveKey)) ?? {};
  } catch {
    save = {};
  }
  save.stars ??= 0;
  save.words ??= [];
  save.zones ??= {};
  // Stare zapisy trzymały awatar jako emoji — migrujemy do {type, color}.
  save.avatar = migrateAvatar(save.avatar ?? null);
  save.mapPosition ??= null;
  save.storiesSeen ??= {};
  save.islandCelebrated ??= false;
  save.skillsDone ??= {};
  save.hintsSeen ??= {};
  save.mistakes ??= {};
  save.spent ??= 0; // gwiazdki wydane w garderobie (save.stars nigdy nie maleje)
  save.clothes ??= [];
  save.garden ??= [];
  return save;
}

function persist(save, saveKey) {
  localStorage.setItem(saveKey, JSON.stringify(save));
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function randomOf(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export class Game {
  constructor(lang = "eo") {
    this.lang = lang;
    this.ui = UI_STRINGS[lang] ?? UI_STRINGS.eo;
    this.strings = CONTENT_STRINGS[lang] ?? CONTENT_STRINGS.eo;
    this.saveKey = lang === "eo" ? SAVE_KEY_BASE : `${SAVE_KEY_BASE}-${lang}`;
    this.save = loadSave(this.saveKey);
    this.zone = null;
    this.active = false;
    this.session = 0;
    this.onWin = null; // ustawiane przez main.js (nawigacja)
    el("btn-skill").addEventListener("pointerdown", () => this.onSkillTap());
    this.updateHud();
  }

  get balance() {
    return this.save.stars - this.save.spent;
  }

  buy(item) {
    this.save.spent += item.price;
    this.save.clothes.push(item.id);
    this.save.avatar.wear[item.slot] = item.id;
    this.persist();
    this.updateHud();
  }

  toggleWear(item) {
    const wear = this.save.avatar.wear;
    if (wear[item.slot] === item.id) delete wear[item.slot];
    else wear[item.slot] = item.id;
    this.persist();
    this.updateHud();
  }

  // Kwestia w dymku; głośnik powtarza właśnie ją.
  setLine(text) {
    this.line = text;
    el("instruction").textContent = text;
    el("bubble").classList.toggle("hidden", !text);
  }

  persist() {
    persist(this.save, this.saveKey);
  }

  hasWord(word) {
    return this.save.words.some((w) => w.word === word);
  }

  get voice() {
    return this.zone?.npc.voice ?? NARRATOR;
  }

  // Zadania strefy + niewidoczne powtórki dołożone na końcu (buildReviewQueue).
  get task() {
    const base = this.zone?.tasks ?? [];
    if (this.taskIndex < base.length) return base[this.taskIndex];
    return this.reviewQueue?.[this.taskIndex - base.length];
  }

  // Adaptacyjne powtórki: po wyczerpaniu zwykłych zadań strefy dokładamy do
  // MAX_REVIEW_TASKS zadań odpowiadających słówkom, w których dziecko
  // ostatnio się myliło — bez żadnego oznaczenia "to jest powtórka".
  //
  // Powtórki pochodzą WYŁĄCZNIE z zadań bieżącej strefy: NPC pyta swoim
  // głosem o swoje rzeczy (nagrania lektorskie zawsze istnieją, a instrukcje
  // typu "Donu la panon al Urso!" nie padają w strefie Papago). Pomyłki
  // z innych stref wracają do dziecka, gdy znów odwiedzi tamtą strefę.
  buildReviewQueue() {
    const entries = Object.entries(this.save.mistakes).filter(([, n]) => n > 0);
    if (!entries.length) return [];
    entries.sort((a, b) => b[1] - a[1]); // najpierw najczęściej mylone
    const own = new Map();
    for (const task of this.zone?.tasks ?? []) {
      if (task.reward?.word && !own.has(task.reward.word)) own.set(task.reward.word, task);
    }
    const picked = [];
    for (const [word] of entries) {
      const task = own.get(word);
      if (task) picked.push(task);
      if (picked.length >= MAX_REVIEW_TASKS) break;
    }
    return picked;
  }

  setAvatar(avatar) {
    // Nowa postać zachowuje ubrania z garderoby.
    this.save.avatar = { ...avatar, wear: this.save.avatar?.wear ?? {} };
    this.persist();
    this.updateHud();
  }

  // Wywoływane, gdy awatar dojdzie do strefy na mapie — żeby po powrocie
  // z gry stał dokładnie tam, gdzie dziecko go zostawiło.
  setMapPosition(zoneId) {
    this.save.mapPosition = zoneId;
    this.persist();
  }

  markIslandCelebrated() {
    this.save.islandCelebrated = true;
    this.persist();
  }

  loadZone(zone) {
    this.cancelHint();
    this.zone = zone;
    this.taskIndex = 0;
    this.sessionStars = 0;
    this.locked = true;
    this.active = true;
    this.session++;
    this.reviewQueue = this.buildReviewQueue();
    el("npc").innerHTML = npcFull(zone.npc.id);
    el("objects").innerHTML = "";
    el("catch-tray").classList.add("hidden");
    this.hideReward();
    this.setLine("");
    this.renderSkillSpot();
  }

  // Układa malowaną scenę, NPC i przedmioty pod aktualny rozmiar ekranu —
  // przy wejściu do strefy i po każdej zmianie rozmiaru okna.
  layout() {
    const box = el("objects");
    const w = box.clientWidth;
    const h = box.clientHeight;
    if (!this.zone || !w) return;
    mountScene(el("zone-bg"), el("zone-front"), this.zone.id);
    const npc = el("npc");
    const n = sceneToPx(NPC_AT.x, NPC_AT.y, w, h);
    npc.style.height = `${NPC_H * n.s}px`;
    npc.style.width = `${NPC_H * 0.75 * n.s}px`;
    npc.style.left = `${n.x - NPC_H * 0.375 * n.s}px`;
    npc.style.top = `${n.y - NPC_H * n.s}px`;
    for (const btn of box.querySelectorAll(".object-button")) {
      const [x, y] = btn.spot;
      const p = sceneToPx(x, y, w, h);
      const size = OBJ_SIZE * p.s;
      Object.assign(btn.style, {
        left: `${p.x - size / 2}px`, top: `${p.y - size / 2}px`,
        width: `${size}px`, height: `${size}px`, fontSize: `${size}px`,
      });
    }
  }

  // Wywoływane przy wyjściu do mapy — unieważnia trwające sekwencje.
  deactivate() {
    this.cancelHint();
    this.active = false;
    this.session++;
  }

  stale(session) {
    return session !== this.session || !this.active;
  }

  // Wejście do strefy: NPC wskakuje na scenę. Powitanie ("Mi estas Vulpo!")
  // i historyjka (zone.story) grają TYLKO przy pierwszej wizycie — przy
  // kolejnych NPC od razu przechodzi do zadań (nikt nie przedstawia się
  // znajomemu w kółko).
  async intro() {
    const s = this.session;
    const npc = el("npc");
    npc.className = "npc enter";
    el("objects").innerHTML = "";

    if (this.save.storiesSeen[this.zone.id]) {
      this.setLine("");
      await wait(700); // chwila na animację wejścia NPC
      if (this.stale(s)) return;
      this.showTask();
      return;
    }

    this.setLine(this.zone.npc.greeting);
    await speak(this.zone.npc.greeting, this.voice);
    if (this.stale(s)) return;
    await wait(500);
    if (this.stale(s)) return;

    for (const line of this.zone.story ?? []) {
      this.setLine(line);
      await speak(line, this.voice);
      if (this.stale(s)) return;
      await wait(600);
      if (this.stale(s)) return;
    }
    this.save.storiesSeen[this.zone.id] = true;
    this.persist();

    this.showTask();
  }

  async showTask() {
    const s = this.session;
    if (this.stale(s)) return;
    const task = this.task;
    if (!task) return this.finishZone();

    this.seqIndex = 0;
    const isDrag = task.type === "drag";
    const isMemory = task.type === "memory";
    this.setLine(task.instruction);
    // Przy zadaniu "Donu..." NPC świeci się jako cel upuszczenia.
    el("npc").className = "npc" + (isDrag ? " drop-target" : "");

    const box = el("objects");
    box.innerHTML = "";
    const spots = placeObjects(this.zone.id, task.objects);
    for (const obj of shuffle(task.objects)) {
      const btn = document.createElement("button");
      btn.spot = spots.get(obj);
      btn.className = `object-button on-${btn.spot[2]}`;
      btn.style.setProperty("--ph", `${-(Math.random() * 3).toFixed(2)}s`);
      btn.dataset.id = obj.id;

      const emoji = document.createElement("span");
      emoji.className = "obj-emoji" + (obj.anim ? ` anim-${obj.anim}` : "");
      setGlyph(emoji, obj.emoji);
      if (obj.scale) emoji.style.fontSize = `${obj.scale}em`;
      const body = document.createElement("span"); // kołysanie/unoszenie zależne od miejsca
      body.className = "obj-body";
      body.appendChild(emoji);
      btn.appendChild(body);

      if (obj.badge) {
        const badge = document.createElement("span");
        badge.className = "obj-badge";
        setGlyph(badge, obj.badge);
        body.appendChild(badge);
      }

      if (isDrag) this.makeDraggable(btn, obj);
      else btn.addEventListener("pointerdown", () => this.onTap(btn, obj));
      box.appendChild(btn);
    }
    this.layout();

    // Kaŝludo: podczas podglądu stukanie jest zablokowane — dziecko ma
    // patrzeć i zapamiętywać; odblokowanie dopiero po zakryciu chmurkami.
    this.locked = isMemory;
    await speak(task.instruction, this.voice);
    if (this.stale(s)) return;
    if (isMemory) {
      await wait(MEMORY_PEEK_MS);
      if (this.stale(s)) return;
      this.coverMemory();
      this.locked = false;
    }
    this.scheduleHint(task, s);
  }

  // ---------- Kaŝludo (type "memory") ----------
  // Chmurki nasuwają się na obiekty; dziecko stuka z pamięci. Stuknięcie
  // odsłania to, co było pod spodem — także przy pomyłce, żeby dziecko
  // widziało, CO znalazło, zanim chmurki wrócą.

  coverMemory() {
    for (const btn of el("objects").children) {
      if (btn.querySelector(".cloud-lid")) continue;
      const lid = document.createElement("span");
      lid.className = "cloud-lid";
      setGlyph(lid, "☁️");
      btn.classList.add("covered");
      btn.appendChild(lid);
    }
  }

  uncoverMemory() {
    for (const btn of el("objects").children) this.liftLid(btn);
  }

  liftLid(btn) {
    const lid = btn.querySelector(".cloud-lid");
    if (!lid) return;
    lid.classList.add("lift");
    btn.classList.remove("covered");
    setTimeout(() => lid.remove(), 500);
  }

  onTap(btn, obj) {
    if (this.locked || !this.active) return;
    if (btn.classList.contains("seq-done")) return; // już zaliczony krok sekwencji
    this.cancelHint();
    playTap();
    if (this.task.type === "sequence") return this.onSeqTap(btn, obj);
    if (this.task.type === "memory") this.liftLid(btn); // odsłoń, co było pod chmurką
    if (obj.id === this.task.correct) {
      this.onCorrect(btn);
    } else {
      this.onWrong(btn);
    }
  }

  // Sekwencja "Unue... poste...": obiekty stukane w zadanej kolejności.
  // Dobry krok zostaje podświetlony; pomyłka łagodnie zeruje postęp
  // (instrukcja i tak powtarza całą kolejność).
  onSeqTap(btn, obj) {
    const seq = this.task.sequence;
    if (obj.id === seq[this.seqIndex]) {
      const num = document.createElement("span");
      num.className = "seq-num";
      num.textContent = String(this.seqIndex + 1); // widoczna kolejność, nie sam fakt trafienia
      btn.appendChild(num);
      btn.classList.add("seq-done");
      this.seqIndex++;
      if (this.seqIndex >= seq.length) this.onCorrect(btn);
    } else {
      this.seqIndex = 0;
      for (const b of el("objects").children) {
        b.classList.remove("seq-done");
        b.querySelectorAll(".seq-num").forEach((n) => n.remove());
      }
      this.onWrong(btn);
    }
  }

  // Zadanie "Donu la X al Y": obiekt ciągnie się palcem (pointer capture)
  // i upuszcza na NPC. Upuszczenie obok = ciche wślizgnięcie z powrotem,
  // zero kary; samo stuknięcie (bez ruchu) = powtórzenie instrukcji.
  makeDraggable(btn, obj) {
    btn.style.touchAction = "none";
    btn.addEventListener("pointerdown", (e) => {
      if (this.locked || !this.active) return;
      this.cancelHint();
      btn.setPointerCapture(e.pointerId);
      const startX = e.clientX;
      const startY = e.clientY;
      let moved = false;
      const npc = el("npc");

      const onMove = (ev) => {
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;
        if (!moved && Math.hypot(dx, dy) > 6) {
          moved = true;
          btn.classList.add("dragging");
        }
        if (moved) {
          btn.style.transform = `translate(${dx}px, ${dy}px)`;
          npc.classList.toggle("drop-hot", this.overNpc(btn));
        }
      };
      const onUp = () => {
        btn.removeEventListener("pointermove", onMove);
        btn.removeEventListener("pointerup", onUp);
        btn.removeEventListener("pointercancel", onUp);
        npc.classList.remove("drop-hot");
        if (!moved) {
          playTap();
          speak(this.task.instruction, this.voice);
          return;
        }
        if (this.overNpc(btn)) this.onDrop(btn, obj);
        else this.snapBack(btn);
      };

      btn.addEventListener("pointermove", onMove);
      btn.addEventListener("pointerup", onUp);
      btn.addEventListener("pointercancel", onUp);
    });
  }

  overNpc(btn) {
    const a = btn.getBoundingClientRect();
    const b = el("npc").getBoundingClientRect();
    const x = a.left + a.width / 2;
    const y = a.top + a.height / 2;
    const pad = a.width * 0.35; // margines dobroci dla małych palców
    return x > b.left - pad && x < b.right + pad && y > b.top - pad && y < b.bottom + pad;
  }

  snapBack(btn) {
    btn.classList.remove("dragging");
    btn.classList.add("snap-back");
    btn.style.transform = "";
    setTimeout(() => btn.classList.remove("snap-back"), 400);
  }

  onDrop(btn, obj) {
    if (this.locked || !this.active) return;
    if (obj.id === this.task.correct) {
      playTap();
      // Wręczony obiekt znika w łapkach NPC (maleje i gaśnie na miejscu).
      const at = btn.style.transform;
      btn.classList.remove("dragging");
      btn.classList.add("given");
      btn.style.transform = `${at} scale(0.15)`;
      btn.style.opacity = "0";
      this.onCorrect(btn, { skipPop: true });
    } else {
      this.snapBack(btn);
      this.onWrong(btn);
    }
  }

  // ---------- Duszek ręki (demonstracja pierwszego zadania każdego typu) ----------
  // Przy PIERWSZYM zadaniu danego typu ("tap"/"drag"/"sequence"/"memory") w całej grze,
  // jeśli dziecko samo nie zareaguje w ciągu chwili, na scenie pojawia się
  // dłoń-duszek i pokazuje dokładnie co zrobić — nie klika za dziecko, tylko
  // demonstruje. Znacznik hintsSeen zapisujemy natychmiast przy planowaniu,
  // więc każdy typ dostaje tylko jedną szansę na pokazanie się w całej grze
  // (kolejne zadania tego samego typu już nigdy nie pokazują duszka).
  scheduleHint(task, s) {
    const type = task.type ?? "tap";
    if (this.save.hintsSeen[type]) return;
    this.save.hintsSeen[type] = true;
    this.persist();
    this.hintTimer = setTimeout(() => {
      if (this.stale(s) || this.locked) return;
      this.showHint(task, s);
    }, HINT_DELAY_MS);
  }

  cancelHint() {
    clearTimeout(this.hintTimer);
    this.hintToken = (this.hintToken ?? 0) + 1;
    el("ghost-hand")?.classList.remove("visible", "tap");
  }

  async showHint(task, s) {
    const token = this.hintToken ?? 0;
    const live = () => this.hintToken === token && !this.stale(s);
    const hand = el("ghost-hand");
    const objOf = (id) => el("objects").querySelector(`[data-id="${id}"]`);
    const centerOf = (elm) => {
      const r = elm.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    };
    const placeInstant = (pos) => {
      hand.style.transition = "none";
      hand.style.left = `${pos.x}px`;
      hand.style.top = `${pos.y}px`;
      hand.offsetHeight; // wymuś reflow, żeby kolejny ruch znów miał przejście
      hand.style.transition = "";
    };
    const moveTo = async (pos) => {
      hand.style.left = `${pos.x}px`;
      hand.style.top = `${pos.y}px`;
      await wait(650);
    };
    const tapPulse = async () => {
      hand.classList.add("tap");
      await wait(400);
      hand.classList.remove("tap");
    };

    const type = task.type ?? "tap";

    // Jedno przejście demonstracji; zwraca false, gdy dziecko zdążyło
    // zareagować (cancelHint unieważnia token) w trakcie animacji.
    const passTap = async () => {
      const obj = objOf(task.correct);
      if (!obj) return false;
      placeInstant(centerOf(obj));
      hand.classList.add("visible");
      await wait(300);
      if (!live()) return false;
      await tapPulse();
      return live();
    };

    const passSequence = async () => {
      const first = objOf(task.sequence[0]);
      if (!first) return false;
      placeInstant(centerOf(first));
      hand.classList.add("visible");
      for (const id of task.sequence) {
        if (!live()) return false;
        const obj = objOf(id);
        if (!obj) return false;
        await moveTo(centerOf(obj));
        if (!live()) return false;
        await tapPulse();
        await wait(200);
      }
      return live();
    };

    const passDrag = async () => {
      const obj = objOf(task.correct);
      if (!obj) return false;
      placeInstant(centerOf(obj));
      hand.classList.add("visible");
      await wait(300);
      if (!live()) return false;
      await tapPulse(); // "chwyt" obiektu
      if (!live()) return false;
      await moveTo(centerOf(el("npc")));
      if (!live()) return false;
      await tapPulse(); // "wręczenie" NPC
      return live();
    };

    const pass = type === "drag" ? passDrag : type === "sequence" ? passSequence : passTap;

    hand.classList.remove("hidden");
    // Duszek powtarza gest w kółko, aż dziecko samo je wykona — każda
    // prawdziwa interakcja woła cancelHint(), które unieważnia token
    // i przerywa pętlę na najbliższym sprawdzeniu live().
    while (live()) {
      const finished = await pass();
      if (!finished || !live()) break;
      hand.classList.remove("visible");
      await wait(500);
    }

    hand.classList.remove("visible");
    hand.classList.add("hidden");
  }

  async onCorrect(btn, { skipPop = false } = {}) {
    const s = this.session;
    this.locked = true;
    const reward = this.task.reward;

    // Poprawna odpowiedź na zadanie-powtórkę "spłaca" wcześniejsze pomyłki —
    // słówko przestaje się doklejać do kolejnych stref, dopóki znów się nie pomyli.
    const isReview = this.taskIndex >= (this.zone.tasks?.length ?? 0);
    if (isReview && reward?.word) {
      this.save.mistakes[reward.word] = 0;
      this.persist();
    }

    // Celebracja: taniec NPC, konfetti, fanfary, pochwała do końca.
    if (!skipPop) btn.classList.add("correct");
    el("npc").className = "npc dance";
    playSuccess();
    this.dropConfetti();
    this.addStar();

    const praise = randomOf(this.zone.successPhrases);
    this.setLine(praise);
    await speak(praise, this.voice);
    if (this.stale(s)) return;

    // Nagroda: słówko pokazuje się i jest wyraźnie wypowiadane.
    this.showReward(reward);
    await speak(reward.word, REWARD_VOICE);
    if (this.stale(s)) return;
    await wait(1200);
    if (this.stale(s)) return;

    this.hideReward();
    this.taskIndex++;
    this.showTask();
  }

  async onWrong(btn) {
    const s = this.session;
    this.locked = true;
    btn.classList.add("wrong");
    el("npc").className = "npc thinking";

    // Niewidoczne śledzenie pomyłek: to słówko staje się kandydatem do
    // powtórki na końcu jakiejś przyszłej strefy (buildReviewQueue).
    const word = this.task.reward?.word;
    if (word) {
      this.save.mistakes[word] = (this.save.mistakes[word] ?? 0) + 1;
      this.persist();
    }

    const phrase = randomOf(this.zone.retryPhrases);
    this.setLine(phrase);
    playRetry();
    await speak(phrase, this.voice);
    if (this.stale(s)) return;
    await wait(500);
    if (this.stale(s)) return;

    // Łagodna próba ponowna — ta sama instrukcja wraca, zero kary.
    btn.classList.remove("wrong");
    el("npc").className = "npc";
    this.setLine(this.task.instruction);

    // Kaŝludo: po pomyłce chmurki odpływają i dziecko dostaje nowy
    // podgląd — dopiero potem wszystko znów się chowa.
    if (this.task.type === "memory") {
      this.uncoverMemory();
      await speak(this.task.instruction, this.voice);
      if (this.stale(s)) return;
      await wait(MEMORY_PEEK_MS);
      if (this.stale(s)) return;
      this.coverMemory();
      this.locked = false;
      return;
    }

    this.locked = false;
    speak(this.task.instruction, this.voice);
  }

  addStar() {
    this.save.stars++;
    this.sessionStars++;
    this.persist();
    this.updateHud();
  }

  updateHud() {
    el("star-count").textContent = this.balance;
    el("avatar-chip").innerHTML = this.save.avatar ? avatarArt(this.save.avatar) : "";
  }

  showReward(reward) {
    if (!reward) return;
    if (!this.save.words.some((w) => w.word === reward.word)) {
      this.save.words.push(reward);
      this.persist();
      this.renderSkillSpot(); // nowe słówko mogło właśnie odblokować akcję
    }
    setGlyph(el("reward-emoji"), reward.emoji);
    el("reward-word").textContent = reward.word;
    el("reward-toast").classList.remove("hidden");
  }

  // ---------- Słowa jako umiejętności (zone.skill) ----------
  // Na scenie wisi przycisk akcji: ❓ dopóki dziecko nie zna wymaganego
  // słówka, potem emoji akcji (pulsuje). Pierwsze użycie daje gwiazdkę
  // i słówko-nagrodę; kolejne stuknięcia powtarzają samą scenkę.

  renderSkillSpot() {
    const spot = el("btn-skill");
    const sk = this.zone?.skill;
    if (!sk) {
      spot.classList.add("hidden");
      return;
    }
    const unlocked = this.hasWord(sk.word);
    spot.classList.remove("hidden");
    spot.classList.toggle("locked", !unlocked);
    const art = unlocked ? objSceneArt(sk.emoji) : objArt("❓");
    if (art) spot.innerHTML = art;
    else spot.textContent = unlocked ? sk.emoji : "❓";
  }

  async onSkillTap() {
    if (this.locked || !this.active || !this.zone?.skill || !this.task) return;
    const s = this.session;
    const sk = this.zone.skill;
    this.locked = true;
    playTap();

    // Słówko jeszcze nieznane: tajemnicza, łagodna zachęta i powrót do zadania.
    if (!this.hasWord(sk.word)) {
      el("npc").className = "npc thinking";
      this.setLine(sk.lockedLine);
      await speak(sk.lockedLine, this.voice);
      if (this.stale(s)) return;
      await wait(400);
      if (this.stale(s)) return;
      el("npc").className = "npc";
      this.setLine(this.task.instruction);
      this.locked = false;
      return;
    }

    // Scenka: pokazujemy "before" i czekamy na stuknięcie dziecka — nic nie
    // dzieje się samo, dopiero jego dotyk uruchamia przemianę.
    this.setLine(sk.line);
    el("npc").className = "npc happy";
    el("objects").innerHTML =
      `<button id="skill-scene" class="skill-scene" aria-label="ago">${objSceneArt(sk.before) ?? sk.before}</button>`;
    const scene = el("skill-scene");
    // Nasłuch podłączony NATYCHMIAST (nie po mowie) — dziecko może stuknąć
    // scenkę, zanim NPC skończy mówić, i to wciąż ma zadziałać.
    const tapped = new Promise((resolve) => scene.addEventListener("pointerdown", resolve, { once: true }));
    await speak(sk.line, this.voice);
    if (this.stale(s)) return;

    await tapped;
    if (this.stale(s)) return;

    playTap();
    scene.classList.add("transform");
    const after = objSceneArt(sk.after);
    if (after) scene.innerHTML = after;
    else scene.textContent = sk.after;
    playSuccess();
    this.dropConfetti();
    el("npc").className = "npc dance";
    this.setLine(sk.praise);

    const first = !this.save.skillsDone[this.zone.id];
    if (first) {
      this.save.skillsDone[this.zone.id] = true;
      this.addStar();
    }
    await speak(sk.praise, this.voice);
    if (this.stale(s)) return;

    if (first && sk.reward) {
      this.showReward(sk.reward);
      await speak(sk.reward.word, REWARD_VOICE);
      if (this.stale(s)) return;
      await wait(1200);
      if (this.stale(s)) return;
      this.hideReward();
    } else {
      await wait(800);
      if (this.stale(s)) return;
    }
    this.showTask(); // z powrotem do bieżącego zadania
  }

  hideReward() {
    el("reward-toast").classList.add("hidden");
  }

  dropConfetti() {
    for (let i = 0; i < 12; i++) {
      const piece = document.createElement("div");
      piece.className = "falling-star";
      piece.innerHTML = randomOf(CONFETTI);
      piece.style.left = `${5 + Math.random() * 90}%`;
      piece.style.animationDelay = `${Math.random() * 0.6}s`;
      el("app").appendChild(piece);
      setTimeout(() => piece.remove(), 2400);
    }
  }

  async finishZone() {
    if (!this.active) return;
    const s = this.session;
    if (this.zone.catch) {
      el("btn-skill").classList.add("hidden");
      await runCatch(this, this.zone, this.strings.numbers);
      if (this.stale(s)) return;
    }
    const prev = this.save.zones[this.zone.id] ?? { done: false, stars: 0 };
    this.save.zones[this.zone.id] = {
      done: true,
      stars: Math.max(prev.stars, this.sessionStars),
    };
    this.persist();

    el("win-npc").innerHTML = `<span>${avatarFigure(this.save.avatar)}</span><span>${npcFull(this.zone.npc.id)}</span>`;
    el("win-title").textContent = this.strings.winTitle;
    el("win-text").textContent = this.zone.winText;
    el("win-stars").innerHTML = starIcon(30).repeat(Math.min(this.sessionStars, 10));
    playSuccess();
    this.dropConfetti();
    this.onWin?.();
    speak(`${this.strings.winTitle} ${this.zone.winText}`, this.voice);
  }

  replay() {
    this.taskIndex = 0;
    this.sessionStars = 0;
    this.active = true;
    this.session++;
    this.reviewQueue = this.buildReviewQueue();
    this.renderSkillSpot();
    this.showTask();
  }
}
