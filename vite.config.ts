import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { sharePages } from './share-pages'

/** Runs the files in /api during `npm run dev`, the way Vercel runs them on the live site. */
function api(): Plugin {
  return {
    name: 'local-api',
    configureServer(server) {
      Object.assign(process.env, loadEnv(server.config.mode, server.config.root, ['RAZORPAY_', 'RESEND_', 'ORDER_EMAIL_']))
      server.middlewares.use('/api', async (req, res) => {
        const name = /^\/(order|verify|coupon|review)(?:\?|$)/.exec(req.url ?? '')?.[1]
        try {
          const handler = name && (await server.ssrLoadModule(`/api/${name}.js`))[req.method ?? '']
          if (!handler) {
            res.statusCode = 404
            res.end()
            return
          }
          const chunks: Buffer[] = []
          for await (const c of req) chunks.push(c as Buffer)
          const out: Response = await handler(new Request(`http://localhost/api/${name}`, { method: req.method, body: chunks.length ? Buffer.concat(chunks) : undefined }))
          res.statusCode = out.status
          out.headers.forEach((v, k) => res.setHeader(k, v))
          res.end(await out.text())
        } catch (e) {
          server.config.logger.error(String(e))
          res.statusCode = 500
          res.end()
        }
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), api(), sharePages()],
  build: { chunkSizeWarningLimit: 1100 },
})
