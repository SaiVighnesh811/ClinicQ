// Provides a simple fallback page and a way to return to the home page.
import { Link } from 'react-router-dom'

function NotFound() {
  return (
    <main className="container">
      <section className="centered-state">
        <p className="state-code">404</p>
        <h1>Page not found</h1>
        <p className="muted">The page you requested does not exist.</p>
        <Link className="btn btn-primary" to="/">Back to home</Link>
      </section>
    </main>
  )
}

export default NotFound
