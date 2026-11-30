import { useEffect, useRef, useState } from 'react';
import { buildSpec, newRacer, revIdle, step, shiftUp, fireNos, aiThink, makeAi } from '../game/physics.js';
import { createRenderer, W, H } from '../game/render.js';
import { EngineVoice, Sfx, Music } from '../game/audio.js';
import { PARTS } from '../game/data.js';

// Drag race screen. Calls onDone(result) when both cars finish.
export default function Race({ car, rival, rivalCar, dist, units, autoShift, onDone }) {
  const canvasRef = useRef(null);
  const input = useRef({ gas: false, shift: false, nos: false });
  const [hasNos, setHasNos] = useState(false);
  const [pressed, setPressed] = useState({ gas: false, shift: false, nos: false });

  useEffect(() => {
    Music.stop();
    const pSpec = buildSpec(car);
    const oSpec = buildSpec(rivalCar);
    setHasNos(pSpec.nosDur > 0);
    const P = newRacer(pSpec), O = newRacer(oSpec);
    const quantum = car.model === 'delorean' && PARTS.induction.tiers[car.parts?.induction || 0].look === 'quantum';
    let warpFlash = 0;
    const ai = makeAi(rival.skill);
    const rend = createRenderer(canvasRef.current, car, rivalCar);
    const pv = new EngineVoice({ cyl: pSpec.cyl, rotary: pSpec.rotary, loud: pSpec.loud, pan: -0.15, vol: 0.5 });
    const ov = new EngineVoice({ cyl: oSpec.cyl, rotary: oSpec.rotary, loud: oSpec.loud, pan: 0.5, vol: 0.22 });

    let phase = 'stage', tree = 0, phaseT = 0, raceT = 0, last = performance.now(), raf = 0, msg = 'GET READY', flash = false;
    let finishedAt = 0, reported = false;
    const DT = 1 / 120;
    let acc = 0;

    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      phaseT += dt;
      const inp = input.current;

      if (phase === 'stage') {
        P.gas = inp.gas; revIdle(P, dt);
        O.gas = Math.random() < 0.08 ? !O.gas : O.gas; revIdle(O, dt);
        msg = phaseT < 1.2 ? 'GET READY' : 'HOLD GAS';
        if (phaseT > 2.2) { phase = 'tree'; phaseT = 0; tree = 0; msg = ''; }
      } else if (phase === 'tree') {
        P.gas = inp.gas; revIdle(P, dt);
        O.gas = phaseT > 0.9; revIdle(O, dt);
        const nt = Math.min(3, Math.floor(phaseT / 0.5) + 1);
        if (nt !== tree) { tree = nt; Sfx.amber(); }
        if (phaseT >= 1.5) { phase = 'race'; phaseT = 0; Sfx.green(); msg = 'GO!'; }
      } else if (phase === 'race') {
        acc += dt;
        while (acc >= DT) {
          acc -= DT; raceT += DT;
          if (!P.done) {
            P.gas = inp.gas;
            if (inp.shift) { inp.shift = false; if (shiftUp(P)) Sfx.shift(); }
            if (inp.nos) { inp.nos = false; if (fireNos(P)) { Sfx.nos(); if (quantum) { Sfx.warp(); warpFlash = 1; } } }
            if (autoShift && P.shiftT <= 0 && P.gear < P.spec.gears.length - 1 && P.rpm >= P.spec.shiftRpm[P.gear] * 0.97) { if (shiftUp(P)) Sfx.shift(); }
          } else P.gas = false;
          if (!O.done) aiThink(O, ai, raceT); else O.gas = false;
          step(P, DT, raceT, dist);
          step(O, DT, raceT, dist);
        }
        if (phaseT > 0.8) msg = '';
        if (P.done && O.done && !finishedAt) finishedAt = raceT;
        // safety: if one car is way behind, finish 6s after the first
        if ((P.done || O.done) && !finishedAt && raceT > Math.min(P.finishT || 999, O.finishT || 999) + 6) {
          if (!O.done) { O.done = true; O.finishT = 99; O.trap = O.v; }
          if (!P.done) { P.done = true; P.finishT = 99; P.trap = P.v; }
          finishedAt = raceT;
        }
        if (P.done && !msg) { msg = P.finishT < (O.finishT || 999) ? 'YOU WIN!' : O.done ? 'BEATEN!' : 'FINISH!'; }
        if (P.done && O.done) { msg = P.finishT <= O.finishT ? 'YOU WIN!' : 'BEATEN!'; flash = Math.floor(raceT * 6) % 2 === 0; }
        if (finishedAt && raceT > finishedAt + 1.6 && !reported) {
          reported = true;
          onDone({
            won: P.finishT <= O.finishT,
            pET: P.finishT, pTrap: P.trap, oET: O.finishT, oTrap: O.trap, limiterTime: P.limiterTime,
          });
        }
      }

      pv.update({ rpm: P.rpm, load: P.gas ? 1 : 0.2, spin: P.spinning, nos: P.nosOn, limiter: P.limiter, boost: pSpec.lag && P.gas ? Math.min(1, P.rpm / pSpec.peak) : 0 });
      const gap = Math.abs(O.x - P.x);
      ov.update({ rpm: O.rpm, load: (O.gas ? 1 : 0.2) * Math.max(0.15, 1 - gap / 150), spin: O.spinning && gap < 40, nos: O.nosOn && gap < 40, limiter: O.limiter });

      warpFlash = Math.max(0, warpFlash - dt * 2.5);
      rend.frame({ player: P, opp: O, finish: dist, phase, tree, t: phase === 'race' ? raceT : 0, units, flash, msg, quantum, warpFlash });
      raf = requestAnimationFrame(loop);
    };
    const start = () => { last = performance.now(); raf = requestAnimationFrame(loop); };
    if (document.fonts && document.fonts.load) document.fonts.load('10px "Press Start 2P"').then(start, start); else start();

    const key = (down) => (e) => {
      if (e.repeat) return;
      if (e.code === 'ArrowUp' || e.code === 'Space') { input.current.gas = down; setPressed((p) => ({ ...p, gas: down })); e.preventDefault(); }
      if (down && (e.code === 'ArrowRight' || e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyS')) input.current.shift = true;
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

  const hold = (name, val) => (e) => {
    e.preventDefault();
    if (name === 'gas') input.current.gas = val;
    else if (val) input.current[name] = true;
    setPressed((p) => ({ ...p, [name]: val }));
  };
  const bind = (name) => ({
    onPointerDown: (e) => { e.currentTarget.setPointerCapture?.(e.pointerId); hold(name, true)(e); },
    onPointerUp: hold(name, false),
    onPointerCancel: hold(name, false),
    onContextMenu: (e) => e.preventDefault(),
  });

  return (
    <div className="race">
      <div className="race-hud-top">
        <span className="vs-you">YOU</span>
        <span className="vs-mid">vs</span>
        <span className="vs-them">{rival.name}</span>
      </div>
      <canvas ref={canvasRef} width={W} height={H} className="race-canvas" />
      <div className="race-controls">
        <button className={'pad pad-gas' + (pressed.gas ? ' on' : '')} {...bind('gas')}>GAS<small>hold</small></button>
        <button className={'pad pad-nos' + (pressed.nos ? ' on' : '')} disabled={!hasNos} {...bind('nos')}>N₂O</button>
        <button className={'pad pad-shift' + (pressed.shift ? ' on' : '')} {...bind('shift')}>
          {autoShift ? 'AUTO' : 'SHIFT'}<small>{autoShift ? 'gearbox' : 'tap'}</small>
        </button>
      </div>
    </div>
  );
}
