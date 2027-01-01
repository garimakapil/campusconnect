import { render, screen } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { expect, test } from 'vitest'
import ProtectedRoute from './ProtectedRoute'

function renderRoute() {
  render(<MemoryRouter initialEntries={['/private']}><Routes>
    <Route path="/login" element={<p>Login screen</p>} />
    <Route element={<ProtectedRoute />}><Route path="/private" element={<p>Private screen</p>} /></Route>
  </Routes></MemoryRouter>)
}

test('redirects signed-out visitors', () => {
  renderRoute()
  expect(screen.getByText('Login screen')).toBeInTheDocument()
})

test('renders protected content with a session', () => {
  sessionStorage.setItem('access_token', 'test-token')
  renderRoute()
  expect(screen.getByText('Private screen')).toBeInTheDocument()
})
