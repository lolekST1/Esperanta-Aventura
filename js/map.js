// Mapa wyspy Esperantio — malowana plansza ze strefami, krętą drogą
// i awatarem, który fizycznie IDZIE po drodze między strefami (animacja
// wzdłuż krzywej, nie prosty przeskok). Strefy odblokowują się po kolei.
//
// Pozycje stref (zone.map) mają x w 0–100 i y w 0–160: ten sam układ,
// w którym js/mapArt.js maluje wyspę, więc droga zawsze trafia w znaczniki.

import { speak, playRetry, playTap } from "./audio.js";
import { npcArt, avatarFigure, starIcon, sparkIcon, lockIcon, uiIcon, balloonWithAvatar } from "./art.js";
import { paintMap } from "./mapArt.js";

const MAP_H = 160;
const GARDEN = { x: 75, y: 145 };

// Awatar stoi obok znacznika strefy, żeby nie zasłaniać jego etykiety.
const SIDE = { x: 12.5, y: 1 };

const el = (id) => document.getElementById(id);

// ---------- Kręta droga ----------
// Przez punkty stref (w kolejności odblokowywania) prowadzimy gładką
// krzywą Catmull-Rom, a między każdą parą stref wstawiamy dodatkowy punkt
// odsunięty w bok od prostej — dzięki temu droga meandruje jak wiejska
// ścieżka. Odchylenia są deterministyczne, mapa zawsze wygląda tak samo.

function roadPoints(zones, zoneOrder) {
  const stops = zoneOrder.map((id) => zones[id].map);
  const pts = [];
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i];
    const b = stops[i + 1];
    pts.push(a);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const k = Math.min(len * 0.18, 6) * (i % 2 === 0 ? 1 : -1);
    pts.push({
      x: (a.x + b.x) / 2 + (-dy / len) * k,
      y: (a.y + b.y) / 2 + (dx / len) * k,
    });
  }
  pts.push(stops[stops.length - 1]);
  return pts;
}

// Catmull-Rom → segmenty Béziera (standardowe przekształcenie, tension 1).
function catmullRomPath(pts) {
  if (pts.length < 2) return "";
  let d = `M${pts[0].x},${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C${c1x.toFixed(2)},${c1y.toFixed(2)} ${c2x.toFixed(2)},${c2y.toFixed(2)} ${p2.x},${p2.y}`;
  }
  return d;
}

// Pozycja każdej strefy na krzywej (długość łuku od początku drogi) —
// wyznaczana przez próbkowanie; potem spacer to animacja parametru s.
function zoneArcOffsets(pathEl, zones, zoneOrder) {
  const total = pathEl.getTotalLength();
  const SAMPLES = 480;
  const offsets = {};
  const best = {};
  for (const id of zoneOrder) best[id] = Infinity;
  for (let i = 0; i <= SAMPLES; i++) {
    const s = (total * i) / SAMPLES;
    const p = pathEl.getPointAtLength(s);
    for (const id of zoneOrder) {
      const z = zones[id].map;
      const dist = Math.hypot(p.x - z.x, p.y - z.y);
      if (dist < best[id]) {
        best[id] = dist;
        offsets[id] = s;
      }
    }
  }
  return offsets;
}

const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

let walkFrame = 0; // token anulowania trwającego spaceru

// aside: 1 = stoi obok znacznika, 0 = idzie środkiem drogi
function placeAvatar(avatar, p, aside = 1) {
  avatar.style.left = `${p.x + SIDE.x * aside}%`;
  avatar.style.top = `${((p.y + SIDE.y * aside) / MAP_H) * 100}%`;
}

// Spacer awatara po drodze między dwiema strefami. Zwraca Promise
// rozstrzygany po dojściu (nawigacja czeka na koniec animacji).
function walkAlong(avatar, pathEl, fromS, toS) {
  const myFrame = ++walkFrame;
  const dist = Math.abs(toS - fromS);
  if (dist < 0.5) return Promise.resolve();
  const duration = Math.min(2600, Math.max(800, dist * 26));
  const art = el("map-avatar-art");
  avatar.classList.add("walking");

  return new Promise((resolve) => {
    const t0 = performance.now();
    let lastX = pathEl.getPointAtLength(fromS).x;
    const step = (now) => {
      if (myFrame !== walkFrame) return resolve(); // nowszy spacer przejął awatar
      const t = Math.min(1, (now - t0) / duration);
      const p = pathEl.getPointAtLength(fromS + (toS - fromS) * easeInOut(t));
      if (Math.abs(p.x - lastX) > 0.05) art.style.transform = p.x < lastX ? "scaleX(-1)" : "";
      lastX = p.x;
      placeAvatar(avatar, p, Math.max(0, 1 - Math.min(t, 1 - t) * 6));
      if (t < 1) requestAnimationFrame(step);
      else {
        avatar.classList.remove("walking");
        art.style.transform = "";
        resolve();
      }
    };
    requestAnimationFrame(step);
  });
}

// Scena przylotu (po bajce wprowadzającej): balon z awatarem sfruwa
// z nieba na miejsce startowe, znika, a na drodze staje postać.
function playArrival(avatarEl, savedAvatar, p) {
  const canvas = el("map-canvas");
  canvas.querySelector(".balloon-arrival")?.remove();
  avatarEl.classList.add("landing"); // awatar niewidoczny do wylądowania
  const balloon = document.createElement("div");
  balloon.className = "balloon-arrival";
  balloon.innerHTML = balloonWithAvatar(savedAvatar);
  canvas.appendChild(balloon);
  balloon.style.left = `${p.x + SIDE.x}%`;
  balloon.style.top = "-20%";
  balloon.offsetHeight; // reflow: przeglądarka zapamiętuje pozycję startową
  balloon.style.top = `${(p.y / MAP_H) * 100}%`;
  setTimeout(() => {
    balloon.classList.add("gone");
    avatarEl.classList.remove("landing");
    setTimeout(() => balloon.remove(), 800);
  }, 2700);
}

let paintedKey = "";

// Wyspa dopasowuje się do wolnego miejsca między paskiem a dokiem;
// morze zawsze wypełnia cały ekran.
export function layoutMap(roadD) {
  const screen = el("map-screen");
  const W = screen.clientWidth;
  const H = screen.clientHeight;
  if (!W) return;
  const top = 58;
  const bottom = 100;
  const w = Math.min(W, ((H - top - bottom) * 100) / MAP_H);
  const h = (w * MAP_H) / 100;
  const box = { x: (W - w) / 2, y: top + (H - top - bottom - h) / 2, w };
  Object.assign(el("map-canvas").style, { left: `${box.x}px`, top: `${box.y}px`, width: `${w}px`, height: `${h}px` });
  el("map-canvas").style.setProperty("--u", `${w / 100}px`);
  const key = `${W}|${H}|${window.devicePixelRatio}`;
  if (key === paintedKey) return;
  paintedKey = key;
  paintMap(el("map-paint"), W, H, box, roadD);
}

export function renderMap(game, zones, zoneOrder, strings, { onSelect, onGarden, arrival = false }) {
  const save = game.save;
  const markersBox = el("map-markers");
  const avatar = el("map-avatar");

  const d = catmullRomPath(roadPoints(zones, zoneOrder));
  const road = document.createElementNS("http://www.w3.org/2000/svg", "path");
  road.setAttribute("d", d);
  const arcOf = zoneArcOffsets(road, zones, zoneOrder);
  layoutMap(d);

  el("map-avatar-art").innerHTML = avatarFigure(save.avatar);
  markersBox.innerHTML = "";

  const startId = save.mapPosition && zones[save.mapPosition] ? save.mapPosition : zoneOrder[0];
  walkFrame++; // unieważnij ewentualny spacer z poprzedniego renderu
  avatar.classList.remove("walking");
  const startPoint = road.getPointAtLength(arcOf[startId]);
  placeAvatar(avatar, startPoint);
  if (arrival) playArrival(avatar, save.avatar, startPoint);

  const addMarker = (cls, pos, id, html) => {
    const marker = document.createElement("button");
    marker.className = `map-marker ${cls}`;
    marker.style.left = `${pos.x}%`;
    marker.style.top = `${(pos.y / MAP_H) * 100}%`;
    marker.dataset.id = id;
    marker.innerHTML = html;
    markersBox.appendChild(marker);
    return marker;
  };

  let leaving = false; // jedno stuknięcie = jedna podróż
  zoneOrder.forEach((zoneId, i) => {
    const zone = zones[zoneId];
    const progress = save.zones[zoneId];
    const unlocked = i === 0 || save.zones[zoneOrder[i - 1]]?.done;

    // Nieodwiedzona jeszcze, ale odblokowana strefa delikatnie pulsuje —
    // zaprasza do stuknięcia. Iskierki = w strefie czeka akcja-słowo,
    // którą dziecko właśnie odblokowało (powód, żeby tam wrócić).
    const skillReady =
      !!zone.skill &&
      unlocked &&
      !save.skillsDone?.[zoneId] &&
      save.words.some((w) => w.word === zone.skill.word);
    const isNew = unlocked && (!progress?.done || skillReady);

    const status = !unlocked
      ? lockIcon(15)
      : progress?.done
        ? `${starIcon(14)}<span>${progress.stars}</span>`
        : sparkIcon(14);
    const sparkles = skillReady
      ? `<span class="marker-sparkles" aria-hidden="true">
           <span class="spark spark-1">${sparkIcon(17)}</span>
           <span class="spark spark-2">${starIcon(15)}</span>
           <span class="spark spark-3">${sparkIcon(15)}</span>
         </span>`
      : "";
    const marker = addMarker((unlocked ? "" : "locked ") + (isNew ? "new" : ""), zone.map, zoneId, `
      <span class="map-marker-face">${npcArt(zone.npc.id)}${sparkles}<span class="map-marker-status">${status}</span></span>
      <span class="map-marker-label">${zone.name}</span>`);

    marker.addEventListener("click", () => {
      if (leaving) return;
      if (unlocked) {
        leaving = true;
        playTap();
        const fromId = save.mapPosition && zones[save.mapPosition] ? save.mapPosition : zoneOrder[0];
        game.setMapPosition(zoneId);
        walkAlong(avatar, road, arcOf[fromId], arcOf[zoneId]).then(() => {
          // dziecko mogło w trakcie spaceru otworzyć garderobę albo album
          if (!el("map-screen").classList.contains("hidden")) onSelect(zone);
        });
      } else {
        playRetry();
        speak(strings.lockedZone);
        marker.classList.add("wobble");
        setTimeout(() => marker.classList.remove("wobble"), 600);
      }
    });
  });

  addMarker("garden", GARDEN, "gardeno", `
    <span class="map-marker-face">${uiIcon("garden", 40)}</span>
    <span class="map-marker-label">${strings.garden}</span>`)
    .addEventListener("click", () => { if (!leaving) { playTap(); onGarden(); } });
}
