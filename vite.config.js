import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { basename } from 'node:path';

const root = fileURLToPath(new URL('.', import.meta.url));
export const PAGES = ['index.html', 'services.html', 'about.html', 'contact.html', 'guide.html'];   // guide.html: Motion trial page

/**
 * Shared header, footer and icon set: `<!-- @include header.html -->` is replaced with
 * partials/header.html in dev and in the build, so there is one copy of each. The menu
 * link to the current page gets aria-current="page".
 */
function partials() {
  return {
    name: 'amicis-partials',
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        const page = basename(ctx.filename || 'index.html');
        html = html.replace(/<!--\s*@include\s+([\w.-]+)\s*-->/g, (_, file) => readFileSync(`${root}partials/${file}`, 'utf8'));
        return html.replace(/<a href="\.\/([\w-]+\.html)" data-nav>/g, (m, href) => (href === page ? `<a href="./${href}" data-nav aria-current="page">` : m));
      },
    },
  };
}

// `npm run build`        → dist/ (all pages; deploy this folder to a web host)
// `npm run build:single` → dist-single/ (every page as one self-contained file, with its
//                          scripts, styles and fonts inside: these open and animate by
//                          double-clicking, with no server). Built one page at a time by
//                          tools/build-single.mjs, which sets PAGE for each run.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [partials(), ...(mode === 'single' ? [viteSingleFile()] : [])],
  build: mode === 'single'
    ? { outDir: 'dist-single', emptyOutDir: process.env.PAGE === PAGES[0], assetsInlineLimit: 100000000, cssCodeSplit: false,
        rollupOptions: { input: `${root}${process.env.PAGE || PAGES[0]}` } }
    : { outDir: 'dist', assetsInlineLimit: 4096, rollupOptions: { input: Object.fromEntries(PAGES.map(p => [p.replace('.html', ''), `${root}${p}`])) } },
}));
