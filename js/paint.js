// Pędzel gry: proceduralne malowanie na <canvas> w stylu "Świetlista bajka".
//
// Każda scena składa się z tysięcy drobnych plam (liście, źdźbła, kamienie)
// układanych od ciemnych do jasnych, z jednym źródłem światła. Losowość jest
// zawsze zasiana (rng), więc ta sama scena wygląda identycznie za każdym razem.
// Świadomie NIE używamy ctx.filter (brak w starszym Safari) — miękkość
// i poświata pochodzą z gradientów i trybów mieszania.

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- Płótna, które przeżyją telefon ----------
// Telefon potrafi po cichu wyczyścić płótno (gra w tle, brak pamięci karty
// graficznej) i zostaje pusty ekran. Dlatego malujemy w zwykłej pamięci
// (willReadFrequently wyłącza akcelerację), a każde płótno pamięta, jak je
// namalować od nowa. Znacznik w rogu mówi, czy obraz nadal istnieje.
export function paintCanvas(canvas, w, h, draw) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.repaint = () => {
    canvas.width = Math.round(w * dpr); // zmiana rozmiaru czyści płótno i stan pędzla
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    draw(ctx, dpr);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "rgba(255,255,255,0.03)";
    ctx.fillRect(0, 0, 1, 1);
  };
  canvas.oncontextrestored = canvas.repaint;
  canvas.repaint();
}

const isBlank = (c) => c.getContext("2d").getImageData(0, 0, 1, 1).data[3] === 0;

// Domalowuje wszystko, co zniknęło. Wołane przy zmianie ekranu i po
// powrocie do gry z tła.
export function repairCanvases() {
  for (const c of document.querySelectorAll("canvas")) {
    if (c.repaint && isBlank(c)) c.repaint();
  }
}

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const hexCache = new Map();
function rgb(hex) {
  let c = hexCache.get(hex);
  if (!c) {
    const n = parseInt(hex.slice(1), 16);
    c = [n >> 16, (n >> 8) & 255, n & 255];
    hexCache.set(hex, c);
  }
  return c;
}
export function rgba(hex, a = 1) {
  const [r, g, b] = rgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}
export function mix(h1, h2, t) {
  const a = rgb(h1);
  const b = rgb(h2);
  const k = clamp(t, 0, 1);
  const v = a.map((x, i) => Math.round(x + (b[i] - x) * k));
  return "#" + v.map((x) => x.toString(16).padStart(2, "0")).join("");
}
// Kolor z palety (od ciemnego do jasnego) dla t w 0–1.
export function ramp(pal, t) {
  const x = clamp(t, 0, 1) * (pal.length - 1);
  const i = Math.min(pal.length - 2, Math.floor(x));
  return mix(pal[i], pal[i + 1], x - i);
}

export function painter(ctx, seed = 1) {
  const R = rng(seed);
  const rnd = (a = 1, b) => (b === undefined ? R() * a : a + R() * (b - a));

  const p = {
    ctx,
    rnd,

    // Pionowy gradient: [[0,"#..."],[1,"#..."]]
    wash(x, y, w, h, stops) {
      const g = ctx.createLinearGradient(0, y, 0, y + h);
      for (const [o, c] of stops) g.addColorStop(o, c);
      ctx.fillStyle = g;
      ctx.fillRect(x, y, w, h);
    },

    // Miękka kula światła lub koloru.
    glow(x, y, r, color, alpha = 0.5, mode = "screen", sy = 1) {
      ctx.save();
      ctx.globalCompositeOperation = mode;
      ctx.translate(x, y);
      ctx.scale(1, sy);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, rgba(color, alpha));
      g.addColorStop(0.45, rgba(color, alpha * 0.42));
      g.addColorStop(1, rgba(color, 0));
      ctx.fillStyle = g;
      ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.restore();
    },

    shape(d, fill, stroke, lw = 1) {
      const path = new Path2D(d);
      if (fill) { ctx.fillStyle = fill; ctx.fill(path); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineCap = "round"; ctx.stroke(path); }
      return path;
    },

    lin(x1, y1, x2, y2, ...cols) {
      const g = ctx.createLinearGradient(x1, y1, x2, y2);
      cols.forEach((c, i) => g.addColorStop(cols.length === 1 ? 0 : i / (cols.length - 1), c));
      return g;
    },

    ellipse(x, y, rx, ry, fill, rot = 0) {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU);
      ctx.fill();
    },

    clip(d, fn) {
      ctx.save();
      ctx.clip(new Path2D(d));
      fn();
      ctx.restore();
    },

    // Korona drzewa / krzew: liście od cienia (dół-prawo) do światła
    // (góra-lewo). lobes = [[x,y,r],...] tworzą bryłę.
    foliage(lobes, pal, { n = 520, leaf = 7, light = [-0.55, -0.8], blossom = null } = {}) {
      for (const [x, y, r] of lobes) p.ellipse(x, y, r * 0.93, r * 0.9, pal[0]);
      const area = lobes.reduce((s, l) => s + l[2] * l[2], 0);
      const dabs = [];
      for (const [cx, cy, r] of lobes) {
        const k = Math.round((n * r * r) / area);
        for (let i = 0; i < k; i++) {
          const a = rnd(TAU);
          const d = Math.sqrt(rnd()) * 1.06;
          const nx = Math.cos(a) * d;
          const ny = Math.sin(a) * d;
          const lit = 0.5 + 0.46 * (nx * light[0] + ny * light[1]) + rnd(-0.17, 0.17);
          dabs.push([cx + nx * r, cy + ny * r, lit, a]);
        }
      }
      dabs.sort((u, v) => u[2] - v[2]);
      for (const [x, y, lit, a] of dabs) {
        const s = leaf * rnd(0.6, 1.25);
        p.ellipse(x, y, s, s * 0.56, ramp(pal, lit), a + rnd(-0.8, 0.8));
      }
      if (blossom) {
        for (let i = 0; i < blossom.n; i++) {
          const [x, y, lit] = dabs[Math.floor(rnd(dabs.length * 0.35, dabs.length))];
          p.blossom(x, y, blossom.r * rnd(0.7, 1.2), mix(blossom.color, "#ffffff", lit * 0.5), blossom.core);
        }
      }
    },

    blossom(x, y, r, color, core = "#ffd35c") {
      const a0 = rnd(TAU);
      for (let i = 0; i < 5; i++) {
        const a = a0 + (i * TAU) / 5;
        p.ellipse(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.56, r * 0.42, color, a);
      }
      p.ellipse(x, y, r * 0.32, r * 0.32, core);
    },

    // Pień / gałąź: zwężająca się wstęga wzdłuż punktów, z korą i światłem.
    limb(pts, w0, w1, pal = ["#3d2418", "#6e452a", "#a87448", "#dba968"]) {
      const N = 42;
      const at = (t) => {
        const x = t * (pts.length - 1);
        const i = Math.min(pts.length - 2, Math.floor(x));
        const f = x - i;
        const P = (j) => pts[clamp(j, 0, pts.length - 1)];
        const c = (k) => {
          const [a, b, d, e] = [P(i - 1)[k], P(i)[k], P(i + 1)[k], P(i + 2)[k]];
          return 0.5 * (2 * b + (d - a) * f + (2 * a - 5 * b + 4 * d - e) * f * f + (3 * b - a - 3 * d + e) * f * f * f);
        };
        return [c(0), c(1)];
      };
      const line = [];
      for (let i = 0; i <= N; i++) {
        const t = i / N;
        const [x, y] = at(t);
        const [x2, y2] = at(Math.min(1, t + 0.01));
        const [x1, y1] = at(Math.max(0, t - 0.01));
        const L = Math.hypot(x2 - x1, y2 - y1) || 1;
        line.push([x, y, -(y2 - y1) / L, (x2 - x1) / L, w0 + (w1 - w0) * t]);
      }
      ctx.beginPath();
      line.forEach(([x, y, nx, ny, w], i) => ctx[i ? "lineTo" : "moveTo"](x + nx * w, y + ny * w));
      for (const [x, y, nx, ny, w] of [...line].reverse()) ctx.lineTo(x - nx * w, y - ny * w);
      ctx.closePath();
      ctx.fillStyle = pal[1];
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.lineCap = "round";
      for (let k = 0; k < Math.max(8, w0 * 1.5); k++) {
        const off = rnd(-1, 1);
        const s = Math.floor(rnd(N - 8));
        const e = Math.min(N, s + Math.floor(rnd(5, 18)));
        // Światło pada z lewej-góry: decyduje kierunek normalnej na ekranie.
        const [, , nx, ny] = line[s];
        const lit = 0.45 + 0.42 * off * (nx * -0.7 + ny * -0.7) + rnd(-0.12, 0.12);
        ctx.strokeStyle = rgba(ramp(pal, lit), 0.8);
        ctx.lineWidth = rnd(1, Math.max(1.6, w0 * 0.14));
        ctx.beginPath();
        for (let i = s; i <= e; i++) {
          const [x, y, ax, ay, w] = line[i];
          ctx[i === s ? "moveTo" : "lineTo"](x + ax * w * off, y + ay * w * off + Math.sin(i * 0.9 + k) * 0.7);
        }
        ctx.stroke();
      }
      ctx.restore();
    },

    // Kępa trawy na pasie [x0,x1]×[y0,y1]; źdźbła bliżej dołu są większe.
    grass(x0, x1, y0, y1, n, pal, h = 16, lean = 0.2) {
      const bl = [];
      for (let i = 0; i < n; i++) bl.push([rnd(x0, x1), rnd(y0, y1)]);
      bl.sort((a, b) => a[1] - b[1]);
      for (const [x, y] of bl) {
        const depth = (y - y0) / Math.max(1, y1 - y0);
        const s = h * (0.45 + depth * 0.8) * rnd(0.6, 1.3);
        const l = s * (lean + rnd(-0.45, 0.45));
        const w = 0.7 + s * 0.075;
        ctx.fillStyle = ramp(pal, rnd(0.15, 1));
        ctx.beginPath();
        ctx.moveTo(x - w, y);
        ctx.quadraticCurveTo(x + l * 0.25 - w * 0.5, y - s * 0.6, x + l, y - s);
        ctx.quadraticCurveTo(x + l * 0.35 + w * 0.8, y - s * 0.55, x + w, y);
        ctx.fill();
      }
    },

    // Łąka: wzgórze o linii topY(x), z gradientem i pociągnięciami pędzla.
    hill(topY, bottom, cTop, cBottom, { x0 = -20, x1 = 620, dabs = 260, vary = 0.22 } = {}) {
      const ys = [];
      ctx.beginPath();
      ctx.moveTo(x0, bottom);
      for (let x = x0; x <= x1; x += 8) { const y = topY(x); ys.push(y); ctx.lineTo(x, y); }
      ctx.lineTo(x1, bottom);
      ctx.closePath();
      const top = Math.min(...ys);
      ctx.fillStyle = p.lin(0, top, 0, bottom, cTop, cBottom);
      ctx.fill();
      ctx.save();
      ctx.clip();
      for (let i = 0; i < dabs; i++) {
        const x = rnd(x0, x1);
        const t = Math.pow(rnd(), 1.3);
        const y = topY(x) + t * (bottom - top);
        const c = mix(mix(cTop, cBottom, t), rnd() < 0.55 ? "#fff3b0" : "#123a2a", rnd(vary));
        p.ellipse(x, y, rnd(14, 46), rnd(1.6, 5), rgba(c, 0.5), rnd(-0.08, 0.08));
      }
      ctx.restore();
      // jasna krawędź — światło ślizga się po grzbiecie
      ctx.beginPath();
      for (let x = x0; x <= x1; x += 8) ctx[x === x0 ? "moveTo" : "lineTo"](x, topY(x) + 1);
      ctx.strokeStyle = rgba(mix(cTop, "#fff6c4", 0.6), 0.7);
      ctx.lineWidth = 2.4;
      ctx.stroke();
    },

    cloud(x, y, s, light = "#ffffff", shade = "#c4d4f2", alpha = 1) {
      ctx.save();
      ctx.globalAlpha = alpha;
      const puffs = [];
      for (let i = 0; i < 9; i++) {
        const t = i / 8;
        puffs.push([x + (t - 0.5) * s * 2, y - Math.sin(t * Math.PI) * s * 0.42 * rnd(0.6, 1.15), s * (0.17 + 0.26 * Math.sin(t * Math.PI))]);
      }
      for (const [a, b, r] of puffs) p.ellipse(a, b + r * 0.22, r * 1.05, r * 0.92, shade);
      for (const [a, b, r] of puffs) {
        const g = ctx.createRadialGradient(a - r * 0.3, b - r * 0.4, r * 0.1, a, b, r);
        g.addColorStop(0, light);
        g.addColorStop(0.62, rgba(light, 0.92));
        g.addColorStop(1, rgba(light, 0));
        ctx.fillStyle = g;
        ctx.fillRect(a - r, b - r, r * 2, r * 2);
      }
      ctx.restore();
    },

    // Snopy światła z punktu (x,y) w dół.
    rays(x, y, len, color = "#fff2b8", n = 7, spread = 0.9, dir = Math.PI * 0.42, alpha = 0.2) {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      for (let i = 0; i < n; i++) {
        const a = dir + (i / (n - 1) - 0.5) * spread + rnd(-0.03, 0.03);
        const w = rnd(0.02, 0.055);
        const g = ctx.createRadialGradient(x, y, len * 0.08, x, y, len);
        const k = alpha * rnd(0.5, 1);
        g.addColorStop(0, rgba(color, k));
        g.addColorStop(0.6, rgba(color, k * 0.45));
        g.addColorStop(1, rgba(color, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(a - w) * len, y + Math.sin(a - w) * len);
        ctx.lineTo(x + Math.cos(a + w) * len, y + Math.sin(a + w) * len);
        ctx.fill();
      }
      ctx.restore();
    },

    mist(y, h, color, alpha = 0.5, x0 = -20, x1 = 620) {
      ctx.fillStyle = p.lin(0, y - h, 0, y + h, rgba(color, 0), rgba(color, alpha), rgba(color, 0));
      ctx.fillRect(x0, y - h, x1 - x0, h * 2);
    },

    stone(x, y, rx, ry, base = "#8d93a8") {
      p.ellipse(x, y + ry * 0.75, rx * 1.1, ry * 0.4, "rgba(20,40,40,.22)");
      const g = ctx.createRadialGradient(x - rx * 0.4, y - ry * 0.5, rx * 0.1, x, y, rx * 1.1);
      g.addColorStop(0, mix(base, "#fffbe8", 0.6));
      g.addColorStop(0.5, base);
      g.addColorStop(1, mix(base, "#1f2a44", 0.45));
      p.ellipse(x, y, rx, ry, g);
    },

    flowers(x0, x1, y0, y1, n, colors, r = 5) {
      const f = [];
      for (let i = 0; i < n; i++) f.push([rnd(x0, x1), rnd(y0, y1)]);
      f.sort((a, b) => a[1] - b[1]);
      for (const [x, y] of f) {
        const s = r * (0.6 + 0.7 * ((y - y0) / Math.max(1, y1 - y0))) * rnd(0.75, 1.2);
        ctx.strokeStyle = "#3f7d3a";
        ctx.lineWidth = s * 0.22;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + s * 0.4, y + s, x + s * 0.1, y + s * 2.4);
        ctx.stroke();
        p.blossom(x, y, s, colors[Math.floor(rnd(colors.length))]);
      }
    },

    // Drobinki światła w powietrzu.
    motes(x0, x1, y0, y1, n, color = "#fff6c8", r = 3) {
      for (let i = 0; i < n; i++) p.glow(rnd(x0, x1), rnd(y0, y1), r * rnd(1, 3.4), color, rnd(0.25, 0.8));
    },

    vignette(w, h, color = "#1c2350", alpha = 0.32) {
      const g = ctx.createRadialGradient(w / 2, h * 0.48, h * 0.3, w / 2, h * 0.5, h * 0.72);
      g.addColorStop(0, rgba(color, 0));
      g.addColorStop(1, rgba(color, alpha));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    },
  };
  return p;
}
