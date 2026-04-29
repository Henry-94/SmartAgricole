import { timeAgo } from '../utils/sensorUtils.js'

const COLOR_MAP = {
  success: 'var(--green)',
  info:    'var(--info)',
  warn:    'var(--warn)',
  danger:  'var(--danger)',
  default: 'var(--text-dim)',
}

export default function ActivityFeed({ items = [] }) {
  if (!items.length) {
    return (
      <div style={{
        fontSize: 12,
        color: 'var(--text-dim)',
        padding: '18px 0',
        textAlign: 'center',
        fontFamily: 'var(--font-mono)',
      }}>
        <span style={{ fontSize: 20 }}>🌿</span><br />
        Aucune activité récente.
      </div>
    )
  }

  return (
    <div>
      {items.map((item, i) => (
        <div key={i} className="act-item">
          {/* Point coloré */}
          <div
            className="act-dot"
            style={{ background: COLOR_MAP[item.type] || COLOR_MAP.default }}
          />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="act-text" style={{ color: 'var(--text)' }}>
              {item.text}
            </div>
            <div className="act-time">
              {item.timestamp
                ? timeAgo(item.timestamp) + ' — ' + new Date(item.timestamp).toLocaleTimeString('fr-FR')
                : item.time || ''}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
