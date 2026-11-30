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
