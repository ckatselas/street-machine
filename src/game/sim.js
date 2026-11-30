// ─────────────────────────────────────────────────────────────
//  Headless AI-vs-AI road race, used to price road-race side bets.
//  Mirrors the AI logic in Race.jsx (corner braking, auto downshift,
//  and the occasional wipe-out for less skilled drivers).
// ─────────────────────────────────────────────────────────────
import { newRacer, step, aiThink, makeAi } from './physics.js';
import { makeTrack, cornerSpeed } from './track.js';
import { applyFailure } from './wear.js';

const G = 9.81;

// Chance an NPC bins it during a road race
export const npcCrashChance = (skill) => 0.04 + (1 - skill) * 0.22;

export function aiRoadControl(r, ai, track, t) {
  const ahead = track.maxAhead(r.x, r.v * 1.6 + 25);
  const vmax = cornerSpeed(ahead, r.spec.grip, r.spec.cl, r.spec.kg) * (0.88 + ai.skill * 0.1);
  if (r.v > vmax && t > ai.react) r.gas = false;
  if (!r.stuck && r.gear > 0 && r.shiftT <= 0 && r.rpm < r.spec.peak * 0.5) r.gear--;
  r.resist = !r.gas && r.v > 1 ? 0.5 * r.spec.kg * G : 0;
}

// Returns true if A wins (a crash is a loss; if both crash, nobody finishes and B "wins" the tie-break)
export function simRoad(specA, specB, skillA, skillB, risksA = [], risksB = []) {
  const track = makeTrack();
  const aiA = makeAi(skillA), aiB = makeAi(skillB);
  const A = newRacer({ ...specA, hp: specA.hp * aiA.form }), B = newRacer({ ...specB, hp: specB.hp * aiB.form });
  const crashA = Math.random() < npcCrashChance(skillA) ? 5 + Math.random() * 55 : Infinity;
  const crashB = Math.random() < npcCrashChance(skillB) ? 5 + Math.random() * 55 : Infinity;
  const fails = [[A, risksA], [B, risksB]].flatMap(([r, risks]) => risks.filter(([, c]) => Math.random() < c).map(([k]) => ({ r, k, at: 1.2 + Math.random() * 45 })));
  const dt = 1 / 30; let t = 0;
  while ((!A.done || !B.done) && t < 150) {
    t += dt;
    for (const f of fails) if (!f.hit && t >= f.at && !f.r.done) { f.hit = true; applyFailure(f.r, f.k); }
    if ((A.done || A.blown) && (B.done || B.blown)) break;
    for (const [r, ai, crashAt] of [[A, aiA, crashA], [B, aiB, crashB]]) {
      if (r.done) { r.gas = false; continue; }
      if (t >= crashAt) { r.done = true; r.finishT = 99; continue; }
      aiThink(r, ai, t);
      aiRoadControl(r, ai, track, t);
      if (r.blown) { r.gas = false; r.resist += 0.12 * r.spec.kg * G; }
    }
    step(A, dt, t, track.length); step(B, dt, t, track.length);
  }
  return (A.finishT || 99) < (B.finishT || 99);
}
