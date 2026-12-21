// Groups live queue and admin reporting calls behind reusable API helpers.
import api from './axios'

export function updateAppointmentStatus(id, status) {
  return api.patch(`/appointments/${id}/status`, { status })
}

export function doctorToday() {
  return api.get('/appointments/doctor/today')
}

export function getBoard() {
  return api.get('/queue/board')
}

export function getAdminStats(days) {
  return api.get('/admin/stats', { params: { days } })
}
