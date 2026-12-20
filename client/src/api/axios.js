// Shares API settings and errors across pages; authentication will use this later.
import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  timeout: 10000,
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (err) => {
    const error = new Error(
      err.response?.data?.message || 'Network error. Please try again.',
    )
    error.status = err.response?.status
    error.details = err.response?.data?.errors
    return Promise.reject(error)
  },
)

export default api
