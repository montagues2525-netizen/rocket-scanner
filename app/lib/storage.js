// app/lib/storage.js
export const WATCHLIST_KEY = 'rs_watchlist'
export const PORTFOLIO_KEY = 'rs_portfolio'
export const ALERTS_KEY = 'rs_alerts'

export const DEFAULT_WATCHLIST = [
  'NVDA','TSM','AVGO','MU','AMD','ASML','INTC','LRCX'
]

export function getWatchlist() {
  if (typeof window === 'undefined') return DEFAULT_WATCHLIST
  try {
    const v = localStorage.getItem(WATCHLIST_KEY)
    return v ? JSON.parse(v) : DEFAULT_WATCHLIST
  } catch { return DEFAULT_WATCHLIST }
}

export function saveWatchlist(list) {
  localStorage.setItem(WATCHLIST_KEY, JSON.stringify(list))
}

export function getPortfolio() {
  if (typeof window === 'undefined') return []
  try {
    const v = localStorage.getItem(PORTFOLIO_KEY)
    return v ? JSON.parse(v) : []
  } catch { return [] }
}

export function savePortfolio(portfolio) {
  localStorage.setItem(PORTFOLIO_KEY, JSON.stringify(portfolio))
}

// alerts: [{ ticker, type: 'above'|'below', value, triggered: false }]
export function getAlerts() {
  if (typeof window === 'undefined') return []
  try {
    const v = localStorage.getItem(ALERTS_KEY)
    return v ? JSON.parse(v) : []
  } catch { return [] }
}

export function saveAlerts(alerts) {
  localStorage.setItem(ALERTS_KEY, JSON.stringify(alerts))
}

export function formatMarketCap(v) {
  if (!v) return '-'
  if (v >= 1e12) return (v / 1e12).toFixed(2) + 'T'
  if (v >= 1e9) return (v / 1e9).toFixed(0) + 'B'
  if (v >= 1e6) return (v / 1e6).toFixed(0) + 'M'
  return v.toString()
}
