// ─────────────────────────────────────────────────────────────
//  Road-race track: a list of straights and corners, baked into
//  1-metre arrays (curvature, heading, position) for the renderer
//  and the cornering physics.
// ─────────────────────────────────────────────────────────────

export const ROAD_LEN = 2400;   // metres (~1.5 miles)
export const K_SCALE = 0.012;   // curvature 1.0 → 83 m radius

// Seeded RNG so a track can be replayed / described
function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

export function makeTrack(seed = Math.floor(Math.random() * 1e9), length = ROAD_LEN) {
  const r = rng(seed);
  const segs = [{ len: 160, c: 0 }];
  let used = 160, dir = r() < 0.5 ? -1 : 1;
  while (used < length - 220) {
    const straight = 60 + Math.floor(r() * 160);
    const cLen = 90 + Math.floor(r() * 160);
    const sharp = 0.3 + r() * 0.75;
    if (r() < 0.65) dir = -dir; // mostly alternate, sometimes a double-same-way
    segs.push({ len: straight, c: 0 }, { len: cLen, c: dir * sharp });
    used += straight + cLen;
  }
  segs.push({ len: length - used + 300, c: 0 }); // finish straight + run-off

  const n = length + 320;
  const k = new Float32Array(n), th = new Float32Array(n), X = new Float32Array(n), Y = new Float32Array(n);
  // raw curvature per metre, then smooth so corners ease in and out
  const raw = new Float32Array(n);
  let s = 0;
  for (const g of segs) for (let i = 0; i < g.len && s < n; i++, s++) raw[s] = g.c;
  const ease = 24;
  for (let i = 0; i < n; i++) {
    let sum = 0, cnt = 0;
    for (let j = -ease; j <= ease; j++) { const q = i + j; if (q >= 0 && q < n) { sum += raw[q]; cnt++; } }
    k[i] = (sum / cnt) * K_SCALE;
  }
  for (let i = 1; i < n; i++) {
    th[i] = th[i - 1] + k[i - 1];
    X[i] = X[i - 1] + Math.sin(th[i - 1]);
    Y[i] = Y[i - 1] + Math.cos(th[i - 1]);
  }
  const at = (arr, sPos) => { const i = Math.max(0, Math.min(n - 2, sPos)); const i0 = Math.floor(i), f = i - i0; return arr[i0] + (arr[i0 + 1] - arr[i0]) * f; };

  return {
    seed, length, n,
    curv: (sPos) => at(k, sPos),
    heading: (sPos) => at(th, sPos),
    // lateral offset of the road centre at distance z ahead, in the camera's frame at s0
    rel(s0, z) {
      const t0 = at(th, s0), x0 = at(X, s0), y0 = at(Y, s0);
      const x1 = at(X, s0 + z), y1 = at(Y, s0 + z);
      return (x1 - x0) * Math.cos(t0) - (y1 - y0) * Math.sin(t0);
    },
    // sharpest curvature (signed) in the window ahead
    maxAhead(sPos, dist) {
      let best = 0;
      for (let d = 0; d < dist; d += 4) { const c = at(k, sPos + d); if (Math.abs(c) > Math.abs(best)) best = c; }
      return best;
    },
    corners: segs.reduce((acc, g, i) => { const start = segs.slice(0, i).reduce((a, b) => a + b.len, 0); if (g.c) acc.push({ s: start, c: g.c, len: g.len }); return acc; }, []),
  };
}

// Highest speed (m/s) a car can hold through curvature k with a given grip
export function cornerSpeed(k, grip, cl = 0, kg = 1400) {
  const ak = Math.abs(k);
  if (ak < 1e-5) return 999;
  // mu*(m*g + 0.5*rho*cl*v^2) = m*v^2*k  →  v^2 = mu*g / (k - mu*0.6*cl/m)
  const mu = grip * 1.05;
  const den = ak - (mu * 0.6 * cl) / kg;
  return den <= 0 ? 999 : Math.sqrt((mu * 9.81) / den);
}
