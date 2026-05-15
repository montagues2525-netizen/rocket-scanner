'use client'
import { useEffect, useState, useMemo } from 'react'
import {
  ComposedChart, Line, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceLine, ReferenceArea, Customized
} from 'recharts'

const RANGES = ['1wk','1mo','3mo','6mo','1y']

// ── HARSI math (translated from Pine Script by JayRogers) ───────────────────

function wilderRSI(values, len) {
  const out = new Array(values.length).fill(null)
  if (values.length <= len) return out
  let gain = 0, loss = 0
  for (let i = 1; i <= len; i++) {
    const d = values[i] - values[i - 1]
    gain += Math.max(d, 0)
    loss += Math.max(-d, 0)
  }
  gain /= len; loss /= len
  out[len] = (loss === 0 ? 100 : 100 - 100 / (1 + gain / loss)) - 50
  for (let i = len + 1; i < values.length; i++) {
    const d = values[i] - values[i - 1]
    gain = (gain * (len - 1) + Math.max(d, 0)) / len
    loss = (loss * (len - 1) + Math.max(-d, 0)) / len
    out[i] = (loss === 0 ? 100 : 100 - 100 / (1 + gain / loss)) - 50
  }
  return out
}

function buildChartData(raw, harsiLen = 14, rsiLen = 7, smoothing = 1) {
  if (!raw?.length) return []
  const clRSI = wilderRSI(raw.map(d => d.close), harsiLen)
  const hiRSI = wilderRSI(raw.map(d => d.high),  harsiLen)
  const loRSI = wilderRSI(raw.map(d => d.low),   harsiLen)
  const rsi7  = wilderRSI(raw.map(d => (d.open + d.high + d.low + d.close) / 4), rsiLen)

  let prevHaO = null, prevHaC = null, prevSmR = null

  return raw.map((d, i) => {
    // Smoothed RSI line (ohlc4, len 7) — golden line
    let smRSI = null
    if (rsi7[i] != null) {
      smRSI = prevSmR == null ? rsi7[i] : (prevSmR + rsi7[i]) / 2
      prevSmR = smRSI
    }

    if (clRSI[i] == null) {
      return { ...d, smRSI, harsiO: null, harsiH: null, harsiL: null, harsiC: null }
    }

    const pCl = i > 0 && clRSI[i - 1] != null ? clRSI[i - 1] : clRSI[i]
    const hR  = Math.max(hiRSI[i], loRSI[i])
    const lR  = Math.min(hiRSI[i], loRSI[i])
    const haC = (pCl + hR + lR + clRSI[i]) / 4
    // smoothing=1 → haO = (prevHaO + prevHaC) / 2 (standard HA open)
    const haO = prevHaO == null
      ? (pCl + clRSI[i]) / 2
      : (prevHaO * smoothing + prevHaC) / (smoothing + 1)
    const haH = Math.max(hR, haO, haC)
    const haL = Math.min(lR, haO, haC)

    prevHaO = haO; prevHaC = haC
    return { ...d, smRSI, harsiO: haO, harsiH: haH, harsiL: haL, harsiC: haC }
  })
}

// ── Custom SVG layer: HARSI candles + RSI histogram ──────────────────────────

const HARSICandleLayer = ({ xAxisMap, yAxisMap, offset, chartItems }) => {
  const xAxis = xAxisMap?.[0]
  const yAxis = yAxisMap?.[0]
  if (!xAxis?.scale || !yAxis?.scale || !chartItems?.length) return null

  const xs = xAxis.scale
  const ys = yAxis.scale
  const bw = xAxis.bandSize || (offset?.width / Math.max(chartItems.length - 1, 1)) || 4
  const cw = Math.max(1.5, bw * 0.65)
  const y0 = ys(0)

  return (
    <g>
      {chartItems.map((d, i) => {
        let x = xs(d.date)
        if (x == null || isNaN(x)) return null
        // band scale: left edge → center; point scale: already center
        const cx = x + (xAxis.bandSize ? bw / 2 : 0)

        // RSI histogram bar
        const hist = d.smRSI != null ? (
          <rect
            key={`h${i}`}
            x={cx - cw * 0.3} y={Math.min(y0, ys(d.smRSI))}
            width={cw * 0.6} height={Math.max(1, Math.abs(y0 - ys(d.smRSI)))}
            fill="rgba(148,163,184,0.3)"
          />
        ) : null

        // HARSI candle
        if (d.harsiO == null) return hist ? <g key={i}>{hist}</g> : null
        const [yO, yH, yL, yC] = [d.harsiO, d.harsiH, d.harsiL, d.harsiC].map(ys)
        if ([yO, yH, yL, yC].some(v => v == null || isNaN(v))) return hist ? <g key={i}>{hist}</g> : null

        const up = d.harsiC >= d.harsiO
        const col = up ? '#26a69a' : '#ef5350'

        return (
          <g key={i}>
            {hist}
            <line x1={cx} y1={yH} x2={cx} y2={yL} stroke="#64748b" strokeWidth={1} />
            <rect
              x={cx - cw / 2} y={Math.min(yO, yC)}
              width={cw} height={Math.max(1, Math.abs(yO - yC))}
              fill={col} stroke={col}
            />
          </g>
        )
      })}
    </g>
  )
}

// ── Modal ────────────────────────────────────────────────────────────────────

export default function ChartModal({ ticker, onClose }) {
  const [range, setRange]   = useState('1mo')
  const [rawData, setRaw]   = useState([])
  const [loading, setLoad]  = useState(true)

  useEffect(() => {
    setLoad(true)
    fetch(`/api/chart?symbol=${ticker}&range=${range}`)
      .then(r => r.json())
      .then(j => { setRaw(j.data || []); setLoad(false) })
      .catch(() => setLoad(false))
  }, [ticker, range])

  const chartData = useMemo(() => buildChartData(rawData), [rawData])

  const closes    = rawData.map(d => d.close)
  const minClose  = closes.length ? Math.min(...closes) : 0
  const maxClose  = closes.length ? Math.max(...closes) : 0
  const firstClose = closes[0]
  const lastClose  = closes[closes.length - 1]
  const pct = firstClose ? (((lastClose - firstClose) / firstClose) * 100).toFixed(2) : 0
  const isUp = pct >= 0

  const tooltipStyle = {
    contentStyle: { background: '#0f172a', border: '1px solid #334155', borderRadius: 8, fontSize: 11 },
    labelStyle: { color: '#94a3b8' },
  }

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 100, padding: 16
    }} onClick={onClose}>
      <div style={{
        background: '#1e293b', borderRadius: 16, width: '100%',
        maxWidth: 560, padding: 20, border: '1px solid #334155'
      }} onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div>
            <span style={{ fontSize: 20, fontWeight: 800, color: '#f1f5f9' }}>{ticker}</span>
            <span style={{ marginLeft: 10, fontSize: 13, fontWeight: 700, color: isUp ? '#4ade80' : '#f87171' }}>
              {isUp ? '+' : ''}{pct}% ({range})
            </span>
          </div>
          <button onClick={onClose} style={{
            background: '#334155', border: 'none', color: '#94a3b8',
            borderRadius: 8, width: 32, height: 32, cursor: 'pointer', fontSize: 16
          }}>✕</button>
        </div>

        {/* Range selector */}
        <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
          {RANGES.map(r => (
            <button key={r} onClick={() => setRange(r)} style={{
              padding: '5px 12px', borderRadius: 8, border: 'none', cursor: 'pointer',
              fontSize: 12, fontWeight: 600,
              background: range === r ? '#7c3aed' : '#334155',
              color: range === r ? '#fff' : '#94a3b8'
            }}>{r}</button>
          ))}
        </div>

        {loading ? (
          <div style={{ height: 360, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b' }}>
            กำลังโหลด...
          </div>
        ) : (<>
          {/* ── Price chart ── */}
          <div style={{ height: 190 }}>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e3a5f" />
                <XAxis dataKey="date" tick={{ fontSize: 9, fill: '#64748b' }}
                  tickFormatter={v => v.slice(5)} interval="preserveStartEnd" />
                <YAxis domain={[minClose * 0.98, maxClose * 1.02]}
                  tick={{ fontSize: 9, fill: '#64748b' }} tickFormatter={v => v.toFixed(0)} width={42} />
                <Tooltip {...tooltipStyle} formatter={v => [`$${Number(v).toFixed(2)}`, 'Close']} />
                <ReferenceLine y={firstClose} stroke="#475569" strokeDasharray="4 4" />
                <Line type="monotone" dataKey="close" stroke={isUp ? '#4ade80' : '#f87171'}
                  dot={false} strokeWidth={2} isAnimationActive={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          {/* ── HARSI chart ── */}
          <div style={{ marginTop: 6 }}>
            <div style={{ fontSize: 10, color: '#475569', marginBottom: 2, paddingLeft: 2 }}>
              HARSI · 14 &nbsp;|&nbsp; RSI · 7 &nbsp;·&nbsp;
              <span style={{ color: '#26a69a' }}>▲ bullish</span> &nbsp;
              <span style={{ color: '#ef5350' }}>▼ bearish</span> &nbsp;
              <span style={{ color: '#fac832' }}>— RSI smooth</span>
            </div>
            <div style={{ height: 160 }}>
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartData} margin={{ top: 2, right: 4, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e3a5f" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 9, fill: '#64748b' }}
                    tickFormatter={v => v.slice(5)} interval="preserveStartEnd" />
                  <YAxis domain={[-42, 42]} ticks={[-30, -20, 0, 20, 30]}
                    tick={{ fontSize: 9, fill: '#64748b' }} width={28} />

                  {/* Background bands */}
                  <ReferenceArea y1={20} y2={30} fill="rgba(239,83,80,0.08)" />
                  <ReferenceArea y1={-20} y2={20} fill="rgba(59,130,246,0.06)" />
                  <ReferenceArea y1={-30} y2={-20} fill="rgba(38,166,154,0.08)" />

                  {/* Level lines */}
                  <ReferenceLine y={30}  stroke="rgba(255,255,255,0.12)" strokeDasharray="2 3" />
                  <ReferenceLine y={20}  stroke="rgba(255,255,255,0.18)" />
                  <ReferenceLine y={0}   stroke="#f97316" strokeDasharray="4 4" strokeWidth={1} />
                  <ReferenceLine y={-20} stroke="rgba(255,255,255,0.18)" />
                  <ReferenceLine y={-30} stroke="rgba(255,255,255,0.12)" strokeDasharray="2 3" />

                  {/* Dummy bar so ComposedChart sets up band scale for Customized layer */}
                  <Bar dataKey="smRSI" fill="transparent" stroke="transparent"
                    opacity={0} isAnimationActive={false} />

                  {/* HARSI candles + histogram (custom SVG) */}
                  <Customized component={HARSICandleLayer} chartItems={chartData} />

                  {/* RSI smooth golden line — on top */}
                  <Line type="monotone" dataKey="smRSI" stroke="#fac832"
                    dot={false} strokeWidth={1.5} isAnimationActive={false} />

                  <Tooltip {...tooltipStyle}
                    formatter={(v, name) => v != null ? [Number(v).toFixed(1), name === 'smRSI' ? 'RSI' : name] : ['-', name]} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>)}

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 12 }}>
          {[['High (range)', `$${maxClose.toFixed(2)}`], ['Low (range)', `$${minClose.toFixed(2)}`]].map(([label, val]) => (
            <div key={label} style={{ background: '#0f172a', borderRadius: 8, padding: '8px 12px' }}>
              <div style={{ fontSize: 10, color: '#64748b' }}>{label}</div>
              <div style={{ fontSize: 14, fontWeight: 700, color: '#e2e8f0', marginTop: 2 }}>{val}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
