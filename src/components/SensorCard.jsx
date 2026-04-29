export default function SensorCard({ label, value, unit, pct, fillColor, ghost, sub, subColor }) {
  return (
    <div className="sa-card position-relative overflow-hidden h-100">
      <div className="sa-card-title">{label}</div>
      <div className="sensor-value-big">
        {value}
        <span className="sensor-unit"> {unit}</span>
      </div>
      <div className="sensor-bar-bg" style={{ marginTop: 10, marginBottom: 6 }}>
        <div
          className="sensor-bar-fill"
          style={{ width: `${Math.min(Math.max(pct, 0), 100)}%`, background: fillColor }}
        />
      </div>
      <div className="sensor-sub">
        <span style={{ color: subColor || 'var(--text-dim)' }}>{sub}</span>
      </div>
      <div className="sensor-ghost">{ghost}</div>
    </div>
  )
}
