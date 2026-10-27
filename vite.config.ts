import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(({ isSsrBuild }) => {
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve('.'),
      },
    },
    build: isSsrBuild
      ? {
          rolldownOptions: {
            output: {
              codeSplitting: false,
            },
          },
        }
      : {
          rolldownOptions: {
            output: {
              // Split stable vendor code and the large curriculum data into their
              // own files so they cache independently of app code changes.
              codeSplitting: {
                groups: [
                  { name: 'vendor-react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/, priority: 30 },
                  { name: 'vendor-supabase', test: /node_modules[\\/]@supabase[\\/]/, priority: 20 },
                  { name: 'vendor-motion', test: /node_modules[\\/](motion|framer-motion|motion-dom|motion-utils)[\\/]/, priority: 20 },
                  { name: 'curriculum-data', test: /src[\\/]data[\\/]/, priority: 10 },
                ],
              },
            },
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
