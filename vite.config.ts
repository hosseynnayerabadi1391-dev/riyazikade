import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icon-192.png', 'icon-512.png'],
      manifest: {
        name: 'ریاضی‌کده | از صفر تا سمپاد',
        short_name: 'ریاضی‌کده',
        description: 'پلتفرم جامع آموزش ریاضی پایه نهم؛ از صفر تا سطح سمپاد با آزمایشگاه تعاملی، واقعیت افزوده و مربی هوشمند',
        lang: 'fa',
        dir: 'rtl',
        theme_color: '#2563eb',
        background_color: '#f2f5fa',
        display: 'standalone',
        orientation: 'portrait-primary',
        start_url: './',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024
      }
    })
  ],
  build: { target: 'es2020', chunkSizeWarningLimit: 1800 },
  server: {
    proxy: {
      '/freellmapi': {
        target: 'http://127.0.0.1:31415',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/freellmapi/, ''),
      },
    },
  },
  preview: {
    allowedHosts: true,
    proxy: {
      '/freellmapi': {
        target: 'http://127.0.0.1:31415',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/freellmapi/, ''),
      },
    },
  },
});
