import { defineConfig } from 'vite';

// dist/ es la carpeta que se sube al servidor; herramientas/empaquetar.mjs le añade paquete.js.
export default defineConfig({
  base: './',
  server: { port: 5193, strictPort: true },
  build: { outDir: 'dist', assetsInlineLimit: 200000, chunkSizeWarningLimit: 2000, modulePreload: false, rolldownOptions: { output: { format: 'iife' } } },
  plugins: [{
    name: 'script-clasico',
    apply: 'build',
    enforce: 'post',
    transformIndexHtml: (html) => html.replace(/<script type="module" crossorigin /g, '<script defer ').replace(/<link rel="stylesheet" crossorigin /g, '<link rel="stylesheet" '),
  }],
});
