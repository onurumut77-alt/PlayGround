import { defineConfig } from 'vite'
import { resolve } from 'node:path'

export default defineConfig({
  root: 'public',
  preview: {
    allowedHosts: true,
  },
  build: {
    outDir: resolve(process.cwd(), 'dist'),
    emptyOutDir: true,
  },
})
