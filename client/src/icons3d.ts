// Icone in stile render 3D da console fine anni '90 / primi 2000 (PS1/PS2):
// oggetti in vista 3/4 con ombreggiatura morbida, poi rasterizzati a bassa risoluzione,
// ridotti a 15 bit con dithering ordinato e ingranditi con pixel netti.
// Le icone si preparano una volta all'avvio (preloadIcons) e poi sono semplici <img>.

type P = [number, number];

const lerp = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const pts = (...p: P[]) => p.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

const svg = (body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="3 6 56 56" width="64" height="64">${body}</svg>`;

const groundShadow = (cx: number, cy: number, rx: number, ry: number) => `
  <radialGradient id="sh"><stop offset="0" stop-color="#1a1408" stop-opacity=".8"/><stop offset="1" stop-color="#1a1408" stop-opacity="0"/></radialGradient>
  <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#sh)"/>`;

/* ---------- Fotocamera compatta, vista 3/4 dall'alto ---------- */
function cameraSvg(): string {
  const fA: P = [6, 25], fB: P = [42, 29], fC: P = [42, 52], fD: P = [6, 48]; // fronte
  const tB: P = [51, 23], tA: P = [15, 19]; // retro del tetto
  const sC: P = [51, 46];
  return svg(`
  <defs>
    <linearGradient id="top" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#d9dce3"/><stop offset="1" stop-color="#f5f6f8"/></linearGradient>
    <linearGradient id="front" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c3c7cf"/><stop offset="1" stop-color="#8a8f99"/></linearGradient>
    <linearGradient id="side" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7d828c"/><stop offset="1" stop-color="#4f535b"/></linearGradient>
    <linearGradient id="grip" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3c42"/><stop offset="1" stop-color="#1d1e22"/></linearGradient>
    <linearGradient id="barrel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5b5f68"/><stop offset="1" stop-color="#1f2125"/></linearGradient>
    <radialGradient id="glass" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#9fb6ff"/><stop offset=".3" stop-color="#4a3fa8"/><stop offset=".7" stop-color="#1b1446"/><stop offset="1" stop-color="#07061a"/></radialGradient>
    <linearGradient id="flash" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fffbe8"/><stop offset="1" stop-color="#d8d2b4"/></linearGradient>
  </defs>
  ${groundShadow(32, 54, 28, 6)}
  <polygon points="${pts(fA, fB, tB, tA)}" fill="url(#top)"/>
  <polygon points="${pts(fB, tB, sC, fC)}" fill="url(#side)"/>
  <polygon points="${pts(fA, fB, fC, fD)}" fill="url(#front)"/>
  <polygon points="${pts(lerp(fA, fD, 0.33), lerp(fB, fC, 0.33), lerp(fB, fC, 0.8), lerp(fA, fD, 0.8))}" fill="url(#grip)"/>
  <polygon points="${pts([9, 26.5], [19, 27.6], [19, 31], [9, 30])}" fill="url(#flash)"/>
  <polygon points="${pts([33, 22.5], [39, 23.2], [41, 22], [35, 21.3])}" fill="#d0402f"/>
  <polygon points="${pts([33, 22.5], [39, 23.2], [39, 24.8], [33, 24.1])}" fill="#7a1f17"/>
  <polygon points="${pts([20, 21.6], [28, 22.5], [31, 20.8], [23, 19.9])}" fill="#4a4e57"/>
  <polygon points="${pts([20, 21.6], [28, 22.5], [28, 24.4], [20, 23.5])}" fill="#2a2c31"/>
  <ellipse cx="26.5" cy="37" rx="10.5" ry="11" fill="#141518"/>
  <ellipse cx="23.5" cy="39" rx="10.5" ry="11" fill="url(#barrel)"/>
  <ellipse cx="23" cy="39.3" rx="7.4" ry="7.8" fill="#0c0c10"/>
  <ellipse cx="23" cy="39.3" rx="6" ry="6.4" fill="url(#glass)"/>
  <ellipse cx="20.6" cy="36.6" rx="2.2" ry="1.5" fill="#ffffff" opacity=".85"/>
  <polygon points="${pts(fA, fB, [42, 30], [6, 26])}" fill="#ffffff" opacity=".35"/>
  `);
}

/* ---------- Scontrino appoggiato sul tavolo ---------- */
function receiptSvg(): string {
  const A: P = [11, 21], B: P = [35, 11], C: P = [55, 41], D: P = [31, 52];
  // bordo a zig-zag lungo D -> C
  const zig: P[] = [];
  const teeth = 8;
  for (let i = 0; i <= teeth * 2; i++) {
    const p = lerp(D, C, i / (teeth * 2));
    zig.push(i % 2 ? [p[0] + 0.8, p[1] + 1.8] : p);
  }
  const thick = (p: P): P => [p[0], p[1] + 2.2];
  const row = (t: number, from: number, to: number) => {
    const l = lerp(A, D, t), r = lerp(B, C, t);
    return [lerp(l, r, from), lerp(l, r, to)] as [P, P];
  };
  const line = (t: number, from: number, to: number, color: string, w = 1.5) => {
    const [a, b] = row(t, from, to);
    return `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${color}" stroke-width="${w}" stroke-linecap="square"/>`;
  };
  const items = [0.3, 0.4, 0.5, 0.6]
    .map((t, i) => line(t, 0.12, 0.42 + (i % 2) * 0.12, '#55586a') + line(t, 0.72, 0.88, '#55586a'))
    .join('');
  return svg(`
  <defs>
    <linearGradient id="paper" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#eceef3"/><stop offset="1" stop-color="#c4c7d1"/></linearGradient>
  </defs>
  ${groundShadow(36, 50, 26, 8)}
  <polygon points="${pts(A, thick(A), ...zig.map(thick), C, ...zig.slice().reverse(), D)}" fill="#8e909c"/>
  <polygon points="${pts(A, B, C, ...zig.slice().reverse())}" fill="url(#paper)"/>
  ${line(0.1, 0.28, 0.72, '#4f7a2c', 3.2)}
  ${line(0.18, 0.35, 0.65, '#9ea1ad', 1)}
  ${items}
  ${line(0.71, 0.1, 0.9, '#9ea1ad', 0.8)}
  ${line(0.8, 0.12, 0.38, '#1e1f28', 2)}
  ${line(0.8, 0.64, 0.9, '#c0392b', 2.4)}
  <polygon points="${pts(A, B, lerp(B, C, 0.3), lerp(A, D, 0.3))}" fill="#ffffff" opacity=".25"/>
  `);
}

/* ---------- Logo: cappello da chef con fascia verde ---------- */
function logoSvg(): string {
  return svg(`
  <defs>
    <linearGradient id="band" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#d4d6de"/><stop offset=".35" stop-color="#ffffff"/><stop offset="1" stop-color="#9da1ad"/></linearGradient>
    <linearGradient id="ribbon" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6f8a4e"/><stop offset=".35" stop-color="#9ab874"/><stop offset="1" stop-color="#3e5128"/></linearGradient>
    <radialGradient id="puff" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#e6e8ee"/><stop offset="1" stop-color="#a9adb9"/></radialGradient>
  </defs>
  ${groundShadow(32, 56, 22, 5)}
  <ellipse cx="32" cy="52" rx="15" ry="4.5" fill="#8f93a0"/>
  <rect x="17" y="38" width="30" height="14" fill="url(#band)"/>
  <rect x="17" y="45" width="30" height="7" fill="url(#ribbon)"/>
  <ellipse cx="32" cy="52" rx="15" ry="4.5" fill="none"/>
  <path d="M17 52a15 4.5 0 0 0 30 0v-1a15 4.5 0 0 1-30 0z" fill="#3e5128" opacity=".8"/>
  <circle cx="20" cy="30" r="10" fill="url(#puff)"/>
  <circle cx="44" cy="30" r="10" fill="url(#puff)"/>
  <circle cx="32" cy="22" r="14" fill="url(#puff)"/>
  <ellipse cx="32" cy="38" rx="15" ry="4.5" fill="#c9ccd5"/>
  <circle cx="26" cy="16" r="3" fill="#ffffff" opacity=".9"/>
  `);
}

/* ---------- Rasterizzazione stile PS1 ---------- */

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

async function rasterize(source: string, size: number): Promise<string> {
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(source);
  await img.decode();
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0, size, size);
  const data = ctx.getImageData(0, 0, size, size);
  const px = data.data;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const d = BAYER[(y % 4) * 4 + (x % 4)] / 16 - 0.5;
      // 5 bit per canale (come la PS1) con dithering ordinato
      for (let c = 0; c < 3; c++) {
        const v = px[i + c] + d * 16;
        px[i + c] = Math.max(0, Math.min(255, Math.round(v / 8) * 8));
      }
      // trasparenza on/off: le ombre diventano una retinatura
      px[i + 3] = px[i + 3] / 255 + d * 0.9 > 0.5 ? 255 : 0;
    }
  }
  ctx.putImageData(data, 0, 0);
  return canvas.toDataURL('image/png');
}

const cache: Record<string, string> = {};

/** Prepara le icone; se qualcosa va storto restano le versioni SVG lisce. */
export async function preloadIcons(): Promise<void> {
  const jobs: Array<[string, string, number]> = [
    ['camera', cameraSvg(), 32],
    ['receipt', receiptSvg(), 32],
    ['logo', logoSvg(), 24],
  ];
  await Promise.all(
    jobs.map(async ([name, source, size]) => {
      try {
        cache[name] = await rasterize(source, size);
      } catch {
        cache[name] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(source);
      }
    }),
  );
}

const icon = (name: string) => `<img class="icon3d" src="${cache[name] ?? ''}" alt="" draggable="false" />`;

export const camera3d = () => icon('camera');
export const receipt3d = () => icon('receipt');
export const logo3d = () => icon('logo');
