import react from '@vitejs/plugin-react';
import { defaultClientConditions, defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  // Relative asset paths so the build also loads inside Electron.
  base: './',
  resolve: {
    // Use workspace packages' TypeScript source directly (see their package.json exports).
    conditions: ['@my-slow-fi/source', ...defaultClientConditions],
  },
  server: {
    port: 5173,
    strictPort: true,
  },
  build: {
    // Loaded locally (Electron or localhost), so one large Ionic chunk is fine for now.
    chunkSizeWarningLimit: 2000,
  },
});
