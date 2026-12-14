import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// `npm run build:single` inlines everything into one index.html (handy for sharing a demo).
export default defineConfig(({ mode }) => ({
  build: { chunkSizeWarningLimit: 800 },
  plugins: mode === 'single' ? [react(), viteSingleFile()] : [react()],
}))
