import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    sourcemap: false,
    // Target modern browsers for smaller output
    target: 'es2020',
    // CSS code splitting enabled by default, ensure minification
    cssMinify: 'lightningcss',
    // Inline assets smaller than 2KB
    assetsInlineLimit: 2048,
    rollupOptions: {
      output: {
        // Better chunk splitting for caching
        manualChunks(id) {
          // React core — rarely changes, long cache
          if (id.includes('node_modules/react/') || id.includes('node_modules/react-dom/')) {
            return 'vendor-react';
          }
          // All hooks in one chunk (they change together)
          if (id.includes('/src/hooks/')) {
            return 'hooks';
          }
          // Utilities in one chunk
          if (id.includes('/src/utils/') || id.includes('/src/lib/')) {
            return 'utils';
          }
        },
      },
    },
  },
  server: {
    headers: {
      'X-Frame-Options': 'DENY',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
    },
  },
  preview: {
    headers: {
      'X-Frame-Options': 'DENY',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
    },
  },
})
