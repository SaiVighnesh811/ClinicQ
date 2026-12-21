// Summarizes appointment volume, outcomes, sources, and active clinic staff.
import { useEffect, useMemo, useState } from 'react'
import Alert from '../../components/ui/Alert'
import EmptyState from '../../components/ui/EmptyState'
import PageHeader from '../../components/ui/PageHeader'
import Spinner from '../../components/ui/Spinner'
import { getAdminStats } from '../../api/queue'
import { formatDateLong } from '../../utils/date'

function Insights() {
  const [days, setDays] = useState(7)
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    getAdminStats(days)
      .then((response) => {
        if (active) setStats(response.data.data)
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
  }, [days])

  const maximum = useMemo(
    () => Math.max(0, ...(stats?.daily || []).map((item) => item.total)),
    [stats],
  )
  const sourceTotal = stats
    ? stats.sources.online + stats.sources.front_desk + stats.sources.waitlist
    : 0

  return (
    <main className="container">
      <PageHeader
        title="Insights"
        subtitle={stats ? `${formatDateLong(stats.range.start)} - ${formatDateLong(stats.range.end)}` : 'Appointment and clinic activity'}
        actions={(
          <label className="insights-range">
            Range
            <select value={days} onChange={(event) => setDays(Number(event.target.value))}>
              <option value={7}>7 days</option>
              <option value={14}>14 days</option>
              <option value={30}>30 days</option>
            </select>
          </label>
        )}
      />
      {error && <Alert type="error">{error}</Alert>}
      {loading ? (
        <div className="empty-state"><Spinner label="Loading insights..." /></div>
      ) : stats && (
        <div className="stack">
          <section className="insights-stat-grid">
            {[
              ['Total appointments', stats.summary.total],
              ['Completed', stats.summary.completed],
              ['Cancelled', stats.summary.cancelled],
              ['No-show', stats.summary.noShow],
              ['No-show rate', `${stats.summary.noShowRate}%`],
            ].map(([label, value]) => (
              <article className="card queue-stat-card" key={label}>
                <span>{label}</span>
                <strong>{value}</strong>
              </article>
            ))}
          </section>

          <section className="card">
            <h2>Daily appointments</h2>
            <div className="bar-chart" role="img" aria-label={`Appointment totals for the last ${days} days`}>
              {stats.daily.map((day) => {
                const height = maximum ? Math.max(day.total ? 4 : 0, (day.total / maximum) * 100) : 0
                return (
                  <div className="bar-chart-column" key={day.date}>
                    <div className="bar-chart-track">
                      <div
                        className="bar-chart-bar"
                        style={{ height: `${height}%` }}
                        title={`${day.date}: ${day.total} total, ${day.completed} completed, ${day.noShow} no-show, ${day.cancelled} cancelled`}
                      />
                    </div>
                    <span>{day.date.slice(5)}</span>
                  </div>
                )
              })}
            </div>
          </section>

          <section className="card">
            <h2>Doctors</h2>
            {stats.doctors.length === 0 ? <EmptyState title="No appointment activity" /> : (
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Name</th><th>Specialization</th><th>Total</th><th>Completed</th><th>No-show</th></tr></thead>
                  <tbody>
                    {stats.doctors.map((doctor) => (
                      <tr key={doctor.id ?? doctor._id}>
                        <td>{doctor.name}</td>
                        <td>{doctor.specialization || '—'}</td>
                        <td>{doctor.total}</td>
                        <td>{doctor.completed}</td>
                        <td>{doctor.noShow}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <div className="grid-2">
            <section className="card">
              <h2>Booking sources</h2>
              {[
                ['Online', stats.sources.online],
                ['Front desk', stats.sources.front_desk],
                ['Waitlist', stats.sources.waitlist],
              ].map(([label, value]) => (
                <div className="source-progress" key={label}>
                  <div className="row"><span>{label}</span><strong>{value}</strong></div>
                  <div className="progress-track" role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemax={sourceTotal || 1}>
                    <span style={{ width: `${sourceTotal ? (value / sourceTotal) * 100 : 0}%` }} />
                  </div>
                </div>
              ))}
            </section>
            <section className="card">
              <h2>Today's appointments</h2>
              <div className="today-count-grid">
                {[
                  ['Booked', stats.today.booked || 0],
                  ['Arrived', stats.today.arrived || 0],
                  ['In consultation', stats.today.in_consultation || 0],
                  ['Completed', stats.today.completed || 0],
                  ['No-show', stats.today.no_show || 0],
                  ['Cancelled', stats.today.cancelled || 0],
                ].map(([label, count]) => <p key={label}>{label}<strong>{count}</strong></p>)}
              </div>
            </section>
          </div>

          <section className="card users-summary">
            <h2>Clinic users</h2>
            <div className="today-count-grid">
              <p>Patients<strong>{stats.users.patients}</strong></p>
              <p>Active doctors<strong>{stats.users.doctors}</strong></p>
              <p>Active receptionists<strong>{stats.users.receptionists}</strong></p>
              <p>Active staff<strong>{stats.users.activeStaff}</strong></p>
            </div>
          </section>
        </div>
      )}
    </main>
  )
}

export default Insights
