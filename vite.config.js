import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// base: './' keeps every asset path relative, so the build works on
// GitHub Pages under https://<user>.github.io/<repo>/ without changes.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: mode === 'single' ? [react(), viteSingleFile()] : [react()],
  build: {
    target: 'es2019',
    // the full build ships the game (index.html) and the car catalog (catalog.html);
    // the single-file preview build is the game only
    rollupOptions: mode === 'single' ? {} : { input: { main: 'index.html', catalog: 'catalog.html' } },
  },
}));
