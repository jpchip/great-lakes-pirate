import { readdirSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';

/**
 * Files in public/ that tools and reviewers read but the game never fetches:
 * per-sound provenance records, the audio docs and .gitkeep markers. They add
 * ~240 files to dist, and itch.io's zip upload caps a build at 1000 files.
 */
export const DEV_ONLY = /(\.provenance\.json|\.md|\.gitkeep)$/;

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, out);
    else if (DEV_ONLY.test(name)) out.push(path);
  }
  return out;
}

export function stripDevOnlyFiles(): Plugin {
  let outDir = 'dist';
  return {
    name: 'strip-dev-only-files',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir;
    },
    closeBundle() {
      for (const path of walk(outDir)) rmSync(path);
    },
  };
}
