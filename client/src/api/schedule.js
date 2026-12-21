// Provides small client helpers for a doctor's schedule and leave endpoints.
import api from './axios'

export function getMySchedule() {
  return api.get('/schedules/me')
}

export function getMyDay(date) {
  return api.get('/schedules/me/day', { params: { date } })
}

export function saveMySchedule(body) {
  return api.put('/schedules/me', body)
}

export function listMyLeaves() {
  return api.get('/schedules/me/leaves')
}

export function addLeave(body) {
  return api.post('/schedules/me/leaves', body)
}

export function removeLeave(id) {
  return api.delete(`/schedules/me/leaves/${id}`)
}
