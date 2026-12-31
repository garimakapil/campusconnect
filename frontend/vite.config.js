import { defineConfig, loadEnv } from 'vite'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, fileURLToPath(new URL('.', import.meta.url)), 'VITE_')
  const isStaging = mode === 'staging'
  const stagingProxyTarget = env.VITE_STAGING_API_PROXY_TARGET?.trim()
  const stagingApiHost = env.VITE_API_HOST?.trim()

  if (isStaging && (!stagingProxyTarget || !stagingApiHost)) {
    throw new Error('Staging mode requires VITE_STAGING_API_PROXY_TARGET and VITE_API_HOST.')
  }

  const apiProxy = {
    target: isStaging ? stagingProxyTarget : 'http://127.0.0.1:8000',
    changeOrigin: true,
  }

  if (isStaging) {
    apiProxy.configure = (proxy) => {
      proxy.on('proxyReq', (proxyRequest) => {
        // The local proxy is the trusted TLS boundary for Django's staging
        // settings; its API host and HTTPS scheme must match that deployment.
        proxyRequest.setHeader('Host', stagingApiHost)
        proxyRequest.setHeader('X-Forwarded-Proto', 'https')
      })
    }
  }

  return {
    plugins: [react(), tailwindcss()],
    server: {
      proxy: {
        '/api': apiProxy,
      },
    },
  }
})
