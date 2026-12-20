// Groups staff and report API calls so pages share the same endpoints.
import api from './axios'

export function listStaff(params) {
  return api.get('/staff', { params })
}

export function createStaff(body) {
  return api.post('/staff', body)
}

export function deactivateStaff(id) {
  return api.patch(`/staff/${id}/deactivate`)
}

export function reactivateStaff(id) {
  return api.patch(`/staff/${id}/reactivate`)
}

export function resetStaffPassword(id) {
  return api.post(`/staff/${id}/reset-password`)
}

export function listReceptionists() {
  return api.get('/staff/receptionists')
}

export function createFlag(body) {
  return api.post('/flags', body)
}

export function myFlags() {
  return api.get('/flags/mine')
}

export function listFlags(status) {
  return api.get('/flags', { params: { status } })
}

export function resolveFlag(id, body) {
  return api.patch(`/flags/${id}/resolve`, body)
}
