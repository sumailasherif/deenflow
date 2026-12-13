import fs from 'node:fs'
import path from 'node:path'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

function localApiRoutesPlugin(): Plugin {
  const apiRoot = path.resolve(process.cwd(), 'api')

  return {
    name: 'deenflow-local-api-routes',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const rawUrl = req.url || '/'
        if (!rawUrl.startsWith('/api/')) {
          next()
          return
        }

        const parsedUrl = new URL(rawUrl, 'http://localhost')
        const routePath = parsedUrl.pathname.replace(/^\/api\//, '').replace(/\/+$/, '')

        if (!routePath || routePath.startsWith('_') || routePath.includes('..')) {
          res.statusCode = 404
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          res.end(JSON.stringify({ error: 'API route not found.' }))
          return
        }

        const entry = /^google-calendar\/[^/]+$/.test(routePath)
          ? 'google-calendar/[action]'
          : routePath
        const candidateFile = path.resolve(apiRoot, `${entry}.ts`)
        if (!candidateFile.startsWith(apiRoot) || !fs.existsSync(candidateFile)) {
          res.statusCode = 404
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          res.end(JSON.stringify({ error: 'API route not found.' }))
          return
        }

        try {
          const mod = await server.ssrLoadModule(candidateFile)
          if (typeof mod.default !== 'function') {
            res.statusCode = 500
            res.setHeader('Content-Type', 'application/json; charset=utf-8')
            res.end(JSON.stringify({ error: 'Invalid API handler export.' }))
            return
          }
          await mod.default(req, res)
        } catch (err) {
          server.ssrFixStacktrace(err as Error)
          if (!res.headersSent) {
            res.statusCode = 500
            res.setHeader('Content-Type', 'application/json; charset=utf-8')
            res.end(JSON.stringify({ error: 'Internal server error in API route.' }))
          }
        }
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  for (const [key, value] of Object.entries(env)) {
    if (process.env[key] === undefined) {
      process.env[key] = value
    }
  }

  return {
    plugins: [react(), localApiRoutesPlugin()],
    server: {
      host: true,
      port: 5173,
      strictPort: false,
      allowedHosts: true,
    },
  }
})
