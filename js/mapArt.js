// Malowana mapa wyspy (canvas). Rysujemy w układzie 600×960, czyli
// 6× współrzędne stref (zone.map: x 0–100, y 0–160). Morze wypełnia cały
// ekran, a wyspa mieści się w podanym prostokącie `box`.

import { painter, mix, rgba } from "./paint.js";

const LEAF = ["#1f5a36", "#35853c", "#6bb344", "#b5d95c", "#f2f5a4"];

const COAST = [[92, 262], [180, 222], [300, 236], [410, 214], [512, 262], [562, 350], [548, 440], [506, 520], [548, 604], [566, 690], [528, 770], [536, 846], [494, 912], [404, 924], [330, 878], [222, 880], [112, 858], [48, 776], [72, 684], [44, 596], [82, 500], [46, 404], [54, 318]];

function closed(pts, grow = 0) {
  const cx = 300;
  const cy = 570;
  const P = pts.map(([x, y]) => {
    const l = Math.hypot(x - cx, y - cy);
    return [x + ((x - cx) / l) * grow, y + ((y - cy) / l) * grow];
  });
  const n = P.length;
  let d = `M${P[0]}`;
  for (let i = 0; i < n; i++) {
    const [a, b, c, e] = [P[(i + n - 1) % n], P[i], P[(i + 1) % n], P[(i + 2) % n]];
    d += ` C${b[0] + (c[0] - a[0]) / 6},${b[1] + (c[1] - a[1]) / 6} ${c[0] - (e[0] - b[0]) / 6},${c[1] - (e[1] - b[1]) / 6} ${c}`;
  }
  return `${d} Z`;
}

function house(p, x, y, s, roof) {
  p.ellipse(x, y + 2, s * 0.8, s * 0.18, "rgba(20,50,30,.3)");
  p.shape(`M${x - s * 0.5},${y} v${-s * 0.62} h${s} v${s * 0.62} Z`, p.lin(x - s * 0.5, 0, x + s * 0.5, 0, "#fff8e4", "#e2c6a4"));
  p.shape(`M${x - s * 0.7},${y - s * 0.55} Q${x - s * 0.2},${y - s * 0.9} ${x},${y - s * 1.3} Q${x + s * 0.2},${y - s * 0.9} ${x + s * 0.7},${y - s * 0.55} Z`, p.lin(x - s * 0.6, y - s, x + s * 0.6, y - s * 0.4, mix(roof, "#ffe0b0", 0.4), roof));
  p.shape(`M${x - s * 0.12},${y} v${-s * 0.32} h${s * 0.24} v${s * 0.32} Z`, "#7a4632");
  p.ellipse(x + s * 0.3, y - s * 0.34, s * 0.09, s * 0.11, "#ffd977");
}

function tree(p, x, y, r, blossom) {
  p.ellipse(x + 2, y + 2, r * 0.9, r * 0.26, "rgba(20,50,30,.3)");
  p.limb([[x, y], [x, y - r * 0.7]], r * 0.14, r * 0.1);
  p.foliage([[x, y - r * 1.25, r * 0.72], [x - r * 0.5, y - r * 0.9, r * 0.5], [x + r * 0.5, y - r * 0.9, r * 0.5]], LEAF, { n: 110, leaf: r * 0.17, blossom });
}

function mountain(p, x, y, w, h) {
  const { rnd, ctx } = p;
  const d = `M${x - w},${y} Q${x - w * 0.5},${y - h * 0.5} ${x - w * 0.12},${y - h * 0.94} Q${x},${y - h * 1.04} ${x + w * 0.14},${y - h * 0.9} Q${x + w * 0.5},${y - h * 0.46} ${x + w},${y} Z`;
  p.shape(d, p.lin(x - w * 0.6, y - h, x + w * 0.7, y, "#d9c9f2", "#8d7cc4", "#55508f"));
  p.clip(d, () => {
    for (let i = 0; i < 30; i++) {
      const cx = x + rnd(-w, w) * 0.8;
      ctx.strokeStyle = rgba(cx < x ? "#fbe6ee" : "#3e3a78", rnd(0.1, 0.3));
      ctx.lineWidth = rnd(2, 6);
      ctx.beginPath(); ctx.moveTo(cx, y - rnd(h)); ctx.lineTo(cx + (cx < x ? -12 : 12), y - rnd(h * 0.4)); ctx.stroke();
    }
    p.shape(`M${x - w * 0.4},${y - h * 0.62} l${w * 0.16},${h * 0.03} l${w * 0.1},${h * 0.09} l${w * 0.14},${-h * 0.1} l${w * 0.12},${h * 0.1} l${w * 0.24},${-h * 0.1} L${x + w * 0.2},${y - h * 1.2} L${x - w * 0.2},${y - h * 1.2} Z`, p.lin(x - w * 0.3, 0, x + w * 0.3, 0, "#ffffff", "#c9ccf4"));
  });
}

export function paintMap(canvas, W, H, box, roadD) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const sea = painter(ctx, 5);
  sea.wash(0, 0, W, H, [[0, "#3ab7e6"], [0.45, "#27a3d2"], [1, "#1c6fb4"]]);
  sea.glow(W * 0.25, H * 0.12, H * 0.5, "#d8fbff", 0.6);
  for (let i = 0; i < 230; i++) {
    const y = sea.rnd(H);
    sea.ellipse(sea.rnd(W), y, sea.rnd(4, 20), sea.rnd(0.6, 1.6), rgba(sea.rnd() > 0.4 ? "#ffffff" : "#0d5c9e", sea.rnd(0.08, 0.34)));
  }

  const k = (box.w / 600) * dpr;
  ctx.setTransform(k, 0, 0, k, box.x * dpr, box.y * dpr);
  const p = painter(ctx, 21);
  const { rnd } = p;

  // mielizna, piana, klif, plaża, ląd
  p.shape(closed(COAST, 44), "rgba(120,236,232,.26)");
  p.shape(closed(COAST, 28), "rgba(150,246,236,.42)");
  p.shape(closed(COAST, 15), null, "rgba(255,255,255,.75)", 4);
  ctx.save(); ctx.translate(0, 17); p.shape(closed(COAST, 4), "rgba(10,60,110,.4)"); ctx.restore();
  ctx.save(); ctx.translate(0, 9); p.shape(closed(COAST, 3), "#bd8450"); ctx.restore();
  p.shape(closed(COAST, 4), p.lin(60, 220, 540, 920, "#fff3c8", "#f3cc88"));
  const land = closed(COAST, -17);
  p.shape(land, p.lin(80, 240, 540, 920, "#c2e368", "#7fc24e", "#3f9648"));
  p.clip(land, () => {
    for (let i = 0; i < 700; i++) p.ellipse(rnd(600), rnd(200, 940), rnd(8, 34), rnd(2, 6), rgba(["#e6f28c", "#4fa446", "#2f7f44", "#a6d957"][Math.floor(rnd(4))], rnd(0.1, 0.32)));
    p.glow(230, 420, 260, "#fff8b8", 0.32);
    p.glow(130, 540, 150, "#1f6a3c", 0.55, "multiply");
    // pole i sad
    p.glow(110, 760, 110, "#ffe888", 0.4);
  });
  // plaża Marbordo wcina się w ląd
  p.shape("M590,300 Q520,300 470,352 Q450,400 500,440 Q540,452 575,430 Z", p.lin(470, 300, 570, 440, "#fff3c8", "#f3cf8c"));
  // jezioro i rzeka z gór
  p.shape("M334,470 Q300,476 290,500 Q300,526 340,522 Q372,512 362,486 Q352,470 334,470 Z", p.lin(300, 470, 350, 524, "#c8f4f6", "#3fb4d6"), "#eaffff", 3);
  p.shape("M292,510 Q250,530 262,590 Q272,640 240,700 Q220,760 250,800 Q264,840 246,884", null, "#5cc6e0", 9);
  p.shape("M290,508 Q248,530 260,590 Q270,640 238,700 Q218,760 248,800", null, "rgba(255,255,255,.65)", 2.4);

  // droga
  ctx.save();
  ctx.scale(6, 6);
  const road = new Path2D(roadD);
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  for (const [c, w] of [["rgba(70,70,20,.28)", 4.3], ["#c08f50", 3.5], ["#ffe9b4", 2.6]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(road); }
  ctx.setLineDash([0.1, 2.6]); ctx.strokeStyle = "rgba(190,135,75,.75)"; ctx.lineWidth = 1; ctx.stroke(road);
  ctx.restore();

  // Monto — szczyty po prawej od znacznika
  mountain(p, 448, 500, 62, 120); mountain(p, 500, 520, 52, 88); mountain(p, 408, 508, 34, 58);
  // Kastelo
  const cs = (x, y, w, h) => p.shape(`M${x},${y} v${-h} h${w} v${h} Z`, p.lin(x, 0, x + w, 0, "#fff0e0", "#d6b0b8", "#9c7fae"));
  p.ellipse(106, 334, 66, 12, "rgba(20,50,30,.3)");
  cs(66, 334, 80, 48); cs(54, 334, 24, 74); cs(134, 334, 24, 74); cs(92, 310, 28, 76);
  for (const [x, y, w] of [[50, 260, 32], [130, 260, 32], [87, 234, 38]]) { p.shape(`M${x},${y} L${x + w / 2},${y - w * 1.3} L${x + w},${y} Z`, p.lin(x, 0, x + w, 0, "#a99af0", "#5e4db4")); p.shape(`M${x + w / 2},${y - w * 1.3} v-12 l14,5 -14,6 Z`, "#ff6f7c"); }
  p.shape("M96,334 v-20 q10,-16 20,0 v20 Z", "#5d3a5e");
  for (const [x, y] of [[66, 284], [146, 284], [106, 262]]) { p.glow(x, y, 12, "#ffe08a", 0.9); p.ellipse(x, y, 3, 5, "#ffe9a0"); }
  // Arbaro
  for (const [x, y, r] of [[88, 512, 26], [132, 500, 22], [72, 560, 28], [104, 604, 26], [246, 520, 20], [252, 566, 22], [82, 640, 22], [142, 630, 20]]) tree(p, x, y, r);
  // Vilaĝo
  for (const [x, y, r, c] of [[478, 640, 34, "#e8604a"], [526, 664, 30, "#f09a3e"], [488, 704, 38, "#d9476a"], [330, 660, 30, "#f09a3e"], [440, 742, 30, "#e8604a"]]) house(p, x, y, r, c);
  tree(p, 540, 712, 15); tree(p, 312, 700, 16);
  // Fruktejo — kwitnące jabłonie
  const bl = { n: 16, r: 3, color: "#ffc0d6" };
  for (const [x, y, r] of [[84, 722, 23], [80, 780, 25], [130, 830, 25], [186, 844, 22], [232, 790, 20]]) tree(p, x, y, r, bl);
  // Marbordo — palmy, parasol, muszle
  for (const [x, y, l] of [[540, 392, 1], [556, 330, -1]]) {
    p.limb([[x, y], [x + 4 * l, y - 26], [x - 4 * l, y - 50]], 3.4, 2.2, ["#5a3a28", "#8d6040", "#c4915c", "#f3cd90"]);
    for (const a of [-2.9, -2.3, -1.4, -0.6, 0.1]) p.ellipse(x - 4 * l + Math.cos(a) * 12, y - 50 + Math.sin(a) * 6 + 4, 14, 4, a < -1.5 ? "#8fd05c" : "#3f9a4c", a * 0.35 + (a > -1.5 ? 0.7 : 0.45));
  }
  p.ellipse(440, 424, 20, 5, "rgba(120,80,40,.3)"); p.limb([[440, 424], [444, 390]], 1.6, 1.4);
  p.shape("M418,396 Q442,362 472,396 Q458,390 445,396 Q430,388 418,396 Z", p.lin(418, 380, 472, 396, "#ffb0c4", "#e23a62"));
  // Mia ĝardeno — kwietny zakątek
  p.glow(444, 868, 60, "#fff6c0", 0.6);
  p.flowers(388, 512, 836, 900, 34, ["#ff86b4", "#ffffff", "#ffd84f", "#b99cff"], 6);
  // drobne drzewa i kwiaty wypełniające polany
  for (const [x, y, r] of [[250, 270, 17], [330, 262, 15], [430, 256, 18], [330, 430, 15], [180, 440, 17], [360, 610, 14], [150, 690, 14], [360, 812, 16], [300, 846, 14], [500, 580, 15]]) tree(p, x, y, r);
  p.flowers(120, 520, 280, 820, 50, ["#ffffff", "#ffd84f", "#ff9fbf"], 3);

  // żaglówka i ryby
  p.ellipse(30, 940, 30, 5, "rgba(255,255,255,.5)");
  p.shape("M4,924 H58 Q50,942 40,942 H20 Q8,942 4,924 Z", p.lin(4, 924, 58, 942, "#ff9a6c", "#c43f4a"));
  p.limb([[32, 924], [32, 868]], 1.6, 1.2); p.shape("M35,870 Q62,892 58,916 H35 Z", "#fffaf0"); p.shape("M29,878 Q10,896 10,916 H29 Z", "#ffe2b0");

  // Ĉielo — latająca chmurna wysepka nad północnym brzegiem
  p.ellipse(348, 210, 120, 16, "rgba(20,70,90,.22)");
  p.glow(348, 120, 150, "#ffffff", 0.5);
  p.cloud(348, 148, 128, "#ffffff", "#b7c3f5"); p.cloud(260, 158, 62, "#ffffff", "#c3cdf8"); p.cloud(440, 158, 66, "#ffffff", "#c3cdf8");
  ctx.lineWidth = 5; ctx.globalAlpha = 0.75;
  ["#ff7a7a", "#ffb84d", "#ffe45c", "#7ed07a", "#66b8ff", "#b48cff"].forEach((c, i) => { ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(452, 134, 62 - i * 5, Math.PI, Math.PI * 1.97); ctx.stroke(); });
  ctx.globalAlpha = 1;
  p.cloud(396, 142, 34, "#ffffff", "#c3cdf8"); p.cloud(510, 142, 34, "#ffffff", "#c3cdf8");
  p.motes(60, 560, 60, 900, 40, "#fffbd8", 2.4);

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  sea.vignette(W, H, "#0f2a68", 0.3);
}
