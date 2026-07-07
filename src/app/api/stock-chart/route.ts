import { NextResponse } from 'next/server';
import yahooFinanceModule from 'yahoo-finance2';
const yahooFinance = typeof yahooFinanceModule === "function" ? new (yahooFinanceModule as any)() : new (yahooFinanceModule as any).default();

// Indicator calculation helpers
function calculateSMA(prices: number[], period: number): (number | null)[] {
  const sma: (number | null)[] = [];
  for (let i = 0; i < prices.length; i++) {
    if (i < period - 1) {
      sma.push(null);
    } else {
      const sum = prices.slice(i - period + 1, i + 1).reduce((s, p) => s + p, 0);
      sma.push(Number((sum / period).toFixed(2)));
    }
  }
  return sma;
}

function calculateEMA(prices: number[], period: number): (number | null)[] {
  const ema: (number | null)[] = [];
  const k = 2 / (period + 1);
  let prevEma: number | null = null;
  
  for (let i = 0; i < prices.length; i++) {
    if (i < period - 1) {
      ema.push(null);
    } else if (i === period - 1) {
      const sum = prices.slice(0, period).reduce((s, p) => s + p, 0);
      prevEma = sum / period;
      ema.push(Number(prevEma.toFixed(2)));
    } else {
      prevEma = prices[i] * k + (prevEma as number) * (1 - k);
      ema.push(Number(prevEma.toFixed(2)));
    }
  }
  return ema;
}

function calculateRSI(prices: number[], period = 14): (number | null)[] {
  const rsi: (number | null)[] = [];
  let avgGain = 0;
  let avgLoss = 0;

  for (let i = 0; i < prices.length; i++) {
    if (i < period) {
      rsi.push(null);
      if (i > 0) {
        const diff = prices[i] - prices[i - 1];
        if (diff > 0) avgGain += diff; else avgLoss -= diff;
      }
      if (i === period - 1) {
        avgGain /= period;
        avgLoss /= period;
      }
    } else {
      const diff = prices[i] - prices[i - 1];
      let gain = diff > 0 ? diff : 0;
      let loss = diff < 0 ? -diff : 0;
      
      avgGain = (avgGain * (period - 1) + gain) / period;
      avgLoss = (avgLoss * (period - 1) + loss) / period;
      
      if (avgLoss === 0) {
        rsi.push(100);
      } else {
        const rs = avgGain / avgLoss;
        rsi.push(Number((100 - 100 / (1 + rs)).toFixed(2)));
      }
    }
  }
  return rsi;
}

function calculateBollinger(prices: number[], period = 20): ({ upper: number; middle: number; lower: number } | null)[] {
  const bands: ({ upper: number; middle: number; lower: number } | null)[] = [];
  for (let i = 0; i < prices.length; i++) {
    if (i < period - 1) {
      bands.push(null);
    } else {
      const slice = prices.slice(i - period + 1, i + 1);
      const sma = slice.reduce((s, p) => s + p, 0) / period;
      const variance = slice.reduce((s, p) => s + Math.pow(p - sma, 2), 0) / period;
      const std = Math.sqrt(variance);
      bands.push({
        upper: Number((sma + 2 * std).toFixed(2)),
        middle: Number(sma.toFixed(2)),
        lower: Number((sma - 2 * std).toFixed(2))
      });
    }
  }
  return bands;
}

function calculateMACD(prices: number[]): ({ macd: number; signal: number; histogram: number } | null)[] {
  const macdResult: ({ macd: number; signal: number; histogram: number } | null)[] = [];
  
  const ema12 = calculateEMA(prices, 12);
  const ema26 = calculateEMA(prices, 26);
  
  const macdLine: (number | null)[] = [];
  for (let i = 0; i < prices.length; i++) {
    const e12 = ema12[i];
    const e26 = ema26[i];
    if (e12 !== null && e26 !== null) {
      macdLine.push(e12 - e26);
    } else {
      macdLine.push(null);
    }
  }
  
  const firstMacdIdx = macdLine.findIndex(m => m !== null);
  if (firstMacdIdx === -1) {
    return Array(prices.length).fill(null);
  }
  
  const macdFiltered = macdLine.slice(firstMacdIdx) as number[];
  const signalLineRaw = calculateEMA(macdFiltered, 9);
  
  const signalLine: (number | null)[] = Array(firstMacdIdx).fill(null).concat(signalLineRaw);
  
  for (let i = 0; i < prices.length; i++) {
    const m = macdLine[i];
    const s = signalLine[i];
    if (m !== null && s !== null) {
      macdResult.push({
        macd: Number(m.toFixed(2)),
        signal: Number(s.toFixed(2)),
        histogram: Number((m - s).toFixed(2))
      });
    } else {
      macdResult.push(null);
    }
  }
  
  return macdResult;
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const symbol = url.searchParams.get('symbol')?.toUpperCase();
    const range = url.searchParams.get('range') || '1y';

    if (!symbol) {
      return NextResponse.json({ error: 'Symbol is required.' }, { status: 400 });
    }

    const to = new Date();
    let from = new Date();
    let interval: '1m' | '2m' | '5m' | '15m' | '30m' | '60m' | '1d' | '1wk' | '1mo' = '1d';

    switch (range) {
      case '1d':
        from.setDate(to.getDate() - 1);
        interval = '5m';
        break;
      case '5d':
        from.setDate(to.getDate() - 5);
        interval = '30m';
        break;
      case '1m':
        from.setMonth(to.getMonth() - 1);
        interval = '1d';
        break;
      case '6m':
        from.setMonth(to.getMonth() - 6);
        interval = '1d';
        break;
      case '1y':
        from.setFullYear(to.getFullYear() - 1);
        interval = '1d';
        break;
      case '5y':
        from.setFullYear(to.getFullYear() - 5);
        interval = '1wk';
        break;
      case 'max':
        from.setFullYear(to.getFullYear() - 30);
        interval = '1mo';
        break;
      default:
        from.setFullYear(to.getFullYear() - 1);
        interval = '1d';
    }

    console.log(`StockChart API: symbol=${symbol} range=${range} interval=${interval}`);

    const result = await yahooFinance.chart(symbol, {
      period1: from.toISOString().slice(0, 10),
      period2: to.toISOString().slice(0, 10),
      interval,
    });

    const quotesRaw = result.quotes || [];
    const quotes = quotesRaw.filter((q: any) => q.close !== null && q.close !== undefined) as any[];

    if (!quotes.length) {
      return NextResponse.json({ quotes: [] });
    }

    const prices = quotes.map(q => q.close);
    const sma50 = calculateSMA(prices, 50);
    const sma200 = calculateSMA(prices, 200);
    const ema20 = calculateEMA(prices, 20);
    const rsi14 = calculateRSI(prices, 14);
    const bollinger = calculateBollinger(prices, 20);
    const macd = calculateMACD(prices);

    const priceSeries = quotes.map((q, idx) => {
      const b = bollinger[idx];
      const m = macd[idx];
      return {
        date: q.date ? new Date(q.date).toISOString().slice(0, 10) : '',
        open: Number(q.open?.toFixed(2)) || null,
        high: Number(q.high?.toFixed(2)) || null,
        low: Number(q.low?.toFixed(2)) || null,
        close: Number(q.close?.toFixed(2)) || null,
        volume: q.volume || null,
        sma50: sma50[idx],
        sma200: sma200[idx],
        ema20: ema20[idx],
        rsi14: rsi14[idx],
        bbUpper: b?.upper || null,
        bbMiddle: b?.middle || null,
        bbLower: b?.lower || null,
        macd: m?.macd || null,
        macdSignal: m?.signal || null,
        macdHistogram: m?.histogram || null,
      };
    });

    return NextResponse.json({ quotes: priceSeries });
  } catch (error: any) {
    console.error('StockChart API error:', error);
    return NextResponse.json({ error: error.message || 'Failed to fetch chart data' }, { status: 500 });
  }
}
