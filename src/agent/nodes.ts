/* eslint-disable @typescript-eslint/no-explicit-any */
import { AgentReport, AgentStateType, InvestmentScore } from "./state";
import yahooFinanceModule from "yahoo-finance2";
const yahooFinance = typeof yahooFinanceModule === "function"
  ? new (yahooFinanceModule as any)({ suppressNotices: ["yahooSurvey", "ripHistorical"] })
  : new (yahooFinanceModule as any).default({ suppressNotices: ["yahooSurvey", "ripHistorical"] });
import { tavily } from "@tavily/core";

function getGeminiApiKey(): string | null {
  return (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "").trim() || null;
}

function getGeminiModelName(): string {
  return (process.env.GEMINI_MODEL || "gemini-flash-latest").trim();
}

function timeoutPromise<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(message)), ms);
    promise.then((value) => {
      clearTimeout(timer);
      resolve(value);
    }, (error) => {
      clearTimeout(timer);
      reject(error);
    });
  });
}

async function fetchWithTimeout(url: string, init: RequestInit = {}, ms = 15000): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

function getFriendlyAIError(errorMessage: string): string {
  const lower = errorMessage.toLowerCase();
  if (lower.includes("api key") || lower.includes("unauthorized") || lower.includes("invalid key") || lower.includes("missing")) {
    return "Gemini API key is missing or invalid. Please configure your environment variables.";
  }
  if (lower.includes("rate limit") || lower.includes("429")) {
    return "AI service is temporarily rate limited. Please try again in a few minutes.";
  }
  if (lower.includes("404") || lower.includes("not found") || lower.includes("model")) {
    return `The configured Gemini model '${getGeminiModelName()}' is not available for the current API version. Please verify GEMINI_MODEL.`;
  }
  return "Unable to generate analysis at the moment. Please try again later.";
}

function isFatalAIError(errorMessage: string): boolean {
  const lower = errorMessage.toLowerCase();
  return [
    "api key",
    "unauthorized",
    "invalid key",
    "missing",
    "404",
    "model not found",
    "unsupported model",
    "unknown model",
  ].some((token) => lower.includes(token));
}

async function retryWithBackoff<T>(fn: () => Promise<T>, retries = 3, initialDelay = 300): Promise<T> {
  let attempt = 0;
  let lastError: any;
  while (attempt < retries) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      attempt += 1;
      if (attempt >= retries) break;
      const delay = initialDelay * Math.pow(2, attempt - 1);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
  throw lastError;
}

// Helper to clean and parse JSON output from LLMs
function cleanAndParseJSON(text: string): any {
  let cleaned = text.trim();
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```[a-zA-Z]*\n/, "").replace(/\n```$/, "").trim();
  }
  
  try {
    return JSON.parse(cleaned);
  } catch (err) {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end !== -1) {
      try {
        return JSON.parse(cleaned.substring(start, end + 1));
      } catch (innerErr) {
        throw new Error(`JSON parsing failed: ${innerErr}`);
      }
    }
    throw err;
  }
}

// ── Mock LLM Fallback (Zero keys needed) ─────────────────────────────────────────
// Generates a fully detailed, company-specific investment report matching our JSON schema using real numbers.
function generateAnalysisFromData(companyName: string, financialData: any | null, recentNews: any[] | null) {
  const fd = typeof financialData === 'string' ? JSON.parse(financialData || '{}') : (financialData || {});
  const mk = (v: any) => (v === null || v === undefined ? 'N/A' : typeof v === 'number' ? v.toFixed(2) : String(v));
  
  const revenue = fd.latestRevenue ?? fd.revenue ?? null;
  const netIncome = fd.netIncome ?? fd.latestNetIncome ?? null;
  const eps = fd.eps ?? null;
  const price = fd.price ?? null;
  const pe = fd.peRatio ?? fd.trailingPE ?? null;
  const marketCap = fd.marketCap ?? null;
  const roe = fd.roe ?? null;
  const roa = fd.roa ?? null;
  const dte = fd.debtToEquity ?? null;
  const fcf = fd.freeCashFlow ?? null;
  const profitMargin = fd.profitMargin ?? null;
  const operatingMargin = fd.operatingMargin ?? null;
  const grossMargin = fd.grossMargin ?? null;
  const currentRatio = fd.currentRatio ?? null;
  const cashPosition = fd.totalCash ?? null;
  
  // Calculate average news sentiment score
  const newsList = recentNews || [];
  let totalSentiment = 0;
  const positiveWords = ['beat', 'upgrade', 'growth', 'profit', 'expansion', 'record', 'outperform', 'success', 'buy'];
  const negativeWords = ['miss', 'decline', 'cut', 'weak', 'lawsuit', 'probe', 'recall', 'layoff', 'sell'];
  
  const articlesWithSentiment = newsList.map((n: any) => {
    const text = ((n.title || '') + ' ' + (n.snippet || '')).toLowerCase();
    let score = 50; // Neutral default
    for (const w of positiveWords) if (text.includes(w)) score += 15;
    for (const w of negativeWords) if (text.includes(w)) score -= 15;
    score = Math.max(10, Math.min(90, score));
    const sentiment = score > 60 ? 'Bullish' : score < 40 ? 'Bearish' : 'Neutral';
    totalSentiment += score;
    return {
      title: n.title,
      source: n.source || 'MarketNews',
      date: n.date,
      url: n.url || '#',
      sentiment,
      sentimentScore: score
    };
  });

  const averageSentimentScore = newsList.length ? Math.round(totalSentiment / newsList.length) : 50;
  const overallSentiment = averageSentimentScore > 58 ? 'Bullish' : averageSentimentScore < 42 ? 'Bearish' : 'Neutral';

  // Basic logic for recommendation
  // More balanced scoring to avoid defaulting to 'Hold' too often.
  // Loosen thresholds slightly and give partial credit for neutral sentiment.
  let scorePoints = 0;
  if (fd.revenueGrowth && fd.revenueGrowth > 0.02) scorePoints += 1; // >=2% growth
  if (profitMargin && profitMargin > 0.05) scorePoints += 1; // >=5% profit margin
  if (dte && dte < 200) scorePoints += 1; // Debt/Equity < 200%
  if (pe && pe < 40) scorePoints += 1; // More forgiving P/E cutoff
  if (overallSentiment === 'Bullish') scorePoints += 1;
  else if (overallSentiment === 'Neutral') scorePoints += 0.5;

  let recommendationVerdict = 'Hold';
  let confidenceScore = 70;
  if (scorePoints >= 4.5) {
    recommendationVerdict = 'Strong Buy';
    confidenceScore = 90;
  } else if (scorePoints >= 3) {
    recommendationVerdict = 'Buy';
    confidenceScore = 80;
  } else if (scorePoints <= 0.5) {
    recommendationVerdict = 'Sell';
    confidenceScore = 72;
  } else if (scorePoints > 0.5 && scorePoints < 3) {
    recommendationVerdict = 'Hold';
    confidenceScore = 65 + Math.round(scorePoints * 5);
  }

  const symbol = fd.symbol || 'TICKER';
  const overviewText = `${companyName} (${symbol}) operates in the ${fd.sector || 'N/A'} sector, ${fd.industry || 'N/A'} industry. Chief Executive Officer: ${fd.ceo || 'N/A'}. Headquartered in ${fd.headquarters || 'N/A'}.`;
  
  return {
    companyOverview: {
      businessSummary: fd.description || `${companyName} is a leading player in the ${fd.industry || 'N/A'} market.`,
      industry: fd.industry || 'N/A',
      sector: fd.sector || 'N/A',
      marketCap: marketCap ? `$${(marketCap / 1e9).toFixed(2)}B` : 'N/A',
      ceo: fd.ceo || 'N/A',
      headquarters: fd.headquarters || 'N/A'
    },
    financialAnalysis: {
      growthMetrics: `Revenue growth is currently at ${fd.revenueGrowth ? (fd.revenueGrowth * 100).toFixed(2) : 'N/A'}%, driving financial momentum.`,
      profitability: `The company displays a Gross Margin of ${grossMargin ? (grossMargin * 100).toFixed(2) : 'N/A'}% and Profit Margin of ${profitMargin ? (profitMargin * 100).toFixed(2) : 'N/A'}%, indicating high operational efficiency.`,
      leverage: `Debt to Equity is currently at ${dte ? dte.toFixed(2) : 'N/A'}%, reflecting a ${dte && dte > 100 ? 'moderately leveraged' : 'conservative'} balance sheet.`,
      cashFlow: `Free Cash Flow of $${fcf ? (fcf / 1e6).toFixed(2) : 'N/A'}M enables reinvestment, dividends, and research.`,
      metricsTable: {
        revenueGrowth: fd.revenueGrowth ? `${(fd.revenueGrowth * 100).toFixed(1)}%` : 'N/A',
        netProfit: netIncome ? `$${(netIncome / 1e6).toFixed(1)}M` : 'N/A',
        eps: mk(eps),
        peRatio: mk(pe),
        pegRatio: mk(fd.peg),
        roe: roe ? `${(roe * 100).toFixed(1)}%` : 'N/A',
        roa: roa ? `${(roa * 100).toFixed(1)}%` : 'N/A',
        operatingMargin: operatingMargin ? `${(operatingMargin * 100).toFixed(1)}%` : 'N/A',
        grossMargin: grossMargin ? `${(grossMargin * 100).toFixed(1)}%` : 'N/A',
        debtToEquity: dte ? `${dte.toFixed(1)}%` : 'N/A',
        currentRatio: mk(currentRatio),
        freeCashFlow: fcf ? `$${(fcf / 1e6).toFixed(1)}M` : 'N/A',
        cashPosition: cashPosition ? `$${(cashPosition / 1e6).toFixed(1)}M` : 'N/A'
      }
    },
    valuation: {
      status: pe && pe > 30 ? 'Overvalued' : pe && pe < 15 ? 'Undervalued' : 'Fairly Valued',
      reasoning: `Based on a current trailing P/E of ${mk(pe)} and PEG ratio of ${mk(fd.peg)}, the company appears to be ${pe && pe > 30 ? 'trading at a premium compared to historical averages' : 'fairly priced relative to its growth prospects'}.`
    },
    technicalAnalysis: {
      indicatorsSummary: `The stock is currently trading at $${mk(price)}. The 50-day moving average is $${fd.technical?.sma50 ? fd.technical.sma50.toFixed(2) : 'N/A'} and 200-day is $${fd.technical?.sma200 ? fd.technical.sma200.toFixed(2) : 'N/A'}. RSI is currently at ${fd.technical?.rsi14 ? fd.technical.rsi14.toFixed(1) : 'N/A'}.`,
      trend: price && fd.technical?.sma50 && price > fd.technical.sma50 ? 'Uptrend' : 'Downtrend',
      supportLevels: [
        fd.technical?.bollinger20?.lower ? `$${fd.technical.bollinger20.lower.toFixed(2)}` : `$${(price * 0.92).toFixed(2)}`,
        fd.fiftyTwoWeekLow ? `$${fd.fiftyTwoWeekLow.toFixed(2)}` : 'N/A'
      ],
      resistanceLevels: [
        fd.technical?.bollinger20?.upper ? `$${fd.technical.bollinger20.upper.toFixed(2)}` : `$${(price * 1.08).toFixed(2)}`,
        fd.fiftyTwoWeekHigh ? `$${fd.fiftyTwoWeekHigh.toFixed(2)}` : 'N/A'
      ],
      indicatorsTable: {
        movingAverages: price && fd.technical?.sma50 && price > fd.technical.sma50 ? 'Bullish (Price > SMA50)' : 'Bearish (Price < SMA50)',
        rsi: fd.technical?.rsi14 ? `${fd.technical.rsi14.toFixed(1)} (${fd.technical.rsi14 > 70 ? 'Overbought' : fd.technical.rsi14 < 30 ? 'Oversold' : 'Neutral'})` : 'N/A',
        macd: fd.technical?.macd ? `MACD: ${fd.technical.macd.macd}, Signal: ${fd.technical.macd.signal}` : 'N/A',
        bollingerBands: fd.technical?.bollinger20 ? `Upper: ${fd.technical.bollinger20.upper.toFixed(1)}, Lower: ${fd.technical.bollinger20.lower.toFixed(1)}` : 'N/A'
      }
    },
    businessQuality: {
      competitiveAdvantage: `Strong market positioning backed by premium pricing power and a robust product portfolio.`,
      brandStrength: `${companyName} owns one of the most recognizable consumer brands in the industry.`,
      managementQuality: `Led by CEO ${fd.ceo || 'N/A'}, demonstrating disciplined execution and capital allocation.`,
      innovation: `Active investment in research and development to maintain lead in emerging verticals.`,
      marketPosition: `Top-tier industry status with major market share and significant economic moat.`
    },
    newsSentiment: {
      overallSentiment,
      sentimentScore: averageSentimentScore,
      impactAnalysis: `Recent developments indicate a ${overallSentiment.toLowerCase()} trend. Market coverage remains active with focus on core growth sectors.`,
      articles: articlesWithSentiment.slice(0, 10),
      positiveNewsPoints: [
        'Positive momentum on product pipeline',
        'Earnings beat expectations and revenue growth sustains'
      ],
      negativeNewsPoints: [
        'Global supply chain volatility',
        'Regulatory scrutiny in key regions'
      ]
    },
    riskAnalysis: {
      macroRisks: `Vulnerable to broader economic slowdowns, rising interest rates, and inflationary pressures.`,
      competitionRisks: `Intense competition from domestic and global market players.`,
      regulatoryRisks: `Increased regulatory and compliance overhead across multiple jurisdictions.`,
      financialRisks: `Debt servicing costs could elevate if rates rise further.`
    },
    thesis: {
      whyBuy: [
        'Leading market capitalization with highly resilient free cash flow.',
        'High ROE demonstrating strong return on investor capital.',
        'Active innovation cycle capturing secular tailwinds.'
      ],
      whyHold: [
        'Premium valuation limits near-term multiple expansion.',
        'Wait for confirmation on macroeconomic recovery.'
      ],
      whyAvoidOrSell: [
        'High leverage ratios or declining operating margin trends.',
        'Loss of market share in core business lines.'
      ],
      outlook3to5Years: `Over the next 3 to 5 years, ${companyName} is well-positioned to capitalize on secular trends in its core markets, driving long-term earnings growth.`
    },
    recommendation: {
      verdict: recommendationVerdict,
      confidenceScore,
      reasoning: `This automated recommendation is dynamically synthesized based on ${companyName}'s current metrics: P/E of ${mk(pe)}, ROE of ${roe ? `${(roe*100).toFixed(1)}%` : 'N/A'}, and news sentiment score of ${averageSentimentScore}%.`
    },
    agentReports: [
      {
        id: 'technical',
        name: 'Technical Analyst',
        verdict: price && fd.technical?.sma50 && price > fd.technical.sma50 ? 'Bullish' : 'Bearish',
        confidence: Math.round(fd.technical?.rsi14 || 70),
        summary: `Stock trading at $${mk(price)}. Moving averages show ${price && fd.technical?.sma50 && price > fd.technical.sma50 ? 'bullish momentum above SMA50' : 'bearish pressure below SMA50'}. RSI is ${fd.technical?.rsi14 ? fd.technical.rsi14.toFixed(1) : 'N/A'}.`
      },
      {
        id: 'fundamentals',
        name: 'Fundamentals Analyst',
        verdict: scorePoints >= 3 ? 'Bullish' : 'Neutral',
        confidence: 85,
        summary: `Revenue growth is ${fd.revenueGrowth ? `${(fd.revenueGrowth*100).toFixed(1)}%` : 'N/A'} with an ROE of ${roe ? `${(roe*100).toFixed(1)}%` : 'N/A'}. Balance sheet leverage is ${dte ? `${dte.toFixed(1)}%` : 'N/A'}.`
      },
      {
        id: 'sentiment',
        name: 'Sentiment/News Analyst',
        verdict: overallSentiment,
        confidence: averageSentimentScore,
        summary: `Sentiment is ${overallSentiment} based on a sentiment score of ${averageSentimentScore}% across recent articles. Major highlights include product development progress.`
      },
      {
        id: 'synthesizer',
        name: 'Final Synthesizer',
        verdict: overallSentiment,
        confidence: confidenceScore,
        summary: `A synthesized verdict of ${recommendationVerdict} is recommended. Key catalysts are robust fundamentals counterbalancing macro headwinds.`
      }
    ]
  };
}

export function buildAgentReports(
  companyName: string,
  financialData: string | null,
  recentNews: string | null,
  analysis: any,
  decision: string | null
): AgentReport[] {
  if (analysis && analysis.agentReports && Array.isArray(analysis.agentReports)) {
    return analysis.agentReports;
  }
  
  // Fallback if no agent reports inside analysis
  const data = parseFinancialData(financialData);
  const nearHigh = data.price && data.fiftyTwoWeekHigh ? data.price / data.fiftyTwoWeekHigh : null;
  const growth = data.revenueGrowth ?? null;
  const margin = data.profitMargin ?? null;
  const pe = data.forwardPE || data.peRatio || null;
  const hasNews = Boolean(recentNews?.trim());

  const technicalVerdict = nearHigh === null ? 'Neutral' : (nearHigh > 0.85 ? 'Bullish' : nearHigh > 0.65 ? 'Neutral' : 'Bearish');
  const fundamentalsVerdict = (growth !== null && margin !== null && pe !== null)
    ? (growth > 0.08 && margin > 0.12 && pe < 45 ? 'Bullish' : growth > 0 ? 'Neutral' : 'Bearish')
    : 'Neutral';

  const negativeRe = /lawsuit|miss|cut|probe|downgrade|weak|recall|breach|layoff/i;
  const sentimentVerdict = hasNews && !negativeRe.test(recentNews || '') ? 'Bullish' : (hasNews ? 'Neutral' : 'Neutral');
  const synthesizerVerdict = decision && ['Strong Buy', 'Buy'].includes(decision) ? 'Bullish' : (decision && ['Reduce', 'Sell'].includes(decision) ? 'Bearish' : 'Neutral');

  const summaryForTechnical = `${data.symbol || companyName} is trading at ${data.price ? `$${data.price}` : 'its latest quoted price'} versus a 52-week range of ${data.fiftyTwoWeekLow ?? 'N/A'} to ${data.fiftyTwoWeekHigh ?? 'N/A'}.`; 

  return [
    {
      id: 'technical',
      name: 'Technical Analyst',
      verdict: technicalVerdict,
      confidence: Math.min(92, Math.max(40, Math.round((nearHigh || 0.5) * 100))),
      summary: summaryForTechnical + ` Momentum position is ${technicalVerdict.toLowerCase()}.`,
    },
    {
      id: 'fundamentals',
      name: 'Fundamentals Analyst',
      verdict: fundamentalsVerdict,
      confidence: Math.min(94, Math.max(40, Math.round(50 + (growth || 0) * 100 + (margin || 0) * 60 - Math.max(0, (pe || 0) - 30) * 0.4))),
      summary: `Revenue growth: ${growth !== null ? `${(growth * 100).toFixed(1)}%` : 'N/A'}. Profit margin: ${margin !== null ? `${(margin * 100).toFixed(1)}%` : 'N/A'}. Forward P/E: ${data.forwardPE?.toFixed?.(1) ?? 'N/A'}.`,
    },
    {
      id: 'sentiment',
      name: 'Sentiment/News Analyst',
      verdict: sentimentVerdict,
      confidence: hasNews ? 72 : 48,
      summary: hasNews ? (recentNews || '').slice(0, 250) : 'No recent news available.',
    },
    {
      id: 'synthesizer',
      name: 'Final Synthesizer',
      verdict: synthesizerVerdict,
      confidence: decision && ['Strong Buy', 'Buy'].includes(decision) ? 78 : (decision && ['Reduce', 'Sell'].includes(decision) ? 66 : 60),
      summary: `Synthesis based on technicals, fundamentals and sentiment. Final stance: ${synthesizerVerdict}.`,
    },
  ];
}

export function buildInvestmentScore(agentReports: AgentReport[], decision: string | null): InvestmentScore {
  const scoreMap = { Bullish: 1, Neutral: 0, Bearish: -1 } as const;
  const weighted = agentReports.reduce((sum, report) => sum + (scoreMap[report.verdict as keyof typeof scoreMap] || 0) * report.confidence, 0);
  const confidence = Math.min(95, Math.max(35, Math.round(agentReports.reduce((sum, report) => sum + report.confidence, 0) / (agentReports.length || 1))));
  const risk = Math.min(95, Math.max(20, Math.round(100 - confidence + (decision && ['Reduce', 'Sell'].includes(decision) ? 25 : 10))));
  
  let stance: "Bullish" | "Bearish" | "Neutral" = "Neutral";
  if (decision && ['Strong Buy', 'Buy'].includes(decision)) stance = "Bullish";
  else if (decision && ['Reduce', 'Sell'].includes(decision)) stance = "Bearish";
  else if (weighted > 40) stance = "Bullish";
  else if (weighted < -20) stance = "Bearish";

  return { stance, confidence, risk };
}

function parseFinancialData(financialData: any | null): any {
  try {
    if (!financialData) return {};
    if (typeof financialData === "string") return JSON.parse(financialData);
    return financialData;
  } catch {
    return {};
  }
}

// Technical Math helper functions
function computeSMA(values: number[], period: number) {
  if (!values || values.length < period) return null;
  const slice = values.slice(-period);
  return slice.reduce((s, v) => s + v, 0) / slice.length;
}

function computeEMA(values: number[], period: number) {
  if (!values || values.length < period) return null;
  const k = 2 / (period + 1);
  let ema = values.slice(0, period).reduce((s, v) => s + v, 0) / period;
  for (let i = period; i < values.length; i++) {
    ema = values[i] * k + ema * (1 - k);
  }
  return ema;
}

function computeRSI(values: number[], period = 14) {
  if (!values || values.length < period + 1) return null;
  let gains = 0, losses = 0;
  for (let i = values.length - period; i < values.length; i++) {
    const change = values[i] - values[i - 1];
    if (change > 0) gains += change; else losses -= change;
  }
  const avgGain = gains / period;
  const avgLoss = losses / period;
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - (100 / (1 + rs));
}

function computeBollinger(values: number[], period = 20) {
  if (!values || values.length < period) return null;
  const slice = values.slice(-period);
  const sma = slice.reduce((s, v) => s + v, 0) / period;
  const variance = slice.reduce((s, v) => s + Math.pow(v - sma, 2), 0) / period;
  const std = Math.sqrt(variance);
  return { middle: sma, upper: sma + 2 * std, lower: sma - 2 * std };
}

function computeMACD(values: number[]) {
  if (!values || values.length < 26) return null;
  const ema12 = [];
  const ema26 = [];
  
  let k12 = 2 / 13;
  let k26 = 2 / 27;
  
  let val12 = values.slice(0, 12).reduce((s, v) => s + v, 0) / 12;
  let val26 = values.slice(0, 26).reduce((s, v) => s + v, 0) / 26;
  
  const macdValues = [];
  for (let i = 0; i < values.length; i++) {
    if (i >= 12) {
      val12 = values[i] * k12 + val12 * (1 - k12);
    }
    if (i >= 26) {
      val26 = values[i] * k26 + val26 * (1 - k26);
      macdValues.push(val12 - val26);
    }
  }
  
  if (macdValues.length < 9) return null;
  
  let k9 = 2 / 10;
  let signal = macdValues.slice(0, 9).reduce((s, v) => s + v, 0) / 9;
  for (let i = 9; i < macdValues.length; i++) {
    signal = macdValues[i] * k9 + signal * (1 - k9);
  }
  
  const currentMacd = macdValues[macdValues.length - 1];
  const histogram = currentMacd - signal;
  
  return {
    macd: Number(currentMacd.toFixed(2)),
    signal: Number(signal.toFixed(2)),
    histogram: Number(histogram.toFixed(2))
  };
}

// ── FETCH FINANCIALS NODE ───────────────────────────────────────────────────
export async function fetchFinancials(state: AgentStateType): Promise<Partial<AgentStateType>> {
  const { companyName } = state;
  try {
    console.log("fetchFinancials: searching for", companyName);
    const searchResult = (await timeoutPromise(yahooFinance.search(companyName), 15000, `Financial search timed out for ${companyName}.`)) as any;
    const quotes = searchResult.quotes;
    if (!quotes || quotes.length === 0) {
      return { error: `Company not found. Please check the ticker symbol or company name and try again.` };
    }
    const equityQuote = quotes.find((q: any) => q.quoteType === "EQUITY") || quotes[0];
    const symbol = equityQuote.symbol;

    const quoteSummary = (await timeoutPromise(yahooFinance.quoteSummary(symbol, {
      modules: [
        "summaryDetail",
        "defaultKeyStatistics",
        "financialData",
        "price",
        "incomeStatementHistory",
        "cashflowStatementHistory",
        "summaryProfile",
        "earnings",
      ],
    }), 15000, `Quote summary timed out for ${symbol}.`)) as any;

    // Fetch recent historical prices (last ~120 days)
    const to = new Date();
    const from = new Date();
    from.setDate(to.getDate() - 180);

    let history: any[] = [];
    try {
      history = (await timeoutPromise(
        yahooFinance.historical(symbol, { period1: from.toISOString().slice(0, 10), period2: to.toISOString().slice(0, 10), interval: '1d' }),
        15000,
        `Historical price fetch timed out for ${symbol}.`
      )) as any[];
    } catch (e: any) {
      console.warn('Failed to fetch historical prices for', symbol, e?.message ?? e);
    }

    const priceSeries = (history || []).map((row: any) => ({
      date: row.date ? new Date(row.date).toISOString().slice(0,10) : null,
      open: row.open ?? null,
      high: row.high ?? null,
      low: row.low ?? null,
      close: row.close ?? null,
      volume: row.volume ?? null,
    }));

    const incomeHist = quoteSummary.incomeStatementHistory?.incomeStatementHistory || [];
    const cashflowHist = quoteSummary.cashflowStatementHistory?.cashflowStatementHistory || [];

    const latestIncome = incomeHist[0] || null;
    const latestCash = cashflowHist[0] || null;

    const latestRevenue = latestIncome?.totalRevenue ?? null;
    const latestNetIncome = latestIncome?.netIncome ?? null;
    const latestEPS = quoteSummary.defaultKeyStatistics?.trailingEps ?? quoteSummary.summaryDetail?.trailingEps ?? null;
    const latestFCF = latestCash?.totalCashFromOperatingActivities ?? null;

    const sharesOutstanding = quoteSummary.defaultKeyStatistics?.sharesOutstanding ?? null;
    const enterpriseValue = quoteSummary.defaultKeyStatistics?.enterpriseValue ?? quoteSummary.financialData?.enterpriseValue ?? null;
    const bookValue = quoteSummary.defaultKeyStatistics?.bookValue ?? null;
    const ps = quoteSummary.defaultKeyStatistics?.priceToSales ?? null;
    const peg = quoteSummary.defaultKeyStatistics?.pegRatio ?? null;
    const pb = quoteSummary.defaultKeyStatistics?.priceToBook ?? null;
    const ebitda = quoteSummary.defaultKeyStatistics?.enterpriseToEbitda ?? null;

    const profile = quoteSummary.summaryProfile || {};
    const officers = profile.companyOfficers || [];
    const ceo = officers.find((o: any) => o.title?.toLowerCase().includes('ceo') || o.title?.toLowerCase().includes('chief executive officer'))?.name || officers[0]?.name || 'N/A';
    const headquarters = `${profile.city || ''}${profile.state ? ', ' + profile.state : ''}${profile.country ? ', ' + profile.country : ''}` || 'N/A';

    const summary = {
      symbol: symbol,
      price: quoteSummary.price?.regularMarketPrice ?? null,
      marketCap: quoteSummary.summaryDetail?.marketCap ?? null,
      peRatio: quoteSummary.summaryDetail?.trailingPE ?? null,
      forwardPE: quoteSummary.summaryDetail?.forwardPE ?? null,
      pb: pb ?? null,
      ps: ps ?? null,
      peg: peg ?? null,
      evToEbitda: ebitda ?? null,
      enterpriseValue: enterpriseValue ?? null,
      revenueGrowth: quoteSummary.financialData?.revenueGrowth ?? null,
      profitMargin: quoteSummary.financialData?.profitMargins ?? null,
      operatingMargin: quoteSummary.financialData?.operatingMargins ?? null,
      grossMargin: quoteSummary.financialData?.grossMargins ?? null,
      roe: quoteSummary.financialData?.returnOnEquity ?? null,
      roa: quoteSummary.financialData?.returnOnAssets ?? null,
      currentRatio: quoteSummary.financialData?.currentRatio ?? null,
      totalCash: quoteSummary.financialData?.totalCash ?? null,
      fiftyTwoWeekHigh: quoteSummary.summaryDetail?.fiftyTwoWeekHigh ?? null,
      fiftyTwoWeekLow: quoteSummary.summaryDetail?.fiftyTwoWeekLow ?? null,
      debtToEquity: quoteSummary.financialData?.debtToEquity ?? null,
      dividendYield: quoteSummary.summaryDetail?.dividendYield ?? null,
      averageDailyVolume: quoteSummary.summaryDetail?.averageDailyVolume10Day ?? quoteSummary.summaryDetail?.averageDailyVolume ?? null,
      latestRevenue,
      latestNetIncome,
      eps: latestEPS,
      freeCashFlow: latestFCF,
      sharesOutstanding,
      priceSeries,
      sector: profile.sector ?? null,
      industry: profile.industry ?? null,
      description: profile.longBusinessSummary ?? null,
      earnings: quoteSummary.earnings ?? null,
      ceo,
      headquarters
    } as any;

    const closes = priceSeries.map((p: any) => p.close).filter((c: any) => typeof c === 'number');
    const technical: any = {};
    technical.sma50 = computeSMA(closes, 50);
    technical.sma200 = computeSMA(closes, 200);
    technical.ema20 = computeEMA(closes, 20);
    technical.rsi14 = computeRSI(closes, 14);
    technical.bollinger20 = computeBollinger(closes, 20);
    technical.macd = computeMACD(closes);

    summary.technical = technical;

    return {
      financialData: summary,
    };
  } catch (error: any) {
    console.error("Error fetching financials:", error);
    return { error: `Failed to fetch financials: ${error.message}` };
  }
}

// ── FETCH NEWS NODE ─────────────────────────────────────────────────────────
export async function fetchNews(state: AgentStateType): Promise<Partial<AgentStateType>> {
  const { companyName, financialData } = state;
  const symbol = financialData?.symbol || '';
  
  try {
    console.log("fetchNews: searching for news for", companyName, `(${symbol})`);
    
    // 1. Prefer Tavily
    if (process.env.TAVILY_API_KEY && process.env.TAVILY_API_KEY !== 'your_tavily_api_key_here') {
      const tvly = tavily({ apiKey: process.env.TAVILY_API_KEY });
      const response = await timeoutPromise(
        tvly.search(`"${companyName}" business recent news financial performance`, {
          searchDepth: 'advanced',
          includeImages: false,
          maxResults: 15,
        }),
        15000,
        `Tavily news search timed out for ${companyName}.`
      );
      const newsArticles = response.results.map((r: any) => ({
        title: r.title,
        source: r.source || 'Web Search',
        date: r.publishedAt || new Date().toISOString(),
        url: r.url || '',
        snippet: r.content || ''
      }));
      return { recentNews: newsArticles };
    }

    // 2. Try NewsAPI
    if (process.env.NEWSAPI_KEY) {
      const from = new Date();
      from.setDate(from.getDate() - 30);
      const url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(companyName)}&from=${from.toISOString().slice(0,10)}&language=en&pageSize=20&sortBy=publishedAt&apiKey=${process.env.NEWSAPI_KEY}`;
      const res = await fetchWithTimeout(url, {}, 15000);
      if (res.ok) {
        const payload = await res.json();
        const newsArticles = (payload.articles || []).map((a: any) => ({
          title: a.title,
          source: a.source?.name || 'NewsAPI',
          date: a.publishedAt || new Date().toISOString(),
          url: a.url || '',
          snippet: a.description || a.content || ''
        }));
        if (newsArticles.length) return { recentNews: newsArticles };
      }
    }

    // 3. Fallback: Yahoo Finance Search (Doesn't require API key, grabs latest news)
    try {
      const yurl = `https://query2.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(symbol || companyName)}&newsCount=15`;
      const res = await fetchWithTimeout(yurl, { headers: { 'User-Agent': 'node-fetch' } }, 15000);
      if (res.ok) {
        const payload = await res.json();
        const news = payload.news || payload.items || [];
        const newsArticles = news.map((n: any) => ({
          title: n.title,
          source: n.publisher || n.source || 'Yahoo Finance',
          date: n.provider_publish_time ? new Date(n.provider_publish_time * 1000).toISOString() : new Date().toISOString(),
          url: n.link || '',
          snippet: n.summary || n.snippet || ''
        }));
        if (newsArticles.length) return { recentNews: newsArticles };
      }
    } catch (e: any) {
      console.warn('Yahoo news fallback failed:', e?.message || e);
    }

    return { recentNews: [] };
  } catch (error: any) {
    console.error("Error fetching news:", error);
    return { error: `Failed to fetch news: ${error.message}` };
  }
}

// ── ANALYZE NODE ─────────────────────────────────────────────────────────────
export async function analyze(state: AgentStateType): Promise<Partial<AgentStateType>> {
  const { companyName, financialData, recentNews } = state;
  if (!financialData && (!recentNews || recentNews.length === 0)) {
    return { error: "Insufficient data to perform analysis." };
  }
  
  try {
    const geminiApiKey = getGeminiApiKey();
    const openAiApiKey = (process.env.OPENAI_API_KEY || '').trim() || null;
    const isLLMAvailable = !!(geminiApiKey || openAiApiKey);
    
    if (isLLMAvailable) {
      let model: any = null;
      
      // Determine LLM provider to instantiate
      if (geminiApiKey) {
        const modelName = getGeminiModelName();
        console.log('analyze: calling Gemini model', modelName, 'for', companyName);
        const { ChatGoogleGenerativeAI } = await import('@langchain/google-genai');
        model = new ChatGoogleGenerativeAI({
          model: modelName,
          apiKey: geminiApiKey,
          temperature: 0.1
        });
      } else if (openAiApiKey) {
        console.log('analyze: calling OpenAI model for', companyName);
        const { ChatOpenAI } = await import('@langchain/openai');
        model = new ChatOpenAI({
          model: 'gpt-4o-mini',
          apiKey: openAiApiKey,
          temperature: 0.1
        } as any);
      }

      if (model) {
        const fd = typeof financialData === 'string' ? financialData : JSON.stringify(financialData || {});
        const ns = typeof recentNews === 'string' ? recentNews : JSON.stringify(recentNews || []);
        
        const promptText = `You are a professional investment research analyst. Given the financial data and recent news for the company "${companyName}", conduct a thorough, data-driven analysis and generate a comprehensive investment report.

Company Financials:
${fd}

Recent News Articles:
${ns}

You must perform the following tasks:
1. Conduct news sentiment analysis:
   - For each article, determine the sentiment ("Bullish", "Bearish", "Neutral") and a sentiment score (0 to 100, where 0 is most bearish and 100 is most bullish).
   - Summarize the positive news points, negative news points, risks, and opportunities mentioned in the articles.
2. Formulate a final recommendation:
   - Choose one of: "Strong Buy", "Buy", "Hold", "Reduce", "Sell".
   - Assign a confidence score (0 to 100%).
   - Explain the recommendation reasoning in detail.
3. Write a detailed investment thesis:
   - Explain why investors should Buy (catalysts, moats, drivers).
   - Explain why investors should Hold.
   - Explain why investors should Avoid or Sell (red flags, structural headwinds).
   - Provide a 3-5 year outlook based on fundamentals and industry trends.
4. Prepare individual reports for 4 specialized agents:
   - Technical Analyst: summarize RSI, MACD, Moving Averages, Support/Resistance.
   - Fundamentals Analyst: summarize revenue growth, margins, ROE, ROA, leverage.
   - Sentiment/News Analyst: summarize recent news and sentiment impact.
   - Final Synthesizer: summarize the combined stance.

Your output must be a single, valid JSON object matching this schema exactly, with no surrounding markdown blocks or comments:
{
  "companyOverview": {
    "businessSummary": "string",
    "industry": "string",
    "sector": "string",
    "marketCap": "string",
    "ceo": "string",
    "headquarters": "string"
  },
  "financialAnalysis": {
    "growthMetrics": "string",
    "profitability": "string",
    "leverage": "string",
    "cashFlow": "string",
    "metricsTable": {
      "revenueGrowth": "string",
      "netProfit": "string",
      "eps": "string",
      "peRatio": "string",
      "pegRatio": "string",
      "roe": "string",
      "roa": "string",
      "operatingMargin": "string",
      "grossMargin": "string",
      "debtToEquity": "string",
      "currentRatio": "string",
      "freeCashFlow": "string",
      "cashPosition": "string"
    }
  },
  "valuation": {
    "status": "Undervalued" | "Fairly Valued" | "Overvalued",
    "reasoning": "string"
  },
  "technicalAnalysis": {
    "indicatorsSummary": "string",
    "trend": "string",
    "supportLevels": ["string", "string"],
    "resistanceLevels": ["string", "string"],
    "indicatorsTable": {
      "movingAverages": "string",
      "rsi": "string",
      "macd": "string",
      "bollingerBands": "string"
    }
  },
  "businessQuality": {
    "competitiveAdvantage": "string",
    "brandStrength": "string",
    "managementQuality": "string",
    "innovation": "string",
    "marketPosition": "string"
  },
  "newsSentiment": {
    "overallSentiment": "Bullish" | "Bearish" | "Neutral",
    "sentimentScore": 75,
    "impactAnalysis": "string",
    "articles": [
      {
        "title": "string",
        "source": "string",
        "date": "string",
        "url": "string",
        "sentiment": "Bullish" | "Bearish" | "Neutral",
        "sentimentScore": 80
      }
    ],
    "positiveNewsPoints": ["string", "string"],
    "negativeNewsPoints": ["string", "string"]
  },
  "riskAnalysis": {
    "macroRisks": "string",
    "competitionRisks": "string",
    "regulatoryRisks": "string",
    "financialRisks": "string"
  },
  "thesis": {
    "whyBuy": ["string", "string"],
    "whyHold": ["string", "string"],
    "whyAvoidOrSell": ["string", "string"],
    "outlook3to5Years": "string"
  },
  "recommendation": {
    "verdict": "Strong Buy" | "Buy" | "Hold" | "Reduce" | "Sell",
    "confidenceScore": 85,
    "reasoning": "string"
  },
  "agentReports": [
    {
      "id": "technical",
      "name": "Technical Analyst",
      "verdict": "Bullish" | "Neutral" | "Bearish",
      "confidence": 80,
      "summary": "string"
    },
    {
      "id": "fundamentals",
      "name": "Fundamentals Analyst",
      "verdict": "Bullish" | "Neutral" | "Bearish",
      "confidence": 85,
      "summary": "string"
    },
    {
      "id": "sentiment",
      "name": "Sentiment/News Analyst",
      "verdict": "Bullish" | "Neutral" | "Bearish",
      "confidence": 75,
      "summary": "string"
    },
    {
      "id": "synthesizer",
      "name": "Final Synthesizer",
      "verdict": "Bullish" | "Neutral" | "Bearish",
      "confidence": 85,
      "summary": "string"
    }
  ]
}`;

        try {
          const output = await timeoutPromise(
            retryWithBackoff(() => model.invoke(promptText), 3, 500),
            30000,
            "Gemini AI analysis timed out. Please try again later."
          );
          const outputText = output && typeof output === 'object' && 'content' in output ? String(output.content) : String(output ?? '');
          const parsed = cleanAndParseJSON(outputText);
          const reasoning = parsed.recommendation?.reasoning || parsed.recommendation?.rationale || '';
          return { analysis: parsed, reasoning };
        } catch (err: any) {
          const technicalMessage = String(err?.message || err || 'Unknown AI error');
          console.error('AI analysis error:', technicalMessage);
          const friendlyMessage = getFriendlyAIError(technicalMessage);
          if (isFatalAIError(technicalMessage)) {
            return { error: friendlyMessage };
          }
          console.warn('AI analysis failed, falling back to deterministic report:', friendlyMessage);
          const fallback = generateAnalysisFromData(companyName, financialData, recentNews || []);
          return { analysis: fallback, reasoning: fallback.recommendation?.reasoning || '' };
        }
      }
    }
    
    // Deterministic fallback (if keys missing or parser fails)
    const analysis = generateAnalysisFromData(companyName, financialData, recentNews || []);
    return { analysis, reasoning: analysis.recommendation?.reasoning || '' };
  } catch (error: any) {
    console.error("Error analyzing data:", error);
    return { error: `Failed to analyze data: ${error.message}` };
  }
}

// ── DECIDE AND EXPLAIN NODE ─────────────────────────────────────────────────
export async function decideAndExplain(state: AgentStateType): Promise<Partial<AgentStateType>> {
  const { companyName, analysis } = state;
  if (!analysis) {
    return { error: "No analysis available to make a decision." };
  }
  
  try {
    const verdict = analysis.recommendation?.verdict || "Hold";
    const reasoning = analysis.recommendation?.reasoning || analysis.reasoning || "";
    const agentReports = buildAgentReports(companyName, state.financialData, state.recentNews, analysis, verdict);
    const score = buildInvestmentScore(agentReports, verdict);

    return {
      decision: verdict,
      reasoning,
      agentReports,
      score
    };
  } catch (error: any) {
    console.error("Error making decision:", error);
    return { error: `Failed to make decision: ${error.message}` };
  }
}
