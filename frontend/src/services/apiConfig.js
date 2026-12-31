const configuredBase = import.meta.env.VITE_API_BASE_URL?.trim()
const configuredHost = import.meta.env.VITE_API_HOST?.trim()

function resolveApiBase() {
  if (configuredBase) return configuredBase.replace(/\/+$/, '')

  if (configuredHost) {
    const host = configuredHost.replace(/\/+$/, '')
    const origin = /^https?:\/\//i.test(host) ? host : `https://${host}`
    return `${origin}/api/v1`
  }

  return 'http://127.0.0.1:8000/api/v1'
}

export const API_BASE_URL = resolveApiBase()
