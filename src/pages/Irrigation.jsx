import { useState, useEffect, useCallback } from 'react'
import { Row, Col } from 'react-bootstrap'
import api from '../services/api.js'
import { connectWebSocket, disconnectWebSocket } from '../services/mqtt.js'

const ICONS = {
  loading: '/icons/loading.svg',
  play: '/icons/play.svg',
  stop: '/icons/stop.svg',
  plant: '/icons/plant.svg',
  warning: '/icons/warning.svg',
  check: '/icons/check.svg',
  dotOn: '/icons/dotOn.svg',
  dotOff: '/icons/dotOff.svg',
  error: '/icons/error.svg',
  pumpA: '/icons/pumpA.svg',
  pumpB: '/icons/pumpB.svg',
  chart: '/icons/chart.svg',
  save: '/icons/save.svg',
  list: '/icons/list.svg',
  arrow: '/icons/arrow.svg',
}

export default function Irrigation() {

  // ── Capteurs live ────────────────────────────────────────────
  const [soil, setSoil] = useState(0)
  const [tank, setTank] = useState(0)

  // ── Mode automatique global ──────────────────────────────────
  // true  = automatisation activée (ESP32 gère les pompes selon capteurs)
  // false = automatisation désactivée
  const [autoActif, setAutoActif] = useState(true)

  // ── État des pompes ──────────────────────────────────────────
  const [statePumpA, setStatePumpA] = useState(false)
  const [statePumpB, setStatePumpB] = useState(false)

  // ── Seuils ───────────────────────────────────────────────────
  const [soilMin, setSoilMin] = useState(35)
  const [soilMax, setSoilMax] = useState(80)
  const [tankMin, setTankMin] = useState(20)
  const [tankMax, setTankMax] = useState(90)

  // ── Messages retour ESP32 ────────────────────────────────────
  const [msgAuto,  setMsgAuto]  = useState('Mode AUTO actif par défaut')
  const [msgPumpA, setMsgPumpA] = useState('En attente...')
  const [msgPumpB, setMsgPumpB] = useState('En attente...')

  // ── États de chargement ──────────────────────────────────────
  const [actions,  setActions]  = useState([])
  const [saving,   setSaving]   = useState(false)
  const [loadAuto, setLoadAuto] = useState(false)
  const [loadA,    setLoadA]    = useState(false)
  const [loadB,    setLoadB]    = useState(false)

  // ── Chargement initial ───────────────────────────────────────
  const loadData = useCallback(async () => {
    try {
      const [sRes, aRes] = await Promise.all([
        api.get('/api/sensors/latest'),
        api.get('/api/history/actions?limit=8'),
      ])
      setSoil(sRes.data.soil ?? 0)
      setTank(sRes.data.tank ?? 0)
      setActions(aRes.data || [])
    } catch (_) {}
  }, [])

  useEffect(() => {
    loadData()
    const onMsg = (data) => {
      if (data.soil   !== undefined) setSoil(data.soil)
      if (data.tank   !== undefined) setTank(data.tank)
      if (data.pump_a !== undefined) setStatePumpA(data.pump_a)
      if (data.pump_b !== undefined) setStatePumpB(data.pump_b)
      if (data.auto   !== undefined) setAutoActif(data.auto)
    }
    connectWebSocket(onMsg)
    return () => disconnectWebSocket(onMsg)
  }, [loadData])

  const reloadActions = async () => {
    try {
      const r = await api.get('/api/history/actions?limit=8')
      setActions(r.data || [])
    } catch (_) {}
  }

  // ================================================================
  //   BOUTON MODE AUTOMATIQUE
  //   Envoie { "auto": true  } → ESP32 active  l'automatisation
  //   Envoie { "auto": false } → ESP32 désactive l'automatisation
  //   Les commandes manuelles fonctionnent TOUJOURS
  // ================================================================
  const toggleAuto = async () => {
    const newAuto = !autoActif
    setLoadAuto(true)
    const ts = new Date().toLocaleTimeString('fr-FR')
    try {
      await api.post('/api/irrigation/command', { auto: newAuto })
      setAutoActif(newAuto)
      setMsgAuto(newAuto
        ? `✓ Automatisation activée — ${ts}`
        : `✓ Automatisation désactivée — ${ts}`)
      await reloadActions()
    } catch {
      setMsgAuto(`✗ Erreur envoi — ${ts}`)
    }
    setLoadAuto(false)
  }

  // ================================================================
  //   COMMANDE POMPE A  — toujours disponible
  //   Envoie { "pump_a": true  } → Pompe A ON
  //   Envoie { "pump_a": false } → Pompe A OFF
  // ================================================================
  const cmdPumpA = async (on) => {
    setLoadA(true)
    const ts = new Date().toLocaleTimeString('fr-FR')
    try {
      await api.post('/api/irrigation/command', { pump_a: on })
      setStatePumpA(on)
      setMsgPumpA(`pump_a ${on ? 'ON' : 'OFF'} envoyé — ${ts}`)
      await reloadActions()
    } catch {
      setMsgPumpA(`✗ Erreur Pompe A — ${ts}`)
    }
    setLoadA(false)
  }

  // ================================================================
  //   COMMANDE POMPE B  — toujours disponible
  //   Envoie { "pump_b": true  } → Pompe B ON
  //   Envoie { "pump_b": false } → Pompe B OFF
  // ================================================================
  const cmdPumpB = async (on) => {
    setLoadB(true)
    const ts = new Date().toLocaleTimeString('fr-FR')
    try {
      await api.post('/api/irrigation/command', { pump_b: on })
      setStatePumpB(on)
      setMsgPumpB(`pump_b ${on ? 'ON' : 'OFF'} envoyé — ${ts}`)
      await reloadActions()
    } catch {
      setMsgPumpB(`✗ Erreur Pompe B — ${ts}`)
    }
    setLoadB(false)
  }

  const saveThresholds = async () => {
    setSaving(true)
    try {
      await api.post('/api/irrigation/command', {
        mode: 'thresholds',
        soil_min: soilMin, soil_max: soilMax,
        tank_min: tankMin, tank_max: tankMax,
      })
    } catch (_) {}
    setSaving(false)
  }

  return (
    <div className="page-fade">

      {/* ── CAPTEURS LIVE ─────────────────────────────────── */}
      <Row className="g-3 mb-3">
        <Col xs={4}>
          <div className="sa-card text-center">
            <div className="sa-card-title" ><img src={ICONS.plant} alt="" /> Humidité Sol</div>
            <div className="sensor-value-big"
              style={{ color: soil < soilMin ? 'var(--danger)' : 'var(--green)' }}>
              {soil}<span className="sensor-unit">%</span>
            </div>
            <span className={`sa-badge mt-2 ${soil < soilMin ? 'off' : 'on'}`} ><img src={soil < soilMin ? ICONS.warning : ICONS.check} alt="" /> {soil < soilMin ? 'Sous seuil' : 'Normal'}</span>
          </div>
        </Col>
        <Col xs={4}>
          <div className="sa-card text-center">
            <div className="sa-card-title">Niveau Réservoir</div>
            <div className="sensor-value-big"
              style={{ color: tank < tankMin ? 'var(--danger)' : 'var(--green)' }}>
              {tank}<span className="sensor-unit">%</span>
            </div>
            <span className={`sa-badge mt-2 ${tank < tankMin ? 'off' : 'on'}`} ><img src={tank < tankMin ? ICONS.warning : ICONS.check} alt="" /> {tank < tankMin ? 'Niveau faible' : 'Normal'}</span>
          </div>
        </Col>
        <Col xs={4}>
          <div className="sa-card text-center">
            <div className="sa-card-title">Statut</div>
            <div style={{ fontFamily: 'var(--font-head)', fontSize: 13, fontWeight: 700, color: 'var(--green)', margin: '8px 0' }}>
              Opérationnel
            </div>
            <span className="sa-badge on" ><img src={ICONS.dotOn} alt="" /> MQTT OK</span>
          </div>
        </Col>
      </Row>

      {/* ── DEUX CARDS PRINCIPALES ────────────────────────── */}
      <Row className="g-3 mb-3">

        {/* ═══════════════════════════════════════════════════
            CARD 1 — MODE AUTOMATIQUE
            Un seul bouton : Activer / Désactiver l'auto
            Commande envoyée : { "auto": true/false }
        ═══════════════════════════════════════════════════ */}
        <Col xs={12} md={6}>
          <div className="sa-card h-100" style={{ display: 'flex', flexDirection: 'column' }}>

            <div className="sa-card-title">Mode Automatique</div>

            {/* Description */}
            <div style={{ fontSize: 11, color: 'var(--text-dim)', fontFamily: 'var(--font-mono)', marginBottom: 18, lineHeight: 1.7 }}>
              Quand activé, l'ESP32 contrôle les deux pompes
              automatiquement selon les valeurs des capteurs.
            </div>

            {/* Règles appliquées */}
            <div style={{
              background: 'rgba(22,163,74,0.05)',
              border: '1px solid rgba(22,163,74,0.14)',
              borderRadius: 10, padding: '12px 14px', marginBottom: 20,
              fontSize: 11, fontFamily: 'var(--font-mono)',
              color: 'var(--text-dim)', lineHeight: 2,
            }}>
              <div>
                <span style={{ color: 'var(--green-dk)', fontWeight: 700 }}>Pompe A</span>
                {' '}— Sol &lt; {soilMin}% →{' '}
                <span style={{ color: soil < soilMin ? 'var(--green)' : 'var(--text-dim)', fontWeight: 600 }} ><img src={soil < soilMin ? ICONS.dotOn : ICONS.dotOff} alt="" /> {soil < soilMin ? 'ON' : 'OFF'}</span>
              </div>
              <div>
                <span style={{ color: 'var(--green-dk)', fontWeight: 700 }}>Pompe B</span>
                {' '}— Réservoir &lt; {tankMin}% →{' '}
                <span style={{ color: tank < tankMin ? 'var(--green)' : 'var(--text-dim)', fontWeight: 600 }} ><img src={tank < tankMin ? ICONS.dotOn : ICONS.dotOff} alt="" /> {tank < tankMin ? 'ON' : 'OFF'}</span>
              </div>
            </div>

            {/* Indicateur statut */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
              <span style={{
                width: 12, height: 12, borderRadius: '50%', flexShrink: 0,
                background: autoActif ? 'var(--green)' : '#9ca3af',
                boxShadow: autoActif ? '0 0 8px rgba(22,163,74,0.55)' : 'none',
              }} />
              <span style={{
                fontFamily: 'var(--font-head)', fontSize: 14, fontWeight: 700,
                color: autoActif ? 'var(--green-dk)' : 'var(--text-dim)',
              }}>
                {autoActif ? 'Automatisation ACTIVE' : 'Automatisation INACTIVE'}
              </span>
            </div>

            {/* Bouton principal */}
            <button
              onClick={toggleAuto}
              disabled={loadAuto}
              style={{
                   width: '100%',
                   padding: '14px 0',
                   borderRadius: 10,
                   cursor: loadAuto ? 'wait' : 'pointer',
                   fontFamily: 'var(--font-head)',
                   fontWeight: 800,
                    fontSize: 14,
                    transition: 'all 0.2s',
                    background: autoActif
                    ? 'rgba(239,68,68,0.09)'
                    : 'linear-gradient(135deg, #15803d, #16a34a)',
                     color: autoActif ? 'var(--danger)' : '#fff',
                     border: autoActif ? '1px solid rgba(239,68,68,0.22)' : 'none', 
                     boxShadow: autoActif ? 'none' : '0 4px 14px rgba(22,163,74,0.30)',
                     marginBottom: 0,
                    }}
            >
              {loadAuto
                ? 'Envoi en cours...'
                : autoActif
                  ? 'Désactiver l\'automatisation'
                  : 'Activer l\'automatisation'}
            </button>

            {/* Réponse ESP32 */}
            <div className="esp-resp" ><img src={ICONS.arrow} alt="" /> ESP32 : <span>{msgAuto}</span></div>

          </div>
        </Col>

        {/* ═══════════════════════════════════════════════════
            CARD 2 — COMMANDE MANUELLE
            Boutons Démarrer / Arrêter pour chaque pompe
            Toujours disponibles (mode auto ou non)
            Chaque bouton envoie { pump_a/pump_b: true/false }
        ═══════════════════════════════════════════════════ */}
        <Col xs={12} md={6}>
          <div className="sa-card h-100" style={{ display: 'flex', flexDirection: 'column' }}>

            <div className="sa-card-title">Commande Manuelle</div>

            {/* Description */}
            <div style={{ fontSize: 11, color: 'var(--text-dim)', fontFamily: 'var(--font-mono)', marginBottom: 18, lineHeight: 1.7 }}>
              Les boutons envoient la commande directement à l'ESP32.
              Toujours disponibles, même si l'automatisation est active.
            </div>

            {/* ── Pompe A ─────────────────────────────────── */}
            <div style={{
              background: 'rgba(22,163,74,0.04)',
              border: '1px solid rgba(22,163,74,0.13)',
              borderRadius: 10, padding: '14px 16px', marginBottom: 12,
            }}>
              {/* Titre + statut */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div className={`pump-icon ${statePumpA ? 'on' : 'off'}`}
                    style={{ width: 36, height: 36, fontSize: 17, borderRadius: 9 }}
                    ><img src={ICONS.pumpA} alt="" style={{ width: 24, height: 24 }} /></div>
                  <div>
                    <div style={{ fontFamily: 'var(--font-head)', fontSize: 13, fontWeight: 700, color: 'var(--text)' }}>
                      Pompe A — Arrosage
                    </div>
                    <div style={{ fontSize: 10, color: 'var(--text-dim)' }}>
                      Sol : {soil}% &nbsp;·&nbsp; seuil min : {soilMin}%
                    </div>
                  </div>
                </div>
                <span className={`sa-badge ${statePumpA ? 'on' : 'off'}`} ><img src={statePumpA ? ICONS.dotOn : ICONS.dotOff} alt="" /> {statePumpA ? 'ACTIVE' : 'INACTIVE'}</span>
              </div>

              {/* Boutons Pompe A */}
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  className="sa-btn sa-btn-primary sa-btn-sm"
                  style={{ flex: 1, justifyContent: 'center' }}
                  onClick={() => cmdPumpA(true)}
                  disabled={loadA}
                >
                  <img src={loadA ? ICONS.loading : ICONS.play} alt="" />&nbsp;Démarrer
                </button>
                <button
                  className="sa-btn sa-btn-danger sa-btn-sm"
                  style={{ flex: 1, justifyContent: 'center' }}
                  onClick={() => cmdPumpA(false)}
                  disabled={loadA}
                >
                  <img src={loadA ? ICONS.loading : ICONS.stop} alt="" />&nbsp;Arrêter
                </button>
              </div>

              {/* Message Pompe A */}
              <div style={{ marginTop: 8, fontSize: 10, color: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }} ><img src={ICONS.arrow} alt="" /> {msgPumpA}</div>
            </div>

            {/* ── Pompe B ─────────────────────────────────── */}
            <div style={{
              background: 'rgba(22,163,74,0.04)',
              border: '1px solid rgba(22,163,74,0.13)',
              borderRadius: 10, padding: '14px 16px',
            }}>
              {/* Titre + statut */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div className={`pump-icon ${statePumpB ? 'on' : 'off'}`}
                    style={{ width: 36, height: 36, fontSize: 17, borderRadius: 9 }}
                    ><img src={ICONS.pumpB} alt="" style={{ width: 24, height: 24 }} /></div>
                  <div>
                    <div style={{ fontFamily: 'var(--font-head)', fontSize: 13, fontWeight: 700, color: 'var(--text)' }}>
                      Pompe B — Réservoir
                    </div>
                    <div style={{ fontSize: 10, color: 'var(--text-dim)' }}>
                      Réservoir : {tank}% &nbsp;·&nbsp; seuil min : {tankMin}%
                    </div>
                  </div>
                </div>
                <span className={`sa-badge ${statePumpB ? 'on' : 'off'}`} ><img src={statePumpB ? ICONS.dotOn : ICONS.dotOff} alt="" /> {statePumpB ? 'ACTIVE' : 'INACTIVE'}</span>
              </div>

              {/* Boutons Pompe B */}
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  className="sa-btn sa-btn-primary sa-btn-sm"
                  style={{ flex: 1, justifyContent: 'center' }}
                  onClick={() => cmdPumpB(true)}
                  disabled={loadB}
                >
                  <img src={loadB ? ICONS.loading : ICONS.play} alt="" />&nbsp;Démarrer
                </button>
                <button
                  className="sa-btn sa-btn-danger sa-btn-sm"
                  style={{ flex: 1, justifyContent: 'center' }}
                  onClick={() => cmdPumpB(false)}
                  disabled={loadB}
                >
                  <img src={loadB ? ICONS.loading : ICONS.stop} alt="" />&nbsp;Arrêter
                </button>
              </div>

              {/* Message Pompe B */}
              <div style={{ marginTop: 8, fontSize: 10, color: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }} ><img src={ICONS.arrow} alt="" /> {msgPumpB}</div>
            </div>

          </div>
        </Col>

      </Row>

      {/* ── SEUILS ────────────────────────────────────────── */}
      <div className="sa-card mb-3">
        <div className="sa-card-title" ><img src={ICONS.chart} alt="" /> Configuration des seuils automatiques</div>
        <div style={{ fontSize: 11, color: 'var(--text-dim)', marginBottom: 14, fontFamily: 'var(--font-mono)' }}>
          Envoyés à l'ESP32 et utilisés par l'automatisation.
        </div>
        <Row className="g-3">
          {[
            { label: 'Sol min — Pompe A ON si <',        val: soilMin, set: setSoilMin, id: 's1', color: 'var(--danger)' },
            { label: 'Sol max — Pompe A OFF si ≥',       val: soilMax, set: setSoilMax, id: 's2', color: 'var(--green)'  },
            { label: 'Réservoir min — Pompe B ON si <',  val: tankMin, set: setTankMin, id: 's3', color: 'var(--danger)' },
            { label: 'Réservoir max — Pompe B OFF si ≥', val: tankMax, set: setTankMax, id: 's4', color: 'var(--green)'  },
          ].map(({ label, val, set, id, color }) => (
            <Col key={id} xs={12} md={6}>
              <div className="d-flex justify-content-between mb-1" style={{ fontSize: 11 }}>
                <span style={{ color: 'var(--text-dim)', fontFamily: 'var(--font-head)' }}>{label}</span>
                <span style={{ color, fontWeight: 700, fontFamily: 'var(--font-head)' }}>{val}%</span>
              </div>
              <input type="range" className="sa-range" min={0} max={100} value={val}
                onChange={e => set(Number(e.target.value))} />
            </Col>
          ))}
        </Row>
        <button className="sa-btn sa-btn-primary sa-btn-sm mt-3"
          onClick={saveThresholds} disabled={saving}>
          {saving ? (
            <>
              <span dangerouslySetInnerHTML={{__html: ICONS.loading}} />&nbsp;Enregistrement...
            </>
          ) : (
            <>
              <span dangerouslySetInnerHTML={{__html: ICONS.save}} />&nbsp;Enregistrer les seuils → ESP32
            </>
          )}
        </button>
      </div>

      {/* ── ACTIONS RÉCENTES ──────────────────────────────── */}
      <div className="sa-card">
        <div className="sa-card-title" ><img src={ICONS.list} alt="" /> Actions récentes</div>
        <div style={{ overflowX: 'auto' }}>
          <table className="sa-table">
            <thead>
              <tr>
                <th>Heure</th><th>Action</th><th>Pompe A</th><th>Pompe B</th><th>Mode</th>
              </tr>
            </thead>
            <tbody>
              {actions.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ color: 'var(--text-dim)', textAlign: 'center', padding: 20 }}>
                    Aucune action enregistrée
                  </td>
                </tr>
              ) : actions.map((a, i) => (
                <tr key={i}>
                  <td>{a.timestamp ? new Date(a.timestamp).toLocaleTimeString('fr-FR') : '—'}</td>
                  <td>{a.action || '—'}</td>
                  <td><span className={`sa-badge ${a.pump_a ? 'on' : 'off'}`} ><img src={a.pump_a ? ICONS.dotOn : ICONS.dotOff} alt="" /> {a.pump_a ? 'ON' : 'OFF'}</span></td>
                  <td><span className={`sa-badge ${a.pump_b ? 'on' : 'off'}`} ><img src={a.pump_b ? ICONS.dotOn : ICONS.dotOff} alt="" /> {a.pump_b ? 'ON' : 'OFF'}</span></td>
                  <td><span className="sa-badge info">{a.mode || 'auto'}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  )
}
