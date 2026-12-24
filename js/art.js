// Grafika interfejsu i bajki wprowadzającej. Postacie są w characters.js,
// malowane tła w scenes.js i paint.js, ikony przedmiotów w objArt.js.

import { avatarFull, avatarInner, avatarPortrait, npcArt, npcFull } from "./characters.js";

export { npcArt, npcFull };

const SVG = (inner, style = "") =>
  `<svg viewBox="0 0 240 240" ${style ? `style="${style}"` : ""} aria-hidden="true">${inner}</svg>`;

// ---------- Awatary ----------

export const AVATAR_TYPES = [
  { id: "knabo", name: "knabo", defaultColor: "#7a4a2b" },
  { id: "knabino", name: "knabino", defaultColor: "#e8b23d" },
  { id: "kato", name: "kato", defaultColor: "#d95f2b" },
  { id: "hundo", name: "hundo", defaultColor: "#7a4a2b" },
  { id: "unikorno", name: "unikorno", defaultColor: "#e0648a" },
  { id: "dino", name: "dino", defaultColor: "#58a86a" },
];

// Nazwy kolorów po esperancku — wybór koloru to też mini-lekcja słówek.
export const AVATAR_COLORS = [
  { id: "bruna", hex: "#7a4a2b" },
  { id: "ora", hex: "#e8b23d" },
  { id: "ruĝa", hex: "#d95f2b" },
  { id: "rozkolora", hex: "#e0648a" },
  { id: "blua", hex: "#4fa7d8" },
  { id: "verda", hex: "#58a86a" },
];

// Stare zapisy trzymały awatar jako emoji — mapujemy na nowy format,
// żeby nikt nie stracił postaci przy aktualizacji.
const LEGACY_AVATARS = {
  "🧒": { type: "knabo", color: "#7a4a2b" },
  "👧": { type: "knabino", color: "#7a4a2b" },
  "👦": { type: "knabo", color: "#e8b23d" },
  "🐱": { type: "kato", color: "#d95f2b" },
  "🐶": { type: "hundo", color: "#7a4a2b" },
  "🦄": { type: "unikorno", color: "#e0648a" },
  "🐼": { type: "kato", color: "#4fa7d8" },
  "🦖": { type: "dino", color: "#58a86a" },
};

export function migrateAvatar(avatar) {
  if (!avatar) return null;
  if (typeof avatar === "string") return { type: "knabo", color: "#7a4a2b", ...LEGACY_AVATARS[avatar], wear: {} };
  if (avatar.type && avatar.color) return { wear: {}, ...avatar };
  return null;
}

const orDefault = (avatar) => migrateAvatar(avatar) ?? { type: "knabo", color: "#7a4a2b", wear: {} };

export const avatarBody = (avatar) => avatarInner(orDefault(avatar));
export const avatarArt = (avatar) => avatarPortrait(orDefault(avatar)); // popiersie
export const avatarFigure = (avatar, shadow) => avatarFull(orDefault(avatar), shadow); // cała postać

// ---------- Sceny bajki wprowadzającej ----------

const CLOUDS = `
  <g fill="#ffffff" opacity="0.85">
    <ellipse cx="46" cy="52" rx="30" ry="12"/>
    <ellipse cx="68" cy="43" rx="19" ry="10"/>
    <ellipse cx="196" cy="80" rx="24" ry="10"/>
    <ellipse cx="212" cy="72" rx="14" ry="8"/>
  </g>`;

function balloonBody(scale = 1, dx = 0, dy = 0) {
  return `
  <g transform="translate(${dx},${dy}) scale(${scale})">
    <path d="M120,14 Q198,20 194,92 Q190,138 148,166 L148,180 L92,180 L92,166 Q50,138 46,92 Q42,20 120,14 Z"
          fill="url(#g-balloon)" stroke="#a83a2a" stroke-width="2" stroke-opacity="0.6"/>
    <path d="M96,20 Q74,70 96,162 Q104,172 110,176 Q92,110 104,18 Z" fill="#fbf0dd" opacity="0.9"/>
    <path d="M144,20 Q166,70 144,162 Q136,172 130,176 Q148,110 136,18 Z" fill="#f2b23d" opacity="0.9"/>
    <path d="M92,166 L98,206 M148,166 L142,206" stroke="#8a6136" stroke-width="2.4"/>
    <rect x="92" y="202" width="56" height="32" rx="8" fill="url(#g-basket)" stroke="#7a5730" stroke-width="2"/>
    <path d="M92,212 L148,212 M92,222 L148,222 M106,202 L106,234 M120,202 L120,234 M134,202 L134,234"
          stroke="#7a5730" stroke-width="1.6" opacity="0.6"/>
  </g>`;
}

function sceneStarBook() {
  return `
  <g>
    <path d="M44,152 Q82,132 118,150 L118,200 Q82,184 44,200 Z" fill="#fdf6e8" stroke="#cbb98e" stroke-width="2"/>
    <path d="M196,152 Q158,132 122,150 L122,200 Q158,184 196,200 Z" fill="#fdf6e8" stroke="#cbb98e" stroke-width="2"/>
    <path d="M56,160 Q84,146 108,158 M56,172 Q84,158 108,170 M132,158 Q156,146 184,160 M132,170 Q156,158 184,172"
          fill="none" stroke="#cbb98e" stroke-width="2" opacity="0.7"/>
  </g>
  <path d="M120,38 L131,66 L161,68 L138,88 L145,118 L120,101 L95,118 L102,88 L79,68 L109,66 Z"
        fill="url(#g-gold)" stroke="#b57a18" stroke-width="2" stroke-linejoin="round"/>
  <path d="M70,52 l2.4,5.8 5.8,2.4 -5.8,2.4 -2.4,5.8 -2.4,-5.8 -5.8,-2.4 5.8,-2.4 Z" fill="url(#g-gold)"/>
  <path d="M176,96 l2,4.8 4.8,2 -4.8,2 -2,4.8 -2,-4.8 -4.8,-2 4.8,-2 Z" fill="url(#g-gold)"/>`;
}

function sceneSparkle() {
  return `
  <path d="M120,44 L131,90 L176,101 L131,112 L120,158 L109,112 L64,101 L109,90 Z"
        fill="url(#g-gold)" stroke="#b57a18" stroke-width="2" stroke-linejoin="round"/>
  <path d="M64,160 l4,9.6 9.6,4 -9.6,4 -4,9.6 -4,-9.6 -9.6,-4 9.6,-4 Z" fill="url(#g-gold)"/>
  <path d="M178,150 l3.2,7.7 7.7,3.2 -7.7,3.2 -3.2,7.7 -3.2,-7.7 -7.7,-3.2 7.7,-3.2 Z" fill="url(#g-gold)"/>`;
}

export function sceneArt(scene, avatar) {
  switch (scene) {
    case "balloon":
      return SVG(CLOUDS + balloonBody(0.92, 10, 4));
    case "balloon-sea":
      return SVG(CLOUDS + balloonBody(0.7, 36, 10));
    case "fox":
      return npcFull("vulpo");
    case "star-book":
      return SVG(sceneStarBook());
    case "sparkle":
      return SVG(sceneSparkle());
    case "flight": {
      const a = migrateAvatar(avatar) ?? { type: "knabo", color: "#7a4a2b" };
      // Awatar wystaje zza burty kosza balonu — kosz rysowany PO awatarze.
      return SVG(
        CLOUDS +
        `<g transform="scale(0.98) translate(2,0)">
          <path d="M120,14 Q198,20 194,92 Q190,138 148,166 L148,180 L92,180 L92,166 Q50,138 46,92 Q42,20 120,14 Z"
                fill="url(#g-balloon)" stroke="#a83a2a" stroke-width="2" stroke-opacity="0.6"/>
          <path d="M96,20 Q74,70 96,162 Q104,172 110,176 Q92,110 104,18 Z" fill="#fbf0dd" opacity="0.9"/>
          <path d="M144,20 Q166,70 144,162 Q136,172 130,176 Q148,110 136,18 Z" fill="#f2b23d" opacity="0.9"/>
          <path d="M92,166 L98,206 M148,166 L142,206" stroke="#8a6136" stroke-width="2.4"/>
        </g>
        <g transform="translate(75,126) scale(0.375)">${avatarBody(a)}</g>
        <g>
          <rect x="92" y="202" width="56" height="32" rx="8" fill="url(#g-basket)" stroke="#7a5730" stroke-width="2"/>
          <path d="M92,212 L148,212 M92,222 L148,222 M106,202 L106,234 M120,202 L120,234 M134,202 L134,234"
                stroke="#7a5730" stroke-width="1.6" opacity="0.6"/>
        </g>`,
        `--hair:${a.color}`
      );
    }
    default:
      return SVG(sceneSparkle());
  }
}

// Balon z awatarem w koszu — scena przylotu na mapę (bez chmur,
// bo leci NAD prawdziwą mapą). Kosz rysowany PO awatarze (zasłania tułów).
export function balloonWithAvatar(avatar) {
  const a = migrateAvatar(avatar) ?? { type: "knabo", color: "#7a4a2b" };
  return SVG(
    `<g>
      <path d="M120,14 Q198,20 194,92 Q190,138 148,166 L148,180 L92,180 L92,166 Q50,138 46,92 Q42,20 120,14 Z"
            fill="url(#g-balloon)" stroke="#a83a2a" stroke-width="2" stroke-opacity="0.6"/>
      <path d="M96,20 Q74,70 96,162 Q104,172 110,176 Q92,110 104,18 Z" fill="#fbf0dd" opacity="0.9"/>
      <path d="M144,20 Q166,70 144,162 Q136,172 130,176 Q148,110 136,18 Z" fill="#f2b23d" opacity="0.9"/>
      <path d="M92,166 L98,206 M148,166 L142,206" stroke="#8a6136" stroke-width="2.4"/>
    </g>
    <g transform="translate(75,126) scale(0.375)">${avatarBody(a)}</g>
    <g>
      <rect x="92" y="202" width="56" height="32" rx="8" fill="url(#g-basket)" stroke="#7a5730" stroke-width="2"/>
      <path d="M92,212 L148,212 M92,222 L148,222 M106,202 L106,234 M120,202 L120,234 M134,202 L134,234"
            stroke="#7a5730" stroke-width="1.6" opacity="0.6"/>
    </g>`,
    `--hair:${a.color}`
  );
}

// ---------- Ikony interfejsu (przyciski, nagłówki) ----------
// Małe, ostre (bez filtra akwarelowego — w 24–30 px drżenie zlewa się
// w rozmycie), ale w palecie i duchu reszty grafiki.

const UI_ICONS = {
  hanger: { vb: "0 0 24 24", body: `
    <path d="M8,3.5 L3,6 L1.5,11 L5,12 L5,21 L19,21 L19,12 L22.5,11 L21,6 L16,3.5 Q12,7.5 8,3.5 Z" fill="url(#c-shirt)" stroke="#a8323f" stroke-width="1.1" stroke-linejoin="round"/>
    <path d="M12,10.5 l1.2,2.6 2.8,.3 -2.1,1.9 .6,2.8 -2.5,-1.5 -2.5,1.5 .6,-2.8 -2.1,-1.9 2.8,-.3 Z" fill="#ffe07a"/>` },
  mic: { vb: "0 0 24 24", body: `
    <rect x="8" y="2" width="8" height="13" rx="4" fill="#fff"/>
    <path d="M4.5,11 Q4.5,18.5 12,18.5 Q19.5,18.5 19.5,11 M12,18.5 V22 M8,22 H16" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>` },
  next: { vb: "0 0 24 24", body: `<path d="M8,4 L17,12 L8,20" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>` },
  check: { vb: "0 0 24 24", body: `<path d="M4,13 L10,19 L20,6" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>` },
  close: { vb: "0 0 24 24", body: `<path d="M6,6 L18,18 M18,6 L6,18" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>` },
  garden: { vb: "0 0 24 24", body: `
    <path d="M12,22 V12" stroke="#3f8a3c" stroke-width="2.4" stroke-linecap="round"/><path d="M12,19 Q5,19 4,13 Q11,13 12,19 Z M12,17 Q19,17 20,11 Q13,11 12,17 Z" fill="#6cc04f"/>
    <g fill="#ff86b4"><circle cx="12" cy="3.6" r="3"/><circle cx="15.6" cy="6.3" r="3"/><circle cx="14.2" cy="10.4" r="3"/><circle cx="9.8" cy="10.4" r="3"/><circle cx="8.4" cy="6.3" r="3"/></g><circle cx="12" cy="7.3" r="2.5" fill="#ffd34e"/>` },
  island: { vb: "0 0 24 24", body: `
    <path d="M2.5,17.5 Q12,13.5 21.5,17.5 Q21,20.5 12,20.5 Q3,20.5 2.5,17.5 Z" fill="#ecd28f" stroke="#c9a15c" stroke-width="1.2"/>
    <path d="M14.5,16 Q15.5,11 13.5,7" fill="none" stroke="#8a5a34" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M13.5,7 Q9.5,5.5 7.5,8 Q11,8.5 13.5,7 Z" fill="#58a86a"/>
    <path d="M13.5,7 Q17.5,5 19.5,7.5 Q16,8.5 13.5,7 Z" fill="#6cb87b"/>
    <path d="M13.5,7 Q13,3.5 16,2.5 Q16.5,5.5 13.5,7 Z" fill="#58a86a"/>
    <path d="M2,22 q1.5,-1 3,0 q1.5,1 3,0 M16,22 q1.5,-1 3,0 q1.5,1 3,0" fill="none" stroke="#7fc4c9" stroke-width="1.3" stroke-linecap="round"/>` },
  book: { vb: "0 0 24 24", body: `
    <path d="M12,5 Q7,2.5 2.5,4 L2.5,18 Q7,16.5 12,19 Q17,16.5 21.5,18 L21.5,4 Q17,2.5 12,5 Z"
          fill="#fdf6e8" stroke="#c9a86e" stroke-width="1.3"/>
    <path d="M12,5 L12,19" stroke="#c9a86e" stroke-width="1.2"/>
    <path d="M5,8 Q8.5,7 10,8 M5,11.5 Q8.5,10.5 10,11.5 M14,8 Q17.5,7 19,8 M14,11.5 Q17.5,10.5 19,11.5"
          fill="none" stroke="#c9a86e" stroke-width="1" opacity="0.8"/>` },
  scroll: { vb: "0 0 24 24", body: `
    <rect x="5" y="4" width="14" height="16" rx="2" fill="#f6e7c8" stroke="#c9a86e" stroke-width="1.3"/>
    <ellipse cx="12" cy="4.4" rx="7" ry="2.1" fill="#e8d3a8" stroke="#c9a86e" stroke-width="1.1"/>
    <ellipse cx="12" cy="19.6" rx="7" ry="2.1" fill="#e8d3a8" stroke="#c9a86e" stroke-width="1.1"/>
    <path d="M8,9.5 L16,9.5 M8,13 L16,13 M8,16.5 L13,16.5" stroke="#a98a58" stroke-width="1.2" stroke-linecap="round"/>` },
  gear: { vb: "0 0 24 24", body: `
    <g fill="#8b93b8">
      <rect x="10.6" y="1.5" width="2.8" height="21" rx="1.2"/>
      <rect x="10.6" y="1.5" width="2.8" height="21" rx="1.2" transform="rotate(45 12 12)"/>
      <rect x="10.6" y="1.5" width="2.8" height="21" rx="1.2" transform="rotate(90 12 12)"/>
      <rect x="10.6" y="1.5" width="2.8" height="21" rx="1.2" transform="rotate(135 12 12)"/>
    </g>
    <circle cx="12" cy="12" r="6.5" fill="#8b93b8" stroke="#5a628c" stroke-width="1.4"/>
    <circle cx="12" cy="12" r="2.6" fill="#fdf6e8" stroke="#5a628c" stroke-width="1.2"/>` },
  speaker: { vb: "0 0 24 24", body: `
    <path d="M3,9.5 L7,9.5 L12,4.5 L12,19.5 L7,14.5 L3,14.5 Z"
          fill="#e0a63c" stroke="#b57a18" stroke-width="1.3" stroke-linejoin="round"/>
    <path d="M15,9 Q17,12 15,15 M17.5,6.5 Q21,12 17.5,17.5" fill="none" stroke="#b57a18" stroke-width="1.6" stroke-linecap="round"/>` },
  replay: { vb: "0 0 24 24", body: `
    <path d="M12,4 A8,8 0 1 0 20,12" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M12,0.8 L17.5,4 L12,7.2 Z" fill="#fff"/>` },
  play: { vb: "0 0 24 24", body: `
    <path d="M7,4.5 L19.5,12 L7,19.5 Z" fill="#fff" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/>` },
  party: { vb: "0 0 24 24", body: `
    <path d="M3.5,20.5 L8,9.5 L14.5,16 Z" fill="#e0a63c" stroke="#b57a18" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M5.5,15 L10,19.5 M7,12 L12.5,17.5" stroke="#c9992e" stroke-width="1" opacity="0.7"/>
    <circle cx="16" cy="6" r="1.4" fill="#e04b3b"/>
    <circle cx="20.5" cy="10" r="1.2" fill="#4fa7d8"/>
    <circle cx="12" cy="3.5" r="1.1" fill="#58a86a"/>
    <path d="M17.5,13.5 q1.5,-1 1,-2.5 M12.5,8.5 q0.5,-2 -1,-3 M20,3.5 q-1.5,0.5 -2.5,-0.5"
          fill="none" stroke="#e0648a" stroke-width="1.2" stroke-linecap="round"/>` },
  hand: { vb: "0 0 100 100", body: `
    <g>
      <path d="M40,10 Q40,4 47,4 Q54,4 54,12 L54,42 Q62,38 72,42 Q84,47 80,60 Q74,84 52,86 Q30,86 26,64 L24,52 Q23,42 32,44 L40,46 Z"
            fill="#f0c398" stroke="#cfa06b" stroke-width="3"/>
      <path d="M54,46 Q60,44 66,47 M56,56 Q64,54 70,57" stroke="#cfa06b" stroke-width="2" fill="none" opacity="0.7"/>
    </g>` },
};

export function uiIcon(name, size = 24) {
  const ic = UI_ICONS[name];
  if (!ic) return "";
  return `<svg viewBox="${ic.vb}" width="${size}" height="${size}" aria-hidden="true">${ic.body}</svg>`;
}

// ---------- Ikonki statusu (mapa) ----------

const STAR_D = "M0,-10 L2.5,-3.4 L9.5,-3.1 L4,1.3 L5.9,8.1 L0,4.2 L-5.9,8.1 L-4,1.3 L-9.5,-3.1 L-2.5,-3.4 Z";

export function starIcon(size = 14) {
  return `<svg viewBox="-11 -11 22 22" width="${size}" height="${size}" aria-hidden="true">
    <path d="${STAR_D}" fill="url(#g-gold)" stroke="#b57a18" stroke-width="1.4" stroke-linejoin="round"/>
  </svg>`;
}

export function sparkIcon(size = 14) {
  return `<svg viewBox="-11 -11 22 22" width="${size}" height="${size}" aria-hidden="true">
    <path d="M0,-10 L2.6,-2.6 L10,0 L2.6,2.6 L0,10 L-2.6,2.6 L-10,0 L-2.6,-2.6 Z"
          fill="url(#g-gold)" stroke="#b57a18" stroke-width="1.2" stroke-linejoin="round"/>
  </svg>`;
}

export function lockIcon(size = 15) {
  return `<svg viewBox="-11 -11 22 22" width="${size}" height="${size}" aria-hidden="true">
    <path d="M-5,-1 L-5,-4.5 A5,5 0 0 1 5,-4.5 L5,-1" fill="none" stroke="#7a6a4c" stroke-width="2.6" stroke-linecap="round"/>
    <rect x="-8" y="-1" width="16" height="11.5" rx="3.4" fill="#8a7a5a" stroke="#6b5b3e" stroke-width="1.2"/>
    <circle cx="0" cy="4" r="2" fill="#fdf6e8"/>
  </svg>`;
}
