import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // GitHub Pages uses the repository subpath by default; Azure Static Web Apps can build with VITE_BASE_PATH=/.
  base: process.env.AZURE_STATIC_WEB_APPS ? '/' : '/solitaire-collection/',
  plugins: [react(), tailwindcss()],
  build: {
    manifest: true,
  },
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['src/__tests__/**/*.test.{ts,tsx}'],
  },
});

  
