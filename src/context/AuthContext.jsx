import { createContext, useContext, useState, useEffect } from 'react'
import api from '../services/api.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('sa_token'))
  const [user,  setUser]  = useState(() => localStorage.getItem('sa_user'))
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState(null)

  // Injecte le token dans axios à chaque changement
  useEffect(() => {
    if (token) {
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`
    } else {
      delete api.defaults.headers.common['Authorization']
    }
  }, [token])

  const login = async (username, password) => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.post('/api/auth/login', { username, password })
      const { access_token } = res.data
      localStorage.setItem('sa_token', access_token)
      localStorage.setItem('sa_user', username)
      setToken(access_token)
      setUser(username)
      return true
    } catch (err) {
      setError(err.response?.data?.detail || 'Identifiants incorrects')
      return false
    } finally {
      setLoading(false)
    }
  }

  const register = async (username, password) => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.post('/api/auth/register', { username, password })
      const { access_token } = res.data
      localStorage.setItem('sa_token', access_token)
      localStorage.setItem('sa_user', username)
      setToken(access_token)
      setUser(username)
      return true
    } catch (err) {
      setError(err.response?.data?.detail || 'Erreur lors de l\'inscription')
      return false
    } finally {
      setLoading(false)
    }
  }

  const logout = () => {
    localStorage.removeItem('sa_token')
    localStorage.removeItem('sa_user')
    setToken(null)
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ token, user, loading, error, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
