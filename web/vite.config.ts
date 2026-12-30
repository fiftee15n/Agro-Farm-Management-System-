import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'গরুর খামার',
        short_name: 'গরুর খামার',
        lang: 'bn',
        start_url: '/',
        display: 'standalone',
        background_color: '#ecf0ea',
        theme_color: '#cfe3e8',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,woff2,webp,png}'], navigateFallbackDenylist: [/^\/api\//] },
    }),
  ],
  server: { port: 5173, proxy: { '/api': 'http://localhost:4000' } },
});
