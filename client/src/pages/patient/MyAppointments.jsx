// Shows a patient's upcoming and past appointments together with waitlist entries.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import Alert from '../../components/ui/Alert'
import Badge from '../../components/ui/Badge'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import EmptyState from '../../components/ui/EmptyState'
import PageHeader from '../../components/ui/PageHeader'
import Spinner from '../../components/ui/Spinner'
import { cancelAppointment, myAppointments } from '../../api/appointments'
import { leaveWaitlist, myWaitlist } from '../../api/waitlist'
import { canCancelOnline, clinicNowMinutes, clinicToday, formatDateLong, formatTime12 } from '../../utils/date'

const STATUS_VARIANTS = {
  booked: 'info',
  arrived: 'warning',
  in_consultation: 'warning',
  completed: 'success',
  cancelled: 'neutral',
  no_show: 'danger',
}

const getId = (item) => item?.id ?? item?._id

function isWithinOnlineCancellationCutoff(appointment) {
  if (appointment.status !== 'booked' || appointment.date !== clinicToday()) {
    return false
  }
  const [hour, minute] = appointment.startTime.split(':').map(Number)
  const minutesUntilStart = hour * 60 + minute - clinicNowMinutes()
  return minutesUntilStart >= 0 && minutesUntilStart < 60
}

function MyAppointments() {
  const location = useLocation()
  const [appointments, setAppointments] = useState([])
  const [waitlist, setWaitlist] = useState([])
  const [tab, setTab] = useState('upcoming')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(location.state?.success || '')
  const [cancelTarget, setCancelTarget] = useState(null)
  const [cancelLoading, setCancelLoading] = useState(false)

  const loadData = useCallback(async () => {
    const [appointmentResponse, waitlistResponse] = await Promise.all([
      myAppointments(),
      myWaitlist(),
    ])
    setAppointments(appointmentResponse.data.data.appointments)
    setWaitlist(waitlistResponse.data.data.entries)
  }, [])

  useEffect(() => {
    loadData()
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false))
  }, [loadData])

  const visibleAppointments = useMemo(() => {
    const today = clinicToday()
    // Only active appointments on today or a later clinic date count as upcoming.
    return appointments.filter((appointment) => {
      const upcoming =
        appointment.date >= today &&
        ['booked', 'arrived', 'in_consultation'].includes(appointment.status)
      return tab === 'upcoming' ? upcoming : !upcoming
    })
  }, [appointments, tab])

  async function handleCancel() {
    if (!cancelTarget) return
    setCancelLoading(true)
    setError('')
    setSuccess('')
    try {
      await cancelAppointment(getId(cancelTarget), '')
      setCancelTarget(null)
      setSuccess('Appointment cancelled.')
      await loadData()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setCancelLoading(false)
    }
  }

  async function handleLeaveWaitlist(entry) {
    setError('')
    setSuccess('')
    try {
      await leaveWaitlist(getId(entry))
      setSuccess('You left the waitlist.')
      await loadData()
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  return (
    <main className="container">
      <PageHeader title="My appointments" />
      {success && <Alert type="success">{success}</Alert>}
      {error && <Alert type="error">{error}</Alert>}
      {loading ? (
        <div className="empty-state"><Spinner label="Loading appointments..." /></div>
      ) : (
        <>
          <div className="tabs" role="tablist" aria-label="Appointment history">
            {['upcoming', 'past'].map((value) => (
              <button
                className={`tab ${tab === value ? 'tab-active' : ''}`}
                key={value}
                type="button"
                role="tab"
                aria-selected={tab === value}
                onClick={() => setTab(value)}
              >
                {value === 'upcoming' ? 'Upcoming' : 'Past'}
              </button>
            ))}
          </div>
          <section className="stack appointment-list">
            {visibleAppointments.length === 0 ? (
              <EmptyState title={`No ${tab} appointments`} />
            ) : visibleAppointments.map((appointment) => (
              <article className="card appointment-card" key={getId(appointment)}>
                <div className="appointment-card-heading">
                  <div>
                    <h2>{appointment.doctor?.name || 'Doctor'}</h2>
                    <p className="muted">{appointment.doctor?.doctorProfile?.specialization || 'Doctor'}</p>
                  </div>
                  <div className="row">
                    <Badge variant={STATUS_VARIANTS[appointment.status] || 'neutral'}>{appointment.status.replaceAll('_', ' ')}</Badge>
                    {appointment.source === 'waitlist' && <Badge variant="info">Booked from waitlist</Badge>}
                  </div>
                </div>
                <p>{formatDateLong(appointment.date)} · {formatTime12(appointment.startTime)} - {formatTime12(appointment.endTime)}</p>
                <p><strong>Token #{appointment.tokenNumber}</strong></p>
                {appointment.status === 'booked' && canCancelOnline(appointment) && (
                  <button className="btn btn-danger btn-sm" type="button" onClick={() => setCancelTarget(appointment)}>
                    Cancel appointment
                  </button>
                )}
                {appointment.status === 'booked' &&
                  isWithinOnlineCancellationCutoff(appointment) && (
                    <div className="row">
                      <button className="btn btn-danger btn-sm" type="button" disabled>
                        Cancel appointment
                      </button>
                      <span className="muted">Online cancellation closed (less than 60 minutes before). Please call the front desk.</span>
                    </div>
                  )}
              </article>
            ))}
          </section>

          <section className="stack waitlist-section">
            <h2>Waitlist</h2>
            <p className="muted">If a slot is cancelled, the first person on the waitlist is booked automatically.</p>
            {waitlist.length === 0 ? (
              <EmptyState title="No waitlist entries" />
            ) : waitlist.map((entry) => (
              <article className="card waitlist-card" key={getId(entry)}>
                <div>
                  <strong>{entry.doctor?.name || 'Doctor'}</strong>
                  <p className="muted">{formatDateLong(entry.date)}</p>
                </div>
                <Badge variant={entry.status === 'waiting' ? 'warning' : entry.status === 'promoted' ? 'success' : 'neutral'}>
                  {entry.status}
                </Badge>
                {entry.status === 'promoted' && (
                  <p className="muted">You were booked automatically - see Upcoming</p>
                )}
                {entry.status === 'waiting' && entry.date >= clinicToday() && (
                  <button className="btn btn-secondary btn-sm" type="button" onClick={() => handleLeaveWaitlist(entry)}>
                    Leave waitlist
                  </button>
                )}
              </article>
            ))}
          </section>
        </>
      )}
      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel appointment?"
        message={cancelTarget ? `Cancel your appointment with ${cancelTarget.doctor?.name || 'this doctor'} on ${formatDateLong(cancelTarget.date)}?` : ''}
        confirmText="Cancel appointment"
        danger
        loading={cancelLoading}
        onConfirm={handleCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </main>
  )
}

export default MyAppointments
