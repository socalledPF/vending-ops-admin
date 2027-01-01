import { Agent as HttpAgent } from 'node:http'
import { Agent as HttpsAgent } from 'node:https'
import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig(({ mode }) => {
  // The RuoYi backend for development; set API_TARGET in .env.local to use another one.
  const { API_TARGET = 'http://localhost:8080' } = loadEnv(mode, process.cwd(), 'API_')
  const Agent = API_TARGET.startsWith('https:') ? HttpsAgent : HttpAgent
  return {
    plugins: [vue()],
    resolve: {
      alias: {
        '@': decodeURIComponent(new URL('./src', import.meta.url).pathname)
      }
    },
    server: {
      proxy: {
        '/dev-api': {
          target: API_TARGET,
          // Reuse connections: a new one costs several round trips, seconds on a distant backend.
          agent: new Agent({ keepAlive: true, timeout: 60_000 }),
          changeOrigin: true,
          // Accept the self-signed certificate of a development server.
          secure: false,
          rewrite: (path) => path.replace(/^\/dev-api/, '')
        }
      }
    }
  }
})
