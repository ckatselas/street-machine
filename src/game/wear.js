// ─────────────────────────────────────────────────────────────
//  Part wear & tear.
//  Every wearable part has a health value 0..1 (1 = new, 0 = broken),
//  stored per car as car.wear["<part>:<tier>"], so spare parts keep
//  their own health when swapped out.
// ─────────────────────────────────────────────────────────────
import { MODELS, PARTS } from './data.js';

export const WEAR_KEYS = ['engine', 'induction', 'exhaust', 'tires', 'trans', 'nitrous', 'suspension'];
// Stock parts that still wear out (the rest of the stock bits are basic and robust)
const STOCK_WEARS = ['engine', 'tires', 'trans'];
// Parts you can't race without
export const CRITICAL = ['engine', 'tires', 'trans'];
// Cost of a factory replacement, as a share of the car's price
const STOCK_COST = { engine: 0.28, tires: 0.04, trans: 0.12 };

export const LABEL = { engine: 'Engine', induction: 'Induction', exhaust: 'Exhaust', tires: 'Tires', trans: 'Gearbox', nitrous: 'Nitrous', suspension: 'Suspension' };
export const FAIL_TEXT = {
  engine: 'ENGINE BLOWN!', induction: 'BOOST FAILURE!', exhaust: 'HEADER CRACKED!', tires: 'BLOWOUT!',
  trans: 'GEARBOX JAMMED!', nitrous: 'N2O LEAK!', suspension: 'SPRING SNAPPED!',
};

const key = (k, i) => `${k}:${i}`;
export const tierOf = (car, k) => car.parts?.[k] || 0;
export const wears = (car, k) => WEAR_KEYS.includes(k) && (tierOf(car, k) > 0 || STOCK_WEARS.includes(k));
export const wearOf = (car, k, i = tierOf(car, k)) => {
  if (!WEAR_KEYS.includes(k) || (i === 0 && !STOCK_WEARS.includes(k))) return 1;
  const w = car.wear?.[key(k, i)];
  return w == null ? 1 : w;
};
export function setWear(car, k, w, i = tierOf(car, k)) {
  if (!car.wear) car.wear = {};
  car.wear[key(k, i)] = Math.max(0, Math.min(1, Math.round(w * 1000) / 1000));
}

// Chance (0..0.5) that a part fails during the next race
export function failChance(car, k) {
  if (!wears(car, k)) return 0;
  const w = wearOf(car, k);
  if (w <= 0) return 0; // already broken
  return w < 0.4 ? Math.round((0.4 - w) * 1.25 * 100) / 100 : 0;
}
export const isBroken = (car, k) => wears(car, k) && wearOf(car, k) <= 0;
export const brokenCritical = (car) => CRITICAL.filter((k) => isBroken(car, k));

// ── costs ──
export function partBaseCost(car, k, i = tierOf(car, k)) {
  if (i > 0) return PARTS[k].tiers[i].price;
  return Math.round(MODELS[car.model].price * (STOCK_COST[k] || 0.05) / 10) * 10 + 150;
}
export const canRepair = (car, k) => wears(car, k) && wearOf(car, k) >= 0.2 && wearOf(car, k) < 0.9;
export const repairCostPart = (car, k) => Math.max(50, Math.round((partBaseCost(car, k) * 0.55 * (0.9 - wearOf(car, k))) / 10) * 10);
export const replaceCostPart = (car, k) => partBaseCost(car, k);

// ── wear from one race ──
// res: { mode, limiterTime, spinTime, nosUsed, shifts, crashed, failed: [keys] }
export function applyRaceWear(car, res) {
  const road = res.mode === 'road';
  const r = () => 0.7 + Math.random() * 0.6;
  const add = (k, amt) => { if (wears(car, k)) setWear(car, k, wearOf(car, k) - amt); };
  const turbo = PARTS.induction.tiers[tierOf(car, 'induction')]?.lag;
  add('engine', (0.03 + res.limiterTime * 0.04) * r() * (road ? 1.3 : 1));
  add('induction', (turbo ? 0.045 : 0.03) * r());
  add('exhaust', 0.02 * r());
  add('tires', ((road ? 0.09 : 0.05) + (res.spinTime || 0) * 0.03) * r());
  add('trans', (0.02 + (res.shifts || 0) * 0.006) * r());
  if (res.nosUsed) add('nitrous', 0.12 * r());
  add('suspension', (road ? 0.05 : 0.02) * r());
  if (res.crashed) for (const k of WEAR_KEYS) add(k, 0.15 + Math.random() * 0.25);
  for (const k of res.failed || []) if (wears(car, k)) setWear(car, k, 0);
}

// What a part failure does to a racer mid-race (shared by the live race and the odds sims)
export function applyFailure(r, k) {
  const s = r.spec;
  if (k === 'engine') { r.blown = true; r.gas = false; }
  if (k === 'induction') { s.hp *= 0.78; s.lag = false; }
  if (k === 'exhaust') { s.hp *= 0.95; }
  if (k === 'tires') { s.grip *= 0.5; }
  if (k === 'trans') { r.stuck = true; }
  if (k === 'nitrous') { r.nosOn = false; r.nosLeft = 0; }
  if (k === 'suspension') { s.grip *= 0.85; s.axleAdd = 0; }
}
// Roll which parts will fail this race, and when
export function rollFailures(car, raceLen) {
  return WEAR_KEYS.filter((k) => Math.random() < failChance(car, k)).map((k) => ({ k, at: 1.2 + Math.random() * raceLen, done: false }));
}
export const riskList = (car) => WEAR_KEYS.map((k) => [k, failChance(car, k)]).filter(([, c]) => c > 0);

// Used / won cars arrive with some miles on their parts
export function randomiseWear(car, around) {
  for (const k of WEAR_KEYS) if (wears(car, k)) setWear(car, k, Math.max(0.25, Math.min(1, around + (Math.random() - 0.5) * 0.35)));
}
