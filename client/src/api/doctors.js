// Provides client helpers for published doctor schedules and computed time slots.
import api from './axios'

export function listDoctors() {
  return api.get('/doctors')
}

export function getDoctor(id) {
  return api.get(`/doctors/${id}`)
}

export function getDoctorSlots(id, date) {
  return api.get(`/doctors/${id}/slots`, { params: { date } })
}
