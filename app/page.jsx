'use client'
// app/page.jsx
import { useState, useEffect, useCallback } from 'react'
import ChartModal from './components/ChartModal'
import PortfolioPanel from './components/PortfolioPanel'
import AlertPanel from './components/AlertPanel'
import { getWatchlist, saveWatchlist, formatMarketCap } from './lib/storage'

const TABS = ['สแกนเนอร์', 'พอร์ต', 'Alert']
const CATEGORIES = ['ทั้งหมด','Semiconductor','Data Center','Software','Defence','Space','Pharma','Energy','Finance','Dividend']
const FILTERS = [
  { label: 'ต่ำกว่าแนวรับ', fn: s => s.price < s.support },
  { label: 'ทะลุแนวต้าน', fn: s => s.resistance && s.price > s.resistance },
  { label: 'RSI > 70', fn: s => s.rsi >= 70 },
  { label: 'RSI < 30', fn: s => s.rsi <= 30 },
]

const CATEGORY_TICKERS = {
  'ทั้งหมด': null,
  'Semiconductor': ['NVDA','TSM','AVGO','MU','AMD','ASML','INTC','LRCX','QCOM','TXN','MRVL','ON','KLAC','AMAT','SWKS'],
  'Data Center': ['NVDA','AVGO','ANET','SMCI','VRT','DELL'],
  'Software': ['MSFT','ORCL','CRM','NOW','ADBE','INTU','TEAM'],
  'Defence': ['LMT','RTX','NOC','BA','GD'],
  'Space': ['SPCE','RKLB','ASTS','LUNR','PL'],
  'Pharma': ['LLY','NVO','PFE','MRNA','ABBV','JNJ'],
  'Energy': ['XOM','CVX','NEE','FSLR','ENPH'],
  'Finance': ['JPM','GS','MS','BRK-B','V','MA'],
  'Dividend': ['O','SCHD','VYM','T','MO'],
}

const getRSIColor = (rsi) => {
  if (!rsi) return '#64748b'
  if (rsi >= 70) return '#f87171'
  if (rsi <= 30) return '#4ade80'
  return '#e2e8f0'
}

const TickerIcon = ({ ticker }) => {
  const colors = {
    NVDA:'#76b900',TSM:'#0066cc',AVGO:'#cc0000',MU:'#0066ff',AMD:'#ed1c24',
    ASML:'#003087',INTC:'#0071c5',LRCX:'#005696',MSFT:'#00a4ef',AAPL:'#555',
  }
  return (
    <div style={{
      width:36,height:36,borderRadius:'50%',
      background: colors[ticker] || `hsl(${ticker.charCodeAt(0)*37%360},50%,35%)`,
      display:'flex',alignItems:'center',justifyContent:'center',
      fontSize:10,fontWeight:800,color:'#fff',flexShrink:0
    }}>{ticker.slice(0,2)}</div>
  )
}

export default function Home() {
  const [tab, setTab] = useState('สแกนเนอร์')
  const [category, setCategory] = useState('Semiconductor')
  const [activeFilters, setActiveFilters] = useState([])
  const [search, setSearch] = useState('')
  const [stocks, setStocks] = useState([])
  const [loading, setLoading] = useState(true)
  const [chartTicker, setChartTicker] = useState(null)
  const [watchlist, setWatchlist] = useState([])
  const [sortCol, setSortCol] = useState('marketCap')
  const [sortDir, setSortDir] = useState('desc')
  const [addTicker, setAddTicker] = useState('')
  const [lastUpdated, setLastUpdated] = useState(null)

  useEffect(() => { setWatchlist(getWatchlist()) }, [])

  const fetchStocks = useCallback(async (tickers) => {
    if (!tickers.length) return
    setLoading(true)
    try {
      const res = await fetch(`/api/stock?symbols=${tickers.join(',')}`)
      const json = await res.json()
      setStocks(json.data?.filter(s => !s.error) || [])
      setLastUpdated(new Date())
    } catch {}
    setLoading(false)
  }, [])

  useEffect(() => {
    const tickers = CATEGORY_TICKERS[category] || watchlist
    fetchStocks(tickers)
    const id = setInterval(() => fetchStocks(tickers), 60000) // refresh every 60s
    return () => clearInterval(id)
  }, [category, watchlist, fetchStocks])

  const toggleFilter = (label) => setActiveFilters(f =>
    f.includes(label) ? f.filter(x => x !== label) : [...f, label]
  )

  const handleSort = (col) => {
    if (sortCol === col) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortCol(col); setSortDir('desc') }
  }

  const addToWatchlist = () => {
    const t = addTicker.trim().toUpperCase()
    if (!t || watchlist.includes(t)) return
    const updated = [...watchlist, t]
    saveWatchlist(updated)
    setWatchlist(updated)
    setAddTicker('')
  }

  const removeFromWatchlist = (t) => {
    const updated = watchlist.filter(x => x !== t)
    saveWatchlist(updated)
    setWatchlist(updated)
  }

  // Filter + sort
  let displayed = [...stocks]
  if (search.trim()) {
    const q = search.trim().toLowerCase()
    displayed = displayed.filter(s =>
      s.ticker.toLowerCase().includes(q) || s.name?.toLowerCase().includes(q)
    )
  }
  if (activeFilters.length) {
    const fns = FILTERS.filter(f => activeFilters.includes(f.label)).map(f => f.fn)
    displayed = displayed.filter(s => fns.every(fn => fn(s)))
  }
  displayed.sort((a, b) => {
    let av = a[sortCol] ?? 0, bv = b[sortCol] ?? 0
    if (typeof av === 'string') av = av.replace(/[TB]/g, m => m === 'T' ? 'e12' : 'e9')
    return sortDir === 'asc' ? av - bv : bv - av
  })

  const SortBtn = ({ col }) => (
    <span style={{ marginLeft:2, opacity: sortCol===col?1:0.3, fontSize:9 }}>
      {sortCol===col ? (sortDir==='asc'?'▲':'▼') : '⇅'}
    </span>
  )

  return (
    <div style={{
      background:'#0f172a', minHeight:'100vh',
      fontFamily:"'Inter','Helvetica Neue',sans-serif",
      color:'#e2e8f0', maxWidth:480, margin:'0 auto'
    }}>
      {/* Header */}
      <div style={{ padding:'20px 16px 12px', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
          <span style={{ fontSize:26 }}>🚀</span>
          <span style={{ fontSize:20, fontWeight:800, letterSpacing:'-0.5px', color:'#f8fafc' }}>Rocket Scanner</span>
        </div>
        {lastUpdated && (
          <span style={{ fontSize:10, color:'#475569' }}>
            อัพเดท {lastUpdated.toLocaleTimeString('th-TH', { hour:'2-digit', minute:'2-digit' })}
          </span>
        )}
      </div>

      {/* Tabs */}
      <div style={{ display:'flex', padding:'0 16px 14px', gap:6 }}>
        {TABS.map(t => (
          <button key={t} onClick={() => setTab(t)} style={{
            padding:'7px 16px', borderRadius:10, border:'none', cursor:'pointer',
            fontSize:13, fontWeight:700,
            background: tab===t ? '#7c3aed' : '#1e293b',
            color: tab===t ? '#fff' : '#64748b'
          }}>{t}</button>
        ))}
        <button onClick={() => fetchStocks(CATEGORY_TICKERS[category] || watchlist)} style={{
          marginLeft:'auto', background:'#1e293b', border:'1px solid #334155',
          color:'#7c3aed', borderRadius:10, padding:'7px 12px', fontSize:12,
          fontWeight:700, cursor:'pointer'
        }}>↻ รีเฟรช</button>
      </div>

      {/* ---- SCANNER TAB ---- */}
      {tab === 'สแกนเนอร์' && <>
        {/* Search */}
        <div style={{ padding:'0 16px 12px' }}>
          <div style={{
            background:'#1e293b', borderRadius:12, padding:'10px 14px',
            display:'flex', alignItems:'center', gap:8, border:'1px solid #334155'
          }}>
            <span style={{ color:'#64748b' }}>🔍</span>
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="ค้นหาหุ้น..."
              style={{
                background:'none', border:'none', outline:'none',
                color:'#e2e8f0', fontSize:14, width:'100%'
              }}
            />
          </div>
        </div>

        {/* Category chips */}
        <div style={{ overflowX:'auto', padding:'0 16px 12px', scrollbarWidth:'none' }}>
          <div style={{ display:'flex', gap:8, width:'max-content' }}>
            {CATEGORIES.map(cat => (
              <button key={cat} onClick={() => setCategory(cat)} style={{
                padding:'7px 14px', borderRadius:10, border:'1px solid',
                borderColor: category===cat ? '#7c3aed' : '#334155',
                background: category===cat ? '#7c3aed' : '#1e293b',
                color: category===cat ? '#fff' : '#94a3b8',
                fontSize:12, fontWeight:600, cursor:'pointer', whiteSpace:'nowrap'
              }}>{cat}</button>
            ))}
          </div>
        </div>

        {/* Filters */}
        <div style={{ padding:'0 16px 14px' }}>
          <div style={{ fontSize:12, color:'#64748b', marginBottom:8, fontWeight:500 }}>ตัวกรอง:</div>
          <div style={{ display:'flex', flexWrap:'wrap', gap:6 }}>
            {FILTERS.map(f => {
              const count = stocks.filter(f.fn).length
              const active = activeFilters.includes(f.label)
              return (
                <button key={f.label} onClick={() => toggleFilter(f.label)} style={{
                  padding:'5px 12px', borderRadius:20, border:'1px solid',
                  borderColor: active ? '#7c3aed' : '#334155',
                  background: active ? '#1e1040' : '#1e293b',
                  color: active ? '#a78bfa' : '#64748b',
                  fontSize:12, fontWeight:600, cursor:'pointer'
                }}>
                  {f.label} <span style={{
                    background: active ? '#7c3aed' : '#334155',
                    color:'#fff', borderRadius:10, padding:'1px 6px', fontSize:10, marginLeft:2
                  }}>{count}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Sort bar */}
        <div style={{ padding:'0 16px 8px', display:'flex', gap:6, alignItems:'center' }}>
          <span style={{ fontSize:11, color:'#475569', marginRight:2 }}>เรียงตาม:</span>
          {[['มูลค่า','marketCap'],['ราคา','price'],['RSI','rsi'],['เปลี่ยน','change']].map(([label,col]) => (
            <button key={col} onClick={() => handleSort(col)} style={{
              padding:'4px 10px', borderRadius:8, border:'1px solid',
              borderColor: sortCol===col ? '#7c3aed' : '#334155',
              background: sortCol===col ? '#1e1040' : '#1e293b',
              color: sortCol===col ? '#a78bfa' : '#64748b',
              fontSize:11, fontWeight:600, cursor:'pointer'
            }}>
              {label} {sortCol===col ? (sortDir==='asc'?'↑':'↓') : ''}
            </button>
          ))}
        </div>

        {/* Table */}
        <div style={{ padding:'0 16px 16px' }}>
          <div style={{ background:'#1e293b', borderRadius:14, overflow:'hidden', border:'1px solid #334155' }}>
            {loading ? (
              <div style={{ padding:32, textAlign:'center', color:'#475569', fontSize:13 }}>
                กำลังดึงข้อมูล...
              </div>
            ) : displayed.length === 0 ? (
              <div style={{ padding:32, textAlign:'center', color:'#475569', fontSize:13 }}>
                ไม่พบข้อมูล
              </div>
            ) : displayed.map((s, i) => (
              <div key={s.ticker}
                style={{
                  padding:'12px 14px',
                  borderBottom: i < displayed.length-1 ? '1px solid #1a2d45' : 'none',
                  cursor:'pointer', transition:'background 0.15s'
                }}
                onMouseEnter={e => e.currentTarget.style.background='#243447'}
                onMouseLeave={e => e.currentTarget.style.background='transparent'}
                onClick={() => setChartTicker(s.ticker)}
              >
                {/* Main row */}
                <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                  <TickerIcon ticker={s.ticker}/>

                  {/* Name */}
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ fontSize:14, fontWeight:700, color:'#f1f5f9' }}>{s.ticker}</div>
                    <div style={{ fontSize:11, color:'#475569', marginTop:1, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{s.name}</div>
                  </div>

                  {/* Price + change */}
                  <div style={{ textAlign:'right', minWidth:80 }}>
                    <div style={{ fontSize:14, fontWeight:700, color:'#f1f5f9' }}>
                      {s.price?.toLocaleString('en',{minimumFractionDigits:2,maximumFractionDigits:2}) ?? '-'}
                    </div>
                    <div style={{ fontSize:12, fontWeight:600, marginTop:1, color: s.change>=0?'#4ade80':'#f87171' }}>
                      {s.change != null ? `${s.change>=0?'+':''}${s.change.toFixed(2)}%` : '-'}
                    </div>
                  </div>

                  {/* RSI badge */}
                  <div style={{
                    minWidth:44, textAlign:'center',
                    background: s.rsi >= 70 ? '#3b0f0f' : s.rsi <= 30 ? '#0f2d1a' : '#162032',
                    borderRadius:8, padding:'4px 6px'
                  }}>
                    <div style={{ fontSize:9, color:'#475569', fontWeight:600 }}>RSI</div>
                    <div style={{ fontSize:14, fontWeight:800, color:getRSIColor(s.rsi) }}>
                      {s.rsi ?? '-'}
                    </div>
                  </div>
                </div>

                {/* Sub row: support / resistance / mktcap */}
                <div style={{ display:'flex', gap:12, marginTop:6, paddingLeft:46 }}>
                  {s.support && (
                    <span style={{ fontSize:10, color:'#475569' }}>
                      แนวรับ <span style={{ color:'#4ade80', fontWeight:600 }}>{s.support.toFixed(2)}</span>
                    </span>
                  )}
                  {s.resistance && (
                    <span style={{ fontSize:10, color:'#475569' }}>
                      แนวต้าน <span style={{ color:'#f87171', fontWeight:600 }}>{s.resistance.toFixed(2)}</span>
                    </span>
                  )}
                  <span style={{ fontSize:10, color:'#475569', marginLeft:'auto' }}>
                    {formatMarketCap(s.marketCap)}
                  </span>
                </div>
              </div>
            ))}
          </div>
          <div style={{ textAlign:'right', fontSize:11, color:'#475569', marginTop:8 }}>
            แสดง {displayed.length} รายการ • คลิกหุ้นเพื่อดูกราฟ
          </div>
        </div>

        {/* Watchlist manager */}
        <div style={{ padding:'0 16px 24px' }}>
          <div style={{ fontSize:13, fontWeight:700, color:'#f1f5f9', marginBottom:10 }}>📌 Watchlist</div>
          <div style={{ display:'flex', flexWrap:'wrap', gap:6, marginBottom:10 }}>
            {watchlist.map(t => (
              <div key={t} style={{
                background:'#1e293b', border:'1px solid #334155', borderRadius:8,
                padding:'4px 10px', display:'flex', alignItems:'center', gap:6
              }}>
                <span style={{ fontSize:12, fontWeight:700, color:'#e2e8f0' }}>{t}</span>
                <button onClick={() => removeFromWatchlist(t)} style={{
                  background:'none', border:'none', color:'#475569',
                  cursor:'pointer', fontSize:12, padding:0
                }}>×</button>
              </div>
            ))}
          </div>
          <div style={{ display:'flex', gap:8 }}>
            <input value={addTicker} onChange={e => setAddTicker(e.target.value.toUpperCase())}
              placeholder="เพิ่ม Ticker..." onKeyDown={e => e.key==='Enter' && addToWatchlist()}
              style={{
                flex:1, background:'#1e293b', border:'1px solid #334155', borderRadius:8,
                padding:'8px 12px', color:'#e2e8f0', fontSize:13, outline:'none'
              }}
            />
            <button onClick={addToWatchlist} style={{
              background:'#7c3aed', border:'none', color:'#fff', borderRadius:8,
              padding:'8px 14px', fontWeight:700, fontSize:13, cursor:'pointer'
            }}>+</button>
          </div>
        </div>
      </>}

      {/* ---- PORTFOLIO TAB ---- */}
      {tab === 'พอร์ต' && <PortfolioPanel stockData={stocks}/>}

      {/* ---- ALERT TAB ---- */}
      {tab === 'Alert' && <AlertPanel stockData={stocks}/>}

      {/* Chart Modal */}
      {chartTicker && <ChartModal ticker={chartTicker} onClose={() => setChartTicker(null)}/>}
    </div>
  )
}
