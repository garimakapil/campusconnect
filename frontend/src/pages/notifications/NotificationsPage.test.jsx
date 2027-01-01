import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { expect, test, vi } from 'vitest'
import NotificationsPanel from './NotificationsPage'

vi.mock('../../services/auth', () => ({
  getNotifications: vi.fn(async () => ({ unread_count: 1, results: [{ id: 1, text: 'A reply arrived', is_read: false, created_at: '2026-01-01' }] })),
  markAllNotificationsRead: vi.fn(), markNotificationRead: vi.fn(),
}))
test('renders notifications without a type and closes with Escape', async () => {
  const close = vi.fn()
  render(<MemoryRouter><NotificationsPanel onClose={close} /></MemoryRouter>)
  expect(await screen.findByText('A reply arrived')).toBeInTheDocument()
  expect(screen.getByRole('dialog', { name: 'Notifications' })).toBeInTheDocument()
  await userEvent.keyboard('{Escape}')
  expect(close).toHaveBeenCalledOnce()
})
