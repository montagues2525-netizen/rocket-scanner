// app/api/chart/route.js
import YahooFinance from 'yahoo-finance2'
const yahooFinance = new YahooFinance()

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const symbol = searchParams.get('symbol')
  const range = searchParams.get('range') || '1mo' // 1wk, 1mo, 3mo, 6mo, 1y

  if (!symbol) return Response.json({ error: 'No symbol' }, { status: 400 })

  const rangeMap = {
    '1wk': 7,
    '1mo': 30,
    '3mo': 90,
    '6mo': 180,
    '1y': 365,
  }

  const days = rangeMap[range] || 30
  const period1 = new Date(Date.now() - days * 24 * 60 * 60 * 1000)
    .toISOString().split('T')[0]
  const period2 = new Date().toISOString().split('T')[0]

  try {
    const history = await yahooFinance.historical(symbol, {
      period1,
      period2,
      interval: days <= 30 ? '1d' : '1d',
    })

    const data = history.map(h => ({
      date: h.date.toISOString().split('T')[0],
      open: h.open,
      high: h.high,
      low: h.low,
      close: h.close,
      volume: h.volume,
    }))

    return Response.json({ symbol, range, data })
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 })
  }
}
