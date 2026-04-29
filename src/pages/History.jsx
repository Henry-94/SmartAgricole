import { useState, useEffect, useCallback } from 'react'
import api from '../services/api.js'
import { formatDate } from '../utils/sensorUtils.js'

const TABS = [
  { key: 'sensors',  label: '📊 Capteurs'   },
  { key: 'actions',  label: '💧 Irrigation' },
  { key: 'security', label: '🔒 Sécurité'   },
]

export default function History() {
  const [tab, setTab]           = useState('sensors')
  const [sensors, setSensors]   = useState([])
  const [actions, setActions]   = useState([])
  const [security, setSecurity] = useState([])
  const [loading, setLoading]   = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [msg, setMsg]           = useState('')

  const loadAll = useCallback(async () => {
    setLoading(true)
    try {
      const [sRes, aRes, secRes] = await Promise.all([
        api.get('/api/history/sensors?limit=50'),
        api.get('/api/history/actions?limit=50'),
        api.get('/api/history/security?limit=50'),
      ])
      setSensors(sRes.data   || [])
      setActions(aRes.data   || [])
      setSecurity(secRes.data || [])
    } catch (_) {}
    setLoading(false)
  }, [])

  useEffect(() => { loadAll() }, [loadAll])

  const showMsg = (text) => {
    setMsg(text)
    setTimeout(() => setMsg(''), 3500)
  }

  // Effacement réel en base de données (DELETE sur le backend)
  const clearAll = async () => {
    if (!window.confirm('Effacer TOUT l\'historique ? Cette action supprime définitivement les données en base.')) return
    setDeleting(true)
    try {
      // Appels DELETE vers le backend (endpoint à ajouter dans history.py)
      await Promise.all([
        api.delete('/api/history/sensors'),
        api.delete('/api/history/actions'),
        api.delete('/api/history/security'),
      ])
      setSensors([])
      setActions([])
      setSecurity([])
      showMsg('✓ Historique effacé de la base de données')
    } catch (err) {
      showMsg('✗ Erreur effacement — vérifiez le backend')
    }
    setDeleting(false)
  }

  const clearTab = async () => {
    const labels = { sensors: 'capteurs', actions: 'irrigation', security: 'sécurité' }
    if (!window.confirm(`Effacer l'historique ${labels[tab]} ? Cette action est irréversible.`)) return
    setDeleting(true)
    try {
      await api.delete(`/api/history/${tab}`)
      if (tab === 'sensors')  setSensors([])
      if (tab === 'actions')  setActions([])
      if (tab === 'security') setSecurity([])
      showMsg(`✓ Historique ${labels[tab]} supprimé de la base`)
    } catch {
      showMsg('✗ Erreur effacement — vérifiez le backend')
    }
    setDeleting(false)
  }

  return (
    <div className="page-fade">
      {/* Message feedback */}
      {msg && (
        <div style={{
          padding: '10px 16px',
          borderRadius: 9,
          marginBottom: 14,
          fontSize: 12,
          fontFamily: 'var(--font-head)',
          fontWeight: 600,
          background: msg.startsWith('✓') ? 'rgba(22,163,74,0.10)' : 'rgba(239,68,68,0.10)',
          color: msg.startsWith('✓') ? 'var(--green-dk)' : 'var(--danger)',
          border: `1px solid ${msg.startsWith('✓') ? 'rgba(22,163,74,0.25)' : 'rgba(239,68,68,0.25)'}`,
        }}>
          {msg}
        </div>
      )}

      {/* Barre actions */}
      <div className="d-flex align-items-center gap-2 mb-3 flex-wrap">
        {TABS.map(t => (
          <button
            key={t.key}
            className={`sa-btn sa-btn-sm ${tab === t.key ? 'sa-btn-primary' : 'sa-btn-outline'}`}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </button>
        ))}
        <button className="sa-btn sa-btn-outline sa-btn-sm" onClick={loadAll} style={{ marginLeft: 'auto' }} disabled={loading}>
          🔄 Actualiser
        </button>
        <button className="sa-btn sa-btn-danger sa-btn-sm" onClick={clearTab} disabled={deleting}>
          🗑 Effacer onglet
        </button>
        <button
          className="sa-btn sa-btn-sm"
          style={{ background: 'rgba(239,68,68,0.15)', color: 'var(--danger)', border: '1px solid rgba(239,68,68,0.30)', fontFamily: 'var(--font-head)', fontWeight: 700, fontSize: 11 }}
          onClick={clearAll}
          disabled={deleting}
        >
          {deleting ? '⏳ Suppression...' : '🗑 Effacer TOUT (BDD)'}
        </button>
      </div>

      {loading && (
        <div style={{ color: 'var(--text-dim)', textAlign: 'center', padding: 40 }}>Chargement...</div>
      )}

      {/* ── Capteurs ── */}
      {tab === 'sensors' && !loading && (
        <div className="sa-card">
          <div className="sa-card-title">📊 Historique données capteurs ({sensors.length} entrées)</div>
          <div style={{ overflowX: 'auto' }}>
            <table className="sa-table">
              <thead>
                <tr>
                  <th>Date / Heure</th>
                  <th>Temp °C</th>
                  <th>Hum. Air %</th>
                  <th>Hum. Sol %</th>
                  <th>Réservoir %</th>
                </tr>
              </thead>
              <tbody>
                {sensors.length === 0 ? (
                  <tr><td colSpan={5} style={{ color: 'var(--text-dim)', textAlign: 'center', padding: 20 }}>Aucune donnée</td></tr>
                ) : sensors.map((r, i) => (
                  <tr key={i}>
                    <td>{formatDate(r.timestamp)}</td>
                    <td style={{ color: 'var(--info)', fontWeight: 600 }}>{r.temp ?? '—'}</td>
                    <td style={{ color: 'var(--green)', fontWeight: 600 }}>{r.hum  ?? '—'}</td>
                    <td style={{ color: r.soil < 35 ? 'var(--danger)' : 'var(--green)', fontWeight: 600 }}>{r.soil ?? '—'}</td>
                    <td style={{ color: r.tank < 20 ? 'var(--danger)' : 'var(--green)', fontWeight: 600 }}>{r.tank ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Actions irrigation ── */}
      {tab === 'actions' && !loading && (
        <div className="sa-card">
          <div className="sa-card-title">💧 Historique actions irrigation ({actions.length} entrées)</div>
          <div style={{ overflowX: 'auto' }}>
            <table className="sa-table">
              <thead>
                <tr><th>Date / Heure</th><th>Action</th><th>Pompe A</th><th>Pompe B</th><th>Mode</th></tr>
              </thead>
              <tbody>
                {actions.length === 0 ? (
                  <tr><td colSpan={5} style={{ color: 'var(--text-dim)', textAlign: 'center', padding: 20 }}>Aucune action</td></tr>
                ) : actions.map((a, i) => (
                  <tr key={i}>
                    <td>{formatDate(a.timestamp)}</td>
                    <td>{a.action || '—'}</td>
                    <td><span className={`sa-badge ${a.pump_a ? 'on' : 'off'}`}>{a.pump_a ? 'ON' : 'OFF'}</span></td>
                    <td><span className={`sa-badge ${a.pump_b ? 'on' : 'off'}`}>{a.pump_b ? 'ON' : 'OFF'}</span></td>
                    <td><span className="sa-badge info">{a.mode || 'Auto'}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Sécurité ── */}
      {tab === 'security' && !loading && (
        <div className="sa-card">
          <div className="sa-card-title">🔒 Historique événements sécurité ({security.length} entrées)</div>
          <div style={{ overflowX: 'auto' }}>
            <table className="sa-table">
              <thead>
                <tr><th>Date / Heure</th><th>Type</th><th>Description</th><th>Email</th></tr>
              </thead>
              <tbody>
                {security.length === 0 ? (
                  <tr><td colSpan={4} style={{ color: 'var(--text-dim)', textAlign: 'center', padding: 20 }}>Aucun événement</td></tr>
                ) : security.map((s, i) => (
                  <tr key={i}>
                    <td>{formatDate(s.timestamp)}</td>
                    <td><span className="sa-badge info">{s.event_type}</span></td>
                    <td style={{ color: 'var(--text-dim)' }}>{s.description}</td>

                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
