import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { useEffect } from 'react'
import LoginForm from '../components/LoginForm.jsx'

export default function Login() {
  const navigate = useNavigate()
  const { token } = useAuth()

  useEffect(() => {
    if (token) navigate('/', { replace: true })
  }, [token, navigate])

  return (
    <div className="login-page">
      <div className="login-box">
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 32 }}>
          <div style={{
            width: 48, height: 48,
            background: 'linear-gradient(135deg, var(--green-dk), var(--green-lt))',
            borderRadius: 14,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 4px 16px rgba(22,163,74,0.30)',
          }}>
            <img src="/logo.svg" alt="SmartAgri" style={{ width: 28, height: 28 }} />
          </div>
          <div>
            <div style={{
              fontFamily: 'var(--font-head)', fontSize: 22, fontWeight: 800,
              letterSpacing: '-0.3px', color: 'var(--text)',
            }}>
              Smart<span style={{ color: 'var(--green-dk)' }}>Agri</span>
            </div>
            <div style={{ fontSize: 10, color: 'var(--text-dim)', fontFamily: 'var(--font-mono)', marginTop: 2 }}>
              Plateforme IoT Agriculture
            </div>
          </div>
        </div>

        <LoginForm onSuccess={() => navigate('/', { replace: true })} />
      </div>
    </div>
  )
}
