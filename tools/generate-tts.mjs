#!/usr/bin/env node
// Generuje nagrania lektorskie (mp3) przez Google Gemini TTS dla wszystkich kwestii
// gry i zapisuje js/data/audioManifest.js, którą js/audio.js odczytuje
// w runtime: jeśli dla danej pary (tekst, profil głosu) istnieje nagranie,
// gra odtwarza JE zamiast syntezy Web Speech — Web Speech zostaje jako
// fallback dla wszystkiego, co nie zostało (jeszcze) nagrane.
//
// Użycie:
//   GOOGLE_TTS_API_KEY=... node tools/generate-tts.mjs     # wymaga też ffmpeg
//   node tools/generate-tts.mjs --dry-run   # lista fraz, bez wywołań API
//   node tools/generate-tts.mjs --regen "ĵ|sciur|donaco"
//     # wymuś PONOWNE nagranie fraz pasujących do regexa
//   node tools/generate-tts.mjs --all       # nagraj od nowa wszystko
//
// W sesji chmurowej klucz dokleja proxy: GOOGLE_TTS_API_KEY=x NODE_USE_ENV_PROXY=1
//
// Bezpieczne do przerwania i ponownego uruchomienia — pomija kwestie, dla
// których plik mp3 już istnieje na dysku i jest wpisany w manifeście.

import { writeFile, mkdir, stat, rm } from "node:fs/promises";
import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { ZONES } from "../js/data/zones.js";
import { STORY } from "../js/data/story.js";
import { NARRATOR, REWARD_VOICE } from "../js/audio.js";
import { AVATAR_TYPES, AVATAR_COLORS } from "../js/art.js";
import { CONTENT_STRINGS } from "../js/data/i18n.js";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const AUDIO_DIR = path.join(ROOT, "assets", "audio");
const MANIFEST_PATH = path.join(ROOT, "js", "data", "audioManifest.js");

// Limit na zwykłym koncie to 100 nagrań DZIENNIE na model, dlatego role są
// podzielone między dwa modele (każda postać mówi zawsze z jednego). Po
// wyczerpaniu limitu skrypt kończy pracę, a kolejne uruchomienie dogrywa resztę.
const FLASH_38 = "gemini-3.8-flash-tts";
const FLASH_31 = "gemini-3.1-flash-tts-preview";
const JUDGE = process.env.GOOGLE_JUDGE_MODEL ?? "gemini-3.8-flash";
const API = "https://generativelanguage.googleapis.com/v1beta/models";
const PARALLEL = 4;
const MAX_TAKES = 3;
const PREFIX = "g-"; // nagrania Google; pliki bez niego to stare OpenAI — do wymiany

// Styl podajemy JEDNYM krótkim poleceniem "Say ..., in Esperanto:". Dłuższe
// instrukcje model czyta na głos razem z tekstem, a systemInstruction
// odrzuca (400). Bez dopisku "in Esperanto" myli "sciuro" z "ŝiuro".
const ROLES = {
  narrator: { model: FLASH_31, voice: "Sulafat", style: "in a warm, clear storyteller voice" },
  reward: { model: FLASH_38, voice: "Sulafat", style: "slowly and very clearly, like teaching a small child a new word" },
  vulpo: { model: FLASH_31, voice: "Puck", style: "as a bright, playful young fox" },
  urso: { model: FLASH_31, voice: "Algieba", style: "as a slow, deep, gentle, sleepy bear" },
  papago: { model: FLASH_31, voice: "Laomedeia", style: "as a squawky, high-pitched, cheerful parrot" },
  strigo: { model: FLASH_38, voice: "Gacrux", style: "as a calm, wise old owl, softly" },
  kankro: { model: FLASH_38, voice: "Sadachbia", style: "as a lively, energetic little crab" },
  drako: { model: FLASH_31, voice: "Algenib", style: "as a deep, dramatic but friendly dragon, slowly" },
  nubeto: { model: FLASH_38, voice: "Achernar", style: "as a soft, dreamy little cloud, slowly" },
};

// Kilka stałych kwestii interfejsu, których nie ma w zones.js/story.js —
// żyją wprost w kodzie (main.js/map.js/story.js). Trzymane tu ręcznie
// w synchronizacji; jeśli ten tekst się zmieni w kodzie, zmień go i tutaj.
const NARRATOR_UI_LINES = [
  "Ankoraŭ ne! Unue finu la alian lokon!", // map.js — kliknięcie zablokowanej strefy
  "Vi esploris la tutan Esperantion! Ĉiuj estas dankemaj al vi!", // main.js — finał wyspy
  "Kiu vi estas? Elektu!", // story.js — wybór awatara
  "Bonege! Ek al la aventuro!", // story.js — start po wyborze awatara
  "Elektu la koloron!", // story.js — wybór koloru
];

// Musi dawać IDENTYCZNY wynik co manifestKey() w js/audio.js.
function profileKey(text, profile) {
  const rate = profile.rate ?? NARRATOR.rate;
  const pitch = profile.pitch ?? NARRATOR.pitch;
  return `${rate}|${pitch}|${text}`;
}

// Slajd bajki może pożyczać głos któregoś NPC (np. Vulpo w intro) —
// dopasowanie po rate+pitch, żeby użyć TEGO SAMEGO głosu co w grze
// właściwej, zamiast generować osobne, niespójne nagranie.
function matchNpcRole(voice) {
  if (!voice) return null;
  for (const zone of Object.values(ZONES)) {
    if (zone.npc.voice.rate === voice.rate && zone.npc.voice.pitch === voice.pitch) {
      return zone.npc.id;
    }
  }
  return null;
}

// Zbiera WSZYSTKIE unikalne (tekst, rola, profil) wypowiadane w grze.
function collectPhrases() {
  const phrases = new Map(); // key -> { text, role, profile }
  const add = (text, role, profile) => {
    if (!text) return;
    const key = profileKey(text, profile);
    if (!phrases.has(key)) phrases.set(key, { text, role, profile });
  };

  for (const zone of Object.values(ZONES)) {
    const role = zone.npc.id;
    const voice = zone.npc.voice;
    add(zone.npc.greeting, role, voice);
    for (const line of zone.story ?? []) add(line, role, voice);
    add(`Bonege! ${zone.winText}`, role, voice); // dokładnie tak, jak woła finishZone()
    for (const phrase of zone.retryPhrases ?? []) add(phrase, role, voice);
    for (const phrase of zone.successPhrases ?? []) add(phrase, role, voice);
    for (const task of zone.tasks) {
      add(task.instruction, role, voice);
      if (task.reward?.word) add(task.reward.word, "reward", REWARD_VOICE);
    }
    if (zone.catch) {
      add(zone.catch.instruction, role, voice);
      add(zone.catch.done, "reward", REWARD_VOICE);
    }
    if (zone.skill) {
      add(zone.skill.line, role, voice);
      add(zone.skill.praise, role, voice);
      add(zone.skill.lockedLine, role, voice);
      if (zone.skill.reward?.word) add(zone.skill.reward.word, "reward", REWARD_VOICE);
    }
  }

  for (const slide of STORY) {
    const role = matchNpcRole(slide.voice) ?? "narrator";
    add(slide.text, role, slide.voice ?? NARRATOR);
  }

  const ui = CONTENT_STRINGS.eo;
  const papago = ZONES.arbaro.npc.voice;
  for (const n of [...ui.numbers, ui.parrot, ...Object.values(ui.clothes)]) add(n, "reward", REWARD_VOICE);
  add(ui.garden, "narrator", NARRATOR);
  add(ui.gardenHello, "narrator", NARRATOR);
  add(ui.wardrobe, "narrator", NARRATOR);
  add(ui.echoPrompt, "papago", papago);
  add(ui.echoSilent, "papago", papago);

  for (const line of NARRATOR_UI_LINES) add(line, "narrator", NARRATOR);

  // Kreator postaci wypowiada nazwy typów i kolorów jak słówka-nagrody
  // (wolno i wyraźnie) — patrz story.js.
  for (const t of AVATAR_TYPES) add(t.name, "reward", REWARD_VOICE);
  for (const c of AVATAR_COLORS) add(c.id, "reward", REWARD_VOICE);

  return [...phrases.values()];
}

// Hash z zawartości nagrania: nowe ujęcie = NOWA nazwa pliku, więc PWA nie
// podetknie starego mp3 z cache (cache'owanie nagrań jest wieczne per URL).
function hashFileName(role, mp3) {
  const hash = createHash("sha256")
    .update(mp3)
    .digest("hex")
    .slice(0, 12);
  return `${PREFIX}${role}-${hash}.mp3`;
}

async function fileExists(p) {
  try {
    await stat(p);
    return true;
  } catch {
    return false;
  }
}

async function loadExistingManifest() {
  if (!(await fileExists(MANIFEST_PATH))) return {};
  const mod = await import(`${pathToFileURL(MANIFEST_PATH).href}?t=${Date.now()}`);
  return { ...mod.AUDIO_MANIFEST };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function gemini(apiKey, model, body) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`${API}/${model}:generateContent`, {
      method: "POST",
      headers: { "x-goog-api-key": apiKey, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(120000),
    }).catch((e) => ({ ok: false, status: 0, text: async () => String(e) }));
    if (res.ok) return res.json();
    const msg = await res.text();
    if (msg.includes("PerDay")) throw Object.assign(new Error(`dzienny limit modelu ${model}`), { daily: model });
    // 429/5xx/sieć: limit bywa minutowy — czekamy i próbujemy dalej.
    if ((res.status === 429 || res.status >= 500 || res.status === 0) && attempt < 6) {
      await sleep(8000 * (attempt + 1));
      continue;
    }
    throw new Error(`Gemini ${model} ${res.status}: ${msg.slice(0, 300)}`);
  }
}

// WAV/mp3/PCM (od sekundy `from`) → mp3 z obciętą ciszą i wyrównaną głośnością.
function convert(audio, isFile, from, simple) {
  return new Promise((resolve, reject) => {
    const input = isFile ? ["-i", "pipe:0"] : ["-f", "s16le", "-ar", "24000", "-ac", "1", "-i", "pipe:0"];
    const trim = "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05";
    const ff = spawn("ffmpeg", ["-v", "error", ...input,
      "-af", `atrim=start=${from},asetpts=PTS-STARTPTS,${trim},${simple ? "" : `areverse,${trim},areverse,`}apad=pad_dur=0.12,loudnorm=I=-17:TP=-1.5:LRA=11`,
      "-ar", "24000", "-ac", "1", "-b:a", "64k", "-f", "mp3", "pipe:1"]);
    const timer = setTimeout(() => { ff.kill("SIGKILL"); reject(new Error("ffmpeg się zawiesił")); }, 20000);
    const out = [];
    const err = [];
    ff.stdout.on("data", (d) => out.push(d));
    ff.stderr.on("data", (d) => err.push(d));
    ff.on("error", reject);
    ff.on("close", (c) => clearTimeout(timer) || (c === 0 ? resolve(Buffer.concat(out)) : reject(new Error(`ffmpeg: ${Buffer.concat(err)}`))));
    ff.stdin.on("error", () => {});
    ff.stdin.end(audio);
  });
}

// ffmpeg 6.1 co jakiś czas zawiesza się już po wczytaniu dźwięku. Płatne
// ujęcie szkoda tracić, więc ponawiamy, już bez przycinania ciszy na końcu
// (areverse) — przyczyny zawieszeń nie znamy, prostszy filtr omija podejrzany.
async function toMp3(audio, isFile, from = 0) {
  for (let i = 0; ; i++) {
    try { return await convert(audio, isFile, from, i > 0); } catch (e) { if (i === 2) throw e; }
  }
}

async function generateOne(apiKey, text, role) {
  const cfg = ROLES[role];
  if (!cfg) throw new Error(`Nieznana rola głosu: "${role}" (dodaj ją do ROLES w tym skrypcie)`);
  const data = await gemini(apiKey, cfg.model, {
    contents: [{ parts: [{ text: `Say ${cfg.style}, in Esperanto: ${text}` }] }],
    generationConfig: {
      responseModalities: ["AUDIO"],
      speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: cfg.voice } } },
    },
  });
  const part = data.candidates?.[0]?.content?.parts?.find((p) => p.inlineData)?.inlineData;
  if (!part) throw new Error("Gemini nie zwrócił dźwięku");
  const raw = Buffer.from(part.data, "base64");
  return toMp3(raw, raw.subarray(0, 4).toString() === "RIFF");
}

// Kontrola jakości: osobny model słucha nagrania NIE znając oczekiwanego
// tekstu i zapisuje, co usłyszał. Różnica = zły odczyt albo zła wymowa.
// Uwaga: pytany wprost o esperanto po cichu pomija angielski wstęp.
async function hear(apiKey, mp3) {
  const data = await gemini(apiKey, JUDGE, {
    contents: [{ parts: [
      { inlineData: { mimeType: "audio/mp3", data: mp3.toString("base64") } },
      { text: "Transcribe EVERYTHING spoken in this recording from the very first second, verbatim, in whatever languages occur (possibly English, possibly Esperanto, possibly both). Do not skip or omit anything. Spell Esperanto phonetically as heard. Output only the transcription." },
    ] }],
  });
  return data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("").trim() ?? "";
}

const letters = (t) => t.toLowerCase().normalize("NFC").replace(/[^\p{L}]/gu, "");

function distance(a, b) {
  let row = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    row = next;
  }
  return row[b.length];
}

// gemini-3.8-flash-tts czyta na głos także samo polecenie ("Say slowly...,
// in Esperanto:"). Po nim robi wyraźną pauzę, więc wstęp wycinamy: próbujemy
// ciąć w najdłuższych pauzach i zostawiamy cięcie najbliższe tekstowi.
const hasIntro = (heard) => /^\W*say\b|\bin esperanto\b/i.test(heard);

function pauses(mp3) {
  return new Promise((resolve, reject) => {
    const ff = spawn("ffmpeg", ["-i", "pipe:0", "-af", "silencedetect=n=-38dB:d=0.12", "-f", "null", "-"]);
    let log = "";
    ff.stderr.on("data", (d) => (log += d));
    ff.on("error", reject);
    ff.on("close", () => {
      const at = (re) => [...log.matchAll(re)].map((m) => Number(m[1]));
      const ends = at(/silence_end: ([\d.]+)/g);
      resolve(at(/silence_start: ([\d.]+)/g).map((start, i) => ({ start, end: ends[i] ?? start })));
    });
    ff.stdin.on("error", () => {});
    ff.stdin.end(mp3);
  });
}

async function cutIntro(apiKey, mp3, text) {
  const all = await pauses(mp3);
  const spots = all.slice(0, -1) // ostatnia to cisza na końcu pliku
    .filter((p) => p.start > 2.5)
    .sort((a, b) => (b.end - b.start) - (a.end - a.start))
    .slice(0, 5);
  let best = null;
  for (const p of spots) {
    const cut = await toMp3(mp3, true, p.end - 0.06);
    const heard = await hear(apiKey, cut);
    const miss = hasIntro(heard) ? Infinity : distance(letters(text), letters(heard));
    if (!best || miss < best.miss) best = { mp3: cut, heard, miss };
    if (clean(text, miss)) break;
  }
  return best ?? { mp3, heard: "", miss: Infinity };
}

const clean = (text, miss) => miss <= letters(text).length * 0.08;

// Do MAX_TAKES ujęć; wygrywa pierwsze czyste albo najbliższe tekstowi.
async function bestTake(apiKey, text, role) {
  let best = null;
  for (let i = 0; i < MAX_TAKES; i++) {
    const mp3 = await generateOne(apiKey, text, role);
    const heard = await hear(apiKey, mp3);
    const take = hasIntro(heard)
      ? await cutIntro(apiKey, mp3, text)
      : { mp3, heard, miss: distance(letters(text), letters(heard)) };
    if (!best || take.miss < best.miss) best = take;
    if (clean(text, take.miss)) break; // jedna litera w długim zdaniu to zwykle błąd słuchacza, nie lektora
  }
  if (best.miss === Infinity) throw new Error("w nagraniu zostało angielskie polecenie");
  return best;
}

async function main() {
  const apiKey = process.env.GOOGLE_TTS_API_KEY;
  const dryRun = process.argv.includes("--dry-run");
  const all = process.argv.includes("--all");
  const regenIdx = process.argv.indexOf("--regen");
  const regenRe = regenIdx > -1 && process.argv[regenIdx + 1]
    ? new RegExp(process.argv[regenIdx + 1], "i")
    : null;
  if (!apiKey && !dryRun) {
    console.error(
      "Brak GOOGLE_TTS_API_KEY. Ustaw zmienną środowiskową albo uruchom z --dry-run,\n" +
        "żeby zobaczyć listę fraz bez wywoływania API.",
    );
    process.exit(1);
  }

  const phrases = collectPhrases();
  console.log(`Znaleziono ${phrases.length} unikalnych kwestii do nagrania (modele: ${FLASH_38}, ${FLASH_31}).\n`);

  await mkdir(AUDIO_DIR, { recursive: true });
  const manifest = await loadExistingManifest();

  let generated = 0;
  let skipped = 0;
  let failed = 0;
  const doubtful = [];

  const save = async () => {
    const live = new Set(phrases.map((p) => profileKey(p.text, p.profile)));
    const sorted = Object.fromEntries(
      Object.entries(manifest).filter(([k]) => live.has(k)).sort(([a], [b]) => a.localeCompare(b)),
    );
    await writeFile(
      MANIFEST_PATH,
      `// WYGENEROWANE przez tools/generate-tts.mjs — nie edytuj ręcznie.\n` +
        `//\n` +
        `// Klucz: "<rate>|<pitch>|<tekst>" — dokładnie tak, jak js/audio.js buduje go\n` +
        `// w runtime z argumentów speak(text, profile). Wartość: ścieżka do pliku mp3\n` +
        `// (względem katalogu głównego gry).\n` +
        `export const AUDIO_MANIFEST = ${JSON.stringify(sorted, null, 2)};\n`,
    );
  };

  const queue = [];
  for (const p of phrases) {
    const key = profileKey(p.text, p.profile);
    const old = manifest[key];
    const wanted = all || regenRe?.test(p.text);
    if (!wanted && old && path.basename(old).startsWith(PREFIX) && (await fileExists(path.join(ROOT, old)))) skipped++;
    else queue.push({ ...p, key, old });
  }

  const spent = new Set(); // modele, którym skończył się dzienny limit
  let postponed = 0;
  const worker = async () => {
    for (let job; (job = queue.shift()); ) {
      const { text, role, key, old } = job;
      if (spent.has(ROLES[role]?.model) || spent.has(JUDGE)) { postponed++; continue; }
      if (dryRun) {
        console.log(`[dry-run] ${role.padEnd(8)} ${JSON.stringify(text)}`);
        generated++;
        continue;
      }
      try {
        const { mp3, heard, miss } = await bestTake(apiKey, text, role);
        const relPath = `assets/audio/${hashFileName(role, mp3)}`;
        await writeFile(path.join(ROOT, relPath), mp3);
        manifest[key] = relPath;
        generated++;
        console.log(`${miss ? "?" : "✓"} ${role}: ${text}${miss ? `   ← słychać: ${heard}` : ""}`);
        if (miss) doubtful.push(`${role}: ${text} ← ${heard}`);
        await save();
        if (old && old !== relPath) await rm(path.join(ROOT, old), { force: true });
      } catch (err) {
        if (err.daily) { spent.add(err.daily); postponed++; continue; }
        console.error(`  ❌ ${text}: ${err.message}`);
        failed++;
      }
    }
  };
  await Promise.all(Array.from({ length: PARALLEL }, worker));
  if (!dryRun) await save();
  if (postponed) console.log(`\nDzienny limit wyczerpany (${[...spent].join(", ")}): ${postponed} kwestii czeka na kolejne uruchomienie.`);
  if (doubtful.length) console.log(`\nDo odsłuchu przez człowieka (${doubtful.length}):\n${doubtful.join("\n")}`);

  console.log(`\nGotowe: ${generated} wygenerowane${dryRun ? "/zaplanowane" : ""}, ${skipped} pominięte (już istnieją), ${failed} błędów.`);
  if (failed) process.exitCode = 1;
}

main();
