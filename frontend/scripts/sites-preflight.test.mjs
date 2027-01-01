import test from 'node:test'
import assert from 'node:assert/strict'
import { apiBase, preflight } from './sites-preflight.mjs'

test('rejects unsafe and incorrectly scoped API URLs', () => {
  for (const value of ['http://api.example.com/api/v1', 'https://localhost/api/v1',
    'https://user:secret@api.example.com/api/v1', 'https://api.example.com/other']) {
    assert.throws(() => apiBase(value))
  }
  assert.equal(apiBase('https://api.example.com/api/v1/'), 'https://api.example.com/api/v1')
})

test('rejects an unrelated health response', async () => {
  await assert.rejects(preflight('https://api.example.com/api/v1', 'https://site.example.com',
    async () => Response.json({ success: true })), /health/)
})

test('checks readiness and the site origin without sending credentials', async () => {
  const calls = []
  await preflight('https://api.example.com/api/v1', 'https://site.example.com', async (url, options) => {
    calls.push({ url, options })
    if (url.endsWith('/health/')) return Response.json({ project: 'CampusConnect', status: 'success' })
    if (url.endsWith('/ready/')) return Response.json({ status: 'ready' })
    return new Response(null, { status: 204, headers: {
      'access-control-allow-origin': 'https://site.example.com',
      'access-control-allow-headers': 'authorization, content-type',
    } })
  })
  assert.equal(calls.length, 3)
  assert.equal(calls[2].options.method, 'OPTIONS')
  assert.equal(calls[2].options.headers.Origin, 'https://site.example.com')
})
