import { defineConfig } from 'vite';
import type { Plugin } from 'vite';

const fixPublicCssUrls = (): Plugin => ({
  name: 'fix-public-css-urls',
  enforce: 'post',
  generateBundle(_options, bundle) {
    for (const item of Object.values(bundle)) {
      if (item.type !== 'asset' || !item.fileName.endsWith('.css') || typeof item.source !== 'string') continue;
      item.source = item.source
        .replaceAll('url(game-assets/', 'url(../game-assets/')
        .replaceAll('url("game-assets/', 'url("../game-assets/')
        .replaceAll("url('game-assets/", "url('../game-assets/")
        .replaceAll('url(bibi-', 'url(../bibi-')
        .replaceAll('url("bibi-', 'url("../bibi-')
        .replaceAll("url('bibi-", "url('../bibi-");
    }
  },
});
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react(), fixPublicCssUrls()],
  base: '/6A-5_exam/',
  publicDir: 'public',
  build: {
    outDir: 'pages-dist',
    emptyOutDir: true,
  },
});
