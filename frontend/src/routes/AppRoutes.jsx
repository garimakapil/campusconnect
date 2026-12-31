import { Routes, Route, Navigate } from 'react-router-dom'
import AppLayout from '../components/layout/AppLayout'
import ProtectedRoute from '../components/auth/ProtectedRoute'
import ManagementRoute from '../components/auth/ManagementRoute'
import HomePage from '../pages/home/HomePage'
import SavedPage from '../pages/saved/SavedPage'
import { MentorshipPage, GroupsPage, EventsPage, SettingsPage } from '../pages/community/CommunityPage'
import LoginPage from '../pages/auth/LoginPage'
import ProfilePage from '../pages/profile/ProfilePage'
import AskPage from '../pages/ask/AskPage'
import QuestionDetailPage from '../pages/ask/QuestionDetailPage'
import SharePage from '../pages/share/SharePage'
import OpportunitiesPage from '../pages/opportunities/OpportunitiesPage'
import ConnectPage from '../pages/connect/ConnectPage'
import PublicProfilePage from '../pages/connect/PublicProfilePage'
import MessagesPage from '../pages/messages/MessagesPage'
import NotificationsPage from '../pages/notifications/NotificationsPage'
import ExplorePage from '../pages/explore/ExplorePage'
import ModerationPage from '../pages/management/ModerationPage'
import OwnerPage from '../pages/management/OwnerPage'

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/saved" element={<SavedPage />} />
          <Route path="/mentorship" element={<MentorshipPage />} />
          <Route path="/groups" element={<GroupsPage />} />
          <Route path="/events" element={<EventsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/ask" element={<AskPage />} />
          <Route path="/share" element={<SharePage />} />
          <Route path="/opportunities" element={<OpportunitiesPage />} />
          <Route path="/connect" element={<ConnectPage />} />
          <Route path="/messages" element={<MessagesPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/explore" element={<ExplorePage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/moderation" element={<ManagementRoute role="staff"><ModerationPage /></ManagementRoute>} />
          <Route path="/owner" element={<ManagementRoute role="owner"><OwnerPage /></ManagementRoute>} />
          <Route path="/connect/people/:userId" element={<PublicProfilePage />} />
          
          <Route
  path="/ask/questions/:questionId"
  element={<QuestionDetailPage />}
  
/>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default AppRoutes
