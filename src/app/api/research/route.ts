import { NextResponse } from "next/server";
import { investmentAgentGraph } from "@/agent/graph";
import { analyze, decideAndExplain, fetchFinancials, fetchNews } from "@/agent/nodes";
import { AgentStateType } from "@/agent/state";
import { getAuthUser, checkUserPremium } from "@/lib/authHelper";
import { createSupabaseClient } from "@/lib/supabaseClient";
import { cookies } from "next/headers";

// Allow up to 60 seconds for the LangGraph multi-step pipeline on Vercel
export const maxDuration = 60;

function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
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

async function runResearchPipeline(initialState: AgentStateType, user: any, companyName: string, isSupabaseConfigured: boolean): Promise<AgentStateType> {
  let state = initialState;

  console.log("Research pipeline: stage=fetchFinancials");
  state = {
    ...state,
    ...(await withTimeout(fetchFinancials(state), 15000, "Fetching market data timed out. Please try again.")),
  };
  if (state.error) throw new Error(state.error);
  console.log("Research pipeline: fetched financials");

  console.log("Research pipeline: stage=fetchNews");
  state = {
    ...state,
    ...(await withTimeout(fetchNews(state), 15000, "Fetching news timed out. Please try again.")),
  };
  if (state.error) throw new Error(state.error);
  console.log("Research pipeline: fetched news");

  console.log("Research pipeline: stage=analyze");
  state = {
    ...state,
    ...(await analyze(state)),
  };
  if (state.error) throw new Error(state.error);
  console.log("Research pipeline: completed analysis");

  console.log("Research pipeline: stage=decideAndExplain");
  state = {
    ...state,
    ...(await withTimeout(decideAndExplain(state), 10000, "Decision synthesis timed out. Please try again.")),
  };
  if (state.error) throw new Error(state.error);
  console.log("Research pipeline: completed decision synthesis");

  try {
    if (isSupabaseConfigured) {
      const supabase = createSupabaseClient();
      const payload = {
        user_id: user.id,
        company_name: companyName,
        decision: state.decision,
        reasoning: state.reasoning,
        analysis: typeof state.analysis === "object" ? state.analysis : JSON.parse(state.analysis || "{}"),
        financial_data: typeof state.financialData === "string" ? state.financialData : JSON.stringify(state.financialData),
        agent_reports: state.agentReports ? JSON.stringify(state.agentReports) : null,
        score: state.score ? JSON.stringify(state.score) : null,
        created_at: new Date().toISOString(),
      };
      await supabase.from("research_history").insert([payload]);
    }
  } catch (dbErr) {
    console.warn("Failed to persist research history inside pipeline:", dbErr);
  }

  return state;
}

export async function POST(request: Request) {
  try {
    // 1. Authenticate the User
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json(
        { error: "Authentication required. Please register or log in to analyze companies." },
        { status: 401 }
      );
    }

    const bodyJson = await request.json();
    const { companyName } = bodyJson || {};

    if (!companyName || typeof companyName !== "string") {
      return NextResponse.json(
        { error: "companyName is required and must be a string." },
        { status: 400 }
      );
    }

    console.log(`Research API: user=${user.email} (ID=${user.id}) companyName=${companyName}`);

    const isSupabaseConfigured = !!(process.env.SUPABASE_URL && process.env.SUPABASE_KEY);
    const isPremium = await checkUserPremium(user.id);
    const freeLimit = 2; // 2 company searches per day limit
    console.log("Research API: supabase configured=", isSupabaseConfigured, "isPremium=", isPremium);

    const cookieStore = await cookies();

    // 2. Enforce Daily Quota (Skip if Premium)
    if (!isPremium) {
      if (isSupabaseConfigured) {
        // Enforce quota via Supabase
        const supabase = createSupabaseClient();
        const todayStart = new Date();
        todayStart.setUTCHours(0, 0, 0, 0);

        const { data: rows, error: countError } = await supabase
          .from("research_history")
          .select("id")
          .eq("user_id", user.id)
          .gte("created_at", todayStart.toISOString());

        if (countError) {
          console.warn("Supabase count check error:", countError.message);
        }

        const count = Array.isArray(rows) ? rows.length : 0;
        if (count >= freeLimit) {
          return NextResponse.json(
            { error: "You have reached your free daily limit of 2 company analyses. Upgrade to Premium for unlimited access." },
            { status: 402 }
          );
        }
      } else {
        // Enforce quota via Demo Cookies per user
        const demoSearchesVal = cookieStore.get("demo-searches")?.value;
        let demoSearchesRecord: Record<string, number[]> = {};
        if (demoSearchesVal) {
          try {
            demoSearchesRecord = JSON.parse(demoSearchesVal);
          } catch {}
        }

        const userId = user.id;
        const now = Date.now();
        const userSearches = (demoSearchesRecord[userId] || []).filter(
          (timestamp) => now - timestamp < 24 * 60 * 60 * 1000
        );

        if (userSearches.length >= freeLimit) {
          return NextResponse.json(
            { error: "You have reached your free daily limit of 2 company analyses. Upgrade to Premium for unlimited access." },
            { status: 402 }
          );
        }

        // Increment the count for this user before processing search
        userSearches.push(now);
        demoSearchesRecord[userId] = userSearches;
        cookieStore.set("demo-searches", JSON.stringify(demoSearchesRecord), {
          path: "/",
          maxAge: 60 * 60 * 24, // 24h
        });
      }
    }

    const initialState: AgentStateType = {
      companyName,
      financialData: null,
      recentNews: null,
      analysis: null,
      decision: null,
      reasoning: null,
      agentReports: null,
      score: null,
      error: null,
    } as any;

    // Non-streaming pipeline
    const finalState = await runResearchPipeline(initialState, user, companyName, isSupabaseConfigured);
    console.log("Research API: finalState after pipeline", { decision: finalState.decision, error: finalState.error });

    if (finalState.error) {
      return NextResponse.json({ error: finalState.error }, { status: 500 });
    }

    // Persist search history for non-streamed request
    try {
      if (isSupabaseConfigured) {
        const supabase = createSupabaseClient();
        const payload = {
          user_id: user.id,
          company_name: companyName,
          decision: finalState.decision,
          reasoning: finalState.reasoning,
          analysis: typeof finalState.analysis === "object" ? finalState.analysis : JSON.parse(finalState.analysis || "{}"),
          financial_data: typeof finalState.financialData === "string" ? finalState.financialData : JSON.stringify(finalState.financialData),
          agent_reports: finalState.agentReports ? JSON.stringify(finalState.agentReports) : null,
          score: finalState.score ? JSON.stringify(finalState.score) : null,
          created_at: new Date().toISOString(),
        };
        await supabase.from("research_history").insert([payload]);
      }
    } catch (e) {
      console.warn("Failed to persist history:", e);
    }

    return NextResponse.json({
      decision: finalState.decision,
      reasoning: finalState.reasoning,
      analysis: finalState.analysis,
      analysisValidationError: finalState.analysisValidationError || null,
      financialData: finalState.financialData,
      agentReports: finalState.agentReports,
      score: finalState.score,
    });
  } catch (error: unknown) {
    console.error("API Route Error:", error);
    const message = error instanceof Error ? error.message : "An unexpected error occurred during the research process.";
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
