/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

const ISOLATION_HEADERS = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'credentialless',
};

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'Touch to Gaze',
        short_name: 'TouchToGaze',
        description: 'Offline-first communication aid that grows with you from touch to eye gaze.',
        theme_color: '#1c1d21',
        background_color: '#1c1d21',
        display: 'fullscreen',
        orientation: 'any',
        icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }],
      },
      workbox: {
        // Everything the app needs to speak must work with zero network.
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,json,obf,wasm,task}'],
        maximumFileSizeToCacheInBytes: 30 * 1024 * 1024,
        // The offline voice (D-020) is fetched only when someone chooses it: its model
        // (pocket-tts-onnx keeps it in the Cache API) and onnxruntime's WebAssembly
        // (bundled by Vite, cached on first use below). It then works offline.
        // espeak-ng is only for the Hebrew path and is never loaded for English.
        globIgnores: ['**/models/pocket-tts-*/**', '**/assets/ort-wasm*', '**/assets/espeak-ng*'],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => /\/assets\/ort-wasm[^/]*\.wasm$/.test(url.pathname),
            handler: 'CacheFirst',
            options: { cacheName: 'offline-voice-runtime', expiration: { maxEntries: 4 } },
          },
          {
            // The two small files that describe the installed voice. Without a copy, the app would think "none" when the server
            // can't be reached, and the person would lose their own voice just when offline.
            urlPattern: ({ url }) => /\/models\/pocket-tts-[\w-]+\/(manifest|assets)\.json$/.test(url.pathname),
            handler: 'NetworkFirst',
            options: { cacheName: 'offline-voice-description', networkTimeoutSeconds: 4 },
          },
        ],
      },
    }),
  ],
  // The offline voice runs in a module worker that loads its own chunks.
  worker: { format: 'es' },
  // Cross-origin isolation lets the offline voice use several CPU threads (D-020).
  // `credentialless` keeps same-origin assets working; production hosting must send
  // the same two headers (see docs/DEPLOY notes in README).
  server: { headers: ISOLATION_HEADERS },
  preview: { headers: ISOLATION_HEADERS },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/test/setup.ts'],
  },
});
