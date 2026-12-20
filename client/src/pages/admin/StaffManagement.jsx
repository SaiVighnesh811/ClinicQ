// Lets administrators create, filter, and maintain doctor and receptionist accounts.
import { useCallback, useEffect, useState } from 'react'
import Alert from '../../components/ui/Alert'
import Badge from '../../components/ui/Badge'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import EmptyState from '../../components/ui/EmptyState'
import PageHeader from '../../components/ui/PageHeader'
import Spinner from '../../components/ui/Spinner'
import {
  createStaff,
  deactivateStaff,
  listStaff,
  reactivateStaff,
  resetStaffPassword,
} from '../../api/staff'

const getId = (item) => item?.id ?? item?._id

const initialForm = {
  name: '',
  email: '',
  role: 'doctor',
  specialization: '',
  phone: '',
}

function StaffManagement() {
  const [staff, setStaff] = useState([])
  const [filters, setFilters] = useState({ role: '', status: '' })
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(initialForm)
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [temporaryPassword, setTemporaryPassword] = useState('')
  const [copied, setCopied] = useState(false)
  const [dialog, setDialog] = useState({ open: false, action: '', user: null })
  const [actionLoading, setActionLoading] = useState(false)
  const [actionError, setActionError] = useState('')

  const loadStaff = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      const params = Object.fromEntries(
        Object.entries(filters).filter(([, value]) => value),
      )
      const response = await listStaff(params)
      setStaff(response.data.data.staff)
    } catch (error) {
      setLoadError(error.message)
    } finally {
      setLoading(false)
    }
  }, [filters])

  useEffect(() => {
    loadStaff()
  }, [loadStaff])

  async function handleCreate(event) {
    event.preventDefault()
    setFormError('')
    setFieldErrors({})
    setSubmitting(true)
    try {
      const response = await createStaff({
        name: form.name,
        email: form.email,
        role: form.role,
        ...(form.role === 'doctor' && { specialization: form.specialization }),
        ...(form.phone && { phone: form.phone }),
      })
      setTemporaryPassword(response.data.data.temporaryPassword)
      setCopied(false)
      setForm(initialForm)
      setShowForm(false)
      await loadStaff()
    } catch (error) {
      setFormError(error.message)
      setFieldErrors(
        Object.fromEntries(
          (error.details || [])
            .filter((item) => item.field)
            .map((item) => [item.field, item.message]),
        ),
      )
    } finally {
      setSubmitting(false)
    }
  }

  function openAction(action, user) {
    setActionError('')
    setDialog({ open: true, action, user })
  }

  async function confirmAction() {
    setActionLoading(true)
    setActionError('')
    try {
      if (dialog.action === 'deactivate') {
        await deactivateStaff(getId(dialog.user))
      } else if (dialog.action === 'reset') {
        const response = await resetStaffPassword(getId(dialog.user))
        setTemporaryPassword(response.data.data.temporaryPassword)
        setCopied(false)
      }
      setDialog({ open: false, action: '', user: null })
      await loadStaff()
    } catch (error) {
      setActionError(error.message)
    } finally {
      setActionLoading(false)
    }
  }

  async function handleReactivate(user) {
    setActionError('')
    try {
      await reactivateStaff(getId(user))
      await loadStaff()
    } catch (error) {
      setActionError(error.message)
    }
  }

  async function copyPassword() {
    try {
      await navigator.clipboard.writeText(temporaryPassword)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <main className="container">
      <PageHeader
        title="Staff"
        subtitle="Manage doctor and receptionist accounts."
        actions={
          <button
            className="btn btn-primary"
            type="button"
            onClick={() => setShowForm((shown) => !shown)}
          >
            {showForm ? 'Cancel' : 'Add staff'}
          </button>
        }
      />

      {temporaryPassword && (
        <Alert type="success">
          <div className="stack">
            <strong>Temporary password created</strong>
            <div className="row">
              <code className="mono temporary-password">{temporaryPassword}</code>
              <button className="btn btn-secondary btn-sm" type="button" onClick={copyPassword}>
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button className="btn btn-ghost btn-sm" type="button" onClick={() => setTemporaryPassword('')}>
                Dismiss
              </button>
            </div>
            <span>Shown only once. Share it securely. The staff member must change it at first login.</span>
          </div>
        </Alert>
      )}

      {showForm && (
        <section className="card staff-form-card">
          <h2>Add staff member</h2>
          <form onSubmit={handleCreate}>
            <div className="grid-2">
              <div>
                <label htmlFor="staff-name">Name</label>
                <input id="staff-name" required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} aria-invalid={Boolean(fieldErrors.name)} />
                {fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}
              </div>
              <div>
                <label htmlFor="staff-email">Email</label>
                <input id="staff-email" type="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} aria-invalid={Boolean(fieldErrors.email)} />
                {fieldErrors.email && <span className="field-error">{fieldErrors.email}</span>}
              </div>
              <div>
                <label htmlFor="staff-role">Role</label>
                <select id="staff-role" value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })}>
                  <option value="doctor">Doctor</option>
                  <option value="receptionist">Receptionist</option>
                </select>
              </div>
              {form.role === 'doctor' && (
                <div>
                  <label htmlFor="staff-specialization">Specialization</label>
                  <input id="staff-specialization" required value={form.specialization} onChange={(event) => setForm({ ...form, specialization: event.target.value })} aria-invalid={Boolean(fieldErrors.specialization)} />
                  {fieldErrors.specialization && <span className="field-error">{fieldErrors.specialization}</span>}
                </div>
              )}
              <div>
                <label htmlFor="staff-phone">Phone (optional)</label>
                <input id="staff-phone" type="tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} aria-invalid={Boolean(fieldErrors.phone)} />
                {fieldErrors.phone && <span className="field-error">{fieldErrors.phone}</span>}
              </div>
            </div>
            {formError && <Alert type="error">{formError}</Alert>}
            <button className="btn btn-primary" type="submit" disabled={submitting}>
              {submitting ? <Spinner label="Creating staff account..." /> : 'Create staff account'}
            </button>
          </form>
        </section>
      )}

      {actionError && <Alert type="error">{actionError}</Alert>}

      <section className="card staff-list-card">
        <div className="staff-filters">
          <div>
            <label htmlFor="filter-role">Role</label>
            <select id="filter-role" value={filters.role} onChange={(event) => setFilters({ ...filters, role: event.target.value })}>
              <option value="">All staff</option>
              <option value="doctor">Doctors</option>
              <option value="receptionist">Receptionists</option>
            </select>
          </div>
          <div>
            <label htmlFor="filter-status">Status</label>
            <select id="filter-status" value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value })}>
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="empty-state"><Spinner label="Loading staff..." /></div>
        ) : loadError ? (
          <Alert type="error">{loadError}</Alert>
        ) : staff.length === 0 ? (
          <EmptyState title="No staff found">Try adjusting the filters or add a staff member.</EmptyState>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Specialization</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {staff.map((user) => (
                  <tr key={getId(user)}>
                    <td>{user.name}</td>
                    <td>{user.email}</td>
                    <td><Badge variant={user.role}>{user.role}</Badge></td>
                    <td>{user.doctorProfile?.specialization || '—'}</td>
                    <td>
                      <Badge variant={user.isActive ? 'success' : 'neutral'}>
                        {user.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                    <td>
                      <div className="row staff-actions">
                        {user.isActive ? (
                          <button className="btn btn-danger btn-sm" type="button" onClick={() => openAction('deactivate', user)}>
                            Deactivate
                          </button>
                        ) : (
                          <button className="btn btn-secondary btn-sm" type="button" onClick={() => handleReactivate(user)}>
                            Reactivate
                          </button>
                        )}
                        <button className="btn btn-ghost btn-sm" type="button" onClick={() => openAction('reset', user)}>
                          Reset password
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={dialog.open}
        title={dialog.action === 'reset' ? 'Reset staff password?' : 'Deactivate staff member?'}
        message={
          dialog.action === 'reset'
            ? `A new temporary password will be created for ${dialog.user?.name}.`
            : `${dialog.user?.name} will no longer be able to sign in.`
        }
        confirmText={dialog.action === 'reset' ? 'Reset password' : 'Deactivate'}
        danger={dialog.action === 'deactivate'}
        loading={actionLoading}
        onConfirm={confirmAction}
        onCancel={() => setDialog({ open: false, action: '', user: null })}
      />
    </main>
  )
}

export default StaffManagement
