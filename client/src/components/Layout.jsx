// Provides the shared navigation header and content outlet for signed-in pages.
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import Badge from './ui/Badge'
import Logo from './ui/Logo'

const roleLinks = {
  patient: { to: '/dashboard', label: 'Dashboard' },
  doctor: { to: '/dashboard', label: 'Dashboard' },
  receptionist: { to: '/dashboard', label: 'Dashboard' },
  admin: { to: '/dashboard', label: 'Dashboard' },
}

function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <>
      <header className="site-header">
        <div className="header-inner">
          <Link className="brand" to="/" aria-label="ClinicQ home">
            <Logo />
          </Link>
          <nav aria-label="Main navigation">
            {/*
              Later chapters will add role-specific links here as their pages are built.
            */}
            {roleLinks[user.role] && (
              <NavLink to={roleLinks[user.role].to}>
                {roleLinks[user.role].label}
              </NavLink>
            )}
          </nav>
          <div className="account-controls">
            <span className="user-chip">
              <span className="avatar" aria-hidden="true">
                {user.name?.trim().charAt(0).toUpperCase()}
              </span>
              <span className="user-name">{user.name}</span>
              <Badge variant={user.role}>{user.role}</Badge>
            </span>
            <button className="btn btn-secondary btn-sm" type="button" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
      </header>
      <Outlet />
      <footer className="site-footer">
        ClinicQ - Clinic appointments and live queue
      </footer>
    </>
  )
}

export default Layout
