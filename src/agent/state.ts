import { Annotation } from "@langchain/langgraph";

export const AgentState = Annotation.Root({
  companyName: Annotation<string>(),
  financialData: Annotation<string | null>({
    reducer: (curr, next) => next ?? curr,
    default: () => null,
  }),
  recentNews: Annotation<string | null>({
    reducer: (curr, next) => next ?? curr,
    default: () => null,
  }),
  analysis: Annotation<string | null>({
    reducer: (curr, next) => next ?? curr,
    default: () => null,
  }),
  decision: Annotation<"Invest" | "Pass" | null>({
    reducer: (curr, next) => next ?? curr,
    default: () => null,
  }),
  reasoning: Annotation<string | null>({
    reducer: (curr, next) => next ?? curr,
    default: () => null,
  }),
  error: Annotation<string | null>({
    reducer: (curr, next) => next ?? curr,
    default: () => null,
  }),
});

export type AgentStateType = typeof AgentState.State;
