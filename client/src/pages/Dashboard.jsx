// Welcomes the signed-in user and shows a role-specific placeholder message.
import { useAuth } from '../hooks/useAuth'
import Badge from '../components/ui/Badge'

const roleCards = {
  patient: [
    { title: 'Appointments', text: 'Book and manage your appointments here soon.' },
    { title: 'Live queue', text: 'Follow your place in the clinic queue here soon.' },
  ],
  doctor: [
    { title: 'My schedule', text: 'Your patient schedule will be available here soon.' },
    { title: 'Patient care', text: 'Your patient care tools will be available here soon.' },
  ],
  receptionist: [
    { title: 'Check-in', text: 'Patient check-in tools will be available here soon.' },
    { title: 'Queue board', text: 'Clinic queue controls will be available here soon.' },
  ],
  admin: [
    { title: 'Clinic overview', text: 'Clinic administration tools will be available here soon.' },
    { title: 'Staff', text: 'Staff management will be available here soon.' },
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
            <Badge variant="neutral">Coming soon</Badge>
            <h2>{card.title}</h2>
            <p className="muted">{card.text}</p>
          </article>
        ))}
      </section>
    </main>
  )
}

export default Dashboard
