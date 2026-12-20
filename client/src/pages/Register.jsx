// Collects the information patients need to create their own accounts.
import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import PublicHeader from '../components/PublicHeader'
import Alert from '../components/ui/Alert'
import Logo from '../components/ui/Logo'
import PasswordInput from '../components/ui/PasswordInput'
import Spinner from '../components/ui/Spinner'

function Register() {
  const { user, loading, register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [validationErrors, setValidationErrors] = useState([])

  if (loading) {
    return <p className="container">Loading...</p>
  }
  if (user) {
    return <Navigate to="/dashboard" replace />
  }

  function updateField(event) {
    setForm({ ...form, [event.target.name]: event.target.value })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setValidationErrors([])
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match')
      return
    }

    setSubmitting(true)
    try {
      await register({
        name: form.name,
        email: form.email,
        phone: form.phone,
        password: form.password,
      })
      navigate('/dashboard', { replace: true })
    } catch (requestError) {
      setError(requestError.message)
      setValidationErrors(requestError.details || [])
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
          <h1 className="text-center">Patient registration</h1>
          <p className="muted text-center">Create an account to get started with ClinicQ.</p>
        {/* Only patients can self-register; staff accounts are created by an admin. */}
        <form onSubmit={handleSubmit}>
          <label htmlFor="name">Name</label>
          <input id="name" name="name" autoComplete="name" required value={form.name} onChange={updateField} aria-invalid={Boolean(validationErrors.find((item) => item.field === 'name'))} />
          {validationErrors.find((item) => item.field === 'name') && <span className="field-error">{validationErrors.find((item) => item.field === 'name').message}</span>}
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" autoComplete="email" required value={form.email} onChange={updateField} aria-invalid={Boolean(validationErrors.find((item) => item.field === 'email'))} />
          {validationErrors.find((item) => item.field === 'email') && <span className="field-error">{validationErrors.find((item) => item.field === 'email').message}</span>}
          <label htmlFor="phone">Phone (optional)</label>
          <input id="phone" name="phone" type="tel" autoComplete="tel" value={form.phone} onChange={updateField} aria-invalid={Boolean(validationErrors.find((item) => item.field === 'phone'))} />
          {validationErrors.find((item) => item.field === 'phone') && <span className="field-error">{validationErrors.find((item) => item.field === 'phone').message}</span>}
          <div className="form-row">
            <div>
              <label htmlFor="password">Password</label>
              <PasswordInput id="password" name="password" autoComplete="new-password" required value={form.password} onChange={updateField} aria-invalid={Boolean(validationErrors.find((item) => item.field === 'password'))} />
              {validationErrors.find((item) => item.field === 'password') && <span className="field-error">{validationErrors.find((item) => item.field === 'password').message}</span>}
            </div>
            <div>
              <label htmlFor="confirmPassword">Confirm password</label>
              <PasswordInput id="confirmPassword" name="confirmPassword" autoComplete="new-password" required value={form.confirmPassword} onChange={updateField} />
            </div>
          </div>
          {error && <Alert type="error">{error}</Alert>}
          <button className="btn btn-primary btn-block" type="submit" disabled={submitting}>
            {submitting ? <Spinner label="Creating account..." /> : 'Register'}
          </button>
        </form>
          <p className="auth-footer">Already registered? <Link to="/login">Login</Link></p>
        </section>
      </main>
    </>
  )
}

export default Register
