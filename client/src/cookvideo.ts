// "Video" sopra ogni passo in modalità cucina: brevi scene animate in loop, nello stesso
// stile render da console anni 2000 delle icone. L'azione si ricava dal testo del passo
// (taglia, lessa, inforna, frulla...), i colori dal piatto e dagli ingredienti citati.
import type { Recipe } from './api';
import { paintDish } from './dishes3d';
import { blob, ellipse, hgrad, poly, psxDither, shade, vgrad } from './psx';

type Ctx = CanvasRenderingContext2D;

export type Action =
  | 'boil' | 'simmer' | 'fry' | 'oven' | 'chop' | 'whisk' | 'mix' | 'blend' | 'rest' | 'cool' | 'wash' | 'serve';

const RULES: Array<[Action, RegExp]> = [
  ['oven', /\b(inforna|forno|gratin)/i],
  ['blend', /\bfrull/i],
  ['cool', /\b(frigo|raffredd)/i],
  ['rest', /\b(lievit|riposa)/i],
  ['wash', /\b(lava|sciacqua)/i],
  ['fry', /\b(padella|soffrigg|rosol|salta|friggi|piastra|tosta|griglia|scalda la piadina)/i],
  ['boil', /\b(less|bollire|acqua salata|cuoci la pasta|butta la pasta|scalda un litro)/i],
  ['simmer', /\b(pentola|sugo|passata|bollore|pentolino|brodo|copri d.acqua|cuoci a fuoco basso|cuoci il riso)/i],
  ['chop', /\b(taglia|trita|affetta|grattugia|dividi|sbuccia|sguscia|schiaccia|batti le fettine)/i],
  ['whisk', /\b(sbatti|frusta|pastella)/i],
  ['mix', /\b(mescola|impasta|incorpora|forma|amalgama|manteca|passale)/i],
];

export function stepAction(text: string): Action {
  for (const [action, re] of RULES) if (re.test(text)) return action;
  return 'serve';
}

const COLORS: Array<[RegExp, string]> = [
  [/pomodor|passata|peperon|fragol/i, '#d63a2a'],
  [/zucchin|prezzemolo|basilico|broccol|spinac|insalata|lattuga|cetriol|piselli/i, '#5e9a34'],
  [/carot|zucca/i, '#e8892b'],
  [/cipoll|aglio|cavolfior|mozzarell/i, '#efe6d6'],
  [/patat|ceci|pane|pangrattato/i, '#d9b26b'],
  [/banan|limone|uov|mais/i, '#f2c94a'],
  [/pollo|carne|salsicc|prosciutto|gamber|salmone/i, '#e59a86'],
  [/funghi|cacao|lenticch/i, '#7a5634'],
  [/mel/i, '#c8442f'],
];

function colorFor(text: string, fallback: string): string {
  for (const [re, c] of COLORS) if (re.test(text)) return c;
  return fallback;
}

/* ---------------- Fondale comune ---------------- */

const W = 320, H = 192;

function backdrop(ctx: Ctx) {
  ctx.fillStyle = vgrad(ctx, 0, 130, ['#efe7d6', '#ddd2bb']);
  ctx.fillRect(-8, -8, W + 16, 138);
  // piastrelle
  ctx.fillStyle = 'rgba(120,100,70,0.16)';
  for (let x = 0; x < W; x += 40) ctx.fillRect(x, 0, 2, 130);
  for (let y = 20; y < 130; y += 40) ctx.fillRect(0, y, W, 2);
  // piano di lavoro
  ctx.fillStyle = vgrad(ctx, 128, H, ['#b98a55', '#8f6236']);
  ctx.fillRect(-8, 128, W + 16, H - 120);
  ctx.fillStyle = '#d6aa72';
  ctx.fillRect(0, 128, W, 4);
  ctx.fillStyle = 'rgba(60,35,10,0.18)';
  for (let y = 140; y < H; y += 11) ctx.fillRect(0, y, W, 1);
  // luce dall'alto a sinistra
  const g = ctx.createRadialGradient(80, 20, 10, 80, 20, 300);
  g.addColorStop(0, 'rgba(255,248,225,0.35)');
  g.addColorStop(1, 'rgba(40,25,10,0.25)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function shadow(ctx: Ctx, cx: number, cy: number, rx: number, ry: number) {
  ellipse(ctx, cx, cy, rx, ry, 'rgba(40,22,6,0.35)');
}

function steam(ctx: Ctx, t: number, cx: number, top: number, spread = 40, n = 5) {
  for (let i = 0; i < n; i++) {
    const p = (t * 0.45 + i / n) % 1;
    const x = cx + Math.sin(i * 2.1 + t * 1.3) * spread * 0.4 + (i - n / 2) * (spread / n);
    const y = top - p * 70;
    ellipse(ctx, x, y, 8 + p * 14, 6 + p * 9, `rgba(255,255,255,${0.55 * (1 - p)})`);
  }
}

function flame(ctx: Ctx, t: number, cx: number, y: number, w: number) {
  ellipse(ctx, cx, y + 4, w + 6, 7, '#2a2b30');
  for (let i = 0; i < 9; i++) {
    const x = cx - w + (i * 2 * w) / 8;
    const h = 7 + Math.sin(t * 18 + i * 1.7) * 2.5;
    poly(ctx, [[x - 4, y], [x, y - h], [x + 4, y]], i % 2 ? '#3f7bff' : '#9ec2ff');
  }
}

function potBody(ctx: Ctx, cx: number, top: number, w: number, h: number) {
  poly(ctx, [[cx - w - 12, top + 10], [cx - w, top + 8], [cx - w, top + 18], [cx - w - 12, top + 18]], '#3a3c42');
  poly(ctx, [[cx + w + 12, top + 10], [cx + w, top + 8], [cx + w, top + 18], [cx + w + 12, top + 18]], '#3a3c42');
  ctx.beginPath();
  ctx.moveTo(cx - w, top);
  ctx.lineTo(cx - w, top + h);
  ctx.ellipse(cx, top + h, w, 12, 0, Math.PI, 0, true);
  ctx.lineTo(cx + w, top);
  ctx.closePath();
  ctx.fillStyle = hgrad(ctx, cx - w, cx + w, ['#8f96a1', '#eef0f3', '#9aa0aa', '#555a63']);
  ctx.fill();
  ellipse(ctx, cx, top, w, 13, vgrad(ctx, top - 13, top + 13, ['#5d626b', '#c7cbd2']));
}

/* ---------------- Scene ---------------- */

function boil(ctx: Ctx, t: number, c: string, text: string) {
  flame(ctx, t, 160, 166, 56);
  potBody(ctx, 160, 78, 64, 66);
  ellipse(ctx, 160, 79, 58, 10, vgrad(ctx, 69, 89, ['#7fb0c9', '#cfe6f0']));
  for (let i = 0; i < 9; i++) {
    const p = (t * 1.6 + i * 0.37) % 1;
    const x = 160 + Math.sin(i * 3.7) * 44;
    ellipse(ctx, x, 79 + Math.cos(i * 2.3) * 5, 2 + p * 4, 1 + p * 2, `rgba(255,255,255,${1 - p})`);
  }
  if (/pasta|riso/i.test(text)) {
    const col = /riso/i.test(text) ? '#f6efd8' : '#efcf7a';
    for (let i = 0; i < 7; i++) {
      const x = 130 + i * 9, sway = Math.sin(t * 2 + i) * 2;
      poly(ctx, [[x, 80], [x + 2, 80], [x + 14 + sway, 46], [x + 12 + sway, 46]], col);
    }
  }
  void c;
  steam(ctx, t, 160, 70, 80, 6);
}

function simmer(ctx: Ctx, t: number, c: string) {
  flame(ctx, t, 160, 166, 56);
  potBody(ctx, 160, 78, 64, 66);
  ellipse(ctx, 160, 79, 58, 10, vgrad(ctx, 69, 89, [shade(c, -0.25), shade(c, 0.1)]));
  for (let i = 0; i < 5; i++) {
    const p = (t * 0.9 + i * 0.29) % 1;
    blob(ctx, 130 + i * 15, 80 + Math.sin(i) * 3, 2 + p * 4, 1.5 + p * 2.5, shade(c, 0.2 - p * 0.3));
  }
  // cucchiaio di legno che gira
  const a = t * 2.4;
  const sx = 160 + Math.cos(a) * 30, sy = 80 + Math.sin(a) * 5;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#c58f55';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(sx + 36 + Math.cos(a) * 10, sy - 66);
  ctx.stroke();
  ctx.restore();
  ellipse(ctx, sx, sy + 1, 9, 4, '#a87443');
  steam(ctx, t, 160, 72, 70, 4);
}

function fry(ctx: Ctx, t: number, colors: string[]) {
  flame(ctx, t, 150, 154, 46);
  poly(ctx, [[214, 136], [296, 112], [300, 121], [220, 146]], hgrad(ctx, 214, 300, ['#3b2a1c', '#6a4e36']));
  ellipse(ctx, 150, 142, 74, 20, '#1d1e22');
  ellipse(ctx, 150, 136, 74, 19, vgrad(ctx, 117, 155, ['#6a6d75', '#2a2b30']));
  ellipse(ctx, 150, 137, 66, 15, vgrad(ctx, 122, 152, ['#17181c', '#33353b']));
  // pezzi che saltano a ondate
  const phase = (t % 1.8) / 1.8;
  for (let i = 0; i < 12; i++) {
    const x0 = 110 + (i % 6) * 15 + (i > 5 ? 8 : 0);
    const y0 = 136 + (i > 5 ? 5 : -2);
    const jump = Math.max(0, Math.sin(Math.min(1, phase * 1.6 - i * 0.03) * Math.PI)) * (i % 3 ? 34 : 46);
    const lift = phase < 0.65 ? jump : 0;
    blob(ctx, x0 + Math.sin(i) * 3, y0 - lift, 7, 5, colors[i % colors.length]);
  }
  // sfrigolio
  for (let i = 0; i < 10; i++) {
    const p = (t * 3 + i * 0.13) % 1;
    const x = 100 + ((i * 37) % 100);
    ellipse(ctx, x + p * (i % 2 ? 8 : -8), 132 - p * 22, 1.6, 1.6, `rgba(255,230,140,${1 - p})`);
  }
  steam(ctx, t, 150, 118, 60, 3);
}

function oven(ctx: Ctx, t: number, d: Recipe) {
  shadow(ctx, 160, 178, 120, 10);
  poly(ctx, [[48, 24], [272, 24], [272, 176], [48, 176]], vgrad(ctx, 24, 176, ['#d9dce2', '#a6abb4', '#7d828c']));
  poly(ctx, [[48, 24], [272, 24], [272, 44], [48, 44]], vgrad(ctx, 24, 44, ['#5a5f68', '#3a3d44']));
  for (let i = 0; i < 3; i++) blob(ctx, 80 + i * 34, 34, 7, 6, '#c7cbd2');
  // led del timer che lampeggia
  poly(ctx, [[206, 29], [256, 29], [256, 39], [206, 39]], '#141414');
  if (Math.floor(t * 2) % 2 === 0) poly(ctx, [[212, 32], [250, 32], [250, 36], [212, 36]], '#5dff7a');
  // vetro con bagliore
  const glow = 0.75 + Math.sin(t * 6) * 0.08 + Math.sin(t * 13) * 0.05;
  poly(ctx, [[72, 60], [248, 60], [248, 150], [72, 150]], '#1a0f08');
  const g = ctx.createRadialGradient(160, 110, 10, 160, 110, 110);
  g.addColorStop(0, `rgba(255,170,60,${glow})`);
  g.addColorStop(1, 'rgba(120,40,10,0.2)');
  ctx.fillStyle = g;
  ctx.fillRect(72, 60, 176, 90);
  // resistenza in alto
  for (let i = 0; i < 6; i++) poly(ctx, [[88 + i * 26, 66], [104 + i * 26, 66], [104 + i * 26, 69], [88 + i * 26, 69]], `rgba(255,90,40,${glow})`);
  // il piatto dentro
  ctx.globalAlpha = 0.9;
  paintDish(ctx, d.icon, d.id, 112, 70, 96);
  ctx.globalAlpha = 1;
  ctx.fillStyle = `rgba(255,140,40,${0.25 * glow})`;
  ctx.fillRect(72, 60, 176, 90);
  // riflesso sul vetro e maniglia
  poly(ctx, [[84, 60], [104, 60], [84, 100]], 'rgba(255,255,255,0.18)');
  poly(ctx, [[86, 160], [234, 160], [234, 166], [86, 166]], hgrad(ctx, 86, 234, ['#f2f3f5', '#8a8f99']));
}

function chop(ctx: Ctx, t: number, c: string) {
  shadow(ctx, 150, 172, 120, 10);
  poly(ctx, [[34, 160], [244, 150], [276, 170], [58, 182]], '#6e4520');
  poly(ctx, [[34, 150], [244, 140], [276, 160], [58, 172]], vgrad(ctx, 140, 172, ['#d9a466', '#ae7740']));
  const cycle = 2.4, n = 6;
  const tt = t % cycle;
  const cuts = Math.floor((tt / cycle) * n);
  const local = ((tt / cycle) * n) % 1;
  // pezzo intero che si accorcia
  const left = 90 + cuts * 9;
  ctx.save();
  ctx.beginPath();
  ctx.rect(left, 120, 200, 60);
  ctx.clip();
  blob(ctx, 150, 152, 56, 15, c);
  ctx.restore();
  // fettine tagliate
  for (let i = 0; i < cuts; i++) {
    const x = 84 + i * 9 - (cuts - i) * 2;
    ellipse(ctx, x, 154, 4, 13, shade(c, -0.25));
    ellipse(ctx, x - 1, 153, 3, 12, shade(c, 0.35));
  }
  // coltello: su e giù
  const up = local < 0.5 ? (0.5 - local) * 2 : (local - 0.5) * 2;
  const ky = 100 + (1 - up) * 46 - 46 + 4;
  const kx = left + 4;
  poly(ctx, [[kx - 2, ky - 34], [kx + 70, ky - 44], [kx + 72, ky - 36], [kx, ky + 30]], hgrad(ctx, kx, kx + 70, ['#f5f7fa', '#a9aeb7']));
  poly(ctx, [[kx + 68, ky - 46], [kx + 118, ky - 54], [kx + 120, ky - 42], [kx + 70, ky - 34]], '#2b2b2f');
}

function bowlScene(ctx: Ctx, t: number, c: string, tool: 'whisk' | 'spoon') {
  shadow(ctx, 160, 176, 96, 10);
  ctx.beginPath();
  ctx.ellipse(160, 110, 92, 26, 0, 0, Math.PI);
  ctx.bezierCurveTo(68, 160, 110, 176, 160, 176);
  ctx.bezierCurveTo(210, 176, 252, 160, 252, 110);
  ctx.closePath();
  ctx.fillStyle = hgrad(ctx, 68, 252, ['#f6f2e8', '#ddd5c3', '#a59c87']);
  ctx.fill();
  ellipse(ctx, 160, 110, 92, 26, vgrad(ctx, 84, 136, ['#b9b09a', '#f2ede2']));
  ellipse(ctx, 160, 113, 82, 21, vgrad(ctx, 92, 134, [shade(c, -0.15), shade(c, 0.15)]));
  // vortice nell'impasto
  const speed = tool === 'whisk' ? 6 : 2.4;
  for (let i = 0; i < 8; i++) {
    const a = t * speed + i * 0.8;
    const r = 14 + i * 7;
    ellipse(ctx, 160 + Math.cos(a) * r, 113 + Math.sin(a) * r * 0.25, 5, 2, shade(c, i % 2 ? 0.3 : -0.2));
  }
  const a = t * speed;
  const tx = 160 + Math.cos(a) * 34, ty = 112 + Math.sin(a) * 8;
  ctx.save();
  ctx.lineCap = 'round';
  if (tool === 'whisk') {
    ctx.strokeStyle = '#d7dbe2';
    ctx.lineWidth = 2.5;
    for (let k = -2; k <= 2; k++) {
      ctx.beginPath();
      ctx.ellipse(tx + k * 3, ty - 18, 9 - Math.abs(k) * 2, 22, 0.25, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#3a3c42';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(tx + 6, ty - 38);
    ctx.lineTo(tx + 24, ty - 92);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#c58f55';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(tx + 40, ty - 84);
    ctx.stroke();
    ellipse(ctx, tx, ty + 1, 10, 4, '#a87443');
  }
  ctx.restore();
}

function blend(ctx: Ctx, t: number, c: string) {
  const shake = Math.sin(t * 60) * 1.5;
  ctx.save();
  ctx.translate(shake, 0);
  shadow(ctx, 160, 178, 60, 8);
  poly(ctx, [[116, 140], [204, 140], [212, 176], [108, 176]], vgrad(ctx, 140, 176, ['#4b4f57', '#24262b']));
  blob(ctx, 160, 160, 8, 6, '#d63a2a');
  // vaso
  poly(ctx, [[120, 30], [200, 30], [192, 140], [128, 140]], 'rgba(220,235,245,0.45)');
  poly(ctx, [[124, 64], [196, 64], [191, 138], [129, 138]], hgrad(ctx, 124, 196, [shade(c, 0.3), c, shade(c, -0.3)]));
  // vortice
  for (let i = 0; i < 6; i++) {
    const p = (t * 3 + i / 6) % 1;
    const y = 70 + p * 64;
    const w = 30 - p * 22;
    ellipse(ctx, 160 + Math.cos(t * 20 + i) * w * 0.5, y, w * 0.5, 2.5, shade(c, i % 2 ? 0.35 : -0.25));
  }
  ellipse(ctx, 160, 64, 36, 6, shade(c, 0.25));
  poly(ctx, [[116, 24], [204, 24], [204, 32], [116, 32]], '#2b2d33');
  poly(ctx, [[132, 34], [140, 34], [146, 132], [138, 132]], 'rgba(255,255,255,0.35)');
  ctx.restore();
}

function rest(ctx: Ctx, t: number, c: string, cold: boolean) {
  shadow(ctx, 140, 176, 90, 10);
  ctx.beginPath();
  ctx.ellipse(140, 120, 84, 22, 0, 0, Math.PI);
  ctx.bezierCurveTo(56, 160, 96, 176, 140, 176);
  ctx.bezierCurveTo(184, 176, 224, 160, 224, 120);
  ctx.closePath();
  ctx.fillStyle = hgrad(ctx, 56, 224, cold ? ['#e6f1f7', '#b7cfdc', '#7f9cad'] : ['#f6f2e8', '#ddd5c3', '#a59c87']);
  ctx.fill();
  const grow = cold ? 0 : ((t % 6) / 6) * 14;
  blob(ctx, 140, 118 - grow * 0.6, 70 + grow, 20 + grow, c);
  ellipse(ctx, 140, 120, 84, 22, 'rgba(0,0,0,0)');
  // orologio
  const cx = 256, cy = 62;
  ellipse(ctx, cx + 3, cy + 3, 34, 34, 'rgba(40,22,6,0.25)');
  ellipse(ctx, cx, cy, 34, 34, vgrad(ctx, cy - 34, cy + 34, ['#ffffff', '#d9d4c7']));
  ellipse(ctx, cx, cy, 29, 29, '#fbf9f3');
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ellipse(ctx, cx + Math.cos(a) * 24, cy + Math.sin(a) * 24, 1.8, 1.8, '#6b6a63');
  }
  const ha = t * 1.2 - Math.PI / 2;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#d0402f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(ha) * 22, cy + Math.sin(ha) * 22);
  ctx.stroke();
  ctx.strokeStyle = '#141413';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(ha / 12) * 14, cy + Math.sin(ha / 12) * 14);
  ctx.stroke();
  ctx.restore();
  if (cold) {
    for (let i = 0; i < 8; i++) {
      const p = (t * 0.3 + i / 8) % 1;
      ellipse(ctx, 70 + i * 20, 30 + p * 80, 2.4, 2.4, `rgba(200,230,255,${1 - p})`);
    }
  }
}

function wash(ctx: Ctx, t: number, c: string) {
  // rubinetto
  poly(ctx, [[150, 0], [170, 0], [170, 34], [150, 34]], hgrad(ctx, 150, 170, ['#eef0f3', '#7d828c']));
  ellipse(ctx, 160, 34, 12, 4, '#5d626b');
  // getto d'acqua
  poly(ctx, [[155, 36], [165, 36], [168, 112], [152, 112]], 'rgba(170,215,240,0.55)');
  for (let i = 0; i < 10; i++) {
    const p = (t * 2.5 + i / 10) % 1;
    ellipse(ctx, 156 + (i % 3) * 4, 40 + p * 70, 2, 4, 'rgba(235,248,255,0.9)');
  }
  // scolapasta
  shadow(ctx, 160, 176, 86, 10);
  ctx.beginPath();
  ctx.ellipse(160, 118, 80, 22, 0, 0, Math.PI);
  ctx.bezierCurveTo(80, 158, 116, 172, 160, 172);
  ctx.bezierCurveTo(204, 172, 240, 158, 240, 118);
  ctx.closePath();
  ctx.fillStyle = hgrad(ctx, 80, 240, ['#eef0f3', '#b9bec6', '#6f747d']);
  ctx.fill();
  for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) ellipse(ctx, 104 + i * 14 + r * 3, 136 + r * 11, 1.8, 1.8, '#4b4f57');
  ellipse(ctx, 160, 118, 80, 22, vgrad(ctx, 96, 140, ['#8a8f99', '#e6e9ee']));
  for (let i = 0; i < 9; i++) blob(ctx, 112 + (i % 5) * 22, 112 + Math.floor(i / 5) * 8 + Math.sin(t * 6 + i) * 1.5, 13, 8, shade(c, (i % 3) * 0.12 - 0.1));
  // schizzi
  for (let i = 0; i < 6; i++) {
    const p = (t * 2 + i / 6) % 1;
    const dir = i % 2 ? 1 : -1;
    ellipse(ctx, 160 + dir * p * 40, 108 - Math.sin(p * Math.PI) * 18, 2, 2, `rgba(220,240,255,${1 - p})`);
  }
}

function serve(ctx: Ctx, t: number, d: Recipe) {
  const bob = Math.sin(t * 2) * 2;
  ellipse(ctx, 160, 172, 92, 14, 'rgba(40,22,6,0.3)');
  paintDish(ctx, d.icon, d.id, 64, 38 + bob, 192);
  // brillantini
  for (let i = 0; i < 5; i++) {
    const p = (t * 0.8 + i / 5) % 1;
    const a = Math.sin(p * Math.PI);
    const x = 90 + ((i * 53) % 150), y = 40 + ((i * 31) % 60);
    ctx.fillStyle = `rgba(255,250,220,${a})`;
    ctx.fillRect(x - 1, y - 6 * a, 2, 12 * a);
    ctx.fillRect(x - 6 * a, y - 1, 12 * a, 2);
  }
  if (d.icon.base !== 'glass') steam(ctx, t, 160, 70, 50, 3);
}

/* ---------------- Player ---------------- */

function scene(action: Action, recipe: Recipe, text: string): (ctx: Ctx, t: number) => void {
  const dishColor = recipe.icon.food;
  const c = colorFor(text, action === 'whisk' || action === 'mix' || action === 'rest' ? '#f0d79a' : '#5e9a34');
  const fryColors = [colorFor(text, recipe.icon.accents?.[0] ?? dishColor), ...(recipe.icon.accents ?? [dishColor])];
  switch (action) {
    case 'boil': return (ctx, t) => boil(ctx, t, c, text);
    case 'simmer': return (ctx, t) => simmer(ctx, t, colorFor(text, dishColor));
    case 'fry': return (ctx, t) => fry(ctx, t, fryColors);
    case 'oven': return (ctx, t) => oven(ctx, t, recipe);
    case 'chop': return (ctx, t) => chop(ctx, t, c);
    case 'whisk': return (ctx, t) => bowlScene(ctx, t, /uov/i.test(text) ? '#f2c94a' : c, 'whisk');
    case 'mix': return (ctx, t) => bowlScene(ctx, t, c, 'spoon');
    case 'blend': return (ctx, t) => blend(ctx, t, colorFor(text, dishColor));
    case 'rest': return (ctx, t) => rest(ctx, t, '#f0d79a', false);
    case 'cool': return (ctx, t) => rest(ctx, t, dishColor, true);
    case 'wash': return (ctx, t) => wash(ctx, t, c);
    default: return (ctx, t) => serve(ctx, t, recipe);
  }
}

let stopCurrent: (() => void) | null = null;

export function stopStepVideo() {
  stopCurrent?.();
  stopCurrent = null;
}

/** Avvia la scena animata sul canvas (che ha già le dimensioni di uscita, es. 160×96). */
export function playStepVideo(canvas: HTMLCanvasElement, recipe: Recipe, text: string) {
  stopStepVideo();
  const out = canvas.getContext('2d', { willReadFrequently: true });
  if (!out) return;
  const big = document.createElement('canvas');
  big.width = W;
  big.height = H;
  const ctx = big.getContext('2d')!;
  const draw = scene(stepAction(text), recipe, text);
  const ow = canvas.width, oh = canvas.height;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const start = performance.now();
  let last = 0;
  let raf = 0;

  const frame = (now: number) => {
    if (!canvas.isConnected) return stopStepVideo();
    raf = requestAnimationFrame(frame);
    if (now - last < 1000 / 12) return; // 12 fotogrammi al secondo, come una volta
    last = now;
    const t = still ? 0.6 : (now - start) / 1000;
    ctx.save();
    // leggero ondeggiare della "telecamera"
    ctx.translate(Math.sin(t * 0.7) * 2, Math.cos(t * 0.5) * 1.5);
    backdrop(ctx);
    draw(ctx, t);
    ctx.restore();
    out.imageSmoothingQuality = 'high';
    out.drawImage(big, 0, 0, ow, oh);
    psxDither(out, ow, oh, true);
    if (still) cancelAnimationFrame(raf);
  };
  raf = requestAnimationFrame(frame);
  stopCurrent = () => cancelAnimationFrame(raf);
}
