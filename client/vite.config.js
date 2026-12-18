import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // When VITE_API_URL is not set, the client calls /api and Vite forwards it to the server.
    proxy: { '/api': 'http://localhost:5000' },
  },
});
