// ─────────────────────────────────────────────────────────────
//  Save game, economy, classifieds, diner line-up
// ─────────────────────────────────────────────────────────────
import { MODELS, PARTS, PART_KEYS, RIVALS, QUARTER, HALF, stockParts, stockOwned, SELL_RATE } from './data.js';
import { buildSpec, estimate, simDrag } from './physics.js';
import { simRoad } from './sim.js';
import { wearOf } from './wear.js';

const KEY = 'street-machine-save-v1';
let uid = Date.now() % 100000;
const id = () => 'c' + (uid++).toString(36);

export function newGame(secret = false) {
  const g = {
    money: secret ? 7500 : 2500, // secret DeLorean start comes with an extra $5k
    day: 1,
    rep: 0,
    wins: 0,
    losses: 0,
    beaten: [],
    kingBeaten: false,
    cars: [secret
      ? { id: id(), model: 'delorean', color: 'steel', condition: 0.8, parts: stockParts(), owned: stockOwned() }
      : { id: id(), model: 'nova', color: 'rust', condition: 0.72, parts: stockParts(), owned: stockOwned() }],
    active: 0,
    classifieds: [],
    diner: [],
    units: 'mph',
    autoShift: false,
    sound: true,
    music: true,
    log: [secret ? 'Day 1. You found the secret: a stainless DeLorean in the garage and $7,500 in the bank.' : 'Day 1. A rusty Nova, $2,500 and a dream.'],
  };
  g.active = g.cars[0].id;
  refreshDay(g);
  return g;
}

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const g = JSON.parse(raw);
    if (!g || !g.cars) return null;
    g.cars.forEach(migrateCar);
    if (!g.sideBets) makeSideBets(g);
    return g;
  } catch (e) { return null; }
}
export function save(g) {
  try { localStorage.setItem(KEY, JSON.stringify(g)); } catch (e) { /* private mode / sandbox */ }
}
export function wipe() { try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } }

export const activeCar = (g) => g.cars.find((c) => c.id === g.active) || null;

// Older saves only knew the installed tier. Fill in new part slots and the owned-parts inventory.
export function migrateCar(car) {
  car.parts = { ...stockParts(), ...(car.parts || {}) };
  if (!car.owned) car.owned = {};
  if (!car.wear) car.wear = {};
  for (const k of PART_KEYS) {
    const set = new Set([0, ...(car.owned[k] || []), car.parts[k] || 0]);
    car.owned[k] = [...set].sort((a, b) => a - b);
  }
  return car;
}

// ── parts inventory ──
export const ownsPart = (car, k, i) => i === 0 || (car.owned?.[k] || []).includes(i);
// worn parts fetch less second-hand
export const partSellPrice = (k, i, car) => Math.round(((PARTS[k].tiers[i].price || 0) * SELL_RATE * (car ? 0.3 + 0.7 * wearOf(car, k, i) : 1)) / 5) * 5;
export function buyPart(car, k, i) {
  if (!car.owned[k].includes(i)) car.owned[k] = [...car.owned[k], i].sort((a, b) => a - b);
  car.parts[k] = i;
  if (!car.wear) car.wear = {};
  car.wear[`${k}:${i}`] = 1; // brand new
}
export function installPart(car, k, i) { if (ownsPart(car, k, i)) car.parts[k] = i; }
// Sell an owned part. If it was fitted, fall back to the best other part you own.
export function sellPart(car, k, i) {
  if (i === 0 || !ownsPart(car, k, i)) return 0;
  const price = partSellPrice(k, i, car);
  car.owned[k] = car.owned[k].filter((x) => x !== i);
  if (car.wear) delete car.wear[`${k}:${i}`];
  if (car.parts[k] === i) car.parts[k] = Math.max(...car.owned[k]);
  return price;
}

// ── value ──
export function partsValue(car) {
  return PART_KEYS.reduce((s, k) => s + (car.owned?.[k] || [car.parts[k] || 0]).reduce((a, i) => a + (PARTS[k].tiers[i].price || 0) * (0.3 + 0.7 * wearOf(car, k, i)), 0), 0);
}
export function carValue(car) {
  const m = MODELS[car.model];
  return Math.round(m.price * (0.35 + 0.65 * car.condition) + partsValue(car) * 0.55);
}
export function repairCost(car) {
  return Math.round(MODELS[car.model].price * 0.4 * (1 - car.condition) + (car.condition < 1 ? 50 : 0));
}

// cached estimated ET for display + matchmaking
const etCache = new Map();
export function carET(car, dist = QUARTER) {
  const k = JSON.stringify([car.model, car.parts, Math.round(car.condition * 50), dist]);
  if (!etCache.has(k)) etCache.set(k, estimate(buildSpec(car), dist));
  return etCache.get(k);
}

// ── daily refresh ──
const SELLERS = [
  'Runs great, wife says it goes or I go.',
  'Minor rust. Major attitude.',
  'Garage find! Some mice included at no charge.',
  'Never raced. (Raced every Friday.)',
  'Cassette deck works. Only plays Side B.',
  'Moving to Tokyo, must sell FAST.',
  'Neon underglow not included. Feelings hurt.',
  'One owner, a very careful dentist.',
  'Needs TLC and an exorcist.',
  'Fresh paint, fresh tyres, fresh out of patience.',
];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export function refreshDay(g) {
  // classifieds: weighted toward cheaper cars, one dream car sometimes
  const ids = Object.keys(MODELS);
  const list = [];
  const n = 5;
  const pool = ids.filter((m) => m !== 'countach');
  while (list.length < n) {
    const m = Math.random() < 0.12 ? pick(['testarossa', 'countach', 'p930']) : pick(pool);
    if (list.find((l) => l.model === m)) continue;
    const condition = Math.round((0.45 + Math.random() * 0.55) * 100) / 100;
    const base = MODELS[m].price;
    const price = Math.round((base * (0.35 + 0.65 * condition) * (0.85 + Math.random() * 0.3)) / 50) * 50;
    list.push({ id: id(), model: m, color: MODELS[m].color, condition, price, note: pick(SELLERS) });
  }
  // guarantee the DeLorean appears at least every few days
  if (g.day % 3 === 1 && !list.find((l) => l.model === 'delorean')) {
    const condition = 0.55 + Math.random() * 0.35;
    list[list.length - 1] = { id: id(), model: 'delorean', color: 'steel', condition: Math.round(condition * 100) / 100,
      price: Math.round((MODELS.delorean.price * (0.35 + 0.65 * condition)) / 50) * 50, note: 'Stainless. Gull-wing. Doors only stick a little.' };
  }
  g.classifieds = list;

  // diner: show rivals near your level, plus the King once you've earned it
  const tierCap = 1 + Math.min(3, Math.floor(g.beaten.length / 2)) + (g.rep > 8 ? 1 : 0);
  const avail = RIVALS.filter((r) => !r.boss && r.tier <= tierCap + 1);
  const shuffled = avail.sort(() => Math.random() - 0.5).slice(0, 4).sort((a, b) => a.tier - b.tier);
  const lineup = shuffled.map((r) => r.id);
  if (g.beaten.filter((b) => b !== 'king').length >= 6 && !lineup.includes('king')) lineup.push('king');
  g.diner = lineup;

  makeSideBets(g);
}

// side bets: AI-vs-AI matchups between the regulars you can wager on
export function makeSideBets(g) {
  const tierCap = 1 + Math.min(3, Math.floor(g.beaten.length / 2)) + (g.rep > 8 ? 1 : 0);
  const betPool = RIVALS.filter((r) => !r.boss && r.tier <= tierCap + 2);
  // only close matchups are worth betting on: pair racers with similar times
  const pairs = [];
  for (let x = 0; x < betPool.length; x++) for (let y = x + 1; y < betPool.length; y++) {
    const a = betPool[x], b = betPool[y];
    const gap = Math.abs(carET(rivalCar(a)).et - carET(rivalCar(b)).et);
    if (gap < 0.6) pairs.push({ a, b, gap: gap + Math.random() * 0.25 }); // skip mismatches
  }
  pairs.sort((p, q) => p.gap - q.gap);
  const bets = [];
  for (const p of pairs.slice(0, 7).sort(() => Math.random() - 0.5)) {
    if (bets.length >= 3) break;
    if (bets.some((x) => [x.a, x.b].includes(p.a.id) || [x.a, x.b].includes(p.b.id))) continue;
    const [a, b] = Math.random() < 0.5 ? [p.a, p.b] : [p.b, p.a];
    // the last matchup of the day is often a high-stakes road race
    const road = bets.length === 2 ? Math.random() < 0.7 : Math.random() < 0.15;
    bets.push({ id: id(), a: a.id, b: b.id, dist: Math.random() < 0.7 ? QUARTER : HALF, mode: road ? 'road' : 'drag' });
  }
  g.sideBets = bets;
}

export function nextDay(g) {
  g.day++;
  // small daily upkeep
  refreshDay(g);
  g.log.unshift(`Day ${g.day}. New ads in the paper, new faces at the diner.`);
  g.log = g.log.slice(0, 12);
}

// Decimal betting odds for each side of a matchup (house keeps ~8%)
const oddsCache = new Map();
export function matchOdds(bet, rivalById) {
  if (oddsCache.has(bet.id)) return oddsCache.get(bet.id);
  const A = rivalById(bet.a), B = rivalById(bet.b);
  const sA = buildSpec(rivalCar(A)), sB = buildSpec(rivalCar(B));
  const road = bet.mode === 'road';
  const N = road ? 40 : 80; let winsA = 0;
  for (let i = 0; i < N; i++) if (road ? simRoad(sA, sB, A.skill, B.skill) : simDrag(sA, sB, A.skill, B.skill, bet.dist)) winsA++;
  const pA = Math.min(0.94, Math.max(0.06, (winsA + 1) / (N + 2)));
  const price = (p) => Math.max(1.05, Math.round((0.92 / p) * 20) / 20);
  const out = { pA, a: price(pA), b: price(1 - pA) };
  oddsCache.set(bet.id, out);
  return out;
}

export function rivalCar(r) {
  return migrateCar({ id: 'rv-' + r.id, model: r.model, color: r.color, condition: 1, parts: { ...stockParts(), ...r.parts } });
}

export function betOptions(g, r) {
  const base = [150, 300, 600, 1200, 2500, 5000, 10000];
  const cap = Math.min(g.money, r.bank);
  return base.filter((b) => b <= cap && b >= r.tier * 100 && b <= r.tier * 3000);
}

export { PART_KEYS };
