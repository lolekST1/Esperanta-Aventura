// Postacie gry (SVG): całe sylwetki NPC i awatarów w stylu "Świetlista bajka".
//
// Układ 240×320, środek x=120, stopy y≈306. Głowy wszystkich awatarów mają tę
// samą geometrię (środek 120,112), więc każde ubranie pasuje każdemu.
// Portret to po prostu inny kadr (viewBox) tej samej postaci.
//
// Klasy ożywiane w CSS:
//   .c-eye   — mruganie           .c-mouth / .c-open — usta: zamknięte / mówi
//   .c-sway  — ogon, skrzydła     .c-breath          — oddech tułowia
//
// Kolor włosów/sierści awatara to zmienna --hair; cienie i światła to
// półprzezroczyste nakładki, dzięki czemu działają na każdym kolorze.

const FULL = "0 0 240 320";
const PORTRAIT = "22 2 196 196";

const svg = (box, inner, style = "") =>
  `<svg viewBox="${box}" ${style ? `style="${style}"` : ""} aria-hidden="true">${inner}</svg>`;

// ---------- Wspólne klocki ----------

const eye = (x, y, r = 13, iris = "c-iris-brown") => `
  <g class="c-eye" style="transform-origin:${x}px ${y}px">
    <ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.18}" fill="#fff"/>
    <ellipse cx="${x}" cy="${y - r * 0.5}" rx="${r}" ry="${r * 0.68}" fill="#5b4a86" opacity=".16"/>
    <ellipse cx="${x}" cy="${y + r * 0.1}" rx="${r * 0.76}" ry="${r * 0.92}" fill="url(#${iris})"/>
    <ellipse cx="${x}" cy="${y + r * 0.08}" rx="${r * 0.42}" ry="${r * 0.54}" fill="#1f1424"/>
    <circle cx="${x + r * 0.28}" cy="${y - r * 0.36}" r="${r * 0.28}" fill="#fff"/>
    <circle cx="${x - r * 0.3}" cy="${y + r * 0.5}" r="${r * 0.14}" fill="#fff" opacity=".85"/>
    <path d="M${x - r * 1.04},${y - r * 0.42} Q${x - r * 0.9},${y - r * 1.2} ${x},${y - r * 1.2} Q${x + r * 0.9},${y - r * 1.2} ${x + r * 1.04},${y - r * 0.42}" fill="none" stroke="#3a2230" stroke-width="${r * 0.17}" stroke-linecap="round"/>
  </g>`;

const mouth = (x, y, w = 15, c = "#5a2a30") => `
  <path class="c-mouth" d="M${x - w},${y} Q${x},${y + w * 0.82} ${x + w},${y}" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/>
  <g class="c-open" style="transform-origin:${x}px ${y}px">
    <path d="M${x - w * 0.86},${y - 1} Q${x},${y + 3} ${x + w * 0.86},${y - 1} Q${x + w * 0.62},${y + w * 1.35} ${x},${y + w * 1.35} Q${x - w * 0.62},${y + w * 1.35} ${x - w * 0.86},${y - 1} Z" fill="#7d2536"/>
    <ellipse cx="${x}" cy="${y + w * 0.98}" rx="${w * 0.46}" ry="${w * 0.32}" fill="#ff8f8f"/>
  </g>`;

const cheeks = (y = 134, dx = 50, c = "#ff7f86", o = 0.5) =>
  `<ellipse cx="${120 - dx}" cy="${y}" rx="12" ry="8" fill="${c}" opacity="${o}"/><ellipse cx="${120 + dx}" cy="${y}" rx="12" ry="8" fill="${c}" opacity="${o}"/>`;

// Światło na kuli głowy + cień od spodu: robi z płaskiego kółka bryłę.
const volume = (cx, cy, rx, ry) => `
  <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#c-shade)"/>
  <ellipse cx="${cx - rx * 0.3}" cy="${cy - ry * 0.5}" rx="${rx * 0.46}" ry="${ry * 0.3}" fill="url(#c-gloss)" transform="rotate(-18 ${cx - rx * 0.3} ${cy - ry * 0.5})"/>`;

const tuft = (pts, c, w = 3, o = 0.5) =>
  `<path d="${pts}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" opacity="${o}"/>`;

const ground = `<ellipse cx="120" cy="307" rx="66" ry="9" fill="#1c2a3a" opacity=".26"/>`;

// ---------- NPC ----------

const VULPO = () => `
  <g class="c-sway" style="transform-origin:160px 272px">
    <path d="M150,280 C196,292 232,262 226,206 C223,176 206,170 202,186 C200,214 178,232 154,240 Z" fill="url(#c-vulpo)"/>
    <path d="M226,206 C223,176 206,170 202,186 C201,196 198,204 194,211 L206,212 L208,222 L222,218 C226,214 226,212 226,206 Z" fill="#fff3df"/>
    ${tuft("M168,266 Q198,262 212,232", "#fff", 5, 0.22)}
  </g>
  <g class="c-breath">
    <path d="M84,196 C62,220 60,290 84,300 H156 C180,290 178,220 156,196 Z" fill="url(#c-vulpo)"/>
    <path d="M100,204 C88,232 92,286 120,292 C148,286 152,232 140,204 Z" fill="#fff3df"/>
    <path d="M84,196 C62,220 60,290 84,300 H156 C180,290 178,220 156,196 Z" fill="url(#c-shade)"/>
  </g>
  <path d="M82,214 C62,226 56,250 66,262 C76,266 86,250 92,232 Z" fill="url(#c-vulpo)"/><ellipse cx="68" cy="258" rx="10" ry="9" fill="#5d2f28"/>
  <path d="M158,214 C178,226 184,250 174,262 C164,266 154,250 148,232 Z" fill="url(#c-vulpo)"/><ellipse cx="172" cy="258" rx="10" ry="9" fill="#5d2f28"/>
  <ellipse cx="97" cy="299" rx="20" ry="10" fill="#5d2f28"/><ellipse cx="143" cy="299" rx="20" ry="10" fill="#5d2f28"/>
  <path d="M92,182 Q120,204 150,182 L156,200 Q120,222 84,200 Z" fill="url(#c-scarf)"/><path d="M142,200 L160,238 L143,234 L134,206 Z" fill="url(#c-scarf)"/>
  <path d="M58,92 C46,50 50,18 60,10 C84,20 104,44 108,66 Z" fill="url(#c-vulpo)"/><path d="M66,76 C60,48 60,34 65,28 C80,36 92,50 95,64 Z" fill="#7a3230"/><path d="M50,30 Q53,14 60,10 Q70,14 78,22 Q64,20 50,30 Z" fill="#5d2f28"/>
  <path d="M182,92 C194,50 190,18 180,10 C156,20 136,44 132,66 Z" fill="url(#c-vulpo)"/><path d="M174,76 C180,48 180,34 175,28 C160,36 148,50 145,64 Z" fill="#7a3230"/><path d="M190,30 Q187,14 180,10 Q170,14 162,22 Q176,20 190,30 Z" fill="#5d2f28"/>
  <path d="M120,46 C168,46 194,78 194,112 C206,126 208,142 202,148 C186,150 176,162 160,172 C146,184 132,190 120,190 C108,190 94,184 80,172 C64,162 54,150 38,148 C32,142 34,126 46,112 C46,78 72,46 120,46 Z" fill="url(#c-vulpo)"/>
  <path d="M46,122 C36,132 34,144 38,148 C54,150 64,162 80,172 C94,184 108,190 120,190 C132,190 146,184 160,172 C176,162 186,150 202,148 C206,144 204,132 194,122 C184,142 160,146 146,132 C136,122 128,122 120,132 C112,122 104,122 94,132 C80,146 56,142 46,122 Z" fill="#fff3df"/>
  <path d="M120,46 C168,46 194,78 194,112 C206,126 208,142 202,148 C186,150 176,162 160,172 C146,184 132,190 120,190 C108,190 94,184 80,172 C64,162 54,150 38,148 C32,142 34,126 46,112 C46,78 72,46 120,46 Z" fill="url(#c-shade)"/>
  <ellipse cx="96" cy="68" rx="34" ry="15" fill="url(#c-gloss)" transform="rotate(-16 96 68)"/>
  ${tuft("M112,48 Q116,34 126,30 M120,48 Q126,38 136,38", "#e0641c", 6, 1)}
  ${cheeks(146, 52, "#ff7a5c", 0.45)}
  ${eye(88, 116, 14, "c-iris-green")}${eye(152, 116, 14, "c-iris-green")}
  <path d="M108,144 Q120,137 132,144 Q130,156 120,159 Q110,156 108,144 Z" fill="#3c1f28"/><ellipse cx="116" cy="146" rx="4" ry="2.2" fill="#fff" opacity=".6"/>
  ${mouth(120, 165, 13)}`;

const URSO = () => `
  <g class="c-breath">
    <path d="M76,190 C40,214 38,292 74,302 H166 C202,292 200,214 164,190 Z" fill="url(#c-urso)"/>
    <ellipse cx="120" cy="252" rx="44" ry="44" fill="#f6d9ac"/>
    <path d="M76,190 C40,214 38,292 74,302 H166 C202,292 200,214 164,190 Z" fill="url(#c-shade)"/>
  </g>
  <path d="M74,206 C44,220 36,254 48,268 C62,276 78,256 86,234 Z" fill="url(#c-urso)"/><path d="M166,206 C196,220 204,254 192,268 C178,276 162,256 154,234 Z" fill="url(#c-urso)"/>
  <ellipse cx="88" cy="297" rx="27" ry="14" fill="#8a5630"/><ellipse cx="152" cy="297" rx="27" ry="14" fill="#8a5630"/><ellipse cx="88" cy="298" rx="13" ry="7" fill="#f2cfa0"/><ellipse cx="152" cy="298" rx="13" ry="7" fill="#f2cfa0"/>
  <path d="M84,188 Q120,212 156,188 L160,204 Q120,228 80,204 Z" fill="url(#c-blue)"/><path d="M106,206 l14,8 14,-8 v20 l-14,-8 -14,8 Z" fill="#ffd56a"/>
  <circle cx="62" cy="58" r="26" fill="url(#c-urso)"/><circle cx="64" cy="61" r="14" fill="#f0b98c"/><circle cx="178" cy="58" r="26" fill="url(#c-urso)"/><circle cx="176" cy="61" r="14" fill="#f0b98c"/>
  <ellipse cx="120" cy="116" rx="80" ry="76" fill="url(#c-urso)"/>${volume(120, 116, 80, 76)}
  <ellipse cx="120" cy="150" rx="41" ry="31" fill="#fbe4bd"/>
  ${cheeks(142, 60)}
  ${eye(88, 108, 12.5)}${eye(152, 108, 12.5)}
  ${tuft("M76,84 Q86,76 98,81 M142,81 Q154,76 164,84", "#6a3f22", 5, 0.75)}
  <path d="M104,136 Q120,126 136,136 Q134,150 120,152 Q106,150 104,136 Z" fill="#40252a"/><ellipse cx="114" cy="136" rx="5" ry="2.6" fill="#fff" opacity=".55"/>
  ${mouth(120, 160, 13)}`;

const PAPAGO = () => `
  <g class="c-sway" style="transform-origin:120px 260px"><path d="M102,262 L92,316 L112,304 L120,320 L128,304 L148,316 L138,262 Z" fill="url(#c-blue)"/></g>
  <g class="c-breath">
    <path d="M78,176 C54,212 62,282 120,292 C178,282 186,212 162,176 Z" fill="url(#c-papago)"/>
    <path d="M96,190 C84,222 92,268 120,278 C148,268 156,222 144,190 Z" fill="#ffcf5e"/>
    ${tuft("M104,214 q8,8 16,0 q8,8 16,0 M102,234 q9,8 18,0 q9,8 18,0 M108,254 q6,6 12,0 q6,6 12,0", "#f09a2e", 3.4, 0.8)}
    <path d="M78,176 C54,212 62,282 120,292 C178,282 186,212 162,176 Z" fill="url(#c-shade)"/>
  </g>
  <g class="c-wing-l" style="transform-origin:84px 196px"><path d="M86,186 C44,192 30,236 40,270 C52,268 58,262 62,256 C66,262 72,260 76,252 C82,254 88,244 92,226 Z" fill="url(#c-papago)"/><path d="M54,214 C42,232 36,252 40,270 C52,268 58,262 62,256 C66,262 72,260 76,252 C72,238 64,224 54,214 Z" fill="url(#c-green)"/><path d="M46,240 C40,252 38,262 40,270 C52,268 58,262 62,256 C58,248 52,243 46,240 Z" fill="url(#c-blue)"/></g>
  <g class="c-wing-r" style="transform-origin:156px 196px"><path d="M154,186 C196,192 210,236 200,270 C188,268 182,262 178,256 C174,262 168,260 164,252 C158,254 152,244 148,226 Z" fill="url(#c-papago)"/><path d="M186,214 C198,232 204,252 200,270 C188,268 182,262 178,256 C174,262 168,260 164,252 C168,238 176,224 186,214 Z" fill="url(#c-green)"/><path d="M194,240 C200,252 202,262 200,270 C188,268 182,262 178,256 C182,248 188,243 194,240 Z" fill="url(#c-blue)"/></g>
  <path d="M100,290 v12 m-10,4 l10,-6 10,6 M140,290 v12 m-10,4 l10,-6 10,6" stroke="#e08a2c" stroke-width="6" stroke-linecap="round" fill="none"/>
  <path d="M96,56 C70,34 76,10 88,6 C100,14 110,34 112,50 Z" fill="url(#c-gold)"/><path d="M110,50 C98,20 110,0 122,-2 C132,10 132,34 126,50 Z" fill="url(#c-green)"/><path d="M126,50 C130,26 146,10 158,14 C160,28 148,46 138,56 Z" fill="url(#c-blue)"/>
  <ellipse cx="120" cy="114" rx="74" ry="72" fill="url(#c-papago)"/>${volume(120, 114, 74, 72)}
  <ellipse cx="90" cy="112" rx="29" ry="33" fill="#fffaf0"/><ellipse cx="150" cy="112" rx="29" ry="33" fill="#fffaf0"/>
  ${cheeks(148, 54, "#ffb13d", 0.7)}
  ${eye(93, 110, 14.5, "c-iris-blue")}${eye(147, 110, 14.5, "c-iris-blue")}
  <g class="c-open" style="transform-origin:120px 150px"><path d="M104,148 Q120,186 136,148 Z" fill="#7d2536"/><path d="M108,160 Q120,184 132,160 Q120,168 108,160 Z" fill="#e08a2c"/></g>
  <path d="M96,138 C98,116 142,116 144,138 C144,152 132,158 124,172 C120,178 114,172 114,162 C106,156 96,150 96,138 Z" fill="url(#c-gold)"/><path d="M106,130 Q116,122 126,126" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".65" fill="none"/><circle cx="110" cy="138" r="2.4" fill="#a8651c"/><circle cx="131" cy="138" r="2.4" fill="#a8651c"/>`;

const STRIGO = () => `
  <g class="c-breath">
    <path d="M76,176 C44,210 50,290 86,300 H154 C190,290 196,210 164,176 Z" fill="url(#c-strigo)"/>
    <path d="M94,194 C78,226 86,284 120,290 C154,284 162,226 146,194 Z" fill="#e9e3f7"/>
    ${tuft("M100,216 q10,10 20,0 q10,10 20,0 M96,238 q12,10 24,0 q12,10 24,0 M102,260 q9,9 18,0 q9,9 18,0", "#8f86c0", 4, 0.75)}
    <path d="M76,176 C44,210 50,290 86,300 H154 C190,290 196,210 164,176 Z" fill="url(#c-shade)"/>
  </g>
  <g class="c-wing-l" style="transform-origin:80px 200px"><path d="M80,186 C46,200 34,246 50,284 C70,278 88,250 92,218 Z" fill="url(#c-strigo-d)"/>${tuft("M62,222 q6,8 14,4 M56,244 q7,9 16,4", "#a9a3d8", 3)}</g>
  <g class="c-wing-r" style="transform-origin:160px 200px"><path d="M160,186 C194,200 206,246 190,284 C170,278 152,250 148,218 Z" fill="url(#c-strigo-d)"/>${tuft("M178,222 q-6,8 -14,4 M184,244 q-7,9 -16,4", "#a9a3d8", 3)}</g>
  <path d="M92,298 l-8,9 m8,-9 v10 m0,-10 l8,9 M148,298 l-8,9 m8,-9 v10 m0,-10 l8,9" stroke="#e9a13a" stroke-width="6" stroke-linecap="round"/>
  <path d="M56,84 C40,46 44,22 50,16 C72,24 94,38 104,58 Z" fill="url(#c-strigo-d)"/><path d="M184,84 C200,46 196,22 190,16 C168,24 146,38 136,58 Z" fill="url(#c-strigo-d)"/>
  <ellipse cx="120" cy="114" rx="78" ry="73" fill="url(#c-strigo)"/>${volume(120, 114, 78, 73)}
  <path d="M120,92 C104,62 52,72 50,116 C50,154 98,168 120,140 C142,168 190,154 190,116 C188,72 136,62 120,92 Z" fill="#f4effc"/>
  ${tuft("M60,98 l-8,-5 M57,112 l-9,-1 M59,127 l-8,4 M180,98 l8,-5 M183,112 l9,-1 M181,127 l8,4", "#a79fd2", 4, 0.8)}
  ${cheeks(146, 48, "#ff9fa8", 0.4)}
  ${eye(86, 114, 20, "c-iris-amber")}${eye(154, 114, 20, "c-iris-amber")}
  <circle cx="86" cy="114" r="28" fill="none" stroke="#e8b04a" stroke-width="4"/><circle cx="154" cy="114" r="28" fill="none" stroke="#e8b04a" stroke-width="4"/><path d="M114,112 q6,-6 12,0" stroke="#e8b04a" stroke-width="4" fill="none"/>
  <g class="c-open" style="transform-origin:120px 148px"><path d="M110,146 Q120,174 130,146 Z" fill="#7d2536"/></g>
  <path d="M108,134 Q120,126 132,134 Q130,150 120,160 Q110,150 108,134 Z" fill="url(#c-gold)"/>`;

const KANKRO = () => `
  <g stroke="#c93f33" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <path d="M66,256 L36,262 L26,300"/><path d="M82,274 L62,284 L58,306"/><path d="M174,256 L204,262 L214,300"/><path d="M158,274 L178,284 L182,306"/>
  </g>
  <g class="c-wing-l" style="transform-origin:62px 226px"><path d="M66,230 Q34,224 36,186" stroke="#d94a38" stroke-width="16" stroke-linecap="round" fill="none"/><path d="M36,192 C2,186 -4,140 18,122 C22,138 28,146 36,150 C38,136 48,124 60,122 C74,146 66,186 36,192 Z" fill="url(#c-kankro)"/><path d="M14,146 Q12,166 24,178" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".4" fill="none"/></g>
  <g class="c-wing-r" style="transform-origin:178px 226px"><path d="M174,230 Q206,224 204,186" stroke="#d94a38" stroke-width="16" stroke-linecap="round" fill="none"/><path d="M204,192 C238,186 244,140 222,122 C218,138 212,146 204,150 C202,136 192,124 180,122 C166,146 174,186 204,192 Z" fill="url(#c-kankro)"/><path d="M184,144 Q180,160 188,174" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".4" fill="none"/></g>
  <path d="M96,184 L88,132 M144,184 L152,132" stroke="#d94a38" stroke-width="13" stroke-linecap="round"/>
  <g class="c-breath">
    <path d="M120,160 C176,160 196,196 192,226 C188,268 154,290 120,290 C86,290 52,268 48,226 C44,196 64,160 120,160 Z" fill="url(#c-kankro)"/>
    <path d="M70,254 Q120,284 170,254 Q154,288 120,290 Q86,288 70,254 Z" fill="#ffd2a4" opacity=".85"/>
    <path d="M120,160 C176,160 196,196 192,226 C188,268 154,290 120,290 C86,290 52,268 48,226 C44,196 64,160 120,160 Z" fill="url(#c-shade)"/>
    <ellipse cx="92" cy="186" rx="32" ry="13" fill="url(#c-gloss)" transform="rotate(-14 92 186)"/>
    <circle cx="150" cy="184" r="6" fill="#ffb48c" opacity=".7"/><circle cx="166" cy="198" r="4" fill="#ffb48c" opacity=".7"/>
  </g>
  <circle cx="86" cy="118" r="27" fill="url(#c-kankro)"/><circle cx="154" cy="118" r="27" fill="url(#c-kankro)"/>
  ${eye(87, 118, 18.5, "c-iris-blue")}${eye(153, 118, 18.5, "c-iris-blue")}
  ${cheeks(232, 44, "#ff6f8f", 0.6)}
  ${mouth(120, 222, 19)}`;

const DRAKO = () => `
  <g class="c-sway" style="transform-origin:160px 280px"><path d="M150,290 C200,304 236,286 226,244 C222,230 212,234 210,246 C206,264 180,262 158,250 Z" fill="url(#c-drako)"/><path d="M226,244 L240,226 L218,222 L206,238 Z" fill="url(#c-gold)"/></g>
  <g class="c-wing-l" style="transform-origin:84px 206px"><path d="M88,214 C56,196 26,154 8,160 C10,178 16,186 20,196 C8,204 14,220 26,226 C20,238 40,250 50,246 C58,258 80,246 90,234 Z" fill="url(#c-wing)"/>${tuft("M86,218 L16,166 M86,222 L28,226 M88,228 L52,246", "#c65a4c", 4, 0.8)}</g>
  <g class="c-wing-r" style="transform-origin:156px 206px"><path d="M152,214 C184,196 214,154 232,160 C230,178 224,186 220,196 C232,204 226,220 214,226 C220,238 200,250 190,246 C182,258 160,246 150,234 Z" fill="url(#c-wing)"/>${tuft("M154,218 L224,166 M154,222 L212,226 M152,228 L188,246", "#c65a4c", 4, 0.8)}</g>
  <g class="c-breath">
    <path d="M80,186 C50,216 52,292 84,302 H156 C188,292 190,216 160,186 Z" fill="url(#c-drako)"/>
    <path d="M98,198 C82,232 90,288 120,294 C150,288 158,232 142,198 Z" fill="#fbe9a8"/>${tuft("M94,222 q26,12 52,0 M91,242 q29,12 58,0 M93,262 q27,12 54,0 M100,280 q20,8 40,0", "#dcb95e", 3.4, 0.8)}
    <path d="M80,186 C50,216 52,292 84,302 H156 C188,292 190,216 160,186 Z" fill="url(#c-shade)"/>
  </g>
  <path d="M82,212 C64,222 62,244 72,254 C82,256 90,244 94,230 Z" fill="url(#c-drako)"/><path d="M158,212 C176,222 178,244 168,254 C158,256 150,244 146,230 Z" fill="url(#c-drako)"/>
  <ellipse cx="92" cy="298" rx="24" ry="12" fill="#2f8a62"/><ellipse cx="148" cy="298" rx="24" ry="12" fill="#2f8a62"/>${tuft("M78,300 v4 M90,302 v4 M102,300 v4 M138,300 v4 M150,302 v4 M162,300 v4", "#fff3c4", 5, 1)}
  <path d="M74,66 C50,44 48,16 58,4 C64,24 82,34 98,50 Z" fill="url(#c-gold)"/><path d="M166,66 C190,44 192,16 182,4 C176,24 158,34 142,50 Z" fill="url(#c-gold)"/>
  <path d="M106,48 L112,22 L122,42 L132,20 L136,48 Z" fill="url(#c-wing)"/>
  <path d="M46,112 L20,96 L28,122 L18,140 L48,136 Z M194,112 L220,96 L212,122 L222,140 L192,136 Z" fill="url(#c-wing)"/>
  <path d="M120,40 C168,40 194,72 194,110 C194,130 186,142 176,150 C170,178 146,190 120,190 C94,190 70,178 64,150 C54,142 46,130 46,110 C46,72 72,40 120,40 Z" fill="url(#c-drako)"/>
  <ellipse cx="120" cy="156" rx="50" ry="30" fill="#c2ec9c"/>
  <path d="M120,40 C168,40 194,72 194,110 C194,130 186,142 176,150 C170,178 146,190 120,190 C94,190 70,178 64,150 C54,142 46,130 46,110 C46,72 72,40 120,40 Z" fill="url(#c-shade)"/>
  <ellipse cx="94" cy="66" rx="34" ry="16" fill="url(#c-gloss)" transform="rotate(-16 94 66)"/>
  ${cheeks(136, 56)}
  ${eye(86, 108, 14.5, "c-iris-amber")}${eye(154, 108, 14.5, "c-iris-amber")}
  <ellipse cx="105" cy="143" rx="4.6" ry="6" fill="#2a7050"/><ellipse cx="135" cy="143" rx="4.6" ry="6" fill="#2a7050"/>
  ${mouth(120, 160, 18, "#1f5a44")}<path d="M104,163 l4,8 5,-6 Z M136,163 l-4,8 -5,-6 Z" fill="#fff"/>`;

const NUBETO = () => `
  <g fill="#8fd0ff" opacity=".9"><path class="c-drop" d="M84,262 c0,0 9,14 9,20 a9,9 0 1 1 -18,0 c0,-6 9,-20 9,-20 Z"/><path class="c-drop" style="animation-delay:-.8s" d="M122,270 c0,0 8,12 8,18 a8,8 0 1 1 -16,0 c0,-6 8,-18 8,-18 Z"/><path class="c-drop" style="animation-delay:-1.5s" d="M160,262 c0,0 9,14 9,20 a9,9 0 1 1 -18,0 c0,-6 9,-20 9,-20 Z"/></g>
  <g class="c-breath">
    <g fill="#b9c4f2"><circle cx="54" cy="200" r="42"/><circle cx="186" cy="200" r="42"/><circle cx="94" cy="214" r="42"/><circle cx="146" cy="214" r="42"/><circle cx="76" cy="138" r="50"/><circle cx="164" cy="138" r="50"/><circle cx="120" cy="104" r="58"/></g>
    <g fill="url(#c-cloud)"><circle cx="52" cy="194" r="40"/><circle cx="188" cy="194" r="40"/><circle cx="94" cy="206" r="40"/><circle cx="146" cy="206" r="40"/><circle cx="76" cy="132" r="49"/><circle cx="164" cy="132" r="49"/><circle cx="120" cy="98" r="57"/></g>
    <ellipse cx="120" cy="164" rx="78" ry="56" fill="#fdfdff"/>
    <ellipse cx="96" cy="70" rx="28" ry="13" fill="#fff" opacity=".9" transform="rotate(-20 96 70)"/>
  </g>
  <g class="c-sway" style="transform-origin:120px 56px"><path d="M112,48 l-22,-12 q-6,14 2,24 Z M124,48 l22,-12 q6,14 -2,24 Z" fill="#ff9fc4"/><circle cx="118" cy="50" r="9" fill="#ff7fae"/></g>
  ${cheeks(172, 54, "#ff9fc0", 0.7)}
  ${eye(90, 148, 15.5, "c-iris-blue")}${eye(150, 148, 15.5, "c-iris-blue")}
  ${mouth(120, 176, 14, "#6a5a9a")}`;

const NPC = { vulpo: VULPO, urso: URSO, papago: PAPAGO, strigo: STRIGO, kankro: KANKRO, drako: DRAKO, nubeto: NUBETO };
// Portret: kadr dobrany tak, by twarz każdego NPC wypełniała kółko.
const NPC_CROP = { kankro: "4 84 232 232", nubeto: "10 38 220 220", papago: "24 -4 192 192" };

export function npcFull(id) {
  const floats = id === "nubeto";
  return svg(FULL, (floats ? "" : ground) + (NPC[id] ?? VULPO)());
}
export function npcArt(id) {
  return svg(NPC_CROP[id] ?? PORTRAIT, (NPC[id] ?? VULPO)());
}

// ---------- Ubrania ----------
// slot decyduje, co się wzajemnie zastępuje; layer — nad czy za postacią.

export const CLOTHES = [
  { id: "cxapelo", slot: "head", price: 5, art: `<ellipse cx="120" cy="54" rx="92" ry="19" fill="url(#c-straw)"/><path d="M70,52 C72,8 94,-4 120,-4 C146,-4 168,8 170,52 Q120,68 70,52 Z" fill="url(#c-straw)"/><path d="M69,44 Q120,62 171,44 L171,56 Q120,74 69,56 Z" fill="#ff7f9c"/><circle cx="158" cy="50" r="10" fill="#fff"/><circle cx="158" cy="50" r="4.5" fill="#ffc93c"/>` },
  { id: "cxapo", slot: "head", price: 5, art: `<path d="M56,74 C52,26 86,8 120,8 C154,8 188,26 184,74 Q120,48 56,74 Z" fill="url(#c-blue)"/><path d="M120,8 V56 M84,18 Q74,40 78,64 M156,18 Q166,40 162,64" stroke="#2c5fae" stroke-width="3" fill="none" opacity=".6"/><path d="M58,72 Q120,44 184,72 Q214,80 216,92 Q170,76 120,72 Q84,70 58,72 Z" fill="#ffcf4a"/><circle cx="120" cy="9" r="7" fill="#ffcf4a"/>` },
  { id: "krono", slot: "head", price: 14, art: `<path d="M64,62 L56,8 L88,34 L120,-6 L152,34 L184,8 L176,62 Q120,44 64,62 Z" fill="url(#c-gold)" stroke="#c57f1e" stroke-width="3" stroke-linejoin="round"/><path d="M65,60 Q120,42 175,60 L173,72 Q120,54 67,72 Z" fill="#ffe38a"/><circle cx="120" cy="34" r="8" fill="#ff5a6e"/><circle cx="86" cy="44" r="6" fill="#59c8ff"/><circle cx="154" cy="44" r="6" fill="#59c8ff"/><circle cx="56" cy="8" r="6" fill="#fff2b8"/><circle cx="120" cy="-3" r="7" fill="#fff2b8"/><circle cx="184" cy="8" r="6" fill="#fff2b8"/>` },
  { id: "floro", slot: "head", price: 4, art: `<g transform="translate(176 62)"><path d="M10,18 q22,2 26,-12 q-20,-6 -26,12 Z" fill="#5fb84f"/><g fill="#ff86b4"><circle cx="0" cy="-17" r="12"/><circle cx="16" cy="-5" r="12"/><circle cx="10" cy="14" r="12"/><circle cx="-10" cy="14" r="12"/><circle cx="-16" cy="-5" r="12"/></g><circle r="10" fill="#ffd34e"/><circle cx="-3" cy="-3" r="3.4" fill="#fff3b0"/></g>` },
  { id: "okulvitroj", slot: "face", price: 6, art: `<g fill="#bfe8ff" fill-opacity=".35" stroke="#e2405f" stroke-width="6"><circle cx="89" cy="116" r="25"/><circle cx="151" cy="116" r="25"/></g><path d="M113,112 Q120,105 127,112 M65,110 L48,104 M175,110 L192,104" stroke="#e2405f" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M76,106 l10,-9 M138,106 l10,-9" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>` },
  { id: "masko", slot: "face", price: 8, art: `<path fill-rule="evenodd" d="M46,102 C64,84 98,88 120,102 C142,88 176,84 194,102 C200,130 176,148 152,146 C136,144 128,134 120,134 C112,134 104,144 88,146 C64,148 40,130 46,102 Z M89,98 a19,20 0 1 0 .1,0 Z M151,98 a19,20 0 1 0 .1,0 Z" fill="url(#c-violet)"/><path d="M120,102 l4,9 9,3 -9,3 -4,9 -4,-9 -9,-3 9,-3 Z" fill="#ffe07a"/>` },
  { id: "koltuko", slot: "neck", price: 5, art: `<path d="M74,184 Q120,212 166,184 L172,204 Q120,236 68,204 Z" fill="url(#c-scarf)"/><path d="M140,208 L160,262 L138,266 L122,216 Z" fill="url(#c-scarf)"/><path d="M84,192 l-4,16 M106,200 l-2,17 M132,200 l3,17 M154,192 l5,15 M134,232 l17,-5 M139,248 l17,-5" stroke="#fff0c8" stroke-width="6" stroke-linecap="round" opacity=".85"/>` },
  { id: "mantelo", slot: "back", price: 10, behind: true, art: `<path d="M84,186 C40,220 22,280 30,304 Q50,292 66,306 Q92,294 120,308 Q148,294 174,306 Q190,292 210,304 C218,280 200,220 156,186 Z" fill="url(#c-scarf)"/><path d="M84,186 C56,226 44,270 48,298 M156,186 C184,226 196,270 192,298" stroke="#8e1f45" stroke-width="5" fill="none" opacity=".4"/>`, over: `<path d="M78,190 Q120,212 162,190" stroke="#ffd56a" stroke-width="8" stroke-linecap="round" fill="none"/><circle cx="120" cy="203" r="8" fill="url(#c-gold)"/>` },
  { id: "flugiloj", slot: "back", price: 16, behind: true, art: `<g class="c-wing-l" style="transform-origin:100px 220px"><path d="M104,226 C70,150 14,140 2,166 C-6,196 40,210 62,222 C30,226 28,262 52,270 C78,276 96,254 104,226 Z" fill="url(#c-fairy)" stroke="#fff" stroke-width="3"/></g><g class="c-wing-r" style="transform-origin:140px 220px"><path d="M136,226 C170,150 226,140 238,166 C246,196 200,210 178,222 C210,226 212,262 188,270 C162,276 144,254 136,226 Z" fill="url(#c-fairy)" stroke="#fff" stroke-width="3"/></g>` },
  { id: "balono", slot: "hand", price: 6, art: `<path d="M184,254 Q206,206 198,150" stroke="#fff" stroke-width="3" fill="none"/><g class="c-sway" style="transform-origin:198px 160px"><path d="M198,152 C168,132 164,82 198,76 C232,82 228,132 198,152 l-7,10 h14 Z" fill="url(#c-papago)"/><ellipse cx="187" cy="98" rx="7" ry="12" fill="#fff" opacity=".6" transform="rotate(18 187 98)"/></g>` },
];

const byId = new Map(CLOTHES.map((c) => [c.id, c]));

// Samo ubranie w kwadracie — do półki w garderobie.
const CLOTHES_BOX = {
  cxapelo: "20 -16 200 100", cxapo: "44 -2 178 104", krono: "44 -16 152 96", floro: "144 24 78 78", okulvitroj: "40 74 160 84",
  masko: "36 74 168 84", koltuko: "58 172 124 104", mantelo: "16 176 208 138", flugiloj: "-4 134 248 146", balono: "156 66 84 196",
};
export const clothesArt = (id) => svg(CLOTHES_BOX[id], (byId.get(id).art) + (byId.get(id).over ?? ""));

// ---------- Awatary ----------

const SHIRT = `
  <path d="M86,188 C68,196 60,232 64,272 H176 C180,232 172,196 154,188 Q120,204 86,188 Z" fill="url(#c-shirt)"/>
  <path d="M120,212 l5,11 12,1.4 -9,8 2.6,12 -10.6,-6 -10.6,6 2.6,-12 -9,-8 12,-1.4 Z" fill="#ffe07a"/>
  <path d="M86,188 C68,196 60,232 64,272 H176 C180,232 172,196 154,188 Q120,204 86,188 Z" fill="url(#c-shade)"/>`;

const kidBody = `
  <path d="M84,262 H118 V298 H84 Z M122,262 H156 V298 H122 Z" fill="url(#c-blue)"/>
  <path d="M74,304 Q74,290 94,290 H118 V306 H78 Z M166,304 Q166,290 146,290 H122 V306 H162 Z" fill="#ff8a4c"/><path d="M76,305 H118 M122,305 H164" stroke="#fff" stroke-width="4"/>
  <path d="M74,204 C56,218 50,242 56,258 L72,256 C74,240 80,228 86,220 Z M166,204 C184,218 190,242 184,258 L168,256 C166,240 160,228 154,220 Z" fill="url(#c-shirt)"/>
  <circle cx="64" cy="262" r="11" fill="url(#c-skin)"/><circle cx="176" cy="262" r="11" fill="url(#c-skin)"/>
  <rect x="106" y="172" width="28" height="28" rx="12" fill="#e0a477"/>
  <g class="c-breath">${SHIRT}</g>`;

const kidHead = `
  <circle cx="50" cy="124" r="13" fill="url(#c-skin)"/><circle cx="190" cy="124" r="13" fill="url(#c-skin)"/>
  <path d="M120,42 C166,42 192,76 192,114 C192,160 158,186 120,186 C82,186 48,160 48,114 C48,76 74,42 120,42 Z" fill="url(#c-skin)"/>
  <path d="M120,42 C166,42 192,76 192,114 C192,160 158,186 120,186 C82,186 48,160 48,114 C48,76 74,42 120,42 Z" fill="url(#c-shade)" opacity=".7"/>
  ${cheeks(142, 46)}`;

const kidFace = `${eye(89, 118, 14)}${eye(151, 118, 14)}
  ${tuft("M76,92 Q88,85 100,91 M140,91 Q152,85 164,92", "#4a2c22", 4.6, 0.55)}
  <path d="M115,140 Q120,145 125,140" stroke="#c97d56" stroke-width="3.4" stroke-linecap="round" fill="none"/>${mouth(120, 155, 15)}`;

const hairGloss = `<path d="M74,58 Q100,34 140,40" stroke="#fff" stroke-width="9" stroke-linecap="round" fill="none" opacity=".32"/>`;

const petBody = (belly = "#fff6e6") => `
  <g class="c-breath"><path d="M88,168 C58,206 58,290 84,300 H156 C182,290 182,206 152,168 Z" fill="var(--hair)"/><path d="M100,198 C86,230 92,288 120,293 C148,288 154,230 140,198 Z" fill="${belly}"/><path d="M88,168 C58,206 58,290 84,300 H156 C182,290 182,206 152,168 Z" fill="url(#c-shade)"/></g>
  <path d="M82,208 C60,220 54,248 64,264 C76,268 86,252 92,232 Z M158,208 C180,220 186,248 176,264 C164,268 154,252 148,232 Z" fill="var(--hair)"/><ellipse cx="68" cy="259" rx="11" ry="10" fill="${belly}"/><ellipse cx="172" cy="259" rx="11" ry="10" fill="${belly}"/>
  <ellipse cx="94" cy="298" rx="23" ry="12" fill="var(--hair)"/><ellipse cx="146" cy="298" rx="23" ry="12" fill="var(--hair)"/><ellipse cx="94" cy="300" rx="12" ry="6.5" fill="${belly}"/><ellipse cx="146" cy="300" rx="12" ry="6.5" fill="${belly}"/>`;
const petHead = `<ellipse cx="120" cy="114" rx="73" ry="70" fill="var(--hair)"/>${volume(120, 114, 73, 70)}`;
const petFace = `${eye(89, 114, 14.5, "c-iris-green")}${eye(151, 114, 14.5, "c-iris-green")}`;

const AVATARS = {
  knabo: () => `${kidBody}${kidHead}
    <path d="M44,120 C34,58 72,20 122,20 C172,18 208,60 196,120 C190,104 186,92 176,84 C166,92 150,84 146,74 C134,92 104,94 92,76 C86,92 66,92 60,90 C52,98 48,108 44,120 Z" fill="var(--hair)"/>
    <path d="M112,24 Q112,6 132,4 Q126,14 134,22 Z" fill="var(--hair)"/>
    <path d="M176,84 C186,92 190,104 196,120 C202,90 196,62 180,44 C186,60 184,74 176,84 Z" fill="#000" opacity=".14"/>${hairGloss}${kidFace}
    <g fill="#c97d56" opacity=".6"><circle cx="74" cy="134" r="2"/><circle cx="82" cy="138" r="2"/><circle cx="158" cy="138" r="2"/><circle cx="166" cy="134" r="2"/></g>`,
  knabino: () => `
    <path d="M44,96 C22,130 30,196 52,214 C64,204 66,170 66,140 L174,140 C174,170 176,204 188,214 C210,196 218,130 196,96 Z" fill="var(--hair)"/><path d="M44,96 C22,130 30,196 52,214 C64,204 66,170 66,140 L174,140 C174,170 176,204 188,214 C210,196 218,130 196,96 Z" fill="#000" opacity=".16"/>
    ${kidBody}<path d="M66,246 L50,284 Q120,302 190,284 L174,246 Q120,262 66,246 Z" fill="url(#c-violet)"/><path d="M52,280 Q120,298 188,280" stroke="#ffe07a" stroke-width="5" fill="none"/>${kidHead}
    <path d="M42,132 C28,64 66,20 120,20 C174,20 212,64 198,132 C190,112 184,100 170,86 C152,80 132,70 118,56 C104,78 76,88 64,92 C54,102 48,116 42,132 Z" fill="var(--hair)"/>${hairGloss}
    <g transform="translate(60 66)"><path d="M0,0 L-24,-14 Q-28,4 -20,14 Z M0,0 L16,-22 Q30,-8 24,6 Z" fill="#ff7fae"/><circle r="7" fill="#ff5a94"/></g>${kidFace}`,
  kato: () => `<g class="c-sway" style="transform-origin:160px 284px"><path d="M156,286 C210,296 226,250 208,214" stroke="var(--hair)" stroke-width="18" stroke-linecap="round" fill="none"/><path d="M211,226 Q210,218 208,214" stroke="#fff6e6" stroke-width="18" stroke-linecap="round" fill="none"/></g>
    ${petBody()}<path d="M56,88 C46,44 50,16 58,12 C80,22 100,40 106,56 Z M184,88 C194,44 190,16 182,12 C160,22 140,40 134,56 Z" fill="var(--hair)"/><path d="M65,72 C58,46 60,34 64,30 C78,38 88,48 92,58 Z M175,72 C182,46 180,34 176,30 C162,38 152,48 148,58 Z" fill="#ffb0bc"/>
    ${petHead}${tuft("M108,48 l3,18 M120,46 v20 M132,48 l-3,18 M50,118 l14,2 M52,132 l13,-1 M190,118 l-14,2 M188,132 l-13,-1", "#000", 6, 0.2)}
    <ellipse cx="106" cy="146" rx="20" ry="16" fill="#fff6e6"/><ellipse cx="134" cy="146" rx="20" ry="16" fill="#fff6e6"/>${cheeks(142, 52)}${petFace}<path d="M112,134 H128 L120,143 Z" fill="#ff6f8f"/>${mouth(120, 150, 11)}
    ${tuft("M84,144 L50,138 M84,151 L50,155 M156,144 L190,138 M156,151 L190,155", "#fff", 2.4, 0.85)}`,
  hundo: () => `<g class="c-sway" style="transform-origin:160px 270px"><path d="M158,276 Q196,272 206,236" stroke="var(--hair)" stroke-width="16" stroke-linecap="round" fill="none"/></g>
    ${petBody()}${petHead}<path d="M150,48 C186,58 196,96 190,126 C170,140 134,130 134,98 C132,74 138,56 150,48 Z" fill="#fff" opacity=".28"/>
    <g><path d="M66,58 C28,56 14,104 26,148 C38,164 62,152 66,122 C68,100 78,84 80,66 Z M174,58 C212,56 226,104 214,148 C202,164 178,152 174,122 C172,100 162,84 160,66 Z" fill="var(--hair)"/><path d="M66,58 C28,56 14,104 26,148 C38,164 62,152 66,122 C68,100 78,84 80,66 Z M174,58 C212,56 226,104 214,148 C202,164 178,152 174,122 C172,100 162,84 160,66 Z" fill="#000" opacity=".22"/></g>
    <ellipse cx="120" cy="150" rx="38" ry="27" fill="#fff6e6"/>${cheeks(144, 52)}${petFace}<ellipse cx="120" cy="138" rx="13" ry="9.5" fill="#3a232c"/><ellipse cx="115" cy="135" rx="4.4" ry="2.4" fill="#fff" opacity=".65"/>${mouth(120, 154, 13)}
    <path d="M84,186 Q120,208 156,186 L158,198 Q120,220 82,198 Z" fill="#e2405f"/><circle cx="120" cy="212" r="9" fill="url(#c-gold)"/>`,
  unikorno: () => `<g class="c-sway" style="transform-origin:160px 270px"><path d="M156,266 C200,250 226,268 220,304 C204,300 200,290 196,300 C186,292 170,288 156,284 Z" fill="var(--hair)"/></g>
    <g style="--hair:#fdf6ff">${petBody("#ffe9f4")}</g><g fill="#d9b8e8"><ellipse cx="94" cy="300" rx="22" ry="8"/><ellipse cx="146" cy="300" rx="22" ry="8"/></g>
    <path d="M58,84 C46,50 50,26 58,20 C76,28 92,42 98,58 Z M182,84 C194,50 190,26 182,20 C164,28 148,42 142,58 Z" fill="#fdf6ff"/><path d="M66,72 C60,52 62,42 64,38 C76,44 84,52 88,60 Z M174,72 C180,52 178,42 176,38 C164,44 156,52 152,60 Z" fill="#ffc0dc"/>
    <path d="M58,92 C22,112 22,176 40,206 C50,196 48,186 56,184 C52,170 66,166 64,146 Z" fill="var(--hair)"/>
    <g style="--hair:#fdf6ff">${petHead}</g><path d="M106,52 L120,-6 L134,52 Q120,60 106,52 Z" fill="url(#c-gold)"/>${tuft("M111,36 L128,28 M108,48 L132,38 M115,22 L125,16", "#c57f1e", 3, 0.7)}
    <path d="M60,96 C44,60 74,34 116,44 C120,58 104,62 108,74 C94,70 92,86 80,84 C76,94 66,92 60,96 Z M132,46 C160,38 186,56 184,86 C172,86 168,74 158,76 C154,64 138,66 132,46 Z" fill="var(--hair)"/><path d="M66,72 Q82,50 104,50" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none" opacity=".4"/>
    <ellipse cx="120" cy="154" rx="36" ry="23" fill="#ffe3f0"/>${cheeks(144, 52, "#ff86b8", 0.6)}${eye(89, 114, 14.5, "c-iris-violet")}${eye(151, 114, 14.5, "c-iris-violet")}<ellipse cx="108" cy="148" rx="3" ry="4" fill="#d58ab0"/><ellipse cx="132" cy="148" rx="3" ry="4" fill="#d58ab0"/>${mouth(120, 158, 12)}`,
  dino: () => `<g class="c-sway" style="transform-origin:160px 284px"><path d="M150,292 C200,304 232,284 234,248 C214,262 184,256 160,236 Z" fill="var(--hair)"/><path d="M184,254 l6,-16 8,17 M206,256 l10,-15 3,14" fill="#ffd56a"/></g>
    ${petBody("#fff3c4")}<path d="M62,68 L52,34 L82,46 L88,12 L112,38 L126,4 L142,38 L166,14 L168,48 L194,38 L182,70 Z" fill="url(#c-gold)"/>
    ${petHead}<g fill="#000" opacity=".12"><circle cx="76" cy="78" r="8"/><circle cx="92" cy="64" r="5"/><circle cx="164" cy="76" r="7"/></g><ellipse cx="120" cy="154" rx="46" ry="26" fill="#fff" opacity=".42"/>${cheeks(142, 54)}${petFace}
    <ellipse cx="108" cy="144" rx="3.4" ry="4.4" fill="#000" opacity=".45"/><ellipse cx="132" cy="144" rx="3.4" ry="4.4" fill="#000" opacity=".45"/>${mouth(120, 157, 17)}<path d="M108,161 l4,7 5,-5 Z M132,161 l-4,7 -5,-5 Z" fill="#fff"/>`,
};

function dressed(a) {
  const worn = Object.values(a.wear ?? {}).map((id) => byId.get(id)).filter(Boolean);
  const back = worn.filter((c) => c.behind).map((c) => c.art).join("");
  // Kolejność: szyja, potem twarz, na końcu głowa i ręka.
  const z = { back: 0, neck: 1, face: 2, head: 3, hand: 4 };
  const front = worn.sort((p, q) => z[p.slot] - z[q.slot]).map((c) => (c.behind ? c.over ?? "" : c.art)).join("");
  return back + (AVATARS[a.type] ?? AVATARS.knabo)() + front;
}

export const avatarInner = dressed;
export const avatarPortrait = (a) => svg("16 -10 208 208", dressed(a), `--hair:${a.color}`);
export const avatarFull = (a, shadow = true) => svg("0 -12 240 332", (shadow ? ground : "") + dressed(a), `--hair:${a.color}`);

// ---------- Wspólne gradienty ----------
// Wstrzykiwane raz do dokumentu (main.js) — url(#...) działa wtedy w każdym SVG.

const lg = (id, ...c) =>
  `<linearGradient id="${id}" x1=".1" y1="0" x2=".6" y2="1">${c.map((x, i) => `<stop offset="${i / (c.length - 1)}" stop-color="${x}"/>`).join("")}</linearGradient>`;
const iris = (id, a, b) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset=".1" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;

export const CHARACTER_DEFS =
  lg("c-vulpo", "#ffb35c", "#f77f2c", "#d8521c") + lg("c-urso", "#dba468", "#b57842", "#8a5230") +
  lg("c-papago", "#ff8a6b", "#f0463e", "#c02848") + lg("c-strigo", "#a7a4dc", "#7a78bc", "#514c92") +
  lg("c-strigo-d", "#8b86cc", "#5a549e", "#3f3a7c") + lg("c-kankro", "#ff9a6c", "#f4583f", "#c9303c") +
  lg("c-drako", "#93e08a", "#4cb873", "#257d63") + lg("c-wing", "#ffc27a", "#f27d52", "#c74a52") +
  lg("c-cloud", "#ffffff", "#f4f6ff", "#cfd8fb") + lg("c-scarf", "#ff7d86", "#e23a62", "#a8235a") +
  lg("c-blue", "#7cc4ff", "#3f8fe8", "#2f5fbe") + lg("c-green", "#a8e066", "#4fb560", "#25856a") +
  lg("c-gold", "#fff0a0", "#ffc741", "#ea9026") + lg("c-violet", "#c9a0ff", "#9467e6", "#6440b4") +
  lg("c-straw", "#fff0b4", "#f8d477", "#d9a04a") + lg("c-fairy", "#ffffffdd", "#c6efffcc", "#e3b8ffcc") +
  lg("c-skin", "#ffe3c4", "#fbc99c", "#e79f74") + lg("c-shirt", "#ffa26b", "#f4694f", "#cf3f55") +
  iris("c-iris-brown", "#4b2a20", "#b5713c") + iris("c-iris-green", "#22553c", "#7cc65a") +
  iris("c-iris-blue", "#1f4f9a", "#5cc4f0") + iris("c-iris-amber", "#a8590f", "#ffce4a") + iris("c-iris-violet", "#4a2f96", "#c48af4") +
  `<radialGradient id="c-shade" cx=".36" cy=".26" r=".86"><stop offset=".5" stop-color="#3a1858" stop-opacity="0"/><stop offset="1" stop-color="#3a1858" stop-opacity=".34"/></radialGradient>
   <radialGradient id="c-gloss"><stop offset="0" stop-color="#fff" stop-opacity=".62"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`;
