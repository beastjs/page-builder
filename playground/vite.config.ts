import { beastDevtools } from '@beastjs/devtools/vite'
import tailwindcss from '@tailwindcss/vite'
import { beastOctane } from 'beast-tsrx/vite'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import { beastPageBuilder } from '../dist/vite.js'

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  plugins: [
    beastOctane({ octane: { profile: process.env.NODE_ENV !== 'production' } }),
    tailwindcss(),
    beastPageBuilder(),
    beastDevtools()
  ],
  server: { port: 5190, strictPort: true, host: '127.0.0.1' }
})
