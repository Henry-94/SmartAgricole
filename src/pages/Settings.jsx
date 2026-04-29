import { useState, useEffect } from 'react'
import { Row, Col } from 'react-bootstrap'
import ToggleSwitch from '../components/ToggleSwitch.jsx'
import api from '../services/api.js'
import { useAuth } from '../context/AuthContext.jsx'

export default function Settings() {
  const { user, logout } = useAuth()

  // WiFi ESP32
  const [ssid,    setSsid]    = useState('')
  const [wifiPass, setWifiPass] = useState('')
  const [wifiMsg, setWifiMsg] = useState('')
  const [wifiLoading, setWifiLoading] = useState(false)

  // Compte utilisateur (chargé depuis la BDD)
  const [username, setUsername] = useState('')
  const [newPass,  setNewPass]  = useState('')
  const [confirmPass, setConfirmPass] = useState('')
  const [accountMsg, setAccountMsg] = useState('')
  const [accountLoading, setAccountLoading] = useState(false)

  // Recherche utilisateur (admin)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [searchLoading, setSearchLoading] = useState(false)
  const [selectedUser, setSelectedUser] = useState(null)

  // Préférences
  const [autoAll,   setAutoAll]   = useState(true)
  const [buzzerSnd, setBuzzerSnd] = useState(true)

  // Charger profil utilisateur depuis la BDD au montage
  useEffect(() => {
    const loadProfile = async () => {
      try {
        const res = await api.get('/api/auth/profile')
        setUsername(res.data.username || user || '')
      } catch (_) {
        setUsername(user || '')
      }
    }
    loadProfile()
  }, [user])

  // ── Config WiFi + redémarrage ESP32 ──
  const sendWifi = async () => {
    if (!ssid) { setWifiMsg('⚠ SSID requis'); return }
    setWifiLoading(true)
    try {
      // 1. Envoyer la config WiFi
      await api.post('/api/irrigation/wifi', {
        ssid,
        password: wifiPass,
      })
      // 2. Envoyer commande de redémarrage pour appliquer le nouveau WiFi
      await api.post('/api/irrigation/command', { mode: 'restart' })
      setWifiMsg('✓ Config envoyée — ESP32 redémarre et se connecte au nouveau réseau')
    } catch {
      setWifiMsg('✗ Erreur envoi config WiFi')
    }
    setWifiLoading(false)
    setTimeout(() => setWifiMsg(''), 4000)
  }

  // ── Sauvegarde compte vers la BDD ──
  const saveAccount = async () => {
    if (newPass && newPass !== confirmPass) {
      setAccountMsg('✗ Les mots de passe ne correspondent pas')
      return
    }
    setAccountLoading(true)
    try {
      const payload = { username }
      if (newPass) payload.password = newPass
      await api.put('/api/auth/profile', payload)
      setAccountMsg('✓ Profil mis à jour en base de données')
      setNewPass('')
      setConfirmPass('')
    } catch (err) {
      const detail = err.response?.data?.detail || 'Erreur mise à jour'
      setAccountMsg(`✗ ${detail}`)
    }
    setAccountLoading(false)
    setTimeout(() => setAccountMsg(''), 4000)
  }

  // ── Recherche utilisateur ──
  const searchUser = async (q) => {
    setSearchQuery(q)
    if (!q.trim()) { setSearchResults([]); setSelectedUser(null); return }
    setSearchLoading(true)
    try {
      const res = await api.get(`/api/auth/users?search=${encodeURIComponent(q)}`)
      setSearchResults(res.data || [])
    } catch {
      setSearchResults([])
    }
    setSearchLoading(false)
  }

  const selectUser = (u) => {
    setSelectedUser(u)
    setUsername(u.username)
    setSearchResults([])
    setSearchQuery(u.username)
  }

  // ── Zone dangereuse ──
  const clearAllData = async () => {
    if (!window.confirm('Effacer TOUTES les données (capteurs, actions, sécurité) en base de données ? Irréversible.')) return
    try {
      await Promise.all([
        api.delete('/api/history/sensors'),
        api.delete('/api/history/actions'),
        api.delete('/api/history/security'),
      ])
      setAccountMsg('✓ Toutes les données effacées de la base')
    } catch {
      setAccountMsg('✗ Erreur effacement données')
    }
    setTimeout(() => setAccountMsg(''), 4000)
  }

  const resetEsp32 = async () => {
    if (!window.confirm('Réinitialiser (redémarrer) l\'ESP32 ?')) return
    try {
      await api.post('/api/irrigation/command', { mode: 'restart' })
      setAccountMsg('✓ Commande redémarrage envoyée à l\'ESP32')
    } catch {
      setAccountMsg('✗ Erreur commande redémarrage')
    }
    setTimeout(() => setAccountMsg(''), 3000)
  }

  const preferences = [
    { label: 'Mode automatique global', desc: 'Activer toutes les automatisations ESP32', state: autoAll, set: setAutoAll },
    { label: 'Son buzzer / alarme', desc: 'Alarme locale en cas d\'intrusion', state: buzzerSnd, set: setBuzzerSnd },
  ]

  return (
    <div className="page-fade">
      {/* Message global */}
      {accountMsg && (
        <div style={{
          padding: '10px 16px', borderRadius: 9, marginBottom: 14,
          fontSize: 12, fontFamily: 'var(--font-head)', fontWeight: 600,
          background: accountMsg.startsWith('✓') ? 'rgba(22,163,74,0.10)' : 'rgba(239,68,68,0.10)',
          color: accountMsg.startsWith('✓') ? 'var(--green-dk)' : 'var(--danger)',
          border: `1px solid ${accountMsg.startsWith('✓') ? 'rgba(22,163,74,0.25)' : 'rgba(239,68,68,0.25)'}`,
        }}>
          {accountMsg}
        </div>
      )}

      <Row className="g-3 mb-3">
        {/* Config WiFi ESP32 */}
        <Col xs={12} md={6}>
          <div className="sa-card h-100">
            <div className="sa-card-title">📡 Réseau ESP32 (WiFi)</div>
            <div className="mb-3">
              <label className="sa-label">Nom du réseau (SSID)</label>
              <input className="sa-input" value={ssid} onChange={e => setSsid(e.target.value)} placeholder="MonWifi_2.4G" />
            </div>
            <div className="mb-3">
              <label className="sa-label">Mot de passe WiFi</label>
              <input className="sa-input" type="password" value={wifiPass} onChange={e => setWifiPass(e.target.value)} placeholder="••••••••" />
            </div>
            <button className="sa-btn sa-btn-primary sa-btn-sm" onClick={sendWifi} disabled={wifiLoading}>
              {wifiLoading ? '⏳ Envoi...' : '📡 Mettre à jour & Redémarrer ESP32'}
            </button>
            {wifiMsg && (
              <div className="esp-resp" style={{ marginTop: 10 }}>
                <span style={{ color: wifiMsg.startsWith('✓') ? 'var(--green)' : 'var(--danger)' }}>
                  {wifiMsg}
                </span>
              </div>
            )}
            <div className="esp-resp mt-2" style={{ fontSize: 10 }}>
              ℹ L'ESP32 redémarre automatiquement après réception de la nouvelle config WiFi
            </div>
          </div>
        </Col>

        {/* Compte utilisateur */}
        <Col xs={12} md={6}>
          <div className="sa-card h-100">
            <div className="sa-card-title">👤 Compte utilisateur</div>

            {/* Barre de recherche utilisateur */}
            <div style={{ marginBottom: 14 }}>
              <label className="sa-label">🔍 Rechercher un utilisateur</label>
              <div className="search-bar">
                <span style={{ fontSize: 14 }}>🔍</span>
                <input
                  value={searchQuery}
                  onChange={e => searchUser(e.target.value)}
                  placeholder="Rechercher par nom..."
                />
                {searchLoading && <span style={{ fontSize: 10, color: 'var(--text-dim)' }}>...</span>}
              </div>
              {/* Résultats recherche */}
              {searchResults.length > 0 && (
                <div style={{
                  background: '#fff', border: '1px solid var(--border)', borderRadius: 9,
                  overflow: 'hidden', marginTop: -4, boxShadow: '0 4px 14px rgba(22,163,74,0.10)',
                }}>
                  {searchResults.map(u => (
                    <div
                      key={u.id}
                      onClick={() => selectUser(u)}
                      style={{
                        padding: '9px 14px', cursor: 'pointer', fontSize: 12,
                        fontFamily: 'var(--font-mono)', borderBottom: '1px solid var(--border)',
                        display: 'flex', justifyContent: 'space-between',
                        transition: 'background var(--tr)',
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(22,163,74,0.06)'}
                      onMouseLeave={e => e.currentTarget.style.background = ''}
                    >
                      <span style={{ fontWeight: 700, color: 'var(--text)' }}>{u.username}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mb-3">
              <label className="sa-label">Nom d'utilisateur</label>
              <input className="sa-input" value={username} onChange={e => setUsername(e.target.value)} />
            </div>
            <div className="mb-3">
              <label className="sa-label">Nouveau mot de passe</label>
              <input className="sa-input" type="password" value={newPass} onChange={e => setNewPass(e.target.value)} placeholder="••••••••" />
            </div>
            <div className="mb-3">
              <label className="sa-label">Confirmer mot de passe</label>
              <input className="sa-input" type="password" value={confirmPass} onChange={e => setConfirmPass(e.target.value)} placeholder="••••••••" />
            </div>
            <button className="sa-btn sa-btn-primary sa-btn-sm" onClick={saveAccount} disabled={accountLoading}>
              {accountLoading ? '⏳ Sauvegarde...' : '💾 Sauvegarder en base de données'}
            </button>
          </div>
        </Col>
      </Row>

      {/* Préférences (sans mode sombre) */}
      <div className="sa-card mb-3">
        <div className="sa-card-title">🎛 Préférences</div>
        {preferences.map(({ label, desc, state, set }) => (
          <div key={label} className="set-row">
            <div className="set-info">
              <h5>{label}</h5>
              <p>{desc}</p>
            </div>
            <ToggleSwitch checked={state} onChange={() => set(v => !v)} />
          </div>
        ))}
      </div>

      {/* Zone dangereuse */}
      <div className="sa-card" style={{ border: '1px solid rgba(239,68,68,.25)' }}>
        <div className="sa-card-title" style={{ color: 'var(--danger)' }}>⚠ Zone dangereuse</div>
        <p style={{ fontSize: 11, color: 'var(--text-dim)', marginBottom: 14 }}>
          Ces actions sont irréversibles et effacent directement les données en base de données PostgreSQL.
        </p>
        <div className="d-flex gap-2 flex-wrap">
          <button className="sa-btn sa-btn-danger sa-btn-sm" onClick={clearAllData}>
            🗑 Effacer toutes les données (BDD)
          </button>
          <button className="sa-btn sa-btn-danger sa-btn-sm" onClick={resetEsp32}>
            ⚙ Redémarrer ESP32
          </button>
          <button className="sa-btn sa-btn-danger sa-btn-sm" onClick={logout}>
            ⏻ Déconnexion forcée
          </button>
        </div>
      </div>
    </div>
  )
}
