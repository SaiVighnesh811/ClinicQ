// Shows published hours and lets patients book slots or join a full-day waitlist.
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Alert from '../../components/ui/Alert'
import Badge from '../../components/ui/Badge'
import EmptyState from '../../components/ui/EmptyState'
import PageHeader from '../../components/ui/PageHeader'
import Spinner from '../../components/ui/Spinner'
import { getDoctor, getDoctorSlots } from '../../api/doctors'
import { bookAppointment } from '../../api/appointments'
import { joinWaitlist } from '../../api/waitlist'
import { addDaysStr, clinicToday, DAY_NAMES, formatTime12 } from '../../utils/date'

function DoctorDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [doctor, setDoctor] = useState(null)
  const [date, setDate] = useState(clinicToday())
  const [slotData, setSlotData] = useState(null)
  const [selectedSlot, setSelectedSlot] = useState(null)
  const [reason, setReason] = useState('')
  const [loading, setLoading] = useState(true)
  const [slotsLoading, setSlotsLoading] = useState(false)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [fieldErrors, setFieldErrors] = useState([])
  const [booking, setBooking] = useState(false)
  const [joining, setJoining] = useState(false)
  const [waitlistSuccess, setWaitlistSuccess] = useState(false)

  useEffect(() => {
    let active = true
    getDoctor(id)
      .then((response) => {
        if (active) setDoctor(response.data.data.doctor)
      })
      .catch((requestError) => {
        if (active) setError(requestError.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [id])

  useEffect(() => {
    if (!doctor || !date) return undefined
    let active = true
    setSlotsLoading(true)
    setError('')
    setSelectedSlot(null)
    setWaitlistSuccess(false)
    getDoctorSlots(id, date)
      .then((response) => {
        if (active) setSlotData(response.data.data)
      })
      .catch((requestError) => {
        if (active) {
          setSlotData(null)
          setError(requestError.message)
        }
      })
      .finally(() => {
        if (active) setSlotsLoading(false)
      })
    return () => {
      active = false
    }
  }, [doctor, id, date])

  async function handleBooking(event) {
    event.preventDefault()
    if (!selectedSlot) return
    setActionError('')
    setFieldErrors([])
    setBooking(true)
    try {
      await bookAppointment({
        doctorId: id,
        date,
        startTime: selectedSlot.startTime,
        ...(reason.trim() && { reason: reason.trim() }),
      })
      navigate('/appointments', { state: { success: 'Appointment booked!' } })
    } catch (requestError) {
      setActionError(requestError.message)
      setFieldErrors(requestError.details || [])
      if (requestError.status === 409) {
        getDoctorSlots(id, date)
          .then((response) => setSlotData(response.data.data))
          .catch((refreshError) => setError(refreshError.message))
        setSelectedSlot(null)
      }
    } finally {
      setBooking(false)
    }
  }

  async function handleJoinWaitlist() {
    setActionError('')
    setFieldErrors([])
    setJoining(true)
    try {
      await joinWaitlist({ doctorId: id, date })
      setWaitlistSuccess(true)
    } catch (requestError) {
      setActionError(requestError.message)
      setFieldErrors(requestError.details || [])
    } finally {
      setJoining(false)
    }
  }

  if (loading) {
    return <main className="container centered-state"><Spinner label="Loading doctor..." /></main>
  }
  if (!doctor) {
    return (
      <main className="container">
        <EmptyState title="Doctor not found">
          <p>{error || 'This doctor is not available.'}</p>
          <Link className="btn btn-primary" to="/doctors">Back to doctors</Link>
        </EmptyState>
      </main>
    )
  }

  return (
    <main className="container">
      <Link className="back-link" to="/doctors">← Back to doctors</Link>
      <PageHeader
        title={doctor.name}
        subtitle={doctor.specialization || 'Doctor'}
        actions={<Badge variant="doctor">{doctor.slotMinutes} min appointments</Badge>}
      />

      <section className="card">
        <h2>Weekly hours</h2>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Day</th><th>Hours</th><th>Break</th></tr>
            </thead>
            <tbody>
              {doctor.weekly.map((rule) => (
                <tr key={rule.day}>
                  <td>{DAY_NAMES[rule.day]}</td>
                  <td>{rule.enabled ? `${formatTime12(rule.start)} - ${formatTime12(rule.end)}` : 'Off'}</td>
                  <td>
                    {rule.enabled && rule.breakStart && rule.breakEnd
                      ? `${formatTime12(rule.breakStart)} - ${formatTime12(rule.breakEnd)}`
                      : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card doctor-slots-card">
        <h2>Available times</h2>
        <label htmlFor="doctor-date">Choose a date</label>
        <input
          id="doctor-date"
          type="date"
          min={clinicToday()}
          max={addDaysStr(clinicToday(), doctor.maxAdvanceDays)}
          value={date}
          onChange={(event) => setDate(event.target.value)}
        />
        {error && <Alert type="error">{error}</Alert>}
        {slotsLoading ? (
          <div className="empty-state"><Spinner label="Loading available times..." /></div>
        ) : slotData?.message ? (
          <Alert type="info">{slotData.message}</Alert>
        ) : slotData?.slots?.length ? (
          <>
            <div className="slot-grid">
              {slotData.slots.map((slot) => (
                <button
                  className={`slot-chip slot-chip-button ${slot.available ? '' : 'slot-chip-unavailable'}`}
                  key={slot.startTime}
                  type="button"
                  disabled={!slot.available}
                  title={`Token #${slot.slotNumber}`}
                  onClick={() => {
                    setSelectedSlot(slot)
                    setActionError('')
                  }}
                >
                  {formatTime12(slot.startTime)}
                </button>
              ))}
            </div>
            {slotData.slots.every((slot) => !slot.available) && (
              <Alert type="info">
                This day is fully booked{' '}
                {!waitlistSuccess && (
                  <button className="btn btn-secondary btn-sm" type="button" onClick={handleJoinWaitlist} disabled={joining}>
                    {joining ? 'Joining...' : 'Join waitlist'}
                  </button>
                )}
              </Alert>
            )}
          </>
        ) : (
          <EmptyState title="No slots left for this day" />
        )}
        {actionError && <Alert type="error">{actionError}</Alert>}
        {fieldErrors.length > 0 && (
          <Alert type="error">
            <ul>{fieldErrors.map((issue, index) => <li key={`${issue.field}-${index}`}>{issue.field && `${issue.field}: `}{issue.message}</li>)}</ul>
          </Alert>
        )}
        {waitlistSuccess && (
          <Alert type="success">You are on the waitlist. If someone cancels, you will be booked automatically.</Alert>
        )}
      </section>
      {selectedSlot && (
        <section className="card booking-panel">
          <h2>Confirm your appointment</h2>
          <p><strong>{doctor.name}</strong> · {date} · {formatTime12(selectedSlot.startTime)}</p>
          <p>Your token will be #{selectedSlot.slotNumber}</p>
          <form onSubmit={handleBooking}>
            <label htmlFor="booking-reason">Reason (optional)</label>
            <textarea id="booking-reason" maxLength="200" value={reason} onChange={(event) => setReason(event.target.value)} />
            <span className="muted character-count">{reason.length}/200</span>
            <button className="btn btn-primary" type="submit" disabled={booking}>
              {booking ? 'Booking...' : 'Confirm booking'}
            </button>
          </form>
        </section>
      )}
    </main>
  )
}

export default DoctorDetail
