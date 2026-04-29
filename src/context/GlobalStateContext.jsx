import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { connectWebSocket } from '../services/mqtt.js'

const GlobalStateContext = createContext()

export const useGlobalState = () => {
  const context = useContext(GlobalStateContext)
  if (!context) {
    throw new Error('useGlobalState must be used within GlobalStateProvider')
  }
  return context
}

export const GlobalStateProvider = ({ children }) => {
  // États globaux
  const [pumpA, setPumpA] = useState(false)
  const [pumpB, setPumpB] = useState(false)
  const [modeA, setModeA] = useState('auto')
  const [modeB, setModeB] = useState('auto')
  const [security, setSecurity] = useState(false)
  const [buzzer, setBuzzer] = useState(false)
  const [sensors, setSensors] = useState({ temp: 0, hum: 0, soil: 0, tank: 0, timestamp: null })
  const [alarmTriggered, setAlarmTriggered] = useState(false)

  // Charger depuis localStorage au montage
  useEffect(() => {
    const saved = localStorage.getItem('smartAgriState')
    if (saved) {
      try {
        const state = JSON.parse(saved)
        setPumpA(state.pumpA || false)
        setPumpB(state.pumpB || false)
        setModeA(state.modeA || 'auto')
        setModeB(state.modeB || 'auto')
        setSecurity(state.security || false)
        setBuzzer(state.buzzer || false)
        setSensors(state.sensors || { temp: 0, hum: 0, soil: 0, tank: 0, timestamp: null })
      } catch (e) {
        console.warn('Erreur chargement état localStorage:', e)
      }
    }
  }, [])

  // Sauvegarder dans localStorage à chaque changement
  useEffect(() => {
    const state = {
      pumpA, pumpB, modeA, modeB, security, buzzer, sensors
    }
    localStorage.setItem('smartAgriState', JSON.stringify(state))
  }, [pumpA, pumpB, modeA, modeB, security, buzzer, sensors])

  // Fonction pour mettre à jour depuis WebSocket
  const updateFromWebSocket = useCallback((data) => {
    if (data.pump_a !== undefined) setPumpA(data.pump_a)
    if (data.pump_b !== undefined) setPumpB(data.pump_b)
    if (data.mode_a !== undefined) setModeA(data.mode_a)
    if (data.mode_b !== undefined) setModeB(data.mode_b)
    if (data.security !== undefined) setSecurity(data.security)
    if (data.buzzer !== undefined) setBuzzer(data.buzzer)
    if (data.alarm !== undefined) setAlarmTriggered(data.alarm)

    if (data.temp !== undefined) setSensors(data)
    // Déclencher alarme pour événements sécurité
    if (data.type && ['PIR', 'wire', 'UNKNOWN'].includes(data.type)) {
      setAlarmTriggered(true)
    }
  }, [])

  // Connexion WebSocket globale
  useEffect(() => {
    connectWebSocket(updateFromWebSocket)
  }, [updateFromWebSocket])

  const stopAlarm = useCallback(() => setAlarmTriggered(false), [])

  const value = {
    pumpA, setPumpA,
    pumpB, setPumpB,
    modeA, setModeA,
    modeB, setModeB,
    security, setSecurity,
    buzzer, setBuzzer,
    sensors, setSensors,
    alarmTriggered, stopAlarm,
    updateFromWebSocket
  }

  return (
    <GlobalStateContext.Provider value={value}>
      {children}
    </GlobalStateContext.Provider>
  )
}