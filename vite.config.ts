import { existsSync, readdirSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { brand } from './src/config.ts'

/**
 * Lists the files in public/models and public/media at build time, so the app
 * knows what is missing without making requests that would 404.
 */
function mediaManifest(): Plugin {
  const id = 'virtual:media-manifest'
  const resolved = '\0' + id
  let publicDir = ''

  const list = () =>
    ['models', 'media'].flatMap((folder) => {
      const dir = join(publicDir, folder)
      if (!existsSync(dir)) return []
      return readdirSync(dir, { recursive: true, withFileTypes: true })
        .filter((f) => f.isFile() && !f.name.startsWith('.'))
        .map((f) => relative(publicDir, join(f.parentPath, f.name)).split(sep).join('/'))
    })

  return {
    name: 'media-manifest',
    configResolved: (config) => {
      publicDir = config.publicDir
    },
    resolveId: (source) => (source === id ? resolved : undefined),
    load: (source) =>
      source === resolved ? `export default ${JSON.stringify(list())}` : undefined,
    configureServer(server) {
      const refresh = (file: string) => {
        if (relative(publicDir, file).startsWith('..')) return
        const mod = server.moduleGraph.getModuleById(resolved)
        if (mod) server.moduleGraph.invalidateModule(mod)
        server.ws.send({ type: 'full-reload' })
      }
      server.watcher.on('add', refresh).on('unlink', refresh)
    },
  }
}

/** Fills the page title and description from src/config.ts. */
function htmlFromConfig(): Plugin {
  return {
    name: 'html-from-config',
    transformIndexHtml: (html) =>
      html.replaceAll('%TITLE%', brand.title).replaceAll('%DESCRIPTION%', brand.description),
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), mediaManifest(), htmlFromConfig()],
  build: {
    // The 3D scene is a separate, lazy chunk; three.js alone is over the 500 kB default
    chunkSizeWarningLimit: 1300,
  },
})
