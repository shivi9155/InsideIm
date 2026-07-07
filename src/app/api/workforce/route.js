import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { NextResponse } from "next/server";

export const maxDuration = 30;

const isUsableKey = (value) => value && !value.startsWith("your_");

const getGeminiApiKey = () => {
  return (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "").trim() || null;
};

const getGeminiModelName = () => {
  return (process.env.GEMINI_MODEL || "gemini-flash-latest").trim();
};

const toNumber = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

async function fetchJson(url) {
  const response = await fetch(url, { next: { revalidate: 3600 } });
  if (!response.ok) {
    throw new Error(`Provider request failed with ${response.status}`);
  }
  return response.json();
}

async function fetchEmployeeGrowthPct(ticker) {
  if (!isUsableKey(process.env.FMP_API_KEY)) return null;

  try {
    const url = `https://financialmodelingprep.com/api/v4/historical/employee_count?symbol=${encodeURIComponent(ticker)}&apikey=${process.env.FMP_API_KEY}`;
    const rows = await fetchJson(url);
    if (!Array.isArray(rows) || rows.length < 2) return null;

    const sorted = rows
      .map((row) => ({ date: row.date, count: toNumber(row.employeeCount ?? row.employees) }))
      .filter((row) => row.count)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    if (sorted.length < 2) return null;
    return ((sorted[0].count - sorted[1].count) / sorted[1].count) * 100;
  } catch {
    return null;
  }
}

async function generateInsight({ ticker, employeeCount, employeeGrowthPct, revenuePerEmployeeM, unemploymentRate }) {
  const fallbackTone = employeeGrowthPct !== null && employeeGrowthPct < 0 ? "margin discipline" : "operating capacity";
  const fallbackLabor = unemploymentRate !== null ? `${unemploymentRate.toFixed(1)}% unemployment` : "current labor conditions";
  const fallbackProductivity = revenuePerEmployeeM !== null ? `$${revenuePerEmployeeM.toFixed(2)}M revenue per employee` : "limited productivity data";
  const fallback = `${ticker}'s ${fallbackTone}, ${fallbackProductivity}, and ${fallbackLabor} suggest labor efficiency is a meaningful swing factor for the stock outlook.`;

  const geminiApiKey = getGeminiApiKey();
  if (!geminiApiKey) return fallback;

  try {
    const model = new ChatGoogleGenerativeAI({
      model: getGeminiModelName(),
      apiKey: geminiApiKey,
      temperature: 0.2,
    });

    const response = await model.invoke(
      `Return exactly one concise sentence connecting this workforce and macro labor data to ${ticker}'s stock outlook: employee count ${employeeCount ?? "unknown"}, YoY employee growth ${employeeGrowthPct ?? "unknown"}%, revenue per employee $${revenuePerEmployeeM ?? "unknown"}M, national unemployment ${unemploymentRate ?? "unknown"}%.`
    );

    return String(response.content).replace(/\s+/g, " ").trim().split(/(?<=[.!?])\s+/)[0] || fallback;
  } catch {
    return fallback;
  }
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const ticker = searchParams.get("ticker")?.trim().toUpperCase();

  if (!ticker) {
    return NextResponse.json({ error: "ticker query param is required." }, { status: 400 });
  }

  try {
    let employeeCount = null;
    let revenue = null;
    let employeeGrowthPct = null;
    let unemploymentSeries = [];

    if (isUsableKey(process.env.FMP_API_KEY)) {
      const profileUrl = `https://financialmodelingprep.com/api/v3/profile/${encodeURIComponent(ticker)}?apikey=${process.env.FMP_API_KEY}`;
      const incomeUrl = `https://financialmodelingprep.com/api/v3/income-statement/${encodeURIComponent(ticker)}?period=annual&limit=1&apikey=${process.env.FMP_API_KEY}`;

      const [profile, income] = await Promise.all([fetchJson(profileUrl), fetchJson(incomeUrl)]);
      employeeCount = toNumber(profile?.[0]?.fullTimeEmployees);
      revenue = toNumber(income?.[0]?.revenue);
      employeeGrowthPct = await fetchEmployeeGrowthPct(ticker);
    }

    if (isUsableKey(process.env.FRED_API_KEY)) {
      const fredUrl = `https://api.stlouisfed.org/fred/series/observations?series_id=UNRATE&api_key=${process.env.FRED_API_KEY}&file_type=json&sort_order=desc&limit=12`;
      const fred = await fetchJson(fredUrl);
      unemploymentSeries = (fred.observations || [])
        .map((observation) => toNumber(observation.value))
        .filter((value) => value !== null)
        .reverse();
    }

    const unemploymentRate = unemploymentSeries.length ? unemploymentSeries[unemploymentSeries.length - 1] : null;
    const revenuePerEmployeeM = employeeCount && revenue ? revenue / employeeCount / 1_000_000 : null;
    const aiInsight = await generateInsight({
      ticker,
      employeeCount,
      employeeGrowthPct,
      revenuePerEmployeeM,
      unemploymentRate,
    });

    return NextResponse.json({
      employeeCount,
      employeeGrowthPct,
      revenuePerEmployeeM,
      unemploymentRate,
      unemploymentSeries,
      aiInsight,
    });
  } catch (error) {
    console.error("Workforce API error:", error);
    return NextResponse.json(
      { error: "Failed to fetch workforce and labor data." },
      { status: 500 }
    );
  }
}
