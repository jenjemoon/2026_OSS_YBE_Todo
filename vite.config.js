import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import estimate from './api/estimate.js'
import review from './api/review.js'
const apiRoutes = {'/api/estimate': estimate, '/api/review':review}
export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    {
      name: 'local-estimate-api',
      configureServer(server) {
        const env = loadEnv(mode, process.cwd(), 'GEMINI_')
        server.middlewares.use(async (req, res, next) => {
          const handler = apiRoutes[req.url?.split('?')[0]]  // 변경

          //if (req.url?.split('?')[0] !== '/api/estimate') return next()
          if(!handler) return next()

          const reply = {
            status(code) {
              res.statusCode = code
              return this
            },
            json(body) {
              res.setHeader('Content-Type', 'application/json; charset=utf-8')
              res.end(JSON.stringify(body))
            },
          }

          if (req.method === 'POST') {
            try {
              const chunks = []
              let bytes = 0
              for await (const chunk of req.iterator({ destroyOnReturn: false })) {
                bytes += chunk.length
                if (bytes > 8192) {
                  req.resume()
                  return reply.status(413).json({ error: '요청 본문이 너무 큽니다.' })
                }
                chunks.push(chunk)
              }
              req.body = JSON.parse(Buffer.concat(chunks).toString('utf8'))
            } catch {
              return reply.status(400).json({ error: '요청 본문은 JSON이어야 합니다.' })
            }
          }

          await handler(req, reply, env)
        })
      },
    },
  ],
  build: {
    sourcemap: false,
  },
}))
