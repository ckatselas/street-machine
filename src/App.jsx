import { useEffect, useRef, useState } from 'react';
import { MODELS, PARTS, PART_KEYS, PERF_KEYS, MOD_KEYS, RIVALS, QUARTER, HALF, PAINTS, PAINT_PRICE, COLORS, stockParts, stockOwned } from './game/data.js';
import { newGame, load, save, wipe, activeCar, carValue, repairCost, carET, refreshDay, nextDay, rivalCar, betOptions, matchOdds, wearRival, freshRival, rivalCanRace, rivalRisks, playerOdds, regularsBeaten, kingReady, GATEKEEPERS, pinkRefuseChance, pinksRefused, rollPinks, refusalLine, ownsPart, buyPart, installPart, sellPart, partSellPrice } from './game/store.js';
import { buildSpec, MPH } from './game/physics.js';
import { sideSpriteURL } from './game/sprites.js';
import { Audio, Music, Sfx } from './game/audio.js';
import Race from './components/Race.jsx';
import SceneView from './components/SceneView.jsx';
import { WEAR_KEYS, LABEL, wears, wearOf, setWear, failChance, isBroken, brokenCritical, canRepair, repairCostPart, replaceCostPart, applyRaceWear, randomiseWear } from './game/wear.js';

const money = (n) => '$' + Math.round(n).toLocaleString('en-US');
const rivalById = (id) => RIVALS.find((r) => r.id === id);

function CarPic({ car, big }) {
  return <img className={'carpic' + (big ? ' big' : '')} src={sideSpriteURL(car)} alt={MODELS[car.model].name} draggable={false} />;
}

function Stats({ car, units }) {
  const spec = buildSpec(car);
  const q = carET(car, QUARTER);
  const k = units === 'kmh' ? 3.6 : MPH;
  return (
    <div className="stats">
      <div><b>{Math.round(spec.hp)}</b><span>HP</span></div>
      <div><b>{Math.round(spec.kg)}</b><span>KG</span></div>
      <div><b>{q.et.toFixed(2)}</b><span>¼ MILE</span></div>
      <div><b>{Math.round(q.trap * k)}</b><span>{units === 'kmh' ? 'KM/H' : 'MPH'} TRAP</span></div>
    </div>
  );
}

function Bar({ v, max = 1, col = 'var(--cyan)' }) {
  return <div className="bar"><div style={{ width: `${Math.max(0, Math.min(1, v / max)) * 100}%`, background: col }} /></div>;
}

export default function App() {
  const [g, setG] = useState(() => load());
  const [screen, setScreen] = useState('title');
  const [toast, setToast] = useState(null);
  const [challenge, setChallenge] = useState(null); // { rival, stake, pinks, dist }
  const [wager, setWager] = useState(null); // side bet: { bet, pick, stake, odds }
  const [betResult, setBetResult] = useState(null);
  const [result, setResult] = useState(null);
  const [partCat, setPartCat] = useState('engine');
  const [partGroup, setPartGroup] = useState('perf');
  const [garageTab, setGarageTab] = useState('health');
  const sunHeld = useRef(false); // secret: hold the sun while tapping NEW GAME
  const sunUpAt = useRef(0);       // when the sun was last released (iOS can cancel a held touch)
  const newHandled = useRef(false); // stops a touch-triggered NEW GAME firing twice
  const sunActive = () => sunHeld.current || performance.now() - sunUpAt.current < 400;
  const sunDown = () => { sunHeld.current = true; setSunGlow(true); };
  const sunUp = () => { if (sunHeld.current) sunUpAt.current = performance.now(); sunHeld.current = false; setSunGlow(false); };
  const [sunGlow, setSunGlow] = useState(false);
  // desktop version of the secret: hold ~ (the Backquote key) while clicking NEW GAME
  useEffect(() => {
    const set = (v) => (v ? sunDown() : sunUp());
    const down = (e) => { if (e.code === 'Backquote' || e.key === '~' || e.key === '`') set(true); };
    const up = (e) => { if (e.code === 'Backquote' || e.key === '~' || e.key === '`') set(false); };
    const blur = () => set(false);
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', blur);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur); };
  }, []);
  const [armed, setArmed] = useState(null); // two-tap confirm (no native dialogs)
  useEffect(() => { if (!armed) return; const t = setTimeout(() => setArmed(null), 3000); return () => clearTimeout(t); }, [armed]);
  const twoTap = (key, fn) => { if (armed === key) { setArmed(null); fn(); } else { setArmed(key); Sfx.click(); } };

  // every screen opens at the top, however you got there
  useEffect(() => { window.scrollTo(0, 0); }, [screen]);

  // persist on every change
  useEffect(() => { if (g) save(g); }, [g]);
  useEffect(() => { Audio.setSettings({ sound: g?.sound ?? true, music: g?.music ?? true }); }, [g?.sound, g?.music]);
  useEffect(() => {
    if (screen === 'race') return;
    if (screen === 'title') Music.play('title');
    else if (screen === 'diner' || screen === 'challenge') Music.play('diner');
    else if (screen !== 'result') Music.play('title');
  }, [screen]);

  const update = (fn) => setG((prev) => { const n = structuredClone(prev); fn(n); return n; });
  const say = (text, bad) => { setToast({ text, bad, k: Math.random() }); bad ? Sfx.error() : null; };
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 2200); return () => clearTimeout(t); }, [toast]);
  const go = (s) => { Sfx.click(); setScreen(s); window.scrollTo(0, 0); };

  const car = g ? activeCar(g) : null;

  // ── TITLE ───────────────────────────────────────────────
  if (screen === 'title' || !g) {
    const onNew = () => (g ? twoTap('new', () => start(true)) : start(true));
    const start = (fresh) => {
      Audio.unlock();
      Sfx.click();
      const secret = sunActive();
      if (fresh || !g) { wipe(); setG(newGame(secret)); }
      if ((fresh || !g) && secret) { Sfx.buy(); setTimeout(() => Sfx.warp(), 250); }
      Music.play('title');
      setScreen('hub');
    };
    return (
      <div className="screen title-screen">
        <div className={'sun' + (sunGlow ? ' held' : '')}
          onPointerDown={sunDown} onPointerUp={sunUp} onPointerCancel={sunUp}
          onTouchStart={sunDown} onTouchEnd={sunUp} onTouchCancel={sunUp}
          onContextMenu={(e) => e.preventDefault()} />
        <div className="grid-floor" />
        <div className="logo">
          <div className="logo-top">STREET</div>
          <div className="logo-bot">MACHINE</div>
          <div className="logo-tag">★ BUY · BUILD · RACE · 1985 ★</div>
        </div>
        <div className="title-menu">
          {g && <button className="btn big" onClick={() => start(false)}>CONTINUE</button>}
          <button className={'btn big' + (g ? ' alt' : '')}
            onClick={() => { if (newHandled.current) return; onNew(); }}
            onPointerUp={(e) => {
              // iOS won't send a click for a tap while another finger is on the screen,
              // so a touch on NEW GAME while the sun is held is handled right here.
              if (e.pointerType !== 'touch' || !sunActive()) return;
              newHandled.current = true; setTimeout(() => { newHandled.current = false; }, 700);
              onNew();
            }}>{armed === 'new' ? 'WIPE SAVE? TAP AGAIN' : 'NEW GAME'}</button>
          <p className="hint blink">TAP TO START · SOUND ON</p>
          <a className="catalog-link" href="./catalog.html">🚗 CAR CATALOG</a>
          <p className="fine">Tip: on iPhone, Share → Add to Home Screen to play full screen.</p>
          {/* eslint-disable-next-line no-undef */}
          <p className="fine build">build {typeof __BUILD__ !== 'undefined' ? __BUILD__ : 'dev'}</p>
        </div>
      </div>
    );
  }

  // ── WATCH (side bet race) ───────────────────────────────
  if (screen === 'watch' && wager) {
    // the camera rides with the driver you backed: they're always "A" (the chase car)
    const A = rivalById(wager.pick === 'a' ? wager.bet.a : wager.bet.b);
    const B = rivalById(wager.pick === 'a' ? wager.bet.b : wager.bet.a);
    return (
      <Race car={rivalCar(A, g)} rival={B} rivalCar={rivalCar(B, g)} dist={wager.bet.dist} mode={wager.bet.mode || 'drag'} units={g.units} autoShift={false}
        spectate={{ nameA: A.name, nameB: B.name, skillA: A.skill, bet: wager }}
        onDone={(res) => {
          const won = res.won; // A (your pick) crossed the line first
          const winner = won ? A : B;
          const payout = won ? Math.round(wager.stake * wager.odds) : 0;
          update((n) => {
            n.money += payout;
            n.sideBets = (n.sideBets || []).filter((x) => x.id !== wager.bet.id);
            wearRival(n, A, { mode: res.mode, limiterTime: 0, spinTime: 0.4, shifts: 4, crashed: res.crashed, failed: res.failed });
            wearRival(n, B, { mode: res.mode, limiterTime: 0, spinTime: 0.4, shifts: 4, crashed: res.oppCrashed, failed: res.oppFailed });
            n.log.unshift(won ? `Side bet came in: +${money(payout - wager.stake)} on ${winner.name}.` : `Lost a ${money(wager.stake)} side bet.`);
            n.log = n.log.slice(0, 12);
          });
          setBetResult({ ...res, wager, won, payout, A, B, winner });
          setScreen('betresult');
          setTimeout(() => (won ? Sfx.win() : Sfx.lose()), 50);
        }} />
    );
  }

  // ── RACE ────────────────────────────────────────────────
  if (screen === 'race' && challenge && car) {
    const rc = rivalCar(challenge.rival, g);
    return (
      <Race car={car} rival={challenge.rival} rivalCar={rc} dist={challenge.dist} mode={challenge.mode || 'drag'} units={g.units} autoShift={g.autoShift}
        onDone={(res) => {
          const r = challenge.rival;
          const road = challenge.mode === 'road';
          const out = { ...res, rival: r, stake: challenge.stake, pinks: challenge.pinks, dist: challenge.dist, road, // winnings = stake x odds (profit), doubled for road races
            payout: Math.round(challenge.stake * (challenge.odds - 1) * (road ? 2 : 1)), cops: 0, wonCar: null, lostCar: null };
          // cops roll up on ~1 in 9 street races
          if (Math.random() < (res.crashed ? 0.45 : road ? 0.2 : 0.11)) out.cops = (road ? 400 : 250) + Math.floor(Math.random() * 6) * 100;
          const wear = (res.crashed ? 0.25 + Math.random() * 0.1 : road ? 0.03 + Math.random() * 0.03 : 0.015 + Math.random() * 0.02) + res.limiterTime * 0.02;
          update((n) => {
            const me = activeCar(n);
            me.condition = Math.max(0.2, Math.round((me.condition - wear) * 100) / 100);
            applyRaceWear(me, res);
            wearRival(n, r, { mode: res.mode, limiterTime: 0, spinTime: 0.4, shifts: 4, nosUsed: res.oppNos, crashed: res.oppCrashed, failed: res.oppFailed });
            if (res.won) {
              n.wins++; n.rep += road ? r.tier * 2 : r.tier;
              if (!n.beaten.includes(r.id)) n.beaten.push(r.id);
              if (out.pinks) {
                const won = { ...rivalCar(r, n), id: 'c' + Date.now().toString(36), condition: 0.9 }; // keeps all its parts, mods and their wear
                if (res.oppFailed?.length || res.oppCrashed) applyRaceWear(won, { mode: res.mode, limiterTime: 0, crashed: res.oppCrashed, failed: res.oppFailed });
                freshRival(n, r);
                n.cars.push(won); out.wonCar = won;
              } else n.money += out.payout;
              if (r.boss) n.kingBeaten = true;
              n.log.unshift(`Beat ${r.name} ${out.pinks ? 'for PINKS' : 'for ' + money(out.stake)}.`);
            } else {
              n.losses++; n.rep = Math.max(0, n.rep - 1);
              if (out.pinks) {
                out.lostCar = me;
                n.cars = n.cars.filter((c) => c.id !== me.id);
                n.active = n.cars[0]?.id || null;
              } else n.money -= out.stake;
              n.log.unshift(`Lost to ${r.name}${out.pinks ? ' — and the car with it.' : '.'}`);
            }
            if (out.cops) { n.money = Math.max(0, n.money - out.cops); n.log.unshift(`Busted by the cops. ${money(out.cops)} fine.`); }
            n.log = n.log.slice(0, 12);
            // the diner moves on after each race
            n.diner = n.diner.filter((id) => id !== r.id);
            if (n.diner.length < 2) refreshDay(n);
          });
          setResult(out);
          setScreen('result');
          setTimeout(() => { res.won ? Sfx.win() : Sfx.lose(); if (out.cops) setTimeout(Sfx.siren, 900); }, 50);
        }} />
    );
  }

  const header = (
    <header className="topbar">
      <button className="icon" onClick={() => { Sfx.back(); setScreen(screen === 'hub' ? 'title' : 'hub'); }}>{screen === 'hub' ? '⏻' : '◀'}</button>
      <div className="cash">{money(g.money)}</div>
      <div className="day">DAY {g.day}</div>
      <button className="icon" onClick={() => go('settings')}>⚙</button>
    </header>
  );
  const wrap = (title, body, scene) => (
    <div className="screen">
      {header}
      {scene}
      <h1 className="screen-title">{title}</h1>
      <div className="content">{body}</div>
      {toast && <div key={toast.k} className={'toast' + (toast.bad ? ' bad' : '')}>{toast.text}</div>}
    </div>
  );

  // ── RESULT ──────────────────────────────────────────────
  if (screen === 'result' && result) {
    const k = g.units === 'kmh' ? 3.6 : MPH, u = g.units === 'kmh' ? 'KM/H' : 'MPH';
    const r = result;
    const scene = <SceneView scene="board" data={{ result: r, trapP: `${Math.round(r.pTrap * k)} ${u}`, trapO: `${Math.round(r.oTrap * k)} ${u}` }} />;
    return wrap(r.won ? 'VICTORY!' : 'DEFEAT', <>
      <div className={'result-banner ' + (r.won ? 'win' : 'lose')}>
        {r.won ? (r.pinks ? 'PINK SLIPS!' : '+' + money(r.payout)) : r.crashed ? 'WRECKED!' : (r.pinks ? 'CAR LOST' : '−' + money(r.stake))}
      </div>
      <table className="timeslip">
        <thead><tr><th>TIME SLIP</th><th>YOU</th><th>THEM</th></tr></thead>
        <tbody>
          <tr><td>E.T.</td><td>{r.pET >= 99 ? 'DNF' : r.pET.toFixed(3)}</td><td>{r.oET >= 99 ? 'DNF' : r.oET.toFixed(3)}</td></tr>
          <tr><td>TRAP {u}</td><td>{Math.round(r.pTrap * k)}</td><td>{Math.round(r.oTrap * k)}</td></tr>
          <tr><td>MARGIN</td><td colSpan={2}>{Math.abs(r.pET - r.oET).toFixed(3)}s</td></tr>
        </tbody>
      </table>
      {r.crashed && <div className="panel cops"><p className="bad">You wiped out into the barrier.</p><p>Lost the race{r.pinks ? ' — and the car' : ` and ${money(r.stake)}`}. The car took heavy damage — get it to the garage.</p></div>}
      {(r.oppFailed?.length > 0 || r.oppCrashed) && <div className="panel"><p className="hl">{r.rival.name.split(' ')[0].toUpperCase()}'S BAD NIGHT</p><p>{r.oppCrashed ? 'Wiped out into the barrier. ' : ''}{r.oppFailed?.length ? `${r.oppFailed.map((k) => LABEL[k]).join(' and ')} let go mid-race.` : ''}</p></div>}
      {r.failed?.length > 0 && <div className="panel cops"><p className="bad">MECHANICAL FAILURE</p><p>{r.failed.map((k) => LABEL[k]).join(', ')} gave out mid-race. Repair or replace {r.failed.length > 1 ? 'them' : 'it'} in the garage.</p></div>}
      {r.limiterTime > 0.6 && <p className="warn">You bounced off the rev limiter for {r.limiterTime.toFixed(1)}s. Shift earlier — the motor took a beating.</p>}
      {r.wonCar && <div className="panel"><p>You won {r.rival.name}'s</p><CarPic car={r.wonCar} big /><p className="hl">{MODELS[r.wonCar.model].year} {MODELS[r.wonCar.model].name}</p><p className="fine">All its parts and mods come with it.</p></div>}
      {r.lostCar && <div className="panel"><p>{r.rival.name} drives off in your</p><CarPic car={r.lostCar} /><p className="bad">{MODELS[r.lostCar.model].name} — and every part on it</p></div>}
      {r.cops > 0 && <div className="panel cops"><div className="lightbar"><span /><span /></div><p>BUSTED! The cops broke up the race.</p><p className="bad">Fine: {money(r.cops)}</p></div>}
      {r.won && r.rival.boss && <div className="panel crown"><p className="hl">👑 YOU ARE THE NEW MIDNIGHT KING 👑</p><p>The whole town knows your name. Keep racing — there's always another challenger.</p></div>}
      <p className="quote">“{r.won ? 'Next time, pal. Next time.' : r.rival.lines[1]}”</p>
      {!g.cars.length && g.money < 1000
        ? <div className="panel"><p className="bad">No car and no cash. Game over, hotshot.</p><button className="btn" onClick={() => { wipe(); setG(newGame()); go('hub'); }}>START OVER</button></div>
        : <button className="btn big" onClick={() => go(g.cars.length ? 'diner' : 'classifieds')}>{g.cars.length ? 'BACK TO THE DINER' : 'FIND A NEW RIDE'}</button>}
    </>, scene);
  }

  // ── SETTINGS ────────────────────────────────────────────
  if (screen === 'settings') {
    const tog = (k) => update((n) => { n[k] = !n[k]; });
    return wrap('SETTINGS', <>
      <div className="list">
        <button className="row" onClick={() => tog('music')}><span>Music</span><b>{g.music ? 'ON' : 'OFF'}</b></button>
        <button className="row" onClick={() => tog('sound')}><span>Sound FX</span><b>{g.sound ? 'ON' : 'OFF'}</b></button>
        <button className="row" onClick={() => update((n) => { n.units = n.units === 'mph' ? 'kmh' : 'mph'; })}><span>Units</span><b>{g.units === 'mph' ? 'MPH' : 'KM/H'}</b></button>
        <button className="row" onClick={() => tog('autoShift')}><span>Auto gearbox <small>(easier, a touch slower)</small></span><b>{g.autoShift ? 'ON' : 'OFF'}</b></button>
      </div>
      <div className="panel">
        <p><b>How to race</b></p>
        <p>Hold <b>GAS</b> on the line to rev. Launch too high and you'll light up the tyres. Tap <b>SHIFT</b> when the light flashes. Hit <b>N₂O</b> once you're rolling.</p>
        <p>Keyboard: ↑/Space gas · → shift · N nitrous.</p>
        <p>Record: {g.wins}W – {g.losses}L · Rep {g.rep}</p>
        <p><a className="catalog-link inline" href="./catalog.html">Open the car catalog ▶</a></p>
      </div>
      <button className="btn danger" onClick={() => twoTap('reset', () => { wipe(); setG(newGame()); go('hub'); })}>{armed === 'reset' ? 'SURE? TAP AGAIN' : 'RESET SAVE'}</button>
    </>);
  }

  // ── HUB ─────────────────────────────────────────────────
  if (screen === 'hub') {
    const scene = (
      <SceneView scene="street" data={{ car }} onClick={car ? () => go('garage') : undefined}>
        {car && <div className="scene-cap">{MODELS[car.model].year} {MODELS[car.model].name}<Bar v={car.condition} col={car.condition > 0.6 ? 'var(--green)' : car.condition > 0.4 ? 'var(--yellow)' : 'var(--red)'} /></div>}
      </SceneView>
    );
    return wrap('MAIN STREET', <>
      {!car && <div className="panel"><p className="bad">You've got no wheels. Check the classifieds.</p></div>}
      <div className="menu-grid">
        <button className="tile" onClick={() => go('garage')}><span className="ico">🔧</span>GARAGE</button>
        <button className="tile" onClick={() => go('parts')}><span className="ico">⚡</span>RAD PARTS</button>
        <button className="tile" onClick={() => go('classifieds')}><span className="ico">📰</span>CLASSIFIEDS</button>
        <button className="tile hot" onClick={() => go('diner')}><span className="ico">🍔</span>NEON DINER</button>
      </div>
      <button className="btn alt" onClick={() => { Sfx.click(); update(nextDay); say('A new day dawns. Fresh ads, fresh faces.'); }}>🌙 SLEEP → NEXT DAY</button>
      <div className="log">{g.log.slice(0, 5).map((l, i) => <p key={i}>{l}</p>)}</div>
    </>, scene);
  }

  // ── GARAGE ──────────────────────────────────────────────
  if (screen === 'garage') {
    const idx = g.cars.findIndex((c) => c.id === g.active);
    const cycle = (dir) => { Sfx.click(); update((n) => { const i = n.cars.findIndex((c) => c.id === n.active); n.active = n.cars[(i + dir + n.cars.length) % n.cars.length].id; }); };
    const scene = (
      <SceneView scene="garage" data={{ car }}>
        {g.cars.length > 1 && <>
          <button className="scene-nav prev" aria-label="Previous car" onClick={() => cycle(-1)}>◀</button>
          <button className="scene-nav next" aria-label="Next car" onClick={() => cycle(1)}>▶</button>
          <div className="scene-count">{idx + 1} / {g.cars.length}</div>
        </>}
      </SceneView>
    );
    const tab = car ? garageTab : 'stable';
    const healthKeys = car ? WEAR_KEYS.filter((k) => wears(car, k)) : [];
    const alerts = car ? healthKeys.filter((k) => failChance(car, k) > 0 || isBroken(car, k)).length : 0;
    return wrap('GARAGE', <>
      {car && <>
        <div className="panel slim garage-head">
          <div className="gh-top">
            <span className="hero-name">{MODELS[car.model].year} {MODELS[car.model].name}</span>
            <span className="gh-body">BODY {Math.round(car.condition * 100)}% <Bar v={car.condition} col={car.condition > 0.6 ? 'var(--green)' : 'var(--yellow)'} /></span>
          </div>
          <Stats car={car} units={g.units} />
        </div>
        <div className="actions">
          <button className="act" disabled={car.condition >= 1} onClick={() => {
            const c = repairCost(car);
            if (g.money < c) return say('Not enough cash for repairs.', true);
            Sfx.buy(); update((n) => { n.money -= c; activeCar(n).condition = 1; }); say('Good as new!');
          }}>BODY<small>{car.condition < 1 ? money(repairCost(car)) : 'OK'}</small></button>
          <button className="act alt" onClick={() => go('paint')}>PAINT<small>{money(PAINT_PRICE)}</small></button>
          <button className="act alt" onClick={() => go('parts')}>PARTS<small>& MODS</small></button>
          <button className="act danger" onClick={() => twoTap('sell', () => {
            const v = carValue(car);
            Sfx.cash(); update((n) => { n.money += v; n.cars = n.cars.filter((c) => c.id !== car.id); n.active = n.cars[0]?.id || null; });
            say(`Sold for ${money(v)}.`);
          })}>{armed === 'sell' ? 'SURE?' : 'SELL'}<small>{money(carValue(car))}</small></button>
        </div>
      </>}
      <div className="seg">
        {car && <button className={tab === 'health' ? 'on' : ''} onClick={() => { Sfx.click(); setGarageTab('health'); }}>HEALTH{alerts ? ` !${alerts}` : ''}</button>}
        {car && <button className={tab === 'spec' ? 'on' : ''} onClick={() => { Sfx.click(); setGarageTab('spec'); }}>SPEC</button>}
        <button className={tab === 'stable' ? 'on' : ''} onClick={() => { Sfx.click(); setGarageTab('stable'); }}>STABLE ({g.cars.length})</button>
      </div>

      {tab === 'health' && car && <>
        <div className="list tight">
          {healthKeys.map((k) => {
            const w = wearOf(car, k), risk = failChance(car, k), broken = isBroken(car, k);
            return (
              <div key={k} className={'hrow' + (broken ? ' broken' : risk ? ' risky' : '')}>
                <div className="hinfo">
                  <span>{LABEL[k]} <small>{PARTS[k].tiers[car.parts[k] || 0].name}</small></span>
                  <div className="hbar"><Bar v={w} col={w > 0.6 ? 'var(--green)' : w > 0.4 ? 'var(--yellow)' : 'var(--red)'} /><b className={broken || risk ? 'badtxt' : ''}>{broken ? 'BROKEN' : risk ? `${Math.round(w * 100)}% RISK ${Math.round(risk * 100)}%` : `${Math.round(w * 100)}%`}</b></div>
                </div>
                <div className="hbtns">
                  {canRepair(car, k) && <button className="mini" onClick={() => {
                    const c = repairCostPart(car, k);
                    if (g.money < c) return say('Not enough cash for that repair.', true);
                    Sfx.buy(); update((n) => { n.money -= c; setWear(activeCar(n), k, 0.9); }); say(`${LABEL[k]} rebuilt to 90%.`);
                  }}>FIX<br />{money(repairCostPart(car, k))}</button>}
                  {w < 1 && <button className="mini alt" onClick={() => {
                    const c = replaceCostPart(car, k);
                    if (g.money < c) return say('Not enough cash for a new one.', true);
                    Sfx.buy(); update((n) => { n.money -= c; setWear(activeCar(n), k, 1); }); say(`Brand-new ${LABEL[k].toLowerCase()} fitted.`);
                  }}>NEW<br />{money(replaceCostPart(car, k))}</button>}
                </div>
              </div>
            );
          })}
        </div>
        <p className="fine center">RISK = chance to fail next race. FIX rebuilds to 90%; under 20% needs NEW.</p>
      </>}

      {tab === 'spec' && car && (
        <div className="spec-grid">
          <div><div className="pl-head">PERFORMANCE</div>{PERF_KEYS.map((k) => <div key={k} className="sg-row"><span>{PARTS[k].label}</span><b className={car.parts[k] ? 'hl' : ''}>{PARTS[k].tiers[car.parts[k] || 0].name}</b></div>)}</div>
          <div><div className="pl-head">MODS</div>{MOD_KEYS.map((k) => <div key={k} className="sg-row"><span>{PARTS[k].label}</span><b className={car.parts[k] ? 'hl' : ''}>{PARTS[k].tiers[car.parts[k] || 0].name}</b></div>)}</div>
        </div>
      )}

      {tab === 'stable' && <div className="list tight">
        {g.cars.map((c) => (
          <button key={c.id} className={'row car-row' + (c.id === g.active ? ' active' : '')} onClick={() => { Sfx.click(); update((n) => { n.active = c.id; }); setGarageTab('health'); }}>
            <CarPic car={c} />
            <div><b>{MODELS[c.model].name}</b><small>{carET(c).et.toFixed(2)}s · body {Math.round(c.condition * 100)}% · {money(carValue(c))}</small></div>
            <span className="go">{c.id === g.active ? 'DRIVING' : 'DRIVE'}</span>
          </button>
        ))}
        {!g.cars.length && <p className="center">Your garage is empty.</p>}
      </div>}
      {!car && <button className="btn big" onClick={() => go('classifieds')}>BUY A CAR</button>}
    </>, scene);
  }

  // ── PAINT ───────────────────────────────────────────────
  if (screen === 'paint' && car) {
    const scene = <SceneView scene="paint" data={{ car, paint: (COLORS[car.color] || COLORS.red).body }} />;
    return wrap('PAINT SHOP', <>
      <p className="center">Fresh paint: {money(PAINT_PRICE)}</p>
      <div className="swatches">
        {PAINTS.map((p) => (
          <button key={p.id} className={'swatch' + (car.color === p.id ? ' on' : '')} onClick={() => {
            if (car.color === p.id) return;
            if (g.money < PAINT_PRICE) return say('Can\'t afford the paint job.', true);
            Sfx.buy(); update((n) => { n.money -= PAINT_PRICE; activeCar(n).color = p.id; }); say(`${p.name}. Rad.`);
          }}>
            <img src={sideSpriteURL({ ...car, color: p.id })} alt="" /><span>{p.name}</span>
          </button>
        ))}
      </div>
      <button className="btn alt" onClick={() => go('garage')}>DONE</button>
    </>, scene);
  }

  // ── PARTS & MODS ────────────────────────────────────────
  if (screen === 'parts') {
    if (!car) return wrap('RAD PARTS', <p className="bad">Get a car first, ace.</p>, <SceneView scene="shop" data={{}} />);
    const keys = partGroup === 'perf' ? PERF_KEYS : MOD_KEYS;
    const catKey = keys.includes(partCat) ? partCat : keys[0];
    const cat = PARTS[catKey];
    const cur = car.parts[catKey] || 0;
    const scene = <SceneView scene="shop" data={{ car }} />;
    return wrap('RAD PARTS', <>
      <div className="panel slim"><Stats car={car} units={g.units} /></div>
      <div className="seg">
        <button className={partGroup === 'perf' ? 'on' : ''} onClick={() => { Sfx.click(); setPartGroup('perf'); setPartCat(PERF_KEYS[0]); }}>PERFORMANCE</button>
        <button className={partGroup === 'mods' ? 'on' : ''} onClick={() => { Sfx.click(); setPartGroup('mods'); setPartCat(MOD_KEYS[0]); }}>MODS</button>
      </div>
      <div className="tabs">{keys.map((k) => <button key={k} className={k === catKey ? 'on' : ''} onClick={() => { Sfx.click(); setPartCat(k); }}>{PARTS[k].label}{(car.owned?.[k]?.length || 1) > 1 ? ' •' : ''}</button>)}</div>
      <div className="list">
        {cat.tiers.map((t, i) => {
          if (t.only && t.only !== car.model) return null;
          const owned = ownsPart(car, catKey, i);
          const installed = i === cur;
          const test = { ...car, parts: { ...car.parts, [catKey]: i } };
          const dq = carET(car, QUARTER).et - carET(test, QUARTER).et;
          const dh = carET(car, HALF).et - carET(test, HALF).et;
          const sellKey = `sell-${catKey}-${i}`;
          return (
            <div key={i} className={'row part' + (installed ? ' installed' : owned ? ' owned' : '')}>
              <button className="part-main" disabled={installed} onClick={() => {
                if (owned) { Sfx.click(); update((n) => installPart(activeCar(n), catKey, i)); return say(`${t.name} fitted.`); }
                if (g.money < t.price) return say('Not enough cash, hotshot.', true);
                Sfx.buy(); update((n) => { n.money -= t.price; buyPart(activeCar(n), catKey, i); }); say(`${t.name} bought & fitted!`);
              }}>
                <div>
                  <b>{t.name}</b>
                  <small>{i === 0 ? 'Factory' : partBlurb(catKey, t)}</small>
                  {owned && wears({ ...car, parts: { ...car.parts, [catKey]: i } }, catKey) && <small className={wearOf(car, catKey, i) < 0.4 ? 'badtxt' : ''}>Health {Math.round(wearOf(car, catKey, i) * 100)}%</small>}
                  {!installed && (Math.abs(dq) >= 0.01 || Math.abs(dh) >= 0.01) && <small className={dq > 0 ? 'good' : 'badtxt'}>¼ {dq > 0 ? '−' : '+'}{Math.abs(dq).toFixed(2)}s · ½ {dh > 0 ? '−' : '+'}{Math.abs(dh).toFixed(2)}s</small>}
                </div>
                <span className={'price' + (installed ? ' hl' : '')}>{installed ? 'FITTED' : owned ? 'FIT' : money(t.price)}</span>
              </button>
              {owned && i > 0 && (
                <button className="part-sell" onClick={() => twoTap(sellKey, () => {
                  const v = partSellPrice(catKey, i, car);
                  Sfx.cash(); update((n) => { n.money += sellPart(activeCar(n), catKey, i); }); say(`Sold ${t.name} for ${money(v)}.`);
                })}>{armed === sellKey ? 'SURE?' : `SELL ${money(partSellPrice(catKey, i, car))}`}</button>
              )}
            </div>
          );
        })}
      </div>
      <p className="fine center">Parts you buy stay in your garage for this car. Swap them any time, or sell them back for half price.</p>
    </>, scene);
  }

  // ── CLASSIFIEDS ─────────────────────────────────────────
  if (screen === 'classifieds') {
    const adCars = g.classifieds.map((ad) => ({ ...ad, parts: stockParts() }));
    const scene = <SceneView scene="lot" data={{ cars: adCars }} />;
    return wrap('CLASSIFIEDS', <>
      <p className="fine center">The Daily Drag — used cars, no refunds. New ads every day.</p>
      <div className="list">
        {g.classifieds.map((ad, idx) => {
          const m = MODELS[ad.model];
          const c = adCars[idx];
          return (
            <div key={ad.id} className="ad">
              <CarPic car={c} />
              <div className="ad-body">
                <b>{m.year} {m.make} {m.name}</b>
                <small>{m.hp}hp · {m.kg}kg · {m.drive} · cond {Math.round(ad.condition * 100)}% · ¼ {carET(c).et.toFixed(1)}s</small>
                <em>“{ad.note}”</em>
                <p className="blurb">{m.blurb}</p>
              </div>
              <button className="btn small" onClick={() => {
                if (g.money < ad.price) return say('Your wallet says no.', true);
                if (g.cars.length >= 6) return say('Garage is full (6 cars). Sell one first.', true);
                Sfx.buy();
                update((n) => {
                  n.money -= ad.price;
                  const nc = { id: 'c' + Date.now().toString(36), model: ad.model, color: ad.color, condition: ad.condition, parts: stockParts(), owned: stockOwned(), wear: {} };
                  randomiseWear(nc, ad.condition);
                  n.cars.push(nc); if (!n.active) n.active = nc.id;
                  n.classifieds = n.classifieds.filter((x) => x.id !== ad.id);
                  n.log.unshift(`Bought a ${m.year} ${m.name}.`);
                });
                say(`The ${m.name} is yours!`);
              }}>{money(ad.price)}</button>
            </div>
          );
        })}
        {!g.classifieds.length && <p className="center">Sold out. Sleep and check tomorrow's paper.</p>}
      </div>
    </>, scene);
  }

  // ── DINER ───────────────────────────────────────────────
  if (screen === 'diner') {
    const mine = car ? carET(car).et : 99;
    const here = g.diner.filter((rid) => rivalCanRace(g, rivalById(rid)));
    const benched = g.diner.filter((rid) => !rivalCanRace(g, rivalById(rid)));
    const scene = <SceneView scene="diner" data={{ cars: here.map((rid) => rivalCar(rivalById(rid), g)) }} />;
    return wrap('NEON DINER', <>
      {!car && <p className="bad center">Nobody races a pedestrian. Get a car.</p>}
      <div className="list">
        {here.map((rid) => {
          const r = rivalById(rid); const rc = rivalCar(r, g); const et = carET(rc).et;
          const diff = et - mine;
          const rating = diff > 0.6 ? ['EASY', 'var(--green)'] : diff > -0.2 ? ['EVEN', 'var(--yellow)'] : diff > -1 ? ['HARD', 'var(--orange)'] : ['NO WAY', 'var(--red)'];
          return (
            <button key={rid} className={'rival' + (r.boss ? ' boss' : r.legend ? ' legend' : r.tier === 5 ? ' gate' : '')} disabled={!car} onClick={() => { Sfx.click(); update((n) => rollPinks(n, activeCar(n), r)); setChallenge({ rival: r, stake: betOptions(g, r)[0] || 0, pinks: false, dist: QUARTER, mode: r.roadOnly ? 'road' : 'drag' }); setScreen('challenge'); }}>
              <div className="rival-top"><b>{r.name}{r.legend ? ' ★' : r.tier === 5 && !r.boss ? ' ◆' : ''}</b><span style={{ color: rating[1] }}>{rating[0]}</span></div>
              <CarPic car={rc} />
              <small>{MODELS[r.model].year} {MODELS[r.model].make} {MODELS[r.model].name}{r.roadOnly ? ' · ROAD ONLY' : ''}{g.beaten.includes(r.id) ? ' · beaten ✓' : ''}</small>
              <em>“{r.lines[0]}”</em>
              {rivalRisks(g, r).length > 0 && <small className="worn">⚠ Worn: {rivalRisks(g, r).map(([k, c]) => `${LABEL[k]} ${Math.round(c * 100)}%`).join(' · ')} failure risk</small>}
            </button>
          );
        })}
        {!here.length && <p className="center">The diner's empty. Sleep it off and come back tomorrow.</p>}
        {benched.length > 0 && <p className="fine center">{benched.map((rid) => rivalById(rid).name.split(' ')[0]).join(', ')} {benched.length > 1 ? 'are' : 'is'} at the mechanic after a blow-up — back tomorrow.</p>}
      </div>
      {(g.sideBets || []).length > 0 && <>
        <h2 className="sub">SIDE BETS <small className="fine">· watch the regulars race, back a winner</small></h2>
        <div className="list">
          {(g.sideBets || []).filter((bet) => rivalCanRace(g, rivalById(bet.a)) && rivalCanRace(g, rivalById(bet.b))).map((bet) => {
            const A = rivalById(bet.a), B = rivalById(bet.b), o = matchOdds(bet, rivalById, g);
            return (
              <button key={bet.id} className={'sidebet' + (bet.mode === 'road' ? ' road' : '')} onClick={() => { Sfx.click(); const road = bet.mode === 'road'; setWager({ bet, pick: o.pA >= 0.5 ? 'a' : 'b', stake: road ? (g.money >= 1000 ? 1000 : 250) : Math.min(200, Math.max(50, Math.floor(g.money / 50) * 50)), odds: o.pA >= 0.5 ? o.a : o.b }); setScreen('sidebet'); }}>
                <div className="sb-side"><CarPic car={rivalCar(A, g)} /><b>{A.name.split(' ')[0]}</b><span className="odds cy">{o.a.toFixed(2)}</span></div>
                <div className="sb-mid"><span>VS</span><small>{bet.mode === 'road' ? 'ROAD RACE' : bet.dist === QUARTER ? '¼ MILE' : '½ MILE'}</small>{bet.mode === 'road' && <small className="hs">HIGH STAKES</small>}</div>
                <div className="sb-side"><CarPic car={rivalCar(B, g)} /><b>{B.name.split(' ')[0]}</b><span className="odds pk">{o.b.toFixed(2)}</span></div>
              </button>
            );
          })}
        </div>
      </>}
      {!g.kingBeaten && regularsBeaten(g) < 6 && <p className="fine center">Beat {6 - regularsBeaten(g)} more different racers and the Midnight King might take notice.</p>}
      {!g.kingBeaten && regularsBeaten(g) >= 6 && !kingReady(g) && <p className="fine center">The King only races people who've beaten a gatekeeper: {GATEKEEPERS.map((id) => rivalById(id).name.split(' ')[0]).join(', ')}.</p>}
      {g.kingBeaten && <p className="fine center">The Legends are in town. {RIVALS.filter((x) => x.legend && g.beaten.includes(x.id)).length} of {RIVALS.filter((x) => x.legend).length} beaten.</p>}
    </>, scene);
  }

  // ── SIDE BET SLIP ───────────────────────────────────────
  if (screen === 'sidebet' && wager) {
    const A = rivalById(wager.bet.a), B = rivalById(wager.bet.b), o = matchOdds(wager.bet, rivalById, g);
    const pick = (p) => { Sfx.click(); setWager((w) => ({ ...w, pick: p, odds: p === 'a' ? o.a : o.b })); };
    const roadBet = wager.bet.mode === 'road';
    const stakes = (roadBet ? [250, 500, 1000, 2500, 5000, 10000, 25000] : [50, 100, 250, 500, 1000, 2500, 5000]).filter((v) => v <= g.money);
    const scene = <SceneView scene="startline" data={{ car: rivalCar(A, g), rival: rivalCar(B, g) }} />;
    return wrap('SIDE BET', <>
      <p className="center fine">{roadBet ? 'Road race · 1.5 miles of bends · high stakes, and either driver could wipe out' : wager.bet.dist === QUARTER ? 'Quarter mile' : 'Half mile'} · odds are what you get back per $1, including your stake</p>
      <div className="pick">
        {[['a', A, o.a, o.pA], ['b', B, o.b, 1 - o.pA]].map(([k, r, odd, p]) => (
          <button key={k} className={'pick-card' + (wager.pick === k ? ' on' : '') + (k === 'a' ? ' cyan' : ' pink')} onClick={() => pick(k)}>
            <CarPic car={rivalCar(r, g)} />
            <b>{r.name}</b>
            <small>{MODELS[r.model].year} {MODELS[r.model].name}</small>
            <span className="odds">{odd.toFixed(2)}</span>
            <small>{p >= 0.5 ? 'Favourite' : 'Underdog'} · ~{Math.round(p * 100)}% to win</small>
          </button>
        ))}
      </div>
      <h2 className="sub">STAKE</h2>
      <div className="seg wrap">
        {stakes.map((v) => <button key={v} className={wager.stake === v ? 'on' : ''} onClick={() => { Sfx.click(); setWager((w) => ({ ...w, stake: v })); }}>{money(v)}</button>)}
      </div>
      {!stakes.length && <p className="bad center">You need at least {roadBet ? '$250' : '$50'} to bet on this one.</p>}
      <p className="center">Win pays <b className="hl">{money(wager.stake * wager.odds)}</b> ({money(wager.stake * wager.odds - wager.stake)} profit)</p>
      <button className="btn big go" disabled={!stakes.length || wager.stake > g.money} onClick={() => {
        Audio.unlock(); Sfx.cash();
        update((n) => { n.money -= wager.stake; });
        setScreen('watch');
      }}>PLACE BET & WATCH</button>
      <button className="btn alt" onClick={() => go('diner')}>BACK</button>
    </>, scene);
  }

  // ── SIDE BET RESULT ─────────────────────────────────────
  if (screen === 'betresult' && betResult) {
    const r = betResult, k = g.units === 'kmh' ? 3.6 : MPH, u = g.units === 'kmh' ? 'KM/H' : 'MPH';
    const winner = r.winner;
    const scene = <SceneView scene="board" data={{ result: { pET: r.pET, oET: r.oET, won: r.pET <= r.oET }, trapP: `${Math.round(r.pTrap * k)} ${u}`, trapO: `${Math.round(r.oTrap * k)} ${u}`, labels: [r.A.name.split(' ')[0].toUpperCase(), r.B.name.split(' ')[0].toUpperCase()] }} />;
    return wrap(r.won ? 'YOU CASHED IN!' : 'BET LOST', <>
      <div className={'result-banner ' + (r.won ? 'win' : 'lose')}>{r.won ? '+' + money(r.payout) : '−' + money(r.wager.stake)}</div>
      <p className="center"><b className="hl">{winner.name}</b> took it.</p>
      <table className="timeslip">
        <thead><tr><th>TIME SLIP</th><th>{r.A.name.split(' ')[0].toUpperCase()}</th><th>{r.B.name.split(' ')[0].toUpperCase()}</th></tr></thead>
        <tbody>
          <tr><td>E.T.</td><td>{r.pET >= 99 ? 'DNF' : r.pET.toFixed(3)}</td><td>{r.oET >= 99 ? 'DNF' : r.oET.toFixed(3)}</td></tr>
          <tr><td>TRAP {u}</td><td>{Math.round(r.pTrap * k)}</td><td>{Math.round(r.oTrap * k)}</td></tr>
        </tbody>
      </table>
      <button className="btn big" onClick={() => go('diner')}>BACK TO THE DINER</button>
    </>, scene);
  }

  // ── CHALLENGE ───────────────────────────────────────────
  if (screen === 'challenge' && challenge && car) {
    const r = challenge.rival;
    const bets = betOptions(g, r);
    const set = (p) => { Sfx.click(); setChallenge((c) => ({ ...c, ...p })); };
    const broken = brokenCritical(car);
    const risks = WEAR_KEYS.map((k) => [k, failChance(car, k)]).filter(([, c]) => c > 0);
    const refused = pinksRefused(g, car, r);
    const nervous = !refused && pinkRefuseChance(g, car, r) > 0;
    const canRace = !broken.length && ((challenge.pinks && !refused) || (challenge.stake > 0 && challenge.stake <= g.money));
    const po = playerOdds(g, car, r, challenge.mode === 'road' ? QUARTER : challenge.dist, challenge.mode || 'drag');
    if (challenge.odds !== po.odds) setTimeout(() => setChallenge((c) => (c && c.odds !== po.odds ? { ...c, odds: po.odds } : c)), 0);
    const profit = Math.round(challenge.stake * (po.odds - 1) * (challenge.mode === 'road' ? 2 : 1));
    const scene = <SceneView scene="startline" data={{ car, rival: rivalCar(r, g) }} />;
    return wrap('THE CHALLENGE', <>
      <div className="versus">
        <div><CarPic car={car} /><small>YOU{challenge.mode === 'road' ? '' : ` · ${carET(car, challenge.dist).et.toFixed(2)}s`}</small></div>
        <div className="vs">VS</div>
        <div><CarPic car={rivalCar(r, g)} /><small>{r.name.split(' ')[0]}{challenge.mode === 'road' ? '' : ` · ${carET(rivalCar(r, g), challenge.dist).et.toFixed(2)}s`}</small></div>
      </div>
      <p className="quote">“{r.boss ? r.lines[1] : r.lines[0]}”</p>
      {refused && <p className="warn">{r.name.split(' ')[0]} eyes your car and shakes their head: “{refusalLine(r)}”</p>}
      {nervous && challenge.pinks && <p className="fine center">{r.name.split(' ')[0]} looks nervous about your car, but agrees to race for pinks.</p>}
      <h2 className="sub">RACE TYPE</h2>
      <div className="seg">
        {!r.roadOnly && <button className={challenge.mode !== 'road' && challenge.dist === QUARTER ? 'on' : ''} onClick={() => set({ dist: QUARTER, mode: 'drag' })}>¼ MILE</button>}
        {!r.roadOnly && <button className={challenge.mode !== 'road' && challenge.dist === HALF ? 'on' : ''} onClick={() => set({ dist: HALF, mode: 'drag' })}>½ MILE</button>}
        <button className={'road' + (challenge.mode === 'road' ? ' on' : '')} onClick={() => set({ mode: 'road' })}>ROAD RACE</button>
      </div>
      {r.roadOnly && <p className="fine center">{r.name} doesn't do straight lines. Road races only.</p>}
      {challenge.mode === 'road' && <p className="warn">Road race: 1.5 miles of bends. Winnings are <b>DOUBLED</b>. Hit the barrier and you lose the bet and wreck the car — and the cops patrol these roads.</p>}
      <div className="oddsbox">
        <div><span>YOUR ODDS</span><b className="odds">{po.odds.toFixed(2)}</b></div>
        <div><span>WIN CHANCE</span><b>~{Math.round(po.p * 100)}%</b></div>
        <div><span>{po.p >= 0.5 ? 'FAVOURITE' : 'UNDERDOG'}</span><b>{po.p >= 0.65 ? 'Easy money' : po.p >= 0.5 ? 'Slight edge' : po.p >= 0.3 ? 'Long shot' : 'Big upset'}</b></div>
      </div>
      <h2 className="sub">STAKES</h2>
      <div className="seg wrap">
        {!r.boss && bets.map((b) => <button key={b} className={!challenge.pinks && challenge.stake === b ? 'on' : ''} onClick={() => set({ stake: b, pinks: false })}>{money(b)}</button>)}
        <button className={'pinks' + (challenge.pinks && !refused ? ' on' : '') + (refused ? ' refused' : '')} disabled={refused} onClick={() => set({ pinks: true })}>{refused ? 'PINKS REFUSED' : 'PINK SLIPS'}</button>
      </div>
      {!r.boss && !bets.length && !challenge.pinks && <p className="bad center">You can't cover the minimum bet. Pinks only.</p>}
      {!challenge.pinks && challenge.stake > 0 && <p className="center">Win pays <b className="hl">+{money(profit)}</b>{challenge.mode === 'road' ? ' (road race: doubled)' : ''} · lose and you're out {money(challenge.stake)}</p>}
      {challenge.pinks && <p className="warn">Winner takes the loser's car — with every part and mod on it. You're putting up your {MODELS[car.model].name}.</p>}
      {broken.length > 0 && <p className="bad center">Your {broken.map((k) => LABEL[k].toLowerCase()).join(' and ')} {broken.length > 1 ? 'are' : 'is'} wrecked. Fix it in the garage before you race.</p>}
      {rivalRisks(g, r).length > 0 && <p className="fine center">Word is {r.name.split(' ')[0]}'s car is tired: {rivalRisks(g, r).map(([k, c]) => `${LABEL[k]} ${Math.round(c * 100)}%`).join(' · ')} chance to let go.</p>}
      {risks.length > 0 && !broken.length && <p className="warn">⚠ Worn parts could fail mid-race: {risks.map(([k, c]) => `${LABEL[k]} ${Math.round(c * 100)}%`).join(' · ')}</p>}
      <button className="btn big go" disabled={!canRace} onClick={() => { Audio.unlock(); Sfx.click(); setScreen('race'); }}>LET'S RACE</button>
      <button className="btn alt" onClick={() => go('diner')}>CHICKEN OUT</button>
    </>, scene);
  }

  // fallback
  return wrap('LOST?', <button className="btn" onClick={() => go('hub')}>MAIN STREET</button>);
}

function partBlurb(cat, t) {
  if (PARTS[cat].group === 'mods') {
    const bits = [];
    if (t.hp) bits.push(`+${Math.round((t.hp - 1) * 100)}% power`);
    if (t.cl) bits.push(`+downforce`);
    if (t.cda) bits.push(t.cda < 1 ? `−${Math.round((1 - t.cda) * 100)}% drag` : `+${Math.round((t.cda - 1) * 100)}% drag`);
    if (t.gripMul) bits.push(`+${Math.round((t.gripMul - 1) * 100)}% grip`);
    if (t.kgAdd) bits.push(`${t.kgAdd > 0 ? '+' : '−'}${Math.abs(t.kgAdd)}kg${cat === 'wheels' ? ' (rotating)' : ''}`);
    if (t.axle) bits.push(t.axle > 0 ? 'better launch' : 'softer launch');
    return bits.join(', ');
  }
  if (t.hp) return `+${Math.round((t.hp - 1) * 100)}% power${t.lag ? ', turbo lag' : ''}${t.rev ? `, +${t.rev} redline` : ''}`;
  if (t.grip) return `grip ${t.grip.toFixed(2)}`;
  if (t.shift) return `${t.shift.toFixed(2)}s shifts${t.close ? ', tighter ratios' : ''}`;
  if (t.nos) return `+${t.nos}hp for ${t.dur}s`;
  if (t.kg) return `−${Math.round((1 - t.kg) * 100)}% weight`;
  return '';
}
