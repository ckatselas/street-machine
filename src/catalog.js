// Car catalog page — built from the game's own data, physics and sprite code,
// so it always matches what's in the game.
import '@fontsource/press-start-2p/400.css';
import '@fontsource/space-mono/400.css';
import '@fontsource/space-mono/700.css';
import './catalog.css';
import { MODELS, COLORS, QUARTER, HALF } from './game/data.js';
import { buildSpec, estimate, MPH } from './game/physics.js';
import { sideSprite, rearSprite } from './game/sprites.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const flat = (m) => m.make === 'Porsche' || m.make === 'Ferrari';
const engine = (m) => {
  if (m.rotary) return 'Rotary';
  const layout = m.cyl === 4 ? 'I4' : flat(m) ? `Flat-${m.cyl}` : `V${m.cyl}`;
  return layout + (m.turbo ? ' turbo' : '');
};

const grid = document.getElementById('grid');
const cards = Object.entries(MODELS).map(([id, m]) => {
  const car = { model: id, color: m.color, parts: {}, condition: 1 };
  const spec = buildSpec(car);
  const q = estimate(spec, QUARTER), h = estimate(spec, HALF);
  const el = document.createElement('article');
  el.className = 'car';
  el.style.setProperty('--paint', (COLORS[m.color] || COLORS.red).body);
  Object.assign(el.dataset, { year: m.year, price: m.price, hp: m.hp, q: q.et.toFixed(3) });
  el.innerHTML = `
    <header><span class="yr">${m.year}</span><h2>${esc(m.make)} ${esc(m.name)}</h2><span class="price">$${m.price.toLocaleString('en-US')}</span></header>
    <div class="pics">
      <figure class="side"><img alt="${esc(m.name)} side view" width="372" height="138"><figcaption>Side</figcaption></figure>
      <figure class="rear"><img alt="${esc(m.name)} rear view" width="192" height="120"><figcaption>Rear</figcaption></figure>
    </div>
    <p class="blurb">${esc(m.blurb)}</p>
    <dl class="specs">
      <div><dt>Power</dt><dd>${m.hp} hp</dd></div>
      <div><dt>Peak power</dt><dd>${m.peak.toLocaleString('en-US')} rpm</dd></div>
      <div><dt>Redline</dt><dd>${m.redline.toLocaleString('en-US')} rpm</dd></div>
      <div><dt>Weight</dt><dd>${m.kg.toLocaleString('en-US')} kg</dd></div>
      <div><dt>hp / tonne</dt><dd>${Math.round(m.hp / (m.kg / 1000))}</dd></div>
      <div><dt>Engine</dt><dd>${engine(m)}</dd></div>
      <div><dt>Drive</dt><dd>${m.drive}</dd></div>
      <div><dt>Gearbox</dt><dd>${m.gears.length}-speed · ${m.final}</dd></div>
      <div class="hl"><dt>¼ mile</dt><dd>${q.et.toFixed(2)}s @ ${Math.round(q.trap * MPH)} mph</dd></div>
      <div class="hl"><dt>½ mile</dt><dd>${h.et.toFixed(2)}s @ ${Math.round(h.trap * MPH)} mph</dd></div>
    </dl>`;
  const [sideImg, rearImg] = el.querySelectorAll('img');
  sideImg.src = sideSprite(car).toDataURL();
  rearImg.src = rearSprite(car).toDataURL();
  return el;
});

const order = {
  year: (a, b) => a.dataset.year - b.dataset.year || a.dataset.price - b.dataset.price,
  price: (a, b) => a.dataset.price - b.dataset.price,
  hp: (a, b) => b.dataset.hp - a.dataset.hp,
  q: (a, b) => a.dataset.q - b.dataset.q,
};
const buttons = document.querySelectorAll('.bar button');
const apply = (k) => {
  cards.slice().sort(order[k]).forEach((c) => grid.appendChild(c));
  buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.sort === k)));
};
buttons.forEach((b) => b.addEventListener('click', () => apply(b.dataset.sort)));
apply('year');
