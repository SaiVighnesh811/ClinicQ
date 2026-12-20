// Provides a simple fallback page and a way to return to the home page.
import { Link } from 'react-router-dom'

function NotFound() {
  return (
    <main className="container">
      <section className="card">
        <h1>Page not found</h1>
        <p>The page you requested does not exist.</p>
        <Link className="button" to="/">Back to home</Link>
      </section>
    </main>
  )
}

export default NotFound
