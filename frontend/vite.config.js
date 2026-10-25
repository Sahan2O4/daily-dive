import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    port: 5173,
    fs: { allow: ['..'] },           // lets the frontend import ../shared
    proxy: { '/api': 'http://localhost:4000' }
  }
});
