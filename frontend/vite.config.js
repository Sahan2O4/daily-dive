import { defineConfig } from 'vite';

// The built game tells the browser to run only its own scripts, so injected code cannot steal a login.
// accounts.google.com is the "Continue with Google" button; the addresses are the ones Google lists.
const csp = {
  name: 'csp', apply: 'build',
  transformIndexHtml: { order: 'post', handler: () => {
    let api = ''; try { api = ' ' + new URL(process.env.VITE_API_BASE).origin; } catch { /* same site */ }
    return [{ tag: 'meta', injectTo: 'head-prepend', attrs: { 'http-equiv': 'Content-Security-Policy',
      content: `default-src 'self'; script-src 'self' https://accounts.google.com/gsi/client; style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/style; font-src 'self' data:; img-src 'self' data: blob:; connect-src 'self' https://accounts.google.com/gsi/${api}; frame-src https://accounts.google.com/gsi/; object-src 'none'; base-uri 'none'; form-action 'self'` } }];
  } }
};

export default defineConfig({
  plugins: [csp],
  server: {
    port: 5173,
    headers: { 'Referrer-Policy': 'no-referrer-when-downgrade' },   // Google asks for this on localhost
    fs: { allow: ['.', '../shared'] },   // the frontend and ../shared only, not the backend folder
    proxy: { '/api': 'http://localhost:4000' }
  }
});
