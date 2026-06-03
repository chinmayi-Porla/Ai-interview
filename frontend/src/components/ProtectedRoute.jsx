import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useAuthModal } from '../context/AuthModalContext'
import { useEffect } from 'react'

// ProtectedRoute shows modal for unauthenticated users instead of redirecting
export const ProtectedRoute = ({ children }) => {
  const { user } = useAuth()
  const { openModal } = useAuthModal()
  const location = useLocation()

  useEffect(() => {
    if (!user) {
      openModal(location.pathname)
    }
  }, [user])

  if (!user) {
    // Go back to home while modal shows over it
    return <Navigate to="/" replace />
  }

  return children
}
