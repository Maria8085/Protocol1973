import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { briefingTakes } from './scripts/briefing-takes.mjs';

export default defineConfig({
  base: './',
  plugins: [briefingTakes(), react()],
});
