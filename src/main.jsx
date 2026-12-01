import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/press-start-2p/400.css';
import './styles.css';
import App from './App.jsx';

// Stop iOS double-tap zoom and pinch zoom inside the game.
let lastTouch = 0;
document.addEventListener('touchend', (e) => {
  const now = Date.now();
  if (now - lastTouch < 300 && e.target.closest('button')) e.preventDefault();
  lastTouch = now;
}, { passive: false });
document.addEventListener('gesturestart', (e) => e.preventDefault());

createRoot(document.getElementById('root')).render(<App />);

// Self-update: Safari and Home Screen apps can keep an old copy of the page for a while.
// On launch (and whenever the app comes back to the foreground) check whether a newer build is
// live, and reload once if it is. Skipped for the single-file preview build.
const current = [...document.scripts].find((s) => s.type === 'module' && s.src)?.src;
async function checkForUpdate() {
  if (!current || !navigator.onLine) return;
  try {
    const html = await (await fetch('./index.html?v=' + Date.now(), { cache: 'no-store' })).text();
    const live = html.match(/<script[^>]*type="module"[^>]*src="([^"]+\.js)"/)?.[1];
    if (live && !current.endsWith(live.replace(/^\.\//, ''))) {
      if (sessionStorage.getItem('sm-reloaded') === live) return; // never loop
      sessionStorage.setItem('sm-reloaded', live);
      location.reload();
    }
  } catch (e) { /* offline or blocked: keep playing the cached build */ }
}
checkForUpdate();
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkForUpdate(); });
