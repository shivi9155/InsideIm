import { motion } from "framer-motion";
import { TrendingUp, AlertTriangle, ShieldCheck, Activity, LineChart, FileText } from "lucide-react";
import ReactMarkdown from 'react-markdown';

type ResultsData = {
  decision: "Invest" | "Pass";
  reasoning: string;
  analysis: string;
  financialData: string;
};

export function ResultsCard({ data }: { data: ResultsData }) {
  const isInvest = data.decision === "Invest";

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="w-full max-w-4xl mx-auto space-y-8 mt-12"
    >
      {/* Top Banner Decision */}
      <div className={`relative overflow-hidden rounded-3xl border ${isInvest ? 'border-emerald-500/30' : 'border-rose-500/30'} p-8 shadow-2xl`}>
        <div className={`absolute inset-0 bg-gradient-to-br ${isInvest ? 'from-emerald-900/40 to-emerald-900/10' : 'from-rose-900/40 to-rose-900/10'}`} />
        <div className="relative flex flex-col items-center text-center space-y-4">
          <span className="text-zinc-400 text-sm font-semibold tracking-widest uppercase">Verdict</span>
          <h2 className={`text-6xl font-black tracking-tight ${isInvest ? 'text-emerald-400' : 'text-rose-400'}`}>
            {data.decision.toUpperCase()}
          </h2>
        </div>
      </div>

      {/* Reasoning Section */}
      <div className="bg-zinc-900/50 rounded-3xl border border-zinc-800 p-8 backdrop-blur-sm">
        <div className="flex items-center space-x-3 mb-6">
          <FileText className="text-blue-400" />
          <h3 className="text-2xl font-bold text-white">Investment Reasoning</h3>
        </div>
        <div className="prose prose-invert max-w-none text-zinc-300 prose-headings:text-white prose-a:text-blue-400">
          <ReactMarkdown>{data.reasoning}</ReactMarkdown>
        </div>
      </div>

      {/* Analysis Tabs or Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-zinc-900/50 rounded-3xl border border-zinc-800 p-8 backdrop-blur-sm">
          <div className="flex items-center space-x-3 mb-4">
            <Activity className="text-purple-400" />
            <h3 className="text-xl font-bold text-white">Detailed Analysis</h3>
          </div>
          <div className="prose prose-invert prose-sm max-w-none text-zinc-400 h-64 overflow-y-auto pr-4 scrollbar-thin scrollbar-thumb-zinc-700">
            <ReactMarkdown>{data.analysis}</ReactMarkdown>
          </div>
        </div>

        <div className="bg-zinc-900/50 rounded-3xl border border-zinc-800 p-8 backdrop-blur-sm">
          <div className="flex items-center space-x-3 mb-4">
            <LineChart className="text-amber-400" />
            <h3 className="text-xl font-bold text-white">Raw Financial Data</h3>
          </div>
          <pre className="text-xs text-zinc-400 overflow-y-auto h-64 pr-4 scrollbar-thin scrollbar-thumb-zinc-700 bg-zinc-950 p-4 rounded-xl border border-zinc-800">
            {data.financialData || "No financial data available."}
          </pre>
        </div>
      </div>
    </motion.div>
  );
}
