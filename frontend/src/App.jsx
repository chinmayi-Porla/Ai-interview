import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { AuthModalProvider } from './context/AuthModalContext'
import { MainLayout } from './layouts/MainLayout'
import { Landing } from './pages/Landing'
import { Login } from './pages/Login'
import { Dashboard } from './pages/Dashboard'
import { InterviewPage } from './pages/InterviewPage'
import { ResumeAnalyzerPage } from './pages/ResumeAnalyzerPage'
import { CodingAssistantPage } from './pages/CodingAssistantPage'
import { LeaderboardPage } from './pages/LeaderboardPage'
import { MockTestPage } from './pages/MockTestPage'
import { ProfilePage } from './pages/ProfilePage'
import { NotFoundPage } from './pages/NotFoundPage'
import { ProtectedRoute } from './components/ProtectedRoute'

function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<MainLayout><Landing /></MainLayout>} />
      <Route path="/login" element={<Login />} />
      <Route path="/leaderboard" element={<MainLayout><LeaderboardPage /></MainLayout>} />

      {/* Protected */}
      <Route path="/mock-interview" element={<ProtectedRoute><MainLayout><InterviewPage /></MainLayout></ProtectedRoute>} />
      <Route path="/resume-analyzer" element={<ProtectedRoute><MainLayout><ResumeAnalyzerPage /></MainLayout></ProtectedRoute>} />
      <Route path="/coding-assistant" element={<ProtectedRoute><MainLayout><CodingAssistantPage /></MainLayout></ProtectedRoute>} />
      <Route path="/mock-test" element={<ProtectedRoute><MainLayout><MockTestPage /></MainLayout></ProtectedRoute>} />
      <Route path="/dashboard" element={<ProtectedRoute><MainLayout><Dashboard /></MainLayout></ProtectedRoute>} />
      <Route path="/profile" element={<ProtectedRoute><MainLayout><ProfilePage /></MainLayout></ProtectedRoute>} />

      {/* Fallback */}
      <Route path="*" element={<MainLayout><NotFoundPage /></MainLayout>} />
    </Routes>
  )
}

function App() {
  return (
    <AuthProvider>
      <AuthModalProvider>
        <Router>
          <div className="min-h-screen text-slate-100" style={{ background: '#05050a' }}>
            <AppRoutes />
          </div>
        </Router>
      </AuthModalProvider>
    </AuthProvider>
  )
}

export default App
