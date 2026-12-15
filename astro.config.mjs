// @ts-check
import { defineConfig } from 'astro/config';

// Static site. Language detection on "/" is done by the Cloudflare worker
// in src/worker.ts (saved choice > browser language > Hebrew).
export default defineConfig({
  site: 'https://shvil.run',
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory', assets: 'assets' },
});
