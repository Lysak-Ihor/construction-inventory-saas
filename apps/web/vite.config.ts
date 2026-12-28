import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    // The PDF library alone has 1.3 MB. It is loaded with the first invoice download, not before.
    chunkSizeWarningLimit: 1300,
  },
  server: {
    port: 5173,
    strictPort: true,
  },
})
