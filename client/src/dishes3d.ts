// Icone dei piatti in stile render 3D anni 2000: ogni ricetta descrive contenitore,
// tipo di cibo e colori; qui li componiamo su un canvas e applichiamo l'effetto PSX.
import type { DishIcon } from './api';
import { blob, ellipse, groundShadow, hgrad, poly, psxImage, rng, shade, vgrad } from './psx';

type Ctx = CanvasRenderingContext2D;
type Rand = () => number;

/** Superficie su cui poggia il cibo (centro e semiassi, già in prospettiva) */
interface Surface {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}

const LEAF = '#3f8a2c';

/* ---------------- Contenitori ---------------- */

function plate(ctx: Ctx): Surface {
  ellipse(ctx, 64, 80, 56, 25, vgrad(ctx, 55, 106, ['#ffffff', '#e4e0d6', '#b9b3a4']));
  ellipse(ctx, 64, 77, 56, 24, vgrad(ctx, 53, 101, ['#fbfaf6', '#ebe7dd']));
  ellipse(ctx, 64, 78, 38, 16, vgrad(ctx, 62, 94, ['#ddd8cb', '#f4f1ea']));
  return { cx: 64, cy: 74, rx: 34, ry: 14 };
}

function bowl(ctx: Ctx, glaze = '#e9e3d4'): Surface {
  ctx.beginPath();
  ctx.ellipse(64, 60, 48, 19, 0, 0, Math.PI);
  ctx.bezierCurveTo(16, 92, 36, 106, 64, 106);
  ctx.bezierCurveTo(92, 106, 112, 92, 112, 60);
  ctx.closePath();
  ctx.fillStyle = hgrad(ctx, 16, 112, [shade(glaze, 0.25), glaze, shade(glaze, -0.4)]);
  ctx.fill();
  ellipse(ctx, 64, 60, 48, 19, vgrad(ctx, 41, 79, [shade(glaze, -0.25), shade(glaze, 0.3)]));
  ellipse(ctx, 64, 61, 43, 16, vgrad(ctx, 45, 77, [shade(glaze, -0.45), shade(glaze, -0.1)]));
  return { cx: 64, cy: 62, rx: 40, ry: 14.5 };
}

function pan(ctx: Ctx): Surface {
  // manico
  poly(ctx, [[100, 66], [124, 52], [127, 57], [104, 72]], hgrad(ctx, 100, 127, ['#3b2a1c', '#5c4430']));
  ellipse(ctx, 58, 76, 48, 22, '#1f2024');
  ellipse(ctx, 58, 72, 48, 21, vgrad(ctx, 51, 93, ['#6a6d75', '#2a2b30']));
  ellipse(ctx, 58, 73, 42, 18, vgrad(ctx, 55, 91, ['#1b1c20', '#34363c']));
  return { cx: 58, cy: 72, rx: 38, ry: 15.5 };
}

function pot(ctx: Ctx): Surface {
  poly(ctx, [[14, 56], [6, 54], [6, 62], [16, 64]], '#3a3c42');
  poly(ctx, [[114, 56], [122, 54], [122, 62], [112, 64]], '#3a3c42');
  ctx.beginPath();
  ctx.moveTo(18, 50);
  ctx.lineTo(18, 94);
  ctx.ellipse(64, 94, 46, 14, 0, Math.PI, 0, true);
  ctx.lineTo(110, 50);
  ctx.closePath();
  ctx.fillStyle = hgrad(ctx, 18, 110, ['#9aa0aa', '#e6e9ee', '#a3a8b1', '#5d626b']);
  ctx.fill();
  ellipse(ctx, 64, 50, 46, 15, vgrad(ctx, 35, 65, ['#5d626b', '#c7cbd2']));
  ellipse(ctx, 64, 51, 42, 13, '#2c2e33');
  return { cx: 64, cy: 52, rx: 40, ry: 12 };
}

function tray(ctx: Ctx): Surface {
  const outer: Array<[number, number]> = [[22, 54], [104, 50], [122, 82], [8, 88]];
  poly(ctx, [[8, 88], [122, 82], [120, 98], [12, 104]], vgrad(ctx, 82, 104, ['#c34a2c', '#7c2a18']));
  poly(ctx, outer, vgrad(ctx, 50, 88, ['#d9603d', '#b8462a']));
  poly(ctx, [[28, 57], [100, 54], [114, 80], [16, 84]], '#5a1f12');
  return { cx: 64, cy: 69, rx: 44, ry: 13 };
}

function board(ctx: Ctx): Surface {
  poly(ctx, [[10, 70], [96, 52], [120, 80], [30, 102]], vgrad(ctx, 52, 102, ['#c58f55', '#8d5a2b']));
  poly(ctx, [[30, 102], [120, 80], [120, 86], [30, 108]], '#5e3a1a');
  poly(ctx, [[10, 70], [30, 102], [30, 108], [10, 76]], '#6e4520');
  poly(ctx, [[96, 52], [110, 46], [116, 52], [102, 58]], '#a5703c');
  return { cx: 64, cy: 76, rx: 40, ry: 15 };
}

function glass(ctx: Ctx, d: DishIcon): void {
  const top = 22, bot = 104;
  ctx.beginPath();
  ctx.moveTo(38, top);
  ctx.lineTo(44, bot);
  ctx.ellipse(64, bot, 20, 6, 0, Math.PI, 0, true);
  ctx.lineTo(90, top);
  ctx.closePath();
  ctx.fillStyle = 'rgba(230,240,245,0.55)';
  ctx.fill();
  // bevanda
  ctx.beginPath();
  ctx.moveTo(40, 36);
  ctx.lineTo(45, bot - 2);
  ctx.ellipse(64, bot - 2, 19, 5, 0, Math.PI, 0, true);
  ctx.lineTo(88, 36);
  ctx.closePath();
  ctx.fillStyle = hgrad(ctx, 40, 88, [shade(d.food, 0.3), d.food, shade(d.food, -0.35)]);
  ctx.fill();
  ellipse(ctx, 64, 36, 24, 6, shade(d.food, 0.35));
  // cannuccia
  poly(ctx, [[72, 38], [92, 6], [97, 8], [77, 40]], hgrad(ctx, 72, 97, ['#ffffff', '#e0304a']));
  // frutta sul bordo
  if (d.accents?.[0]) blob(ctx, 40, 26, 10, 9, d.accents[0]);
  if (d.garnish) leaf(ctx, 36, 18, 1);
  // riflesso
  poly(ctx, [[44, 30], [49, 30], [53, 96], [49, 96]], 'rgba(255,255,255,0.45)');
}

/* ---------------- Dettagli ---------------- */

function leaf(ctx: Ctx, x: number, y: number, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.5);
  ellipse(ctx, 0, 0, 7 * s, 3.6 * s, vgrad(ctx, -4, 4, ['#7cc451', LEAF, '#265c1a']));
  ellipse(ctx, 8 * s, 3 * s, 6 * s, 3 * s, vgrad(ctx, -2, 6, ['#6bb444', '#2f6b20']));
  ctx.restore();
}

function scatter(ctx: Ctx, s: Surface, r: Rand, n: number, colors: string[], size: number, spread = 0.8) {
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * spread;
    const x = s.cx + Math.cos(a) * s.rx * d;
    const y = s.cy + Math.sin(a) * s.ry * d - 3;
    blob(ctx, x, y, size * (0.7 + r() * 0.6), size * (0.55 + r() * 0.4), colors[i % colors.length]);
  }
}

/* ---------------- Cibi ---------------- */

function pasta(ctx: Ctx, s: Surface, d: DishIcon, r: Rand) {
  blob(ctx, s.cx, s.cy - 6, s.rx * 0.95, s.ry * 1.25 + 6, d.food);
  ctx.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const x = s.cx + (r() - 0.5) * s.rx * 1.6;
    const y = s.cy - 6 + (r() - 0.5) * s.ry * 2;
    ctx.beginPath();
    ctx.moveTo(x - 9, y);
    ctx.bezierCurveTo(x - 4, y - 7, x + 4, y + 7, x + 9, y - 1);
    ctx.strokeStyle = r() > 0.5 ? shade(d.food, 0.35) : shade(d.food, -0.25);
    ctx.lineWidth = 2.2;
    ctx.stroke();
  }
  const acc = d.accents ?? [];
  if (acc[0]) blob(ctx, s.cx + 2, s.cy - 12, s.rx * 0.5, s.ry * 0.7, acc[0]);
  if (acc.length > 1) scatter(ctx, { ...s, cy: s.cy - 6 }, r, 7, acc.slice(1), 4, 0.6);
  if (d.garnish) leaf(ctx, s.cx + 6, s.cy - 18);
}

function rice(ctx: Ctx, s: Surface, d: DishIcon, r: Rand) {
  blob(ctx, s.cx, s.cy - 4, s.rx * 0.95, s.ry * 1.1 + 4, d.food);
  for (let i = 0; i < 60; i++) {
    const a = r() * Math.PI * 2, k = Math.sqrt(r()) * 0.85;
    ellipse(ctx, s.cx + Math.cos(a) * s.rx * k, s.cy - 4 + Math.sin(a) * (s.ry + 3) * k, 1.8, 1.1, shade(d.food, r() > 0.5 ? 0.4 : -0.15));
  }
  if (d.accents) scatter(ctx, { ...s, cy: s.cy - 3 }, r, 9, d.accents, 3.6, 0.75);
  if (d.garnish) leaf(ctx, s.cx - 4, s.cy - 12);
}

function soup(ctx: Ctx, s: Surface, d: DishIcon, r: Rand) {
  ellipse(ctx, s.cx, s.cy, s.rx, s.ry, vgrad(ctx, s.cy - s.ry, s.cy + s.ry, [shade(d.food, -0.2), d.food, shade(d.food, 0.15)]));
  ellipse(ctx, s.cx - s.rx * 0.3, s.cy - s.ry * 0.35, s.rx * 0.35, s.ry * 0.25, shade(d.food, 0.3));
  const acc = d.accents ?? [];
  if (acc.length) {
    // gocce di crema o olio in superficie
    for (let i = 0; i < 4; i++) ellipse(ctx, s.cx - 10 + i * 8, s.cy + 1 - Math.abs(i - 1.5) * 1.5, 4 - Math.abs(i - 1.5), 2, acc[0]);
    scatter(ctx, s, r, 8, acc.length > 1 ? acc.slice(1) : acc, 3.2, 0.75);
  }
  if (d.garnish) leaf(ctx, s.cx + 8, s.cy - 4);
}

function pieces(ctx: Ctx, s: Surface, d: DishIcon, r: Rand) {
  const colors = [d.food, d.food, ...(d.accents ?? [])];
  for (let i = 0; i < 14; i++) {
    const a = r() * Math.PI * 2, k = Math.sqrt(r()) * 0.8;
    const x = s.cx + Math.cos(a) * s.rx * k;
    const y = s.cy + Math.sin(a) * s.ry * k - 4;
    blob(ctx, x, y, 7 + r() * 4, 5 + r() * 3, colors[i % colors.length]);
  }
  if (d.garnish) {
    leaf(ctx, s.cx - 12, s.cy - 10, 0.8);
    leaf(ctx, s.cx + 14, s.cy - 2, 0.8);
  }
}

function slices(ctx: Ctx, s: Surface, d: DishIcon) {
  const acc = d.accents?.[0] ?? '#d63a2a';
  for (let i = 0; i < 6; i++) {
    const x = s.cx - s.rx * 0.8 + i * (s.rx * 0.32);
    const y = s.cy - 2 + Math.sin(i * 1.3) * 2;
    const c = i % 2 ? acc : d.food;
    ellipse(ctx, x, y + 2, 11, 7, shade(c, -0.4));
    ellipse(ctx, x, y, 11, 7, vgrad(ctx, y - 7, y + 7, [shade(c, 0.3), c]));
    if (i % 2) ellipse(ctx, x, y, 6, 3.5, shade(c, -0.15));
  }
  if (d.garnish) {
    leaf(ctx, s.cx - 6, s.cy - 10, 0.8);
    leaf(ctx, s.cx + 14, s.cy - 8, 0.8);
  }
}

function cylinder(ctx: Ctx, cx: number, top: number, h: number, rx: number, ry: number, color: string) {
  ctx.beginPath();
  ctx.moveTo(cx - rx, top);
  ctx.lineTo(cx - rx, top + h);
  ctx.ellipse(cx, top + h, rx, ry, 0, Math.PI, 0, true);
  ctx.lineTo(cx + rx, top);
  ctx.closePath();
  ctx.fillStyle = hgrad(ctx, cx - rx, cx + rx, [shade(color, 0.15), color, shade(color, -0.45)]);
  ctx.fill();
  ellipse(ctx, cx, top, rx, ry, vgrad(ctx, top - ry, top + ry, [shade(color, 0.35), shade(color, 0.1)]));
}

function stack(ctx: Ctx, s: Surface, d: DishIcon) {
  for (let i = 0; i < 4; i++) cylinder(ctx, s.cx, s.cy - 2 - i * 7, 6, 28, 11, i % 2 ? shade(d.food, 0.08) : d.food);
  const syrup = d.accents?.[0] ?? '#7a3b12';
  const topY = s.cy - 23;
  ellipse(ctx, s.cx, topY, 20, 7, syrup);
  poly(ctx, [[s.cx + 14, topY], [s.cx + 18, topY], [s.cx + 18, topY + 14], [s.cx + 14, topY + 10]], syrup);
  poly(ctx, [[s.cx - 3, s.cy - 33], [s.cx + 6, s.cy - 33], [s.cx + 6, s.cy - 27], [s.cx - 3, s.cy - 27]], '#f9e7a0');
}

function cake(ctx: Ctx, s: Surface, d: DishIcon, r: Rand, loaf: boolean) {
  if (loaf) {
    const x0 = s.cx - 32, x1 = s.cx + 28, y = s.cy - 20;
    poly(ctx, [[x0, y + 8], [x1, y], [x1 + 8, y + 8], [x0 + 8, y + 18]], shade(d.food, 0.15));
    poly(ctx, [[x0, y + 8], [x0 + 8, y + 18], [x0 + 8, y + 36], [x0, y + 26]], shade(d.food, -0.45));
    poly(ctx, [[x0 + 8, y + 18], [x1 + 8, y + 8], [x1 + 8, y + 26], [x0 + 8, y + 36]], vgrad(ctx, y, y + 36, [d.food, shade(d.food, -0.25)]));
    blob(ctx, s.cx, y + 6, 30, 9, shade(d.food, 0.05));
    if (d.accents?.[0]) for (let i = 0; i < 3; i++) blob(ctx, s.cx - 16 + i * 14, y + 4 - (i % 2) * 2, 6, 3, d.accents[0]);
    return;
  }
  cylinder(ctx, s.cx, s.cy - 18, 18, 32, 12, d.food);
  const acc = d.accents ?? [];
  if (acc[0]) {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      ellipse(ctx, s.cx + Math.cos(a) * 20, s.cy - 18 + Math.sin(a) * 7, 6, 2.6, i % 2 ? acc[0] : acc[1] ?? acc[0]);
    }
  }
  if (acc[2]) ellipse(ctx, s.cx, s.cy - 18, 8, 3, acc[2]);
  void r;
}

function bread(ctx: Ctx, s: Surface, d: DishIcon, r: Rand) {
  const acc = d.accents ?? [];
  for (let i = 0; i < 3; i++) {
    const x = s.cx - 26 + i * 22, y = s.cy - 4 + (i % 2) * 6;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.25);
    poly(ctx, [[-13, 2], [13, 2], [13, 7], [-13, 7]], shade(d.food, -0.45));
    ellipse(ctx, 0, 0, 14, 7, d.food);
    ellipse(ctx, 0, -0.5, 11, 5, shade(d.food, 0.35));
    ctx.restore();
    if (acc.length) for (let k = 0; k < 4; k++) blob(ctx, x - 7 + r() * 14, y - 3 + r() * 4, 4, 3, acc[(k + i) % acc.length]);
  }
  if (d.garnish) leaf(ctx, s.cx + 4, s.cy - 12, 0.8);
}

function salad(ctx: Ctx, s: Surface, d: DishIcon, r: Rand) {
  for (let i = 0; i < 18; i++) {
    const a = r() * Math.PI * 2, k = Math.sqrt(r()) * 0.85;
    const x = s.cx + Math.cos(a) * s.rx * k, y = s.cy + Math.sin(a) * s.ry * k - 6;
    blob(ctx, x, y, 9 + r() * 4, 5 + r() * 3, shade(d.food, (r() - 0.5) * 0.4));
  }
  if (d.accents) scatter(ctx, { ...s, cy: s.cy - 6 }, r, 12, d.accents, 4.2, 0.75);
}

function omelette(ctx: Ctx, s: Surface, d: DishIcon, r: Rand) {
  ellipse(ctx, s.cx, s.cy, s.rx * 0.95, s.ry * 0.95, shade(d.food, -0.3));
  ellipse(ctx, s.cx, s.cy - 3, s.rx * 0.95, s.ry * 0.95, vgrad(ctx, s.cy - s.ry, s.cy + s.ry, [shade(d.food, 0.3), d.food]));
  for (let i = 0; i < 8; i++) ellipse(ctx, s.cx + (r() - 0.5) * s.rx * 1.4, s.cy - 3 + (r() - 0.5) * s.ry, 4, 2, shade(d.food, -0.25));
  if (d.accents) scatter(ctx, { ...s, cy: s.cy - 1 }, r, 9, d.accents, 3.4, 0.7);
}

function mound(ctx: Ctx, s: Surface, d: DishIcon, r: Rand) {
  blob(ctx, s.cx, s.cy - 6, s.rx * 0.9, s.ry * 1.2 + 6, d.food);
  const acc = d.accents ?? [];
  // ricciolo / fiocchetto in cima (burro, panna, paprika)
  if (acc[0]) blob(ctx, s.cx + 2, s.cy - s.ry * 1.2 - 8, 8, 5.5, acc[0]);
  if (acc[1]) scatter(ctx, { ...s, cy: s.cy - 6 }, r, 6, acc.slice(1), 3, 0.6);
  if (d.garnish) leaf(ctx, s.cx + 4, s.cy - 18);
}

function wrap(ctx: Ctx, s: Surface, d: DishIcon, r: Rand) {
  const acc = d.accents ?? [];
  for (let i = 0; i < 2; i++) {
    const y = s.cy - 10 + i * 12, x = s.cx - 4 + i * 6;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.22);
    poly(ctx, [[-30, -8], [26, -8], [26, 8], [-30, 8]], vgrad(ctx, -8, 8, [shade(d.food, 0.3), d.food, shade(d.food, -0.35)]));
    ellipse(ctx, 26, 0, 4.5, 8, shade(d.food, -0.1));
    ellipse(ctx, 26, 0, 3.2, 6.4, acc[0] ?? shade(d.food, -0.3));
    if (acc[1]) ellipse(ctx, 26.5, 2, 2, 3, acc[1]);
    for (let k = 0; k < 4; k++) ellipse(ctx, -22 + k * 13 + r() * 3, -3 + r() * 6, 2.4, 1.4, shade(d.food, -0.3));
    ctx.restore();
  }
}

function skewer(ctx: Ctx, s: Surface, d: DishIcon) {
  const colors = [d.food, ...(d.accents ?? [])];
  for (let k = 0; k < 2; k++) {
    const y = s.cy - 10 + k * 12, x0 = s.cx - 40 + k * 4, x1 = s.cx + 36 + k * 4;
    ctx.beginPath();
    ctx.moveTo(x0, y + 6);
    ctx.lineTo(x1, y - 8);
    ctx.strokeStyle = '#c9a26a';
    ctx.lineWidth = 2;
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const t = 0.12 + i * 0.14;
      const x = x0 + (x1 - x0) * t, yy = y + 6 + (-14) * t;
      const c = colors[(i + k) % colors.length];
      poly(ctx, [[x - 5, yy - 4], [x + 5, yy - 6], [x + 6, yy + 3], [x - 4, yy + 5]], vgrad(ctx, yy - 6, yy + 5, [shade(c, 0.3), shade(c, -0.25)]));
    }
  }
}

function fillet(ctx: Ctx, s: Surface, d: DishIcon) {
  ctx.save();
  ctx.translate(s.cx - 4, s.cy - 4);
  ctx.rotate(-0.15);
  poly(ctx, [[-28, 2], [24, 2], [24, 9], [-28, 9]], shade(d.food, -0.4));
  ellipse(ctx, -2, 0, 28, 12, vgrad(ctx, -12, 12, [shade(d.food, 0.3), d.food, shade(d.food, -0.15)]));
  if (d.accents?.[0]) for (let i = 0; i < 4; i++) ellipse(ctx, -16 + i * 10, -1, 2.6, 6, shade(d.accents[0], -0.05));
  ctx.restore();
  const lemon = d.accents?.[1];
  if (lemon) {
    poly(ctx, [[s.cx + 22, s.cy + 4], [s.cx + 36, s.cy - 2], [s.cx + 34, s.cy + 8]], shade(lemon, -0.2));
    poly(ctx, [[s.cx + 22, s.cy + 4], [s.cx + 36, s.cy - 2], [s.cx + 30, s.cy - 6]], lemon);
  }
  if (d.garnish) leaf(ctx, s.cx - 18, s.cy - 12, 0.8);
}

function eggs(ctx: Ctx, s: Surface, d: DishIcon) {
  ellipse(ctx, s.cx, s.cy, s.rx, s.ry, vgrad(ctx, s.cy - s.ry, s.cy + s.ry, [shade(d.food, -0.25), d.food]));
  const spots: Array<[number, number]> = [[-16, -2], [12, -5], [0, 6]];
  for (const [dx, dy] of spots) {
    ellipse(ctx, s.cx + dx, s.cy + dy, 11, 6, '#fbf8f0');
    blob(ctx, s.cx + dx + 1, s.cy + dy - 1, 4.5, 3.5, '#f3b21f');
  }
  if (d.garnish) leaf(ctx, s.cx + 22, s.cy + 2, 0.7);
}

function layers(ctx: Ctx, s: Surface, d: DishIcon, r: Rand) {
  const acc = d.accents ?? [];
  // superficie gratinata
  poly(ctx, [[30, 58], [98, 55], [111, 78], [19, 82]], vgrad(ctx, 55, 82, [shade(d.food, 0.15), d.food]));
  for (let i = 0; i < 14; i++) ellipse(ctx, 30 + r() * 70, 60 + r() * 18, 5 + r() * 3, 2.5, shade(acc[i % Math.max(1, acc.length)] ?? d.food, r() * 0.2));
  for (let i = 0; i < 10; i++) ellipse(ctx, 28 + r() * 74, 60 + r() * 18, 3, 1.5, shade(d.food, -0.35));
  // taglio frontale con gli strati
  const bands = [acc[1] ?? '#f3e6c4', d.food, acc[0] ?? '#e2a13a'];
  bands.forEach((c, i) => poly(ctx, [[19, 82 + i * 3], [111, 78 + i * 3], [111, 81 + i * 3], [19, 85 + i * 3]], c));
  void s;
}

function balls(ctx: Ctx, s: Surface, d: DishIcon) {
  ellipse(ctx, s.cx, s.cy, s.rx, s.ry, vgrad(ctx, s.cy - s.ry, s.cy + s.ry, [shade(d.food, -0.2), d.food]));
  const meat = d.accents?.[0] ?? '#7a4a2a';
  const spots: Array<[number, number]> = [[-18, -2], [0, -6], [18, -1], [-8, 6], [10, 6]];
  for (const [dx, dy] of spots) blob(ctx, s.cx + dx, s.cy + dy - 4, 9, 8, meat);
  if (d.garnish) leaf(ctx, s.cx + 2, s.cy - 14, 0.8);
}

function burger(ctx: Ctx, s: Surface, d: DishIcon) {
  const [patty = '#6b3a1f', lettuce = '#6fae3e', tomato = '#d63a2a', cheese = '#f5c842'] = d.accents ?? [];
  const cx = s.cx, base = s.cy;
  cylinder(ctx, cx, base - 6, 6, 28, 11, shade(d.food, -0.05));
  ellipse(ctx, cx, base - 10, 32, 12, lettuce);
  cylinder(ctx, cx, base - 18, 7, 28, 11, patty);
  poly(ctx, [[cx - 26, base - 20], [cx + 26, base - 22], [cx + 22, base - 12], [cx - 22, base - 12]], cheese);
  cylinder(ctx, cx, base - 23, 3, 25, 10, tomato);
  ctx.beginPath();
  ctx.ellipse(cx, base - 26, 29, 22, 0, Math.PI, 0);
  ctx.closePath();
  ctx.fillStyle = vgrad(ctx, base - 48, base - 26, [shade(d.food, 0.35), d.food, shade(d.food, -0.2)]);
  ctx.fill();
  for (let i = 0; i < 7; i++) ellipse(ctx, cx - 16 + i * 5.5, base - 40 + Math.abs(i - 3) * 2.2, 1.6, 1, '#fbf3d8');
}

function pizza(ctx: Ctx, s: Surface, d: DishIcon, r: Rand) {
  poly(ctx, [[22, 66], [94, 54], [110, 80], [34, 94]], '#c98a3a');
  poly(ctx, [[34, 94], [110, 80], [110, 84], [34, 98]], '#8a5520');
  poly(ctx, [[27, 66], [92, 57], [105, 79], [36, 90]], vgrad(ctx, 57, 90, [shade(d.food, 0.15), d.food]));
  const cheese = d.accents?.[0] ?? '#fbf8f0';
  for (let i = 0; i < 9; i++) blob(ctx, 40 + r() * 52, 64 + r() * 20, 6, 3.6, cheese);
  if (d.garnish) for (let i = 0; i < 3; i++) leaf(ctx, 46 + i * 18, 70 + (i % 2) * 8, 0.6);
  void s;
}

/* ---------------- Composizione ---------------- */

function drawDish(ctx: Ctx, d: DishIcon, seed: string) {
  const r = rng(seed);
  ctx.translate(0, -8);
  groundShadow(ctx, 64, 98, 58, 14);
  if (d.base === 'glass') return glass(ctx, d);
  const s =
    d.base === 'bowl' ? bowl(ctx, d.kind === 'salad' ? '#dfe7ec' : '#e9e3d4')
    : d.base === 'pan' ? pan(ctx)
    : d.base === 'pot' ? pot(ctx)
    : d.base === 'tray' ? tray(ctx)
    : d.base === 'board' ? board(ctx)
    : plate(ctx);
  switch (d.kind) {
    case 'pasta': return pasta(ctx, s, d, r);
    case 'rice': return rice(ctx, s, d, r);
    case 'soup': return soup(ctx, s, d, r);
    case 'pieces': return pieces(ctx, s, d, r);
    case 'slices': return slices(ctx, s, d);
    case 'stack': return stack(ctx, s, d);
    case 'cake': return cake(ctx, s, d, r, d.base === 'board');
    case 'bread': return bread(ctx, s, d, r);
    case 'salad': return salad(ctx, s, d, r);
    case 'omelette': return omelette(ctx, s, d, r);
    case 'wrap': return wrap(ctx, s, d, r);
    case 'skewer': return skewer(ctx, s, d);
    case 'fillet': return fillet(ctx, s, d);
    case 'eggs': return eggs(ctx, s, d);
    case 'layers': return layers(ctx, s, d, r);
    case 'balls': return balls(ctx, s, d);
    case 'burger': return burger(ctx, s, d);
    case 'pizza': return pizza(ctx, s, d, r);
    case 'drink':
    case 'mound':
    default: return mound(ctx, s, d, r);
  }
}

/** Disegna il piatto su un canvas già esistente (usato anche dalle animazioni). */
export function paintDish(ctx: Ctx, d: DishIcon, seed: string, x: number, y: number, size: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 128, size / 128);
  drawDish(ctx, d, seed);
  ctx.restore();
}

const cache = new Map<string, string>();

/** <img> pixelata del piatto; resa una volta e poi tenuta in memoria. */
export function dish3d(recipe: { id: string; icon: DishIcon }, cls = ''): string {
  let src = cache.get(recipe.id);
  if (!src) {
    try {
      src = psxImage((ctx) => drawDish(ctx, recipe.icon, recipe.id), 32);
    } catch {
      src = '';
    }
    cache.set(recipe.id, src);
  }
  return `<img class="icon3d ${cls}" src="${src}" alt="" draggable="false">`;
}
