// Keeps appointment requests in one place so pages share the same API paths.
import api from './axios'

export function bookAppointment(body) {
  return api.post('/appointments', body)
}

export function myAppointments() {
  return api.get('/appointments/mine')
}

export function cancelAppointment(id, reason) {
  return api.patch(`/appointments/${id}/cancel`, { reason })
}

export function dayAppointments(doctorId, date) {
  return api.get('/appointments/day', { params: { doctorId, date } })
}

export function walkInBooking(body) {
  return api.post('/appointments/walk-in', body)
}
