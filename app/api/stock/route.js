// app/api/stock/route.js
import YahooFinance from 'yahoo-finance2'
const yahooFinance = new YahooFinance()

// Calculate RSI from price history
function calcRSI(closes, period = 14) {
  if (closes.length < period + 1) return null
  let gains = 0, losses = 0
  for (let i = closes.length - period; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1]
    if (diff >= 0) gains += diff
    else losses += Math.abs(diff)
  }
  const avgGain = gains / period
  const avgLoss = losses / period
  if (avgLoss === 0) return 100
  const rs = avgGain / avgLoss
  return parseFloat((100 - 100 / (1 + rs)).toFixed(2))
}

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const symbols = searchParams.get('symbols')?.split(',').filter(Boolean) || []

  if (!symbols.length) return Response.json({ error: 'No symbols' }, { status: 400 })

  try {
    const results = await Promise.all(
      symbols.map(async (symbol) => {
        try {
          const [quote, history] = await Promise.all([
            yahooFinance.quote(symbol),
            yahooFinance.historical(symbol, {
              period1: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
              period2: new Date().toISOString().split('T')[0],
              interval: '1d',
            }).catch(() => [])
          ])

          const closes = history.map(h => h.close)
          const rsi = calcRSI(closes)

          // Support/Resistance: 20-day low/high
          const recent = closes.slice(-20)
          const support = recent.length ? parseFloat(Math.min(...recent).toFixed(2)) : null
          const resistance = recent.length ? parseFloat(Math.max(...recent).toFixed(2)) : null

          return {
            ticker: symbol,
            name: quote.longName || quote.shortName || symbol,
            price: quote.regularMarketPrice,
            change: quote.regularMarketChangePercent,
            marketCap: quote.marketCap,
            volume: quote.regularMarketVolume,
            rsi,
            support,
            resistance,
            high52: quote.fiftyTwoWeekHigh,
            low52: quote.fiftyTwoWeekLow,
            updatedAt: Date.now(),
          }
        } catch {
          return { ticker: symbol, error: true }
        }
      })
    )
    return Response.json({ data: results })
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 })
  }
}
