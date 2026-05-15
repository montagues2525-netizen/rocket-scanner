'use client'
// app/components/AlertPanel.jsx
import { useState, useEffect } from 'react'
import { getAlerts, saveAlerts } from '../lib/storage'

export default function AlertPanel({ stockData }) {
  const [alerts, setAlerts] = useState([])
  const [form, setForm] = useState({ ticker: '', type: 'rsi_above', value: '70' })
  const [adding, setAdding] = useState(false)

  useEffect(() => {
    setAlerts(getAlerts())
  }, [])

  // Check alerts against live data
  useEffect(() => {
    if (!stockData?.length || !alerts.length) return
    const stockMap = Object.fromEntries(stockData.map(s => [s.ticker, s]))
    let updated = false
    const newAlerts = alerts.map(alert => {
      if (alert.triggered) return alert
      const s = stockMap[alert.ticker]
      if (!s) return alert
      let fired = false
      if (alert.type === 'rsi_above' && s.rsi >= alert.value) fired = true
      if (alert.type === 'rsi_below' && s.rsi <= alert.value) fired = true
      if (alert.type === 'price_above' && s.price >= alert.value) fired = true
      if (alert.type === 'price_below' && s.price <= alert.value) fired = true
      if (fired) {
        updated = true
        // Browser notification
        if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
          new Notification(`🚨 Rocket Scanner: ${alert.ticker}`, {
            body: `${alert.type.replace('_', ' ')} ${alert.value} — ราคา $${s.price} | RSI ${s.rsi}`,
            icon: '/favicon.ico'
          })
        }
        return { ...alert, triggered: true, triggeredAt: Date.now() }
      }
      return alert
    })
    if (updated) {
      saveAlerts(newAlerts)
      setAlerts(newAlerts)
    }
  }, [stockData])

  const requestNotification = () => {
    if ('Notification' in window) Notification.requestPermission()
  }

  const addAlert = () => {
    if (!form.ticker || !form.value) return
    const updated = [...alerts, {
      ticker: form.ticker.toUpperCase(),
      type: form.type,
      value: parseFloat(form.value),
      triggered: false,
      createdAt: Date.now()
    }]
    saveAlerts(updated)
    setAlerts(updated)
    setForm({ ticker: '', type: 'rsi_above', value: '70' })
    setAdding(false)
    requestNotification()
  }

  const removeAlert = (i) => {
    const updated = alerts.filter((_, idx) => idx !== i)
    saveAlerts(updated)
    setAlerts(updated)
  }

  const typeLabel = {
    rsi_above: 'RSI >', rsi_below: 'RSI <',
    price_above: 'ราคา >', price_below: 'ราคา <'
  }

  return (
    <div style={{ padding: '0 16px 24px' }}>
      {alerts.length > 0 && (
        <div style={{ background: '#1e293b', borderRadius: 12, overflow: 'hidden', border: '1px solid #334155', marginBottom: 12 }}>
          {alerts.map((alert, i) => (
            <div key={i} style={{
              padding: '12px 14px',
              borderBottom: i < alerts.length - 1 ? '1px solid #1a2d45' : 'none',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              opacity: alert.triggered ? 0.5 : 1
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 18 }}>{alert.triggered ? '✅' : '🔔'}</span>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#f1f5f9' }}>
                    {alert.ticker} — {typeLabel[alert.type]} {alert.value}
                  </div>
                  <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
                    {alert.triggered ? `แจ้งเตือนแล้ว` : 'รอแจ้งเตือน'}
                  </div>
                </div>
              </div>
              <button onClick={() => removeAlert(i)} style={{
                background: '#334155', border: 'none', color: '#94a3b8',
                borderRadius: 6, width: 28, height: 28, cursor: 'pointer', fontSize: 14
              }}>×</button>
            </div>
          ))}
        </div>
      )}

      {alerts.length === 0 && !adding && (
        <div style={{ textAlign: 'center', color: '#475569', fontSize: 13, padding: '24px 0' }}>
          ยังไม่มี Alert<br />
          <span style={{ fontSize: 11 }}>กด + เพื่อตั้งแจ้งเตือน RSI / ราคา</span>
        </div>
      )}

      {adding ? (
        <div style={{ background: '#1e293b', borderRadius: 12, padding: 14, border: '1px solid #7c3aed' }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#f1f5f9', marginBottom: 12 }}>ตั้ง Alert</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <input placeholder="Ticker (เช่น NVDA)" value={form.ticker}
              onChange={e => setForm(f => ({ ...f, ticker: e.target.value }))}
              style={{
                background: '#0f172a', border: '1px solid #334155', borderRadius: 8,
                padding: '8px 12px', color: '#e2e8f0', fontSize: 13, outline: 'none'
              }}
            />
            <select value={form.type}
              onChange={e => setForm(f => ({ ...f, type: e.target.value }))}
              style={{
                background: '#0f172a', border: '1px solid #334155', borderRadius: 8,
                padding: '8px 12px', color: '#e2e8f0', fontSize: 13, outline: 'none'
              }}>
              <option value="rsi_above">RSI สูงกว่า (Overbought)</option>
              <option value="rsi_below">RSI ต่ำกว่า (Oversold)</option>
              <option value="price_above">ราคาสูงกว่า ($)</option>
              <option value="price_below">ราคาต่ำกว่า ($)</option>
            </select>
            <input placeholder="ค่า (เช่น 70)" value={form.value}
              onChange={e => setForm(f => ({ ...f, value: e.target.value }))}
              type="number"
              style={{
                background: '#0f172a', border: '1px solid #334155', borderRadius: 8,
                padding: '8px 12px', color: '#e2e8f0', fontSize: 13, outline: 'none'
              }}
            />
            <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
              <button onClick={addAlert} style={{
                flex: 1, background: '#7c3aed', border: 'none', color: '#fff',
                borderRadius: 8, padding: '9px', fontWeight: 700, fontSize: 13, cursor: 'pointer'
              }}>ตั้ง Alert</button>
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
        }}>+ เพิ่ม Alert</button>
      )}
    </div>
  )
}
