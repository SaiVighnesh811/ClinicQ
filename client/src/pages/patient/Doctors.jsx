// Helps patients find published doctors by name or specialization.
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Alert from '../../components/ui/Alert'
import Badge from '../../components/ui/Badge'
import EmptyState from '../../components/ui/EmptyState'
import PageHeader from '../../components/ui/PageHeader'
import Spinner from '../../components/ui/Spinner'
import { listDoctors } from '../../api/doctors'
import { DAY_NAMES } from '../../utils/date'

function Doctors() {
  const [doctors, setDoctors] = useState([])
  const [search, setSearch] = useState('')
  const [specialization, setSpecialization] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    listDoctors()
      .then((response) => {
        if (active) setDoctors(response.data.data.doctors)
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
  }, [])

  const specializations = useMemo(
    () => [...new Set(doctors.map((doctor) => doctor.specialization).filter(Boolean))].sort(),
    [doctors],
  )

  const filteredDoctors = doctors.filter((doctor) => {
    const matchesName = doctor.name.toLowerCase().includes(search.toLowerCase())
    const matchesSpecialization =
      !specialization || doctor.specialization === specialization
    return matchesName && matchesSpecialization
  })

  return (
    <main className="container">
      <PageHeader
        title="Find a doctor"
        subtitle="Browse doctors with a published schedule."
      />
      {error && <Alert type="error">{error}</Alert>}
      <div className="doctor-filters">
        <label>
          Search by name
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search doctors"
          />
        </label>
        <label>
          Specialization
          <select
            value={specialization}
            onChange={(event) => setSpecialization(event.target.value)}
          >
            <option value="">All specializations</option>
            {specializations.map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
        </label>
      </div>
      {loading ? (
        <div className="empty-state"><Spinner label="Loading doctors..." /></div>
      ) : doctors.length === 0 ? (
        <EmptyState title="No doctors available yet">
          Doctors will appear here after they publish their schedule.
        </EmptyState>
      ) : filteredDoctors.length === 0 ? (
        <EmptyState title="No matching doctors">
          Try a different name or specialization.
        </EmptyState>
      ) : (
        <section className="grid-3 doctor-grid" aria-label="Doctors">
          {filteredDoctors.map((doctor) => (
            <article className="card card-hover doctor-card" key={doctor.id}>
              <div className="doctor-card-heading">
                <span className="avatar doctor-avatar" aria-hidden="true">
                  {doctor.name?.trim().charAt(0).toUpperCase()}
                </span>
                <div>
                  <h2>{doctor.name}</h2>
                  <Badge variant="doctor">{doctor.specialization || 'Doctor'}</Badge>
                </div>
              </div>
              <p className="muted">
                Works: {doctor.workingDays.map((day) => DAY_NAMES[day].slice(0, 3)).join(', ')}
              </p>
              <p className="muted">{doctor.slotMinutes} min appointments</p>
              <Link className="btn btn-primary" to={`/doctors/${doctor.id}`}>
                View slots
              </Link>
            </article>
          ))}
        </section>
      )}
    </main>
  )
}

export default Doctors
