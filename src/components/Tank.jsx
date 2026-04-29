export default function Tank({ pct = 0 }) {
  const clamp = Math.min(100, Math.max(0, pct))
  const color =
    clamp < 20 ? 'var(--danger)' :
    clamp < 40 ? 'var(--warn)'   :
    'var(--green)'

  return (
    <div className="tank-wrap">
      <div className="tank-tip" style={{ background: color }} />
      <div className="tank-body">
        <div
          className="tank-fill"
          style={{
            height: `${clamp}%`,
            background: `linear-gradient(to top, ${color}, ${color}99)`,
          }}
        >
          {/* Pourcentage en noir, toujours visible */}
          {clamp > 15 && (
            <span className="tank-pct" style={{ color: '#000000' }}>
              {Math.round(clamp)}%
            </span>
          )}
        </div>
        {/* Si niveau très bas, afficher % au-dessus du fill */}
        {clamp <= 15 && (
          <span
            className="tank-pct"
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              color: '#000000',
              textShadow: '0 1px 3px rgba(0,0,0,0.4)',
            }}
          >
            {Math.round(clamp)}%
          </span>
        )}
      </div>
      <div style={{
        fontSize: 11,
        fontFamily: 'var(--font-head)',
        fontWeight: 700,
        color: '#000000',
      }}>
        {clamp < 20 ? '⚠ Niveau faible' : clamp > 80 ? '✓ Plein' : '~ Normal'}
      </div>
    </div>
  )
}
