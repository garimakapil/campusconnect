import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { expect, test, vi } from 'vitest'
import MessagesPage from './MessagesPage'
import { getConversationMessages } from '../../services/auth'

vi.mock('../../services/auth', () => ({
  getConversations: vi.fn(async () => [{ id: 1, other_user_id: 2, other_username: 'Asha' }]),
  getAcceptedConnections: vi.fn(async () => []), getConversationMessages: vi.fn(async () => []),
  blockMessageUser: vi.fn(), unblockMessageUser: vi.fn(), reportMessageUser: vi.fn(),
  sendConversationMessage: vi.fn(), startConversation: vi.fn(),
}))
test('conversations open only after selection', async () => {
  Element.prototype.scrollIntoView = vi.fn()
  render(<MemoryRouter><MessagesPage /></MemoryRouter>)
  const chat = await screen.findByRole('button', { name: /asha/i })
  expect(getConversationMessages).not.toHaveBeenCalled()
  await userEvent.click(chat)
  expect(await screen.findByRole('heading', { name: 'Asha' })).toBeInTheDocument()
  expect(getConversationMessages).toHaveBeenCalledWith(1)
})
