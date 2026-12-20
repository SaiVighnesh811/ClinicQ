// Lets doctors report active receptionists and review their submitted reports.
import { useCallback, useEffect, useState } from 'react'
import Alert from '../../components/ui/Alert'
import Badge from '../../components/ui/Badge'
import EmptyState from '../../components/ui/EmptyState'
import PageHeader from '../../components/ui/PageHeader'
import Spinner from '../../components/ui/Spinner'
import { createFlag, listReceptionists, myFlags } from '../../api/staff'

const getId = (item) => item?.id ?? item?._id

const statusVariants = {
  pending: 'warning',
  resolved: 'success',
  dismissed: 'neutral',
}

function ReportStaff() {
  const [receptionists, setReceptionists] = useState([])
  const [flags, setFlags] = useState([])
  const [targetUserId, setTargetUserId] = useState('')
  const [reason, setReason] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadPageData = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [staffResponse, flagsResponse] = await Promise.all([
        listReceptionists(),
        myFlags(),
      ])
      setReceptionists(staffResponse.data.data.staff)
      setFlags(flagsResponse.data.data.flags)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadPageData()
  }, [loadPageData])

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    setSubmitting(true)
    try {
      await createFlag({ targetUserId, reason })
      setTargetUserId('')
      setReason('')
      setSuccess('Your report has been sent to the administrator.')
      await loadPageData()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="container">
      <PageHeader
        title="Report a receptionist"
        subtitle="Share a concern with the clinic administrator."
      />

      <section className="card report-form-card">
        <p className="help-text">Only the admin can deactivate accounts. Your report will be reviewed.</p>
        {loading ? (
          <div className="empty-state"><Spinner label="Loading receptionists..." /></div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div>
              <label htmlFor="report-target">Receptionist</label>
              <select
                id="report-target"
                required
                value={targetUserId}
                onChange={(event) => setTargetUserId(event.target.value)}
              >
                <option value="">Choose a receptionist</option>
                {receptionists.map((staff) => (
                  <option key={getId(staff)} value={getId(staff)}>{staff.name}</option>
                ))}
              </select>
              {receptionists.length === 0 && (
                <p className="help-text">There are no active receptionists to report right now.</p>
              )}
            </div>
            <div>
              <label htmlFor="report-reason">Reason</label>
              <textarea
                id="report-reason"
                minLength={10}
                maxLength={500}
                required
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Describe the concern (10-500 characters)"
              />
              <span className="help-text">{reason.length}/500 characters (minimum 10)</span>
            </div>
            {error && <Alert type="error">{error}</Alert>}
            {success && <Alert type="success">{success}</Alert>}
            <button
              className="btn btn-primary"
              type="submit"
              disabled={submitting || !targetUserId || reason.trim().length < 10}
            >
              {submitting ? <Spinner label="Submitting report..." /> : 'Submit report'}
            </button>
          </form>
        )}
      </section>

      <section className="reports-section">
        <PageHeader title="My reports" />
        {loading ? (
          <div className="empty-state"><Spinner label="Loading your reports..." /></div>
        ) : flags.length === 0 ? (
          <EmptyState title="No reports yet">Reports you submit will appear here.</EmptyState>
        ) : (
          <div className="stack">
            {flags.map((flag) => (
              <article className="card my-flag-card" key={getId(flag)}>
                <div className="row">
                  <strong>{flag.targetUser?.name || 'Receptionist'}</strong>
                  <Badge variant={statusVariants[flag.status] || 'neutral'}>
                    {flag.status}
                  </Badge>
                  <span className="spacer" />
                  <time className="muted" dateTime={flag.createdAt}>
                    {new Date(flag.createdAt).toLocaleDateString()}
                  </time>
                </div>
                <p>{flag.reason}</p>
                {flag.resolutionNote && <p className="muted">{flag.resolutionNote}</p>}
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  )
}

export default ReportStaff
