import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'logo-dark.png', 'pwa-*.png'],
      manifest: {
        name: 'ShopTrack - Point of Sale & Inventory',
        short_name: 'ShopTrack',
        description: 'Enterprise Retail POS & Inventory Management System',
        theme_color: '#0f172a',
        background_color: '#0f172a',
        display: 'standalone',
        orientation: 'portrait-primary',
        scope: '/',
        start_url: '/',
        icons: [
          { src: '/pwa-72x72.png',           sizes: '72x72',   type: 'image/png' },
          { src: '/pwa-96x96.png',           sizes: '96x96',   type: 'image/png' },
          { src: '/pwa-128x128.png',         sizes: '128x128', type: 'image/png' },
          { src: '/pwa-144x144.png',         sizes: '144x144', type: 'image/png' },
          { src: '/pwa-152x152.png',         sizes: '152x152', type: 'image/png' },
          { src: '/pwa-192x192.png',         sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/pwa-384x384.png',         sizes: '384x384', type: 'image/png' },
          { src: '/pwa-512x512.png',         sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/pwa-maskable-512x512.png',sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        categories: ['business', 'finance', 'productivity'],
        shortcuts: [
          {
            name: 'New Sale',
            short_name: 'Sale',
            description: 'Record a new sale transaction',
            url: '/sales',
            icons: [{ src: '/pwa-96x96.png', sizes: '96x96' }],
          },
          {
            name: 'Products',
            short_name: 'Products',
            description: 'Manage product inventory',
            url: '/products',
            icons: [{ src: '/pwa-96x96.png', sizes: '96x96' }],
          },
        ],
      },
      workbox: {
        // Cache static app shell aggressively
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        // Network-first for API calls (always fresh data)
        runtimeCaching: [
          {
            urlPattern: /^https?:\/\/.*\/api\/.*/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'shoptrack-api-cache',
              expiration: { maxEntries: 100, maxAgeSeconds: 60 * 60 * 24 }, // 24h max
              networkTimeoutSeconds: 5,
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
        // Don't precache large logo assets
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024, // 3 MB
      },
      devOptions: {
        enabled: false, // Disable SW in dev to avoid caching confusion
      },
    }),
  ],
  resolve: {
    alias: {
      '@': '/src',
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
})
