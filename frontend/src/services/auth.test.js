import { expect, test, vi } from 'vitest'
import { authenticatedRequest, login } from './auth'

const response = (status, data) => ({ status, ok: status >= 200 && status < 300, json: async () => data })

test('reports non-JSON login failures without storing credentials', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ status: 502, ok: false, json: async () => { throw new Error('empty') } }))
  await expect(login('student', 'password')).rejects.toThrow('Login failed')
  expect(sessionStorage.getItem('access_token')).toBeNull()
  vi.unstubAllGlobals()
})

test('refreshes an expired access token and retries once', async () => {
  sessionStorage.setItem('access_token', 'old')
  sessionStorage.setItem('refresh_token', 'refresh')
  const fetchMock = vi.fn().mockResolvedValueOnce(response(401, {}))
    .mockResolvedValueOnce(response(200, { access: 'new' })).mockResolvedValueOnce(response(200, { ok: true }))
  vi.stubGlobal('fetch', fetchMock)
  await expect(authenticatedRequest('/profile/me/')).resolves.toEqual({ ok: true })
  expect(sessionStorage.getItem('access_token')).toBe('new')
  expect(fetchMock.mock.calls[2][1].headers.get('Authorization')).toBe('Bearer new')
  vi.unstubAllGlobals()
})

test('clears the session when refresh fails', async () => {
  sessionStorage.setItem('access_token', 'old')
  sessionStorage.setItem('refresh_token', 'bad')
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response(401, {})))
  await expect(authenticatedRequest('/profile/me/')).rejects.toThrow('Session expired')
  expect(sessionStorage.getItem('access_token')).toBeNull()
  vi.unstubAllGlobals()
})
