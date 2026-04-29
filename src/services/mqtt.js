// Connexion WebSocket vers le backend FastAPI
// Le backend reçoit les données MQTT de l'ESP32 et les pousse via WebSocket

const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8000/api/ws/ws'

let socket    = null
let listeners = []
let reconnectTimer = null

export function connectWebSocket(onMessage) {
  // Ajouter le listener s'il n'est pas déjà présent
  if (onMessage && !listeners.includes(onMessage)) {
    listeners.push(onMessage)
  }

  // Déjà connecté → ne pas rouvrir
  if (socket && socket.readyState === WebSocket.OPEN) return

  socket = new WebSocket(WS_URL)

  socket.onopen = () => {
    console.log('✓ WebSocket connecté au backend SmartAgri')
    if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null }
  }

  socket.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data)
      listeners.forEach(fn => fn(data))
    } catch (e) {
      console.warn('WebSocket message non-JSON:', event.data)
    }
  }

  socket.onclose = () => {
    console.warn('⚠ WebSocket fermé. Reconnexion dans 5s...')
    reconnectTimer = setTimeout(() => connectWebSocket(null), 5000)
  }

  socket.onerror = (err) => {
    console.error('✗ Erreur WebSocket:', err)
    socket.close()
  }
}

export function disconnectWebSocket(onMessage) {
  if (onMessage) {
    listeners = listeners.filter(fn => fn !== onMessage)
  }
  if (listeners.length === 0 && socket) {
    socket.close()
    socket = null
  }
}

export function getSocketStatus() {
  if (!socket) return 'disconnected'
  switch (socket.readyState) {
    case WebSocket.CONNECTING: return 'connecting'
    case WebSocket.OPEN:       return 'connected'
    case WebSocket.CLOSING:    return 'closing'
    case WebSocket.CLOSED:     return 'disconnected'
    default:                   return 'disconnected'
  }
}
