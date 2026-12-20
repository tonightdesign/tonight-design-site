import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        main: new URL('./index.html', import.meta.url).pathname,
        'whiteout-embed': new URL('./src/whiteout-embed.jsx', import.meta.url).pathname,
      },
      output: {
        entryFileNames: (chunk) => (chunk.name === 'whiteout-embed' ? 'wo/whiteout-embed.js' : 'assets/[name]-[hash].js'),
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: (asset) => ((asset.names || [asset.name || '']).some((n) => n.startsWith('whiteout-embed')) ? 'wo/whiteout-embed[extname]' : 'assets/[name]-[hash][extname]'),
      },
    },
  },
})
