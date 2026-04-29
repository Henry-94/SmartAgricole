import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { getSocketStatus } from '../services/mqtt.js'
import { useState, useEffect } from 'react'

const NAV_ITEMS = [
  { path: '/',           icon: '/icons/dashboard.svg', label: 'Tableau de bord' },
  { path: '/irrigation', icon: '/icons/irrigation.svg', label: 'Irrigation'       },
  { path: '/security',   icon: '/icons/security.svg', label: 'Sécurité'         },
  { path: '/history',    icon: '/icons/history.svg', label: 'Historique'       },
  { path: '/settings',   icon: '/icons/settings.svg', label: 'Paramètres'       },
]

export default function Sidebar() {
  const { user, logout } = useAuth()
  const [wsStatus, setWsStatus] = useState('disconnected')

  useEffect(() => {
    // Vérifier le statut toutes les 3s
    setWsStatus(getSocketStatus())
    const id = setInterval(() => setWsStatus(getSocketStatus()), 3000)
    return () => clearInterval(id)
  }, [])

  const dotClass =
    wsStatus === 'connected'  ? 'green' :
    wsStatus === 'connecting' ? 'warn'  : 'red'

  const statusLabel =
    wsStatus === 'connected'  ? 'Connecté' :
    wsStatus === 'connecting' ? 'Connexion...' : 'Déconnecté'

  return (
    <aside className="sa-sidebar">
      {/* Logo */}
      <div className="sa-logo">
        <div className="sa-logo-icon">
          <img src="/logo.svg" alt="SmartAgri" />
        </div>
        <div className="sa-logo-text">
          Smart<span>Agri</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="sa-nav">
        {NAV_ITEMS.map(({ path, icon, label }) => (
          <NavLink
            key={path}
            to={path}
            end={path === '/'}
            className={({ isActive }) => `sa-nav-item${isActive ? ' active' : ''}`}
          >
            <img src={icon} alt="" className="nav-icon" />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Footer statuts */}
      <div className="sa-footer">
        {/* Statut ESP32 */}
        <div className="sa-status">
          <div className={`sa-dot ${dotClass}`} />
          <span>ESP32 — {statusLabel}</span>
        </div>
        {/* Statut Broker MQTT */}
        <div className="sa-status">
          <div className={`sa-dot ${dotClass}`} />
          <span>Broker MQTT</span>
        </div>

        {/* Utilisateur connecté + déconnexion */}
        <div style={{
          marginTop: 14,
          borderTop: '1px solid rgba(34,197,94,0.15)',
          paddingTop: 12,
        }}>
          <div style={{
            fontSize: 10,
            color: 'rgba(255,255,255,0.45)',
            marginBottom: 8,
            fontFamily: 'var(--font-head)',
          }}>
            Connecté :&nbsp;
            <span style={{ color: 'var(--green-xl)', fontWeight: 700 }}>{user}</span>
          </div>
          <button
            className="sa-btn sa-btn-sm"
            style={{
              width: '100%',
              justifyContent: 'center',
              background: 'rgba(34,197,94,0.10)',
              color: 'rgba(255,255,255,0.70)',
              border: '1px solid rgba(34,197,94,0.20)',
              fontFamily: 'var(--font-head)',
            }}
            onClick={logout}
          >
            ⏻ Déconnexion
          </button>
        </div>
      </div>
    </aside>
  )
}
