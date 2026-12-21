// Helps receptionists book walk-ins and review or cancel one doctor's daily appointments.
import { useCallback, useEffect, useState } from 'react'
import Alert from '../../components/ui/Alert'
import Badge from '../../components/ui/Badge'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import EmptyState from '../../components/ui/EmptyState'
import PageHeader from '../../components/ui/PageHeader'
import Spinner from '../../components/ui/Spinner'
import { cancelAppointment, dayAppointments, walkInBooking } from '../../api/appointments'
import { updateAppointmentStatus } from '../../api/queue'
import { listDoctors, getDoctorSlots } from '../../api/doctors'
import { clinicToday, formatTime12 } from '../../utils/date'

const STATUS_VARIANTS = {
  booked: 'info',
  arrived: 'warning',
  in_consultation: 'warning',
  completed: 'success',
  cancelled: 'neutral',
  no_show: 'danger',
}

const getId = (item) => item?.id ?? item?._id

function FrontDesk() {
  const [doctors, setDoctors] = useState([])
  const [doctorId, setDoctorId] = useState('')
  const [date, setDate] = useState(clinicToday())
  const [appointments, setAppointments] = useState([])
  const [slotData, setSlotData] = useState(null)
  const [selectedSlot, setSelectedSlot] = useState(null)
  const [loadingDoctors, setLoadingDoctors] = useState(true)
  const [loadingAppointments, setLoadingAppointments] = useState(false)
  const [loadingSlots, setLoadingSlots] = useState(false)
  const [appointmentsError, setAppointmentsError] = useState('')
  const [slotError, setSlotError] = useState('')
  const [actionError, setActionError] = useState('')
  const [fieldErrors, setFieldErrors] = useState([])
  const [success, setSuccess] = useState('')
  const [form, setForm] = useState({ patientName: '', patientPhone: '', patientEmail: '', reason: '' })
  const [booking, setBooking] = useState(false)
  const [cancelTarget, setCancelTarget] = useState(null)
  const [cancelReason, setCancelReason] = useState('')
  const [cancelling, setCancelling] = useState(false)
  const [noShowTarget, setNoShowTarget] = useState(null)
  const [statusLoading, setStatusLoading] = useState(false)

  useEffect(() => {
    let active = true
    listDoctors()
      .then((response) => {
        if (!active) return
        const availableDoctors = response.data.data.doctors
        setDoctors(availableDoctors)
        if (availableDoctors.length) setDoctorId(getId(availableDoctors[0]))
      })
      .catch((requestError) => {
        if (active) setSlotError(requestError.message)
      })
      .finally(() => {
        if (active) setLoadingDoctors(false)
      })
    return () => {
      active = false
    }
  }, [])

  const refresh = useCallback(async () => {
    if (!doctorId || !date) return
    setSelectedSlot(null)
    setLoadingAppointments(true)
    setLoadingSlots(true)
    setAppointmentsError('')
    setSlotError('')

    // Load the table and computed slots independently so a past date still shows appointments.
    const [appointmentResult, slotResult] = await Promise.allSettled([
      dayAppointments(doctorId, date),
      getDoctorSlots(doctorId, date),
    ])
    if (appointmentResult.status === 'fulfilled') {
      setAppointments(appointmentResult.value.data.data.appointments)
    } else {
      setAppointmentsError(appointmentResult.reason.message)
    }
    if (slotResult.status === 'fulfilled') {
      setSlotData(slotResult.value.data.data)
    } else {
      setSlotData(null)
      setSlotError(slotResult.reason.message)
    }
    setLoadingAppointments(false)
    setLoadingSlots(false)
  }, [doctorId, date])

  useEffect(() => {
    refresh()
  }, [refresh])

  async function handleBooking(event) {
    event.preventDefault()
    if (!selectedSlot) return
    setActionError('')
    setFieldErrors([])
    setSuccess('')
    setBooking(true)
    try {
      const response = await walkInBooking({
        doctorId,
        date,
        startTime: selectedSlot.startTime,
        patientName: form.patientName,
        patientPhone: form.patientPhone,
        ...(form.patientEmail.trim() && { patientEmail: form.patientEmail.trim() }),
        ...(form.reason.trim() && { reason: form.reason.trim() }),
      })
      const appointment = response.data.data.appointment
      setSuccess(`Walk-in booked. Token #${appointment.tokenNumber}.`)
      setForm({ patientName: '', patientPhone: '', patientEmail: '', reason: '' })
      setSelectedSlot(null)
      await refresh()
    } catch (requestError) {
      setActionError(requestError.message)
      setFieldErrors(requestError.details || [])
    } finally {
      setBooking(false)
    }
  }

  async function handleCancel() {
    if (!cancelTarget) return
    setActionError('')
    setSuccess('')
    setCancelling(true)
    try {
      await cancelAppointment(getId(cancelTarget), cancelReason)
      setSuccess(`Appointment cancelled. Token #${cancelTarget.tokenNumber}.`)
      setCancelTarget(null)
      setCancelReason('')
      await refresh()
    } catch (requestError) {
      setActionError(requestError.message)
      setFieldErrors(requestError.details || [])
    } finally {
      setCancelling(false)
    }
  }

  async function handleCheckIn(appointment) {
    setActionError('')
    setSuccess('')
    setStatusLoading(true)
    try {
      await updateAppointmentStatus(getId(appointment), 'arrived')
      setSuccess(`${appointment.patientName} checked in`)
      await refresh()
    } catch (requestError) {
      setActionError(requestError.message)
    } finally {
      setStatusLoading(false)
    }
  }

  async function handleNoShow() {
    if (!noShowTarget) return
    setActionError('')
    setSuccess('')
    setStatusLoading(true)
    try {
      await updateAppointmentStatus(getId(noShowTarget), 'no_show')
      setSuccess(`${noShowTarget.patientName} marked as no-show`)
      setNoShowTarget(null)
      await refresh()
    } catch (requestError) {
      setActionError(requestError.message)
    } finally {
      setStatusLoading(false)
    }
  }

  const selectedDoctor = doctors.find((doctor) => getId(doctor) === doctorId)
  const queueCounts = appointments.reduce((counts, appointment) => {
    counts[appointment.status] = (counts[appointment.status] || 0) + 1
    return counts
  }, {})

  return (
    <main className="container">
      <PageHeader title="Front desk" subtitle="Book walk-ins and manage the selected doctor's appointments." />
      {success && <Alert type="success">{success}</Alert>}
      {actionError && <Alert type="error">{actionError}</Alert>}
      {slotError && !doctorId && <Alert type="error">{slotError}</Alert>}
      {fieldErrors.length > 0 && (
        <Alert type="error">
          <ul>{fieldErrors.map((issue, index) => <li key={`${issue.field}-${index}`}>{issue.field && `${issue.field}: `}{issue.message}</li>)}</ul>
        </Alert>
      )}

      <div className="front-desk-controls">
        <label>
          Doctor
          {loadingDoctors ? <Spinner label="Loading doctors..." /> : (
            <select value={doctorId} onChange={(event) => setDoctorId(event.target.value)}>
              {doctors.map((doctor) => (
                <option key={getId(doctor)} value={getId(doctor)}>{doctor.name}</option>
              ))}
            </select>
          )}
        </label>
        <label>
          Date
          <input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
        </label>
      </div>

      {!loadingDoctors && doctors.length === 0 ? (
        <EmptyState title="No doctors available">Doctors with published schedules appear here.</EmptyState>
      ) : (
        <div className="front-desk-grid">
          <section className="card">
            <h2>Appointments</h2>
            {date === clinicToday() && (
              <p className="queue-summary-line">
                Booked {queueCounts.booked || 0} · Arrived {queueCounts.arrived || 0} ·
                In consultation {queueCounts.in_consultation || 0} · Completed {queueCounts.completed || 0} ·
                No-show {queueCounts.no_show || 0}
              </p>
            )}
            {appointmentsError && <Alert type="error">{appointmentsError}</Alert>}
            {loadingAppointments ? (
              <div className="empty-state"><Spinner label="Loading appointments..." /></div>
            ) : appointments.length === 0 ? (
              <EmptyState title="No appointments for this date" />
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr><th>Token</th><th>Time</th><th>Patient</th><th>Source</th><th>Status</th><th>Action</th></tr>
                  </thead>
                  <tbody>
                    {appointments.map((appointment) => (
                      <tr key={getId(appointment)}>
                        <td>#{appointment.tokenNumber}</td>
                        <td>{formatTime12(appointment.startTime)}</td>
                        <td>{appointment.patientName}<br /><span className="muted">{appointment.patientPhone}</span></td>
                        <td><Badge variant="neutral">{appointment.source.replaceAll('_', ' ')}</Badge></td>
                        <td><Badge variant={STATUS_VARIANTS[appointment.status] || 'neutral'}>{appointment.status.replaceAll('_', ' ')}</Badge></td>
                        <td>
                          {appointment.status === 'booked' && (
                            <div className="row front-desk-actions">
                              <button className="btn btn-danger btn-sm" type="button" onClick={() => setCancelTarget(appointment)}>
                                Cancel
                              </button>
                              {date === clinicToday() && (
                                <button className="btn btn-secondary btn-sm" type="button" disabled={statusLoading} onClick={() => handleCheckIn(appointment)}>
                                  Check in
                                </button>
                              )}
                              {date <= clinicToday() && (
                                <button className="btn btn-ghost btn-sm" type="button" onClick={() => setNoShowTarget(appointment)}>
                                  No-show
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="card">
            <h2>Free slots</h2>
            {slotError && <Alert type="error">{slotError}</Alert>}
            {loadingSlots ? (
              <div className="empty-state"><Spinner label="Loading free slots..." /></div>
            ) : slotData?.message ? (
              <Alert type="info">{slotData.message}</Alert>
            ) : slotData?.slots?.some((slot) => slot.available) ? (
              <div className="slot-grid">
                {slotData.slots.filter((slot) => slot.available).map((slot) => (
                  <button className="slot-chip slot-chip-button" key={slot.startTime} type="button" title={`Token #${slot.slotNumber}`} onClick={() => setSelectedSlot(slot)}>
                    {formatTime12(slot.startTime)}
                  </button>
                ))}
              </div>
            ) : !slotError && (
              <EmptyState title="No free slots" />
            )}
            {selectedSlot && (
              <div className="walk-in-panel">
                <h3>Book walk-in</h3>
                <p className="muted">{selectedDoctor?.name} · {date} · {formatTime12(selectedSlot.startTime)}</p>
                <form onSubmit={handleBooking}>
                  <label>
                    Patient name
                    <input required minLength="2" maxLength="60" value={form.patientName} onChange={(event) => setForm({ ...form, patientName: event.target.value })} />
                  </label>
                  <label>
                    Patient phone
                    <input required type="tel" value={form.patientPhone} onChange={(event) => setForm({ ...form, patientPhone: event.target.value })} />
                  </label>
                  <label>
                    Patient email (optional)
                    <input type="email" value={form.patientEmail} onChange={(event) => setForm({ ...form, patientEmail: event.target.value })} />
                  </label>
                  <span className="help-text">Enter the email only if the patient has an account, so they see it in the app</span>
                  <label>
                    Reason (optional)
                    <textarea maxLength="200" value={form.reason} onChange={(event) => setForm({ ...form, reason: event.target.value })} />
                  </label>
                  <button className="btn btn-primary" type="submit" disabled={booking}>
                    {booking ? 'Booking...' : 'Book walk-in'}
                  </button>
                </form>
              </div>
            )}
          </section>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel appointment?"
        message={cancelTarget ? `Cancel token #${cancelTarget.tokenNumber} for ${cancelTarget.patientName}?` : ''}
        confirmText="Cancel appointment"
        danger
        loading={cancelling}
        onConfirm={handleCancel}
        onCancel={() => {
          setCancelTarget(null)
          setCancelReason('')
        }}
      >
        <label htmlFor="front-desk-cancel-reason">Reason (optional)</label>
        <textarea id="front-desk-cancel-reason" maxLength="200" value={cancelReason} onChange={(event) => setCancelReason(event.target.value)} />
      </ConfirmDialog>
      <ConfirmDialog
        open={Boolean(noShowTarget)}
        title="Mark as no-show?"
        message="The slot is released and 3 no-shows in 90 days block online booking."
        confirmText="Mark as no-show"
        danger
        loading={statusLoading}
        onConfirm={handleNoShow}
        onCancel={() => setNoShowTarget(null)}
      />
    </main>
  )
}

export default FrontDesk
