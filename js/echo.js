// Papuga-echo: dziecko mówi słówko, a Papago powtarza je JEGO głosem,
// tylko wyższym. Nic nie oceniamy i nic nie wychodzi z telefonu — nagranie
// żyje w pamięci do chwili odtworzenia, a mikrofon gaśnie po zamknięciu.

import { speak, stopSpeech, playTap, REWARD_VOICE } from "./audio.js";
import { npcFull } from "./art.js";
import { objArt } from "./objArt.js";
import { mountScene } from "./scenes.js";

const el = (id) => document.getElementById(id);
const PAPAGO = { rate: 1.15, pitch: 1.8 };
const MAX_MS = 4000; // najdłuższe nagranie
const QUIET_MS = 700; // tyle ciszy po słowie kończy nagranie
const LOUD = 0.045;
const PITCH = 1.45;

let stream = null;
let ctx = null;
let token = 0;
let list = [];
let idx = 0;
let busy = false;
let player = null;

export function initEcho({ strings, ui, onClose }) {
  const papago = el("echo-papago");
  papago.innerHTML = npcFull("papago");
  const mic = el("btn-echo-mic");

  const mood = (cls) => { papago.className = `echo-papago ${cls}`; };
  const show = () => {
    el("echo-emoji").innerHTML = objArt(list[idx].emoji) ?? list[idx].emoji;
    el("echo-word").textContent = list[idx].word;
    el("echo-note").classList.add("hidden");
  };
  const note = (text) => {
    el("echo-note").textContent = text;
    el("echo-note").classList.remove("hidden");
  };
  const say = async (withPrompt) => {
    const t = ++token;
    mic.classList.remove("ready");
    if (withPrompt) {
      mood("talking");
      await speak(strings.echoPrompt, PAPAGO);
      if (t !== token) return;
    }
    mood("");
    await speak(list[idx].word, REWARD_VOICE);
    if (t === token) mic.classList.add("ready");
  };

  async function record() {
    const t = ++token;
    const live = () => t === token;
    stopSpeech();
    player?.stop();
    playTap();
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return note(ui.micMissing);
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx ??= new AC();
    ctx.resume(); // synchronicznie w geście — wymóg iOS
    mic.classList.remove("ready");
    try {
      stream ??= await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    } catch {
      return note(ui.micDenied);
    }
    if (!live()) return closeMic();
    el("echo-note").classList.add("hidden");

    busy = true;
    mic.classList.add("rec");
    mood("listening");
    const src = ctx.createMediaStreamSource(stream);
    const meter = ctx.createAnalyser();
    meter.fftSize = 1024;
    src.connect(meter);
    const buf = new Uint8Array(meter.fftSize); // wersja bajtowa działa też na starszym Safari
    const rec = new MediaRecorder(stream);
    const chunks = [];
    rec.ondataavailable = (e) => chunks.push(e.data);
    const stopped = new Promise((r) => { rec.onstop = r; });
    rec.start();
    const t0 = performance.now();
    let heardAt = 0;
    await new Promise((resolve) => {
      const tick = () => {
        meter.getByteTimeDomainData(buf);
        let sum = 0;
        for (const v of buf) sum += ((v - 128) / 128) ** 2;
        const level = Math.sqrt(sum / buf.length);
        mic.style.setProperty("--level", Math.min(1, level * 6).toFixed(2));
        const now = performance.now();
        if (level > LOUD) heardAt = now;
        if (!live() || now - t0 > MAX_MS || (heardAt && now - heardAt > QUIET_MS && now - t0 > 900)) resolve();
        else setTimeout(tick, 40);
      };
      tick();
    });
    rec.stop();
    await stopped;
    src.disconnect();
    busy = false;
    mic.classList.remove("rec");
    mic.style.removeProperty("--level");
    if (!live()) return;

    let clip = null;
    try {
      const data = await new Blob(chunks, { type: rec.mimeType }).arrayBuffer();
      clip = await new Promise((ok, no) => ctx.decodeAudioData(data, ok, no));
    } catch { /* puste nagranie traktujemy jak ciszę */ }
    if (!live()) return;
    const part = clip && voicedPart(clip);
    if (!part) {
      mood("talking");
      await speak(strings.echoSilent, PAPAGO);
      if (!live()) return;
      mood("");
      mic.classList.add("ready");
      return;
    }
    mood("talking dancing");
    await play(clip, part);
    if (!live()) return;
    mood("");
    mic.classList.add("ready");
  }

  function play(clip, { from, to, peak }) {
    return new Promise((resolve) => {
      const src = ctx.createBufferSource();
      const gain = ctx.createGain();
      src.buffer = clip;
      src.playbackRate.value = PITCH;
      gain.gain.value = Math.min(6, 0.9 / peak);
      src.connect(gain).connect(ctx.destination);
      src.onended = () => { player = null; resolve(); };
      player = src;
      src.start(0, from, to - from);
    });
  }

  function closeMic() {
    stream?.getTracks().forEach((tr) => tr.stop());
    stream = null;
    busy = false;
  }

  el("btn-echo-say").addEventListener("click", () => { if (!busy) say(false); });
  el("btn-echo-next").addEventListener("click", () => {
    if (busy) return;
    playTap();
    idx = (idx + 1) % list.length;
    show();
    say(false);
  });
  mic.addEventListener("click", () => { if (!busy) record(); });
  el("btn-close-echo").addEventListener("click", () => {
    token++;
    stopSpeech();
    player?.stop();
    closeMic();
    mood("");
    mic.className = "mic-button";
    el("echo-screen").classList.add("hidden");
    onClose?.();
  });

  // words: słówka dziecka, start: od którego zacząć (domyślnie "papago")
  return function openEcho(words, start = null) {
    list = [{ word: strings.parrot, emoji: "🦜" }, ...words.filter((w) => w.word !== strings.parrot)];
    idx = Math.max(0, start ? list.findIndex((w) => w.word === start) : 0);
    el("echo-screen").classList.remove("hidden");
    mountScene(el("echo-bg"), null, "arbaro");
    show();
    say(true);
  };
}

// Wycina ciszę z początku i końca; null, gdy nic głośniejszego nie padło.
function voicedPart(clip) {
  const d = clip.getChannelData(0);
  const step = Math.floor(clip.sampleRate * 0.02);
  let first = -1;
  let last = -1;
  let peak = 0;
  for (let i = 0; i + step < d.length; i += step) {
    let m = 0;
    for (let j = i; j < i + step; j++) m = Math.max(m, Math.abs(d[j]));
    if (m > 0.05) { if (first < 0) first = i; last = i + step; }
    peak = Math.max(peak, m);
  }
  if (first < 0) return null;
  const pad = clip.sampleRate * 0.08;
  return { from: Math.max(0, first - pad) / clip.sampleRate, to: Math.min(d.length, last + pad) / clip.sampleRate, peak };
}
