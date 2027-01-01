import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { expect, test, vi } from 'vitest'
import SettingsPanel from './SettingsPanel'
import { communityRequest } from '../../services/community'

vi.mock('../../services/community', () => ({ communityRequest: vi.fn(async (_path, _method, data) => data || { theme: 'light', in_app: true, email_reminders: false }) }))

test('theme switches can be saved and device display preferences persist', async () => {
  localStorage.clear()
  render(<MemoryRouter><SettingsPanel /></MemoryRouter>)
  const dark = await screen.findByRole('switch', { name: /dark mode/i })
  await userEvent.click(dark)
  expect(dark).toBeChecked()
  await userEvent.click(screen.getByRole('switch', { name: /compact lists/i }))
  expect(JSON.parse(localStorage.getItem('campusconnect:display-preferences')).compact).toBe(true)
  await waitFor(() => expect(communityRequest).toHaveBeenCalledWith('preferences/', 'PATCH', expect.objectContaining({ theme: 'dark' })))
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Changes saved'))
  expect(screen.queryByRole('button', { name: /save account preferences/i })).not.toBeInTheDocument()
  localStorage.clear()
})
