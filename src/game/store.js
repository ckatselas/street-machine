// ─────────────────────────────────────────────────────────────
//  Save game, economy, classifieds, diner line-up
// ─────────────────────────────────────────────────────────────
import { MODELS, PARTS, PART_KEYS, RIVALS, QUARTER, stockParts } from './data.js';
import { buildSpec, estimate } from './physics.js';

const KEY = 'street-machine-save-v1';
let uid = Date.now() % 100000;
const id = () => 'c' + (uid++).toString(36);

export function newGame() {
  const g = {
    money: 2500,
    day: 1,
    rep: 0,
    wins: 0,
    losses: 0,
    beaten: [],
    kingBeaten: false,
    cars: [{ id: id(), model: 'nova', color: 'rust', condition: 0.72, parts: stockParts() }],
    active: 0,
    classifieds: [],
    diner: [],
    units: 'mph',
    autoShift: false,
    sound: true,
    music: true,
    log: ['Day 1. A rusty Nova, $2,500 and a dream.'],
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
    return g && g.cars ? g : null;
  } catch (e) { return null; }
}
export function save(g) {
  try { localStorage.setItem(KEY, JSON.stringify(g)); } catch (e) { /* private mode / sandbox */ }
}
export function wipe() { try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } }

export const activeCar = (g) => g.cars.find((c) => c.id === g.active) || null;

// ── value ──
export function partsValue(car) {
  return PART_KEYS.reduce((s, k) => s + (PARTS[k].tiers[car.parts[k] || 0].price || 0), 0);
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
}

export function nextDay(g) {
  g.day++;
  // small daily upkeep
  refreshDay(g);
  g.log.unshift(`Day ${g.day}. New ads in the paper, new faces at the diner.`);
  g.log = g.log.slice(0, 12);
}

export function rivalCar(r) {
  return { id: 'rv-' + r.id, model: r.model, color: r.color, condition: 1, parts: { ...stockParts(), ...r.parts } };
}

export function betOptions(g, r) {
  const base = [150, 300, 600, 1200, 2500, 5000, 10000];
  const cap = Math.min(g.money, r.bank);
  return base.filter((b) => b <= cap && b >= r.tier * 100 && b <= r.tier * 3000);
}

export { PART_KEYS };
