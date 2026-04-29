import { useState } from 'react'
import { useAuth } from '../context/AuthContext.jsx'

export default function LoginForm({ onSuccess }) {
  const { login, register, loading, error } = useAuth()
  const [mode, setMode]         = useState('login')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [localMsg, setLocalMsg] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLocalMsg('')
    if (mode === 'login') {
      const ok = await login(username, password)
      if (ok) onSuccess?.()
    } else if (mode === 'register') {
      const ok = await register(username, password)
      if (ok) onSuccess?.()
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      {/* Titre */}
      <h2 style={{
        fontFamily: 'var(--font-head)', fontSize: 26, fontWeight: 800,
        marginBottom: 6, color: 'var(--text)',
      }}>
        {mode === 'login' ? 'Connexion'
          : mode === 'register' ? 'Créer un compte'
          : 'Mot de passe oublié'}
      </h2>
      <p style={{ color: 'var(--text-dim)', fontSize: 12, marginBottom: 28 }}>
        {mode === 'login' ? 'Accédez à votre plateforme IoT agricole'
          : mode === 'register' ? 'Nouveau compte SmartAgri'
          : 'Réinitialisation de votre mot de passe'}
      </p>

      {/* Username */}
      <div style={{ marginBottom: 16 }}>
        <label className="sa-label">Nom d'utilisateur</label>
        <input
          className="sa-input"
          type="text"
          placeholder="admin"
          value={username}
          onChange={e => setUsername(e.target.value)}
          required
          autoFocus
        />
      </div>





      {/* Mot de passe */}
      {mode !== 'forgot' && (
        <div style={{ marginBottom: 24 }}>
          <label className="sa-label">Mot de passe</label>
          <input
            className="sa-input"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
          />
        </div>
      )}

      {/* Erreur / message */}
      {(error || localMsg) && (
        <div style={{
          background: error
            ? 'rgba(239,68,68,0.08)'
            : 'rgba(22,163,74,0.08)',
          border: `1px solid ${error ? 'rgba(239,68,68,0.25)' : 'rgba(22,163,74,0.25)'}`,
          borderRadius: 9, padding: '10px 14px', fontSize: 12,
          color: error ? 'var(--danger)' : 'var(--green-dk)',
          marginBottom: 16,
          fontFamily: 'var(--font-head)',
        }}>
          {error || localMsg}
        </div>
      )}

      {/* Bouton submit */}
      <button
        type="submit"
        className="sa-btn sa-btn-primary"
        style={{ width: '100%', justifyContent: 'center', padding: '13px', fontSize: 13 }}
        disabled={loading}
      >
        {loading ? '⏳ Chargement...' : mode === 'login' ? 'Se connecter' : 'Créer le compte'}
      </button>

      {/* Liens navigation */}
      <div style={{ marginTop: 20, textAlign: 'center', fontSize: 12, color: 'var(--text-dim)' }}>
        {mode === 'login' ? (
          <span
            style={{ color: 'var(--green-dk)', cursor: 'pointer', fontWeight: 600 }}
            onClick={() => setMode('register')}
          >Créer un compte</span>
        ) : (
          <span
            style={{ color: 'var(--green-dk)', cursor: 'pointer', fontWeight: 600 }}
            onClick={() => setMode('login')}
          >← Retour à la connexion</span>
        )}
      </div>
    </form>
  )
}
