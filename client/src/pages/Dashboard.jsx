// Welcomes the signed-in user and shows a role-specific placeholder message.
import { useAuth } from '../hooks/useAuth'
import { Link } from 'react-router-dom'
import Badge from '../components/ui/Badge'

const roleCards = {
  patient: [
    { title: 'Find a doctor', text: 'Browse doctors and view their published hours.', to: '/doctors' },
    { title: 'My appointments', text: 'Review and manage your appointments.', to: '/appointments' },
    { title: 'Live queue', text: 'Follow your place in the clinic queue here soon.' },
  ],
  receptionist: [
    { title: 'Check-in', text: 'Patient check-in tools will be available here soon.' },
    { title: 'Queue board', text: 'Clinic queue controls will be available here soon.' },
    { title: 'Open front desk', text: 'Book walk-ins and manage daily appointments.', to: '/reception' },
    { title: 'Live board', text: 'View the public now-serving board.', to: '/board' },
  ],
  admin: [
    { title: 'Manage staff', text: 'Create and manage doctor and receptionist accounts.', to: '/admin/staff' },
    { title: 'Review reports', text: 'Review reports submitted by doctors.', to: '/admin/flags' },
    { title: 'Insights', text: 'Review appointment activity and clinic statistics.', to: '/admin/insights' },
    { title: 'Clinic overview', text: 'Clinic administration tools will be available here soon.' },
  ],
  doctor: [
    { title: 'Report a receptionist', text: 'Send a staff report to the clinic administrator.', to: '/doctor/report' },
    { title: 'Set your schedule', text: 'Publish your weekly hours and preview available slots.', to: '/doctor/schedule' },
    { title: "Today's queue", text: 'Check in patients and manage your live queue.', to: '/doctor/today' },
    { title: 'Patient care', text: 'Your patient care tools will be available here soon.' },
  ],
}

function Dashboard() {
  const { user } = useAuth()

  return (
    <main className="container">
      <section className="welcome-banner">
        <span className="badge badge-neutral">{user.role}</span>
        <h1>Welcome, {user.name}</h1>
        <p>Your ClinicQ dashboard is ready for you.</p>
      </section>
      <section className="grid-2 dashboard-grid" aria-label="Dashboard">
        {(roleCards[user.role] || []).map((card) => (
          <article className="card dashboard-card" key={card.title}>
            <Badge variant={card.to ? 'success' : 'neutral'}>{card.to ? 'Available' : 'Coming soon'}</Badge>
            <h2>{card.title}</h2>
            <p className="muted">{card.text}</p>
            {card.to && (
              <Link className="btn btn-primary btn-sm" to={card.to}>
                Open
              </Link>
            )}
          </article>
        ))}
      </section>
    </main>
  )
}

export default Dashboard
