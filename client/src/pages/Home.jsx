// Shows the ClinicQ welcome message and checks whether the API is reachable.
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/axios'
import { useAuth } from '../hooks/useAuth'
import PublicHeader from '../components/PublicHeader'

function Home() {
  const { user, loading } = useAuth()
  const [status, setStatus] = useState({ loading: true, db: null, error: '' })

  useEffect(() => {
    let active = true

    api.get('/health')
      .then(({ data }) => {
        if (active) {
          setStatus({ loading: false, db: data.db, error: '' })
        }
      })
      .catch((error) => {
        if (active) {
          setStatus({ loading: false, db: null, error: error.message })
        }
      })

    return () => {
      active = false
    }
  }, [])

  return (
    <>
      <PublicHeader />
      <main className="container">
        <section className="hero">
          <h1>Skip the waiting room.</h1>
          <p>Clinic appointments and live queue updates, all in one place. Spend less time waiting and more time getting care.</p>
          <div className="row hero-actions">
            <Link className="btn btn-secondary" to="/board">Live board</Link>
            {user ? (
              <Link className="btn btn-primary" to="/dashboard">Go to dashboard</Link>
            ) : !loading && (
              <>
                <Link className="btn btn-primary" to="/register">Get started</Link>
                <Link className="btn btn-secondary" to="/login">Login</Link>
              </>
            )}
          </div>
          <div
            className={`status-pill ${status.loading ? '' : status.error ? 'offline' : 'online'}`}
            aria-live="polite"
          >
            <span className="status-dot" aria-hidden="true" />
            {status.loading
              ? 'Checking server status...'
              : status.error
                ? status.error
                : `Server online (db: ${status.db})`}
          </div>
        </section>
        <section className="grid-3" aria-label="ClinicQ features">
          <article className="card card-hover feature-card">
            <span className="badge badge-info">Appointments</span>
            <h2>Book a slot</h2>
            <p className="muted">Choose an appointment time that works for your schedule.</p>
          </article>
          <article className="card card-hover feature-card">
            <span className="badge badge-success">Live updates</span>
            <h2>Live queue board</h2>
            <p className="muted">Keep track of your place in the clinic queue as it changes.</p>
          </article>
          <article className="card card-hover feature-card">
            <span className="badge badge-warning">Less waiting</span>
            <h2>Automatic waitlist</h2>
            <p className="muted">Get notified when an earlier appointment slot becomes available.</p>
          </article>
        </section>
      </main>
      <footer className="site-footer">ClinicQ - Clinic appointments and live queue</footer>
    </>
  )
}

export default Home
