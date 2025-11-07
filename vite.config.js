import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './', // 👈 esto es lo importante para Electron
  plugins: [react()],
  include: ['jwt-decode'],
  optimizeDeps: {
    include: ['qrcode.react'],
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:1234', // 👈 apunta a tu backend local en Electron
        changeOrigin: true,
        secure: false,
      }
    }
  }
});
