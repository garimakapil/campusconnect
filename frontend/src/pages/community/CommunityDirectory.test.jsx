import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { expect, test, vi } from 'vitest'
import MentorshipDirectory from './MentorshipDirectory'
import { GroupsPage } from './CommunityPage'

vi.mock('../../services/auth', () => ({
  getMyProfile: vi.fn(async () => ({ user_type: 'student' })),
  getPeople: vi.fn(async ({ user_type }) => user_type === 'faculty'
    ? [{ user_id: 7, username: 'Asha', user_type: 'faculty', verification_status: 'verified' }]
    : []),
  getPublicProfile: vi.fn(async () => ({ user_id: 7, username: 'Asha', user_type: 'faculty' })),
}))
vi.mock('../../services/community', () => ({ communityRequest: vi.fn(async () => []) }))

test('students can discover a mentor even with no existing requests', async () => {
  render(<MemoryRouter><MentorshipDirectory /></MemoryRouter>)
  expect(await screen.findByText('No mentorship requests yet')).toBeInTheDocument()
  expect(await screen.findByText('Asha')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Request', exact: true }))
  expect(await screen.findByRole('heading', { name: /request mentorship from asha/i })).toBeInTheDocument()
})

test('empty groups provide a working creation entry point', async () => {
  render(<MemoryRouter><GroupsPage /></MemoryRouter>)
  expect(await screen.findByText('No groups yet')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Create a group' }))
  expect(screen.getByRole('textbox', { name: 'Group name' })).toBeInTheDocument()
})
