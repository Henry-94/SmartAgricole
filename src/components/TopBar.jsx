import { useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { useGlobalState } from '../context/GlobalStateContext.jsx'

const PAGE_TITLES = {
  '/':           { icon: '/icons/dashboard.svg', title: 'Tableau de bord',  sub: 'Données capteurs en temps réel' },
  '/irrigation': { icon: '/icons/irrigation.svg', title: 'Irrigation',        sub: 'Gestion des pompes et du réservoir' },
  '/security':   { icon: '/icons/security.svg', title: 'Sécurité',          sub: 'Surveillance PIR, fil et alarme' },
  '/history':    { icon: '/icons/history.svg', title: 'Historique',         sub: 'Données capteurs et événements' },
  '/settings':   { icon: '/icons/settings.svg', title: 'Paramètres',         sub: 'Configuration de la plateforme' },
}

export default function TopBar() {
  const { pathname } = useLocation()
  const { user } = useAuth()
  const { alarmTriggered, stopAlarm } = useGlobalState()
  const page = PAGE_TITLES[pathname] || PAGE_TITLES['/']
  const now  = new Date().toLocaleDateString('fr-FR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })

  return (
    <div className="sa-topbar">
      <div>
        <h1 style={{ color: 'var(--text)' }}>
          <img src={page.icon} alt={page.title} style={{ width: 24, height: 24, marginRight: 8, verticalAlign: 'middle' }} />
          {page.title}
        </h1>
        <p style={{ color: 'var(--text-dim)' }}>
          {page.sub} · {now}
        </p>
      </div>

      <div className="sa-topbar-right">
        {/* Bouton arrêt alarme */}
        {alarmTriggered && (
          <button
            className="sa-btn sa-btn-danger sa-btn-sm me-2"
            onClick={stopAlarm}
            title="Arrêter l'alarme"
          >
            <img src="/icons/stop_alarm.svg" alt="Stop Alarm" style={{ width: 12, height: 12, marginRight: 4 }} />
            Arrêter alarme
          </button>
        )}

        {/* Bouton notifications */}
        <div className="sa-notif-btn" title="Notifications">
          <img src="/icons/notification.svg" alt="Notifications" style={{ width: 16, height: 16 }} />
          <div className="sa-notif-badge" />
        </div>

        {/* Avatar utilisateur */}
        <div
          className="sa-avatar"
          title={user}
          style={{
            background: 'linear-gradient(135deg, var(--green-dk), var(--green-lt))',
          }}
        >
          {user ? user[0].toUpperCase() : 'A'}
        </div>
      </div>
    </div>
  )
}
