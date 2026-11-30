// ─────────────────────────────────────────────────────────────
//  Animated pixel-art backdrops for each screen (240 × 150).
//  draw(g, t, data) is called ~15 times a second.
// ─────────────────────────────────────────────────────────────
import { sideSprite, rearSprite } from './sprites.js';

export const SW = 240, SH = 150;
const F = '"Press Start 2P", monospace';

const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, w | 0, h | 0); };
const hash = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
function text(g, s, x, y, size, col, glow, align = 'center') {
  g.font = `${size}px ${F}`; g.textAlign = align; g.textBaseline = 'top';
  if (glow) { g.fillStyle = glow; g.fillText(s, x + 1, y + 1); }
  g.fillStyle = col; g.fillText(s, x, y);
}
function neon(g, s, x, y, size, col, t, seed = 0) {
  const on = !(hash(Math.floor(t * 6) + seed) < 0.06); // occasional flicker
  g.font = `${size}px ${F}`;
  const w = g.measureText(s).width;
  g.globalAlpha = on ? 0.22 : 0.06; R(g, col, x - w / 2 - 3, y - 2, w + 6, size + 4); g.globalAlpha = 1;
  text(g, s, x, y, size, on ? col : '#3a2a5a', '#0a0016');
}
function sky(g, bands, h) { const bh = h / bands.length; bands.forEach((c, i) => R(g, c, 0, Math.floor(i * bh), SW, Math.ceil(bh) + 1)); }
function stars(g, t, h, n = 30) { for (let i = 0; i < n; i++) { const tw = hash(i + Math.floor(t * 2) * 0.01) > 0.15 || (Math.floor(t * 3 + i) % 7) ? 1 : 0; if (!tw) continue; R(g, i % 5 ? '#ffffff' : '#ff9bf0', hash(i) * SW, hash(i + 50) * h, 1, 1); } }
function car(g, c, x, groundY, s = 1) { if (!c) return; const sp = sideSprite(c); g.drawImage(sp, Math.round(x), Math.round(groundY - 43 * s), Math.round(sp.width * s), Math.round(sp.height * s)); }
function shadow(g, x, y, w) { g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(x, y, w, 3); g.fillRect(x + 4, y + 3, w - 8, 1); }
function lamp(g, x, y, h, t, col = '#fff36b') {
  R(g, '#2a2440', x, y - h, 2, h); R(g, '#2a2440', x - 6, y - h, 8, 2); R(g, col, x - 7, y - h + 2, 6, 2);
  g.globalAlpha = 0.12 + 0.03 * Math.sin(t * 3); g.fillStyle = col;
  g.beginPath(); g.moveTo(x - 7, y - h + 4); g.lineTo(x - 1, y - h + 4); g.lineTo(x + 14, y); g.lineTo(x - 22, y); g.fill(); g.globalAlpha = 1;
}

// ── MAIN STREET ───────────────────────────────────────────────
function street(g, t, d) {
  sky(g, ['#0b0020', '#140033', '#1f0047', '#2d0a5c', '#43106e'], 60);
  stars(g, t, 40);
  g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(205, 15, 6, 0, Math.PI * 2); g.fill(); g.fillStyle = '#140033'; g.beginPath(); g.arc(208, 13, 5, 0, Math.PI * 2); g.fill(); // crescent moon
  // far skyline
  for (let i = 0; i < 14; i++) { const x = i * 18 - 4, h = 18 + hash(i) * 26; R(g, '#1a0838', x, 60 - h, 16, h + 2); for (let w = 0; w < 4; w++) if (hash(i * 9 + w + Math.floor(t / 3)) > 0.6) R(g, '#5a3a8a', x + 3 + (w % 2) * 7, 64 - h + 4 + Math.floor(w / 2) * 6, 2, 2); }
  // storefront block
  const shops = [
    { x: 0, w: 78, wall: '#2b1640', sign: 'VIDEO', col: '#00e5ff', aw: '#00a0c0' },
    { x: 80, w: 80, wall: '#311a1a', sign: 'RAD PARTS', col: '#fff36b', aw: '#c08a00' },
    { x: 162, w: 78, wall: '#24123c', sign: 'ARCADE', col: '#ff2fd0', aw: '#a0107e' },
  ];
  shops.forEach((s, i) => {
    R(g, s.wall, s.x, 52, s.w, 60);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) { const lit = hash(i * 31 + r * 7 + c + Math.floor(t / 4)) > 0.45; R(g, lit ? '#ffd97a' : '#160a26', s.x + 6 + c * 18, 56 + r * 12, 10, 8); if (lit) R(g, '#ffefb8', s.x + 6 + c * 18, 56 + r * 12, 10, 1); }
    neon(g, s.sign, s.x + s.w / 2, 82, 8, s.col, t, i * 13);
    for (let k = 0; k < s.w; k += 8) R(g, k % 16 ? s.aw : '#ffffff', s.x + k, 92, 8, 4);
    R(g, '#0d0618', s.x + 6, 97, s.w - 12, 15);
    g.globalAlpha = 0.35; R(g, s.col, s.x + 6, 97, s.w - 12, 15); g.globalAlpha = 1;
    R(g, '#ffffff', s.x + 8, 99, 1, 10);
  });
  // arcade cabinet glow in window
  if (Math.floor(t * 4) % 2) R(g, '#3dff6e', 186, 101, 6, 4);
  // sidewalk + road
  R(g, '#3a3150', 0, 112, SW, 6); R(g, '#4a4066', 0, 112, SW, 1); R(g, '#c8c0e0', 0, 117, SW, 1);
  R(g, '#1f1a30', 0, 118, SW, 32);
  for (let x = (-(t * 0) % 24); x < SW; x += 24) R(g, '#fff36b', x, 146, 12, 1);
  lamp(g, 78, 118, 52, t); lamp(g, 160, 118, 52, t);
  if (d.car) { shadow(g, 62, 140, 118); car(g, d.car, 58, 141); }
  else text(g, 'NO WHEELS!', 120, 128, 8, '#ff2050');
}

// ── GARAGE ────────────────────────────────────────────────────
function garage(g, t, d) {
  // brick wall
  R(g, '#3a1620', 0, 0, SW, 112);
  for (let y = 0; y < 112; y += 6) for (let x = (y / 6) % 2 ? -6 : 0; x < SW; x += 12) { R(g, '#4a1e2a', x + 1, y + 1, 10, 4); R(g, '#5a2634', x + 1, y + 1, 10, 1); }
  // fluorescent light
  const flick = hash(Math.floor(t * 8)) < 0.05 ? 0.4 : 1;
  R(g, '#20202a', 70, 2, 100, 4); R(g, flick > 0.5 ? '#f4fbff' : '#8a9aa8', 72, 6, 96, 2);
  g.globalAlpha = 0.1 * flick; g.fillStyle = '#e8f6ff'; g.beginPath(); g.moveTo(72, 8); g.lineTo(168, 8); g.lineTo(220, 112); g.lineTo(20, 112); g.fill(); g.globalAlpha = 1;
  // pegboard with tools
  R(g, '#6b5034', 10, 22, 62, 40); for (let y = 25; y < 60; y += 4) for (let x = 13; x < 70; x += 4) R(g, '#4a3420', x, y, 1, 1);
  R(g, '#c0c4d0', 16, 28, 3, 18); R(g, '#c0c4d0', 14, 26, 7, 3); // wrench
  R(g, '#c0c4d0', 26, 30, 2, 16); R(g, '#ff2050', 25, 42, 4, 8); // screwdriver
  R(g, '#8a6a48', 36, 32, 2, 16); R(g, '#7a7a8a', 32, 29, 10, 4); // hammer
  R(g, '#c0c4d0', 48, 28, 2, 12); R(g, '#c0c4d0', 54, 28, 2, 12); R(g, '#c0c4d0', 49, 38, 6, 2); // pliers
  R(g, '#3dff6e', 62, 28, 6, 20); R(g, '#1a8a3a', 62, 44, 6, 4); // grease gun
  // poster (synthwave sunset)
  R(g, '#0a0016', 178, 18, 44, 34); R(g, '#2d0a5c', 180, 20, 40, 18); R(g, '#ff8a3a', 192, 28, 16, 8); R(g, '#ffc23a', 194, 26, 12, 4); R(g, '#ff2fd0', 180, 38, 40, 12);
  for (let k = 0; k < 40; k += 6) R(g, '#7a1f8f', 180 + k, 38, 1, 12);
  text(g, 'RACE', 200, 42, 5, '#ffffff');
  // shelf with cans
  R(g, '#2a2034', 92, 30, 70, 3);
  ['#ff2050', '#fff36b', '#00e5ff', '#3dff6e', '#ff2fd0', '#ff8a3a', '#ffffff'].forEach((c, i) => { R(g, c, 96 + i * 9, 21, 6, 9); R(g, '#000000', 96 + i * 9, 24, 6, 2); });
  // tool chest
  R(g, '#c8102e', 2, 74, 34, 38); for (let i = 0; i < 5; i++) { R(g, '#8a0a20', 4, 77 + i * 7, 30, 5); R(g, '#d8dce8', 15, 79 + i * 7, 8, 1); }
  R(g, '#20202a', 4, 110, 6, 4); R(g, '#20202a', 28, 110, 6, 4);
  // roller door on the right, half open to the night
  R(g, '#0b0020', 200, 60, 40, 52); stars(g, t, 0, 0);
  for (let i = 0; i < 6; i++) R(g, '#ffffff', 202 + hash(i) * 36, 62 + hash(i + 9) * 14, 1, 1);
  for (let y = 60; y < 84; y += 3) { R(g, '#6a6a80', 198, y, 42, 2); R(g, '#4a4a60', 198, y + 2, 42, 1); }
  R(g, '#20202a', 198, 58, 42, 2);
  // floor
  R(g, '#4a4458', 0, 112, SW, 38); R(g, '#5a546a', 0, 112, SW, 1);
  for (let x = 0; x < SW; x += 40) R(g, '#3e3850', x, 112, 1, 38);
  g.fillStyle = 'rgba(10,6,20,0.6)'; g.beginPath(); g.ellipse(150, 138, 16, 3, 0, 0, Math.PI * 2); g.fill();
  R(g, '#2a2440', 210, 128, 14, 8); R(g, '#ff2050', 212, 124, 10, 4); // jack
  if (d.car) { shadow(g, 62, 140, 118); car(g, d.car, 58, 141); }
}

// ── RAD PARTS (shop + lift) ───────────────────────────────────
function shop(g, t, d) {
  R(g, '#10303a', 0, 0, SW, 112);
  for (let x = 0; x < SW; x += 16) R(g, '#0c2830', x, 0, 1, 112);
  neon(g, 'RAD PARTS', 120, 6, 10, '#ff2fd0', t, 7);
  // shelving left & right
  const shelf = (x0, w) => {
    for (let s = 0; s < 3; s++) {
      const y = 28 + s * 22; R(g, '#3a3a4a', x0, y + 16, w, 2);
      for (let b = 0; b < w - 6; b += 11) { const c = ['#ff2050', '#fff36b', '#00e5ff', '#ff8a3a', '#3dff6e', '#ffffff'][Math.floor(hash(x0 + s * 7 + b) * 6)]; const h = 8 + Math.floor(hash(b + s + x0) * 7); R(g, c, x0 + 2 + b, y + 16 - h, 9, h); R(g, 'rgba(0,0,0,0.25)', x0 + 2 + b, y + 16 - h + 3, 9, 2); }
    }
  };
  shelf(2, 52); shelf(186, 52);
  // hanging exhaust pipes
  for (let i = 0; i < 3; i++) { R(g, '#b8bcc8', 66 + i * 10, 24, 2, 18); R(g, '#d8dce8', 64 + i * 10, 42, 6, 3); }
  // tyre stack
  for (let i = 0; i < 4; i++) { R(g, '#1c1a24', 4, 90 + i * 6 - 12, 26, 6); R(g, '#3a3648', 6, 91 + i * 6 - 12, 22, 1); }
  // counter + register
  R(g, '#5a3a24', 196, 92, 44, 20); R(g, '#7a5034', 196, 92, 44, 2);
  R(g, '#2a2a34', 210, 82, 18, 10); R(g, '#3dff6e', 213, 84, 12, 3); text(g, '$', 219, 84, 4, '#0a0016');
  // floor
  R(g, '#2a2a36', 0, 112, SW, 38); for (let y = 112; y < 150; y += 8) for (let x = (y / 8) % 2 ? 8 : 0; x < SW; x += 16) R(g, '#22222e', x, y, 8, 8);
  // lift
  const up = 6 + Math.round(Math.sin(t * 0.8) * 1);
  R(g, '#fff36b', 52, 70, 6, 72); R(g, '#fff36b', 182, 70, 6, 72); R(g, '#0a0016', 52, 74, 6, 2); R(g, '#0a0016', 182, 74, 6, 2);
  if (d.car) { shadow(g, 62, 140, 118); car(g, d.car, 58, 141 - up); R(g, '#c0a020', 58, 141 - up, 22, 2); R(g, '#c0a020', 160, 141 - up, 22, 2); }
  // welding sparks
  if (Math.floor(t * 2) % 5 === 0) for (let i = 0; i < 8; i++) R(g, i % 2 ? '#fff36b' : '#ffffff', 186 + hash(i + t) * 10, 132 - hash(i * 3 + t) * 14, 1, 1);
}

// ── PAINT BOOTH ───────────────────────────────────────────────
function paint(g, t, d) {
  R(g, '#d8d4e4', 0, 0, SW, 112); R(g, '#c4c0d4', 0, 0, SW, 14);
  for (let x = 10; x < SW; x += 58) { R(g, '#ffffff', x, 2, 44, 8); R(g, '#eef6ff', x + 2, 4, 40, 4); }
  // fans
  [24, 216].forEach((cx, i) => { R(g, '#8a86a0', cx - 14, 30, 28, 28); R(g, '#3a3650', cx - 12, 32, 24, 24); const a = t * 8 + i; for (let k = 0; k < 4; k++) { const ang = a + (k * Math.PI) / 2; g.fillStyle = '#b8b4cc'; g.fillRect(cx + Math.cos(ang) * 6 - 2, 44 + Math.sin(ang) * 6 - 2, 4, 4); } R(g, '#ff2fd0', cx - 1, 43, 3, 3); });
  text(g, 'PAINT BOOTH', 120, 22, 6, '#6a6688');
  R(g, '#a8a4bc', 0, 112, SW, 38); for (let x = 0; x < SW; x += 4) R(g, '#8a86a0', x, 112, 1, 38);
  // overspray mist in the car's colour
  const col = d.paint || '#ff2fd0';
  for (let i = 0; i < 40; i++) { const x = (hash(i) * 260 + t * 12 * (0.5 + hash(i + 3))) % 260 - 10; const y = 50 + hash(i + 7) * 70 + Math.sin(t + i) * 3; g.globalAlpha = 0.25; R(g, col, x, y, 2, 2); }
  g.globalAlpha = 1;
  if (d.car) { shadow(g, 62, 140, 118); car(g, d.car, 58, 141); }
}

// ── USED CAR LOT (classifieds) ────────────────────────────────
function lot(g, t, d) {
  sky(g, ['#1a0636', '#3a0e5a', '#6a1a74', '#a3227f', '#ec3a6c', '#ff7a4a', '#ffb050'], 96);
  stars(g, t, 30, 14);
  R(g, '#ffd060', 30, 70, 30, 26); R(g, '#ffe8a0', 34, 72, 22, 6); // setting sun
  // office trailer
  R(g, '#e8e0c8', 178, 62, 58, 34); R(g, '#b8a888', 178, 62, 58, 3); R(g, '#3a2a5a', 186, 72, 14, 10); R(g, '#ffd97a', 208, 72, 20, 10); R(g, '#7a5a3a', 204, 76, 0, 0);
  // sign on a pole with chasing bulbs
  R(g, '#3a3150', 120, 18, 3, 78); R(g, '#0a0016', 80, 10, 82, 22); R(g, '#ff2050', 82, 12, 78, 18);
  text(g, 'USED CARS', 121, 15, 7, '#ffffff', '#8a0010');
  text(g, 'NO REFUNDS', 121, 24, 4, '#fff36b');
  for (let i = 0; i < 20; i++) { const on = (i + Math.floor(t * 8)) % 4 === 0; R(g, on ? '#fff36b' : '#6a5a20', 80 + i * 4.1, 8, 2, 2); R(g, on ? '#fff36b' : '#6a5a20', 80 + i * 4.1, 32, 2, 2); }
  // pennant string
  for (let x = 0; x < SW; x += 8) { const y = 40 + Math.sin(x / 40) * 6; const wave = Math.sin(t * 4 + x) * 1; g.fillStyle = ['#ff2050', '#fff36b', '#00e5ff', '#3dff6e'][(x / 8) % 4]; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6, y); g.lineTo(x + 3, y + 6 + wave); g.fill(); }
  // tarmac
  R(g, '#2a2438', 0, 96, SW, 54); for (let x = 0; x < SW; x += 80) R(g, '#ffffff', x + 78, 104, 1, 46);
  (d.cars || []).slice(0, 3).forEach((c, i) => { shadow(g, 4 + i * 80, 135, 62); car(g, c, 1 + i * 80, 136, 0.63); });
  // price tags flutter
  (d.cars || []).slice(0, 3).forEach((c, i) => { R(g, '#fff36b', 30 + i * 80, 108 + Math.sin(t * 3 + i), 10, 6); });
}

// ── NEON DINER ────────────────────────────────────────────────
function diner(g, t, d) {
  sky(g, ['#0b0020', '#140033', '#1f0047', '#2d0a5c'], 60);
  stars(g, t, 36, 24);
  // diner body: stainless with rounded roof
  R(g, '#9aa0b8', 40, 40, 160, 46); R(g, '#c8ccdc', 40, 40, 160, 3);
  for (let y = 44; y < 86; y += 3) R(g, '#868ca6', 40, y, 160, 1);
  R(g, '#d8dce8', 36, 36, 168, 5); R(g, '#7a8098', 36, 41, 168, 1);
  // window strip with diners inside
  R(g, '#2a1a10', 46, 50, 148, 18);
  R(g, '#ffd97a', 47, 51, 146, 16);
  for (let i = 0; i < 7; i++) { const x = 52 + i * 21 + Math.sin(t * 0.7 + i) * 1; R(g, '#3a2a40', x, 58, 7, 9); R(g, '#3a2a40', x + 1, 54, 5, 5); }
  for (let x = 47; x < 193; x += 21) R(g, '#c8ccdc', x, 51, 1, 16);
  R(g, '#ff2fd0', 40, 70, 160, 3); R(g, '#00e5ff', 40, 74, 160, 1);
  // door
  R(g, '#3a2a5a', 112, 72, 16, 14); R(g, '#ffd97a', 115, 74, 10, 6);
  // rooftop neon sign + arrow
  R(g, '#2a2440', 76, 30, 2, 8); R(g, '#2a2440', 162, 30, 2, 8);
  R(g, '#0a0016', 66, 12, 108, 20);
  neon(g, 'NEON DINER', 120, 16, 8, '#ff2fd0', t, 3);
  for (let i = 0; i < 12; i++) { const on = (i + Math.floor(t * 10)) % 3 === 0; R(g, on ? '#fff36b' : '#5a4a10', 68 + i * 9, 29, 3, 2); }
  neon(g, 'EAT RACE REPEAT', 120, 89, 6, '#00e5ff', t, 9);
  // lot
  R(g, '#1f1a30', 0, 98, SW, 52); R(g, '#3a3150', 0, 98, SW, 2);
  lamp(g, 14, 100, 60, t, '#ff9bf0'); lamp(g, 236, 100, 60, t, '#ff9bf0');
  // cars parked side by side, noses to the diner — we see their tails
  const cars = (d.cars || []).slice(0, 4);
  const n = Math.max(cars.length, 1), bay = Math.min(60, SW / n), x0 = (SW - bay * n) / 2;
  for (let i = 0; i <= n; i++) R(g, '#fff36b', x0 + i * bay, 104, 1, 42);
  R(g, '#fff36b', x0, 104, bay * n, 1); // curb stop line
  cars.forEach((c, i) => {
    const sp = rearSprite(c), s = 0.9, w = 64 * s, h = 40 * s;
    const x = Math.round(x0 + i * bay + (bay - w) / 2), y = 144 - Math.round(h);
    g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(x + 3, 142, w - 6, 3);
    g.drawImage(sp, x, y, Math.round(w), Math.round(h));
    // idling exhaust wisps
    const k = (t * 1.5 + i * 0.37) % 1; g.globalAlpha = 0.35 * (1 - k); R(g, '#d8d0f0', x + 10 - k * 4, 140 - k * 10, 2 + k * 4, 2 + k * 4); g.globalAlpha = 1;
  });
}

// ── START LINE (challenge) ────────────────────────────────────
function startline(g, t, d) {
  sky(g, ['#0b0020', '#1f0047', '#43106e', '#7d1c80', '#c92b78', '#ff5a5f'], 70);
  stars(g, t, 30, 20);
  R(g, '#ffc23a', 100, 52, 40, 18); for (let y = 58; y < 70; y += 3) R(g, '#c92b78', 100, y, 40, 1);
  R(g, '#12002a', 0, 66, SW, 6);
  // crowd
  for (let i = 0; i < 26; i++) { const x = i < 13 ? i * 6 : SW - (i - 12) * 6, bob = Math.round(Math.sin(t * 6 + i) * 1); R(g, '#1a0836', x, 74 + bob, 5, 12); R(g, '#1a0836', x + 1, 70 + bob, 3, 4); if (i % 5 === 0) R(g, '#fff36b', x + 1, 72 + bob, 1, 1); }
  // road in perspective
  R(g, '#170431', 0, 72, SW, 78);
  g.fillStyle = '#26213a'; g.beginPath(); g.moveTo(110, 72); g.lineTo(130, 72); g.lineTo(236, 150); g.lineTo(4, 150); g.fill();
  g.fillStyle = '#ff2fd0'; g.beginPath(); g.moveTo(109, 72); g.lineTo(111, 72); g.lineTo(6, 150); g.lineTo(2, 150); g.fill();
  g.beginPath(); g.moveTo(129, 72); g.lineTo(131, 72); g.lineTo(238, 150); g.lineTo(234, 150); g.fill();
  for (let i = 0; i < 6; i++) { const y = 74 + i * i * 2.4; R(g, '#fff36b', 119, y, 2, 1 + i); }
  for (let x = 0; x < SW; x += 8) R(g, x % 16 ? '#ffffff' : '#111111', x, 142, 8, 3);
  // christmas tree
  R(g, '#0a0016', 115, 40, 10, 32); R(g, '#3a3150', 119, 72, 2, 6);
  const ph = Math.floor(t * 1.5) % 5;
  for (let i = 0; i < 4; i++) { const on = i === 3 ? ph === 4 : ph > i && ph < 4; R(g, i === 3 ? (on ? '#3dff6e' : '#0d3a1a') : on ? '#ffb020' : '#3a2a08', 117, 42 + i * 7, 6, 5); }
  // flagger (simple silhouette, arms up)
  const arms = Math.floor(t * 2) % 2;
  R(g, '#0a0016', 118, 96, 4, 10); R(g, '#0a0016', 118, 92, 4, 4); R(g, '#0a0016', 117, 106, 2, 6); R(g, '#0a0016', 121, 106, 2, 6);
  R(g, '#0a0016', 114, arms ? 88 : 92, 3, 6); R(g, '#0a0016', 123, arms ? 88 : 92, 3, 6);
  R(g, '#ff2050', 112, arms ? 84 : 88, 4, 4); R(g, '#00e5ff', 124, arms ? 84 : 88, 4, 4);
  // cars from behind
  const rv = (c, x) => { if (!c) return; const sp = rearSprite(c); g.drawImage(sp, x, 104, 64 * 1.15, 40 * 1.15); };
  rv(d.car, 26); rv(d.rival, 140);
  // exhaust puffs
  for (let i = 0; i < 4; i++) { const k = (t * 2 + i / 4) % 1; g.globalAlpha = 0.4 * (1 - k); R(g, '#d8d0f0', 40 + k * 6, 146 - k * 12, 3 + k * 4, 3 + k * 4); R(g, '#d8d0f0', 154 + k * 6, 146 - k * 12, 3 + k * 4, 3 + k * 4); }
  g.globalAlpha = 1;
}

// ── TIMING BOARD (results) ────────────────────────────────────
function board(g, t, d) {
  sky(g, ['#0b0020', '#140033', '#1f0047', '#2d0a5c', '#43106e', '#5e167a'], 110);
  stars(g, t, 60, 30);
  R(g, '#170431', 0, 110, SW, 40); R(g, '#26213a', 0, 116, SW, 34);
  for (let x = 0; x < SW; x += 8) R(g, x % 16 ? '#ffffff' : '#111111', x, 113, 8, 3);
  const panel = (x, label, et, mph, col, win) => {
    R(g, '#3a3150', x + 30, 76, 4, 40); R(g, '#3a3150', x + 70, 76, 4, 40);
    R(g, '#0a0016', x, 24, 104, 54); R(g, win ? col : '#3a2a5a', x, 24, 104, 2);
    text(g, label, x + 52, 30, 6, col);
    const s = et >= 99 ? 'DNF' : et.toFixed(3);
    text(g, '88.888', x + 52, 42, 12, '#1a0828'); text(g, s, x + 52, 42, 12, col);
    text(g, mph, x + 52, 62, 6, '#a77bff');
    if (win && Math.floor(t * 3) % 2) R(g, col, x + 4, 28, 6, 6);
  };
  if (d.result) {
    const r = d.result;
    panel(10, d.labels ? d.labels[0] : 'YOU', r.pET, d.trapP, '#00e5ff', r.won);
    panel(126, d.labels ? d.labels[1] : 'THEM', r.oET, d.trapO, '#ff2fd0', !r.won);
    if (r.won) for (let k = 0; k < 3; k++) { // fireworks
      const ph = (t * 0.7 + k / 3) % 1, cx = 40 + k * 80 + hash(k + Math.floor(t * 0.7)) * 20, cy = 20 + hash(k * 5) * 20;
      for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; g.globalAlpha = 1 - ph; R(g, ['#fff36b', '#ff2fd0', '#00e5ff'][k], cx + Math.cos(a) * ph * 22, cy + Math.sin(a) * ph * 22 + ph * ph * 8, 2, 2); }
      g.globalAlpha = 1;
    }
    if (r.cops) { const blue = Math.floor(t * 6) % 2; g.globalAlpha = 0.22; R(g, blue ? '#2a7bff' : '#ff2050', 0, 0, SW, SH); g.globalAlpha = 1; R(g, '#0a0016', 96, 122, 48, 14); R(g, blue ? '#2a7bff' : '#3a0a1a', 100, 124, 18, 5); R(g, blue ? '#3a0a1a' : '#ff2050', 122, 124, 18, 5); }
    if (!r.won) for (let i = 0; i < 30; i++) { const x = (hash(i) * SW + t * 6) % SW, y = (hash(i + 4) * SH + t * 90) % SH; g.globalAlpha = 0.35; R(g, '#8a9ac8', x, y, 1, 3); }
    g.globalAlpha = 1;
  }
}

export const SCENES = { street, garage, shop, paint, lot, diner, startline, board };
