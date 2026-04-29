import { useState, useEffect, useCallback } from 'react'
import { Row, Col } from 'react-bootstrap'
import ToggleSwitch from '../components/ToggleSwitch.jsx'
import api from '../services/api.js'
import { connectWebSocket, disconnectWebSocket } from '../services/mqtt.js'
import { formatDate } from '../utils/sensorUtils.js'
import { useGlobalState } from '../context/GlobalStateContext.jsx'

export default function Security() {
  const { security, setSecurity, buzzer, setBuzzer, updateFromWebSocket } = useGlobalState()
  const [pir,     setPir]     = useState(true)
  const [wire,    setWire]    = useState(true)
  const [alarm,   setAlarm]   = useState(false)
  const [alarmMsg, setAlarmMsg] = useState('')
  const [musicPlaying, setMusicPlaying] = useState(false)
  const [alarmAudio, setAlarmAudio] = useState(null)
  const [journal, setJournal] = useState([])
  const [espMsg,  setEspMsg]  = useState({
    pir:  'pir:ON — surveillance active',
    wire: 'wire:OK — intégrité vérifiée',
    buzz: 'buzzer:OFF',
  })

  const loadJournal = useCallback(async () => {
    try {
      const res = await api.get('/api/history/security?limit=10')
      setJournal(res.data || [])
    } catch (_) {}
  }, [])

  useEffect(() => {
    loadJournal()

    const onMsg = (data) => {
      updateFromWebSocket(data)
      if (data.type === 'PIR' || data.type === 'wire' || data.type === 'UNKNOWN') {
        setAlarm(true)
        setAlarmMsg(data.description || `Alerte ${data.type} détectée`)
        // Activer le buzzer ESP32 automatiquement
        sendCmd({ buzzer: true }, 'buzz', true)
        setEspMsg(prev => ({ ...prev, pir: `pir:ALERTE — ${data.description}` }))
        loadJournal()
      }
      // Gérer la musique d'alerte
      if (data.play_music !== undefined) {
        setMusicPlaying(data.play_music)
        if (data.play_music) {
          playAlarmMusic()
        }
      }
    }
    connectWebSocket(onMsg)
    return () => {
      disconnectWebSocket(onMsg)
      // Nettoyer l'audio à la fermeture
      if (alarmAudio) {
        alarmAudio.pause()
        alarmAudio.currentTime = 0
      }
    }
  }, [loadJournal, updateFromWebSocket])

  const sendCmd = async (cmd, key, val) => {
    try {
      await api.post('/api/security/command', cmd)
      const ts = new Date().toLocaleTimeString('fr-FR')
      if (key === 'pir')   { setPir(val); setSecurity(val); setEspMsg(prev => ({ ...prev, pir:  `pir:${val?'ON':'OFF'} — ${ts}` })) }
      if (key === 'wire')  { setWire(val); setEspMsg(prev => ({ ...prev, wire: `wire:${val?'ON':'OFF'} — ${ts}` })) }
      if (key === 'buzz')  { setBuzzer(val); setEspMsg(prev => ({ ...prev, buzz: `buzzer:${val?'ON':'OFF'} — ${ts}` })) }
    } catch (err) {
      console.error('Erreur commande sécurité:', err)
    }
  }

  // Arrêt complet alarme (buzzer ESP32 + musique + désactivation alarme)
  const stopAlarm = async () => {
    await sendCmd({ buzzer: false, alarm: false }, 'buzz', false)
    stopAlarmMusic()
    setAlarm(false)
    setAlarmMsg('')
  }

  // Fonctions musique alerte
  const playAlarmMusic = () => {
    try {
      const audio = new Audio('http://localhost:8000/music/alert.mp3')
      audio.loop = true
      audio.volume = 0.7  // Volume à 70%
      audio.play().then(() => {
        console.log('Musique d\'alerte démarrée')
        setMusicPlaying(true)
        setAlarmAudio(audio)
      }).catch(err => {
        console.error('Erreur lecture musique:', err)
        setMusicPlaying(false)
        setAlarmAudio(null)
      })
    } catch (err) {
      console.error('Erreur création audio:', err)
      setMusicPlaying(false)
      setAlarmAudio(null)
    }
  }

  const stopAlarmMusic = () => {
    if (alarmAudio) {
      alarmAudio.pause()
      alarmAudio.currentTime = 0
      setAlarmAudio(null)
    }
    setMusicPlaying(false)
    console.log('Musique d\'alerte arrêtée')
  }

  // Fonction pour activer/désactiver la sécurité globale
  const toggleSecurityGlobal = async () => {
    const newVal = !security
    try {
      await api.post('/api/security/command', { security: newVal })
      setSecurity(newVal)
      // Mettre à jour PIR et Fil avec le nouvel état
      setPir(newVal)
      setWire(newVal)
      const ts = new Date().toLocaleTimeString('fr-FR')
      setEspMsg(prev => ({
        ...prev,
        pir:  `pir:${newVal?'ON':'OFF'} — ${ts}`,
        wire: `wire:${newVal?'ON':'OFF'} — ${ts}`,
      }))
      console.log(`✓ Sécurité ${newVal ? 'activée' : 'désactivée'}`)
    } catch (err) {
      console.error('Erreur activation sécurité:', err)
    }
  }

  const controls = [
    {
      icon: '/icons/pir.svg', label: 'PIR Sensor', desc: 'Détection de mouvement — Périmètre',
      on: security && pir, key: 'pir',
      toggle: () => sendCmd({ security: !pir }, 'pir', !pir),
      esp: espMsg.pir,
    },
    {
      icon: '/icons/wire.svg', label: 'Fil de sécurité', desc: 'Détection intrusion — Clôture',
      on: security && wire, key: 'wire',
      toggle: () => sendCmd({ security: !wire }, 'wire', !wire),
      esp: espMsg.wire,
    },
    {
      icon: '/icons/buzzer.svg', label: 'Buzzer / Alarme',
      desc: buzzer ? '🔴 Buzzer déclenché' : 'Silence',
      on: buzzer, key: 'buzz',
      toggle: () => sendCmd({ buzzer: !buzzer }, 'buzz', !buzzer),
      esp: espMsg.buzz,
    },

  ]

  return (
    <div className="page-fade">
      {/* Alerte active */}
      {alarm && (
        <div className="sa-alert" style={{ flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
            <div style={{ fontSize: 28 }}>⚠️</div>
            <div style={{ flex: 1 }}>
              <h5>🚨 Alerte de sécurité détectée</h5>
              <p>{alarmMsg || 'PIR Sensor actif. Buzzer déclenché.'}</p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {/* Arrêt alarme complet */}
            <button className="sa-btn sa-btn-danger sa-btn-sm" onClick={stopAlarm}>
              <img src="/icons/stop.svg" alt="Stop" style={{ width: 12, height: 12, marginRight: 4 }} />
              Arrêter alarme & buzzer ESP32
            </button>
            {/* Arrêt musique uniquement */}
            {musicPlaying && (
              <button
                className="sa-btn sa-btn-sm"
                style={{ background: 'rgba(245,158,11,0.12)', color: 'var(--warn)', border: '1px solid rgba(245,158,11,0.25)' }}
                onClick={stopAlarmMusic}
              >
                <img src="/icons/stop_alarm.svg" alt="Stop Music" style={{ width: 12, height: 12, marginRight: 4 }} />
                Arrêter musique alerte
              </button>
            )}
          </div>
          {/* Indicateur musique */}
          {musicPlaying && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11, color: 'var(--warn)', fontFamily: 'var(--font-mono)' }}>
              <span style={{ animation: 'blink 0.8s infinite' }}>🎵</span>
              Musique d'alerte en cours de lecture (alarm.mp3)
            </div>
          )}
        </div>
      )}

      {/* Switch Global Sécurité */}
      <Row className="g-3 mb-3">
        <Col xs={12}>
          <div className="sa-card" style={{ border: security ? '2px solid var(--success)' : '1px solid var(--border)' }}>
            <div className="d-flex align-items-center justify-content-between">
              <div style={{ flex: 1 }}>
                <div className="sa-card-title" style={{ marginBottom: 8 }}>🔐 Sécurité Globale</div>
                <div style={{ fontSize: 12, color: 'var(--text-dim)', marginBottom: 12 }}>
                  {security ? '✓ Protection activée — PIR & Fil en surveillance' : '○ Protection désactivée — Pas de surveillance'}
                </div>
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                  <span className={`sa-badge ${security ? 'on' : 'off'}`}>
                    <img src={security ? '/icons/active.svg' : '/icons/inactive.svg'} alt={security ? 'Active' : 'Inactive'} style={{ width: 12, height: 12, marginRight: 4 }} />
                    {security ? 'SÉCURITÉ ACTIVE' : 'SÉCURITÉ INACTIVE'}
                  </span>
                  {security && (
                    <>
                      <span className="sa-badge on">
                        <img src="/icons/active.svg" alt="PIR" style={{ width: 12, height: 12, marginRight: 4 }} />
                        PIR: ACTIF
                      </span>
                      <span className="sa-badge on">
                        <img src="/icons/active.svg" alt="Fil" style={{ width: 12, height: 12, marginRight: 4 }} />
                        FIL: ACTIF
                      </span>
                    </>
                  )}
                </div>
              </div>
              <div style={{ marginLeft: 20 }}>
                <ToggleSwitch checked={security} onChange={toggleSecurityGlobal} />
              </div>
            </div>
          </div>
        </Col>
      </Row>

      {/* Contrôles individuels */}
      <Row className="g-3 mb-3">
        {controls.map(({ icon, label, desc, on, toggle, esp }) => (
          <Col key={label} xs={12} md={6}>
            <div className="sa-card h-100">
              <div className="sa-card-title">{label}</div>
              <div className="d-flex align-items-start justify-content-between mb-3">
                <div className="pump-row">
                  <div className={`pump-icon ${on ? 'on' : 'off'}`}>
                    <img src={icon} alt={label} style={{ width: 24, height: 24 }} />
                  </div>
                  <div>
                    <div style={{ fontFamily: 'var(--font-head)', fontSize: 14, fontWeight: 700, color: 'var(--text)' }}>
                      {label}
                    </div>
                    <div style={{ fontSize: 11, color: on && label === 'Buzzer / Alarme' ? 'var(--danger)' : 'var(--text-dim)' }}>
                      {desc}
                    </div>
                  </div>
                </div>
                <ToggleSwitch checked={on} onChange={toggle} />
              </div>
              <span className={`sa-badge ${on ? 'on' : 'off'}`}>
                <img src={on ? '/icons/active.svg' : '/icons/inactive.svg'} alt={on ? 'Active' : 'Inactive'} style={{ width: 12, height: 12, marginRight: 4 }} />
                {on ? 'ACTIF' : 'INACTIF'}
              </span>
              <div className="esp-resp">↩ ESP32 : <span>{esp}</span></div>
            </div>
          </Col>
        ))}
      </Row>

      {/* Journal */}
      <div className="sa-card">
        <div className="d-flex align-items-center justify-content-between mb-3">
          <div className="sa-card-title mb-0">
            <img src="/icons/actions.svg" alt="Journal" style={{ width: 16, height: 16, marginRight: 8 }} />
            Journal de sécurité
          </div>
          <button className="sa-btn sa-btn-outline sa-btn-sm" onClick={loadJournal}>
            <img src="/icons/refresh.svg" alt="Refresh" style={{ width: 12, height: 12, marginRight: 4 }} />
            Actualiser
          </button>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="sa-table">
            <thead>
              <tr><th>Date / Heure</th><th>Événement</th><th>Capteur</th><th>Email envoyé</th></tr>
            </thead>
            <tbody>
              {journal.length === 0 ? (
                <tr><td colSpan={4} style={{ color: 'var(--text-dim)', textAlign: 'center', padding: 20 }}>Aucun événement enregistré</td></tr>
              ) : journal.map((j, i) => (
                <tr key={i}>
                  <td>{formatDate(j.timestamp)}</td>
                  <td>{j.description || j.event_type}</td>
                  <td><span className="sa-badge info">{j.event_type}</span></td>
                  <td>
                    <span className={`sa-badge ${j.email_sent ? 'on' : 'off'}`}>
                      {j.email_sent ? (
                        <>
                          <img src="/icons/email.svg" alt="Email" style={{ width: 12, height: 12, marginRight: 4 }} />
                          Envoyé
                        </>
                      ) : 'Non'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
