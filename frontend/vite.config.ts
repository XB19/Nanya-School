import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Les appels /api sont redirigés vers le backend Spring Boot (port 8080).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:8080',
    },
  },
});
