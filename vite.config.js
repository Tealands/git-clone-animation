import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const usePolling = process.env.VITE_USE_POLLING === '1';

export default defineConfig({
  plugins: [react()],
  server: {
    watch: {
      ignored: ['**/.vs/**'],
      ...(usePolling ? { usePolling: true, interval: 1000 } : {}),
    },
  },
});