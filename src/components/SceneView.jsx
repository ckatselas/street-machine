import { useEffect, useRef } from 'react';
import { SCENES, SW, SH } from '../game/scenes.js';

// Animated pixel backdrop. `data` is read through a ref so the loop never restarts.
export default function SceneView({ scene, data, onClick, children }) {
  const ref = useRef(null);
  const dataRef = useRef(data);
  dataRef.current = data;

  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const g = cv.getContext('2d');
    g.imageSmoothingEnabled = false;
    const draw = SCENES[scene];
    let raf = 0, last = 0;
    const t0 = performance.now();
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      if (now - last < 66) return; // ~15fps is plenty for pixel art
      last = now;
      g.clearRect(0, 0, SW, SH);
      try { draw(g, (now - t0) / 1000, dataRef.current || {}); } catch (e) { /* never let a backdrop crash the app */ }
    };
    const start = () => { raf = requestAnimationFrame(loop); };
    if (document.fonts?.load) document.fonts.load('8px "Press Start 2P"').then(start, start); else start();
    return () => cancelAnimationFrame(raf);
  }, [scene]);

  return (
    <div className={'scene' + (onClick ? ' tappable' : '')} onClick={onClick}>
      <canvas ref={ref} width={SW} height={SH} />
      {children}
    </div>
  );
}
