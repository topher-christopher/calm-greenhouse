import { existsSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

/** '/' suits local dev and Vercel. For GitHub Pages: `BASE_PATH=/calm-greenhouse/ npm run build`. */
const base = process.env.BASE_PATH ?? '/'

/**
 * Lists which drop-in artwork files exist, so the app only requests images that
 * are really there (no 404s) and falls back to the built-in vector art otherwise.
 * Adding or removing a file while `npm run dev` runs reloads the page.
 */
function dropInArt(): Plugin {
  const id = 'virtual:drop-in-art'
  const dir = resolve(__dirname, 'public/assets/greenhouse')
  const list = () => (existsSync(dir) ? readdirSync(dir).filter((f) => /\.(png|webp|jpe?g|svg)$/i.test(f)) : [])
  return {
    name: 'drop-in-art',
    resolveId: (source) => (source === id ? `\0${id}` : undefined),
    load: (loaded) => (loaded === `\0${id}` ? `export default ${JSON.stringify(list())}` : undefined),
    configureServer(server) {
      const refresh = (file: string) => {
        if (!file.startsWith(dir)) return
        const mod = server.moduleGraph.getModuleById(`\0${id}`)
        if (mod) server.moduleGraph.invalidateModule(mod)
        server.ws.send({ type: 'full-reload' })
      }
      server.watcher.on('add', refresh).on('unlink', refresh)
    },
  }
}

export default defineConfig({
  base,
  plugins: [
    react(),
    dropInArt(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['apple-touch-icon.png', 'favicon.svg'],
      manifest: {
        name: 'Calm Greenhouse',
        short_name: 'Greenhouse',
        description: 'A cozy focus timer in a living glasshouse, with breaks that end.',
        display: 'standalone',
        orientation: 'any',
        start_url: base,
        scope: base,
        background_color: '#2f4a40',
        theme_color: '#2f4a40',
        categories: ['productivity', 'lifestyle'],
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webp,jpg,jpeg,woff2}'],
        maximumFileSizeToCacheInBytes: 12 * 1024 * 1024,
        navigateFallback: `${base}index.html`,
        cleanupOutdatedCaches: true,
      },
    }),
  ],
})
