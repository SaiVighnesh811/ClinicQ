// Shows a doctor's live appointments and provides controls for starting and completing visits.
import { useCallback, useEffect, useMemo, useState } from 'react'
import Alert from '../../components/ui/Alert'
import Badge from '../../components/ui/Badge'
import EmptyState from '../../components/ui/EmptyState'
import PageHeader from '../../components/ui/PageHeader'
import Spinner from '../../components/ui/Spinner'
import { doctorToday, updateAppointmentStatus } from '../../api/queue'
import { formatDateLong, formatTime12 } from '../../utils/date'

const STATUS_VARIANTS = {
  booked: 'info',
  arrived: 'warning',
  in_consultation: 'warning',
  completed: 'success',
  no_show: 'danger',
}
const getId = (item) => item?.id ?? item?._id

function TodayQueue() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [actionError, setActionError] = useState('')
  const [actionLoading, setActionLoading] = useState('')

  const refresh = useCallback(async (quiet = false) => {
    try {
      const response = await doctorToday()
      setData(response.data.data)
      setActionError('')
    } catch (error) {
      if (!quiet) setActionError(error.message)
    } finally {
      if (!quiet) setLoading(false)
    }
  }, [])

  useEffect(() => {
    refresh()
    const timer = window.setInterval(() => refresh(true), 15000)
    return () => window.clearInterval(timer)
  }, [refresh])

  const appointments = data?.appointments || []
  const inConsultation = appointments.find((item) => item.status === 'in_consultation')
  const arrived = useMemo(
    () => appointments.filter((item) => item.status === 'arrived'),
    [appointments],
  )

  async function changeStatus(appointment, status) {
    setActionError('')
    setActionLoading(getId(appointment))
    try {
      await updateAppointmentStatus(getId(appointment), status)
      await refresh(true)
    } catch (error) {
      setActionError(error.message)
    } finally {
      setActionLoading('')
    }
  }

  const summary = data?.summary || {
    booked: 0,
    arrived: 0,
    inConsultation: 0,
    completed: 0,
    noShow: 0,
  }

  return (
    <main className="container">
      <PageHeader
        title="Today's queue"
        subtitle={data?.date ? formatDateLong(data.date) : ''}
        actions={<button className="btn btn-secondary" type="button" onClick={() => refresh()} disabled={loading}>Refresh</button>}
      />
      <p className="help-text">Flow: the receptionist checks the patient in, then you call them from here.</p>
      {actionError && <Alert type="error">{actionError}</Alert>}
      {loading && !data ? (
        <div className="empty-state"><Spinner label="Loading today's queue..." /></div>
      ) : (
        <>
          <section className="queue-summary-grid" aria-label="Queue summary">
            {[
              ['Booked', summary.booked, 'info'],
              ['Arrived', summary.arrived, 'warning'],
              ['In consultation', summary.inConsultation, 'warning'],
              ['Completed', summary.completed, 'success'],
              ['No-show', summary.noShow, 'danger'],
            ].map(([label, count, variant]) => (
              <article className="card queue-stat-card" key={label}>
                <span>{label}</span>
                <strong className={`queue-stat-${variant}`}>{count}</strong>
              </article>
            ))}
          </section>

          <section className="card now-consultation-card">
            <h2>Now in consultation</h2>
            {inConsultation ? (
              <div className="row">
                <div>
                  <strong>{inConsultation.patientName}</strong>
                  <p>Token #{inConsultation.tokenNumber} · {inConsultation.reason || 'No reason provided'}</p>
                </div>
                <span className="spacer" />
                <button className="btn btn-primary" type="button" disabled={Boolean(actionLoading)} onClick={() => changeStatus(inConsultation, 'completed')}>
                  {actionLoading === getId(inConsultation) ? 'Saving...' : 'Complete'}
                </button>
              </div>
            ) : <p className="muted">No patient is currently in consultation.</p>}
          </section>

          <section className="call-next-section">
            <button
              className="btn btn-primary call-next-button"
              type="button"
              disabled={Boolean(inConsultation) || arrived.length === 0 || Boolean(actionLoading)}
              onClick={() => arrived[0] && changeStatus(arrived[0], 'in_consultation')}
            >
              {actionLoading && arrived[0] && actionLoading === getId(arrived[0]) ? 'Calling...' : 'Call next patient'}
            </button>
            <p className="muted">
              {inConsultation
                ? 'Complete the current consultation before calling another patient.'
                : arrived.length === 0
                  ? 'No patients have checked in yet.'
                  : `Next: ${arrived[0].patientName} · Token #${arrived[0].tokenNumber}`}
            </p>
          </section>

          <section className="card">
            <h2>Today's appointments</h2>
            {appointments.length === 0 ? (
              <EmptyState title="No appointments today" />
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Token</th><th>Time</th><th>Patient</th><th>Reason</th><th>Status</th><th>Action</th></tr></thead>
                  <tbody>
                    {appointments.map((appointment) => (
                      <tr key={getId(appointment)}>
                        <td>#{appointment.tokenNumber}</td>
                        <td>{formatTime12(appointment.startTime)} - {formatTime12(appointment.endTime)}</td>
                        <td>{appointment.patientName}</td>
                        <td>{appointment.reason || '—'}</td>
                        <td><Badge variant={STATUS_VARIANTS[appointment.status] || 'neutral'}>{appointment.status.replaceAll('_', ' ')}</Badge></td>
                        <td>
                          {appointment.status === 'booked' && (
                            <span className="muted" title="The receptionist checks the patient in first">
                              Waiting for check-in
                            </span>
                          )}
                          {appointment.status === 'arrived' && (
                            <button className="btn btn-primary btn-sm" type="button" disabled={Boolean(inConsultation) || Boolean(actionLoading)} onClick={() => changeStatus(appointment, 'in_consultation')}>
                              Start
                            </button>
                          )}
                          {appointment.status === 'in_consultation' && (
                            <button className="btn btn-secondary btn-sm" type="button" disabled={Boolean(actionLoading)} onClick={() => changeStatus(appointment, 'completed')}>
                              Complete
                            </button>
                          )}
                          {['completed', 'no_show'].includes(appointment.status) && '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </main>
  )
}

export default TodayQueue
