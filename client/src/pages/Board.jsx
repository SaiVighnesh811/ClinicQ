// Displays only doctor names and appointment tokens for a public waiting-room screen.
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import PublicHeader from '../components/PublicHeader'
import EmptyState from '../components/ui/EmptyState'
import Spinner from '../components/ui/Spinner'
import { getBoard } from '../api/queue'
import { formatDateLong } from '../utils/date'

function Board() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [board, setBoard] = useState(null)
  const [updatedAt, setUpdatedAt] = useState('')
  const [reconnecting, setReconnecting] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    async function refresh() {
      try {
        const response = await getBoard()
        if (active) {
          setBoard(response.data.data)
          setUpdatedAt(response.data.data.updatedAt)
          setReconnecting(false)
        }
      } catch {
        if (active) setReconnecting(true)
      } finally {
        if (active) setLoading(false)
      }
    }

    refresh()
    const timer = window.setInterval(refresh, 5000)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [])

  const updatedTime = updatedAt
    ? new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(updatedAt))
    : ''
  const doctorFilter = searchParams.get('doctor') || ''
  const selectedDoctor = board?.doctors?.find(
    (doctor) => doctor.doctorId === doctorFilter,
  )
  const visibleDoctors = selectedDoctor ? [selectedDoctor] : board?.doctors || []

  function handleDoctorChange(event) {
    const doctorId = event.target.value
    setSearchParams((current) => {
      const next = new URLSearchParams(current)
      if (doctorId) {
        next.set('doctor', doctorId)
      } else {
        next.delete('doctor')
      }
      return next
    })
  }

  return (
    <>
      <PublicHeader />
      <main className="board-page">
        <header className="board-heading">
          <div>
            <p className="board-eyebrow">ClinicQ · Live queue</p>
            <h1>Now serving</h1>
            {board?.date && <p>{formatDateLong(board.date)}</p>}
          </div>
          <div className="board-update" aria-live="polite">
            {updatedTime && <span>Updated {updatedTime}</span>}
            {reconnecting && <span className="board-reconnecting">Reconnecting...</span>}
          </div>
        </header>
        {board?.doctors?.length > 0 && (
          <label className="board-doctor-filter">
            Doctor
            <select value={selectedDoctor ? doctorFilter : ''} onChange={handleDoctorChange}>
              <option value="">All doctors</option>
              {board.doctors.map((doctor) => (
                <option key={doctor.doctorId} value={doctor.doctorId}>{doctor.name}</option>
              ))}
            </select>
          </label>
        )}
        {loading && !board ? (
          <div className="board-loading"><Spinner label="Loading live board..." /></div>
        ) : !board && reconnecting ? (
          <div className="board-loading" aria-live="polite">Waiting for connection...</div>
        ) : !board?.doctors?.length ? (
          <EmptyState title="No appointments today" />
        ) : (
          <section className={`board-doctors ${selectedDoctor ? 'board-doctors-single' : ''}`}>
            {visibleDoctors.map((doctor) => (
              <article className="board-doctor-card" key={doctor.doctorId}>
                <header>
                  <div>
                    <h2>{doctor.name}</h2>
                    <p>{doctor.specialization || 'Doctor'}</p>
                  </div>
                  <span className="board-now-label">NOW SERVING</span>
                </header>
                {doctor.nowServing !== null ? (
                  <strong className="board-token">{doctor.nowServing}</strong>
                ) : (
                  <div className="board-no-serving">
                    <strong>No patient in consultation</strong>
                    {doctor.waiting.length > 0 && (
                      <span>Next up: #{doctor.waiting[0]}</span>
                    )}
                  </div>
                )}
                <div className="board-next">
                  <span>Next:</span>
                  {doctor.waiting.length
                    ? doctor.waiting.slice(0, 5).map((token) => <span className="board-token-chip" key={token}>#{token}</span>)
                    : <span className="board-no-next">No patients waiting</span>}
                </div>
                <footer className="board-counts">
                  <span>Upcoming <strong>{doctor.upcoming}</strong></span>
                  <span>Completed <strong>{doctor.completed}</strong></span>
                </footer>
              </article>
            ))}
          </section>
        )}
      </main>
    </>
  )
}

export default Board
