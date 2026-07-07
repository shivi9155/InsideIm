# AI Investment Research Agent

## Overview
This is an autonomous AI Investment Research Agent built using Next.js and LangGraph.js. Given a company name, it conducts automated research (fetching financials and recent news), analyzes the data to synthesize key investment signals, and makes a definitive "Invest" or "Pass" decision backed by clear reasoning.

## How to run it

### Prerequisites
- Node.js (v18+)
- OpenAI API Key
- Tavily API Key

### Setup Steps
1. Clone or download the repository.
2. Navigate to the project directory: `cd ai-investment-agent`
3. Install dependencies: `npm install`
4. Copy the environment variables example file: `cp .env.example .env.local`
5. Fill in your API keys and checkout settings in the `.env.local` file:
   - `OPENAI_API_KEY`
   - `TAVILY_API_KEY`
   - `STRIPE_SECRET_KEY` (for Checkout)
   - `STRIPE_PRICE_PRO` (price ID for the Pro subscription in Stripe)
   - `NEXT_PUBLIC_STRIPE_ENABLED=true` (required for the Upgrade button)
   - `SUPABASE_URL` and `SUPABASE_KEY` (optional, to persist history)
   - `STRIPE_WEBHOOK_SECRET` (optional — required to verify incoming Stripe webhooks)

   - `FREE_TIER_DAILY_LIMIT` (optional, defaults to `3`) — used server-side to enforce free-tier daily query limits when `SUPABASE` is configured.
   - `NEXT_PUBLIC_FREE_LIMIT` (optional, UI-only display for the Free tier)

   Example `.env.local`:
   ```
   OPENAI_API_KEY=sk-...
   TAVILY_API_KEY=tvly-...
   STRIPE_SECRET_KEY=sk_test_...
   STRIPE_PRICE_PRO=price_...
   NEXT_PUBLIC_STRIPE_ENABLED=true
   SUPABASE_URL=https://xyz.supabase.co
   SUPABASE_KEY=eyJhbGci...
   FREE_TIER_DAILY_LIMIT=3
   NEXT_PUBLIC_FREE_LIMIT=3
   ```

Database schema notes (Supabase)
- `research_history` table: columns `id (pk auto)`, `session_id (text)`, `company_name (text)`, `decision (text)`, `reasoning (text)`, `analysis (json)`, `financial_data (text)`, `agent_reports (text)`, `score (text)`, `created_at (timestamp)`.
- `subscriptions` table: columns `id (pk auto)`, `session_id (text, unique)`, `active (boolean)`, `stripe_payload (text)`, `created_at (timestamp)`.
6. Run the development server: `npm run dev`
7. Open [http://localhost:3000](http://localhost:3000) in your browser.

## How it works

The agent is built using a LangGraph.js state machine on the backend (within a Next.js API route `app/api/research/route.ts`). 

**LangGraph Flow Step-by-Step:**
1. **State**: The graph maintains a state object containing `companyName`, `financialData`, `recentNews`, `analysis`, `decision`, and `reasoning`.
2. **Node 1: `fetchFinancials`**: Uses the `yahoo-finance2` package to fetch market cap, P/E ratio, 52-week highs/lows, and margins.
3. **Node 2: `fetchNews`**: Uses the Tavily Search API to scrape the latest business news and market sentiment.
4. **Node 3: `analyze`**: Uses GPT-4o-mini to synthesize the raw financials and news into structured investment signals (Growth, Risks, Moat, Sentiment).
5. **Node 4: `decideAndExplain`**: Uses GPT-4o-mini with structured outputs (Zod) to read the analysis, make a definitive "Invest" or "Pass" decision, and output the markdown-formatted reasoning.

The frontend is a modern Next.js App Router application styled with Tailwind CSS, utilizing Framer Motion for premium micro-animations.

## Key decisions & trade-offs

- **LangGraph vs LangChain**: Chose LangGraph to explicitly model the cyclical/step-by-step nature of the agent. This makes it easier to debug, extend, and explain each discrete step (fetching data vs. analyzing vs. deciding).
- **Yahoo Finance API (`yahoo-finance2`)**: Used for financials because it requires no API key and provides robust data, making the project easier to setup and evaluate.
- **Tavily Search API**: Chosen over a raw Google Search API because Tavily is explicitly designed for LLMs—it returns clean, extracted content rather than just links.
- **Next.js API Routes**: Chose to run the LangGraph agent entirely within Next.js Serverless API routes. This eliminates the need for a separate Python/Node.js backend, keeping the architecture simple.

## Example runs
*(Placeholder - to be filled after testing)*
1. **Nvidia (NVDA)**
   - Decision: [Invest / Pass]
   - Reasoning: [Brief reasoning summary]
2. **Tesla (TSLA)**
   - Decision: [Invest / Pass]
   - Reasoning: [Brief reasoning summary]

## What I would improve with more time
- **Streaming**: Currently, the UI waits for the entire LangGraph execution to finish. With more time, I would implement `StreamEvents` from LangChain to stream intermediate steps and the final reasoning token-by-token to the frontend.
- **Human-in-the-loop**: Use LangGraph's interrupt capabilities to pause the graph and ask the user if they want to provide additional context before the final decision.
- **Vercel Deployment Compatibility**: The current LangGraph execution is synchronous and might exceed Vercel's hobby tier 10-second serverless function limit for long agents. To fix this, I would use Next.js edge runtime for streaming, or offload the execution to a background job system (like Inngest or Upstash) for production deployments.

## Ambiguity Notes (Assumptions Made)
- **Financial Data Depth**: Assumed that basic metrics (Market Cap, P/E, revenue growth) are sufficient for a take-home MVP rather than deep SEC EDGAR parsing.
- **Company Name Input**: Assumed the user will enter recognizable company names or tickers. If an invalid name is entered, the agent gracefully handles it by returning a "No financial data available" error.
