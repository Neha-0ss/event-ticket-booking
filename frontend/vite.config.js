import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Forwards /api calls to the backend, so the frontend can use relative URLs.
    proxy: { '/api': 'http://localhost:5000' },
  },
});
