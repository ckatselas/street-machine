import { useEffect, useRef, useState } from 'react';
import { buildSpec, newRacer, revIdle, step, shiftUp, shiftDown, fireNos, aiThink, makeAi } from '../game/physics.js';
import { createRenderer, W, H } from '../game/render.js';
import { EngineVoice, Sfx, Music } from '../game/audio.js';
import { PARTS } from '../game/data.js';
import { makeTrack, cornerSpeed } from '../game/track.js';
import { FAIL_TEXT, applyFailure, rollFailures } from '../game/wear.js';
import { aiRoadControl, npcCrashChance } from '../game/sim.js';

const G = 9.81;
const ROAD_HALF = 5.6;

// Race screen for both drag races and road races. Calls onDone(result) at the end.
// spectate: { nameA, nameB, skillA, bet } — watch two NPCs; `car` is racer A, `rivalCar` is racer B
export default function Race({ car, rival, rivalCar, dist, mode = 'drag', units, autoShift, onDone, spectate = null }) {
  const skipRef = useRef(false);
  const canvasRef = useRef(null);
  const input = useRef({ gas: false, shift: false, down: false, brake: false, nos: false, left: false, right: false });
  const [hasNos, setHasNos] = useState(false);
  const [pressed, setPressed] = useState({});
  const road = mode === 'road';

  useEffect(() => {
    Music.stop();
    const pSpec = buildSpec(car);
    const oSpec = buildSpec(rivalCar);
    setHasNos(pSpec.nosDur > 0);
    const P = newRacer(pSpec), O = newRacer(oSpec);
    const track = road ? makeTrack() : null;
    const finish = road ? track.length : dist;
    if (road) { P.lat = -1.7; O.lat = 1.7; }
    const quantum = car.model === 'delorean' && PARTS.induction.tiers[car.parts?.induction || 0].look === 'quantum';
    let warpFlash = 0, crashed = false, crashT = 0, tooFast = false;
    // worn parts may fail — for you AND the NPCs: roll once, at a random moment during the race
    const nameP = spectate ? spectate.nameA : null, nameO = spectate ? spectate.nameB : rival.name;
    const raceLen = road ? 45 : 8;
    const failures = [
      ...rollFailures(car, raceLen).map((f) => ({ ...f, r: P, name: nameP })),
      ...rollFailures(rivalCar, raceLen).map((f) => ({ ...f, r: O, name: nameO })),
    ];
    const failed = [], oppFailed = [];
    let spinTime = 0, shifts = 0, nosUsed = false, failMsgUntil = 0, brakeTime = 0;
    const breakPart = (f) => {
      (f.r === P ? failed : oppFailed).push(f.k);
      msg = (f.name ? f.name.split(' ')[0].toUpperCase() + ': ' : '') + FAIL_TEXT[f.k];
      failMsgUntil = raceT + 1.8; flash = true;
      Sfx.blow(f.k === 'engine' || f.k === 'tires');
      applyFailure(f.r, f.k);
    };
    const ai = makeAi(rival.skill);
    const aiP = spectate ? makeAi(spectate.skillA) : null;
    // road races: NPCs can wipe out too (both of them when you're spectating)
    const npcCrash = road ? [
      ...(spectate ? [[P, Math.random() < npcCrashChance(spectate.skillA) ? 5 + Math.random() * 55 : Infinity, spectate.nameA]] : []),
      [O, Math.random() < npcCrashChance(rival.skill) ? 5 + Math.random() * 55 : Infinity, nameO],
    ] : [];
    let oppCrashed = false;
    O.spec.hp *= ai.form;
    if (aiP) P.spec.hp *= aiP.form;
    const rend = createRenderer(canvasRef.current, car, rivalCar);
    const pv = new EngineVoice({ cyl: pSpec.cyl, rotary: pSpec.rotary, loud: pSpec.loud, pan: -0.15, vol: 0.5 });
    const ov = new EngineVoice({ cyl: oSpec.cyl, rotary: oSpec.rotary, loud: oSpec.loud, pan: 0.5, vol: 0.22 });

    let phase = 'stage', tree = 0, phaseT = 0, raceT = 0, last = performance.now(), raf = 0, msg = 'GET READY', flash = false;
    let finishedAt = 0, reported = false;
    const DT = 1 / 120;
    let acc = 0;

    const oppThink = (tNow) => {
      if (!O.done) {
        aiThink(O, ai, tNow);
        if (O.blown) O.gas = false;
        if (road) {
          const ahead = track.maxAhead(O.x, O.v * 1.6 + 25);
          const vmax = cornerSpeed(ahead, O.spec.grip, O.spec.cl, O.spec.kg) * (0.88 + ai.skill * 0.1);
          if (O.v > vmax && tNow > ai.react) O.gas = false;
          autoDown(O);
          roadPhysics(O, 0, false);
          O.lat = 1.7; // the AI holds its line
        }
      } else { O.gas = false; if (road) O.resist = 0.9 * O.spec.kg * G; }
    };
    // after a crash, run the rival to the line off-screen so the time slip has their real time
    const fastForwardOpp = (t0) => { let t = t0; while (!O.done && t < t0 + 240) { t += DT; oppThink(t); step(O, DT, t, finish); } };

    // automatic downshift for road racing (you only ever tap SHIFT to go up)
    const autoDown = (r) => { if (!r.stuck && r.gear > 0 && r.shiftT <= 0 && r.rpm < r.spec.peak * 0.5) r.gear--; };

    const roadPhysics = (r, steer, isPlayer) => {
      const s = r.spec;
      const k = track.curv(r.x);
      const vlim = cornerSpeed(k, s.grip, s.cl, s.kg);
      const over = r.v / vlim;
      r.sliding = over > 1;
      // corners shove the car toward the outside; past the grip limit it slides
      let drift = -r.v * r.v * k * 0.55;
      if (r.sliding) drift *= 1.6 + (over - 1) * 5;
      const steerRate = Math.min(7.5, 1.5 + r.v * 0.22) * Math.min(1.25, s.grip + 0.1);
      r.lat += (steer * steerRate + drift) * DT;
      // braking when off the gas, plus grass drag
      if (isPlayer) {
        // BRAKE pedal: hard stop (better tyres stop harder). Lifting off: engine braking only, stronger in low gears.
        const engineBrake = (0.12 + 0.06 * (s.gears.length - 1 - r.gear)) * s.kg * G;
        r.braking = !!r.brakeOn && r.v > 0.5;
        r.resist = r.braking ? Math.min(1.15, 0.75 + s.grip * 0.3) * s.kg * G : !r.gas && r.v > 1 ? engineBrake : 0;
      } else r.resist = !r.gas && r.v > 1 ? 0.5 * s.kg * G : 0;
      r.offroad = Math.abs(r.lat) > ROAD_HALF + 0.3;
      if (r.offroad) r.resist += 0.55 * s.kg * G;
      if (isPlayer && Math.abs(r.lat) > ROAD_HALF + 3.2) {
        if (r.v > 17 && !crashed) {
          crashed = true; crashT = raceT; msg = 'CRASH!'; flash = true;
          Sfx.crash();
          r.done = true; r.finishT = 99; r.trap = r.v; r.gas = false;
        } else { r.lat = Math.sign(r.lat) * (ROAD_HALF + 3.2); r.v *= 0.6; Sfx.error(); }
      }
    };

    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      phaseT += dt;
      const inp = input.current;

      if (skipRef.current && phase !== 'race') { phase = 'race'; phaseT = 1; }
      if (phase === 'stage') {
        P.gas = spectate ? (Math.random() < 0.08 ? !P.gas : P.gas) : inp.gas; revIdle(P, dt);
        O.gas = Math.random() < 0.08 ? !O.gas : O.gas; revIdle(O, dt);
        msg = phaseT < 1.2 ? (road ? 'ROAD RACE' : 'GET READY') : 'HOLD GAS';
        if (phaseT > 2.2) { phase = 'tree'; phaseT = 0; tree = 0; msg = ''; }
      } else if (phase === 'tree') {
        P.gas = spectate ? phaseT > 0.8 : inp.gas; revIdle(P, dt);
        O.gas = phaseT > 0.9; revIdle(O, dt);
        const nt = Math.min(3, Math.floor(phaseT / 0.5) + 1);
        if (nt !== tree) { tree = nt; Sfx.amber(); }
        if (phaseT >= 1.5) { phase = 'race'; phaseT = 0; Sfx.green(); msg = 'GO!'; }
      } else if (phase === 'race') {
        acc += dt;
        if (skipRef.current && !(P.done && O.done)) acc += 200; // fast-forward to the finish
        let guard = 0;
        while (acc >= DT && guard++ < 30000) {
          acc -= DT; raceT += DT;
          // ── failures & NPC crashes ──
          for (const f of failures) if (!f.done && raceT >= f.at && !f.r.done) { f.done = true; breakPart(f); }
          for (const [r, at, name] of npcCrash) if (!r.done && raceT >= at) {
            r.done = true; r.finishT = 99; r.trap = r.v; r.gas = false; r.wrecked = true;
            msg = name.split(' ')[0].toUpperCase() + ' CRASHED!'; failMsgUntil = raceT + 2; flash = true; Sfx.crash();
            if (r === P) crashed = true; else oppCrashed = true;
          }
          if (O.blown && !O.done) O.resist = (O.resist || 0) + 0.12 * O.spec.kg * G;
          // ── player ──
          if (spectate) {
            if (!P.done) { aiThink(P, aiP, raceT); if (road) { aiRoadControl(P, aiP, track, raceT); P.lat = -1.7; } if (P.blown) { P.gas = false; P.resist = (P.resist || 0) + 0.12 * P.spec.kg * G; } }
            else { P.gas = false; if (road) P.resist = 0.9 * P.spec.kg * G; }
          } else if (!P.done) {
            P.gas = inp.gas && !P.blown;
            if (P.blown) P.resist = (P.resist || 0) + 0.12 * P.spec.kg * G;
            if (inp.shift) { inp.shift = false; if (!P.stuck && shiftUp(P)) { Sfx.shift(); shifts++; } }
            if (inp.down) { inp.down = false; if (road) { const d = shiftDown(P); if (d === true) { Sfx.shift(); shifts++; } else if (d === 'overrev') Sfx.error(); } }
            P.brakeOn = road && inp.brake;
            if (P.brakeOn) { P.gas = false; brakeTime += DT; }
            if (inp.nos) { inp.nos = false; if (fireNos(P)) { nosUsed = true; Sfx.nos(); if (quantum) { Sfx.warp(); warpFlash = 1; } } }
            if (autoShift && !P.stuck && P.shiftT <= 0 && P.gear < P.spec.gears.length - 1 && P.rpm >= P.spec.shiftRpm[P.gear] * 0.97) { if (shiftUp(P)) { Sfx.shift(); shifts++; } }
            if (P.spinning) spinTime += DT;
            // you downshift yourself now; the box only drops a gear on its own to stop the motor bogging (or with Auto gearbox on)
            if (road) { if (autoShift || P.rpm < P.spec.peak * 0.32) autoDown(P); roadPhysics(P, (inp.right ? 1 : 0) - (inp.left ? 1 : 0), true); }
          } else { P.gas = false; if (road) P.resist = 0.9 * P.spec.kg * G; }
          oppThink(raceT);
          step(P, DT, raceT, finish);
          step(O, DT, raceT, finish);
        }
        if (road && !crashed && !P.done) {
          const vlim = cornerSpeed(track.maxAhead(P.x + 20, 140), P.spec.grip, P.spec.cl, P.spec.kg);
          tooFast = P.v > vlim * 1.05;
        }
        if (phaseT > 0.8 && !crashed && raceT > failMsgUntil) msg = '';
        if (P.done && O.done && !finishedAt) finishedAt = raceT;
        const grace = road ? 10 : 6;
        if ((P.done || O.done) && !finishedAt && raceT > Math.min(P.finishT || 999, O.finishT || 999) + grace) {
          if (!O.done) { O.done = true; O.finishT = 99; O.trap = O.v; }
          if (!P.done) { P.done = true; P.finishT = 99; P.trap = P.v; }
          finishedAt = raceT;
        }
        if (crashed && !spectate && !finishedAt && raceT > crashT + 2.5) { finishedAt = raceT - 1.6; fastForwardOpp(raceT); if (!O.done) O.finishT = 99; }
        if (skipRef.current && acc > DT) acc = 0;
        if (spectate) {
          if (P.done && O.done && raceT > failMsgUntil) { msg = (P.finishT <= O.finishT ? spectate.nameA : spectate.nameB).split(' ')[0].toUpperCase() + ' WINS'; flash = Math.floor(raceT * 6) % 2 === 0; }
        } else if (!crashed) {
          if (P.done && !msg) msg = P.finishT < (O.finishT || 999) ? 'YOU WIN!' : O.done ? 'BEATEN!' : 'FINISH!';
          if (P.done && O.done) { msg = P.finishT <= O.finishT ? 'YOU WIN!' : 'BEATEN!'; flash = Math.floor(raceT * 6) % 2 === 0; }
        } else flash = Math.floor(raceT * 6) % 2 === 0;
        if (finishedAt && (raceT > finishedAt + 1.6 || (skipRef.current && raceT > finishedAt + 0.05)) && !reported) {
          reported = true;
          onDone({
            won: !crashed && P.finishT <= O.finishT,
            crashed, mode, failed, spinTime: spinTime + brakeTime * 0.15, shifts, nosUsed, oppFailed, oppCrashed, oppNos: O.nosLeft < O.spec.nosDur,
            pET: P.finishT, pTrap: P.trap, oET: O.finishT, oTrap: O.trap, limiterTime: P.limiterTime,
          });
        }
      }

      pv.update({ rpm: P.rpm, load: P.gas ? 1 : 0.2, spin: P.spinning || (road && P.sliding && P.v > 8), nos: P.nosOn, limiter: P.limiter, boost: pSpec.lag && P.gas ? Math.min(1, P.rpm / pSpec.peak) : 0 });
      const gap = Math.abs(O.x - P.x);
      ov.update({ rpm: O.rpm, load: (O.gas ? 1 : 0.2) * Math.max(0.15, 1 - gap / 150), spin: O.spinning && gap < 40, nos: O.nosOn && gap < 40, limiter: O.limiter });

      warpFlash = Math.max(0, warpFlash - dt * 2.5);
      rend.frame({ player: P, opp: O, finish, phase, tree, t: phase === 'race' ? raceT : 0, units, flash, msg, quantum, warpFlash, track, crashed, tooFast, labels: spectate ? [spectate.nameA.split(' ')[0], spectate.nameB.split(' ')[0]] : null });
      raf = requestAnimationFrame(loop);
    };
    const start = () => { last = performance.now(); raf = requestAnimationFrame(loop); };
    if (document.fonts && document.fonts.load) document.fonts.load('10px "Press Start 2P"').then(start, start); else start();

    const key = (down) => (e) => {
      if (e.repeat) return;
      const set = (k) => { input.current[k] = down; setPressed((p) => ({ ...p, [k]: down })); e.preventDefault(); };
      if (e.code === 'ArrowUp' || e.code === 'Space') set('gas');
      if (road && (e.code === 'ArrowLeft' || e.code === 'KeyA')) set('left');
      if (road && (e.code === 'ArrowDown' || e.code === 'KeyB')) set('brake');
      if (down && road && (e.code === 'KeyX' || e.code === 'KeyZ')) input.current.down = true;
      if (road && (e.code === 'ArrowRight' || e.code === 'KeyD')) set('right');
      if (down && ((!road && e.code === 'ArrowRight') || e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyS')) input.current.shift = true;
      if (down && e.code === 'KeyN') input.current.nos = true;
    };
    const kd = key(true), ku = key(false);
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
    return () => {
      cancelAnimationFrame(raf); pv.stop(); ov.stop();
      window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const HOLD = ['gas', 'left', 'right', 'brake'];
  const hold = (name, val) => (e) => {
    e.preventDefault();
    if (HOLD.includes(name)) input.current[name] = val;
    else if (val) input.current[name] = true;
    setPressed((p) => ({ ...p, [name]: val }));
  };
  const bind = (name) => ({
    onPointerDown: (e) => { e.currentTarget.setPointerCapture?.(e.pointerId); hold(name, true)(e); },
    onPointerUp: hold(name, false),
    onPointerCancel: hold(name, false),
    onContextMenu: (e) => e.preventDefault(),
  });
  const cls = (name, base) => 'pad ' + base + (pressed[name] ? ' on' : '');

  return (
    <div className="race">
      <div className="race-hud-top">
        <span className="vs-you">{spectate ? spectate.nameA : 'YOU'}</span>
        <span className="vs-mid">{road ? 'ROAD RACE' : 'vs'}</span>
        <span className="vs-them">{rival.name}</span>
      </div>
      <canvas ref={canvasRef} width={W} height={H} className="race-canvas" />
      {spectate ? (
        <div className="race-controls watch">
          <div className="watch-info">
            <span className="hl">RIDING ALONG WITH YOUR PICK</span>
            <span>Your bet: <b>${spectate.bet.stake.toLocaleString('en-US')}</b> on <b className="cy">{spectate.nameA}</b> @ {spectate.bet.odds.toFixed(2)}</span>
            <span>Pays ${Math.round(spectate.bet.stake * spectate.bet.odds).toLocaleString('en-US')} if they win</span>
          </div>
          <button className="pad pad-shift" onClick={() => { skipRef.current = true; }}>SKIP ▶▶</button>
        </div>
      ) : road ? (
        <div className="race-controls road">
          <button className={cls('gas', 'pad-gas g')} {...bind('gas')}>GAS</button>
          <button className={cls('brake', 'pad-brake b')} {...bind('brake')}>BRAKE</button>
          <button className={cls('left', 'pad-steer l')} {...bind('left')}>◀</button>
          <button className={cls('right', 'pad-steer r')} {...bind('right')}>▶</button>
          <button className={cls('shift', 'pad-shift s')} {...bind('shift')}>{autoShift ? 'AUTO' : 'UP'}<small>shift</small></button>
          <button className={cls('down', 'pad-shift d')} {...bind('down')}>DOWN<small>shift</small></button>
          <button className={cls('nos', 'pad-nos n')} disabled={!hasNos} {...bind('nos')}>N₂O</button>
        </div>
      ) : (
        <div className="race-controls">
          <button className={cls('gas', 'pad-gas')} {...bind('gas')}>GAS<small>hold</small></button>
          <button className={cls('nos', 'pad-nos')} disabled={!hasNos} {...bind('nos')}>N₂O</button>
          <button className={cls('shift', 'pad-shift')} {...bind('shift')}>
            {autoShift ? 'AUTO' : 'SHIFT'}<small>{autoShift ? 'gearbox' : 'tap'}</small>
          </button>
        </div>
      )}
    </div>
  );
}
