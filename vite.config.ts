import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Preloads critical woff2 fonts + hero WebP image in dist/index.html to kill CLS & speed up LCP
      {
        name: 'inject-critical-preloads',
        apply: 'build',
        transformIndexHtml(html, ctx) {
          const bundle = ctx.bundle;
          if (!bundle) return html;
          const tags: Array<{
            tag: string;
            attrs: Record<string, string>;
            injectTo: 'head-prepend';
          }> = [];
          for (const fileName of Object.keys(bundle)) {
            if (
              fileName.endsWith('.woff2') &&
              (fileName.includes('cormorant-garamond-latin-400-normal') ||
                fileName.includes('cormorant-garamond-latin-400-italic') ||
                fileName.includes('cormorant-garamond-latin-600-normal') ||
                fileName.includes('manrope-latin-400-normal') ||
                fileName.includes('cinzel-latin-500-normal'))
            ) {
              tags.push({
                tag: 'link',
                attrs: {
                  rel: 'preload',
                  as: 'font',
                  type: 'font/woff2',
                  href: `/${fileName}`,
                  crossorigin: '',
                },
                injectTo: 'head-prepend',
              });
            }
            if (fileName.endsWith('.webp') && fileName.includes('echi_hero_backdrop_mobile')) {
              tags.push({
                tag: 'link',
                attrs: {
                  rel: 'preload',
                  as: 'image',
                  type: 'image/webp',
                  href: `/${fileName}`,
                  media: '(max-width: 767px)',
                  fetchpriority: 'high',
                },
                injectTo: 'head-prepend',
              });
            } else if (fileName.endsWith('.webp') && fileName.includes('echi_hero_backdrop')) {
              tags.push({
                tag: 'link',
                attrs: {
                  rel: 'preload',
                  as: 'image',
                  type: 'image/webp',
                  href: `/${fileName}`,
                  media: '(min-width: 768px)',
                  fetchpriority: 'high',
                },
                injectTo: 'head-prepend',
              });
            }
          }
          return { html, tags };
        },
      },
      // Copies src/assets into dist/ so root-relative URLs still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
