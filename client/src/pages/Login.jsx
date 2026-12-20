// Lets registered users sign in and return to the page they originally requested.
import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import PublicHeader from '../components/PublicHeader'
import Alert from '../components/ui/Alert'
import Logo from '../components/ui/Logo'
import PasswordInput from '../components/ui/PasswordInput'
import Spinner from '../components/ui/Spinner'

function Login() {
  const { user, loading, login } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})

  if (loading) {
    return <main className="container centered-state"><Spinner label="Loading your account..." /></main>
  }
  if (user) {
    return (
      <Navigate
        to={user.mustChangePassword ? '/change-password' : '/dashboard'}
        replace
      />
    )
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setFieldErrors({})
    setSubmitting(true)
    try {
      const signedInUser = await login(form.email, form.password)
      const destination = signedInUser.mustChangePassword
        ? '/change-password'
        : location.state?.from?.pathname || '/dashboard'
      navigate(destination, { replace: true })
    } catch (requestError) {
      setError(requestError.message)
      setFieldErrors(
        Object.fromEntries(
          (requestError.details || [])
            .filter((item) => item.field)
            .map((item) => [item.field, item.message]),
        ),
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <PublicHeader />
      <main className="container auth-shell">
        <section className="card auth-card">
          <div className="auth-logo"><Logo /></div>
          <h1 className="text-center">Welcome back</h1>
          <p className="muted text-center">Sign in to continue to your ClinicQ account.</p>
        <form onSubmit={handleSubmit}>
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={form.email}
            onChange={(event) => setForm({ ...form, email: event.target.value })}
            aria-invalid={Boolean(fieldErrors.email)}
          />
          {fieldErrors.email && <span className="field-error">{fieldErrors.email}</span>}
          <label htmlFor="password">Password</label>
          <PasswordInput
            id="password"
            autoComplete="current-password"
            required
            value={form.password}
            onChange={(event) => setForm({ ...form, password: event.target.value })}
            aria-invalid={Boolean(fieldErrors.password)}
          />
          {fieldErrors.password && <span className="field-error">{fieldErrors.password}</span>}
          {error && <Alert type="error">{error}</Alert>}
          <button className="btn btn-primary btn-block" type="submit" disabled={submitting}>
            {submitting ? <Spinner label="Signing in..." /> : 'Login'}
          </button>
        </form>
          <p className="auth-footer">New to ClinicQ? <Link to="/register">Register as a patient</Link></p>
        </section>
      </main>
    </>
  )
}

export default Login
