// Lets doctors set weekly availability, leave dates, and preview computed slots.
import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../hooks/useAuth'
import Alert from '../../components/ui/Alert'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import EmptyState from '../../components/ui/EmptyState'
import PageHeader from '../../components/ui/PageHeader'
import Spinner from '../../components/ui/Spinner'
import {
  addLeave,
  getMySchedule,
  listMyLeaves,
  removeLeave,
  saveMySchedule,
} from '../../api/schedule'
import { getDoctorSlots } from '../../api/doctors'
import { addDaysStr, clinicToday, DAY_NAMES, formatDateLong, formatTime12 } from '../../utils/date'

const DISPLAY_DAYS = [1, 2, 3, 4, 5, 6, 0]
const SLOT_LENGTHS = [10, 15, 20, 30, 45, 60]

function defaultWeekly() {
  return Array.from({ length: 7 }, (_, dayOfWeek) => {
    const enabled = dayOfWeek >= 1 && dayOfWeek <= 5
    return {
      dayOfWeek,
      enabled,
      start: enabled ? '09:00' : null,
      end: enabled ? '17:00' : null,
      breakStart: enabled ? '13:00' : null,
      breakEnd: enabled ? '14:00' : null,
    }
  })
}

function MySchedule() {
  const { user } = useAuth()
  const [schedule, setSchedule] = useState({
    slotMinutes: 15,
    maxAdvanceDays: 14,
    weekly: defaultWeekly(),
    isSaved: false,
  })
  const [leaves, setLeaves] = useState([])
  const [leaveDate, setLeaveDate] = useState(clinicToday())
  const [leaveReason, setLeaveReason] = useState('')
  const [previewDate, setPreviewDate] = useState(clinicToday())
  const [preview, setPreview] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [leaveLoading, setLeaveLoading] = useState(false)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [fieldErrors, setFieldErrors] = useState([])
  const [removeTarget, setRemoveTarget] = useState(null)

  const loadLeaves = useCallback(async () => {
    const response = await listMyLeaves()
    setLeaves(response.data.data.leaves)
  }, [])

  useEffect(() => {
    async function load() {
      setLoading(true)
      setError('')
      try {
        const [scheduleResponse] = await Promise.all([
          getMySchedule(),
          loadLeaves(),
        ])
        setSchedule(scheduleResponse.data.data.schedule)
      } catch (requestError) {
        setError(requestError.message)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [loadLeaves])

  useEffect(() => {
    if (!schedule.isSaved || !previewDate) {
      setPreview(null)
      return
    }
    let active = true
    setPreviewLoading(true)
    getDoctorSlots(user.id, previewDate)
      .then((response) => {
        if (active) setPreview(response.data.data)
      })
      .catch((requestError) => {
        if (active) {
          setPreview(null)
          setError(requestError.message)
        }
      })
      .finally(() => {
        if (active) setPreviewLoading(false)
      })

    return () => {
      active = false
    }
  }, [schedule.isSaved, previewDate, user.id])

  function updateDay(dayOfWeek, updates) {
    setSchedule((current) => ({
      ...current,
      weekly: current.weekly.map((rule) =>
        rule.dayOfWeek === dayOfWeek ? { ...rule, ...updates } : rule,
      ),
    }))
  }

  async function handleSave(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    setFieldErrors([])
    const invalidDay = schedule.weekly.find(
      (rule) => rule.enabled && rule.start && rule.end && rule.end <= rule.start,
    )
    if (invalidDay) {
      setError(`${DAY_NAMES[invalidDay.dayOfWeek]}: end time must be after start time`)
      return
    }

    setSaving(true)
    try {
      const response = await saveMySchedule({
        slotMinutes: Number(schedule.slotMinutes),
        maxAdvanceDays: Number(schedule.maxAdvanceDays),
        weekly: schedule.weekly,
      })
      setSchedule(response.data.data.schedule)
      setSuccess('Your weekly schedule has been saved.')
    } catch (requestError) {
      setError(requestError.message)
      setFieldErrors(requestError.details || [])
    } finally {
      setSaving(false)
    }
  }

  async function handleAddLeave(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    setLeaveLoading(true)
    try {
      await addLeave({
        date: leaveDate,
        ...(leaveReason.trim() && { reason: leaveReason.trim() }),
      })
      setLeaveReason('')
      setSuccess('Leave day added.')
      await loadLeaves()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLeaveLoading(false)
    }
  }

  async function confirmRemoveLeave() {
    if (!removeTarget) return
    setLeaveLoading(true)
    try {
      await removeLeave(removeTarget.id ?? removeTarget._id)
      setRemoveTarget(null)
      await loadLeaves()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLeaveLoading(false)
    }
  }

  return (
    <main className="container">
      <PageHeader title="My schedule" subtitle="Set when patients can see your availability." />
      {error && <Alert type="error">{error}</Alert>}
      {success && <Alert type="success">{success}</Alert>}
      {loading ? (
        <div className="empty-state"><Spinner label="Loading schedule..." /></div>
      ) : (
        <div className="stack">
          <section className="card">
            <h2>Weekly hours</h2>
            {!schedule.isSaved && (
              <Alert type="info">Not published yet. Patients will see you after you save your schedule</Alert>
            )}
            {fieldErrors.length > 0 && (
              <Alert type="error">
                <ul>
                  {fieldErrors.map((issue, index) => (
                    <li key={`${issue.field}-${index}`}>
                      {issue.field && `${issue.field}: `}{issue.message}
                    </li>
                  ))}
                </ul>
              </Alert>
            )}
            <form onSubmit={handleSave}>
              <div className="grid-2">
                <div>
                  <label htmlFor="slot-length">Slot length</label>
                  <select
                    id="slot-length"
                    value={schedule.slotMinutes}
                    onChange={(event) => setSchedule({ ...schedule, slotMinutes: Number(event.target.value) })}
                  >
                    {SLOT_LENGTHS.map((minutes) => (
                      <option key={minutes} value={minutes}>{minutes} min</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="advance-days">Patients can book up to N days ahead</label>
                  <input
                    id="advance-days"
                    type="number"
                    min="1"
                    max="60"
                    value={schedule.maxAdvanceDays}
                    onChange={(event) => setSchedule({ ...schedule, maxAdvanceDays: Number(event.target.value) })}
                  />
                </div>
              </div>

              <div className="weekly-schedule">
                {DISPLAY_DAYS.map((day) => {
                  const rule = schedule.weekly.find((item) => item.dayOfWeek === day)
                  return (
                    <div className={`weekly-row ${rule.enabled ? '' : 'weekly-row-disabled'}`} key={day}>
                      <label className="day-toggle">
                        <input
                          type="checkbox"
                          checked={rule.enabled}
                          onChange={(event) => updateDay(day, {
                            enabled: event.target.checked,
                            ...(!event.target.checked && {
                              start: null,
                              end: null,
                              breakStart: null,
                              breakEnd: null,
                            }),
                            ...(event.target.checked && !rule.start && {
                              start: '09:00',
                              end: '17:00',
                            }),
                          })}
                        />
                        {DAY_NAMES[day]}
                      </label>
                      <div className="weekly-times">
                        <label>
                          Start
                          <input type="time" disabled={!rule.enabled} value={rule.start || ''} onChange={(event) => updateDay(day, { start: event.target.value || null })} />
                        </label>
                        <label>
                          End
                          <input type="time" disabled={!rule.enabled} value={rule.end || ''} onChange={(event) => updateDay(day, { end: event.target.value || null })} />
                        </label>
                        <label>
                          Break start
                          <input type="time" disabled={!rule.enabled} value={rule.breakStart || ''} onChange={(event) => updateDay(day, { breakStart: event.target.value || null })} />
                        </label>
                        <label>
                          Break end
                          <input type="time" disabled={!rule.enabled} value={rule.breakEnd || ''} onChange={(event) => updateDay(day, { breakEnd: event.target.value || null })} />
                        </label>
                        <button
                          className="btn btn-ghost btn-sm no-break-button"
                          type="button"
                          disabled={!rule.enabled || (!rule.breakStart && !rule.breakEnd)}
                          onClick={() => updateDay(day, { breakStart: null, breakEnd: null })}
                        >
                          No break
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
              <button className="btn btn-primary" type="submit" disabled={saving}>
                {saving ? <Spinner label="Saving schedule..." /> : 'Save schedule'}
              </button>
            </form>
          </section>

          <section className="card">
            <h2>Leave days</h2>
            <form className="row leave-form" onSubmit={handleAddLeave}>
              <label>
                Date
                <input type="date" min={clinicToday()} required value={leaveDate} onChange={(event) => setLeaveDate(event.target.value)} />
              </label>
              <label>
                Reason (optional)
                <input maxLength="100" value={leaveReason} onChange={(event) => setLeaveReason(event.target.value)} />
              </label>
              <button className="btn btn-primary" type="submit" disabled={leaveLoading}>
                {leaveLoading ? 'Adding...' : 'Add leave'}
              </button>
            </form>
            {leaves.length === 0 ? (
              <EmptyState title="No upcoming leave days" />
            ) : (
              <div className="stack">
                {leaves.map((leave) => (
                  <div className="leave-item row" key={leave.id ?? leave._id}>
                    <strong>{formatDateLong(leave.date)}</strong>
                    {leave.reason && <span className="muted">{leave.reason}</span>}
                    <span className="spacer" />
                    <button className="btn btn-secondary btn-sm" type="button" onClick={() => setRemoveTarget(leave)}>
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {schedule.isSaved && (
            <section className="card">
              <h2>Preview slots</h2>
              <label htmlFor="preview-date">Date</label>
              <input
                id="preview-date"
                type="date"
                min={clinicToday()}
                max={addDaysStr(clinicToday(), schedule.maxAdvanceDays)}
                value={previewDate}
                onChange={(event) => setPreviewDate(event.target.value)}
              />
              {previewLoading ? (
                <div className="empty-state"><Spinner label="Loading slots..." /></div>
              ) : preview?.message ? (
                <Alert type="info">{preview.message}</Alert>
              ) : preview?.slots?.length ? (
                <div className="slot-grid">
                  {preview.slots.map((slot) => (
                    <span className="slot-chip" key={slot.startTime}>
                      {formatTime12(slot.startTime)} - {formatTime12(slot.endTime)}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="muted">No slots available for this date.</p>
              )}
            </section>
          )}
        </div>
      )}
      <ConfirmDialog
        open={Boolean(removeTarget)}
        title="Remove leave day?"
        message={removeTarget ? `Remove leave on ${formatDateLong(removeTarget.date)}?` : ''}
        confirmText="Remove leave"
        danger
        loading={leaveLoading}
        onConfirm={confirmRemoveLeave}
        onCancel={() => setRemoveTarget(null)}
      />
    </main>
  )
}

export default MySchedule
