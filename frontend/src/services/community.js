import { authenticatedRequest } from './auth'

export function communityRequest(path, method = 'GET', data) {
  return authenticatedRequest('/community/' + path, {
    method,
    ...(data === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }),
  })
}

// Reuse the claim during React's development effect replay.
let posterClaim
let claimToken
export function claimLatestPoster() {
  const token = sessionStorage.getItem('access_token')
  if (!posterClaim || claimToken !== token) {
    claimToken = token
    posterClaim = authenticatedRequest('/opportunities/poster/claim/', { method: 'POST' })
    posterClaim.catch(() => { posterClaim = null })
  }
  return posterClaim
}
