// Shows the ClinicQ welcome message and checks whether the API is reachable.
import { useEffect, useState } from 'react'
import api from '../api/axios'

function Home() {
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
    <main className="container">
      <h1>ClinicQ</h1>
      <p>Clinic appointments and live queue updates, all in one place.</p>

      <section className="card" aria-live="polite">
        <h2>Server status</h2>
        {status.loading && <p>Loading server status...</p>}
        {!status.loading && status.error && (
          <p className="error">{status.error}</p>
        )}
        {!status.loading && !status.error && (
          <p className="success">Server OK (db: {status.db})</p>
        )}
      </section>
    </main>
  )
}

export default Home
