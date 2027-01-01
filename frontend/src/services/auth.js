
import { API_BASE_URL } from './apiConfig'

// Save both tokens after login or refresh.
function saveTokens(data) {
  if (data.access) {
    sessionStorage.setItem('access_token', data.access)
  }

  if (data.refresh) {
    sessionStorage.setItem('refresh_token', data.refresh)
  }
}

// Remove expired or invalid authentication.
export function logout() {
  sessionStorage.removeItem('access_token')
  sessionStorage.removeItem('refresh_token')
}

// Login
export async function login(username, password) {
  const response = await fetch(`${API_BASE_URL}/auth/login/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ username, password }),
  })

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    throw new Error(
      data?.detail || (response.status === 429 ? 'Too many login attempts. Please try again later.' : 'Login failed. Check your credentials.')
    )
  }

  if (!data?.access || !data?.refresh) throw new Error('Invalid login response. Please try again.')
  saveTokens(data)
  return data
}

// Get a new access token using the refresh token.
async function refreshAccessToken() {
  const refresh = sessionStorage.getItem('refresh_token')

  if (!refresh) {
    logout()
    throw new Error('Session expired. Please log in again.')
  }

  const response = await fetch(`${API_BASE_URL}/auth/refresh/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ refresh }),
  })

  const data = await response.json().catch(() => null)

  if (!response.ok || !data?.access) {
    logout()
    throw new Error('Session expired. Please log in again.')
  }

  saveTokens(data)
  return data.access
}

// Common API request function with automatic token refresh.
export async function authenticatedRequest(endpoint, options = {}) {
  let token = sessionStorage.getItem('access_token')

  if (!token) {
    throw new Error('Please log in to continue.')
  }

  const makeRequest = (accessToken) => {
    const headers = new Headers(options.headers || {})
    headers.set('Authorization', `Bearer ${accessToken}`)

    return fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    })
  }

  let response = await makeRequest(token)

  if (response.status === 401) {
    token = await refreshAccessToken()
    response = await makeRequest(token)
  }

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    throw new Error(
      data?.detail || `Request failed: ${response.status}`
    )
  }

  return data
}

export async function authenticatedBlob(endpoint) {
  let token = sessionStorage.getItem('access_token')
  if (!token) throw new Error('Please log in to continue.')
  const fetchImage = value => fetch(`${API_BASE_URL}${endpoint}`, { headers: { Authorization: `Bearer ${value}` } })
  let response = await fetchImage(token)
  if (response.status === 401) response = await fetchImage(await refreshAccessToken())
  if (!response.ok) throw new Error('Image unavailable.')
  return response.blob()
}

// Get logged-in user's profile.
export async function getMyProfile() {
  return authenticatedRequest('/profile/me/')
}

// Update logged-in user's profile.
export async function updateMyProfile(profileData) {
  return authenticatedRequest('/profile/me/', {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(profileData),
  })
}


export async function getQuestions() {
  return authenticatedRequest('/ask/questions/')
}

export async function createQuestion(questionData) {
  return authenticatedRequest('/ask/questions/', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(questionData),
  })
}

export async function getAnswers(questionId) {
  return authenticatedRequest(`/ask/questions/${questionId}/answers/`)
}

export async function createAnswer(questionId, content) {
  return authenticatedRequest(`/ask/questions/${questionId}/answers/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ content }),
  })
}


export async function acceptAnswer(answerId) {
  return authenticatedRequest(`/ask/answers/${answerId}/accept/`, {
    method: 'POST',
  })
}


export async function getComments(answerId) {
  return authenticatedRequest(`/ask/answers/${answerId}/comments/`)
}

export async function createComment(answerId, content) {
  return authenticatedRequest(`/ask/answers/${answerId}/comments/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ content }),
  })
}




export async function getPosts() {
  return authenticatedRequest('/share/posts/')
}

export async function createPost(postData) {
  return authenticatedRequest('/share/posts/', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(postData),
  })
}



export async function getOpportunities() {
  return authenticatedRequest('/opportunities/')
}

export async function createOpportunity(opportunityData) {
  if (opportunityData instanceof FormData) {
    return authenticatedRequest('/opportunities/', { method: 'POST', body: opportunityData })
  }
  return authenticatedRequest('/opportunities/', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(opportunityData),
  })
}



export async function getPeople(filters = {}) {
  const params = new URLSearchParams()

  Object.entries(filters).forEach(([key, value]) => {
    if (value) {
      params.append(key, value)
    }
  })

  const query = params.toString()

  return authenticatedRequest(
    `/profile/people/${query ? `?${query}` : ''}`
  )
}




export async function followUser(userId) {
  return authenticatedRequest(`/profile/people/${userId}/follow/`, {
    method: 'POST',
  })
}

export async function unfollowUser(userId) {
  return authenticatedRequest(`/profile/people/${userId}/follow/`, {
    method: 'DELETE',
  })
}

export async function sendConnectionRequest(userId) {
  return authenticatedRequest(`/profile/people/${userId}/connect/`, {
    method: 'POST',
  })
}

export async function respondToConnectionRequest(connectionId, action) {
  return authenticatedRequest(
    `/profile/connections/${connectionId}/respond/`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ action }),
    }
  )
}



export async function getIncomingConnectionRequests() {
  return authenticatedRequest('/profile/connections/requests/')
}


export async function getPublicProfile(userId) {
  return authenticatedRequest(`/profile/people/${userId}/`)
}

export async function getConversations() {
  return authenticatedRequest('/messages/conversations/')
}

export async function startConversation(userId) {
  return authenticatedRequest('/messages/conversations/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ user_id: userId }),
  })
}

export async function getConversationMessages(conversationId) {
  return authenticatedRequest('/messages/conversations/' + conversationId + '/messages/')
}

export async function sendConversationMessage(conversationId, body) {
  return authenticatedRequest('/messages/conversations/' + conversationId + '/messages/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ body }),
  })
}


export async function getAcceptedConnections() {
  return authenticatedRequest('/profile/connections/accepted/')
}


export async function blockMessageUser(userId) {
  return authenticatedRequest('/messages/users/' + userId + '/block/', { method: 'POST' })
}

export async function unblockMessageUser(userId) {
  return authenticatedRequest('/messages/users/' + userId + '/block/', { method: 'DELETE' })
}

export async function reportMessageUser(report) {
  return authenticatedRequest('/messages/reports/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(report),
  })
}


export async function getNotifications(unread = false) {
  return authenticatedRequest('/notifications/' + (unread ? '?unread=true' : ''))
}

export async function getUnreadNotificationCount() {
  return authenticatedRequest('/notifications/unread-count/')
}

export async function markNotificationRead(notificationId) {
  return authenticatedRequest('/notifications/' + notificationId + '/read/', { method: 'POST' })
}

export async function markAllNotificationsRead() {
  return authenticatedRequest('/notifications/read-all/', { method: 'POST' })
}


export async function searchExplore(query = '', type = 'all') {
  const params = new URLSearchParams({ type })
  if (query.trim()) params.set('q', query.trim())
  return authenticatedRequest('/explore/?' + params.toString())
}

export async function getManagementAccess() {
  return authenticatedRequest('/management/access/')
}

export async function getModerationQueue(type = 'all') {
  return authenticatedRequest('/management/moderation/queue/?type=' + encodeURIComponent(type))
}

export async function moderateItem(kind, itemId, action) {
  return authenticatedRequest('/management/moderation/items/' + kind + '/' + itemId + '/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action }),
  })
}

export async function getOwnerSummary() {
  return authenticatedRequest('/management/owner/summary/')
}

export async function getOwnerUsers(search = '') {
  const query = search.trim() ? '?search=' + encodeURIComponent(search.trim()) : ''
  return authenticatedRequest('/management/owner/users/' + query)
}

export async function updateOwnerUser(userId, action) {
  return authenticatedRequest('/management/owner/users/' + userId + '/action/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action }),
  })
}
