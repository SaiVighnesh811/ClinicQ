// Keeps patient waitlist requests behind small, reusable API helpers.
import api from './axios'

export function joinWaitlist(body) {
  return api.post('/waitlist', body)
}

export function myWaitlist() {
  return api.get('/waitlist/mine')
}

export function leaveWaitlist(id) {
  return api.delete(`/waitlist/${id}`)
}
