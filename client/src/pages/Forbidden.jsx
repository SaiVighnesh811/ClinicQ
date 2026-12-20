// Shows a clear message when an authenticated user lacks the required role.
import { Link } from 'react-router-dom'

function Forbidden() {
  return (
    <main className="container">
      <section className="centered-state">
        <p className="state-code">403</p>
        <h1>You do not have access to this page</h1>
        <Link className="btn btn-primary" to="/dashboard">Go to dashboard</Link>
      </section>
    </main>
  )
}

export default Forbidden
