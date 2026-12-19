import { defineConfig } from 'vite';
import pkg from './package.json' with { type: 'json' };
import { stripDevOnlyFiles } from './tools/build/strip-dev-files.ts';
import { districtEditorPlugin } from './tools/district/vite-plugin.ts';

export default defineConfig({
  // Relative base keeps the build path-agnostic: domain root on the droplet
  // and inside itch.io's iframe (plan 01 §10).
  base: './',
  // The district placement editor's save and bake endpoints (dev server only).
  plugins: [districtEditorPlugin(), stripDevOnlyFiles()],
  define: {
    // Written into every save envelope (plan 16 §5.1).
    __GAME_VERSION__: JSON.stringify(pkg.version),
  },
  build: {
    target: 'es2022',
    // Off by default: each chunk's .map is an extra file in dist, and itch.io's
    // zip upload caps a build at 1000 files. SOURCEMAP=1 npm run build to keep them.
    sourcemap: process.env.SOURCEMAP === '1',
    // three.js alone is ~700 kB; code splitting comes with zone streaming (plan 03).
    chunkSizeWarningLimit: 1000,
  },
  worker: {
    format: 'es',
  },
});
