// Provides the shared navigation header and content outlet for signed-in pages.
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import Badge from './ui/Badge'
import Logo from './ui/Logo'

const roleLinks = {
  doctor: [
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/doctor/schedule', label: 'My schedule' },
    { to: '/doctor/report', label: 'Report staff' },
    { to: '/doctor/today', label: "Today's queue" },
    { to: '/board', label: 'Live board' },
  ],
  receptionist: [
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/reception', label: 'Front desk' },
    { to: '/board', label: 'Live board' },
  ],
  patient: [
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/doctors', label: 'Find doctors' },
    { to: '/appointments', label: 'My appointments' },
    { to: '/board', label: 'Live board' },
  ],
  admin: [
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/admin/staff', label: 'Staff' },
    { to: '/admin/flags', label: 'Reports' },
    { to: '/admin/insights', label: 'Insights' },
    { to: '/board', label: 'Live board' },
  ],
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
            {(Array.isArray(roleLinks[user.role])
              ? roleLinks[user.role]
              : [roleLinks[user.role]]
            ).map((link) => (
              <NavLink key={link.to} to={link.to}>
                {link.label}
              </NavLink>
            ))}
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
