import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';
import {stripLearnerAnswerKeysPlugin} from './scripts/viteStripAnswerKeysPlugin.ts';

export default defineConfig(({ mode, isSsrBuild }) => {
  const isDemoEnabled =
    mode !== 'production' ||
    process.env.VITE_ENABLE_DEMO === 'true' ||
    process.env.VITE_DEMO_MODE === 'true' ||
    process.env.ALLOW_DEMO_ACCOUNTS === 'true';

  return {
    define: {
      __JIFUNO_DEMO_MODE__: JSON.stringify(isDemoEnabled),
      'import.meta.env.VITE_DEMO_MODE': JSON.stringify(isDemoEnabled ? 'true' : 'false'),
    },
    plugins: [stripLearnerAnswerKeysPlugin(Boolean(isSsrBuild)), react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve('.'),
      },
    },
    build: {
      sourcemap: false,
      rolldownOptions: isSsrBuild
        ? undefined
        : {
            output: {
              // Split stable vendor code and the large curriculum data into their
              // own files so they cache independently of app code changes.
              codeSplitting: {
                groups: [
                  { name: 'vendor-react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/, priority: 30 },
                  { name: 'vendor-supabase', test: /node_modules[\\/]@supabase[\\/]/, priority: 20 },
                  { name: 'vendor-motion', test: /node_modules[\\/](motion|framer-motion|motion-dom|motion-utils)[\\/]/, priority: 20 },
                  { name: 'curriculum-grade-3', test: /src[\\/]data[\\/]curriculum[\\/](?:grades|comprehensive)[\\/]grade3/, priority: 15 },
                  { name: 'curriculum-grade-4', test: /src[\\/]data[\\/]curriculum[\\/](?:grades|comprehensive)[\\/]grade4/, priority: 15 },
                  { name: 'curriculum-grade-5', test: /src[\\/]data[\\/]curriculum[\\/](?:grades|comprehensive)[\\/]grade5/, priority: 15 },
                  { name: 'curriculum-grade-6', test: /src[\\/]data[\\/]curriculum[\\/](?:grades|comprehensive)[\\/]grade6/, priority: 15 },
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
