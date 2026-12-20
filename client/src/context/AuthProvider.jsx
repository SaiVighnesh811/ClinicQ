// Loads the current session and provides authentication actions to the app.
import { useCallback, useEffect, useMemo, useState } from 'react'
import api from '../api/axios'
import { AuthContext } from './AuthContext'

function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    async function loadUser() {
      if (!localStorage.getItem('token')) {
        setLoading(false)
        return
      }

      try {
        const { data } = await api.get('/auth/me')
        if (active) {
          setUser(data.data.user)
        }
      } catch {
        localStorage.removeItem('token')
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    loadUser()
    return () => {
      active = false
    }
  }, [])

  const login = useCallback(async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password })
    localStorage.setItem('token', data.data.token)
    setUser(data.data.user)
    return data.data.user
  }, [])

  const register = useCallback(async (registrationData) => {
    const { data } = await api.post('/auth/register', registrationData)
    localStorage.setItem('token', data.data.token)
    setUser(data.data.user)
    return data.data.user
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('token')
    setUser(null)
  }, [])

  const changePassword = useCallback(async (currentPassword, newPassword) => {
    const { data } = await api.post('/auth/change-password', {
      currentPassword,
      newPassword,
    })
    localStorage.setItem('token', data.data.token)
    setUser(data.data.user)
    return data.data.user
  }, [])

  const value = useMemo(
    () => ({ user, loading, login, register, logout, changePassword }),
    [user, loading, login, register, logout, changePassword],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export default AuthProvider
