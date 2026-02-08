import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth/AuthContext.jsx'
import RequireAuth from './auth/RequireAuth.jsx'
import Layout from './layout/Layout.jsx'
import AuthPage from './pages/AuthPage.jsx'
import AutofillAgentPage from './pages/AutofillAgentPage.jsx'
import ApplicationsPage from './pages/ApplicationsPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import ProfilePage from './pages/ProfilePage.jsx'
import ResumeAnalyzerPage from './pages/ResumeAnalyzerPage.jsx'
import TailoredAnswerPage from './pages/TailoredAnswerPage.jsx'

function App() {
  const { isAuthenticated } = useAuth()

  return (
    <Layout>
      <Routes>
        <Route
          path="/"
          element={<Navigate to={isAuthenticated ? '/dashboard' : '/login'} replace />}
        />
        <Route path="/login" element={<AuthPage />} />
        <Route
          path="/dashboard"
          element={
            <RequireAuth>
              <DashboardPage />
            </RequireAuth>
          }
        />
        <Route
          path="/applications"
          element={
            <RequireAuth>
              <ApplicationsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/profile"
          element={
            <RequireAuth>
              <ProfilePage />
            </RequireAuth>
          }
        />
        <Route
          path="/autofill"
          element={
            <RequireAuth>
              <AutofillAgentPage />
            </RequireAuth>
          }
        />
        <Route
          path="/analyze"
          element={
            <RequireAuth>
              <ResumeAnalyzerPage />
            </RequireAuth>
          }
        />
        <Route
          path="/answers"
          element={
            <RequireAuth>
              <TailoredAnswerPage />
            </RequireAuth>
          }
        />
      </Routes>
    </Layout>
  )
}

export default App
