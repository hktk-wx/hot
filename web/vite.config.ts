import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // Windows 上 vite 默认 host=localhost 只绑 IPv6 [::1]，Node/部分浏览器连不上；显式绑 IPv4 回环
    host: '127.0.0.1',
    proxy: {
      '/api': 'http://localhost:4000',
      '/socket.io': { target: 'http://localhost:4000', ws: true },
    },
  },
});
