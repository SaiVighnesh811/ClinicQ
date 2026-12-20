// Redirects unauthenticated or restricted users before showing a protected page.
import { Navigate, useLocation } from 'react-router-dom'
import Forbidden from '../pages/Forbidden'
import { useAuth } from '../hooks/useAuth'
import Spinner from './ui/Spinner'

function ProtectedRoute({ roles, allowPending = false, children }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <main className="container centered-state">
        <Spinner label="Loading your account..." />
      </main>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (user.mustChangePassword && !allowPending) {
    return <Navigate to="/change-password" replace />
  }

  if (roles && !roles.includes(user.role)) {
    return <Forbidden />
  }

  return children
}

export default ProtectedRoute
