import { Annotation } from "@langchain/langgraph";

export const AgentState = Annotation.Root({
  companyName: Annotation<string>(),
  financialData: Annotation<any | null>({
    reducer: (curr, next) => next ?? curr,
    default: () => null,
  }),
  recentNews: Annotation<any | null>({
    reducer: (curr, next) => next ?? curr,
    default: () => null,
  }),
  analysis: Annotation<any | null>({
    reducer: (curr, next) => next ?? curr,
    default: () => null,
  }),
  decision: Annotation<string | null>({
    reducer: (curr, next) => next ?? curr,
    default: () => null,
  }),
  reasoning: Annotation<string | null>({
    reducer: (curr, next) => next ?? curr,
    default: () => null,
  }),
  agentReports: Annotation<AgentReport[] | null>({
    reducer: (curr, next) => next ?? curr,
    default: () => null,
  }),
  score: Annotation<InvestmentScore | null>({
    reducer: (curr, next) => next ?? curr,
    default: () => null,
  }),
  error: Annotation<string | null>({
    reducer: (curr, next) => next ?? curr,
    default: () => null,
  }),
  analysisValidationError: Annotation<string | null>({
    reducer: (curr, next) => next ?? curr,
    default: () => null,
  }),
});

export type AgentStateType = typeof AgentState.State;

export type AgentId = "technical" | "fundamentals" | "sentiment" | "synthesizer";

export type AgentReport = {
  id: AgentId;
  name: string;
  verdict: "Bullish" | "Neutral" | "Bearish";
  confidence: number;
  summary: string;
};

export type InvestmentScore = {
  stance: "Bullish" | "Neutral" | "Bearish";
  confidence: number;
  risk: number;
};
