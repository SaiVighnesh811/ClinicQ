// Provides public navigation and the correct links for signed-in visitors.
import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import Logo from './ui/Logo'

function PublicHeader() {
  const { user, loading } = useAuth()

  return (
    <header className="site-header public-header">
      <div className="header-inner">
        <Link className="brand" to="/" aria-label="ClinicQ home">
          <Logo />
        </Link>
        {!loading && (
          <nav aria-label="Account navigation">
            <Link to="/board">Live board</Link>
            {user ? (
              <Link className="btn btn-primary" to="/dashboard">
                Go to dashboard
              </Link>
            ) : (
              <>
                <Link to="/login">Login</Link>
                <Link className="btn btn-primary" to="/register">
                  Register
                </Link>
              </>
            )}
          </nav>
        )}
      </div>
    </header>
  )
}

export default PublicHeader
