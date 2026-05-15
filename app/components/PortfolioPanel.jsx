'use client'
// app/components/PortfolioPanel.jsx
import { useState } from 'react'
import { getPortfolio, savePortfolio } from '../lib/storage'

export default function PortfolioPanel({ stockData }) {
  const [portfolio, setPortfolio] = useState(() => getPortfolio())
  const [form, setForm] = useState({ ticker: '', qty: '', avgCost: '' })
  const [adding, setAdding] = useState(false)

  const stockMap = Object.fromEntries((stockData || []).map(s => [s.ticker, s]))

  const addPosition = () => {
    if (!form.ticker || !form.qty || !form.avgCost) return
    const updated = [...portfolio, {
      ticker: form.ticker.toUpperCase(),
      qty: parseFloat(form.qty),
      avgCost: parseFloat(form.avgCost),
      addedAt: Date.now()
    }]
    savePortfolio(updated)
    setPortfolio(updated)
    setForm({ ticker: '', qty: '', avgCost: '' })
    setAdding(false)
  }

  const removePosition = (i) => {
    const updated = portfolio.filter((_, idx) => idx !== i)
    savePortfolio(updated)
    setPortfolio(updated)
  }

  let totalCost = 0, totalValue = 0
  const rows = portfolio.map((pos, i) => {
    const s = stockMap[pos.ticker]
    const currentPrice = s?.price || 0
    const value = currentPrice * pos.qty
    const cost = pos.avgCost * pos.qty
    const pnl = value - cost
    const pnlPct = cost ? ((pnl / cost) * 100).toFixed(2) : 0
    totalCost += cost
    totalValue += value
    return { ...pos, currentPrice, value, cost, pnl, pnlPct, i }
  })

  const totalPnl = totalValue - totalCost
  const totalPnlPct = totalCost ? ((totalPnl / totalCost) * 100).toFixed(2) : 0

  return (
    <div style={{ padding: '0 16px 24px' }}>
      {/* Summary */}
      {portfolio.length > 0 && (
        <div style={{
          background: '#1e293b', borderRadius: 12, padding: 16,
          marginBottom: 12, border: '1px solid #334155'
        }}>
          <div style={{ fontSize: 12, color: '#64748b', marginBottom: 4 }}>มูลค่าพอร์ต</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#f1f5f9' }}>
            ${totalValue.toLocaleString('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div style={{
            fontSize: 13, fontWeight: 700, marginTop: 4,
            color: totalPnl >= 0 ? '#4ade80' : '#f87171'
          }}>
            {totalPnl >= 0 ? '+' : ''}${totalPnl.toFixed(2)} ({totalPnlPct}%)
          </div>
        </div>
      )}

      {/* Positions */}
      {rows.length > 0 && (
        <div style={{ background: '#1e293b', borderRadius: 12, overflow: 'hidden', border: '1px solid #334155', marginBottom: 12 }}>
          {rows.map((row) => (
            <div key={row.i} style={{
              padding: '12px 14px',
              borderBottom: row.i < rows.length - 1 ? '1px solid #1a2d45' : 'none',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between'
            }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#f1f5f9' }}>{row.ticker}</div>
                <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
                  {row.qty} หุ้น @ ${row.avgCost}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: '#e2e8f0' }}>
                  ${row.value.toFixed(2)}
                </div>
                <div style={{
                  fontSize: 11, fontWeight: 700,
                  color: row.pnl >= 0 ? '#4ade80' : '#f87171'
                }}>
                  {row.pnl >= 0 ? '+' : ''}${row.pnl.toFixed(2)} ({row.pnlPct}%)
                </div>
              </div>
              <button onClick={() => removePosition(row.i)} style={{
                marginLeft: 12, background: '#334155', border: 'none',
                color: '#94a3b8', borderRadius: 6, width: 28, height: 28,
                cursor: 'pointer', fontSize: 14
              }}>×</button>
            </div>
          ))}
        </div>
      )}

      {/* Add position form */}
      {adding ? (
        <div style={{ background: '#1e293b', borderRadius: 12, padding: 14, border: '1px solid #7c3aed' }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#f1f5f9', marginBottom: 12 }}>เพิ่มหุ้น</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {[
              ['ticker', 'Ticker (เช่น NVDA)'],
              ['qty', 'จำนวนหุ้น'],
              ['avgCost', 'ราคาเฉลี่ย ($)'],
            ].map(([key, placeholder]) => (
              <input key={key} placeholder={placeholder} value={form[key]}
                onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
                style={{
                  background: '#0f172a', border: '1px solid #334155', borderRadius: 8,
                  padding: '8px 12px', color: '#e2e8f0', fontSize: 13, outline: 'none'
                }}
              />
            ))}
            <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
              <button onClick={addPosition} style={{
                flex: 1, background: '#7c3aed', border: 'none', color: '#fff',
                borderRadius: 8, padding: '9px', fontWeight: 700, fontSize: 13, cursor: 'pointer'
              }}>เพิ่ม</button>
              <button onClick={() => setAdding(false)} style={{
                flex: 1, background: '#334155', border: 'none', color: '#94a3b8',
                borderRadius: 8, padding: '9px', fontWeight: 700, fontSize: 13, cursor: 'pointer'
              }}>ยกเลิก</button>
            </div>
          </div>
        </div>
      ) : (
        <button onClick={() => setAdding(true)} style={{
          width: '100%', background: '#1e293b', border: '1px dashed #334155',
          color: '#7c3aed', borderRadius: 12, padding: '12px',
          fontWeight: 700, fontSize: 13, cursor: 'pointer'
        }}>+ เพิ่มหุ้นในพอร์ต</button>
      )}
    </div>
  )
}
