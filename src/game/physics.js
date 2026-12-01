// ─────────────────────────────────────────────────────────────
//  Drivetrain + drag-race simulation (shared by player and AI)
// ─────────────────────────────────────────────────────────────
import { MODELS, PARTS, PART_KEYS, MOD_KEYS } from './data.js';
import { wearOf, applyFailure } from './wear.js';

const G = 9.81;
const WHEEL_R = 0.32;
const EFF = 0.85;
const IDLE = 850;
const TAU = Math.PI * 2;

const tier = (car, k) => PARTS[k].tiers[car.parts?.[k] || 0];

// Turn an owned car (model + parts + condition) into effective stats.
export function buildSpec(car) {
  const m = MODELS[car.model];
  let hpMul = 1, rev = 0, peakAdd = 0, lag = !!m.turbo;
  // mods: bodywork & chassis
  let cdaMul = 1, cl = 0, gripMul = 1, kgAdd = 0, axleAdd = 0;
  for (const k of MOD_KEYS) {
    const t = tier(car, k);
    if (k === 'suspension' && car.parts?.suspension && wearOf(car, 'suspension') <= 0) continue; // broken: no benefit
    if (t.cda) cdaMul *= t.cda;
    if (t.cl) cl += t.cl;
    if (t.gripMul) gripMul *= t.gripMul;
    if (t.kgAdd) kgAdd += t.kgAdd;
    if (t.axle) axleAdd += t.axle;
    if (t.hp) hpMul *= t.hp;
  }
  for (const k of ['engine', 'induction', 'exhaust']) {
    const t = tier(car, k);
    // worn performance parts deliver less of their gain; broken ones deliver none
    const w = wearOf(car, k);
    const keep = k === 'engine' ? 1 : w <= 0 ? 0 : 0.5 + 0.5 * w;
    if (t.hp) hpMul *= 1 + (t.hp - 1) * keep;
    if (t.rev) rev += t.rev;
    if (t.peak) peakAdd += t.peak;
    if (t.lag) lag = true;
  }
  const cond = car.condition ?? 1;
  const engW = wearOf(car, 'engine');
  const hp = m.hp * hpMul * (0.6 + 0.4 * cond) * (0.86 + 0.14 * engW);
  const tires = tier(car, 'tires');
  const trans = tier(car, 'trans');
  const nos = tier(car, 'nitrous');
  const wt = tier(car, 'weight');
  let gears = m.gears.slice();
  if (trans.close) {
    // pull ratios toward each other (keep 1st, tighten the spread)
    const top = gears[gears.length - 1];
    gears = gears.map((g, i) => (i === 0 ? g * 1.05 : top + (g - top) * 1.12 + 0.05 * (gears.length - i)));
  }
  const spec = {
    model: car.model,
    name: m.name,
    hp,
    peak: m.peak + peakAdd,
    redline: m.redline + rev,
    kg: m.kg * (wt.kg || 1) + 80 + kgAdd, // + driver
    gears,
    final: m.final,
    drive: m.drive,
    cda: m.cda * cdaMul,
    cl: (m.cl || 0) + cl,
    axleAdd,
    grip: tires.grip * gripMul * (0.8 + 0.2 * wearOf(car, 'tires')),
    shiftTime: trans.shift * (1 + (1 - wearOf(car, 'trans')) * 0.8),
    nosHp: (nos.nos || 0) * (wearOf(car, 'nitrous') <= 0 ? 0 : 0.6 + 0.4 * wearOf(car, 'nitrous')),
    nosDur: wearOf(car, 'nitrous') <= 0 ? 0 : nos.dur || 0,
    lag,
    cyl: m.cyl,
    rotary: !!m.rotary,
    loud: !!tier(car, 'exhaust').loud,
  };
  spec.shiftRpm = computeShiftPoints(spec);
  return spec;
}

// Normalised power curve: 0..1 around the peak-power rpm.
function powerShape(rpm, spec) {
  const x = rpm / spec.peak;
  let s = x <= 1 ? 1 - (1 - x) * (1 - x) : 1 - 1.4 * (x - 1) * (x - 1);
  if (spec.lag) {
    // turbo: soft below ~55% of peak, then boost hits hard
    const b = Math.min(1, Math.max(0, (x - 0.45) / 0.35));
    s *= 0.62 + 0.38 * b;
  }
  return Math.max(0.12, s);
}

export function engineTorque(rpm, spec) {
  const r = Math.max(1200, rpm);
  const watts = spec.hp * 745.7 * powerShape(r, spec);
  return watts / ((r * TAU) / 60);
}

const coupledRpm = (v, spec, gear) => (v / WHEEL_R) * spec.gears[gear] * spec.final * (60 / TAU);

// Best upshift rpm per gear: where next gear starts pulling harder.
function computeShiftPoints(spec) {
  const pts = [];
  for (let i = 0; i < spec.gears.length - 1; i++) {
    let best = spec.redline - 100;
    for (let rpm = spec.peak * 0.85; rpm < spec.redline - 50; rpm += 25) {
      const now = engineTorque(rpm, spec) * spec.gears[i];
      const nextRpm = (rpm * spec.gears[i + 1]) / spec.gears[i];
      const nxt = engineTorque(nextRpm, spec) * spec.gears[i + 1];
      if (nxt >= now) { best = rpm; break; }
    }
    pts.push(Math.min(best, spec.redline - 100));
  }
  return pts;
}

export function newRacer(spec) {
  return {
    spec, v: 0, x: 0, gear: 0, rpm: IDLE, gas: false,
    shiftT: 0, slipping: true, spinning: false, limiter: false, limiterTime: 0,
    nosLeft: spec.nosDur, nosOn: false, done: false, finishT: 0, trap: 0,
    accel: 0, launched: false,
  };
}

// Pre-race revving at the line.
export function revIdle(r, dt) {
  const s = r.spec;
  const target = r.gas ? s.redline + 150 : IDLE;
  const rate = r.gas ? 6 : 3;
  r.rpm += (target - r.rpm) * Math.min(1, rate * dt);
  r.limiter = r.rpm >= s.redline;
  if (r.limiter) r.rpm = s.redline - 250 * Math.random();
}

// Manual downshift. Refused if the lower gear would over-rev the engine.
export function shiftDown(r) {
  if (r.shiftT > 0 || r.gear <= 0 || r.done || r.stuck) return false;
  const s = r.spec;
  const nextRpm = (r.v / 0.32) * s.gears[r.gear - 1] * s.final * (60 / (Math.PI * 2));
  if (nextRpm > s.redline + 150) return 'overrev';
  r.gear--;
  r.shiftT = s.shiftTime * 0.8;
  return true;
}

export function shiftUp(r) {
  if (r.shiftT > 0 || r.gear >= r.spec.gears.length - 1 || r.done) return false;
  r.gear++;
  r.shiftT = r.spec.shiftTime;
  return true;
}

export function fireNos(r) {
  if (r.nosLeft > 0 && !r.nosOn && r.launched) { r.nosOn = true; return true; }
  return false;
}

// One physics step once the light is green.
export function step(r, dt, raceT, dist) {
  const s = r.spec;
  r.launched = true;
  const cpl = coupledRpm(r.v, s, r.gear);
  let drive = 0;

  if (r.shiftT > 0) {
    r.shiftT -= dt;
    // clutch in: engine falls toward new coupled rpm
    r.rpm += (cpl - r.rpm) * Math.min(1, 9 * dt);
    if (r.shiftT <= 0) r.rpm = Math.max(cpl, IDLE);
    r.spinning = false;
  } else {
    if (r.slipping) {
      // launch: clutch slipping, rpm bleeds down to meet the wheels
      r.rpm += (cpl - r.rpm) * Math.min(1, 1.6 * dt);
      if (r.rpm <= cpl + 30 || r.gear > 0) r.slipping = false;
      r.rpm = Math.max(r.rpm, cpl, r.gas ? 1600 : IDLE);
    } else if (!r.spinning) {
      r.rpm = Math.max(cpl, IDLE);
    }

    r.limiter = r.rpm >= s.redline;
    if (r.limiter) {
      r.limiterTime += dt;
      r.rpm = s.redline - 120 * Math.random();
    }

    if (r.gas && !r.limiter) {
      let tq = engineTorque(r.rpm, s);
      if (r.nosOn) tq += (s.nosHp * 745.7) / ((Math.max(2000, r.rpm) * TAU) / 60);
      drive = (tq * s.gears[r.gear] * s.final * EFF) / WHEEL_R;
    }

    // traction limit on the driven axle (RWD gets weight transfer)
    // downforce adds load on the driven axle at speed
    const axle = (s.drive === 'FWD' ? 0.52 : 0.68) + (s.drive === 'FWD' ? 0 : s.axleAdd);
    const down = 0.5 * 1.2 * s.cl * r.v * r.v * (s.drive === 'FWD' ? 0.35 : 0.8);
    const maxF = s.grip * (s.kg * G * axle + down);
    if (drive > maxF) {
      r.spinning = true;
      drive = maxF * 0.82;
      // wheels flare: rpm climbs instead of coupling
      r.rpm = Math.min(s.redline, Math.max(r.rpm, cpl) + 2200 * dt);
    } else {
      if (r.spinning) r.rpm = Math.max(cpl, IDLE);
      r.spinning = false;
    }
  }

  if (r.nosOn) {
    r.nosLeft -= dt;
    if (r.nosLeft <= 0) { r.nosOn = false; r.nosLeft = 0; }
  }

  const aero = 0.5 * 1.2 * s.cda * r.v * r.v;
  const roll = r.v > 0.1 ? 0.014 * s.kg * G + (r.resist || 0) : 0;
  const a = (drive - aero - roll) / s.kg;
  r.accel = a;
  const prevX = r.x;
  r.v = Math.max(0, r.v + a * dt);
  r.x += r.v * dt;

  if (!r.done && r.x >= dist) {
    const frac = (dist - prevX) / Math.max(1e-6, r.x - prevX);
    r.done = true;
    r.finishT = raceT - dt + frac * dt;
    r.trap = r.v;
  }
}

// AI brain — call every frame after the green.
export function aiThink(r, ai, raceT) {
  if (raceT < ai.react) { r.gas = false; return; }
  r.gas = true;
  const s = r.spec;
  if (!r.stuck && r.shiftT <= 0 && r.gear < s.gears.length - 1) {
    const ideal = s.shiftRpm[r.gear];
    const target = ideal + ai.shiftErr * (s.redline - ideal + 300);
    if (r.rpm >= Math.min(target, s.redline - 10) || (r.limiter && Math.random() < ai.skill)) shiftUp(r);
  }
  if (s.nosHp && !r.nosOn && r.nosLeft > 0 && r.gear >= ai.nosGear) fireNos(r);
}

// Headless AI-vs-AI drag race: returns true if A wins. Used to set betting odds.
// risksA/B: [[partKey, failChance], ...] for worn parts
export function simDrag(specA, specB, skillA, skillB, dist, risksA = [], risksB = []) {
  const aiA = makeAi(skillA), aiB = makeAi(skillB);
  const A = newRacer({ ...specA, hp: specA.hp * aiA.form }), B = newRacer({ ...specB, hp: specB.hp * aiB.form });
  const fails = [[A, risksA], [B, risksB]].flatMap(([r, risks]) => risks.filter(([, c]) => Math.random() < c).map(([k]) => ({ r, k, at: 1.2 + Math.random() * 8 })));
  const dt = 1 / 60; let t = 0;
  while ((!A.done || !B.done) && t < 90) {
    t += dt;
    for (const f of fails) if (!f.hit && t >= f.at && !f.r.done) { f.hit = true; applyFailure(f.r, f.k); }
    if (A.blown) A.resist = 0.12 * A.spec.kg * 9.81;
    if (B.blown) B.resist = 0.12 * B.spec.kg * 9.81;
    if (A.blown && B.blown) break;
    if (!A.done) { aiThink(A, aiA, t); if (A.blown) A.gas = false; } else A.gas = false;
    if (!B.done) { aiThink(B, aiB, t); if (B.blown) B.gas = false; } else B.gas = false;
    step(A, dt, t, dist); step(B, dt, t, dist);
    if (A.done && B.blown && !B.done) break;
    if (B.done && A.blown && !A.done) break;
  }
  return (A.finishT || 99) <= (B.finishT || 99);
}

export function makeAi(skill) {
  return {
    skill,
    react: 0.12 + (1 - skill) * 0.45 + Math.random() * 0.45,
    shiftErr: (Math.random() - 0.4) * (1 - skill) * 1.4,
    // race-day form: tune, fuel, air, nerves — every racer has good and bad nights
    form: 1 + (Math.random() - 0.5) * 0.2,
    launchRpm: 0,
    nosGear: 1,
  };
}

// Headless sim with ideal shifting → estimated ET + trap (m/s).
export function estimate(spec, dist) {
  const r = newRacer(spec);
  r.gas = true;
  r.rpm = Math.min(spec.redline, spec.peak * 0.7);
  const dt = 1 / 120;
  let t = 0;
  while (!r.done && t < 60) {
    t += dt;
    if (r.shiftT <= 0 && r.gear < spec.gears.length - 1 && r.rpm >= spec.shiftRpm[r.gear]) shiftUp(r);
    if (spec.nosHp && r.gear >= 1) fireNos(r);
    step(r, dt, t, dist);
  }
  return { et: r.finishT || 60, trap: r.trap };
}

export const MPH = 2.23694;
export const KMH = 3.6;
export { PART_KEYS };
