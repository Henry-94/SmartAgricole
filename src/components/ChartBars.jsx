import React from 'react'

// Couleur selon valeur d'humidité sol
function zoneColor(val) {
  if (val < 30) return '#ef4444'   // Trop sec — danger
  if (val < 50) return '#f59e0b'   // Sec — warning
  if (val < 70) return '#16a34a'   // Optimal — vert
  return '#3b82f6'                 // Humide — bleu
}

export default function ChartBars({ data = [], labels = [] }) {
  if (!data.length) {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        height: 220,
        color: 'var(--text-dim)',
        fontSize: 13,
        gap: 8,
      }}>
        <span style={{ fontSize: 28 }}>📊</span>
        En attente de données...
      </div>
    )
  }

  const W = 600
  const H = 180
  const PAD_LEFT = 38
  const PAD_BOTTOM = 28
  const PAD_TOP = 20
  const PAD_RIGHT = 10

  const chartW = W - PAD_LEFT - PAD_RIGHT
  const chartH = H - PAD_BOTTOM - PAD_TOP

  const maxVal = 100
  const yLines = [0, 25, 50, 75, 100]

  // Coordonnées des points
  const pts = data.map((v, i) => ({
    x: PAD_LEFT + (i / Math.max(data.length - 1, 1)) * chartW,
    y: PAD_TOP + chartH - (v / maxVal) * chartH,
    v,
  }))

  // Path courbe
  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')
  const areaPath = pts.length > 1
    ? `${linePath} L ${pts[pts.length - 1].x} ${PAD_TOP + chartH} L ${pts[0].x} ${PAD_TOP + chartH} Z`
    : ''

  return (
    <div style={{ width: '100%' }}>
      {/* Légende zones */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 10, flexWrap: 'wrap' }}>
        {[
          { color: '#ef4444', label: 'Trop sec (<30%)' },
          { color: '#f59e0b', label: 'Sec (30–50%)' },
          { color: '#16a34a', label: 'Optimal (50–70%)' },
          { color: '#3b82f6', label: 'Humide (>70%)' },
        ].map(({ color, label }) => (
          <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 9, color: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }}>
            <div style={{ width: 10, height: 10, borderRadius: 2, background: color, flexShrink: 0 }} />
            {label}
          </div>
        ))}
      </div>

      <svg width="100%" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" style={{ overflow: 'visible' }}>
        <defs>
          <linearGradient id="areaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#16a34a" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#16a34a" stopOpacity="0.01" />
          </linearGradient>
          <clipPath id="chartClip">
            <rect x={PAD_LEFT} y={PAD_TOP} width={chartW} height={chartH} />
          </clipPath>
        </defs>

        {/* Lignes de grille horizontales avec étiquettes Y */}
        {yLines.map(yVal => {
          const cy = PAD_TOP + chartH - (yVal / maxVal) * chartH
          return (
            <g key={yVal}>
              <line
                x1={PAD_LEFT} y1={cy} x2={PAD_LEFT + chartW} y2={cy}
                stroke="rgba(22,163,74,0.12)" strokeWidth="1"
                strokeDasharray={yVal === 0 ? '0' : '3,3'}
              />
              <text x={PAD_LEFT - 5} y={cy + 4} textAnchor="end"
                fontSize="9" fontFamily="var(--font-mono)" fill="var(--text-dim)">
                {yVal}%
              </text>
            </g>
          )
        })}

        {/* Zones de couleur horizontales (fond) */}
        <g clipPath="url(#chartClip)">
          {/* Danger <30 */}
          <rect x={PAD_LEFT} y={PAD_TOP + chartH - 30/100*chartH} width={chartW} height={30/100*chartH}
            fill="rgba(239,68,68,0.04)" />
          {/* Warning 30-50 */}
          <rect x={PAD_LEFT} y={PAD_TOP + chartH - 50/100*chartH} width={chartW} height={20/100*chartH}
            fill="rgba(245,158,11,0.04)" />
          {/* Optimal 50-70 */}
          <rect x={PAD_LEFT} y={PAD_TOP + chartH - 70/100*chartH} width={chartW} height={20/100*chartH}
            fill="rgba(22,163,74,0.06)" />
          {/* Humide >70 */}
          <rect x={PAD_LEFT} y={PAD_TOP} width={chartW} height={30/100*chartH}
            fill="rgba(59,130,246,0.04)" />
        </g>

        {/* Aire sous la courbe */}
        {areaPath && (
          <path d={areaPath} fill="url(#areaGrad)" clipPath="url(#chartClip)" />
        )}

        {/* Courbe principale */}
        {pts.length > 1 && (
          <path
            d={linePath}
            fill="none"
            stroke="#16a34a"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            clipPath="url(#chartClip)"
          />
        )}

        {/* Lignes verticales de grille (séparateurs) */}
        {pts.map((p, i) => (
          <line key={i}
            x1={p.x} y1={PAD_TOP} x2={p.x} y2={PAD_TOP + chartH}
            stroke="rgba(22,163,74,0.06)" strokeWidth="1"
          />
        ))}

        {/* Points colorés selon zone */}
        {pts.map((p, i) => (
          <g key={i}>
            <circle cx={p.x} cy={p.y} r="5"
              fill="#fff" stroke={zoneColor(p.v)} strokeWidth="2"
            />
            {/* Valeur au-dessus du point (dernier et min/max) */}
            {(i === pts.length - 1 || p.v === Math.max(...data) || p.v === Math.min(...data)) && (
              <text x={p.x} y={p.y - 9} textAnchor="middle"
                fontSize="9" fontFamily="var(--font-head)" fontWeight="700"
                fill={zoneColor(p.v)}>
                {Math.round(p.v)}%
              </text>
            )}
          </g>
        ))}

        {/* Labels X (temps) */}
        {labels.map((lbl, i) => {
          if (!pts[i]) return null
          // Afficher seulement premier, dernier et quelques intermédiaires
          const show = i === 0 || i === pts.length - 1 || i % Math.max(1, Math.floor(pts.length / 4)) === 0
          if (!show) return null
          return (
            <text key={i}
              x={pts[i].x} y={PAD_TOP + chartH + 18}
              textAnchor="middle" fontSize="9"
              fontFamily="var(--font-mono)" fill="var(--text-dim)">
              {lbl}
            </text>
          )
        })}

        {/* Axe X */}
        <line x1={PAD_LEFT} y1={PAD_TOP + chartH} x2={PAD_LEFT + chartW} y2={PAD_TOP + chartH}
          stroke="rgba(22,163,74,0.20)" strokeWidth="1.5" />
        {/* Axe Y */}
        <line x1={PAD_LEFT} y1={PAD_TOP} x2={PAD_LEFT} y2={PAD_TOP + chartH}
          stroke="rgba(22,163,74,0.20)" strokeWidth="1.5" />
      </svg>

      {/* Info dernière valeur */}
      {data.length > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
          <div style={{
            width: 10, height: 10, borderRadius: '50%',
            background: zoneColor(data[data.length - 1]),
          }} />
          <span style={{ fontSize: 11, fontFamily: 'var(--font-head)', fontWeight: 700, color: 'var(--text)' }}>
            Valeur actuelle : {Math.round(data[data.length - 1])}%
          </span>
          <span style={{ fontSize: 10, color: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }}>
            — {data[data.length - 1] < 30 ? 'Sol très sec, irrigation requise' :
               data[data.length - 1] < 50 ? 'Sol sec, irrigation recommandée' :
               data[data.length - 1] < 70 ? 'Humidité optimale' :
               'Sol très humide'}
          </span>
        </div>
      )}
    </div>
  )
}
