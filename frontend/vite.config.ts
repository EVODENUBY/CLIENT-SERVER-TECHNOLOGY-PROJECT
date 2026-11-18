import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type UserConfig } from 'vite';

const config: UserConfig & { test: { testTimeout: number } } = {
  plugins: [react(), tailwindcss()],
  test: {
    testTimeout: 15000
  },
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:4000'
    }
  }
};

export default defineConfig(config);
