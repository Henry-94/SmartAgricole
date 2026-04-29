// Convertit la valeur ultrason (cm) en pourcentage de remplissage
// tank_max_cm = distance quand vide, tank_min_cm = distance quand plein
export function ultrasonToPct(cm, maxCm = 30, minCm = 2) {
  if (cm <= minCm) return 100
  if (cm >= maxCm) return 0
  return Math.round(((maxCm - cm) / (maxCm - minCm)) * 100)
}

// Retourne couleur selon le niveau du réservoir
export function tankColor(pct) {
  if (pct >= 60) return 'var(--green)'
  if (pct >= 30) return 'var(--warn)'
  return 'var(--danger)'
}

// Label + couleur statut humidité sol
export function soilStatus(pct, min = 35, max = 80) {
  if (pct < min) return { label: '⚠ Faible — arrosage actif', color: 'var(--danger)' }
  if (pct > max) return { label: '💧 Saturé',                  color: 'var(--info)'   }
  return           { label: '✓ Optimal',                       color: 'var(--green)'  }
}

// Formate une date ISO en "JJ/MM/AAAA HH:mm:ss"
export function formatDate(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  return d.toLocaleDateString('fr-FR') + ' ' + d.toLocaleTimeString('fr-FR')
}

// "Il y a X min/h/s"
export function timeAgo(iso) {
  if (!iso) return ''
  const diff = Math.floor((Date.now() - new Date(iso)) / 1000)
  if (diff < 60)   return `Il y a ${diff}s`
  if (diff < 3600) return `Il y a ${Math.floor(diff / 60)} min`
  return `Il y a ${Math.floor(diff / 3600)} h`
}
