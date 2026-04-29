import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useRef, useEffect } from 'react'
import { AuthProvider, useAuth } from './context/AuthContext.jsx'
import { GlobalStateProvider, useGlobalState } from './context/GlobalStateContext.jsx'
import Sidebar from './components/Sidebar.jsx'
import TopBar from './components/TopBar.jsx'
import Login from './pages/Login.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Irrigation from './pages/Irrigation.jsx'
import Security from './pages/Security.jsx'
import History from './pages/History.jsx'
import Settings from './pages/Settings.jsx'

// Route protégée — redirige vers /login si pas authentifié
function ProtectedRoute({ children }) {
  const { token } = useAuth()
  return token ? children : <Navigate to="/login" replace />
}

// Layout principal avec Sidebar + TopBar
function AppLayout({ children }) {
  const { alarmTriggered } = useGlobalState()
  const audioRef = useRef(null)

  useEffect(() => {
    if (alarmTriggered) {
      if (!audioRef.current) {
        const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000'
        const audio = new Audio(`${API_BASE}/music/alert.mp3`)
        audio.loop = true
        audio.volume = 0.8
        audioRef.current = audio
        audio.play().catch(err => console.warn('Lecture audio impossible:', err))
      }
    } else {
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current.currentTime = 0
        audioRef.current = null
      }
    }
  }, [alarmTriggered])

  return (
    <div className="app-wrapper">
      <Sidebar />
      <main className="sa-main">
        <TopBar />
        {children}
      </main>
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <GlobalStateProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <AppLayout><Dashboard /></AppLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/irrigation"
              element={
                <ProtectedRoute>
                  <AppLayout><Irrigation /></AppLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/security"
              element={
                <ProtectedRoute>
                  <AppLayout><Security /></AppLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/history"
              element={
                <ProtectedRoute>
                  <AppLayout><History /></AppLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedRoute>
                  <AppLayout><Settings /></AppLayout>
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </GlobalStateProvider>
    </AuthProvider>
  )
}
