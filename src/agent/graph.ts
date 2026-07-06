import { StateGraph, START, END } from "@langchain/langgraph";
import { AgentState, AgentStateType } from "./state";
import { fetchFinancials, fetchNews, analyze, decideAndExplain } from "./nodes";

const routeErrors = (state: AgentStateType) => {
  if (state.error) {
    return END;
  }
  return "fetchNews";
};

const routeToAnalyze = (state: AgentStateType) => {
  if (state.error) {
    return END;
  }
  return "analyze";
};

const routeToDecide = (state: AgentStateType) => {
  if (state.error) {
    return END;
  }
  return "decideAndExplain";
};

const routeToEnd = (state: AgentStateType) => {
  return END;
};

const workflow = new StateGraph(AgentState)
  .addNode("fetchFinancials", fetchFinancials)
  .addNode("fetchNews", fetchNews)
  .addNode("analyze", analyze)
  .addNode("decideAndExplain", decideAndExplain)
  
  .addEdge(START, "fetchFinancials")
  .addConditionalEdges("fetchFinancials", routeErrors)
  .addConditionalEdges("fetchNews", routeToAnalyze)
  .addConditionalEdges("analyze", routeToDecide)
  .addConditionalEdges("decideAndExplain", routeToEnd);

export const investmentAgentGraph = workflow.compile();
