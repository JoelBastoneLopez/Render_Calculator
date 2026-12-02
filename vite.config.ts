import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  const isExt = mode === 'extension';

  return {
    base: './',
    plugins: [react(), tailwindcss()],
    publicDir: isExt ? 'public-ext' : 'public-web',
    build: {
      outDir: isExt ? 'dist-extension' : 'dist-web',
      emptyOutDir: true,
      rollupOptions: isExt
        ? {
            input: {
              popup: resolve(__dirname, 'popup.html'),
              sidepanel: resolve(__dirname, 'sidepanel.html'),
              background: resolve(__dirname, 'src/background/service-worker.ts'),
            },
            output: {
              entryFileNames: (chunk) =>
                chunk.name === 'background' ? 'background.js' : 'assets/[name]-[hash].js',
            },
          }
        : {
            input: {
              main: resolve(__dirname, 'index.html'),
            },
          },
    },
  };
});
