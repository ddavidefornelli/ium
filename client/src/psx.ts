// Effetto "render da console fine anni '90": colori a 15 bit con dithering ordinato
// e trasparenza on/off (le ombre diventano una retinatura). Usato da icone e animazioni.

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

export function psxDither(ctx: CanvasRenderingContext2D, w: number, h: number, opaque = false) {
  const data = ctx.getImageData(0, 0, w, h);
  const px = data.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const d = BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.5;
      for (let c = 0; c < 3; c++) {
        const v = px[i + c] + d * 16;
        px[i + c] = v < 0 ? 0 : v > 255 ? 255 : Math.round(v / 8) * 8;
      }
      px[i + 3] = opaque || px[i + 3] / 255 + d * 0.9 > 0.5 ? 255 : 0;
    }
  }
  ctx.putImageData(data, 0, 0);
}

export type Draw = (ctx: CanvasRenderingContext2D, size: number) => void;

/** Disegna in alta risoluzione, riduce a `size` px e applica l'effetto. Restituisce un data URL PNG. */
export function psxImage(draw: Draw, size: number, drawSize = 128): string {
  const big = document.createElement('canvas');
  big.width = big.height = drawSize;
  draw(big.getContext('2d')!, drawSize);
  const small = document.createElement('canvas');
  small.width = small.height = size;
  const ctx = small.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(big, 0, 0, size, size);
  psxDither(ctx, size, size);
  return small.toDataURL('image/png');
}

/* ---------- Piccole utilità di disegno condivise ---------- */

export function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) => Math.max(0, Math.min(255, Math.round(amt >= 0 ? v + (255 - v) * amt : v * (1 + amt))));
  const r = ch(n >> 16), g = ch((n >> 8) & 255), b = ch(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

export function rng(seedText: string) {
  let h = 2166136261;
  for (const c of seedText) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    return ((h >>> 0) % 10000) / 10000;
  };
}

export function ellipse(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, fill: string | CanvasGradient) {
  ctx.beginPath();
  ctx.ellipse(cx, cy, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

/** Sfera/blob con luce da in alto a sinistra (shading "Gouraud" finto) */
export function blob(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, color: string) {
  const g = ctx.createRadialGradient(cx - rx * 0.35, cy - ry * 0.4, 0, cx, cy, Math.max(rx, ry) * 1.1);
  g.addColorStop(0, shade(color, 0.45));
  g.addColorStop(0.55, color);
  g.addColorStop(1, shade(color, -0.35));
  ellipse(ctx, cx, cy, rx, ry, g);
}

export function poly(ctx: CanvasRenderingContext2D, pts: Array<[number, number]>, fill: string | CanvasGradient) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

export function vgrad(ctx: CanvasRenderingContext2D, y0: number, y1: number, stops: string[]) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
  return g;
}

export function hgrad(ctx: CanvasRenderingContext2D, x0: number, x1: number, stops: string[]) {
  const g = ctx.createLinearGradient(x0, 0, x1, 0);
  stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
  return g;
}

export function groundShadow(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, a = 0.75) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, `rgba(26,20,8,${a})`);
  g.addColorStop(1, 'rgba(26,20,8,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
