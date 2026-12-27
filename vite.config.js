import { fileRoutes } from 'filesystem-routing/vite';
import { defineConfig } from 'vite';
import solid from '@solidjs/vite-plugin';
import { prerender } from 'prerender-crawler/vite';
import { articleMarkdown } from './scripts/markdown.js';
import { href, navigation } from './src/site.js';

const pages = ['/', ...['zh', 'en'].flatMap((lang) =>
  navigation.map((section) => href(lang, section)),
)];

export default defineConfig({
  plugins: [
    articleMarkdown(),
    solid({ start: true, ssr: true, extensions: ['.jsx'] }),
    fileRoutes({ types: true }),
    prerender({ mode: 'static', pages }),
  ],
  server: { port: 3000 },
  worker: { format: 'es' },
  build: { target: 'esnext', assetsInlineLimit: 0 },
});
