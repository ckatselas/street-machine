// ─────────────────────────────────────────────────────────────
//  Procedural 8-bit car sprites — tuned per model.
//  Side view: 124 × 46 px. Rear view: 64 × 40 px.
//  Rasterised pixel-by-pixel (no anti-aliasing) with a dark outline.
//  Mods (spoilers, kits, hoods, wheels, suspension) draw on top.
//  No badges, logos or decals — just body shapes and details.
// ─────────────────────────────────────────────────────────────
import { MODELS, COLORS, PARTS } from './data.js';

const OUT = [10, 0, 22];
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

const CHROME = [216, 222, 236], CHROME_D = [120, 126, 150], CHROME_L = [255, 255, 255];
const RUBBER = [28, 26, 36], RUBBER_L = [62, 58, 74];
const BLACKTRIM = [30, 30, 40];
const ARCH = [8, 6, 14];
const GLASS = [22, 52, 110], GLASS_L = [70, 190, 255], GLASS_M = [34, 86, 160];
const RED = [255, 36, 72], RED_D = [150, 10, 40], AMBER = [255, 160, 40], LAMP = [255, 246, 190];

class Px {
  constructor(w, h) { this.w = w; this.h = h; this.c = new Array(w * h).fill(null); this.t = new Uint8Array(w * h); }
  in(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
  set(x, y, rgb, tag = 4) { x = Math.round(x); y = Math.round(y); if (!this.in(x, y)) return; this.c[y * this.w + x] = rgb; this.t[y * this.w + x] = tag; }
  get(x, y) { return this.in(x, y) ? this.c[y * this.w + x] : null; }
  tag(x, y) { return this.in(x, y) ? this.t[y * this.w + x] : 0; }
  rect(x, y, w, h, rgb, tag) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, rgb, tag); }
  rectOn(x, y, w, h, rgb, onTag, tag = onTag) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (this.tag(x + i, y + j) === onTag) this.set(x + i, y + j, rgb, tag); }
  poly(pts, rgb, tag = 1) {
    for (let y = 0; y < this.h; y++) {
      const cy = y + 0.5, xs = [];
      for (let i = 0; i < pts.length; i++) {
        const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length];
        if ((y1 <= cy && y2 > cy) || (y2 <= cy && y1 > cy)) xs.push(x1 + ((cy - y1) / (y2 - y1)) * (x2 - x1));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2)
        for (let x = Math.ceil(xs[k] - 0.5); x <= Math.floor(xs[k + 1] - 0.5); x++) this.set(x, y, rgb, tag);
    }
  }
  disc(cx, cy, r, rgb, tag, onlyTag = null) {
    for (let y = Math.floor(-r - 1); y <= r + 1; y++) for (let x = Math.floor(-r - 1); x <= r + 1; x++)
      if (x * x + y * y <= r * r + 0.5 && (onlyTag === null || this.tag(cx + x, cy + y) === onlyTag)) this.set(cx + x, cy + y, rgb, tag);
  }
  outline() {
    const add = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (this.get(x, y)) continue;
      if (this.get(x + 1, y) || this.get(x - 1, y) || this.get(x, y + 1) || this.get(x, y - 1)) add.push([x, y]);
    }
    add.forEach(([x, y]) => this.set(x, y, OUT, 9));
  }
  canvas() {
    const cv = document.createElement('canvas'); cv.width = this.w; cv.height = this.h;
    const ctx = cv.getContext('2d'); const img = ctx.createImageData(this.w, this.h);
    for (let i = 0; i < this.c.length; i++) { const p = this.c[i]; if (!p) continue; img.data[i * 4] = p[0]; img.data[i * 4 + 1] = p[1]; img.data[i * 4 + 2] = p[2]; img.data[i * 4 + 3] = 255; }
    ctx.putImageData(img, 0, 0); return cv;
  }
}

// ─────────────────────────────────────────────────────────────
//  SIDE PROFILES. Local coords: x 0..112 (rear → front), ground y=38,
//  wheel centre y=31, tyre radius 7. body = silhouette polygon.
//  glass = side windows [rear, front]. fx = signature details.
// ─────────────────────────────────────────────────────────────
const P = {
  nova: { // upright notchback, thick C-pillar, vinyl roof, chrome bumpers, dog-dish steelies
    body: [[2, 29], [1, 19], [3, 16], [28, 16], [37, 8], [64, 8], [74, 16], [104, 17], [108, 18], [109, 22], [109, 29]],
    glass: [[[40, 15], [42, 9.5], [52, 9.5], [52, 15]], [[54, 15], [54, 9.5], [63, 9.5], [71, 15.5]]],
    wheels: [20, 90], wheel: 'steel', bumper: 'chrome', lamp: 'round', crease: 20, doors: [53, 77], handle: 56,
    fx: [{ t: 'vinyl', x1: 36, x2: 54 }, { t: 'trim', y: 25 }],
  },
  omni: { // short boxy hot hatch, black bumpers, big glass
    body: [[16, 29], [15, 19], [16, 10], [19, 7], [60, 7], [73, 15], [97, 17], [101, 19], [102, 29]],
    glass: [[[20, 14], [21, 8.5], [38, 8.5], [38, 14]], [[41, 14], [41, 8.5], [59, 8.5], [69, 15]]],
    wheels: [30, 86], wheel: 'slot', bumper: 'black', lamp: 'rect', crease: 20, doors: [40, 71], handle: 43, stockSpoiler: 'lip',
    fx: [{ t: 'rub', y: 23, h: 2 }],
  },
  ae86: { // sharp wedge-nose hatch, pop-ups, two-tone paint
    body: [[12, 29], [11, 20], [12, 12], [16, 8], [58, 8], [71, 15], [100, 19], [104, 21], [104, 29]],
    glass: [[[17, 14], [18, 9.5], [38, 9.5], [38, 14]], [[41, 14], [41, 9.5], [57, 9.5], [67, 15]]],
    wheels: [27, 87], wheel: 'turbine', bumper: 'black', lamp: 'popup', crease: 22, doors: [40, 70], handle: 43, stockSpoiler: 'lip',
    fx: [{ t: 'twotone', y: 23 }],
  },
  rx7: { // low wedge nose, bubble-glass hatch, short tail
    body: [[6, 29], [5, 21], [7, 17], [24, 14], [40, 8], [60, 8], [72, 16], [104, 21], [108, 23], [108, 29]],
    glass: [[[26, 15], [40, 9.5], [50, 9.5], [50, 15.5]], [[52, 15.5], [52, 9.5], [59, 9.5], [69, 16]]],
    wheels: [22, 88], wheel: 'slot', bumper: 'body', lamp: 'popup', crease: 21, doors: [51, 74], handle: 54,
    fx: [{ t: 'rub', y: 24, h: 1 }],
  },
  delorean: { // brushed stainless wedge, steep glasshouse, gull-wing doors, rear louvres, black body ribs
    body: [[2, 29], [1, 20], [3, 14], [36, 13], [46, 7], [64, 7], [76, 15], [104, 20], [110, 22], [110, 29]],
    glass: [[[44, 13], [48, 8.5], [61, 8.5], [61, 13.5]], [[63, 13.5], [63, 8.5], [64.5, 8.5], [71, 14]]],
    wheels: [22, 92], wheel: 'turbine', bumper: 'black', lamp: 'rect', crease: 19, doors: [42, 76], handle: 46, gullwing: true,
    fx: [{ t: 'deckLouvre', x1: 5, x2: 35, y: 14 }, { t: 'rub', y: 22, h: 2 }, { t: 'pillarVent', x: 38, y: 15 }],
  },
  transam: { // long hood, shaker scoop, flares, duck tail, air dam, gold snowflake wheels
    body: [[3, 29], [2, 20], [4, 15], [26, 14], [36, 8], [58, 8], [68, 15], [103, 16], [108, 17], [110, 21], [110, 29]],
    glass: [[[33, 14], [38, 9.5], [46, 9.5], [46, 14]], [[48, 14], [48, 9.5], [57, 9.5], [65, 15]]],
    wheels: [22, 86], wheel: 'snowflake', bumper: 'body', lamp: 'rect', crease: 20, doors: [47, 72], handle: 50, stockSpoiler: 'duck',
    fx: [{ t: 'shaker', x: 80, w: 12 }, { t: 'flares' }, { t: 'dam' }, { t: 'fenderVent', x: 72, y: 19 }],
  },
  monte: { // formal notchback, long hood, nose cone, trunk spoiler
    body: [[2, 29], [1, 19], [3, 16], [28, 16], [38, 8], [62, 8], [72, 16], [104, 17], [108, 18], [110, 21], [109, 29]],
    glass: [[[41, 15], [43, 9.5], [50, 9.5], [50, 15]], [[52, 15], [52, 9.5], [61, 9.5], [69, 15.5]]],
    wheels: [20, 90], wheel: 'rally', bumper: 'body', lamp: 'rect', crease: 20, doors: [51, 76], handle: 54, stockSpoiler: 'duck',
    fx: [{ t: 'stripe', y: 25 }],
  },
  mclarenf1: { // McLaren F1: low smooth mid-engine teardrop, cab-forward glasshouse, roof intake, dihedral door, side intake, 5-spokes
    body: [[2, 29], [1, 22], [3, 17], [22, 14], [34, 12], [44, 7.5], [62, 7.5], [78, 15], [104, 21], [110, 23], [110, 29]],
    glass: [[[38, 12], [45, 8.5], [56, 8.5], [56, 12.5]], [[58, 12.5], [58, 8.5], [62, 8.5], [74, 14]]],
    wheels: [22, 88], wheel: 'star5', bumper: 'body', lamp: 'aero', crease: 20, doors: [34, 78], handle: 38, stockSpoiler: 'lip',
    fx: [{ t: 'roofScoop', x: 47, w: 9 }, { t: 'naca', x: 24, y: 18 }, { t: 'rub', y: 25, h: 1 }],
  },
  gtho: { // XY Falcon GTHO: long early-70s sedan, rounded roof, hip kick, twin bonnet scoops, blacked-out bonnet, side stripe, chrome, steel wheels
    body: [[2, 29], [1, 19], [3, 15], [24, 14], [33, 7.5], [64, 7.5], [74, 14], [104, 15], [108, 16], [110, 20], [110, 29]],
    glass: [[[36, 13.5], [38, 9], [50, 9], [50, 13.5]], [[52, 13.5], [52, 9], [63, 9], [71, 14]]],
    wheels: [21, 89], wheel: 'rally', bumper: 'chrome', lamp: 'round', crease: 19, doors: [33, 51, 76], handle: 54, stockSpoiler: 'duck',
    fx: [{ t: 'hoodBlack', x1: 76, x2: 104 }, { t: 'bulge', x: 82, w: 5 }, { t: 'bulge', x: 92, w: 5 }, { t: 'stripe', y: 21 }, { t: 'dam' }, { t: 'trim', y: 26 }],
  },
  falcon: { // XE Falcon ESP: big square-cut four-door sedan, upright glasshouse, charcoal lower, boot lip, alloys
    body: [[2, 29], [1, 18], [3, 15], [27, 14], [35, 7], [67, 7], [77, 14], [104, 15], [108, 16], [110, 20], [110, 29]],
    glass: [[[37, 13.5], [39, 8.5], [51, 8.5], [51, 13.5]], [[53, 13.5], [53, 8.5], [66, 8.5], [74, 14]]],
    wheels: [21, 89], wheel: 'honeycomb', wheelGold: true, bumper: 'black', lamp: 'rect', crease: 19, doors: [34, 52, 77], handle: 55, stockSpoiler: 'lip',
    fx: [{ t: 'twotone', y: 23, col: [56, 58, 68] }, { t: 'rub', y: 22, h: 1 }, { t: 'dam' }],
  },
  camaro: { // long low nose, huge sloped hatch glass, ground effects, 5-spokes
    body: [[3, 29], [2, 20], [4, 15], [22, 14], [42, 8], [60, 8], [70, 15], [102, 19], [108, 21], [109, 24], [109, 29]],
    glass: [[[26, 14.5], [43, 9.5], [52, 9.5], [52, 15]], [[54, 15], [54, 9.5], [59, 9.5], [67, 15]]],
    wheels: [22, 88], wheel: 'star5', bumper: 'body', lamp: 'rect', crease: 21, doors: [53, 74], handle: 56, stockSpoiler: 'lip',
    fx: [{ t: 'stripe', y: 25 }, { t: 'skirts' }],
  },
  mustang: { // boxy hatch, louvred quarter glass, aero nose, turbine wheels
    body: [[3, 29], [2, 20], [4, 15], [22, 14], [38, 8], [58, 8], [69, 15], [102, 17], [108, 18], [109, 22], [109, 29]],
    glass: [[[30, 14], [39, 9.5], [46, 9.5], [46, 14]], [[48, 14], [48, 9.5], [57, 9.5], [66, 15]]],
    wheels: [22, 88], wheel: 'turbine', bumper: 'body', lamp: 'aero', crease: 20, doors: [47, 72], handle: 50, stockSpoiler: 'lip',
    fx: [{ t: 'glassLouvre', i: 0 }, { t: 'skirts' }, { t: 'rub', y: 23, h: 1 }],
  },
  zx: { // long hood, wedge nose, T-tops, two-tone lower, mesh wheels
    body: [[3, 29], [2, 20], [4, 15], [24, 14], [40, 8], [60, 8], [70, 15], [104, 20], [109, 22], [109, 29]],
    glass: [[[28, 14.5], [41, 9.5], [50, 9.5], [50, 15]], [[52, 15], [52, 9.5], [59, 9.5], [67, 15]]],
    wheels: [22, 88], wheel: 'mesh', bumper: 'body', lamp: 'popup', crease: 21, doors: [51, 73], handle: 54, stockSpoiler: 'lip',
    fx: [{ t: 'twotone', y: 24 }, { t: 'ttop', x1: 46, x2: 58 }],
  },
  vette: { // very long and low, clamshell hood, side gills, glass hatch
    body: [[2, 29], [1, 21], [3, 16], [26, 14], [42, 9], [60, 9], [72, 16], [104, 21], [110, 23], [110, 29]],
    glass: [[[29, 14.5], [43, 10.5], [52, 10.5], [52, 15]], [[54, 15], [54, 10.5], [59, 10.5], [69, 16]]],
    wheels: [22, 88], wheel: 'turbofan', bumper: 'body', lamp: 'popup', crease: 21, doors: [53, 74], handle: 56,
    fx: [{ t: 'gills', x: 77, y: 19 }, { t: 'rub', y: 24, h: 1 }],
  },
  gnx: { // blacked-out formal coupe, fender vents, flares, hood bulge, black mesh wheels
    body: [[2, 29], [1, 19], [3, 16], [28, 16], [38, 8], [62, 8], [72, 16], [104, 17], [108, 18], [109, 22], [109, 29]],
    glass: [[[41, 15], [43, 9.5], [50, 9.5], [50, 15]], [[52, 15], [52, 9.5], [61, 9.5], [69, 15.5]]],
    wheels: [20, 90], wheel: 'mesh', wheelDark: true, bumper: 'black', lamp: 'rect', crease: 20, doors: [51, 76], handle: 54,
    fx: [{ t: 'flares' }, { t: 'fenderVent', x: 76, y: 19 }, { t: 'bulge', x: 84, w: 14 }],
  },
  p930: { // round roof, sloping fastback, raised front fenders, whale tail, wide hips, 5-petal wheels
    body: [[6, 29], [5, 21], [7, 16], [14, 13], [36, 7], [54, 7], [66, 14], [94, 15], [102, 16], [106, 19], [107, 29]],
    glass: [[[22, 13], [36, 8.5], [46, 8.5], [46, 13.5]], [[48, 13.5], [48, 8.5], [54, 8.5], [63, 14]]],
    wheels: [22, 86], wheel: 'fuchs', bumper: 'black', lamp: 'round', crease: 20, doors: [47, 70], handle: 50, stockSpoiler: 'whale',
    fx: [{ t: 'flares', big: true }, { t: 'lampBump', x: 100 }],
  },
  testarossa: { // wide low wedge, long side strakes, high mirror
    body: [[2, 29], [1, 21], [3, 16], [38, 14], [48, 9], [66, 9], [78, 16], [104, 20], [110, 22], [110, 29]],
    glass: [[[46, 14], [50, 10], [60, 10], [60, 14.5]], [[62, 14.5], [62, 10], [65, 10], [74, 16]]],
    wheels: [24, 90], wheel: 'star5', bumper: 'body', lamp: 'popup', crease: 18, doors: [44, 76], handle: 47,
    fx: [{ t: 'strakes', x1: 22, x2: 62, y1: 18, y2: 27, n: 5 }, { t: 'mirrorHigh', x: 70 }],
  },
  countach: { // extreme wedge, steep screen, NACA duct, airbox, trapezoid arches, dial-style wheels
    body: [[2, 29], [1, 20], [3, 14], [26, 13], [34, 11], [44, 6], [60, 6], [86, 16], [106, 20], [111, 22], [111, 29]],
    glass: [[[38, 12], [45, 7.5], [57, 7.5], [57, 12]], [[59, 12], [59, 7.5], [61, 7.5], [76, 13.5]]],
    wheels: [24, 88], wheel: 'phone', bumper: 'body', lamp: 'popup', crease: 19, doors: [36, 80], handle: 40, stockSpoiler: 'wing',
    fx: [{ t: 'naca', x: 38, y: 17 }, { t: 'airbox', x: 24, w: 10 }, { t: 'trapArch' }],
  },
};

function paint(colorId) {
  const c = COLORS[colorId] || COLORS.red;
  const body = hex(c.body), dark = hex(c.dark), lite = hex(c.lite);
  return { body, dark, lite, mid: mix(body, dark, 0.5), deep: mix(dark, [0, 0, 0], 0.35), accent: c.accent ? hex(c.accent) : null, twoTone: c.twoTone, brushed: c.brushed, pearl: c.pearl };
}

const look = (car, k) => PARTS[k].tiers[car.parts?.[k] || 0].look || null;

// ── wheels: tyre + rim pattern by style (polar coordinates) ──
function drawWheel(px, cx, cy, style, dark, gold) {
  const R = 7;
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
    const r = Math.sqrt(x * x + y * y); if (r > R + 0.3) continue;
    const a = Math.atan2(y, x);
    let c;
    if (r > 5.2) c = r > 6.4 ? RUBBER : (y < -1 && x < 0 ? RUBBER_L : RUBBER);
    else {
      const base = gold ? [212, 164, 41] : dark ? [60, 60, 72] : [196, 200, 214];
      const lo = gold ? [140, 100, 20] : dark ? [24, 24, 32] : [96, 100, 120];
      const hi = gold ? [255, 230, 140] : dark ? [110, 110, 130] : [255, 255, 255];
      const spokes = (n, w) => Math.cos(a * n) > w;
      switch (style) {
        case 'steel': c = r < 2.2 ? CHROME : r > 4.4 ? [70, 70, 84] : [44, 44, 56]; if (r < 1) c = CHROME_D; break;
        case 'rally': c = r > 4.4 ? CHROME : r < 1.6 ? CHROME_D : spokes(5, 0.55) && r > 2 ? [30, 30, 40] : [140, 144, 160]; break;
        case 'slot': c = r > 4.5 ? base : r < 1.5 ? lo : spokes(4, 0.7) && r > 2.2 ? [24, 24, 32] : base; break;
        case 'snowflake': c = r > 4.5 ? hi : r < 1.4 ? lo : (spokes(6, 0.2) || (r > 3.2 && spokes(12, 0.6))) ? base : [24, 20, 16]; break;
        case 'turbofan': c = r > 4.6 ? base : r < 1.4 ? lo : Math.sin(a * 10 + r * 0.9) > 0 ? base : lo; break;
        case 'turbine': c = r > 4.6 ? hi : r < 1.5 ? lo : Math.sin(a * 8 + r * 1.4) > 0.2 ? base : [40, 40, 54]; break;
        case 'mesh': c = r > 4.6 ? base : r < 1.3 ? hi : ((x + y + 40) % 2 === 0 || (x - y + 40) % 3 === 0) ? lo : base; break;
        case 'phone': c = r > 4.6 ? base : r < 1.6 ? lo : (r > 2.4 && r < 4 && Math.cos(a * 7) > 0.35) ? [24, 24, 34] : base; break;
        case 'fuchs': c = r > 4.6 ? hi : r < 1.4 ? lo : spokes(5, 0.45) ? hi : [28, 28, 36]; break;
        case 'star5': c = r > 4.6 ? base : r < 1.5 ? lo : spokes(5, 0.6) ? base : [26, 26, 34]; break;
        case 'deepdish': c = r > 3.6 ? (r > 4.6 ? CHROME_L : CHROME) : r < 1.4 ? CHROME_D : spokes(8, 0.5) ? CHROME : [40, 40, 52]; break;
        // honeycomb alloy: staggered rows of small dark cells inside a solid lip
        case 'honeycomb': { // staggered hex cells: every other row shifted half a cell
          const row = y + 40, colx = x + 40;
          const cell = row % 2 === 0 && (Math.floor(row / 2) % 2 === 0 ? colx % 4 === 0 : colx % 4 === 2);
          const wall = row % 2 === 1 && colx % 2 === 1;
          c = r > 4.5 ? hi : r < 1.3 ? lo : cell ? [44, 32, 8] : wall ? lo : base; break;
        }
        case 'race': c = r > 4.6 ? [30, 30, 40] : r < 1.6 ? [255, 47, 208] : spokes(5, 0.75) ? [236, 236, 244] : [20, 20, 28]; break;
        default: c = base;
      }
      if (r <= 5.2 && r > 4.9 && y < 0) c = hi; // rim lip highlight
    }
    px.set(cx + x, cy + y, c, 3);
  }
}

// Pearlescent paint: a pink → lilac → cyan sweep along the car, banded by height, with the odd sparkle
const PEARL_STOPS = [[255, 205, 232], [226, 210, 255], [196, 238, 255], [255, 236, 214]];
function pearlTint(c, fx, y) {
  const t = Math.min(0.999, Math.max(0, fx * 0.85 + ((y % 6) / 6) * 0.15)) * (PEARL_STOPS.length - 1);
  const i = Math.floor(t), tint = mix(PEARL_STOPS[i], PEARL_STOPS[i + 1], t - i);
  const out = mix(c, tint, 0.42);
  return ((Math.round(fx * 997) * 31 + y * 17) % 53 === 0) ? [255, 255, 255] : out;
}

const cache = new Map();
const carKey = (car) => [car.model, car.color, ...['aero', 'kit', 'hood', 'wheels', 'suspension', 'tires', 'exhaust', 'induction'].map((k) => car.parts?.[k] || 0)].join('|');

export function sideSprite(car) {
  const key = 's|' + carKey(car);
  if (cache.has(key)) return cache.get(key);
  const m = MODELS[car.model], d = P[car.model], p = paint(car.color || m.color);
  const px = new Px(124, 46);
  const OX = 6, OY = 5;
  const susp = look(car, 'suspension');
  const drop = susp === 'low' ? 1 : 0;
  const rake = susp === 'rake'; // nose down, tail up
  const bx = (x) => x + OX;
  const by = (y, x = 56) => y + OY + drop + (rake ? Math.round((56 - x) / 40) : 0);
  const tr = (pts) => pts.map(([x, y]) => [bx(x), by(y, x)]);
  const kit = look(car, 'kit');
  const fxs = (t) => d.fx.filter((f) => f.t === t);
  const flares = kit === 'flares' || fxs('flares').length > 0;
  const bigFlare = kit === 'flares' || fxs('flares').some((f) => f.big);
  const fx0 = Math.max(...d.body.map((q) => q[0]));
  const rx0 = Math.min(...d.body.map((q) => q[0]));

  // 1 ─ body silhouette + kit pieces
  px.poly(tr(d.body), p.body, 1);
  if (kit === 'skirts' || fxs('skirts').length) px.rect(bx(d.wheels[0] + 8), by(29), d.wheels[1] - d.wheels[0] - 16, 2, p.body, 1);
  if (kit === 'dam' || kit === 'skirts' || fxs('dam').length) px.poly([[bx(fx0 - 16), by(29, fx0)], [bx(fx0 - 1), by(29, fx0)], [bx(fx0 - 2), by(31, fx0)], [bx(fx0 - 15), by(31, fx0)]], p.body, 1);
  if (flares) for (const wx of d.wheels) { const r = bigFlare ? 10.6 : 9.7; for (let y = -12; y <= 0; y++) for (let x = -12; x <= 12; x++) if (x * x + y * y <= r * r) px.set(bx(wx) + x, by(31, wx) + y, p.body, 1); }

  // 2 ─ shading: light top edge, crease line, darker lower panels
  const crease = d.crease;
  for (let y = 0; y < px.h; y++) for (let x = 0; x < px.w; x++) {
    if (px.tag(x, y) !== 1) continue;
    const ly = y - OY - drop;
    let c = p.body;
    if (px.tag(x, y - 1) !== 1) c = p.lite;
    else if (px.tag(x, y - 2) !== 1) c = mix(p.body, p.lite, 0.45);
    else if (ly === crease) c = p.lite;
    else if (ly === crease + 1) c = p.mid;
    else if (ly >= 27) c = p.dark;
    else if (ly > crease + 1) c = mix(p.body, p.dark, 0.25);
    if (p.brushed && ly > 1 && ly % 2 === 0 && (x * 13 + ly * 7) % 9 < 2) c = mix(c, p.lite, 0.6);
    if (p.pearl) c = pearlTint(c, x / px.w, ly);
    px.set(x, y, c, 1);
  }
  const tt = fxs('twotone')[0];
  if (p.twoTone || tt) {
    const yy = tt ? tt.y : 23;
    for (let y = 0; y < px.h; y++) for (let x = 0; x < px.w; x++) {
      if (px.tag(x, y) !== 1 || y < by(yy, x - OX)) continue;
      px.set(x, y, tt?.col ? (y === by(yy, x - OX) ? tt.col.map((c) => c + 30) : tt.col) : p.twoTone ? (y === by(yy, x - OX) ? [90, 90, 110] : [40, 40, 52]) : p.deep, 1);
    }
  }

  // 3 ─ glass with reflections
  d.glass.forEach((g, gi) => {
    px.poly(tr(g), GLASS, 2);
    for (let y = 0; y < px.h; y++) for (let x = 0; x < px.w; x++) {
      if (px.tag(x, y) !== 2) continue;
      const k = ((x - Math.round(y * 1.2) + gi * 5) % 14 + 14) % 14;
      if (k < 2) px.set(x, y, GLASS_L, 2);
      else if (px.tag(x, y - 1) !== 2) px.set(x, y, GLASS_M, 2);
    }
  });
  fxs('glassLouvre').forEach((f) => { const g = d.glass[f.i]; const xa = Math.min(...g.map((q) => q[0])), xb = Math.max(...g.map((q) => q[0])); for (let x = xa + 1; x < xb; x += 2) for (let y = 8; y < 16; y++) if (px.tag(bx(x), by(y, x)) === 2) px.set(bx(x), by(y, x), BLACKTRIM, 2); });
  const sillY = Math.round(Math.max(...d.glass[1].map((q) => q[1])));
  for (let x = 0; x < px.w; x++) if (px.tag(x, by(sillY, x - OX) + 1) === 1 && px.tag(x, by(sillY, x - OX)) === 2) px.set(x, by(sillY, x - OX) + 1, d.bumper === 'chrome' ? CHROME : BLACKTRIM, 1);

  // 4 ─ signature details
  const topY = (lx) => { for (let y = 0; y < px.h; y++) if (px.tag(bx(lx), y) === 1) return y; return by(16, lx); };
  fxs('vinyl').forEach((f) => { for (let lx = f.x1; lx <= f.x2; lx++) { const y = topY(lx); px.set(bx(lx), y, [70, 48, 36], 1); px.set(bx(lx), y + 1, [48, 32, 24], 1); } });
  fxs('trim').forEach((f) => { for (let x = 0; x < px.w; x++) if (px.tag(x, by(f.y, x - OX)) === 1) px.set(x, by(f.y, x - OX), CHROME, 1); });
  fxs('rub').forEach((f) => { for (let j = 0; j < f.h; j++) for (let x = 0; x < px.w; x++) if (px.tag(x, by(f.y + j, x - OX)) === 1) px.set(x, by(f.y + j, x - OX), j === 0 ? [54, 54, 68] : BLACKTRIM, 1); });
  fxs('stripe').forEach((f) => { const col = p.accent || [255, 255, 255]; for (let x = 0; x < px.w; x++) if (px.tag(x, by(f.y, x - OX)) === 1) px.set(x, by(f.y, x - OX), col, 1); });
  if (p.accent && !fxs('stripe').length) for (let x = 0; x < px.w; x++) if (px.tag(x, by(crease + 2, x - OX)) === 1) px.set(x, by(crease + 2, x - OX), p.accent, 1);
  fxs('deckLouvre').forEach((f) => { for (let lx = f.x1; lx <= f.x2; lx += 2) { const y = topY(lx); px.set(bx(lx), y - 1, BLACKTRIM, 4); px.set(bx(lx), y, BLACKTRIM, 1); } });
  fxs('pillarVent').forEach((f) => { for (let i = 0; i < 3; i++) px.rect(bx(f.x + i * 2), by(f.y, f.x), 1, 3, BLACKTRIM, 1); });
  fxs('strakes').forEach((f) => { const step = (f.y2 - f.y1) / f.n; for (let i = 0; i < f.n; i++) { const y = f.y1 + Math.round(i * step); for (let lx = f.x1 + i; lx <= f.x2; lx++) if (px.tag(bx(lx), by(y, lx)) === 1) { px.set(bx(lx), by(y, lx), BLACKTRIM, 1); if (px.tag(bx(lx), by(y, lx) + 1) === 1) px.set(bx(lx), by(y, lx) + 1, p.lite, 1); } } });
  fxs('gills').forEach((f) => { for (let i = 0; i < 3; i++) px.rect(bx(f.x + i * 3), by(f.y, f.x), 2, 5, BLACKTRIM, 1); });
  fxs('fenderVent').forEach((f) => { for (let i = 0; i < 3; i++) px.rect(bx(f.x), by(f.y + i * 2, f.x), 6, 1, BLACKTRIM, 1); });
  fxs('naca').forEach((f) => px.poly(tr([[f.x, f.y], [f.x + 12, f.y - 2], [f.x + 12, f.y + 1], [f.x, f.y + 2]]), BLACKTRIM, 1));
  fxs('airbox').forEach((f) => { px.poly(tr([[f.x, 13], [f.x + 1, 10], [f.x + f.w, 10], [f.x + f.w + 1, 13]]), p.body, 1); px.rect(bx(f.x + 2), by(11, f.x), f.w - 2, 2, BLACKTRIM, 1); px.rect(bx(f.x + 1), by(10, f.x), f.w, 1, p.lite, 1); });
  fxs('ttop').forEach((f) => { for (let lx = f.x1; lx <= f.x2; lx++) px.set(bx(lx), topY(lx), GLASS_M, 2); });
  fxs('lampBump').forEach((f) => { px.disc(bx(f.x), by(17, f.x), 2.5, p.body, 1); px.set(bx(f.x) - 1, by(16, f.x), p.lite, 1); px.rect(bx(f.x) + 2, by(16, f.x), 1, 3, LAMP, 4); });
  fxs('mirrorHigh').forEach((f) => { px.rect(bx(f.x), by(11, f.x), 3, 2, p.body, 1); px.set(bx(f.x) - 1, by(12, f.x), BLACKTRIM); });

  // hood: mods replace factory shaker / bulge
  const hood = look(car, 'hood');
  const aX = d.glass[1][3][0];
  const hoodX = Math.round((aX + fx0) / 2);
  if (hood === 'cowl') { const y = topY(aX + 5); px.poly([[bx(aX + 3), y + 1], [bx(aX + 3), y - 3], [bx(aX + 18), y + 1]], p.body, 1); px.rect(bx(aX + 3), y - 3, 1, 4, BLACKTRIM, 1); }
  if (hood === 'scoop') { const y = topY(hoodX); px.rect(bx(hoodX - 6), y - 3, 13, 3, [40, 40, 52], 1); px.rect(bx(hoodX - 6), y - 3, 13, 1, [96, 96, 116], 1); px.rect(bx(hoodX + 5), y - 2, 2, 2, [0, 0, 0], 1); }
  if (hood === 'flat') for (let lx = aX + 3; lx < fx0 - 4; lx++) if (lx % 3 === 0) px.set(bx(lx), topY(lx), [70, 70, 86], 1);
  if (!hood) {
    fxs('shaker').forEach((f) => { const y = topY(f.x); px.rect(bx(f.x), y - 4, f.w, 4, [24, 24, 32], 1); px.rect(bx(f.x), y - 4, f.w, 1, [80, 80, 96], 1); px.rect(bx(f.x + f.w - 2), y - 3, 2, 2, [0, 0, 0], 1); });
    fxs('bulge').forEach((f) => { const y = topY(f.x); px.poly([[bx(f.x), y + 1], [bx(f.x + 3), y - 2], [bx(f.x + f.w), y - 2], [bx(f.x + f.w + 2), y + 1]], p.body, 1); });
    fxs('roofScoop').forEach((f) => { const y = topY(f.x + 2); px.poly([[bx(f.x), y + 1], [bx(f.x + 1), y - 3], [bx(f.x + f.w), y - 3], [bx(f.x + f.w + 1), y + 1]], p.body, 1); px.rect(bx(f.x + 1), y - 3, f.w - 1, 1, p.lite, 1); px.rect(bx(f.x + f.w - 1), y - 2, 2, 2, BLACKTRIM, 1); });
    fxs('hoodBlack').forEach((f) => { for (let lx = f.x1; lx <= f.x2; lx++) { const y = topY(lx); px.set(bx(lx), y, [20, 20, 28], 1); px.set(bx(lx), y + 1, [32, 32, 42], 1); } });
  }

  // doors, handle, gull-wing roof seam, mirror
  for (const dx of d.doors) for (let y = by(sillY, dx) + 2; y < by(28, dx); y++) if (px.tag(bx(dx), y) === 1) px.set(bx(dx), y, p.deep, 1);
  if (d.gullwing) for (let lx = d.doors[0] + 2; lx <= d.glass[1][2][0]; lx++) { const y = topY(lx); if (px.tag(bx(lx), y + 1) === 1) px.set(bx(lx), y + 1, p.deep, 1); }
  px.rect(bx(d.handle), by(crease - 1, d.handle), 3, 1, d.bumper === 'chrome' ? CHROME : p.deep, 1);
  if (!fxs('mirrorHigh').length) px.rect(bx(aX - 3), by(sillY, aX) - 2, 3, 2, d.bumper === 'chrome' ? CHROME : BLACKTRIM, 4);

  // 5 ─ bumpers + lights
  const bumpCol = d.bumper === 'chrome' ? CHROME : d.bumper === 'black' ? BLACKTRIM : null;
  if (bumpCol) {
    px.rect(bx(rx0) - 1, by(24, rx0), 6, 3, bumpCol, 4); px.rect(bx(fx0) - 5, by(24, fx0), 6, 3, bumpCol, 4);
    if (d.bumper === 'chrome') { px.rect(bx(rx0) - 1, by(24, rx0), 6, 1, CHROME_L, 4); px.rect(bx(fx0) - 5, by(24, fx0), 6, 1, CHROME_L, 4); }
  }
  px.rect(bx(rx0), by(18, rx0), 2, 4, RED, 4); px.set(bx(rx0) + 1, by(18, rx0), [255, 150, 170], 4);
  px.rect(bx(rx0 + 6), by(22, rx0), 3, 1, RED_D, 4);
  switch (d.lamp) {
    case 'popup': { const y = topY(fx0 - 9); px.rect(bx(fx0 - 12), y, 7, 1, p.deep, 1); px.rect(bx(fx0) - 1, by(22, fx0), 2, 2, AMBER, 4); break; }
    case 'round': px.rect(bx(fx0) - 1, by(19, fx0), 2, 3, LAMP, 4); px.rect(bx(fx0) - 2, by(23, fx0), 2, 1, AMBER, 4); break;
    case 'aero': px.poly(tr([[fx0 - 6, 18], [fx0, 19], [fx0, 21], [fx0 - 7, 20]]), LAMP, 4); px.rect(bx(fx0 - 9), by(20, fx0), 2, 1, AMBER, 4); break;
    default: px.rect(bx(fx0) - 1, by(19, fx0), 2, 3, LAMP, 4); px.rect(bx(fx0 - 7), by(21, fx0), 3, 1, AMBER, 4);
  }

  // flares: a raised lip around each arch so they read as bolted-on bodywork
  if (flares) for (const wx of d.wheels) { const r1 = bigFlare ? 10.6 : 9.7; for (let y = -12; y <= 1; y++) for (let x = -12; x <= 12; x++) { const rr = Math.sqrt(x * x + y * y); if (rr > r1 - 1.2 && rr <= r1 && px.tag(bx(wx) + x, by(31, wx) + y) === 1) px.set(bx(wx) + x, by(31, wx) + y, y < -6 ? p.lite : p.mid, 1); } }

  // 6 ─ wheel arches + wheels (wheels stay on the ground when lowered)
  const wheelStyle = look(car, 'wheels') || d.wheel;
  const trap = fxs('trapArch').length > 0;
  for (const wx of d.wheels) {
    const cx = bx(wx), cy = 31 + OY;
    for (let y = -11; y <= 3; y++) for (let x = -11; x <= 11; x++) {
      const inArch = trap ? (y >= -8 && Math.abs(x) <= 8.5 - Math.max(0, -y - 4) * 0.6) : x * x + y * y <= 8.8 * 8.8;
      if (inArch && px.tag(cx + x, cy + y) === 1) px.set(cx + x, cy + y, ARCH, 5);
    }
    drawWheel(px, cx, cy, wheelStyle, d.wheelDark && !look(car, 'wheels'), (wheelStyle === 'snowflake' || d.wheelGold) && !look(car, 'wheels'));
    if ((car.parts?.tires || 0) >= 3) for (let i = 0; i < 12; i++) { const ang = (i / 12) * Math.PI * 2; if (Math.sin(ang) < -0.3) px.set(cx + Math.cos(ang) * 6, cy + Math.sin(ang) * 6, [230, 230, 240], 3); }
  }

  // 7 ─ spoilers (mod overrides factory)
  if (look(car, 'induction') === 'quantum') {
    const CY = [0, 229, 255], MG = [255, 47, 208];
    fxs('deckLouvre').forEach((f) => { for (let lx = f.x1; lx <= f.x2; lx += 2) px.set(bx(lx), topY(lx), CY, 1); });
    fxs('rub').forEach((f) => { for (let x = 0; x < px.w; x++) if (px.tag(x, by(f.y, x - OX)) === 1 && x % 3 !== 0) px.set(x, by(f.y, x - OX), x % 6 < 3 ? CY : MG, 1); });
    px.rect(bx(rx0) - 1, by(16, rx0), 1, 7, CY, 4);
  }
  const sp = look(car, 'aero') || d.stockSpoiler;
  const deckY = topY(rx0 + 4);
  const T = rx0;
  if (sp === 'lip') px.rect(bx(T), deckY - 1, 8, 1, p.dark, 1);
  if (sp === 'duck') { px.poly([[bx(T - 1), deckY - 2], [bx(T + 10), deckY], [bx(T - 1), deckY + 1]], p.body, 1); px.rect(bx(T - 1), deckY - 2, 2, 1, p.lite, 1); }
  if (sp === 'whale') { px.poly([[bx(T - 4), deckY - 4], [bx(T + 16), deckY - 3], [bx(T + 18), deckY + 1], [bx(T), deckY + 2]], p.body, 1); px.rect(bx(T - 4), deckY - 4, 20, 1, p.lite, 1); px.rect(bx(T - 2), deckY - 2, 14, 1, BLACKTRIM, 1); }
  if (sp === 'wing' || sp === 'bigwing') {
    const h = sp === 'bigwing' ? 9 : 5, w = sp === 'bigwing' ? 20 : 16;
    px.rect(bx(T + 3), deckY - h, 2, h, BLACKTRIM, 4); px.rect(bx(T + w - 6), deckY - h, 2, h, BLACKTRIM, 4);
    px.poly([[bx(T - 3), deckY - h - 2], [bx(T + w), deckY - h - 1], [bx(T + w), deckY - h + 1], [bx(T - 3), deckY - h + 1]], p.body, 1);
    px.rect(bx(T - 3), deckY - h - 2, w + 2, 1, p.lite, 1);
    px.rect(bx(T - 3), deckY - h - 2, 1, 4, p.dark, 1);
  }

  px.outline();
  const cv = px.canvas();
  cache.set(key, cv);
  return cv;
}

// ─────────────────────────────────────────────────────────────
//  REAR VIEW (64 × 40) for the drag strip and the start line
// ─────────────────────────────────────────────────────────────
const REAR = {
  nova: { w: 54, roof: 0.62, low: false, lights: 'square', bumper: 'chrome', glass: 'flat' },
  omni: { w: 48, roof: 0.78, low: false, lights: 'strip', bumper: 'black', glass: 'hatch' },
  ae86: { w: 48, roof: 0.74, low: false, lights: 'band', bumper: 'black', glass: 'hatch' },
  rx7: { w: 50, roof: 0.6, low: true, lights: 'band', bumper: 'body', glass: 'bubble' },
  delorean: { w: 54, roof: 0.56, low: true, lights: 'grille', bumper: 'black', glass: 'louvre' },
  transam: { w: 56, roof: 0.56, low: false, lights: 'blackout', bumper: 'body', glass: 'flat' },
  monte: { w: 56, roof: 0.6, low: false, lights: 'square', bumper: 'body', glass: 'flat' },
  mclarenf1: { w: 58, roof: 0.42, low: true, lights: 'grille', bumper: 'body', glass: 'flat', scoop: true },
  gtho: { w: 56, roof: 0.62, low: false, lights: 'square', bumper: 'chrome', glass: 'flat' },
  falcon: { w: 56, roof: 0.64, low: false, lights: 'fluted', bumper: 'black', glass: 'flat', lower: [56, 58, 68] },
  camaro: { w: 56, roof: 0.56, low: true, lights: 'bar', bumper: 'body', glass: 'hatch' },
  mustang: { w: 54, roof: 0.58, low: false, lights: 'cheese', bumper: 'body', glass: 'hatch' },
  zx: { w: 54, roof: 0.56, low: true, lights: 'bar', bumper: 'body', glass: 'hatch' },
  vette: { w: 56, roof: 0.54, low: true, lights: 'quad', bumper: 'body', glass: 'bubble' },
  gnx: { w: 56, roof: 0.6, low: false, lights: 'bar', bumper: 'black', glass: 'flat' },
  p930: { w: 56, roof: 0.5, low: false, lights: 'bar', bumper: 'black', glass: 'flat', hips: true },
  testarossa: { w: 60, roof: 0.48, low: true, lights: 'grille', bumper: 'body', glass: 'flat' },
  countach: { w: 60, roof: 0.46, low: true, lights: 'square', bumper: 'body', glass: 'louvre' },
};

export function rearSprite(car) {
  const key = 'r|' + carKey(car);
  if (cache.has(key)) return cache.get(key);
  const d = P[car.model], R = REAR[car.model], m = MODELS[car.model], p = paint(car.color || m.color);
  const W = 64, H = 40, px = new Px(W, H);
  const kit = look(car, 'kit');
  const wide = kit === 'flares' || R.hips || d.fx.some((f) => f.t === 'flares');
  const drop = look(car, 'suspension') === 'low' ? 1 : 0;
  const w = R.w + (wide ? 4 : 0), x0 = Math.round((W - w) / 2);
  const roofTop = (R.low ? 11 : 8) + drop, belt = (R.low ? 19 : 18) + drop, bottom = 33 + drop;
  const rw = Math.round(R.w * R.roof), rx = Math.round((W - rw) / 2);
  const tyreW = (car.parts?.tires || 0) >= 2 ? 9 : 7;

  px.rect(x0 + 2, 30, tyreW, 8, RUBBER, 3); px.rect(x0 + w - 2 - tyreW, 30, tyreW, 8, RUBBER, 3);
  px.rect(x0 + 3, 31, 1, 6, RUBBER_L, 3); px.rect(x0 + w - 2 - tyreW + 1, 31, 1, 6, RUBBER_L, 3);
  px.poly([[x0 + 1, belt], [x0 + w - 1, belt], [x0 + w, belt + 3], [x0 + w, bottom], [x0, bottom], [x0, belt + 3]], p.body, 1);
  if (wide) { px.rect(x0 - 1, belt + 5, 4, 8, p.body, 1); px.rect(x0 + w - 3, belt + 5, 4, 8, p.body, 1); }
  px.poly([[rx - 5, belt], [rx, roofTop], [rx + rw, roofTop], [rx + rw + 5, belt]], p.body, 1);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (px.tag(x, y) !== 1) continue;
    let c = p.body;
    if (px.tag(x, y - 1) !== 1) c = p.lite; else if (y >= bottom - 3) c = p.dark; else if (x <= x0 + 1 || x >= x0 + w - 2) c = p.mid;
    if (p.brushed && y % 2 === 0 && (x * 7 + y) % 5 < 2) c = mix(c, p.lite, 0.5);
    if (p.pearl) c = pearlTint(c, x / W, y);
    px.set(x, y, c, 1);
  }
  if (p.twoTone || R.lower) for (let y = belt + 9; y < H; y++) for (let x = 0; x < W; x++) if (px.tag(x, y) === 1) px.set(x, y, R.lower || [40, 40, 52], 1);
  const gy1 = roofTop + 2, gy2 = belt - 1;
  if (R.glass === 'bubble') px.poly([[rx - 2, gy2], [rx + 1, gy1], [rx + rw - 1, gy1], [rx + rw + 2, gy2]], GLASS, 2);
  else px.poly([[rx - 1, gy2], [rx + 2, gy1], [rx + rw - 2, gy1], [rx + rw + 1, gy2]], GLASS, 2);
  for (let y = gy1; y <= gy2; y++) for (let x = 0; x < W; x++) if (px.tag(x, y) === 2 && (x + y) % 11 < 2) px.set(x, y, GLASS_L, 2);
  const quantum = look(car, 'induction') === 'quantum';
  if (R.glass === 'louvre') for (let y = gy1 + 1; y < gy2; y += 2) px.rectOn(rx - 2, y, rw + 4, 1, quantum ? [0, 229, 255] : p.dark, 2, 4);
  if (R.glass === 'hatch') px.rectOn(rx - 3, gy2 + 1, rw + 6, 1, BLACKTRIM, 1);
  px.rectOn(x0 + 6, belt + 2, w - 12, 1, p.deep, 1);

  const ly = belt + 4;
  switch (R.lights) {
    case 'bar': px.rect(x0 + 2, ly, w - 4, 4, RED, 4); px.rect(x0 + 2, ly + 3, w - 4, 1, RED_D, 4); px.rect(W / 2 - 4, ly, 8, 4, BLACKTRIM, 4); break;
    case 'quad': [5, 12, w - 17, w - 10].forEach((o) => { px.disc(x0 + o + 2, ly + 2, 2.5, RED, 4); px.set(x0 + o + 1, ly + 1, [255, 160, 180], 4); }); break;
    case 'grille': px.rect(x0 + 2, ly - 1, w - 4, 6, [24, 24, 32], 4); for (let i = 0; i < 3; i++) px.rect(x0 + 3, ly + i * 2, w - 6, 1, [60, 60, 76], 4); px.rect(x0 + 3, ly, 7, 4, RED, 4); px.rect(x0 + w - 10, ly, 7, 4, RED, 4); break;
    case 'blackout': px.rect(x0 + 2, ly, w - 4, 5, [20, 20, 28], 4); for (let x = x0 + 3; x < x0 + w - 3; x += 2) { px.set(x, ly + 1, RED, 4); px.set(x, ly + 3, RED_D, 4); } break;
    case 'cheese': for (const o of [2, w - 15]) { px.rect(x0 + o, ly, 13, 5, RED, 4); for (let i = 0; i < 5; i++) px.rect(x0 + o + i * 3, ly, 1, 5, RED_D, 4); px.rect(x0 + o, ly + 4, 13, 1, AMBER, 4); } break;
    case 'fluted': px.rect(x0 + 2, ly - 1, w - 4, 6, [30, 30, 40], 4); for (const o of [3, w - 20]) { px.rect(x0 + o, ly, 17, 4, RED, 4); for (let i = 1; i < 17; i += 2) px.rect(x0 + o + i, ly, 1, 4, RED_D, 4); px.rect(x0 + o, ly + 3, 5, 1, AMBER, 4); } break;
    case 'band': px.rect(x0 + 2, ly, w - 4, 3, RED_D, 4); px.rect(x0 + 2, ly, 11, 3, RED, 4); px.rect(x0 + w - 13, ly, 11, 3, RED, 4); px.rect(x0 + 2, ly + 2, 11, 1, AMBER, 4); px.rect(x0 + w - 13, ly + 2, 11, 1, AMBER, 4); break;
    case 'strip': px.rect(x0 + 2, ly, 10, 4, RED, 4); px.rect(x0 + w - 12, ly, 10, 4, RED, 4); px.rect(x0 + 2, ly + 3, 10, 1, AMBER, 4); px.rect(x0 + w - 12, ly + 3, 10, 1, AMBER, 4); break;
    default: px.rect(x0 + 3, ly, 10, 5, RED, 4); px.rect(x0 + w - 13, ly, 10, 5, RED, 4); px.rect(x0 + 3, ly + 4, 10, 1, AMBER, 4); px.rect(x0 + w - 13, ly + 4, 10, 1, AMBER, 4);
  }
  px.rect(W / 2 - 5, bottom - 6, 10, 4, [235, 235, 210], 4); px.rect(W / 2 - 4, bottom - 5, 8, 1, [40, 40, 130], 4); px.rect(W / 2 - 3, bottom - 3, 6, 1, [40, 40, 130], 4);
  const bc = R.bumper === 'chrome' ? CHROME : R.bumper === 'black' ? BLACKTRIM : p.dark;
  px.rect(x0, bottom - 1, w, 2, bc, 4); if (R.bumper === 'chrome') px.rect(x0, bottom - 1, w, 1, CHROME_L, 4);
  const pipes = (car.parts?.exhaust || 0) >= 1 || m.cyl >= 8 ? 2 : 1;
  px.rect(x0 + 9, bottom + 1, 3, 2, [160, 160, 176], 4); px.set(x0 + 10, bottom + 1, [40, 40, 40], 4);
  if (pipes === 2) { px.rect(x0 + w - 12, bottom + 1, 3, 2, [160, 160, 176], 4); px.set(x0 + w - 11, bottom + 1, [40, 40, 40], 4); }
  if (kit === 'skirts' || kit === 'dam') px.rect(x0 + 1, bottom + 1, w - 2, 1, p.dark, 1);
  if (p.accent) px.rectOn(x0 + 1, belt + 1, w - 2, 1, p.accent, 1);
  if (R.scoop) { px.rect(W / 2 - 4, roofTop - 3, 8, 3, p.body, 1); px.rect(W / 2 - 4, roofTop - 3, 8, 1, p.lite, 1); px.rect(W / 2 - 3, roofTop - 2, 6, 1, BLACKTRIM, 1); }

  if (quantum) { px.rect(x0 + 4, belt + 1, w - 8, 2, [0, 229, 255], 4); px.rect(x0 + 4, belt + 1, w - 8, 1, [200, 255, 255], 4); px.rect(x0 + 6, belt + 3, w - 12, 1, [255, 47, 208], 4); }
  const sp = look(car, 'aero') || d.stockSpoiler;
  if (sp === 'lip') px.rect(x0 + 3, belt - 1, w - 6, 2, p.dark, 1);
  if (sp === 'duck') { px.rect(x0 + 2, belt - 2, w - 4, 3, p.body, 1); px.rect(x0 + 2, belt - 2, w - 4, 1, p.lite, 1); }
  if (sp === 'whale') { px.rect(x0 + 4, belt - 5, w - 8, 4, p.body, 1); px.rect(x0 + 4, belt - 5, w - 8, 1, p.lite, 1); px.rect(x0 + 8, belt - 3, w - 16, 1, BLACKTRIM, 1); }
  if (sp === 'wing' || sp === 'bigwing') {
    const top = sp === 'bigwing' ? roofTop - 4 : roofTop;
    px.rect(x0 + 8, top + 2, 2, belt - top - 2, BLACKTRIM, 4); px.rect(x0 + w - 10, top + 2, 2, belt - top - 2, BLACKTRIM, 4);
    px.rect(x0 - 2, top, w + 4, 3, p.body, 1); px.rect(x0 - 2, top, w + 4, 1, p.lite, 1);
    px.rect(x0 - 2, top - 1, 2, 5, p.dark, 1); px.rect(x0 + w, top - 1, 2, 5, p.dark, 1);
  }
  px.outline();
  const cv = px.canvas();
  cache.set(key, cv);
  return cv;
}

const urlCache = new Map();
export function sideSpriteURL(car) {
  const k = carKey(car);
  if (!urlCache.has(k)) urlCache.set(k, sideSprite(car).toDataURL());
  return urlCache.get(k);
}
export const SIDE_W = 124, SIDE_H = 46, REAR_W = 64, REAR_H = 40;
