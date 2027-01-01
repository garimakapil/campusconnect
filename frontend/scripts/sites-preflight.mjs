import { pathToFileURL } from 'node:url'

export function publicHttpsOrigin(value, label) {
  let url
  try { url = new URL(value) } catch { throw new Error(`${label} must be a valid HTTPS URL.`) }
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash ||
      !url.hostname.includes('.') || /(^|\.)(localhost|local|internal)$/.test(url.hostname) ||
      /^[\d.]+$/.test(url.hostname) || url.hostname.includes(':')) {
    throw new Error(`${label} must be a public HTTPS URL without credentials, query or fragment.`)
  }
  return url
}

export function apiBase(value) {
  const url = publicHttpsOrigin(value, 'VITE_API_BASE_URL')
  if (url.pathname.replace(/\/+$/, '') !== '/api/v1') throw new Error('VITE_API_BASE_URL must end in /api/v1.')
  return url.origin + '/api/v1'
}

export async function preflight(baseValue, siteValue, fetcher = fetch) {
  const base = apiBase(baseValue)
  const site = publicHttpsOrigin(siteValue, 'SITES_ORIGIN')
  if (site.pathname !== '/') throw new Error('SITES_ORIGIN must contain only the site origin.')
  const options = { redirect: 'error', signal: AbortSignal.timeout(30000) }
  for (const [path, valid] of [
    ['health/', data => data?.project === 'CampusConnect' && data?.status === 'success'],
    ['ready/', data => data?.status === 'ready'],
  ]) {
    const response = await fetcher(base + '/' + path, options)
    if (!response.ok || !valid(await response.json().catch(() => null))) {
      throw new Error(`CampusConnect ${path} did not return the expected response.`)
    }
  }
  const cors = await fetcher(base + '/profile/me/', {
    ...options, method: 'OPTIONS', headers: {
      Origin: site.origin, 'Access-Control-Request-Method': 'GET',
      'Access-Control-Request-Headers': 'authorization,content-type',
    },
  })
  if (!cors.ok || cors.headers.get('access-control-allow-origin') !== site.origin ||
      !cors.headers.get('access-control-allow-headers')?.toLowerCase().includes('authorization')) {
    throw new Error('The API does not allow authenticated requests from SITES_ORIGIN.')
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await preflight(process.env.VITE_API_BASE_URL, process.env.SITES_ORIGIN)
    console.log('CampusConnect API readiness and Sites CORS preflight passed.')
  } catch (error) {
    console.error('Sites preflight failed:', error.message)
    process.exitCode = 1
  }
}
