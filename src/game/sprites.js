// ─────────────────────────────────────────────────────────────
//  Procedural 8-bit car sprites (side view + rear view)
//  Everything is rasterised pixel-by-pixel — no anti-aliasing.
// ─────────────────────────────────────────────────────────────
import { MODELS, COLORS } from './data.js';

const OUTLINE = [10, 0, 22];
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

function makeCanvas(w, h) {
  const c = typeof OffscreenCanvas !== 'undefined' && typeof document === 'undefined'
    ? new OffscreenCanvas(w, h)
    : Object.assign(document.createElement('canvas'), { width: w, height: h });
  return c;
}

class Px {
  constructor(w, h) {
    this.w = w; this.h = h;
    this.c = new Array(w * h).fill(null); // rgb arrays or null
    this.tag = new Array(w * h).fill(0); // 1 body, 2 glass, 3 wheel, 4 detail
  }
  set(x, y, rgb, tag = 4) {
    x |= 0; y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.c[y * this.w + x] = rgb; this.tag[y * this.w + x] = tag;
  }
  get(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? null : this.c[y * this.w + x]; }
  tagAt(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.tag[y * this.w + x]; }
  rect(x, y, w, h, rgb, tag) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, rgb, tag); }
  poly(pts, rgb, tag = 1, onlyTag = null) {
    for (let y = 0; y < this.h; y++) {
      const cy = y + 0.5, xs = [];
      for (let i = 0; i < pts.length; i++) {
        const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length];
        if ((y1 <= cy && y2 > cy) || (y2 <= cy && y1 > cy)) xs.push(x1 + ((cy - y1) / (y2 - y1)) * (x2 - x1));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2)
        for (let x = Math.ceil(xs[k] - 0.5); x <= Math.floor(xs[k + 1] - 0.5); x++)
          if (onlyTag === null || this.tagAt(x, y) === onlyTag) this.set(x, y, rgb, tag);
    }
  }
  circle(cx, cy, r, rgb, tag) {
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++)
      if (x * x + y * y <= r * r + r * 0.6) this.set(cx + x, cy + y, rgb, tag);
  }
  outline() {
    const add = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (this.get(x, y)) continue;
      if (this.get(x + 1, y) || this.get(x - 1, y) || this.get(x, y + 1) || this.get(x, y - 1)) add.push([x, y]);
    }
    add.forEach(([x, y]) => this.set(x, y, OUTLINE, 9));
  }
  toCanvas(scale = 1) {
    const cv = makeCanvas(this.w * scale, this.h * scale);
    const ctx = cv.getContext('2d');
    const img = ctx.createImageData(this.w * scale, this.h * scale);
    for (let y = 0; y < this.h * scale; y++) for (let x = 0; x < this.w * scale; x++) {
      const p = this.c[((y / scale) | 0) * this.w + ((x / scale) | 0)];
      if (!p) continue;
      const i = (y * this.w * scale + x) * 4;
      img.data[i] = p[0]; img.data[i + 1] = p[1]; img.data[i + 2] = p[2]; img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return cv;
  }
}

// ── Side profiles (80 × 30 grid, car faces right, ground at y=29) ──
// body polygon, glass polygon, wheel x positions
const SIDE = {
  notch: { body: [[2, 13], [5, 11], [18, 11], [25, 5], [46, 5], [53, 11], [77, 12], [79, 14], [79, 23], [2, 23]],
    glass: [[22, 11], [27, 6], [35, 6], [35, 11]], glass2: [[37, 11], [37, 6], [45, 6], [50, 11]], wheels: [15, 64] },
  muscle: { body: [[2, 13], [6, 11], [20, 10], [30, 5], [46, 5], [54, 11], [77, 12], [79, 15], [79, 23], [2, 23]],
    glass: [[23, 10], [32, 6], [38, 6], [38, 10.5]], glass2: [[40, 10.5], [40, 6], [45, 6], [51, 11]], wheels: [15, 64] },
  fox: { body: [[2, 12], [5, 11], [20, 10], [28, 5], [47, 5], [54, 11], [77, 12], [79, 15], [79, 23], [2, 23]],
    glass: [[22, 10], [30, 6], [38, 6], [38, 10.5]], glass2: [[40, 10.5], [40, 6], [46, 6], [51, 11]], wheels: [15, 64] },
  hatch: { body: [[5, 13], [7, 10], [18, 9], [28, 4], [47, 4], [56, 10], [75, 11], [77, 14], [77, 23], [5, 23]],
    glass: [[21, 9], [30, 5], [38, 5], [38, 9.5]], glass2: [[40, 9.5], [40, 5], [46, 5], [53, 10]], wheels: [17, 63] },
  wedge: { body: [[2, 12], [4, 10], [24, 9], [33, 5], [47, 5], [57, 11], [78, 15], [79, 18], [79, 23], [2, 23]],
    glass: [[26, 9], [34, 6], [41, 6], [41, 10]], glass2: [[43, 10], [43, 6], [47, 6], [53, 10.5]], wheels: [16, 64] },
  delorean: { body: [[2, 11], [3, 10], [26, 9], [33, 5], [48, 5], [55, 11], [78, 15], [79, 18], [79, 23], [2, 23]],
    glass: [[27, 9], [34, 6], [41, 6], [41, 10]], glass2: [[43, 10], [43, 6], [47, 6], [52, 10.5]], wheels: [16, 64], gullwing: true },
  vette: { body: [[2, 14], [5, 11], [24, 10], [32, 6], [48, 6], [56, 11], [78, 15], [79, 18], [79, 23], [2, 23]],
    glass: [[27, 10], [33, 7], [42, 7], [42, 10.5]], glass2: [[44, 10.5], [44, 7], [48, 7], [53, 11]], wheels: [16, 64] },
  round: { body: [[3, 16], [5, 12], [14, 8], [24, 4], [40, 4], [50, 9], [77, 14], [79, 17], [79, 23], [3, 23]],
    glass: [[19, 8], [26, 5], [33, 5], [33, 9]], glass2: [[35, 9], [35, 5], [40, 5], [47, 9.5]], wheels: [16, 64], whale: true },
  testa: { body: [[1, 12], [3, 10], [26, 9], [34, 6], [48, 6], [56, 11], [78, 15], [79, 18], [79, 23], [1, 23]],
    glass: [[30, 9], [35, 7], [43, 7], [43, 10]], glass2: [[45, 10], [45, 7], [48, 7], [53, 10.5]], wheels: [15, 65], strakes: true },
  countach: { body: [[1, 11], [3, 9], [22, 8], [28, 7], [36, 4], [46, 4], [64, 12], [79, 15], [79, 18], [79, 23], [1, 23]],
    glass: [[30, 7], [37, 5], [44, 5], [44, 9]], glass2: [[46, 9], [46, 5], [48, 5], [60, 12]], wheels: [15, 65], wing: true },
};

function paint(colorId) {
  const c = COLORS[colorId] || COLORS.red;
  return { body: hex(c.body), dark: hex(c.dark), lite: hex(c.lite), accent: c.accent ? hex(c.accent) : null, twoTone: c.twoTone, brushed: c.brushed };
}

const cache = new Map();

export function sideSprite(modelId, colorId, scale = 1) {
  const key = `s|${modelId}|${colorId}|${scale}`;
  if (cache.has(key)) return cache.get(key);
  const m = MODELS[modelId];
  const shape = SIDE[m.side];
  const p = paint(colorId || m.color);
  const px = new Px(84, 32);
  const ox = 2, oy = 2;
  const sh = (pts) => pts.map(([x, y]) => [x + ox, y + oy]);

  px.poly(sh(shape.body), p.body, 1);
  // shading: top highlight, lower-body shadow, rocker
  for (let y = 0; y < px.h; y++) for (let x = 0; x < px.w; x++) {
    if (px.tagAt(x, y) !== 1) continue;
    if (px.tagAt(x, y - 1) !== 1) px.set(x, y, p.lite, 1);
    else if (y >= 21 + oy) px.set(x, y, p.dark, 1);
    else if (p.twoTone && y >= 17 + oy) px.set(x, y, p.dark, 1);
    else if (p.brushed && y % 3 === 0 && (x * 7) % 5 === 0) px.set(x, y, p.lite, 1);
  }
  // glass
  const glass = [40, 210, 255], glassD = [20, 60, 130];
  px.poly(sh(shape.glass), glassD, 2);
  px.poly(sh(shape.glass2), glassD, 2);
  for (let y = 0; y < px.h; y++) for (let x = 0; x < px.w; x++)
    if (px.tagAt(x, y) === 2 && (x - y) % 9 === 0) px.set(x, y, glass, 2);

  // pinstripe / decal stripe
  const stripeY = 15 + oy;
  if (p.accent || m.stripe) {
    const col = p.accent || [255, 255, 255];
    for (let x = 0; x < px.w; x++) if (px.tagAt(x, stripeY) === 1) px.set(x, stripeY, col, 1);
  }
  // neon underglow hint — magenta pixel row under the rocker
  // door seam
  const doorX = Math.round((shape.glass[0][0] + shape.glass2[2][0]) / 2) + ox;
  for (let y = 11 + oy; y < 21 + oy; y++) if (px.tagAt(doorX, y) === 1) px.set(doorX, y, p.dark, 1);
  // headlight + taillight + bumpers
  const front = shape.body.reduce((a, b) => (b[0] > a[0] ? b : a))[0] + ox;
  const back = shape.body.reduce((a, b) => (b[0] < a[0] ? b : a))[0] + ox;
  px.rect(front - 1, 17 + oy, 1, 2, m.popups ? [200, 200, 210] : [255, 240, 150]);
  px.rect(back, 15 + oy, 1, 3, [255, 30, 60]);
  px.rect(back, 21 + oy, 3, 2, [40, 40, 50]);
  px.rect(front - 3, 21 + oy, 3, 2, [40, 40, 50]);

  if (m.scoop) px.rect(56 + ox, 10 + oy, 8, 2, [20, 20, 28]);
  if (shape.strakes) for (let i = 0; i < 4; i++) px.rect(52 + ox - i * 0, 14 + oy + i * 2, 14, 1, p.dark);
  if (shape.gullwing) for (let x = 0; x < 8; x++) px.set(5 + ox + x, 10 + oy, [60, 60, 70]); // louvers
  if (shape.whale) { px.rect(0 + ox, 10 + oy, 9, 2, p.body); px.rect(0 + ox, 9 + oy, 9, 1, p.lite); }
  if (shape.wing) { px.rect(0 + ox, 6 + oy, 12, 2, p.body); px.rect(2 + ox, 8 + oy, 2, 3, p.dark); px.rect(9 + ox, 8 + oy, 2, 3, p.dark); }
  if (m.rear.spoiler === 'duck') px.rect(0 + ox, 11 + oy, 6, 1, p.dark);

  // wheels
  for (const wx of shape.wheels) {
    const cx = wx + ox, cy = 24 + oy;
    px.circle(cx, cy, 5, [18, 18, 26], 3);
    px.circle(cx, cy, 3, [60, 60, 75], 3);
    px.circle(cx, cy, 2, [170, 170, 190], 3);
    px.set(cx - 1, cy - 1, [240, 240, 255], 3);
    px.set(cx, cy, [60, 60, 75], 3);
  }
  px.outline();
  const cv = px.toCanvas(scale);
  cache.set(key, cv);
  return cv;
}

// ── Rear view (48 × 30 grid) used on the drag strip ──
export function rearSprite(modelId, colorId) {
  const key = `r|${modelId}|${colorId}`;
  if (cache.has(key)) return cache.get(key);
  const m = MODELS[modelId];
  const p = paint(colorId || m.color);
  const R = m.rear;
  const W = 48, H = 30;
  const px = new Px(W, H);
  const w = R.w, x0 = Math.round((W - w) / 2);
  const roofW = Math.round(w * 0.62), rx0 = Math.round((W - roofW) / 2);
  const low = ['wedge', 'delorean', 'vette', 'testa', 'countach'].includes(m.side);
  const roofTop = low ? 8 : 5;
  const beltY = low ? 14 : 13;

  // tyres
  px.rect(x0 + 1, 24, 7, 5, [18, 18, 26], 3);
  px.rect(x0 + w - 8, 24, 7, 5, [18, 18, 26], 3);
  // body
  px.poly([[x0, beltY], [x0 + w, beltY], [x0 + w, 26], [x0, 26]], p.body, 1);
  // cabin
  px.poly([[rx0 - 3, beltY], [rx0 + 1, roofTop], [rx0 + roofW - 1, roofTop], [rx0 + roofW + 3, beltY]], p.body, 1);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (px.tagAt(x, y) !== 1) continue;
    if (px.tagAt(x, y - 1) !== 1) px.set(x, y, p.lite, 1);
    else if (y >= 23) px.set(x, y, p.dark, 1);
    else if (p.brushed && (x * 2 + y) % 5 === 0) px.set(x, y, p.lite, 1);
  }
  // rear window
  px.poly([[rx0 + 0, beltY - 1], [rx0 + 3, roofTop + 2], [rx0 + roofW - 3, roofTop + 2], [rx0 + roofW, beltY - 1]], [20, 60, 130], 2);
  for (let x = rx0 + 4; x < rx0 + roofW - 6; x += 5) px.set(x, roofTop + 3, [40, 210, 255], 2);
  if (R.louvers) for (let y = roofTop + 3; y < beltY - 1; y += 2) px.rect(rx0 + 2, y, roofW - 4, 1, p.dark, 4);

  // tail lights
  const red = [255, 30, 70], redD = [150, 0, 40], amber = [255, 160, 40];
  const ly = beltY + 3;
  switch (R.lights) {
    case 'bar': px.rect(x0 + 2, ly, w - 4, 3, red); px.rect(x0 + 2, ly + 1, w - 4, 1, redD); px.rect(x0 + w / 2 - 3, ly, 6, 3, [30, 30, 40]); break;
    case 'quad': [4, 10, w - 14, w - 8].forEach((o) => { px.circle(x0 + o + 2, ly + 1, 2, red); px.set(x0 + o + 2, ly + 1, [255, 150, 170]); }); break;
    case 'grille': px.rect(x0 + 2, ly - 1, w - 4, 5, [25, 25, 32]); for (let i = 0; i < 4; i++) px.rect(x0 + 3, ly - 1 + i * 1.3, w - 6, 1, [55, 55, 70]); px.rect(x0 + 3, ly, 5, 3, red); px.rect(x0 + w - 8, ly, 5, 3, red); break;
    case 'blackout': px.rect(x0 + 2, ly, w - 4, 4, [20, 20, 28]); for (let x = x0 + 3; x < x0 + w - 3; x += 2) px.set(x, ly + 1, red); break;
    case 'cheese': px.rect(x0 + 2, ly, 10, 4, red); px.rect(x0 + w - 12, ly, 10, 4, red); for (let i = 0; i < 4; i++) { px.rect(x0 + 2 + i * 3, ly, 1, 4, redD); px.rect(x0 + w - 12 + i * 3, ly, 1, 4, redD); } break;
    case 'strip': px.rect(x0 + 2, ly, 9, 3, red); px.rect(x0 + w - 11, ly, 9, 3, red); px.rect(x0 + 2, ly + 2, 9, 1, amber); px.rect(x0 + w - 11, ly + 2, 9, 1, amber); break;
    default: px.rect(x0 + 2, ly, 8, 4, red); px.rect(x0 + w - 10, ly, 8, 4, red); px.rect(x0 + 2, ly + 3, 8, 1, amber); px.rect(x0 + w - 10, ly + 3, 8, 1, amber);
  }
  // plate + bumper + exhaust
  px.rect(W / 2 - 4, 21, 8, 3, [235, 235, 210]);
  px.rect(W / 2 - 3, 22, 6, 1, [40, 40, 120]);
  px.rect(x0, 25, w, 2, [35, 35, 45]);
  px.rect(x0 + 6, 27, 3, 1, [150, 150, 160]);
  if (m.cyl >= 6) px.rect(x0 + w - 9, 27, 3, 1, [150, 150, 160]);
  if (p.accent) px.rect(x0 + 1, beltY + 1, w - 2, 1, p.accent);

  // spoilers
  if (R.spoiler === 'lip' || R.spoiler === 'duck') px.rect(x0 + 1, beltY - 1, w - 2, 2, p.dark);
  if (R.spoiler === 'whale') { px.rect(x0 + 2, beltY - 3, w - 4, 3, p.body); px.rect(x0 + 2, beltY - 3, w - 4, 1, p.lite); px.rect(x0 + 6, beltY - 2, w - 12, 1, [20, 20, 28]); }
  if (R.spoiler === 'wing') { px.rect(x0 - 1, roofTop - 1, w + 2, 2, p.body); px.rect(x0 - 1, roofTop - 1, w + 2, 1, p.lite); px.rect(x0 + 7, roofTop + 1, 2, beltY - roofTop - 1, p.dark); px.rect(x0 + w - 9, roofTop + 1, 2, beltY - roofTop - 1, p.dark); }
  px.outline();
  const cv = px.toCanvas(1);
  cache.set(key, cv);
  return cv;
}

// Data-URL helper for <img> tags in React screens
const urlCache = new Map();
export function sideSpriteURL(modelId, colorId) {
  const k = modelId + '|' + colorId;
  if (!urlCache.has(k)) urlCache.set(k, sideSprite(modelId, colorId, 1).toDataURL());
  return urlCache.get(k);
}
