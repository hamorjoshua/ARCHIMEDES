import { defineConfig } from 'vite';
import { frame } from './src/frame/plugin.ts';

export default defineConfig({
  plugins: [frame({
    name: '02 · Perfect Harmony',
    shortName: 'Perfect Harmony',
    description: 'Govern one of four counties and secure Certification in The Atlas of Perfect Harmony within ten periods.',
    bar: '#162e2e',
    paper: '#f9efd9',
  })],
});
