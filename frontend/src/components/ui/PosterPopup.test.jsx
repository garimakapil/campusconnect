import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { expect, test, vi } from 'vitest'
import PosterPopup from './PosterPopup'

vi.mock('../../services/community', () => ({ claimLatestPoster: vi.fn(async () => ({ poster: { id: 4, title: 'Campus event' } })) }))
vi.mock('../../services/auth', () => ({ authenticatedBlob: vi.fn(async () => new Blob(['image'])) }))

test('shows the latest poster and dismisses the dialog', async () => {
  HTMLDialogElement.prototype.showModal = function () { this.open = true }
  HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new Event('close')) }
  vi.stubGlobal('URL', Object.assign(class extends URL {}, { createObjectURL: () => 'blob:poster', revokeObjectURL: vi.fn() }))
  render(<MemoryRouter><PosterPopup /></MemoryRouter>)
  expect(await screen.findByRole('img', { name: 'Poster for Campus event' })).toBeInTheDocument()
  await waitFor(() => expect(document.querySelector('dialog')).toHaveAttribute('open'))
  await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  vi.unstubAllGlobals()
})
