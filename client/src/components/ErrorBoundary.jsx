// Replaces a crashed page with a safe recovery option instead of a blank screen.
import { Component } from 'react'
import { Link } from 'react-router-dom'

class ErrorBoundary extends Component {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="container">
          <section className="card">
            <h1>Something went wrong</h1>
            <p>Please reload the page or return to the home page.</p>
            <div className="row">
              <button
                className="btn btn-primary"
                onClick={() => window.location.reload()}
                type="button"
              >
                Reload page
              </button>
              <Link className="btn btn-secondary" to="/">
                Go home
              </Link>
            </div>
          </section>
        </main>
      )
    }

    return this.props.children
  }
}

export default ErrorBoundary
