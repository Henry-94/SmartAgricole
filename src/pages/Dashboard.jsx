import { useState, useEffect, useCallback } from 'react'
import { Row, Col } from 'react-bootstrap'
import SensorCard from '../components/SensorCard.jsx'
import Tank from '../components/Tank.jsx'
import ChartBars from '../components/ChartBars.jsx'
import ActivityFeed from '../components/ActivityFeed.jsx'
import api from '../services/api.js'
import { connectWebSocket, disconnectWebSocket } from '../services/mqtt.js'
import { ultrasonToPct, soilStatus, formatDate } from '../utils/sensorUtils.js'
import { useGlobalState } from '../context/GlobalStateContext.jsx'

const DEFAULT_SENSORS = { temp: 0, hum: 0, soil: 0, tank: 0, timestamp: null }

export default function Dashboard() {
  const { pumpA, pumpB, security, buzzer, sensors, updateFromWebSocket, modeA, modeB } = useGlobalState()

  const expectedOnA = sensors.soil < 35  // Default soilMin
  const expectedOnB = sensors.tank < 20  // Default tankMin
  const [soilHistory, setSoilHistory] = useState([])
  const [pirOn, setPirOn]           = useState(false)
  const [buzzerOn, setBuzzerOn]     = useState(false)
  const [activity, setActivity]     = useState([])
  const [loading, setLoading]       = useState(true)

  const loadLatest = useCallback(async () => {
    try {
      const res = await api.get('/api/sensors/latest')
      const d = res.data
      updateFromWebSocket(d)  // Met à jour les sensors globaux
      setSoilHistory(prev => [...prev, d.soil].slice(-12))
    } catch (_) {}
    finally { setLoading(false) }
  }, [updateFromWebSocket])

  const loadActions = useCallback(async () => {
    try {
      const [actRes, secRes] = await Promise.all([
        api.get('/api/history/actions?limit=4'),
        api.get('/api/history/security?limit=2'),
      ])
      const acts = (actRes.data || []).map(a => ({
        type: a.pump_a || a.pump_b ? 'success' : 'default',
        text: a.action || `Pompe A: ${a.pump_a ? 'ON' : 'OFF'} · Pompe B: ${a.pump_b ? 'ON' : 'OFF'} [${a.mode}]`,
        timestamp: a.timestamp,
      }))
      const secs = (secRes.data || []).map(s => ({
        type: 'danger',
        text: `${s.event_type} — ${s.description}`,
        timestamp: s.timestamp,
      }))
      setActivity([...acts, ...secs].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)).slice(0, 6))
    } catch (_) {}
  }, [])

  useEffect(() => {
    loadLatest()
    loadActions()

    const onMsg = (data) => {
      if (data.temp !== undefined) {
        setSoilHistory(prev => [...prev, data.soil].slice(-12))
        setActivity(prev => [{
          type: 'info',
          text: `Données reçues — T:${data.temp}°C Hum:${data.hum}% Sol:${data.soil}% Réservoir:${data.tank}%`,
          timestamp: new Date().toISOString(),
        }, ...prev].slice(0, 8))
      }
      if (data.type === 'PIR' || data.type === 'wire') {
        setActivity(prev => [{
          type: 'danger',
          text: (
            <>
              <img src="/icons/alert.svg" alt="Alert" style={{ width: 12, height: 12, marginRight: 4 }} />
              Alerte sécurité — {data.description || data.type}
            </>
          ),
          timestamp: new Date().toISOString(),
        }, ...prev].slice(0, 8))
      }
    }

    connectWebSocket(onMsg)
    return () => disconnectWebSocket(onMsg)
  }, [loadLatest, loadActions])

  const tankPct = sensors.tank
  const soil    = soilStatus(sensors.soil)
  const chartLabels = soilHistory.map((_, i) =>
    i === soilHistory.length - 1 ? 'Maint.' : `-${soilHistory.length - 1 - i}m`
  )

  // Cards statut (sans boutons toggle)
  const statusCards = [
    {
      icon: '/icons/pump_a.svg',
      label: 'Pompe A — Arrosage',
      sub: 'Irrigation principale',
      on: pumpA,
      mode: modeA,
      expectedOn: expectedOnA,
    },
    {
      icon: '/icons/pump_b.svg',
      label: 'Pompe B — Réservoir',
      sub: 'Alimentation eau',
      on: pumpB,
      mode: modeB,
      expectedOn: expectedOnB,
    },
    {
      icon: '/icons/pir.svg',
      label: 'PIR Sensor',
      sub: 'Surveillance périmètre',
      on: security,
    },
    {
      icon: '/icons/buzzer.svg',
      label: 'Buzzer / Alarme',
      sub: 'Sonnerie locale',
      on: buzzer,
    },
  ]

  if (loading) {
    return (
      <div className="page-fade" style={{ color: 'var(--text-dim)', padding: 40, textAlign: 'center' }}>
        <div style={{ fontSize: 32, marginBottom: 12 }}>🌿</div>
        Connexion au backend...
      </div>
    )
  }

  return (
    <div className="page-fade">
      {/* ── Capteurs ── */}
      <Row className="g-3 mb-3">
        <Col xs={6} xl={3}>
          <SensorCard
            label="Température" value={sensors.temp} unit="°C"
            pct={sensors.temp / 45 * 100}
            fillColor="linear-gradient(to right,#3b82f6,#60a5fa)"
            ghost="🌡️" sub="DHT22 · Normal"
          />
        </Col>
        <Col xs={6} xl={3}>
          <SensorCard
            label="Humidité Air" value={sensors.hum} unit="%"
            pct={sensors.hum}
            fillColor="linear-gradient(to right,var(--green),var(--green-lt))"
            ghost="💧" sub="DHT22 · Optimal"
          />
        </Col>
        <Col xs={6} xl={3}>
          <SensorCard
            label="Humidité Sol" value={sensors.soil} unit="%"
            pct={sensors.soil}
            fillColor="linear-gradient(to right,var(--warn),#f97316)"
            ghost="🌱" sub={soil.label} subColor={soil.color}
          />
        </Col>
        <Col xs={6} xl={3}>
          <SensorCard
            label="Signal ESP32" value="OK" unit=""
            pct={92}
            fillColor="linear-gradient(to right,var(--green),var(--green-xl))"
            ghost="📡" sub="MQTT · WebSocket actif"
          />
        </Col>
      </Row>

      {/* ── Chart + Réservoir ── */}
      <Row className="g-3 mb-3">
        <Col xs={12} xl={8}>
          <div className="sa-card h-100">
            <div className="sa-card-title">
              <img src="/icons/dashboard.svg" alt="Chart" style={{ width: 16, height: 16, marginRight: 8 }} />
              Évolution humidité sol (par minute)
            </div>
            <ChartBars
              data={soilHistory}
              color="linear-gradient(to top, var(--green-dk), var(--green-lt))"
              labels={chartLabels}
            />
          </div>
        </Col>
        <Col xs={12} xl={4}>
          <div className="sa-card h-100 d-flex flex-column align-items-center justify-content-center py-3 gap-2">
            <div className="sa-card-title">
              <img src="/icons/irrigation.svg" alt="Tank" style={{ width: 16, height: 16, marginRight: 8 }} />
              Réservoir d'eau
            </div>
            <Tank pct={tankPct} />
            <div style={{ fontSize: 10, color: 'var(--text-dim)', textAlign: 'center', marginTop: 6 }}>
              Seuil min : 20% · max : 90%<br />
              {sensors.timestamp && `Mis à jour : ${formatDate(sensors.timestamp)}`}
            </div>
          </div>
        </Col>
      </Row>

      {/* ── Statut Pompes + Sécurité (sans boutons switch) ── */}
      <Row className="g-3 mb-3">
        {statusCards.map(({ icon, label, sub, on, mode, expectedOn }, i) => (
          <Col key={i} xs={6} xl={3}>
            <div className="sa-card h-100">
              <div className="sa-card-title">{label}</div>
              <div className="pump-row mb-3">
                <div className={`pump-icon ${on ? 'on' : 'off'}`}>
                  <img src={icon} alt={label} style={{ width: 24, height: 24 }} />
                </div>
                <div>
                  <div style={{ fontFamily: 'var(--font-head)', fontSize: 13, fontWeight: 700, color: 'var(--text)' }}>
                    {label.split('—')[0].trim()}
                  </div>
                  <div style={{ fontSize: 10, color: 'var(--text-dim)' }}>{sub}</div>
                </div>
              </div>
              {/* Statut uniquement — pas de bouton switch */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className={`sa-badge ${mode && mode === 'auto' ? (expectedOn ? 'on' : 'off') : (on ? 'on' : 'off')}`}>
                  {mode ? `${mode.toUpperCase()} ` : ''}{mode && mode === 'auto' ? (expectedOn ? '● Actif' : '○ Inactif') : (on ? '● Actif' : '○ Inactif')}
                </span>
              </div>
            </div>
          </Col>
        ))}
      </Row>

      {/* ── Activité récente ── */}
      <div className="sa-card">
        <div className="sa-card-title">🕐 Activité récente</div>
        <ActivityFeed items={activity} />
      </div>
    </div>
  )
}
