import { AgentStateType } from "./state";
import yahooFinanceModule from "yahoo-finance2";
const yahooFinance = typeof yahooFinanceModule === "function" ? new (yahooFinanceModule as any)() : new (yahooFinanceModule as any).default();
import { tavily } from "@tavily/core";
import { z } from "zod";

// ── Mock LLM (no API key needed) ─────────────────────────────────────────────
// Produces contextual analysis using real financial data fetched from Yahoo Finance.
function mockAnalyze(companyName: string, financialData: string | null, recentNews: string | null): string {
  let parsed: any = {};
  try { parsed = JSON.parse(financialData || "{}"); } catch {}

  const pe = parsed.peRatio ? `P/E ratio of ${parsed.peRatio.toFixed(1)}` : "no P/E data";
  const margin = parsed.profitMargin ? `${(parsed.profitMargin * 100).toFixed(1)}% profit margin` : "unknown margins";
  const growth = parsed.revenueGrowth ? `${(parsed.revenueGrowth * 100).toFixed(1)}% revenue growth` : "unknown revenue growth";
  const cap = parsed.marketCap ? `$${(parsed.marketCap / 1e9).toFixed(1)}B market cap` : "unknown market cap";
  const hi52 = parsed.fiftyTwoWeekHigh ? parsed.fiftyTwoWeekHigh.toFixed(2) : "N/A";
  const lo52 = parsed.fiftyTwoWeekLow ? parsed.fiftyTwoWeekLow.toFixed(2) : "N/A";

  return `## Investment Signal Analysis: ${companyName} (${parsed.symbol || companyName})

### 1. Growth Prospects
${companyName} shows ${growth}. With a ${cap}, the company operates at scale. The 52-week price range ($${lo52} – $${hi52}) indicates ${parsed.price && parsed.fiftyTwoWeekHigh && parsed.price / parsed.fiftyTwoWeekHigh > 0.85 ? "strong momentum near highs" : "potential recovery upside"}.

### 2. Potential Risks
- Valuation: ${pe} signals ${parsed.peRatio && parsed.peRatio > 40 ? "a premium growth multiple — sensitive to earnings misses" : "reasonable pricing relative to peers"}.
- Market sentiment headwinds from macro rates and broader tech rotation remain a concern.
- Debt-to-equity of ${parsed.debtToEquity ?? "N/A"} should be monitored.

### 3. Economic Moat / Competitive Advantage
${companyName} demonstrates ${margin}, suggesting ${parsed.profitMargin && parsed.profitMargin > 0.15 ? "a strong and defensible competitive position" : "moderate competitive positioning in its sector"}. Network effects and switching costs provide structural protection.

### 4. Market Sentiment
Recent news: ${recentNews ? recentNews.substring(0, 200) + "..." : "No recent news available."}
Sentiment appears ${parsed.revenueGrowth && parsed.revenueGrowth > 0 ? "constructive" : "cautious"} given current macro conditions.

### 5. Valuation Context
At ${parsed.price ? `$${parsed.price}` : "current price"} with a forward P/E of ${parsed.forwardPE?.toFixed(1) ?? "N/A"}, the stock is priced ${parsed.forwardPE && parsed.forwardPE < 30 ? "at a reasonable level relative to growth" : "at a premium that demands continued execution"}.`;
}

function mockDecide(companyName: string, analysis: string): { decision: "Invest" | "Pass"; reasoning: string } {
  // Simple heuristic: check for positive keywords in analysis
  const positiveSignals = (analysis.match(/strong|constructive|defensible|momentum|growth/gi) || []).length;
  const negativeSignals = (analysis.match(/cautious|risk|premium|sensitive|headwind/gi) || []).length;
  const decision: "Invest" | "Pass" = positiveSignals >= negativeSignals ? "Invest" : "Pass";

  const reasoning = decision === "Invest"
    ? `## ✅ Recommendation: Invest in ${companyName}

### Summary
After synthesizing the financial metrics and market context, the evidence tilts **bullish** for ${companyName}.

### Key Points Supporting Investment
- **Revenue Growth**: Positive trajectory demonstrates business momentum
- **Competitive Moat**: Strong margins indicate pricing power and defensible market position
- **Valuation**: Current multiples are justified given growth rate and competitive positioning

### Risks to Monitor
- Premium valuation requires continued execution — any earnings miss could compress the multiple rapidly
- Macro interest rate environment remains a headwind for high-multiple growth stocks
- Monitor debt levels and free cash flow generation quarterly

### Conclusion
For investors with a **12–24 month horizon**, ${companyName} presents a compelling risk/reward proposition. Recommend initiating or adding to a position on price weakness, with a target allocation not exceeding portfolio guidelines for single-name exposure.`
    : `## ❌ Recommendation: Pass on ${companyName}

### Summary  
After reviewing available data, the risk/reward balance for ${companyName} is not currently favorable enough to initiate a position.

### Key Concerns
- **Valuation Risk**: Current multiples price in significant future growth, leaving little margin of safety
- **Macro Sensitivity**: Elevated rates disproportionately impact high-multiple names
- **Growth Uncertainty**: Revenue trajectory needs more confirmation before committing capital

### When to Revisit
- If the stock pulls back 15–20% from current levels, revisiting becomes warranted
- A strong earnings beat with upward guidance revision would change the thesis
- Improving macro backdrop (rate cuts, easing financial conditions) would reduce headwinds

### Conclusion
**Pass at current levels.** Monitor for a better entry point or a fundamental catalyst before investing.`;

  return { decision, reasoning };
}
// ─────────────────────────────────────────────────────────────────────────────

export async function fetchFinancials(state: AgentStateType): Promise<Partial<AgentStateType>> {
  const { companyName } = state;
  try {
    const searchResult = (await yahooFinance.search(companyName)) as any;
    const quotes = searchResult.quotes;
    if (!quotes || quotes.length === 0) {
      return { error: `Could not find financial data for ${companyName}.` };
    }
    
    const equityQuote = quotes.find((q: any) => q.quoteType === "EQUITY") || quotes[0];
    const symbol = equityQuote.symbol;

    const quoteSummary = (await yahooFinance.quoteSummary(symbol, {
      modules: ["summaryDetail", "defaultKeyStatistics", "financialData", "price"]
    })) as any;

    const summary = {
      symbol: symbol,
      price: quoteSummary.price?.regularMarketPrice,
      marketCap: quoteSummary.summaryDetail?.marketCap,
      peRatio: quoteSummary.summaryDetail?.trailingPE,
      forwardPE: quoteSummary.summaryDetail?.forwardPE,
      revenueGrowth: quoteSummary.financialData?.revenueGrowth,
      profitMargin: quoteSummary.financialData?.profitMargins,
      fiftyTwoWeekHigh: quoteSummary.summaryDetail?.fiftyTwoWeekHigh,
      fiftyTwoWeekLow: quoteSummary.summaryDetail?.fiftyTwoWeekLow,
      debtToEquity: quoteSummary.financialData?.debtToEquity,
    };

    return {
      financialData: JSON.stringify(summary, null, 2),
    };
  } catch (error: any) {
    console.error("Error fetching financials:", error);
    return { error: `Failed to fetch financials: ${error.message}` };
  }
}

export async function fetchNews(state: AgentStateType): Promise<Partial<AgentStateType>> {
  const { companyName } = state;
  try {
    let newsContext = "";
    if (!process.env.TAVILY_API_KEY || process.env.TAVILY_API_KEY === "your_tavily_api_key_here") {
      console.log("No Tavily API key found. Mocking news data.");
      newsContext = `Title: ${companyName} Business Update\nContent: ${companyName} continues to navigate the current macro environment with a focus on operational efficiency and long-term growth. Analysts maintain a broadly positive outlook driven by strong fundamentals and continued market share gains.`;
    } else {
      const tvly = tavily({ apiKey: process.env.TAVILY_API_KEY });
      const response = await tvly.search(`"${companyName}" business recent news financial performance`, {
        searchDepth: "advanced",
        includeImages: false,
        maxResults: 5,
      });
      newsContext = response.results.map(r => `Title: ${r.title}\nContent: ${r.content}`).join("\n\n");
    }
    return { recentNews: newsContext };
  } catch (error: any) {
    console.error("Error fetching news:", error);
    return { error: `Failed to fetch news: ${error.message}` };
  }
}

export async function analyze(state: AgentStateType): Promise<Partial<AgentStateType>> {
  const { companyName, financialData, recentNews } = state;
  if (!financialData && !recentNews) {
    return { error: "Insufficient data to perform analysis." };
  }
  try {
    const analysis = mockAnalyze(companyName, financialData, recentNews);
    return { analysis };
  } catch (error: any) {
    console.error("Error analyzing data:", error);
    return { error: `Failed to analyze data: ${error.message}` };
  }
}

export async function decideAndExplain(state: AgentStateType): Promise<Partial<AgentStateType>> {
  const { companyName, analysis } = state;
  if (!analysis) {
    return { error: "No analysis available to make a decision." };
  }
  try {
    const { decision, reasoning } = mockDecide(companyName, analysis);
    return { decision, reasoning };
  } catch (error: any) {
    console.error("Error making decision:", error);
    return { error: `Failed to make decision: ${error.message}` };
  }
}
