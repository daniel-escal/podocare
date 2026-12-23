import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    // Los paquetes internos se consumen desde su código fuente, sin compilarlos antes.
    conditions: ['source', 'module', 'browser', 'development|production'],
  },
  server: { port: 5180, strictPort: true, proxy: { '/api': 'http://localhost:4000' } },
  preview: { port: 5180, strictPort: true, proxy: { '/api': 'http://localhost:4000' } },
  test: { environment: 'jsdom', globals: true, setupFiles: ['src/test-setup.ts'] },
});
