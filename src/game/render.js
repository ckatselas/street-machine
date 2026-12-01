// ─────────────────────────────────────────────────────────────
//  Pseudo-3D synthwave drag strip renderer (240 × 264 canvas)
// ─────────────────────────────────────────────────────────────
import { rearSprite } from './sprites.js';

export const W = 240, H = 264, SCENE_H = 184;
const HORIZON = 82;
const F = 170;
const CAM_H = 2.45;
const CAM_BACK = 4.5;
// camera state for the current frame (road races follow the road + the player's lateral position)
const view = { camX: 0, track: null, s0: 0 };
// bends are exaggerated on screen (arcade style) so they read clearly on a phone
const CURVE_VIS = 1.9;
const centre = (z) => (view.track ? view.track.rel(view.s0, z) * CURVE_VIS : 0);
const LANE_P = -1.7, LANE_O = 1.7;
const ROAD_HALF = 5.6;

let bg = null;
function buildBackground() {
  const c = document.createElement('canvas');
  c.width = W; c.height = HORIZON + 1;
  const g = c.getContext('2d');
  // banded sky — hard colour steps for that 8-bit gradient
  const bands = ['#0b0020', '#140033', '#1f0047', '#2d0a5c', '#43106e', '#5e167a', '#7d1c80', '#a3227f', '#c92b78', '#ec3a6c', '#ff5a5f'];
  const bh = HORIZON / bands.length;
  bands.forEach((col, i) => { g.fillStyle = col; g.fillRect(0, Math.floor(i * bh), W, Math.ceil(bh) + 1); });
  // stars
  g.fillStyle = '#ffffff';
  for (let i = 0; i < 40; i++) { const x = (i * 97) % W, y = (i * 53) % 34; g.fillRect(x, y, 1, 1); }
  g.fillStyle = '#ff9bf0';
  for (let i = 0; i < 12; i++) g.fillRect((i * 151 + 30) % W, (i * 37) % 26 + 2, 1, 1);
  // sun with scanline cuts
  const sx = 120, sy = HORIZON - 6, sr = 30;
  for (let y = -sr; y <= 0; y++) {
    const half = Math.floor(Math.sqrt(sr * sr - y * y));
    const t = (y + sr) / sr;
    const cut = y > -18 && ((y + 40) % Math.max(2, Math.floor(6 - t * 4)) === 0);
    if (cut) continue;
    const col = t < 0.33 ? '#fff36b' : t < 0.6 ? '#ffc23a' : t < 0.8 ? '#ff8a3a' : '#ff4f7b';
    g.fillStyle = col; g.fillRect(sx - half, sy + y, half * 2, 1);
  }
  // wireframe mountains
  const peaks = [[0, 72], [18, 60], [34, 70], [52, 54], [70, 68], [86, 63], [100, 76], [140, 76], [156, 62], [172, 70], [190, 52], [210, 66], [228, 58], [240, 70]];
  g.fillStyle = '#1a0636';
  g.beginPath(); g.moveTo(0, HORIZON + 1);
  peaks.forEach(([x, y]) => g.lineTo(x, y)); g.lineTo(W, HORIZON + 1); g.fill();
  g.fillStyle = '#ff2fd0';
  for (let i = 0; i < peaks.length - 1; i++) {
    const [x1, y1] = peaks[i], [x2, y2] = peaks[i + 1];
    for (let x = x1; x <= x2; x++) g.fillRect(x, Math.round(y1 + ((x - x1) / (x2 - x1 || 1)) * (y2 - y1)), 1, 1);
  }
  // city skyline in front of the sun
  const bld = [[86, 10, 16], [96, 7, 22], [103, 9, 12], [112, 6, 28], [118, 8, 19], [126, 6, 25], [132, 10, 14], [142, 7, 20], [149, 8, 11]];
  bld.forEach(([x, w, h]) => {
    g.fillStyle = '#12002a'; g.fillRect(x, HORIZON - h, w, h + 1);
    g.fillStyle = '#00e5ff';
    for (let yy = HORIZON - h + 2; yy < HORIZON - 1; yy += 3) for (let xx = x + 1; xx < x + w - 1; xx += 2) if ((xx * 7 + yy * 13) % 5 === 0) g.fillRect(xx, yy, 1, 1);
  });
  g.fillStyle = '#ff2fd0'; g.fillRect(116, HORIZON - 34, 1, 6); // antenna
  return c;
}

const proj = (wx, z) => ({ x: W / 2 + ((wx + centre(z) - view.camX) * F) / z, y: HORIZON + (CAM_H * F) / z, s: F / z });

function drawRoad(g, camZ, finish) {
  for (let y = HORIZON + 1; y < SCENE_H; y++) {
    const z = (CAM_H * F) / (y - HORIZON);
    const wz = z + camZ;
    const cx = W / 2 + ((centre(z) - view.camX) * F) / z;
    const half = (ROAD_HALF * F) / z;
    const band = Math.floor(wz / 4) % 2 === 0;
    const fog = Math.min(1, z / 120);
    // ground with grid
    const gridLine = (wz % 8) < 0.5 + z * 0.01;
    g.fillStyle = gridLine ? (fog > 0.6 ? '#7a1f8f' : '#ff2fd0') : band ? '#1b0538' : '#170431';
    g.fillRect(0, y, W, 1);
    // rumble strips
    const rw = Math.max(1, half * 0.07);
    g.fillStyle = band ? '#ff2fd0' : '#00e5ff';
    g.fillRect(cx - half - rw, y, rw, 1); g.fillRect(cx + half, y, rw, 1);
    // asphalt
    g.fillStyle = band ? '#2a2540' : '#26213a';
    g.fillRect(cx - half, y, half * 2, 1);
    // centre dashes
    if (Math.floor(wz / 3) % 3 === 0) { g.fillStyle = '#fff36b'; const lw = Math.max(1, half * 0.025); g.fillRect(cx - lw / 2, y, lw, 1); }
    // start line + finish line (checkered)
    const near = (w) => Math.abs(wz - w) < 0.9 + z * 0.012;
    if (near(0) || near(finish)) {
      const sq = Math.max(2, half / 8);
      for (let x = cx - half, k = 0; x < cx + half; x += sq, k++) {
        g.fillStyle = (k + Math.floor(wz * 1.3)) % 2 ? '#ffffff' : '#111111';
        g.fillRect(x, y, Math.min(sq, cx + half - x), 1);
      }
    }
  }
  // vertical grid lines on the ground (converge to vanishing point)
  g.fillStyle = '#ff2fd0';
  for (let wx = -60; wx <= 60; wx += 8) {
    if (Math.abs(wx) < ROAD_HALF + 2) continue;
    for (let y = HORIZON + 2; y < SCENE_H; y += 1) {
      const z = (CAM_H * F) / (y - HORIZON);
      const x = W / 2 + ((wx + centre(z) - view.camX) * F) / z;
      if (x >= 0 && x < W && (y % 2 === 0 || z < 30)) g.fillRect(x, y, 1, 1);
    }
  }
}

function drawLamp(g, p, side) {
  const s = p.s * 0.22; // metres → px
  const h = 8 * p.s * 0.6;
  g.fillStyle = '#3a3150';
  g.fillRect(p.x - Math.max(1, s * 0.4) / 2, p.y - h, Math.max(1, s * 0.4), h);
  const armW = 2.2 * p.s * 0.6 * -side;
  g.fillRect(Math.min(p.x, p.x + armW), p.y - h, Math.abs(armW), Math.max(1, s * 0.3));
  g.fillStyle = '#fff36b';
  g.fillRect(p.x + armW - (side > 0 ? 0 : Math.max(2, s)), p.y - h, Math.max(2, s), Math.max(1, s * 0.5));
}
function drawPalm(g, p) {
  const k = p.s * 0.6;
  const h = 9 * k;
  g.fillStyle = '#0d0222';
  const tw = Math.max(1, 0.4 * k);
  for (let i = 0; i < h; i += Math.max(1, k * 0.5)) g.fillRect(p.x + Math.sin(i / h * 1.6) * k * 0.8 - tw / 2, p.y - i, tw, Math.max(1, k * 0.5));
  const tx = p.x + Math.sin(1.6) * k * 0.8, ty = p.y - h;
  const fronds = [[-1, 0.3], [1, 0.3], [-0.7, -0.5], [0.7, -0.5], [-1.1, 0.9], [1.1, 0.9]];
  fronds.forEach(([dx, dy]) => {
    for (let i = 0; i < 6; i++) g.fillRect(tx + dx * i * k * 0.45, ty + dy * i * k * 0.35 + i * i * k * 0.05, Math.max(1, k * 0.5), Math.max(1, k * 0.35));
  });
}
function drawGantry(g, z) {
  const l = proj(-ROAD_HALF - 0.6, z), r = proj(ROAD_HALF + 0.6, z);
  const h = 6 * l.s;
  g.fillStyle = '#3a3150';
  g.fillRect(l.x - 1, l.y - h, Math.max(1, l.s * 0.3), h); g.fillRect(r.x - 1, r.y - h, Math.max(1, r.s * 0.3), h);
  const bh = Math.max(2, l.s * 1.0);
  for (let x = l.x, k = 0; x < r.x; x += bh, k++) { g.fillStyle = k % 2 ? '#ffffff' : '#111111'; g.fillRect(x, l.y - h, Math.min(bh, r.x - x), bh); }
  g.fillStyle = '#ff2fd0'; g.fillRect(l.x, l.y - h + bh, r.x - l.x, Math.max(1, bh * 0.4));
}

function drawChevron(g, p, dir, sharp) {
  const s = Math.max(1, p.s * 0.6);
  const w = 2.4 * s, h = 1.6 * s;
  g.fillStyle = '#3a3150'; g.fillRect(p.x - 0.5, p.y - h * 1.6, Math.max(1, s * 0.15), h * 1.6);
  g.fillStyle = sharp ? '#ff2050' : '#fff36b'; g.fillRect(p.x - w / 2, p.y - h * 2.2, w, h);
  g.fillStyle = '#0a0016';
  const cx = p.x, cy = p.y - h * 1.7;
  for (let i = -1; i <= 1; i++) {
    const ox = cx + i * w * 0.28;
    g.beginPath(); g.moveTo(ox - dir * w * 0.08, cy - h * 0.35); g.lineTo(ox + dir * w * 0.1, cy); g.lineTo(ox - dir * w * 0.08, cy + h * 0.35);
    g.lineTo(ox - dir * w * 0.02, cy + h * 0.35); g.lineTo(ox + dir * w * 0.16, cy); g.lineTo(ox - dir * w * 0.02, cy - h * 0.35); g.fill();
  }
}

function drawCar(g, sprite, wx, z, shake, nos, spin, t) {
  const p = proj(wx, z);
  const scale = (2.05 * p.s) / 64 * 1.12;
  const w = 64 * scale, h = 40 * scale;
  const x = Math.round(p.x - w / 2 + (shake ? (Math.random() - 0.5) * 2 : 0));
  const y = Math.round(p.y - h + (shake ? (Math.random() - 0.5) * 1.5 : 0));
  // neon underglow
  g.fillStyle = 'rgba(255,47,208,0.45)';
  g.fillRect(x + w * 0.08, y + h - scale * 2, w * 0.84, Math.max(1, scale * 2));
  g.drawImage(sprite, x, y, w, h);
  if (nos) {
    for (let i = 0; i < 3; i++) {
      g.fillStyle = i % 2 ? '#00e5ff' : '#ffffff';
      const fl = scale * (3 + Math.random() * 4);
      g.fillRect(x + w * 0.2 + i, y + h - scale * 3, Math.max(1, scale * 1.5), fl * 0.5);
      g.fillRect(x + w * 0.2 - fl, y + h - scale * 2.5, fl, Math.max(1, scale));
    }
  }
  return { x, y, w, h, scale };
}

export function createRenderer(canvas, playerCar, oppCar) {
  const g = canvas.getContext('2d');
  g.imageSmoothingEnabled = false;
  if (!bg) bg = buildBackground();
  const ps = rearSprite(playerCar);
  // tinted copies of the player sprite for Quantum Overdrive afterimages
  const tint = (col) => { const c = document.createElement('canvas'); c.width = ps.width; c.height = ps.height; const x = c.getContext('2d'); x.drawImage(ps, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); return c; };
  const ghosts = [tint('#00e5ff'), tint('#ff2fd0')];
  const os = rearSprite(oppCar);
  const smoke = [];

  function frame(state) {
    const { player: P, opp: O, finish, phase, tree, t, units, flash, msg, quantum, warpFlash, track, crashed } = state;
    const camZ = P.x - CAM_BACK;
    const pLat = P.lat ?? LANE_P, oLat = O.lat ?? LANE_O;
    view.track = track || null; view.s0 = camZ; view.camX = track ? pLat * 0.7 : 0;
    if (track) {
      // background pans as the road turns
      const off = (((-track.heading(Math.max(0, camZ)) * 160) % W) + W) % W;
      g.drawImage(bg, off - W, 0); g.drawImage(bg, off, 0);
    } else g.drawImage(bg, 0, 0);
    drawRoad(g, camZ, finish);

    // roadside objects, far → near
    const objs = [];
    const base = Math.floor(camZ / 25) * 25;
    for (let wz = base + 25 * 6; wz >= base; wz -= 25) {
      const z = wz - camZ; if (z < 1.2) continue;
      objs.push({ z, draw: () => { drawLamp(g, proj(-ROAD_HALF - 1.2, z), -1); drawLamp(g, proj(ROAD_HALF + 1.2, z), 1); } });
    }
    const pb = Math.floor(camZ / 37) * 37 + 18;
    for (let wz = pb + 37 * 4; wz >= pb - 37; wz -= 37) {
      const z = wz - camZ; if (z < 1.5) continue;
      objs.push({ z, draw: () => { drawPalm(g, proj(-ROAD_HALF - 6, z)); drawPalm(g, proj(ROAD_HALF + 6.5, z)); } });
    }
    const fz = finish - camZ;
    if (fz > 1 && fz < 200) objs.push({ z: fz, draw: () => drawGantry(g, fz) });

    const oz = O.x - camZ;
    const shake = P.spinning || P.nosOn || (P.limiter && phase === 'race');
    // corner warning chevrons on the outside of each bend
    if (track) for (const c of track.corners) {
      for (let k = 0; k < 3; k++) {
        const z = c.s - 30 + k * 10 - camZ; if (z < 1.5 || z > 160) continue;
        const side = c.c > 0 ? -1 : 1; // sign on the outside edge
        objs.push({ z, draw: () => drawChevron(g, proj(side * (ROAD_HALF + 1.4), z), c.c > 0 ? 1 : -1, Math.abs(c.c) > 0.7) });
      }
    }
    if (oz > 1.2) objs.push({ z: oz, draw: () => drawCar(g, os, oLat, oz, false, O.nosOn, O.spinning, t) });
    objs.push({ z: CAM_BACK, player: true, draw: () => {
      if (quantum && P.nosOn) {
        // neon afterimages trailing back toward the camera
        const p0 = proj(pLat, CAM_BACK);
        const sc = (2.05 * p0.s) / 64 * 1.12, w = 64 * sc, h = 40 * sc;
        for (let k = 4; k >= 1; k--) {
          const grow = 1 + k * 0.14, jitter = Math.sin(t * 40 + k) * 1.5;
          g.globalAlpha = 0.22 - k * 0.035;
          g.drawImage(ghosts[k % 2], Math.round(p0.x - (w * grow) / 2 + jitter), Math.round(p0.y - h * grow + k * 7), w * grow, h * grow);
        }
        g.globalAlpha = 1;
        // laser streaks from the tail lights, fanning to the screen edge
        const ty = p0.y - h * 0.42;
        for (const side of [-1, 1]) {
          const tx = p0.x + side * w * 0.36;
          for (let i = 0; i < 3; i++) {
            g.strokeStyle = i === 1 ? '#ffffff' : side < 0 ? '#00e5ff' : '#ff2fd0';
            g.globalAlpha = 0.5 + 0.4 * Math.sin(t * 30 + i * 2);
            g.lineWidth = i === 1 ? 1 : 2;
            g.beginPath(); g.moveTo(tx, ty + i * 2); g.lineTo(tx + side * (30 + i * 14), SCENE_H); g.stroke();
          }
        }
        g.globalAlpha = 1;
      }
      const r = drawCar(g, ps, pLat, CAM_BACK, shake || P.offroad || crashed, P.nosOn, P.spinning, t);
      if (P.braking) { // brake lights
        g.fillStyle = 'rgba(255,60,80,0.95)';
        const ly = r.y + r.h * 0.56, lh = Math.max(2, r.h * 0.11), lw = r.w * 0.26;
        g.fillRect(r.x + r.w * 0.09, ly, lw, lh); g.fillRect(r.x + r.w * 0.91 - lw, ly, lw, lh);
        g.globalAlpha = 0.3; g.fillStyle = '#ff2050';
        g.fillRect(r.x + r.w * 0.05, ly - lh, lw + r.w * 0.08, lh * 3); g.fillRect(r.x + r.w * 0.87 - lw, ly - lh, lw + r.w * 0.08, lh * 3);
        g.globalAlpha = 1;
      }
      if (P.blown && Math.random() < 0.8) smoke.push({ x: r.x + r.w * (0.3 + Math.random() * 0.4), y: r.y + r.h * 0.2, r: 3, a: 0.9, dark: true });
      if ((P.spinning || P.sliding) && Math.random() < 0.9) {
        smoke.push({ x: r.x + r.w * 0.15, y: r.y + r.h - 3, r: 2, a: 0.8 });
        smoke.push({ x: r.x + r.w * 0.85, y: r.y + r.h - 3, r: 2, a: 0.8 });
      }
    } });
    objs.sort((a, b) => b.z - a.z).forEach((o) => o.draw());

    // upcoming-turn warning: arrow flashes red if you're carrying too much speed
    if (track && phase === 'race' && !crashed) {
      const ahead = track.maxAhead(P.x + 20, 140);
      if (Math.abs(ahead) > 0.35 * 0.012) {
        const hot = state.tooFast;
        if (!hot || Math.floor(t * 8) % 2) {
          g.font = '10px "Press Start 2P", monospace'; g.textAlign = 'center';
          const arrow = ahead > 0 ? '>>>' : '<<<';
          g.fillStyle = '#0a0016'; g.fillText(arrow, 121, 37);
          g.fillStyle = hot ? '#ff2050' : '#fff36b'; g.fillText(arrow, 120, 36);
        }
      }
    }
    if (crashed) { g.globalAlpha = 0.25 + 0.15 * Math.sin(t * 20); g.fillStyle = '#ff2050'; g.fillRect(0, 0, W, SCENE_H); g.globalAlpha = 1; }
    // warp flash on activation
    if (warpFlash > 0) { g.globalAlpha = Math.min(0.7, warpFlash * 0.7); g.fillStyle = '#e8ffff'; g.fillRect(0, 0, W, SCENE_H); g.globalAlpha = 1; }
    // tyre smoke
    for (let i = smoke.length - 1; i >= 0; i--) {
      const s = smoke[i];
      s.r += 0.6; s.y += 0.6; s.x += (Math.random() - 0.5) * 1.5; s.a -= 0.025;
      if (s.a <= 0) { smoke.splice(i, 1); continue; }
      g.fillStyle = s.dark ? `rgba(60,50,70,${s.a})` : `rgba(220,210,240,${s.a})`;
      const r = Math.round(s.r);
      g.fillRect(Math.round(s.x - r), Math.round(s.y - r), r * 2, r * 2);
    }

    // rear-view mirror
    g.fillStyle = '#0a0016'; g.fillRect(92, 3, 56, 14);
    g.fillStyle = '#2d0a5c'; g.fillRect(93, 4, 54, 12);
    const behind = P.x - O.x;
    if (behind > 1 && behind < 120) {
      const k = Math.max(1, 6 - behind / 20);
      const mx = 120 + 8, my = 10;
      g.fillStyle = '#fff6c0';
      g.fillRect(mx - k * 1.5, my - k / 3, k, Math.max(1, k / 1.5)); g.fillRect(mx + k * 0.5, my - k / 3, k, Math.max(1, k / 1.5));
    }
    g.fillStyle = '#ff2fd0'; g.fillRect(92, 17, 56, 1);

    // christmas tree
    if (phase === 'stage' || phase === 'tree' || (phase === 'race' && t < 1)) {
      const tx = 120, ty = 30;
      g.fillStyle = '#0a0016'; g.fillRect(tx - 10, ty - 2, 20, 44);
      g.fillStyle = '#3a3150'; g.fillRect(tx - 1, ty + 42, 2, 10);
      for (let i = 0; i < 4; i++) {
        const on = phase === 'race' ? i === 3 : tree > i && i < 3;
        const col = i === 3 ? (on ? '#3dff6e' : '#0d3a1a') : on ? '#ffb020' : '#3a2a08';
        g.fillStyle = col;
        g.fillRect(tx - 7, ty + 1 + i * 10, 6, 7); g.fillRect(tx + 1, ty + 1 + i * 10, 6, 7);
      }
    }

    // flash text
    if (msg) {
      g.font = '12px "Press Start 2P", monospace';
      g.textAlign = 'center';
      g.fillStyle = '#0a0016'; g.fillText(msg, 121, 101);
      g.fillStyle = flash ? '#fff36b' : '#ff2fd0'; g.fillText(msg, 120, 100);
    }

    drawDash(g, P, O, finish, units, t, state.labels);
  }

  return { frame };
}

function drawDash(g, P, O, finish, units, t, labels) {
  const y0 = SCENE_H;
  g.fillStyle = '#0a0016'; g.fillRect(0, y0, W, H - y0);
  g.fillStyle = '#ff2fd0'; g.fillRect(0, y0, W, 1);
  g.fillStyle = '#00e5ff'; g.fillRect(0, y0 + 2, W, 1);

  const s = P.spec;
  // LED tach
  const segs = 32, tx = 8, ty = y0 + 8, tw = 224, sh = 12;
  const frac = Math.min(1, P.rpm / (s.redline + 300));
  const sw = tw / segs;
  for (let i = 0; i < segs; i++) {
    const rpmAt = ((i + 1) / segs) * (s.redline + 300);
    const lit = i / segs < frac;
    const col = rpmAt > s.redline ? ['#ff2050', '#40061a'] : rpmAt > (s.shiftRpm[P.gear] ?? s.redline) - 300 ? ['#fff36b', '#3a3508'] : ['#3dff6e', '#0d3a1a'];
    g.fillStyle = lit ? col[0] : col[1];
    const hh = Math.round(4 + (i / segs) * (sh - 4));
    g.fillRect(Math.round(tx + i * sw), ty + sh - hh, Math.max(2, Math.floor(sw) - 1), hh);
  }
  g.font = '6px "Press Start 2P", monospace'; g.textAlign = 'left';
  g.fillStyle = '#a77bff';
  for (let k = 1; k * 1000 <= s.redline + 300; k++) g.fillText(String(k), tx + (k * 1000) / (s.redline + 300) * tw - 3, ty + sh + 8);

  // shift light
  const shiftNow = P.gear < s.gears.length - 1 && P.rpm >= (s.shiftRpm[P.gear] || 99999) && P.launched;
  const blink = Math.floor(t * 12) % 2 === 0;
  g.fillStyle = shiftNow ? (blink ? '#ff2050' : '#ffffff') : '#2a0612';
  g.fillRect(196, y0 + 32, 36, 14);
  g.font = '7px "Press Start 2P", monospace'; g.textAlign = 'center';
  g.fillStyle = shiftNow ? '#0a0016' : '#5a1a2a'; g.fillText('SHIFT', 214, y0 + 42);

  // speed
  const k = units === 'kmh' ? 3.6 : 2.23694;
  const sp = Math.round(P.v * k);
  g.textAlign = 'right';
  g.font = '20px "Press Start 2P", monospace';
  g.fillStyle = '#1a0828'; g.fillText('888', 110, y0 + 52);
  g.fillStyle = '#00e5ff'; g.fillText(String(sp), 110, y0 + 52);
  g.font = '7px "Press Start 2P", monospace'; g.fillStyle = '#a77bff'; g.textAlign = 'left';
  g.fillText(units === 'kmh' ? 'KM/H' : 'MPH', 114, y0 + 52);

  // gear
  g.fillStyle = '#1a0636'; g.fillRect(8, y0 + 32, 30, 22);
  g.font = '16px "Press Start 2P", monospace'; g.textAlign = 'center';
  g.fillStyle = P.shiftT > 0 ? '#ff2fd0' : '#fff36b'; g.fillText(P.shiftT > 0 ? '-' : String(P.gear + 1), 23, y0 + 51);
  g.font = '5px "Press Start 2P", monospace'; g.fillStyle = '#a77bff'; g.fillText('GEAR', 23, y0 + 60);

  // nitrous gauge
  if (s.nosDur) {
    g.fillStyle = '#0d1a3a'; g.fillRect(150, y0 + 34, 40, 6);
    g.fillStyle = P.nosOn ? (blink ? '#ffffff' : '#00e5ff') : '#2a7bff';
    g.fillRect(150, y0 + 34, 40 * (P.nosLeft / s.nosDur), 6);
    g.font = '5px "Press Start 2P", monospace'; g.fillStyle = '#a77bff'; g.textAlign = 'center'; g.fillText('N2O', 170, y0 + 48);
  }

  // race progress
  const py = y0 + 70, px0 = 8, pw = 224;
  g.fillStyle = '#1a0636'; g.fillRect(px0, py, pw, 4);
  g.fillStyle = '#ffffff'; g.fillRect(px0 + pw - 1, py - 2, 2, 8);
  g.fillStyle = '#00e5ff'; g.fillRect(px0 + Math.min(1, P.x / finish) * (pw - 4), py - 1, 4, 3);
  g.fillStyle = '#ff2fd0'; g.fillRect(px0 + Math.min(1, O.x / finish) * (pw - 4), py + 2, 4, 3);
  g.font = '5px "Press Start 2P", monospace'; g.textAlign = 'left';
  g.fillStyle = '#00e5ff'; g.fillText(labels ? labels[0] : 'YOU', px0, py - 3);
  g.textAlign = labels ? 'right' : 'left';
  g.fillStyle = '#ff2fd0'; g.fillText(labels ? labels[1] : 'THEM', labels ? px0 + pw : px0 + 24, py - 3);
}
