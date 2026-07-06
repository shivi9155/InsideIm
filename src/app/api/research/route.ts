import { NextResponse } from "next/server";
import { investmentAgentGraph } from "@/agent/graph";

// Allow up to 60 seconds for the LangGraph multi-step pipeline on Vercel
export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const { companyName } = await request.json();

    if (!companyName || typeof companyName !== "string") {
      return NextResponse.json(
        { error: "companyName is required and must be a string." },
        { status: 400 }
      );
    }

    if (!process.env.GOOGLE_API_KEY) {
      return NextResponse.json(
        { error: "GOOGLE_API_KEY is missing. Please check your environment variables." },
        { status: 500 }
      );
    }

    const initialState = {
      companyName,
      financialData: null,
      recentNews: null,
      analysis: null,
      decision: null,
      reasoning: null,
      error: null,
    };

    // Run the graph
    const finalState = await investmentAgentGraph.invoke(initialState);

    if (finalState.error) {
      return NextResponse.json(
        { error: finalState.error },
        { status: 500 }
      );
    }

    return NextResponse.json({
      decision: finalState.decision,
      reasoning: finalState.reasoning,
      analysis: finalState.analysis,
      financialData: finalState.financialData,
    });
  } catch (error: any) {
    console.error("API Route Error:", error);
    return NextResponse.json(
      { error: "An unexpected error occurred during the research process." },
      { status: 500 }
    );
  }
}
