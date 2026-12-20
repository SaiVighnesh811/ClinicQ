// Lets signed-in users replace their current or temporary password.
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import Alert from '../components/ui/Alert'
import Logo from '../components/ui/Logo'
import PasswordInput from '../components/ui/PasswordInput'
import Spinner from '../components/ui/Spinner'

function ChangePassword() {
  const { user, changePassword } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setFieldErrors({})
    if (form.newPassword !== form.confirmPassword) {
      setError('Passwords do not match')
      return
    }

    setSubmitting(true)
    try {
      await changePassword(form.currentPassword, form.newPassword)
      navigate('/dashboard', { replace: true })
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
    <main className="container auth-shell">
      <section className="card auth-card">
        <div className="auth-logo"><Logo /></div>
        <h1 className="text-center">Change password</h1>
        <p className="muted text-center">Choose a secure password for your account.</p>
        {user.mustChangePassword && (
          <Alert type="warning">Please set a new password to continue</Alert>
        )}
        <form onSubmit={handleSubmit}>
          <label htmlFor="currentPassword">Current password</label>
          <PasswordInput id="currentPassword" autoComplete="current-password" required value={form.currentPassword} onChange={(event) => setForm({ ...form, currentPassword: event.target.value })} aria-invalid={Boolean(fieldErrors.currentPassword)} />
          {fieldErrors.currentPassword && <span className="field-error">{fieldErrors.currentPassword}</span>}
          <label htmlFor="newPassword">New password</label>
          <PasswordInput id="newPassword" autoComplete="new-password" required value={form.newPassword} onChange={(event) => setForm({ ...form, newPassword: event.target.value })} aria-invalid={Boolean(fieldErrors.newPassword)} />
          {fieldErrors.newPassword && <span className="field-error">{fieldErrors.newPassword}</span>}
          <label htmlFor="confirmPassword">Confirm new password</label>
          <PasswordInput id="confirmPassword" autoComplete="new-password" required value={form.confirmPassword} onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })} />
          {error && <Alert type="error">{error}</Alert>}
          <button className="btn btn-primary btn-block" type="submit" disabled={submitting}>
            {submitting ? <Spinner label="Saving..." /> : 'Change password'}
          </button>
        </form>
      </section>
    </main>
  )
}

export default ChangePassword
