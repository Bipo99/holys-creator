import { defineConfig } from 'vite';

export default defineConfig({
  server: { port: 5195 },
  preview: { port: 5195 },
  build: {
    rollupOptions: {
      input: { main: 'index.html', area: 'area/index.html' },
    },
  },
  test: {
    include: ['tests/**/*.test.js'],
  },
});
