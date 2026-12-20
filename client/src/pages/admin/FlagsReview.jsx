// Lets administrators review doctor reports and handle them with confirmation.
import { useCallback, useEffect, useState } from 'react'
import Alert from '../../components/ui/Alert'
import Badge from '../../components/ui/Badge'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import EmptyState from '../../components/ui/EmptyState'
import PageHeader from '../../components/ui/PageHeader'
import Spinner from '../../components/ui/Spinner'
import { listFlags, resolveFlag } from '../../api/staff'

const getId = (item) => item?.id ?? item?._id

const tabs = [
  { label: 'Pending', value: 'pending' },
  { label: 'Resolved', value: 'resolved' },
  { label: 'Dismissed', value: 'dismissed' },
]

function FlagsReview() {
  const [status, setStatus] = useState('pending')
  const [flags, setFlags] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [dialog, setDialog] = useState({ open: false, action: '', flag: null })
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const loadFlags = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await listFlags(status)
      setFlags(response.data.data.flags)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }, [status])

  useEffect(() => {
    loadFlags()
  }, [loadFlags])

  function openDialog(action, flag) {
    setNote('')
    setDialog({ open: true, action, flag })
  }

  async function handleResolve() {
    setSubmitting(true)
    setError('')
    try {
      await resolveFlag(getId(dialog.flag), { action: dialog.action, note })
      setDialog({ open: false, action: '', flag: null })
      await loadFlags()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="container">
      <PageHeader
        title="Staff reports"
        subtitle="Review reports from doctors. Only administrators can deactivate accounts."
      />

      <div className="tabs" role="tablist" aria-label="Report status">
        {tabs.map((tab) => (
          <button
            className={`tab ${status === tab.value ? 'tab-active' : ''}`}
            key={tab.value}
            id={`tab-${tab.value}`}
            type="button"
            role="tab"
            aria-selected={status === tab.value}
            onClick={() => setStatus(tab.value)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && <Alert type="error">{error}</Alert>}
      {loading ? (
        <div className="empty-state"><Spinner label="Loading reports..." /></div>
      ) : flags.length === 0 ? (
        <EmptyState title={`No ${status} reports`}>Reports in this category will appear here.</EmptyState>
      ) : (
        <section className="stack flag-list" aria-label={`${status} reports`}>
          {flags.map((flag) => (
            <article className="card flag-card" key={getId(flag)}>
              <div className="page-header">
                <div>
                  <h2>{flag.targetUser?.name || 'Unknown staff member'}</h2>
                  <p className="muted">{flag.targetUser?.email || 'No email available'}</p>
                </div>
                <Badge variant={flag.targetUser?.isActive ? 'success' : 'neutral'}>
                  {flag.targetUser?.isActive ? 'Active' : 'Inactive'}
                </Badge>
              </div>
              <p className="muted">
                Reported by {flag.raisedBy?.name || 'Unknown doctor'} ·{' '}
                {new Date(flag.createdAt).toLocaleString()}
              </p>
              <p>{flag.reason}</p>

              {flag.status !== 'pending' && (
                <div className="resolved-details">
                  <Badge variant={flag.status === 'resolved' ? 'success' : 'neutral'}>
                    {flag.status}
                  </Badge>
                  <p className="muted">
                    Handled by {flag.resolvedBy?.name || 'Administrator'}
                    {flag.resolvedAt && ` · ${new Date(flag.resolvedAt).toLocaleString()}`}
                  </p>
                  {flag.resolutionNote && <p>{flag.resolutionNote}</p>}
                </div>
              )}

              {flag.status === 'pending' && (
                <div className="row">
                  <button className="btn btn-danger" type="button" onClick={() => openDialog('deactivate', flag)}>
                    Deactivate account
                  </button>
                  <button className="btn btn-secondary" type="button" onClick={() => openDialog('dismiss', flag)}>
                    Dismiss
                  </button>
                </div>
              )}
            </article>
          ))}
        </section>
      )}

      <ConfirmDialog
        open={dialog.open}
        title={dialog.action === 'deactivate' ? 'Deactivate this account?' : 'Dismiss this report?'}
        message={
          dialog.action === 'deactivate'
            ? `This will deactivate ${dialog.flag?.targetUser?.name || 'the reported staff member'} and resolve pending reports for the account.`
            : 'This report will be marked as dismissed.'
        }
        confirmText={dialog.action === 'deactivate' ? 'Deactivate account' : 'Dismiss report'}
        danger={dialog.action === 'deactivate'}
        loading={submitting}
        onConfirm={handleResolve}
        onCancel={() => setDialog({ open: false, action: '', flag: null })}
      >
        <label htmlFor="resolution-note">Note (optional)</label>
        <>
          <label htmlFor="resolution-note">Note (optional)</label>
          <textarea
            id="resolution-note"
            maxLength={300}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Add a note about this decision"
            disabled={submitting}
          />
        </>
      </ConfirmDialog>
    </main>
  )
}

export default FlagsReview
