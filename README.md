# VestIQ

## Overview
VestIQ is an AI-powered investment research workspace built with Next.js and LangGraph-style agent orchestration. A user enters a company or ticker, the app gathers financial fundamentals and recent news, synthesizes the signals into a structured report, and returns a recommendation with supporting rationale.

The current experience includes:
- a polished research UI with auth and premium gating
- persistent history and subscription flows
- PDF export for generated reports
- a stock chart view for the selected company
- an optional AI-backed analysis path with a deterministic fallback so the app can still run without API keys

## How to run it

### Prerequisites
- Node.js 18+
- A terminal with npm available
- Optional AI credentials:
  - `GEMINI_API_KEY` (preferred) or `OPENAI_API_KEY`
  - `TAVILY_API_KEY`
- Optional payments and persistence:
  - `STRIPE_SECRET_KEY`
  - `STRIPE_PRICE_PRO`
  - `SUPABASE_URL` and `SUPABASE_KEY`

> The app can run locally even without API keys because the analysis layer falls back to a deterministic rule-based report when no LLM credentials are present.

### Setup steps
1. Clone or download the repository.
2. Navigate to the project directory:
   ```bash
   cd ai-investment-agent
   ```
3. Install dependencies:
   ```bash
   npm install
   ```
4. Create a local environment file:
   ```bash
   copy .env.example .env.local
   ```
   If there is no `.env.example` file in the repo, create `.env.local` manually.
5. Add the environment variables you want to use. A minimal example:
   ```env
   GEMINI_API_KEY=your_gemini_key
   # or OPENAI_API_KEY=your_openai_key

   TAVILY_API_KEY=your_tavily_key

   STRIPE_SECRET_KEY=sk_test_...
   STRIPE_PRICE_PRO=price_...
   NEXT_PUBLIC_STRIPE_ENABLED=true

   SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_KEY=your-anon-or-service-role-key

   FREE_TIER_DAILY_LIMIT=3
   NEXT_PUBLIC_FREE_LIMIT=3
   ```
6. If you plan to use Supabase persistence, initialize the tables using [schema.sql](schema.sql).
7. Start the app:
   ```bash
   npm run dev
   ```
8. Open http://localhost:3000 in your browser.

### Notes on configuration
- `GEMINI_API_KEY` is preferred when available because the analysis node uses Gemini by default.
- `OPENAI_API_KEY` is also supported.
- `TAVILY_API_KEY` improves news retrieval quality, but the app can fall back to Yahoo Finance or NewsAPI-style data if it is not present.
- Stripe and Supabase are optional for a basic local demo; auth and premium features will still render, but the persistence and checkout experience will be limited without them.

## How it works
VestIQ uses a step-by-step research pipeline that runs inside the backend route for the research endpoint.

### Architecture at a glance
1. Frontend UI
   - Built with Next.js App Router and React.
   - The homepage collects the company input, renders the final report, and supports auth, history, pricing, and PDF export.
2. Research API route
   - The request enters [src/app/api/research/route.ts](src/app/api/research/route.ts).
   - It authenticates the user, applies free-tier limits, and runs the agent workflow.
3. Agent workflow
   - The workflow is defined in [src/agent/graph.ts](src/agent/graph.ts).
   - It moves through four stages:
     - `fetchFinancials`: gathers market data and fundamentals from Yahoo Finance.
     - `fetchNews`: retrieves recent business and market news.
     - `analyze`: builds a structured investment analysis using an LLM when available, or a deterministic fallback otherwise.
     - `decideAndExplain`: turns the analysis into a final recommendation and supporting reasoning.
4. Data and presentation layer
   - The report renderer in [src/components/ResultsCard.tsx](src/components/ResultsCard.tsx) displays the decision, metrics, specialist-agent summaries, and chart.
   - The app also supports Stripe checkout, Supabase-backed history, and PDF export.

### Why this approach works
- It keeps the app simple by using one Next.js backend instead of a separate microservice.
- The workflow is easy to inspect and extend because each stage is explicit.
- The deterministic fallback makes the demo reliable even when external keys are unavailable.

## Key decisions & trade-offs
- Chose a single-app architecture with a server-side research pipeline to reduce operational complexity.
- Used Yahoo Finance for financial data because it is widely available and does not require a paid API key.
- Preferred Tavily for news collection when a key is present because it returns concise, LLM-friendly content.
- Built a deterministic fallback so the experience is still useful in local demos and CI environments.
- Kept the initial version focused on speed and clarity rather than full-scale financial modeling, SEC parsing, or long-running asynchronous workflows.

## Example runs
The examples below are representative outputs from the current deterministic analysis engine and may vary slightly when live LLM providers are enabled.

1. Nvidia (NVDA)
   - Decision: Strong Buy
   - Confidence: 90%
   - Summary: Strong revenue momentum, healthy profitability, and positive market sentiment support a constructive stance.

2. Apple (AAPL)
   - Decision: Buy
   - Confidence: 80%
   - Summary: The business remains solid with stable margins and strong brand strength, though valuation is a moderating factor.

3. Tesla (TSLA)
   - Decision: Hold
   - Confidence: 65%
   - Summary: The company has visible momentum, but competitive and macro risks keep the outlook more balanced than outright bullish.

## What I would improve with more time
- Add streaming of intermediate steps so the UI can show the agent thinking in real time.
- Introduce human-in-the-loop checkpoints for more nuanced analysis.
- Move long-running jobs to a background queue for production deployment and better reliability.
- Add richer financial modeling, SEC filing analysis, and portfolio-style comparisons.

## Bonus: LLM-assisted build log
The project was developed with an LLM-assisted workflow. The key prompts and outcomes were:

1. Prompt: “Help me design a Next.js investment research app with a multi-step reasoning workflow.”
   - Outcome: The initial graph structure was split into financial fetch, news fetch, analysis, and final decision nodes.

2. Prompt: “Make the experience work locally even without API keys.”
   - Outcome: A deterministic fallback was added so the app can still generate structured analysis and recommendations.

3. Prompt: “Add auth, subscriptions, and persistence without overcomplicating the architecture.”
   - Outcome: The app gained Stripe, Supabase, and premium-gating support while keeping the core research flow intact.

4. Prompt: “Polish the results experience so it feels like a real research report.”
   - Outcome: The UI gained specialist-agent summaries, confidence gauges, a stock chart, and PDF export.

## Ambiguity notes
- The first version assumes that a concise set of fundamentals and recent news is enough for a strong prototype.
- Company names and tickers are treated as user-entered input; invalid or ambiguous names are handled gracefully with an error message instead of crashing the flow.
