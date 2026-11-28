// Builds every page as one self-contained HTML file in dist-single/ (see vite.config.js).
// vite-plugin-singlefile inlines one entry per build, so each page gets its own run.
import { execSync } from 'node:child_process';
import { PAGES } from '../vite.config.js';

for (const page of PAGES) {
  execSync('npx vite build --mode single --logLevel warn', { stdio: 'inherit', env: { ...process.env, PAGE: page } });
  console.log(`dist-single/${page}`);
}
