// ─────────────────────────────────────────────────────────────
//  STREET MACHINE — game data: cars, parts, rivals
// ─────────────────────────────────────────────────────────────

// Gear sets (ratios). Final drive lives on the car.
const G4 = [2.88, 1.91, 1.33, 1.0];
const G5 = [3.35, 2.06, 1.39, 1.0, 0.82];
const G5E = [3.08, 1.89, 1.33, 1.0, 0.8];

// side: body archetype for the pixel side-view sprite
// rear: style hints for the race (rear-view) sprite
export const MODELS = {
  nova: {
    name: 'Nova 305', make: 'Chevrolet', year: 1978, price: 1800,
    hp: 145, peak: 4200, redline: 5000, kg: 1640, gears: G4, final: 2.73, drive: 'RWD', cda: 0.86, cyl: 8,
    side: 'notch', rear: { w: 40, lights: 'square', spoiler: 'none' }, color: 'rust',
    blurb: 'Rusty, trusty, and slower than a dial-up modem. Everybody starts somewhere.',
  },
  omni: {
    name: 'Omni GLH', make: 'Dodge', year: 1984, price: 4200,
    hp: 110, peak: 5600, redline: 6200, kg: 980, gears: G5, final: 3.5, drive: 'FWD', cda: 0.7, cyl: 4,
    side: 'hatch', rear: { w: 36, lights: 'strip', spoiler: 'lip' }, color: 'black',
    blurb: 'A tiny hatch that punches way above its weight class.',
  },
  ae86: {
    name: 'Corolla GT-S AE86', make: 'Toyota', year: 1985, price: 5200,
    hp: 112, peak: 6600, redline: 7600, kg: 950, gears: G5, final: 4.3, drive: 'RWD', cda: 0.66, cyl: 4,
    side: 'hatch', rear: { w: 36, lights: 'strip', spoiler: 'lip' }, color: 'panda', popups: true,
    blurb: 'Two-tone, pop-up lights, screams to 7,600. Mountain-pass legend.',
  },
  rx7: {
    name: 'RX-7', make: 'Mazda', year: 1979, price: 5600,
    hp: 100, peak: 6000, redline: 7000, kg: 1050, gears: G5, final: 3.9, drive: 'RWD', cda: 0.62, cyl: 2, rotary: true,
    side: 'wedge', rear: { w: 38, lights: 'strip', spoiler: 'none' }, color: 'red', popups: true,
    blurb: 'Rotary buzz-saw. Light, slippery and loves to rev.',
  },
  delorean: {
    name: 'DMC-12', make: 'DeLorean', year: 1981, price: 9800,
    hp: 130, peak: 5500, redline: 6000, kg: 1230, gears: G5E, final: 3.44, drive: 'RWD', cda: 0.68, cyl: 6,
    side: 'delorean', rear: { w: 40, lights: 'grille', spoiler: 'none', louvers: true }, color: 'steel', gullwing: true,
    blurb: 'Brushed stainless, gull-wing doors, rear louvers. Stock it is all show — build it and it is all go.',
  },
  transam: {
    name: 'Firebird Trans Am 6.6', make: 'Pontiac', year: 1977, price: 7400,
    hp: 200, peak: 3600, redline: 4800, kg: 1650, gears: G4, final: 3.23, drive: 'RWD', cda: 0.8, cyl: 8,
    side: 'muscle', rear: { w: 42, lights: 'blackout', spoiler: 'duck' }, color: 'blackgold', scoop: true,
    blurb: 'Black and gold, shaker scoop, T-tops. Torque for days.',
  },
  monte: {
    name: 'Monte Carlo SS', make: 'Chevrolet', year: 1984, price: 8200,
    hp: 180, peak: 4000, redline: 5000, kg: 1560, gears: G4, final: 3.42, drive: 'RWD', cda: 0.82, cyl: 8,
    side: 'notch', rear: { w: 42, lights: 'square', spoiler: 'duck' }, color: 'white',
    blurb: 'Stock-car swagger for the street. Big trunk spoiler, bigger attitude.',
  },
  mclarenf1: {
    name: 'F1', make: 'McLaren', year: 1992, price: 970000, rare: true,
    hp: 618, peak: 7400, redline: 7500, kg: 1140, gears: [3.23, 2.19, 1.71, 1.39, 1.16, 0.93], final: 2.37, drive: 'RWD', cda: 0.6, cyl: 12,
    side: 'mid', rear: { w: 46, lights: 'grille', spoiler: 'lip' }, color: 'pearl',
    blurb: 'Carbon-fibre tub, a central driving seat, a 6.1-litre V12 behind you and gold foil lining the engine bay. Only 106 were ever built, and this one is not for sale.',
  },
  gtho: {
    name: 'Falcon XY GTHO Phase III', make: 'Ford', year: 1971, price: 120000, rare: true,
    hp: 300, peak: 5400, redline: 6150, kg: 1524, gears: [2.78, 1.93, 1.36, 1.0], final: 3.5, drive: 'RWD', cda: 0.84, cyl: 8,
    side: 'sedan', rear: { w: 44, lights: 'square', spoiler: 'duck' }, color: 'gtored',
    blurb: 'The 1971 Bathurst homologation special: 351 Cleveland, Top Loader four-speed, 6,150 rpm limiter. Only 300 were built, it cost about $5,250 new, and it was once called the fastest four-door on earth.',
  },
  falcon: {
    name: 'Falcon XE ESP 5.8', make: 'Ford', year: 1982, price: 8800,
    hp: 200, peak: 4400, redline: 5000, kg: 1400, gears: [2.46, 1.78, 1.27, 1.0], final: 3.23, drive: 'RWD', cda: 0.82, cyl: 8,
    side: 'sedan', rear: { w: 44, lights: 'fluted', spoiler: 'lip' }, color: 'gunmetal',
    blurb: 'European Sports Pack, 351 Cleveland V8, four on the floor. Australia\'s last V8 Falcon for nearly a decade, and only a few hundred were built.',
  },
  camaro: {
    name: 'Camaro IROC-Z', make: 'Chevrolet', year: 1985, price: 11500,
    hp: 215, peak: 4400, redline: 5200, kg: 1500, gears: G5, final: 3.27, drive: 'RWD', cda: 0.72, cyl: 8,
    side: 'muscle', rear: { w: 42, lights: 'bar', spoiler: 'lip' }, color: 'teal', stripe: true,
    blurb: 'Tuned port injection and a mullet-friendly hatch. Peak 1985.',
  },
  mustang: {
    name: 'Mustang GT 5.0', make: 'Ford', year: 1987, price: 12500,
    hp: 225, peak: 4200, redline: 5600, kg: 1440, gears: G5, final: 3.08, drive: 'RWD', cda: 0.76, cyl: 8,
    side: 'fox', rear: { w: 40, lights: 'cheese', spoiler: 'lip' }, color: 'red',
    blurb: 'The Five-Point-Oh. Light, cheap to build, endless parts.',
  },
  zx: {
    name: '300ZX Turbo', make: 'Nissan', year: 1984, price: 13800,
    hp: 200, peak: 5200, redline: 6200, kg: 1430, gears: G5, final: 3.7, drive: 'RWD', cda: 0.62, cyl: 6, turbo: true,
    side: 'wedge', rear: { w: 40, lights: 'bar', spoiler: 'lip' }, color: 'silverblue', popups: true,
    blurb: 'Digital dash, T-tops and a boosted V6. Pure 1984 tech.',
  },
  vette: {
    name: 'Corvette C4', make: 'Chevrolet', year: 1984, price: 17500,
    hp: 230, peak: 4200, redline: 5300, kg: 1450, gears: G4, final: 3.31, drive: 'RWD', cda: 0.62, cyl: 8,
    side: 'vette', rear: { w: 42, lights: 'quad', spoiler: 'none' }, color: 'yellow', popups: true,
    blurb: 'Liquid-crystal dash, clamshell hood, round quad taillights.',
  },
  gnx: {
    name: 'Grand National GNX', make: 'Buick', year: 1987, price: 26000,
    hp: 276, peak: 4400, redline: 5200, kg: 1610, gears: G4, final: 3.42, drive: 'RWD', cda: 0.84, cyl: 6, turbo: true,
    side: 'notch', rear: { w: 42, lights: 'bar', spoiler: 'none' }, color: 'black',
    blurb: 'All-black turbo V6. Embarrassed every Ferrari of its day.',
  },
  p930: {
    name: '911 Turbo (930)', make: 'Porsche', year: 1979, price: 34000,
    hp: 300, peak: 5500, redline: 6800, kg: 1300, gears: [3.18, 1.83, 1.26, 0.96], final: 4.22, drive: 'RWD', cda: 0.66, cyl: 6, turbo: true,
    side: 'round', rear: { w: 42, lights: 'bar', spoiler: 'whale' }, color: 'guards',
    blurb: 'The widow-maker. Whale tail, flared hips and savage turbo lag.',
  },
  testarossa: {
    name: 'Testarossa', make: 'Ferrari', year: 1985, price: 68000,
    hp: 385, peak: 6300, redline: 7000, kg: 1510, gears: [3.14, 2.08, 1.55, 1.2, 0.97], final: 3.21, drive: 'RWD', cda: 0.64, cyl: 12,
    side: 'testa', rear: { w: 46, lights: 'grille', spoiler: 'none' }, color: 'red', popups: true,
    blurb: 'Side strakes, flat-12, white loafers sold separately.',
  },
  countach: {
    name: 'Countach LP5000 QV', make: 'Lamborghini', year: 1985, price: 92000,
    hp: 449, peak: 7000, redline: 7500, kg: 1450, gears: [2.23, 1.48, 1.06, 0.84, 0.68], final: 4.09, drive: 'RWD', cda: 0.7, cyl: 12,
    side: 'countach', rear: { w: 46, lights: 'square', spoiler: 'wing' }, color: 'white',
    blurb: 'The bedroom-poster car. Scissor doors, giant wing, zero rear visibility.',
  },
};

export const COLORS = {
  rust: { body: '#a0522d', dark: '#6b3410', lite: '#d2875a' },
  black: { body: '#2b2b3a', dark: '#14141f', lite: '#5d5d7a', accent: '#ff3366' },
  panda: { body: '#f2f2f2', dark: '#2b2b3a', lite: '#ffffff', twoTone: true },
  red: { body: '#e8203a', dark: '#8a0f20', lite: '#ff7b8a' },
  steel: { body: '#b8c0c8', dark: '#7c8590', lite: '#eef2f6', brushed: true },
  blackgold: { body: '#1d1d28', dark: '#0c0c14', lite: '#4a4a60', accent: '#f0c040' },
  white: { body: '#ecebf2', dark: '#a3a2b4', lite: '#ffffff', accent: '#2a7bff' },
  teal: { body: '#13b5a8', dark: '#0a6e66', lite: '#7ff0e4', accent: '#f2f2f2' },
  silverblue: { body: '#8ea3c4', dark: '#4e5f80', lite: '#d3e0f5', accent: '#283a5e' },
  yellow: { body: '#ffd21f', dark: '#b08a00', lite: '#fff2a0' },
  guards: { body: '#c8102e', dark: '#7a0a1c', lite: '#ff6a7e' },
  gtored: { body: '#cc1a1a', dark: '#7a0b0b', lite: '#ff6a5c', accent: '#14141c' },
  // pearlescent white: shimmers pink → cyan across the body
  pearl: { body: '#f3eef6', dark: '#b7aec8', lite: '#ffffff', pearl: true },
  vermilion: { body: '#e8471c', dark: '#8f230a', lite: '#ff9466', accent: '#14141c' },
  // XE ESP factory look: gunmetal with a yellow pinstripe
  gunmetal: { body: '#4c515b', dark: '#2c2f36', lite: '#858b97', accent: '#f2c230' },
  espgrey: { body: '#9aa0aa', dark: '#5e636e', lite: '#d6dbe3' },
  burntorange: { body: '#c8561e', dark: '#7e300c', lite: '#f0965e' },
  // paint shop options
  hotpink: { body: '#ff2fa0', dark: '#a0105e', lite: '#ff9ad2' },
  laser: { body: '#00e5ff', dark: '#007f99', lite: '#a8f7ff' },
  grape: { body: '#7a2cff', dark: '#3e0f99', lite: '#c19bff' },
  lime: { body: '#7dff3a', dark: '#3a9910', lite: '#d0ffb0' },
  sunset: { body: '#ff7a1f', dark: '#a6420a', lite: '#ffc08a' },
};

export const PAINTS = [
  { id: 'hotpink', name: 'Hot Pink' },
  { id: 'laser', name: 'Laser Cyan' },
  { id: 'grape', name: 'Grape Soda' },
  { id: 'lime', name: 'Toxic Lime' },
  { id: 'sunset', name: 'Sunset Orange' },
  { id: 'black', name: 'Midnight Black' },
  { id: 'white', name: 'Miami White' },
  { id: 'red', name: 'Rosso Red' },
  { id: 'pearl', name: 'Pearl White' },
];
export const PAINT_PRICE = 400;

// Parts — level 0 is always stock.
export const PARTS = {
  engine: {
    label: 'Engine',
    tiers: [
      { name: 'Stock Motor', price: 0 },
      { name: 'Street Cam', price: 650, hp: 1.1 },
      { name: 'Ported Heads + Race Cam', price: 1900, hp: 1.22, rev: 300 },
      { name: 'Fully Built Bottom End', price: 5200, hp: 1.4, rev: 700, peak: 400 },
    ],
  },
  induction: {
    label: 'Induction',
    tiers: [
      { name: 'Stock Intake', price: 0 },
      { name: 'Big 4-Barrel / Cold Air', price: 700, hp: 1.07 },
      { name: 'Turbo Kit', price: 4400, hp: 1.3, peak: 250, lag: true },
      { name: 'Roots Blower', price: 6800, hp: 1.36 },
      { name: 'Quantum Overdrive', price: 9500, hp: 1.42, peak: 300, rev: 200, only: 'delorean', look: 'quantum' },
    ],
  },
  exhaust: {
    label: 'Exhaust',
    tiers: [
      { name: 'Stock Muffler', price: 0 },
      { name: 'Tube Headers', price: 450, hp: 1.05 },
      { name: 'Headers + Glasspacks', price: 1150, hp: 1.09, loud: true },
    ],
  },
  tires: {
    label: 'Tires',
    tiers: [
      { name: 'Bald Stockers', price: 0, grip: 0.8 },
      { name: 'Performance Radials', price: 500, grip: 0.95 },
      { name: 'Drag Radials', price: 1350, grip: 1.12 },
      { name: 'Racing Slicks', price: 2700, grip: 1.32 },
    ],
  },
  trans: {
    label: 'Gearbox',
    tiers: [
      { name: 'Stock Box', price: 0, shift: 0.5 },
      { name: 'Short Shifter', price: 600, shift: 0.3 },
      { name: 'Close-Ratio Race Box', price: 2600, shift: 0.24, close: true },
    ],
  },
  nitrous: {
    label: 'Nitrous',
    tiers: [
      { name: 'No Juice', price: 0 },
      { name: 'Nitrous 75 Shot', price: 1500, nos: 75, dur: 3.5 },
      { name: 'Nitrous 150 Shot', price: 3600, nos: 150, dur: 3.2 },
    ],
  },
  weight: {
    label: 'Weight',
    tiers: [
      { name: 'Full Interior', price: 0 },
      { name: 'Gutted Interior', price: 800, kg: 0.93 },
      { name: 'Fiberglass Panels', price: 3200, kg: 0.85 },
    ],
  },
  // ── MODS: bodywork & chassis. These change how the car looks AND drives ──
  // cda: drag multiplier · cl: downforce area (m²) · gripMul · kgAdd · hp · axle (launch weight transfer)
  aero: {
    label: 'Spoiler', group: 'mods',
    tiers: [
      { name: 'Factory Tail', price: 0 },
      { name: 'Lip Spoiler', price: 350, cda: 0.99, cl: 0.18, look: 'lip' },
      { name: 'Ducktail', price: 650, cl: 0.4, look: 'duck' },
      { name: 'Rear Wing', price: 1500, cda: 1.04, cl: 1.0, look: 'wing' },
      { name: 'Pro-Street Big Wing', price: 2800, cda: 1.07, cl: 1.7, look: 'bigwing' },
    ],
  },
  kit: {
    label: 'Body Kit', group: 'mods',
    tiers: [
      { name: 'Factory Body', price: 0 },
      { name: 'Front Air Dam', price: 450, cda: 0.96, cl: 0.12, look: 'dam' },
      { name: 'Ground Effects Kit', price: 1700, cda: 0.91, cl: 0.3, kgAdd: 12, look: 'skirts' },
      { name: 'Wide-Body Flares', price: 3300, cda: 1.03, gripMul: 1.08, kgAdd: 22, look: 'flares' },
    ],
  },
  hood: {
    label: 'Hood', group: 'mods',
    tiers: [
      { name: 'Factory Hood', price: 0 },
      { name: 'Fiberglass Hood', price: 700, kgAdd: -18, look: 'flat' },
      { name: 'Cowl Induction Hood', price: 950, hp: 1.03, look: 'cowl' },
      { name: 'Carbon Scoop Hood', price: 2300, hp: 1.04, kgAdd: -22, cda: 1.01, look: 'scoop' },
    ],
  },
  wheels: {
    label: 'Wheels', group: 'mods',
    tiers: [
      { name: 'Factory Wheels', price: 0 },
      { name: 'Chrome Deep-Dish', price: 800, kgAdd: 18, look: 'deepdish' },
      { name: 'Lightweight Mesh', price: 1500, kgAdd: -32, look: 'mesh' },
      { name: 'Forged Racing 5-Spoke', price: 2900, kgAdd: -58, look: 'race' },
    ],
  },
  suspension: {
    label: 'Suspension', group: 'mods',
    tiers: [
      { name: 'Factory Springs', price: 0 },
      { name: 'Lowering Springs', price: 500, cda: 0.97, axle: -0.02, look: 'low' },
      { name: 'Coilovers', price: 1300, cda: 0.97, gripMul: 1.03, look: 'low' },
      { name: 'Drag Suspension', price: 1800, axle: 0.08, look: 'rake' },
    ],
  },
};
// Every non-mod part is in the "perf" group
for (const k of Object.keys(PARTS)) if (!PARTS[k].group) PARTS[k].group = 'perf';
export const PART_KEYS = Object.keys(PARTS);
export const PERF_KEYS = PART_KEYS.filter((k) => PARTS[k].group === 'perf');
export const MOD_KEYS = PART_KEYS.filter((k) => PARTS[k].group === 'mods');
export const stockParts = () => Object.fromEntries(PART_KEYS.map((k) => [k, 0]));
export const stockOwned = () => Object.fromEntries(PART_KEYS.map((k) => [k, [0]]));
export const SELL_RATE = 0.5;

// Rivals hanging out at the Neon Diner. tier 1 (easy) → 5 (boss)
export const RIVALS = [
  { id: 'sal', name: 'Sal "Rust Bucket" Moreno', tier: 1, model: 'nova', parts: { tires: 1 }, skill: 0.35, bank: 1200, color: 'rust',
    lines: ['My Nova\'s got character. Mostly rust, but character.', 'You look like you need a lesson, pal.'] },
  { id: 'debbie', name: 'Debbie Laserbeam', tier: 1, model: 'omni', parts: { exhaust: 1, aero: 1, wheels: 2 }, skill: 0.5, bank: 1500, color: 'hotpink',
    lines: ['Like, totally ready to smoke you.', 'Gag me with a spoon — is THAT your ride?'] },
  { id: 'kimiko', name: 'Kimiko "Apex" Sato', tier: 2, model: 'ae86', parts: { engine: 1, tires: 2, weight: 1, suspension: 2, wheels: 2 }, skill: 0.75, bank: 2500, color: 'panda',
    lines: ['I don\'t brake for straight lines.', 'My car weighs less than your ego.'] },
  { id: 'chip', name: 'Chip Neon', tier: 2, model: 'rx7', parts: { engine: 1, exhaust: 2, tires: 1, aero: 3, kit: 1 }, skill: 0.6, bank: 2800, color: 'laser',
    lines: ['Brap brap brap! That\'s rotary for "you lose".', 'Radical. Totally radical. Let\'s go.'] },
  { id: 'duke', name: 'Big Earl Duke', tier: 2, model: 'transam', parts: { exhaust: 1, wheels: 1 }, skill: 0.55, bank: 3500, color: 'blackgold',
    lines: ['Gold birds don\'t lose to tin cans, son.', 'This bird eats imports for breakfast.'] },
  { id: 'condor', name: 'Condor', tier: 3, model: 'falcon', parts: { engine: 2, exhaust: 2, tires: 2, trans: 1, suspension: 3 }, skill: 0.8, bank: 8000, color: 'gunmetal',
    lines: ['Last of the Aussie V8s, mate. Built on a Tuesday, still hungry.', 'Reckon you just got Condored.'] },
  { id: 'roxanne', name: 'Roxanne Redline', tier: 3, model: 'camaro', parts: { engine: 1, induction: 1, exhaust: 1, tires: 2, kit: 2, suspension: 1 }, skill: 0.7, bank: 5000, color: 'teal',
    lines: ['My hair is bigger than your horsepower.', 'Hope you brought cab fare home.'] },
  { id: 'vinnie', name: 'Vinnie Vapor', tier: 3, model: 'mustang', parts: { engine: 2, induction: 1, exhaust: 2, tires: 2, trans: 1, hood: 2, wheels: 3 }, skill: 0.72, bank: 6000, color: 'red',
    lines: ['Five-oh, baby. Five. Oh.', 'I got more pony than a carousel.'] },
  { id: 'nikki', name: 'Nikki Nightshift', tier: 3, model: 'delorean', parts: { engine: 2, induction: 2, tires: 2, trans: 1, wheels: 2, suspension: 3 }, skill: 0.75, bank: 6500, color: 'steel',
    lines: ['Stainless steel and a turbo. Don\'t blink.', 'Doors go up, you go down.'] },
  { id: 'tony', name: 'Turbo Tony Castellano', tier: 4, model: 'gnx', parts: { engine: 2, induction: 1, exhaust: 2, tires: 3, trans: 1, kit: 3, suspension: 3 }, skill: 0.82, bank: 12000, color: 'black',
    lines: ['All black, all boost, all business.', 'Spool up, shut up, line up.'] },
  { id: 'helga', name: 'Helga von Boost', tier: 4, model: 'p930', parts: { engine: 1, exhaust: 2, tires: 3, nitrous: 1, kit: 3 }, skill: 0.85, bank: 15000, color: 'guards',
    lines: ['The whale tail is not for decoration.', 'Today you learn what turbo lag feels like.'] },
  { id: 'rico', name: 'Rico Sterling', tier: 4, model: 'testarossa', parts: { exhaust: 2, tires: 2, wheels: 1 }, skill: 0.8, bank: 20000, color: 'white',
    lines: ['Pastel suit, no socks, twelve cylinders.', 'Miami called. It wants its loser back.'] },
  { id: 'mags', name: 'Mags Montoya', tier: 4, model: 'vette', parts: { engine: 3, induction: 2, exhaust: 2, tires: 3, trans: 1, kit: 2, wheels: 3 }, skill: 0.86, bank: 18000, color: 'sunset',
    lines: ['Fibreglass and fury, sweetheart.', 'Plastic car, steel nerves. You blinked.'] },
  // ── tier 5: the gatekeepers. Beat them and the King takes notice ──
  { id: 'blade', name: 'Johnny Blade', tier: 5, model: 'mustang', parts: { engine: 3, induction: 3, exhaust: 2, tires: 3, trans: 2, nitrous: 2, weight: 2, hood: 3 }, skill: 0.88, bank: 25000, color: 'black',
    lines: ['Every bolt on this pony is a race part.', 'Cut you loose at the eighth-mile, kid.'] },
  { id: 'dash', name: 'Dash Delgado', tier: 5, model: 'gnx', parts: { engine: 3, induction: 3, exhaust: 2, tires: 3, trans: 2, nitrous: 1, weight: 1, suspension: 3 }, skill: 0.9, bank: 30000, color: 'grape',
    lines: ['Boost is a hell of a drug.', 'I don\'t lift. I don\'t brake. I don\'t lose.'] },
  { id: 'lola', name: 'Lola Starburst', tier: 5, model: 'testarossa', parts: { engine: 2, induction: 2, exhaust: 2, tires: 3, trans: 2, nitrous: 1, aero: 2 }, skill: 0.9, bank: 35000, color: 'hotpink',
    lines: ['Twelve cylinders and a manicure. Try to keep up.', 'Darling, you were never in this race.'] },
  // ── tier 6: Legends. They only show up once you've dethroned the King ──
  { id: 'maria', name: 'Mach Maria', tier: 6, legend: true, model: 'p930', parts: { engine: 3, induction: 3, exhaust: 2, tires: 3, trans: 2, nitrous: 2, weight: 2, kit: 3, wheels: 3, hood: 3, suspension: 3, aero: 3 }, skill: 0.96, bank: 75000, color: 'laser',
    lines: ['So you beat the King. Cute. Now meet the people he was scared of.', 'I drive this thing backwards faster than you drive forwards.'] },
  { id: 'phantom', name: 'The Stainless Phantom', tier: 6, legend: true, model: 'delorean', parts: { engine: 3, induction: 4, exhaust: 2, tires: 3, trans: 2, nitrous: 2, weight: 2, kit: 3, aero: 3, wheels: 3, hood: 3, suspension: 3 }, skill: 0.96, bank: 80000, color: 'steel',
    lines: ['Nobody sees me coming. Nobody sees me leave.', 'Stainless steel doesn\'t rust. Neither do I.'] },
  { id: 'robbo', name: 'Robbo', tier: 6, legend: true, model: 'gtho', parts: { engine: 3, induction: 2, exhaust: 2, tires: 3, trans: 2, nitrous: 2, weight: 2, kit: 1, suspension: 3, wheels: 3 }, skill: 0.95, bank: 70000, color: 'gtored',
    lines: ['Had this beast since Bathurst week. Never been beaten on a Saturday night.', 'Get a dog up ya, mate. That was a hiding.'] },
  { id: 'kelvin', name: 'Zero Kelvin', tier: 6, legend: true, roadOnly: true, model: 'mclarenf1', parts: { engine: 1, exhaust: 2, tires: 3, trans: 2, aero: 3, kit: 2, wheels: 3, suspension: 2 }, skill: 0.97, bank: 100000, color: 'pearl',
    lines: ['Absolute zero. That\'s your chance tonight.', 'The fastest thing on these streets. Ask anyone still breathing hard.'] },
  { id: 'king', name: 'THE MIDNIGHT KING', tier: 5, model: 'countach', parts: { engine: 3, induction: 1, exhaust: 2, tires: 3, trans: 2, aero: 3, kit: 2 }, skill: 0.93, bank: 50000, color: 'grape', boss: true,
    lines: ['Nobody has taken my crown. Nobody ever will.', 'Race for pinks or don\'t waste my night.'] },
];

export const QUARTER = 402.34;
export const HALF = 804.67;
