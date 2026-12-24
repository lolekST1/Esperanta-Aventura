// Malowane sceny stref (canvas) + miejsca, w których mogą się pojawić
// przedmioty zadań. Układ współrzędnych sceny: 600×900, kotwica przy dolnej
// krawędzi. Kadr obcina boki na wysokich telefonach (widać wtedy x≈97–503)
// i górę na tabletach — ważne rzeczy trzymamy w x 110–490, y > 280.
//
// ZASADA: w tle nie malujemy niczego, o co NPC może w danej strefie zapytać
// (jabłka w sadzie, słońca w górach, wieży w zamku...). Dziecko stukałoby
// w malowane jabłko, miałoby rację i nic by się nie stało.
//
// spot: [x, y, rodzaj]
//   hang — zwisa z gałęzi i kołysze się   sit — stoi, rzuca cień
//   air  — unosi się w powietrzu          pond — siedzi na liściu lilii
// NPC stoi w lewym dolnym rogu (x≈195, stopy y≈850) — tam nie ma miejsc.

import { painter, mix, rgba } from "./paint.js";

export const SCENE_W = 600;
export const SCENE_H = 900;

const LEAF = ["#1f4d2b", "#2f7a35", "#5da63d", "#a6d055", "#f0f3a0"];
const LEAF_WARM = ["#2b5a28", "#4a8b32", "#86b83e", "#cbdc5c", "#fff2a6"];
const PINE = ["#152f45", "#1f4b58", "#2f6d68", "#5b9a80", "#a9d0a0"];
const GRASS = ["#2f7a35", "#4e9e3c", "#83c04a", "#c4e06a"];

const wave = (y, a, f, ph = 0, a2 = 0, f2 = 0) => (x) => y + Math.sin(x * f + ph) * a + Math.sin(x * f2 + ph * 2) * a2;

function pine(p, x, y, h, pal = PINE) {
  const { rnd } = p;
  p.limb([[x, y], [x, y - h * 0.3]], h * 0.03, h * 0.02);
  const dabs = [];
  for (let i = 0; i < h * 1.5; i++) {
    const t = Math.pow(rnd(), 0.8);
    const tier = 0.72 + 0.28 * ((t * 6) % 1);
    const w = h * 0.25 * t * tier;
    const dx = rnd(-1, 1);
    dabs.push([x + dx * w, y - h * 0.1 - h * 0.9 * (1 - t) + Math.abs(dx) * h * 0.035, 0.45 - dx * 0.35 + rnd(-0.16, 0.16), dx]);
  }
  dabs.sort((a, b) => a[2] - b[2]);
  for (const [a, b, lit, dx] of dabs) {
    p.ellipse(a, b, h * 0.045, h * 0.013, mix(pal[0], pal[pal.length - 1], Math.max(0, lit) * 0.9), dx * 0.65);
  }
}

// Pióropusz palmy: łukowate żebra z gęstymi, cienkimi listkami.
function palmCrown(p, cx, cy) {
  const { ctx, rnd } = p;
  ctx.save();
  ctx.lineCap = "round";
  for (const [a, l, c0, c1] of [[-3.5, 150, "#1f6a48", "#3f9a54"], [-0.35, 150, "#1f6a48", "#3f9a54"], [-1.95, 120, "#2c8050", "#5fb35a"], [-1.0, 130, "#2c8050", "#6cbc5c"], [-2.95, 175, "#36914f", "#8fd05f"], [-2.4, 150, "#48a856", "#b6e272"], [-0.05, 120, "#36914f", "#8fd05f"]]) {
    const ex = cx + Math.cos(a) * l; const ey = cy + Math.sin(a) * l * 0.42 + l * 0.42;
    const mx = cx + Math.cos(a) * l * 0.55; const my = cy + Math.sin(a) * l * 0.62 - 26;
    const at = (t) => { const u = 1 - t; return [u * u * cx + 2 * u * t * mx + t * t * ex, u * u * cy + 2 * u * t * my + t * t * ey]; };
    for (let i = 2; i <= 46; i++) {
      const t = i / 46;
      const [x, y] = at(t); const [x0, y0] = at(t - 0.02);
      const dir = Math.atan2(y - y0, x - x0);
      const len = 46 * Math.sin(Math.PI * (0.16 + t * 0.78));
      for (const sd of [-1, 1]) {
        const an = dir + sd * 0.95;
        const tx = x + Math.cos(an) * len; const ty = y + Math.sin(an) * len * 0.8 + len * 0.42;
        ctx.strokeStyle = mix(c0, c1, sd < 0 ? rnd(0.55, 1) : rnd(0, 0.55));
        ctx.lineWidth = 3.4 * (1 - t * 0.45);
        ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.cos(an) * len * 0.6, y + Math.sin(an) * len * 0.5, tx, ty); ctx.stroke();
      }
    }
    ctx.strokeStyle = mix(c1, "#fff6b0", 0.35); ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.quadraticCurveTo(mx, my, ex, ey); ctx.stroke();
  }
  ctx.restore();
}

function peak(p, x, y, w, h, base, lightC, snow, haze) {
  const { ctx, rnd } = p;
  const d = `M${x - w},${y} L${x - w * 0.55},${y - h * 0.42} L${x - w * 0.36},${y - h * 0.5} L${x - w * 0.1},${y - h * 0.94} L${x},${y - h} L${x + w * 0.16},${y - h * 0.82} L${x + w * 0.4},${y - h * 0.46} L${x + w * 0.6},${y - h * 0.38} L${x + w},${y} Z`;
  p.shape(d, p.lin(0, y - h, 0, y, mix(base, haze, 0.1), mix(base, haze, 0.75)));
  p.clip(d, () => {
    for (let i = 0; i < 90; i++) {
      const t = rnd();
      const cx = x + rnd(-w, w) * t;
      const cy = y - h + t * h;
      const left = cx < x;
      ctx.strokeStyle = rgba(left ? lightC : mix(base, "#1a1f4a", 0.5), rnd(0.12, 0.4) * (1 - t * 0.55));
      ctx.lineWidth = rnd(3, 13);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + (left ? -1 : 1) * rnd(10, 40), cy + rnd(24, 70));
      ctx.stroke();
    }
    if (snow) {
      p.shape(`M${x - w * 0.3},${y - h * 0.6} L${x - w * 0.16},${y - h * 0.68} L${x - w * 0.09},${y - h * 0.58} L${x},${y - h * 0.7} L${x + w * 0.09},${y - h * 0.56} L${x + w * 0.17},${y - h * 0.68} L${x + w * 0.32},${y - h * 0.56} L${x + w * 0.2},${y - h * 1.1} L${x - w * 0.2},${y - h * 1.1} Z`,
        p.lin(x - w * 0.3, 0, x + w * 0.3, 0, "#fffaf0", "#f3e6fa", "#a9b0e0"));
    }
  });
}

function roofs(p, y, color, haze) {
  const { rnd } = p;
  for (let x = 20; x < 600; x += rnd(34, 58)) {
    const w = rnd(26, 44);
    const h = rnd(18, 34);
    const c = mix(color, haze, rnd(0.45, 0.65));
    p.shape(`M${x},${y} v${-h} h${w} v${h} Z`, mix("#fff0d0", haze, 0.5));
    p.shape(`M${x - 5},${y - h} L${x + w / 2},${y - h - w * 0.6} L${x + w + 5},${y - h} Z`, c);
  }
}

function shell(p, x, y, r, c) {
  const { ctx } = p;
  p.ellipse(x, y + r * 0.7, r * 1.1, r * 0.35, "rgba(120,70,30,.25)");
  p.shape(`M${x},${y + r * 0.7} L${x - r},${y - r * 0.1} Q${x - r * 0.7},${y - r} ${x},${y - r} Q${x + r * 0.7},${y - r} ${x + r},${y - r * 0.1} Z`,
    p.lin(x, y - r, x, y + r, mix(c, "#ffffff", 0.6), c));
  ctx.strokeStyle = rgba(mix(c, "#7a2f3c", 0.4), 0.55);
  ctx.lineWidth = r * 0.09;
  for (const k of [-0.6, -0.3, 0, 0.3, 0.6]) {
    ctx.beginPath(); ctx.moveTo(x, y + r * 0.6); ctx.lineTo(x + k * r * 1.1, y - r * (0.95 - Math.abs(k) * 0.4)); ctx.stroke();
  }
}

function mushroom(p, x, y, s, cap = "#e2513f") {
  p.ellipse(x, y, s * 0.9, s * 0.2, "rgba(10,40,30,.35)");
  p.shape(`M${x - s * 0.24},${y} Q${x - s * 0.12},${y - s * 0.6} ${x - s * 0.2},${y - s} h${s * 0.4} Q${x + s * 0.12},${y - s * 0.6} ${x + s * 0.26},${y} Z`, p.lin(x - s * 0.2, 0, x + s * 0.3, 0, "#fff8e4", "#cfb894"));
  p.shape(`M${x - s * 0.85},${y - s * 0.82} Q${x - s * 0.7},${y - s * 1.65} ${x},${y - s * 1.7} Q${x + s * 0.7},${y - s * 1.65} ${x + s * 0.85},${y - s * 0.82} Q${x},${y - s * 0.58} ${x - s * 0.85},${y - s * 0.82} Z`,
    p.lin(x - s * 0.7, y - s * 1.7, x + s * 0.6, y - s * 0.6, mix(cap, "#ffd9a0", 0.5), cap, mix(cap, "#3a1030", 0.45)));
  for (const [a, b, r] of [[-0.35, -1.25, 0.13], [0.12, -1.45, 0.1], [0.42, -1.08, 0.12], [0, -0.98, 0.09]]) p.ellipse(x + a * s, y + b * s, r * s, r * s * 0.8, "#fff6e6");
}

function lilypad(p, x, y, r) {
  p.ellipse(x + 3, y + r * 0.12, r * 1.03, r * 0.36, "rgba(8,50,60,.4)");
  p.shape(`M${x},${y} L${x + r * 0.86},${y - r * 0.18} A${r},${r * 0.35} 0 1 0 ${x + r * 0.95},${y + r * 0.1} Z`, p.lin(x - r, y, x + r, y, "#b5dd62", "#4d9b46"));
}

function frontGrass(p, pal = GRASS, y = 868, n = 260, h = 46) {
  p.grass(-10, 610, y, 925, n, pal, h);
}

export const SCENES = {
  // ---------- Złoty poranek w sadzie ----------
  fruktejo: {
    spots: [[165, 372, "hang"], [300, 352, "hang"], [435, 372, "hang"], [235, 505, "hang"], [370, 520, "hang"], [372, 672, "sit"]],
    ambient: "petals",
    back(p) {
      p.wash(0, 0, 600, 900, [[0, "#58bdf0"], [0.3, "#a5e0f2"], [0.55, "#ffeebc"], [0.7, "#ffdf98"]]);
      p.glow(90, 250, 460, "#fff3b0", 0.95);
      p.cloud(420, 160, 90, "#fffdf4", "#cfe3f5", 0.9);
      p.cloud(180, 100, 60, "#fffdf4", "#d5e8f5", 0.7);
      p.hill(wave(505, 22, 0.012, 1), 760, "#a9d3cf", "#cfe6b4", { dabs: 60 });
      p.hill(wave(545, 20, 0.01, 3.4), 780, "#a5d07c", "#c3de7c", { dabs: 90 });
      for (let i = 0; i < 9; i++) {
        const x = 30 + i * 66;
        const y = 566 + Math.sin(i * 1.7) * 10;
        p.limb([[x, y + 20], [x, y - 4]], 3, 2);
        p.foliage([[x, y - 14, 20], [x + 13, y - 6, 14], [x - 13, y - 6, 13]], LEAF_WARM, { n: 90, leaf: 4 });
      }
      p.mist(590, 46, "#fff3c0", 0.65);
      p.hill(wave(628, 13, 0.011, 0.6), 910, "#a4d251", "#3f8f3c", { dabs: 300 });
      // ścieżka
      p.shape("M250,910 Q330,770 300,700 Q285,655 330,632 L352,632 Q322,662 346,704 Q400,790 390,910 Z", p.lin(0, 632, 0, 900, "#ffeeb8", "#e2bb74"));
      p.grass(-10, 610, 640, 860, 700, GRASS, 17);
      p.flowers(20, 600, 660, 850, 60, ["#ffffff", "#ffd0e0", "#ffe27a", "#c9b6ff"], 5);
      // wielka jabłoń: pień przy prawej krawędzi, konary nad sceną
      p.limb([[566, 912], [540, 720], [556, 540], [520, 400], [470, 270]], 46, 22);
      p.limb([[540, 470], [450, 432], [350, 448], [225, 420], [150, 432]], 17, 4);
      p.limb([[510, 360], [420, 292], [290, 262], [120, 285]], 20, 6);
      p.foliage([[70, 225, 82], [180, 208, 92], [310, 190, 96], [440, 205, 98], [560, 250, 100], [590, 370, 62]], LEAF, { n: 1900, leaf: 11, blossom: { n: 120, r: 6.5, color: "#ffc4d6" } });
      p.foliage([[160, 428, 27], [236, 420, 31], [318, 434, 28], [392, 432, 31], [462, 428, 34]], LEAF, { n: 520, leaf: 8, blossom: { n: 34, r: 5, color: "#ffc4d6" } });
      p.rays(20, 120, 900, "#fff0b0", 9, 1, 0.9, 0.3);
      p.motes(80, 520, 300, 820, 46);
    },
    front(p) {
      frontGrass(p);
      p.flowers(0, 600, 868, 905, 26, ["#ffffff", "#ff9fbf", "#ffd84f"], 9);
    },
  },

  // ---------- Targ na wioskowym rynku ----------
  vilago: {
    spots: [[175, 372, "sit"], [300, 372, "sit"], [425, 372, "sit"], [232, 522, "sit"], [368, 522, "sit"], [385, 706, "sit"]],
    ambient: "motes",
    back(p) {
      const { ctx, rnd } = p;
      p.wash(0, 0, 600, 900, [[0, "#69bdf2"], [0.35, "#bfe6f7"], [0.62, "#ffe9c4"]]);
      p.glow(520, 180, 420, "#fff0b8", 0.8);
      p.cloud(150, 150, 82, "#ffffff", "#c9def4", 0.9);
      p.hill(wave(470, 30, 0.009, 2), 760, "#a4cfc6", "#cfe4b6", { dabs: 60 });
      roofs(p, 560, "#d06a48", "#cfe2e2");
      p.mist(560, 50, "#fff0cc", 0.7);
      p.foliage([[30, 560, 58], [80, 590, 44], [570, 556, 62], [520, 590, 40]], LEAF_WARM, { n: 700, leaf: 7 });
      // bruk
      p.wash(0, 600, 600, 300, [[0, "#f2d6a6"], [1, "#b98a62"]]);
      for (let y = 606; y < 905; ) {
        const s = 10 + (y - 600) * 0.075;
        for (let x = -rnd(30); x < 610; x += s * 2.5) {
          p.ellipse(x + s, y + s * 0.5, s * 1.16, s * 0.54, mix(["#e8c79b", "#d9ad83", "#f1d9b0", "#c99f83"][Math.floor(rnd(4))], "#8a5a4a", rnd(0.18)));
          p.ellipse(x + s * 0.7, y + s * 0.34, s * 0.62, s * 0.18, "rgba(255,250,220,.4)");
        }
        y += s * 1.12;
      }
      // stragan
      ctx.fillStyle = "rgba(70,35,30,.28)";
      ctx.beginPath(); ctx.ellipse(300, 640, 240, 24, 0, 0, 7); ctx.fill();
      p.shape("M92,250 H508 V600 H92 Z", p.lin(0, 250, 0, 600, "#6b3b2a", "#8d5233"));
      for (let i = 0; i < 9; i++) p.shape(`M${92 + i * 46.3},250 V600`, null, "rgba(50,20,15,.35)", 2.4);
      p.glow(300, 420, 280, "#ffc772", 0.55);
      const plank = (y, x0, x1, h) => {
        ctx.fillStyle = "rgba(45,18,12,.4)"; ctx.fillRect(x0 + 6, y + h, x1 - x0 - 12, 13);
        ctx.fillStyle = p.lin(0, y, 0, y + h, "#f7ca8b", "#c98a50"); ctx.fillRect(x0, y, x1 - x0, h);
        ctx.fillStyle = "rgba(255,245,210,.65)"; ctx.fillRect(x0, y, x1 - x0, 3.4);
        for (let i = 0; i < 16; i++) { ctx.fillStyle = "rgba(120,65,30,.25)"; ctx.fillRect(rnd(x0, x1 - 60), y + rnd(5, h - 3), rnd(20, 70), 1.4); }
      };
      plank(424, 92, 508, 17);
      plank(574, 74, 526, 23);
      p.shape("M84,597 H516 V648 H84 Z", p.lin(0, 597, 0, 648, "#d56a4a", "#a8412f"));
      for (let i = 0; i < 12; i++) p.shape(`M${84 + i * 36},597 q18,34 36,0 Z`, i % 2 ? "#ffe3a8" : "#fff6e2");
      p.limb([[86, 655], [86, 220]], 10, 9);
      p.limb([[514, 655], [514, 220]], 10, 9);
      // markiza
      for (let i = 0; i < 10; i++) {
        const x = 50 + i * 50;
        const c = i % 2 ? "#fff4dc" : "#e8604a";
        p.shape(`M${x + (300 - x) * 0.14},196 L${x + 50 + (250 - x) * 0.14},196 L${x + 50},276 q-25,34 -50,0 Z`, p.lin(0, 190, 0, 300, mix(c, "#ffffff", 0.25), c, mix(c, "#7a2540", 0.28)));
      }
      // latarenki
      p.shape("M90,300 Q300,340 510,300", null, "rgba(60,30,20,.6)", 2);
      for (const x of [130, 200, 270, 330, 400, 470]) { p.glow(x, 322, 40, "#ffdf80", 0.9); p.ellipse(x, 322, 6, 7.5, "#fff2b8"); }
      // skrzynki z kwiatami
      p.foliage([[70, 672, 28], [108, 680, 22], [500, 676, 26], [534, 668, 30]], LEAF, { n: 420, leaf: 6, blossom: { n: 34, r: 6, color: "#ff8fb0" } });
      p.rays(560, 80, 900, "#fff0c0", 7, 0.8, 2.2, 0.2);
      p.motes(80, 520, 320, 840, 30);
    },
    front(p) {
      p.foliage([[0, 900, 60], [60, 922, 46], [600, 905, 62], [545, 925, 40]], LEAF, { n: 620, leaf: 10, blossom: { n: 34, r: 9, color: "#ffb0c8" } });
    },
  },

  // ---------- Głęboki las ze snopami światła ----------
  arbaro: {
    spots: [[168, 372, "sit"], [432, 402, "sit"], [300, 345, "air"], [288, 560, "sit"], [420, 684, "pond"], [300, 455, "air"]],
    ambient: "fireflies",
    back(p) {
      const { rnd } = p;
      p.wash(0, 0, 600, 900, [[0, "#1f6a62"], [0.35, "#63b583"], [0.6, "#e6f2a4"], [0.75, "#93c765"]]);
      p.glow(310, 420, 380, "#fdffc4", 0.95);
      for (let k = 0; k < 3; k++) {
        const haze = ["#b9dc9e", "#7fb98a", "#4c8f70"][k];
        for (let i = 0; i < 9; i++) {
          const x = rnd(-10, 610);
          if (Math.abs(x - 300) < 40 + k * 45) continue;
          p.limb([[x, 640 + k * 14], [x + rnd(-14, 14), 380], [x + rnd(-24, 24), -20]], 9 + k * 7, 6 + k * 4, [mix(haze, "#123a35", 0.4), mix(haze, "#123a35", 0.22), haze, mix(haze, "#ffffc0", 0.35)]);
        }
        p.mist(560 + k * 20, 90, "#f0fac0", 0.35);
      }
      p.foliage([[40, 130, 110], [170, 60, 100], [300, 40, 90], [430, 60, 100], [560, 130, 110]], ["#0f4038", "#1d6a48", "#48985a", "#92cc66", "#e8f79a"], { n: 1700, leaf: 11 });
      p.hill(wave(610, 14, 0.012, 1.2), 910, "#9fcf5c", "#1f6443", { dabs: 320 });
      // staw
      p.ellipse(430, 736, 172, 54, "#2a6b58");
      p.ellipse(430, 732, 164, 48, p.lin(0, 690, 0, 780, "#c4f0d8", "#3fa3a8", "#1d6b86"));
      p.glow(390, 716, 100, "#ffffe0", 0.8, "screen", 0.25);
      for (let i = 0; i < 12; i++) p.ellipse(rnd(300, 560), rnd(705, 765), rnd(12, 40), 1.4, "rgba(240,255,240,.45)");
      lilypad(p, 420, 734, 58);
      lilypad(p, 525, 748, 26);
      p.blossom(536, 738, 11, "#ffd6ea");
      lilypad(p, 322, 752, 22);
      p.grass(-10, 610, 622, 700, 420, GRASS, 17);
      p.grass(-10, 300, 700, 870, 420, GRASS, 24);
      p.grass(270, 610, 782, 870, 360, GRASS, 26);
      // pnie na pierwszym planie z gałęziami-siedziskami
      p.limb([[20, 900], [34, 700], [14, 420], [30, 150], [0, -20]], 62, 42);
      p.limb([[590, 900], [574, 660], [592, 420], [570, 180], [600, -20]], 58, 40);
      p.limb([[36, 470], [100, 432], [170, 424], [236, 434]], 19, 5);
      p.limb([[570, 500], [510, 462], [440, 454], [366, 464]], 19, 5);
      p.foliage([[238, 432, 20], [216, 440, 15], [364, 462, 20], [388, 470, 15]], LEAF, { n: 200, leaf: 7 });
      // mech i grzyby
      p.foliage([[66, 822, 46], [104, 846, 30], [548, 832, 44]], LEAF, { n: 460, leaf: 5 });
      mushroom(p, 268, 668, 20); mushroom(p, 238, 680, 14, "#e88a3f"); mushroom(p, 520, 826, 26);
      p.rays(300, -120, 980, "#fdffc8", 11, 0.95, Math.PI / 2, 0.4);
      p.motes(90, 510, 280, 820, 60, "#f6ffb8");
    },
    front(p) {
      p.foliage([[-10, 150, 90], [610, 170, 92]], ["#0c332f", "#14503d", "#2b7a4c", "#5fa757"], { n: 520, leaf: 15 });
      frontGrass(p, ["#1c5a3a", "#2f7d43", "#5aa84e", "#a6d264"], 870, 270, 54);
      mushroom(p, 330, 902, 24, "#e88a3f");
    },
  },

  // ---------- Zmierzch w górach ----------
  monto: {
    spots: [[165, 368, "air"], [300, 345, "air"], [435, 368, "air"], [235, 500, "air"], [372, 505, "air"], [378, 690, "sit"]],
    ambient: "snow",
    back(p) {
      const { ctx, rnd } = p;
      p.wash(0, 0, 600, 900, [[0, "#26256b"], [0.22, "#5747a3"], [0.42, "#b06bb8"], [0.56, "#ff9f9a"], [0.66, "#ffd59a"]]);
      // zorza
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      for (let b = 0; b < 3; b++) {
        for (let x = -20; x < 620; x += 5) {
          const y = 150 + b * 56 + Math.sin(x * 0.011 + b * 1.7) * 42 + Math.sin(x * 0.03 + b) * 9;
          const h = 90 + Math.sin(x * 0.02 + b * 2) * 34;
          const c = ["#5df2c4", "#67c8ff", "#c98bff"][b];
          ctx.fillStyle = p.lin(0, y - h, 0, y + 16, rgba(c, 0), rgba(c, 0.26), rgba(c, 0));
          ctx.fillRect(x, y - h, 6, h + 16);
        }
      }
      ctx.restore();
      for (let i = 0; i < 90; i++) p.ellipse(rnd(600), Math.pow(rnd(), 1.4) * 330, rnd(0.5, 1.4), rnd(0.5, 1.4), rgba("#fff8e0", rnd(0.3, 0.9)));
      p.glow(300, 590, 400, "#ffd08a", 0.75, "screen", 0.55);
      peak(p, 480, 660, 260, 300, "#7c6cb8", "#ffc7b0", true, "#ffb9a4");
      peak(p, 90, 670, 280, 350, "#6d63b4", "#ffcfb0", true, "#ffb4a2");
      p.mist(610, 60, "#ffd9b8", 0.65);
      peak(p, 330, 690, 210, 175, "#5c5aa6", "#f7b5b4", true, "#d79ab4");
      p.mist(660, 40, "#ffd3c4", 0.6);
      for (let i = 0; i < 16; i++) pine(p, 10 + i * 39 + rnd(-10, 10), 690 + rnd(-8, 8), rnd(50, 84), ["#3e4584", "#565c9c", "#7a79b4", "#b89ac0"]);
      // jezioro
      p.shape("M-10,700 Q300,676 610,700 L610,760 Q300,776 -10,758 Z", p.lin(0, 690, 0, 770, "#ffcfa6", "#a677c0", "#4a4f9c"));
      for (let i = 0; i < 30; i++) p.ellipse(rnd(600), rnd(704, 756), rnd(14, 56), 1.4, rgba(rnd() > 0.5 ? "#fff2d0" : "#4a4f9c", 0.4));
      p.hill(wave(752, 11, 0.013, 2), 910, "#7a86b8", "#2a3b6e", { dabs: 260 });
      p.stone(378, 748, 92, 24, "#9a94bf");
      p.stone(500, 790, 44, 24, "#7f7eb0");
      p.stone(75, 800, 50, 28, "#7f7eb0");
      p.grass(-10, 610, 770, 870, 460, ["#2b4a78", "#476a94", "#7d9db0", "#e0c9b4"], 20);
      pine(p, 562, 812, 260, ["#1a2456", "#2b3f72", "#476a90", "#e8b0a8"]);
      pine(p, 38, 830, 310, ["#1a2456", "#2b3f72", "#476a90", "#e8b0a8"]);
      p.flowers(90, 560, 790, 860, 26, ["#cdb8ff", "#ffffff", "#ffb8cc"], 5);
      p.motes(80, 520, 560, 850, 26, "#ffe6b0");
    },
    front(p) {
      frontGrass(p, ["#1c2b5e", "#33507e", "#5c80a0", "#b9b4c4"], 872, 260, 48);
      p.stone(585, 905, 56, 32, "#6a6aa4");
    },
  },

  // ---------- Turkusowa zatoka ----------
  marbordo: {
    spots: [[165, 368, "air"], [300, 345, "air"], [435, 368, "air"], [232, 505, "air"], [375, 510, "air"], [385, 706, "sit"]],
    ambient: "gulls",
    back(p) {
      const { ctx, rnd } = p;
      p.wash(0, 0, 600, 900, [[0, "#2fa5ec"], [0.3, "#83d3f5"], [0.56, "#fff0cf"]]);
      p.glow(430, 430, 420, "#fff3c4", 0.85);
      // odległa wysepka
      p.shape("M340,556 Q390,512 440,526 Q490,500 560,556 Z", p.lin(0, 500, 0, 560, "#9fc6cf", "#c4dfd2"));
      // morze
      p.wash(0, 552, 600, 170, [[0, "#7fd9e0"], [0.35, "#27b3cc"], [0.75, "#4fd3d0"], [1, "#c8f5e2"]]);
      for (let i = 0; i < 190; i++) {
        const t = rnd();
        const y = 556 + t * 140;
        p.ellipse(rnd(600), y, 6 + t * 40 * rnd(0.4, 1), 0.7 + t * 2, rgba(rnd() > 0.45 ? "#ffffff" : "#0e87ad", 0.12 + rnd(0.32)));
      }
      ctx.save(); ctx.globalCompositeOperation = "screen";
      for (let i = 0; i < 70; i++) { const t = rnd(); p.ellipse(430 + rnd(-1, 1) * (20 + t * 90), 556 + t * 130, 3 + t * 9, 1 + t * 1.3, "rgba(255,250,210,.75)"); }
      ctx.restore();
      // skały
      p.shape("M-10,640 Q-10,470 40,462 Q86,470 96,540 Q130,560 134,640 Z", p.lin(0, 460, 120, 640, "#e9cdb0", "#a98a8e", "#6e6f92"));
      p.clip("M-10,640 Q-10,470 40,462 Q86,470 96,540 Q130,560 134,640 Z", () => { for (let i = 0; i < 40; i++) p.ellipse(rnd(140), rnd(470, 640), rnd(8, 26), rnd(2, 6), rgba(rnd() > 0.5 ? "#fff0d4" : "#5a5a80", 0.25), 0.3); });
      p.foliage([[36, 462, 30], [72, 476, 20]], LEAF_WARM, { n: 200, leaf: 6 });
      // piasek i piana
      p.shape("M-10,690 Q120,664 280,690 Q430,714 610,676 L610,910 L-10,910 Z", p.lin(0, 670, 0, 900, "#fff0c4", "#f3cf8c", "#d9a563"));
      for (const [dy, a, w] of [[0, 0.95, 9], [12, 0.5, 5], [-14, 0.5, 4]]) p.shape(`M-10,${690 + dy} Q120,${664 + dy} 280,${690 + dy} Q430,${714 + dy} 610,${676 + dy}`, null, rgba("#ffffff", a), w);
      for (let i = 0; i < 700; i++) p.ellipse(rnd(600), rnd(716, 900), rnd(0.6, 2), rnd(0.5, 1.4), rgba(rnd() > 0.5 ? "#fff9e0" : "#b87f45", 0.45));
      for (let i = 0; i < 26; i++) p.ellipse(rnd(600), rnd(740, 890), rnd(30, 90), rnd(2, 5), rgba(rnd() > 0.5 ? "#fff6d2" : "#c98f50", 0.28));
      p.shape("M322,744 Q385,734 452,746 Q440,764 385,764 Q334,764 322,744 Z", "rgba(170,110,55,.22)");
      // palma
      p.limb([[520, 850], [496, 690], [506, 480], [474, 262]], 20, 10, ["#5a3a28", "#8d6040", "#c4915c", "#f3cd90"]);
      for (let i = 0; i < 24; i++) { const t = i / 24; p.ellipse(516 - t * 34 + Math.sin(t * 6) * -5, 836 - t * 560, 17 - t * 8, 1.6, "rgba(70,40,25,.32)", -0.12); }
      palmCrown(p, 474, 262);
      shell(p, 95, 846, 17, "#ff9fa6"); shell(p, 330, 838, 13, "#ffd08a"); shell(p, 500, 800, 14, "#d9a8f0");
      p.stone(478, 836, 26, 14, "#b0a4b4");
      p.shape("M286,790 l6,13 14,1 -10,10 4,14 -14,-7 -13,8 3,-15 -11,-9 14,-2 Z", p.lin(270, 790, 300, 825, "#ffc27a", "#f0784a"));
      p.rays(470, -60, 900, "#fff6cc", 7, 1, 1.9, 0.16);
      p.motes(80, 520, 560, 700, 30, "#ffffff", 2);
    },
    front(p) {
      p.grass(-20, 130, 876, 925, 90, ["#4a8f4c", "#7ab85a", "#c4dc7a", "#f0eda0"], 74, 0.3);
      p.grass(490, 620, 880, 925, 80, ["#4a8f4c", "#7ab85a", "#c4dc7a", "#f0eda0"], 66, -0.3);
    },
  },

  // ---------- Sala tronowa w blasku witraży ----------
  kastelo: {
    spots: [[170, 385, "sit"], [300, 385, "sit"], [430, 385, "sit"], [236, 545, "sit"], [366, 545, "sit"], [388, 708, "sit"]],
    ambient: "motes",
    back(p) {
      const { ctx, rnd } = p;
      p.wash(0, 0, 600, 900, [[0, "#35275e"], [0.5, "#7a4f86"], [0.72, "#b8787f"]]);
      // mur z ciosów
      for (let y = 0; y < 680; y += 34) {
        for (let x = (y / 34) % 2 ? -34 : 0; x < 610; x += 68) {
          const lit = Math.max(0, 1 - Math.hypot(x + 30 - 300, y - 340) / 430);
          ctx.fillStyle = mix(mix("#4b3a70", "#c98f88", lit), rnd() > 0.5 ? "#ffe0b0" : "#2a1f50", rnd(0.13));
          ctx.beginPath(); ctx.roundRect(x + 1.5, y + 1.5, 65, 31, 4); ctx.fill();
          ctx.fillStyle = "rgba(255,230,200,.13)"; ctx.fillRect(x + 4, y + 3, 58, 2.4);
        }
      }
      // witraże
      const win = (x, w, y0, y1) => {
        const d = `M${x - w},${y1} V${y0 + w} Q${x - w},${y0} ${x},${y0 - w * 0.55} Q${x + w},${y0} ${x + w},${y0 + w} V${y1} Z`;
        p.glow(x, (y0 + y1) / 2, 190, "#ffd98a", 0.75);
        p.shape(d, "#ffe9b0", "#3a2a58", 12);
        p.clip(d, () => {
          const cols = ["#ff8f7a", "#ffc65c", "#7fd6c2", "#7fb2ff", "#d29bff", "#fff0b0"];
          const c = Math.ceil((w * 2) / 19);
          for (let yy = y0 - w; yy < y1; yy += 21) for (let i = 0; i < c; i++) {
            const ox = x - w + i * 19 + ((yy / 21) % 2 < 1 ? 0 : 9);
            p.shape(`M${ox},${yy} l9.5,-12 9.5,12 -9.5,21 Z`, rgba(cols[Math.floor(rnd(6))], 0.85));
          }
          p.glow(x, y0 + w, w * 1.6, "#fffbe0", 0.8);
          p.shape(`M${x},${y0 - w} V${y1}`, null, "#3a2a58", 5);
        });
        p.shape(d, null, "#caa07e", 3);
      };
      win(170, 38, 200, 338); win(300, 46, 180, 338); win(430, 38, 200, 338);
      // półki kamienne
      const ledge = (y, x0, x1, h = 22) => {
        ctx.fillStyle = "rgba(25,12,45,.45)"; ctx.fillRect(x0 + 8, y + h, x1 - x0 - 16, 16);
        ctx.fillStyle = p.lin(0, y, 0, y + h, "#ffe3bc", "#a8788c"); ctx.beginPath(); ctx.roundRect(x0, y, x1 - x0, h, 5); ctx.fill();
        ctx.fillStyle = "rgba(255,250,225,.8)"; ctx.fillRect(x0 + 3, y + 1, x1 - x0 - 6, 3);
      };
      ledge(438, 104, 496); ledge(598, 150, 450);
      // kolumny
      for (const x of [58, 542]) {
        ctx.fillStyle = p.lin(x - 40, 0, x + 40, 0, x < 300 ? "#5b4780" : "#ffd9b8", "#c899a0", x < 300 ? "#ffdcb8" : "#54417a");
        ctx.fillRect(x - 34, 0, 68, 700);
        for (let i = -2; i <= 2; i++) p.shape(`M${x + i * 13},40 V690`, null, "rgba(60,35,90,.3)", 3);
        ctx.fillStyle = p.lin(0, 690, 0, 740, "#e8c0ac", "#7d5a88"); ctx.beginPath(); ctx.roundRect(x - 48, 684, 96, 46, 7); ctx.fill();
        ctx.beginPath(); ctx.roundRect(x - 46, 96, 92, 26, 7); ctx.fill();
        // proporce
        const bx = x < 300 ? x + 2 : x - 2;
        p.shape(`M${bx - 26},128 h52 v210 l-26,-26 -26,26 Z`, p.lin(bx - 26, 0, bx + 26, 0, "#e0523f", "#a32645"), "#ffcf6e", 3.4);
        p.blossom(bx, 210, 15, "#ffd56e", "#fff2b8");
      }
      // posadzka
      p.wash(0, 690, 600, 210, [[0, "#c08a90"], [1, "#4a3570"]]);
      for (let r = 0; r < 7; r++) {
        const y0 = 690 + r * r * 4.6 + r * 6; const y1 = 690 + (r + 1) ** 2 * 4.6 + (r + 1) * 6;
        for (let c = -7; c < 7; c++) {
          if ((r + c) % 2) continue;
          const f = (y) => 0.55 + (y - 690) / 210;
          p.shape(`M${300 + c * 62 * f(y0)},${y0} L${300 + (c + 1) * 62 * f(y0)},${y0} L${300 + (c + 1) * 62 * f(y1)},${y1} L${300 + c * 62 * f(y1)},${y1} Z`, "rgba(255,225,190,.24)");
        }
      }
      // dywan
      p.shape("M235,692 H365 L450,910 H150 Z", p.lin(0, 690, 0, 900, "#e8604f", "#a5274a"));
      p.shape("M245,692 L168,910 M355,692 L432,910", null, "#ffcf6e", 5);
      p.glow(300, 760, 220, "#ffd99a", 0.5, "screen", 0.35);
      // okrągły cokół z poduszką
      p.ellipse(388, 806, 92, 15, "rgba(40,15,50,.42)");
      p.shape("M322,772 Q326,806 340,806 H436 Q450,806 454,772 Z", p.lin(320, 0, 456, 0, "#ffe6c4", "#cf9fa2", "#7d5a8c"));
      p.ellipse(388, 773, 70, 13, p.lin(320, 0, 456, 0, "#fff3dc", "#d9b0ac"));
      p.shape("M330,768 Q328,752 344,754 Q388,748 432,754 Q448,752 446,768 Q444,780 430,776 Q388,782 346,776 Q332,780 330,768 Z", p.lin(330, 750, 446, 782, "#b48cf0", "#6b48b8"), "#ffd56e", 2.4);
      p.rays(300, 60, 860, "#ffe3a0", 9, 1.2, Math.PI / 2, 0.3);
      p.motes(90, 510, 320, 830, 60, "#ffe9b0");
    },
    front(p) {
      const { ctx } = p;
      for (const x of [-4, 604]) {
        p.shape(`M${x - 70},910 Q${x - 50},840 ${x},826 Q${x + 50},840 ${x + 70},910 Z`, p.lin(0, 820, 0, 910, "#ffd77a", "#c07a3a"));
        for (let i = 0; i < 26; i++) p.ellipse(x + p.rnd(-52, 52), p.rnd(846, 900), 9, 5, ["#ffe89a", "#f2b23d", "#fff6c4"][Math.floor(p.rnd(3))], p.rnd(-0.4, 0.4));
      }
      p.motes(0, 60, 820, 900, 5, "#fff8d0", 5); p.motes(540, 600, 820, 900, 5, "#fff8d0", 5);
      ctx.globalAlpha = 1;
    },
  },

  // ---------- Ponad chmurami o świcie ----------
  cielo: {
    spots: [[165, 368, "air"], [300, 345, "air"], [435, 368, "air"], [190, 508, "air"], [320, 500, "air"], [440, 545, "air"], [382, 672, "air"]],
    ambient: "sparkles",
    back(p) {
      const { rnd } = p;
      p.wash(0, 0, 600, 900, [[0, "#4b6fe0"], [0.25, "#86a8f7"], [0.45, "#d7baf5"], [0.62, "#ffc9cf"], [0.78, "#ffe5bd"]]);
      p.glow(300, 700, 460, "#ffe9b0", 0.9, "screen", 0.7);
      const L = "#fffaf2";
      for (const [x, y, s, sh, a] of [[70, 450, 90, "#c3a9ec", 0.75], [540, 430, 100, "#c3a9ec", 0.75], [30, 570, 130, "#cfa5e2", 0.9], [570, 580, 140, "#cfa5e2", 0.9], [300, 620, 110, "#dfb3e2", 0.7]]) {
        p.cloud(x, y, s, L, sh, a); p.cloud(x + s * 0.2, y - s * 0.42, s * 0.62, L, sh, a); p.cloud(x - s * 0.1, y - s * 0.74, s * 0.36, L, sh, a);
      }
      // latająca wysepka
      p.shape("M62,300 Q110,286 158,300 Q146,336 112,356 Q80,336 62,300 Z", p.lin(0, 290, 0, 356, "#c99a78", "#7f5f8e"));
      p.foliage([[84, 296, 14], [110, 290, 17], [138, 296, 13]], LEAF, { n: 160, leaf: 5, blossom: { n: 12, r: 3.4, color: "#ffc4e0" } });
      p.mist(650, 80, "#fff0dc", 0.6);
      for (let k = 0; k < 3; k++) for (let i = 0; i < 6; i++) p.cloud(i * 125 + rnd(-30, 30) - 10, 742 + k * 52 + rnd(-8, 8), 100 + k * 18, "#fffdf8", ["#e6bfe6", "#d5bdf2", "#b9bdf6"][k], 0.98);
      // zorza na puchu: róż przechodzący w fiolet i złote przebłyski
      p.ctx.save(); p.ctx.globalCompositeOperation = "multiply";
      p.wash(0, 660, 600, 240, [[0, "rgba(255,214,200,0)"], [0.25, "rgba(255,196,206,.75)"], [0.65, "rgba(214,184,250,.85)"], [1, "rgba(168,170,250,.95)"]]);
      p.ctx.restore();
      for (let i = 0; i < 16; i++) p.glow(rnd(600), rnd(710, 880), rnd(34, 74), rnd() > 0.5 ? "#fff3cf" : "#ffffff", 0.5, "screen", 0.45);
      p.rays(300, 740, 720, "#fff1c0", 11, 2.2, -Math.PI / 2, 0.24);
      p.motes(80, 520, 260, 840, 60, "#ffffff", 2.6);
    },
    front(p) {
      for (let i = 0; i < 5; i++) p.cloud(i * 150, 910, 118, "#ffffff", "#c9c4fa", 1);
    },
  },

  // ---------- Mia ĝardeno ----------
  gardeno: {
    spots: [],
    ambient: "petals",
    back(p) {
      const { ctx } = p;
      p.wash(0, 0, 600, 900, [[0, "#4fb4ee"], [0.3, "#a9e2f5"], [0.46, "#fff2cc"]]);
      p.glow(470, 150, 380, "#fff3b4", 0.9);
      p.cloud(140, 150, 84, "#ffffff", "#c9def4", 0.9);
      p.cloud(400, 235, 56, "#ffffff", "#d2e6f5", 0.75);
      p.hill(wave(400, 26, 0.011, 0.5), 640, "#9fd0c8", "#c9e4b2", { dabs: 60 });
      p.hill(wave(435, 16, 0.014, 2.2), 660, "#93c96c", "#b9dc78", { dabs: 90 });
      p.foliage([[20, 420, 64], [84, 446, 42], [580, 410, 70], [516, 444, 42]], LEAF, { n: 900, leaf: 8, blossom: { n: 40, r: 6, color: "#ffc4d6" } });
      p.hill(wave(478, 7, 0.013, 1), 910, "#b0da5a", "#4d9f40", { dabs: 420 });
      // płotek
      for (let x = 8; x < 600; x += 30) {
        if (x > 236 && x < 356) continue;
        p.shape(`M${x},500 v-46 l8,-11 8,11 v46 Z`, p.lin(x, 0, x + 16, 0, "#fffdf2", "#d9cfe0"));
      }
      for (const [a, b] of [[0, 238], [360, 600]]) { ctx.fillStyle = "#f4ecec"; ctx.fillRect(a, 464, b - a, 6); ctx.fillRect(a, 484, b - a, 6); }
      // pergola z różami
      p.limb([[246, 512], [242, 420], [262, 348], [300, 326], [338, 348], [358, 420], [354, 512]], 7, 7);
      p.foliage([[246, 440, 20], [246, 390, 22], [262, 350, 24], [300, 328, 26], [338, 350, 24], [354, 392, 22], [354, 440, 20]], LEAF, { n: 560, leaf: 6, blossom: { n: 60, r: 7, color: "#ff8fb4" } });
      // ścieżka
      p.shape("M276,500 H324 Q330,600 380,700 Q430,800 410,910 H190 Q220,800 240,700 Q272,600 276,500 Z", p.lin(0, 500, 0, 900, "#fff0c4", "#e6bf80"));
      for (let i = 0; i < 46; i++) { const t = p.rnd(); const y = 515 + t * 380; p.ellipse(302 + p.rnd(-1, 1) * (16 + t * 74), y, 5 + t * 13, 2 + t * 5, "rgba(190,140,90,.35)"); }
      // staw
      p.ellipse(486, 648, 92, 34, "#5a9a58");
      p.ellipse(486, 646, 84, 29, p.lin(0, 616, 0, 676, "#d5f7ee", "#4ec0d0", "#2487ab"));
      p.glow(462, 634, 52, "#ffffff", 0.7, "screen", 0.3);
      for (const [x, y, a, b] of [[404, 660, 13, 8], [432, 676, 15, 8], [470, 682, 16, 8], [512, 681, 15, 8], [550, 672, 14, 8], [572, 655, 12, 8]]) p.stone(x, y, a, b, "#a9a6b8");
      p.grass(-10, 240, 512, 880, 620, GRASS, 16);
      p.grass(400, 610, 690, 880, 380, GRASS, 18);
      p.flowers(0, 215, 520, 860, 50, ["#ffffff", "#ff9fbf", "#ffd84f", "#b9a4ff"], 6);
      p.flowers(430, 600, 700, 870, 34, ["#ffffff", "#ff9fbf", "#ffd84f", "#b9a4ff"], 6);
      p.rays(520, 0, 900, "#fff2b8", 8, 0.9, 2.1, 0.2);
      p.motes(60, 540, 330, 850, 36);
    },
    front(p) {
      frontGrass(p, GRASS, 876, 200, 40);
    },
  },

  // ---------- Ekran startowy: wyspa o złotej godzinie ----------
  komenco: {
    spots: [],
    ambient: "fireflies",
    back(p) {
      const { rnd } = p;
      p.wash(0, 0, 600, 900, [[0, "#3d4fb8"], [0.2, "#7d74dc"], [0.4, "#ffa3a8"], [0.55, "#ffd98e"]]);
      p.glow(300, 520, 420, "#fff0a8", 1);
      p.glow(300, 520, 90, "#ffffff", 0.95);
      for (let i = 0; i < 40; i++) p.ellipse(rnd(600), rnd(190), rnd(0.6, 1.5), rnd(0.6, 1.5), rgba("#fffbe6", rnd(0.4, 0.95)));
      for (const [x, y, s] of [[90, 330, 92], [530, 300, 100], [420, 410, 60], [30, 450, 80], [580, 460, 84]]) p.cloud(x, y, s, "#fff3dc", "#e58fb0", 0.85);
      p.wash(0, 545, 600, 180, [[0, "#ffd79a"], [0.3, "#e08cae"], [1, "#4c5cba"]]);
      for (let i = 0; i < 170; i++) { const t = rnd(); p.ellipse(rnd() > 0.4 ? 300 + rnd(-1, 1) * (24 + t * 140) : rnd(600), 549 + t * 160, 4 + t * 30 * rnd(), 0.8 + t * 1.8, rgba(rnd() > 0.35 ? "#fff3c0" : "#47409a", 0.42)); }
      // wyspa z zamkiem na horyzoncie
      p.shape("M70,556 Q110,520 150,512 Q170,470 200,466 Q236,500 262,520 Q300,530 320,556 Z", p.lin(0, 466, 0, 556, "#7a64b0", "#c486a8"));
      p.shape("M112,520 v-46 l8,-14 8,14 v14 h14 v-28 l9,-16 9,16 v28 h12 v-12 l8,-14 8,14 v44 Z", "#6d58a8");
      for (const [x, y] of [[120, 486], [151, 480], [180, 494]]) { p.glow(x, y, 12, "#ffe08a", 0.9); p.ellipse(x, y, 1.8, 3, "#fff4c0"); }
      p.hill(wave(690, 26, 0.0085, 4.2), 910, "#c9cf5e", "#2d7a4c", { dabs: 380 });
      p.grass(-10, 610, 700, 880, 860, ["#2f7a45", "#5aa044", "#b0c950", "#ffe58c"], 22);
      p.flowers(0, 600, 720, 860, 80, ["#ffffff", "#ff9fbf", "#ffd84f", "#c9a8ff"], 6);
      p.limb([[590, 860], [560, 640], [590, 420], [560, 200], [590, -10]], 44, 26);
      p.foliage([[600, 80, 110], [500, 40, 84], [410, 0, 70], [610, 230, 60]], ["#2b3a5e", "#4b6a4c", "#93a84a", "#f0c65c", "#fff0a8"], { n: 1000, leaf: 11, light: [-0.6, 0.7] });
      p.motes(40, 560, 480, 870, 60, "#ffefac");
    },
    front(p) {
      p.grass(-10, 610, 872, 925, 260, ["#1f5a3e", "#357d44", "#7fae4c", "#f0d878"], 54);
      p.flowers(0, 600, 868, 900, 22, ["#ffffff", "#ff8fb4", "#ffd84f"], 10);
    },
  },
};

// Upodobania przedmiotów: gdzie dana rzecz wygląda naturalnie.
const LIKES = {
  "🍎": ["hang"], "🍌": ["hang"], "🍐": ["hang"],
  "🐦": ["sit", "air"], "🐿️": ["sit"], "🐰": ["sit"], "🐸": ["pond", "sit"], "🦋": ["air"],
  "🌙": ["air"], "☀️": ["air"], "⭐": ["air"], "☁️": ["air"], "🌧️": ["air"], "💨": ["air"], "🌈": ["air"],
  "🪁": ["air"], "🎈": ["air"], "✈️": ["air"], "⚡": ["air"],
  "💧": ["sit", "air"], "🔥": ["sit"], "⛰️": ["sit"], "🌸": ["sit"], "🦉": ["sit"],
  "😊": ["air", "sit"], "😢": ["air", "sit"], "😱": ["air", "sit"],
};

// Rozstawia przedmioty zadania po miejscach sceny. Miejsca są losowe, ale
// najpierw obsługujemy najbardziej wybredne przedmioty (żaba chce na staw).
export function placeObjects(zoneId, objects) {
  const free = (SCENES[zoneId]?.spots ?? SCENES.fruktejo.spots).map((s, i) => ({ s, i, r: Math.random() }));
  free.sort((a, b) => a.r - b.r);
  // Dwa duże przedmioty (granda/malgranda) nie mogą stać jeden pod drugim
  // w ciasnym miejscu — dostają środkowy i dolny rząd z przerwą.
  const order = [...objects].sort((a, b) => (LIKES[a.emoji]?.length ?? 9) - (LIKES[b.emoji]?.length ?? 9));
  const out = new Map();
  for (const o of order) {
    let likes = LIKES[o.emoji] ?? ["sit", "hang", "pond", "air"];
    if (o.anim === "fly") likes = ["air"];
    let k = -1;
    for (const l of likes) {
      k = free.findIndex((f) => f.s[2] === l);
      if (k >= 0) break;
    }
    if (k < 0) k = 0;
    out.set(o, free.splice(k, 1)[0].s);
  }
  return out;
}

// ---------- Rysowanie na ekranie ----------

const cover = (w, h) => {
  const s = Math.max(w / SCENE_W, h / SCENE_H);
  return { s, dx: (w - SCENE_W * s) / 2, dy: h - SCENE_H * s };
};

// Pozycja punktu sceny w pikselach elementu o rozmiarze w×h.
export function sceneToPx(x, y, w, h) {
  const { s, dx, dy } = cover(w, h);
  return { x: dx + x * s, y: dy + y * s, s };
}

const AMBIENT_COUNT = { petals: 10, motes: 10, fireflies: 14, snow: 16, gulls: 3, sparkles: 12 };

// Montuje scenę w elemencie: płótno tła, żywe drobinki (czysty CSS)
// i płótno pierwszego planu (trawa zasłaniająca stopy postaci).
export function mountScene(host, frontHost, id) {
  const scene = SCENES[id];
  if (!scene) { host.innerHTML = ""; if (frontHost) frontHost.innerHTML = ""; return; }
  const w = host.clientWidth || window.innerWidth;
  const h = host.clientHeight || window.innerHeight;
  const key = `${id}|${w}|${h}`;
  if (host.dataset.key === key) return; // ta sama scena już wisi
  host.dataset.key = key;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const layer = (paint, seed) => {
    const c = document.createElement("canvas");
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
    const ctx = c.getContext("2d");
    const { s, dx, dy } = cover(w, h);
    ctx.setTransform(s * dpr, 0, 0, s * dpr, dx * dpr, dy * dpr);
    paint(painter(ctx, seed));
    return c;
  };
  const seed = [...id].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7);
  const air = document.createElement("div");
  air.className = `ambient ambient-${scene.ambient}`;
  for (let i = 0; i < (AMBIENT_COUNT[scene.ambient] ?? 0); i++) {
    const m = document.createElement("i");
    m.style.cssText = `left:${(i * 61.8) % 100}%;top:${20 + ((i * 38.2) % 70)}%;--d:${(6 + (i * 2.7) % 7).toFixed(1)}s;--o:-${((i * 3.1) % 9).toFixed(1)}s;--k:${(0.6 + ((i * 0.37) % 0.8)).toFixed(2)}`;
    air.append(m);
  }
  host.replaceChildren(layer((p) => { scene.back(p); p.vignette(SCENE_W, SCENE_H); }, seed), air);
  frontHost?.replaceChildren(layer((p) => scene.front(p), seed + 5));
}
