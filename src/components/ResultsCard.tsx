'use client';

import { motion } from "framer-motion";
import {
  Activity, Bot, FileText, LineChart, TrendingDown, TrendingUp,
  Download, AlertTriangle, CheckCircle, Target, Globe, DollarSign,
  BarChart2, Shield, Newspaper, Brain, ArrowUpRight, ArrowDownRight,
  Minus, Clock
} from "lucide-react";
import * as React from "react";
import ReactMarkdown from 'react-markdown';
import PriceChart from "./PriceChart";
import { exportReportToPDF } from "@/lib/pdfExport";

export type AgentReport = {
  id: string;
  name: string;
  verdict: "Bullish" | "Neutral" | "Bearish";
  confidence: number;
  summary: string;
};

export type ResultsData = {
  decision: string;
  reasoning: string;
  analysis: any;
  financialData: any;
  agentReports?: AgentReport[];
  score?: {
    stance: "Bullish" | "Neutral" | "Bearish";
    confidence: number;
    risk: number;
  };
};

// ─── Helpers ────────────────────────────────────────────────────────────────

function verdictClasses(verdict: string) {
  if (verdict === "Bullish" || verdict === "Strong Buy" || verdict === "Buy") return "border-emerald-500/30 text-emerald-300 bg-emerald-500/10";
  if (verdict === "Bearish" || verdict === "Sell" || verdict === "Reduce") return "border-rose-500/30 text-rose-300 bg-rose-500/10";
  return "border-amber-500/30 text-amber-300 bg-amber-500/10";
}

function decisionConfig(decision: string) {
  switch (decision) {
    case "Strong Buy": return { color: "text-emerald-400", border: "border-emerald-500/30", bg: "from-emerald-900/40 to-emerald-900/10", icon: <ArrowUpRight className="w-5 h-5" /> };
    case "Buy": return { color: "text-emerald-300", border: "border-emerald-500/20", bg: "from-emerald-900/30 to-emerald-900/5", icon: <ArrowUpRight className="w-5 h-5" /> };
    case "Hold": return { color: "text-amber-300", border: "border-amber-500/20", bg: "from-amber-900/30 to-amber-900/5", icon: <Minus className="w-5 h-5" /> };
    case "Reduce": return { color: "text-orange-300", border: "border-orange-500/20", bg: "from-orange-900/30 to-orange-900/5", icon: <ArrowDownRight className="w-5 h-5" /> };
    case "Sell": return { color: "text-rose-400", border: "border-rose-500/30", bg: "from-rose-900/40 to-rose-900/10", icon: <ArrowDownRight className="w-5 h-5" /> };
    default: return { color: "text-amber-300", border: "border-amber-500/20", bg: "from-amber-900/30 to-amber-900/5", icon: <Minus className="w-5 h-5" /> };
  }
}

function parseFinancial(data: any) {
  try {
    return typeof data === 'string' ? JSON.parse(data || '{}') : (data || {});
  } catch { return {}; }
}

function MetricRow({ label, value, highlight }: { label: string; value: string | null; highlight?: boolean }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-zinc-800/50 last:border-0">
      <span className="text-xs text-zinc-500">{label}</span>
      <span className={`text-sm font-semibold ${highlight ? 'text-cyan-300' : 'text-white'}`}>{value || 'N/A'}</span>
    </div>
  );
}

function SectionHeader({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <div className="flex items-center gap-3 mb-5 pb-3 border-b border-zinc-800/70">
      <div className="grid size-9 place-items-center rounded-xl bg-zinc-950 border border-zinc-800">
        {icon}
      </div>
      <h3 className="text-xl font-bold text-white">{title}</h3>
    </div>
  );
}

function ConfidenceGauge({ value, label, color }: { value: number; label: string; color: string }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-zinc-800 bg-zinc-950/70 p-4">
      <div className="relative size-20 shrink-0">
        <svg className="-rotate-90 size-20" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="42" stroke="currentColor" strokeWidth="10" className="text-zinc-800" fill="none" />
          <motion.circle
            cx="50" cy="50" r="42"
            stroke="currentColor" strokeWidth="10" strokeLinecap="round"
            className={color} fill="none"
            strokeDasharray="264"
            initial={{ strokeDashoffset: 264 }}
            animate={{ strokeDashoffset: 264 - (264 * value) / 100 }}
            transition={{ duration: 1.2, ease: "easeOut" }}
          />
        </svg>
        <span className="absolute inset-0 grid place-items-center text-sm font-black text-white">{value}%</span>
      </div>
      <div>
        <p className="text-xs uppercase tracking-[0.15em] text-zinc-500">{label}</p>
        <p className="text-sm font-semibold text-zinc-300 mt-0.5">{label === "Risk" ? "Portfolio caution" : "Signal strength"}</p>
      </div>
    </div>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export function ResultsCard({ data, companyName }: { data: ResultsData; companyName?: string }) {
  const [isPdfLoading, setIsPdfLoading] = React.useState(false);
  const [pdfError, setPdfError] = React.useState<string | null>(null);
  const fd = parseFinancial(data.financialData);
  const analysis = data.analysis || {};
  const score = data.score ?? { stance: "Neutral" as const, confidence: 70, risk: 50 };
  const cfg = decisionConfig(data.decision || "Hold");
  const ticker = (fd.symbol || '').toUpperCase();
  const name = companyName || ticker || 'Company';

  const handleExportPDF = async () => {
    setIsPdfLoading(true);
    setPdfError(null);
    try {
      await exportReportToPDF('investment-report-content', name);
    } catch (err: any) {
      const errorMsg = err.message || 'PDF export failed. Please try again.';
      console.error('PDF Export Error:', err);
      setPdfError(errorMsg);
      // Auto-clear error after 5 seconds
      setTimeout(() => setPdfError(null), 5000);
    } finally {
      setIsPdfLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="w-full max-w-5xl mx-auto space-y-8 mt-12"
    >
      {/* PDF Export Button */}
      <div className="flex justify-end items-center gap-3">
        {pdfError && <span className="text-xs text-rose-400">{pdfError}</span>}
        <button
          id="pdf-export-btn"
          className="pdf-exclude inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:from-cyan-400 hover:to-blue-500 active:scale-95 disabled:opacity-60"
          onClick={handleExportPDF}
          disabled={isPdfLoading}
        >
          <Download className="w-4 h-4" />
          {isPdfLoading ? 'Generating PDF…' : 'Download PDF Report'}
        </button>
      </div>

      {/* Report Content Wrapper (for PDF capture) */}
      <div id="investment-report-content" className="space-y-8">

        {/* ── 1. Verdict Banner ─────────────────────────── */}
        <div className={`relative overflow-hidden rounded-3xl border ${cfg.border} p-8 shadow-2xl backdrop-blur-xl`}>
          <div className={`absolute inset-0 bg-gradient-to-br ${cfg.bg}`} />
          <div className="relative grid gap-8 md:grid-cols-[1fr_1.4fr] md:items-center">
            <div className="text-center md:text-left space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-zinc-700 bg-zinc-900/60 px-3 py-1 text-xs text-zinc-400 uppercase tracking-widest">
                <Clock className="w-3 h-3" />
                AI Synthesized — {new Date().toLocaleDateString('en-US', { dateStyle: 'medium' })}
              </div>
              <div className="flex items-center justify-center md:justify-start gap-3">
                <span className={`${cfg.color}`}>{cfg.icon}</span>
                <h2 className={`text-5xl md:text-6xl font-black tracking-tight ${cfg.color}`}>
                  {(data.decision || 'Hold').toUpperCase()}
                </h2>
              </div>
              <p className="text-zinc-400 text-sm">{name} · {ticker}</p>
              <div className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm ${verdictClasses(score.stance)}`}>
                {score.stance === "Bearish" ? <TrendingDown size={14} /> : <TrendingUp size={14} />}
                {score.stance} market signal
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <ConfidenceGauge value={score.confidence} label="Confidence" color="stroke-emerald-400" />
              <ConfidenceGauge value={score.risk} label="Risk" color="stroke-rose-400" />
            </div>
          </div>
        </div>

        {/* ── 2. Specialist Agent Reports ───────────────── */}
        {!!data.agentReports?.length && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {data.agentReports.map((agent, idx) => (
              <motion.div
                key={agent.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.08 }}
                className="rounded-2xl border border-zinc-800 bg-zinc-900/55 p-5 backdrop-blur-xl"
              >
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="flex items-center gap-3">
                    <div className="grid size-9 place-items-center rounded-xl bg-zinc-950 border border-zinc-800">
                      <Bot className="size-4 text-cyan-300" />
                    </div>
                    <div>
                      <p className="font-semibold text-white text-sm">{agent.name}</p>
                      <p className="text-xs text-zinc-500">{agent.confidence}% confidence</p>
                    </div>
                  </div>
                  <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${verdictClasses(agent.verdict)}`}>
                    {agent.verdict}
                  </span>
                </div>
                <p className="text-sm leading-6 text-zinc-300">{agent.summary}</p>
              </motion.div>
            ))}
          </div>
        )}

        {/* ── 3. Company Overview ───────────────────────── */}
        {analysis.companyOverview && (
          <div className="bg-zinc-900/50 rounded-3xl border border-zinc-800 p-8 backdrop-blur-sm">
            <SectionHeader icon={<Globe className="text-blue-400 size-5" />} title="Company Overview" />
            <p className="text-zinc-300 text-sm leading-relaxed mb-6">{analysis.companyOverview.businessSummary}</p>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {[
                { label: 'Industry', value: analysis.companyOverview.industry },
                { label: 'Sector', value: analysis.companyOverview.sector },
                { label: 'Market Cap', value: analysis.companyOverview.marketCap },
                { label: 'CEO', value: analysis.companyOverview.ceo },
                { label: 'Headquarters', value: analysis.companyOverview.headquarters },
              ].map(item => (
                <div key={item.label} className="rounded-xl border border-zinc-800 bg-zinc-950/50 p-3">
                  <p className="text-[10px] uppercase tracking-widest text-zinc-500 mb-1">{item.label}</p>
                  <p className="text-sm font-semibold text-white">{item.value || 'N/A'}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── 4. Interactive Stock Chart ────────────────── */}
        {ticker && (
          <PriceChart
            symbol={ticker}
            initialSeries={fd.priceSeries || []}
          />
        )}

        {/* ── 5. Financial Analysis ─────────────────────── */}
        {analysis.financialAnalysis && (
          <div className="bg-zinc-900/50 rounded-3xl border border-zinc-800 p-8 backdrop-blur-sm">
            <SectionHeader icon={<DollarSign className="text-emerald-400 size-5" />} title="Financial Analysis" />
            <div className="grid md:grid-cols-2 gap-8">
              <div className="space-y-3">
                <p className="text-sm text-zinc-400 leading-relaxed">{analysis.financialAnalysis.growthMetrics}</p>
                <p className="text-sm text-zinc-400 leading-relaxed">{analysis.financialAnalysis.profitability}</p>
                <p className="text-sm text-zinc-400 leading-relaxed">{analysis.financialAnalysis.leverage}</p>
                <p className="text-sm text-zinc-400 leading-relaxed">{analysis.financialAnalysis.cashFlow}</p>
              </div>
              <div className="rounded-2xl border border-zinc-800 bg-zinc-950/50 p-4 space-y-1">
                {analysis.financialAnalysis.metricsTable && Object.entries(analysis.financialAnalysis.metricsTable).map(([key, val]: [string, any]) => (
                  <MetricRow
                    key={key}
                    label={key.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase())}
                    value={val}
                    highlight={['peRatio', 'roe', 'freeCashFlow'].includes(key)}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── 6. Valuation ─────────────────────────────── */}
        {analysis.valuation && (
          <div className="bg-zinc-900/50 rounded-3xl border border-zinc-800 p-8 backdrop-blur-sm">
            <SectionHeader icon={<Target className="text-purple-400 size-5" />} title="Valuation" />
            <div className="flex items-start gap-6">
              <div className={`shrink-0 rounded-2xl px-5 py-4 text-center font-black text-lg border ${
                analysis.valuation.status === 'Undervalued' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' :
                analysis.valuation.status === 'Overvalued' ? 'bg-rose-500/10 border-rose-500/30 text-rose-300' :
                'bg-amber-500/10 border-amber-500/30 text-amber-300'
              }`}>
                {analysis.valuation.status}
              </div>
              <p className="text-zinc-300 text-sm leading-relaxed">{analysis.valuation.reasoning}</p>
            </div>
          </div>
        )}

        {/* ── 7. Technical Analysis ─────────────────────── */}
        {analysis.technicalAnalysis && (
          <div className="bg-zinc-900/50 rounded-3xl border border-zinc-800 p-8 backdrop-blur-sm">
            <SectionHeader icon={<BarChart2 className="text-cyan-400 size-5" />} title="Technical Analysis" />
            <p className="text-sm text-zinc-400 mb-6 leading-relaxed">{analysis.technicalAnalysis.indicatorsSummary}</p>
            <div className="grid md:grid-cols-2 gap-6">
              {/* Support / Resistance */}
              <div className="space-y-3">
                <div>
                  <p className="text-xs uppercase tracking-widest text-zinc-500 mb-2">Support Levels</p>
                  <div className="flex flex-wrap gap-2">
                    {(analysis.technicalAnalysis.supportLevels || []).map((s: string, i: number) => (
                      <span key={i} className="rounded-full bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 text-xs text-emerald-300">{s}</span>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-widest text-zinc-500 mb-2">Resistance Levels</p>
                  <div className="flex flex-wrap gap-2">
                    {(analysis.technicalAnalysis.resistanceLevels || []).map((r: string, i: number) => (
                      <span key={i} className="rounded-full bg-rose-500/10 border border-rose-500/30 px-3 py-1 text-xs text-rose-300">{r}</span>
                    ))}
                  </div>
                </div>
              </div>
              {/* Indicators Table */}
              <div className="rounded-2xl border border-zinc-800 bg-zinc-950/50 p-4 space-y-1">
                {analysis.technicalAnalysis.indicatorsTable && Object.entries(analysis.technicalAnalysis.indicatorsTable).map(([key, val]: [string, any]) => (
                  <MetricRow key={key} label={key.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase())} value={val} />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── 8. News & Sentiment ───────────────────────── */}
        {analysis.newsSentiment && (
          <div className="bg-zinc-900/50 rounded-3xl border border-zinc-800 p-8 backdrop-blur-sm">
            <SectionHeader icon={<Newspaper className="text-yellow-400 size-5" />} title="News & Sentiment Analysis" />
            <div className="mb-6 flex flex-col md:flex-row items-start gap-6">
              <div className={`flex-shrink-0 rounded-2xl p-5 text-center border ${verdictClasses(analysis.newsSentiment.overallSentiment)}`}>
                <div className="text-3xl font-black">{analysis.newsSentiment.sentimentScore}%</div>
                <div className="text-xs uppercase tracking-widest mt-1">{analysis.newsSentiment.overallSentiment}</div>
              </div>
              <p className="text-zinc-300 text-sm leading-relaxed flex-1">{analysis.newsSentiment.impactAnalysis}</p>
            </div>

            {/* Positives & Negatives */}
            <div className="grid md:grid-cols-2 gap-4 mb-6">
              <div>
                <p className="text-xs uppercase tracking-widest text-emerald-400 mb-3 flex items-center gap-1.5"><CheckCircle className="w-3 h-3" /> Positive Signals</p>
                <ul className="space-y-2">
                  {(analysis.newsSentiment.positiveNewsPoints || []).map((pt: string, i: number) => (
                    <li key={i} className="text-sm text-zinc-300 flex items-start gap-2"><span className="text-emerald-400 mt-0.5 shrink-0">+</span>{pt}</li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="text-xs uppercase tracking-widest text-rose-400 mb-3 flex items-center gap-1.5"><AlertTriangle className="w-3 h-3" /> Risk Signals</p>
                <ul className="space-y-2">
                  {(analysis.newsSentiment.negativeNewsPoints || []).map((pt: string, i: number) => (
                    <li key={i} className="text-sm text-zinc-300 flex items-start gap-2"><span className="text-rose-400 mt-0.5 shrink-0">–</span>{pt}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Article Cards */}
            {analysis.newsSentiment.articles?.length > 0 && (
              <div className="space-y-3">
                <p className="text-xs uppercase tracking-widest text-zinc-500">Recent Headlines</p>
                {analysis.newsSentiment.articles.slice(0, 8).map((a: any, i: number) => (
                  <div key={i} className="flex items-start gap-4 rounded-xl border border-zinc-800 bg-zinc-950/60 p-3">
                    <div className="shrink-0 mt-0.5">
                      <span className={`inline-block w-2 h-2 rounded-full ${
                        a.sentiment === 'Bullish' ? 'bg-emerald-400' :
                        a.sentiment === 'Bearish' ? 'bg-rose-400' : 'bg-amber-400'
                      }`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-white truncate">{a.title}</p>
                      <p className="text-xs text-zinc-500 mt-0.5">{a.source} · {a.date ? new Date(a.date).toLocaleDateString() : 'Recent'} · Score: {a.sentimentScore}%</p>
                    </div>
                    <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${verdictClasses(a.sentiment)}`}>{a.sentiment}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── 9. Business Quality ───────────────────────── */}
        {analysis.businessQuality && (
          <div className="bg-zinc-900/50 rounded-3xl border border-zinc-800 p-8 backdrop-blur-sm">
            <SectionHeader icon={<Shield className="text-indigo-400 size-5" />} title="Business Quality" />
            <div className="grid md:grid-cols-2 gap-4">
              {Object.entries(analysis.businessQuality).map(([key, val]: [string, any]) => (
                <div key={key} className="rounded-xl border border-zinc-800 bg-zinc-950/50 p-4">
                  <p className="text-xs uppercase tracking-widest text-zinc-500 mb-1.5">{key.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase())}</p>
                  <p className="text-sm text-zinc-300 leading-relaxed">{val}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── 10. Risk Analysis ─────────────────────────── */}
        {analysis.riskAnalysis && (
          <div className="bg-zinc-900/50 rounded-3xl border border-zinc-800 p-8 backdrop-blur-sm">
            <SectionHeader icon={<AlertTriangle className="text-orange-400 size-5" />} title="Risk Analysis" />
            <div className="grid md:grid-cols-2 gap-4">
              {Object.entries(analysis.riskAnalysis).map(([key, val]: [string, any]) => (
                <div key={key} className="rounded-xl border border-orange-500/10 bg-orange-500/5 p-4">
                  <p className="text-xs uppercase tracking-widest text-orange-400/70 mb-1.5">{key.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase())}</p>
                  <p className="text-sm text-zinc-300 leading-relaxed">{val}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── 11. Investment Thesis ─────────────────────── */}
        {analysis.thesis && (
          <div className="bg-zinc-900/50 rounded-3xl border border-zinc-800 p-8 backdrop-blur-sm">
            <SectionHeader icon={<Brain className="text-violet-400 size-5" />} title="Investment Thesis" />
            <div className="space-y-6">
              {analysis.thesis.whyBuy?.length > 0 && (
                <div>
                  <p className="text-sm font-bold text-emerald-400 mb-3 flex items-center gap-2"><CheckCircle className="w-4 h-4" />Why Buy?</p>
                  <ul className="space-y-2">
                    {analysis.thesis.whyBuy.map((pt: string, i: number) => (
                      <li key={i} className="text-sm text-zinc-300 flex items-start gap-2"><span className="text-emerald-400 shrink-0">✓</span>{pt}</li>
                    ))}
                  </ul>
                </div>
              )}
              {analysis.thesis.whyHold?.length > 0 && (
                <div>
                  <p className="text-sm font-bold text-amber-400 mb-3 flex items-center gap-2"><Minus className="w-4 h-4" />Why Hold?</p>
                  <ul className="space-y-2">
                    {analysis.thesis.whyHold.map((pt: string, i: number) => (
                      <li key={i} className="text-sm text-zinc-300 flex items-start gap-2"><span className="text-amber-400 shrink-0">→</span>{pt}</li>
                    ))}
                  </ul>
                </div>
              )}
              {analysis.thesis.whyAvoidOrSell?.length > 0 && (
                <div>
                  <p className="text-sm font-bold text-rose-400 mb-3 flex items-center gap-2"><AlertTriangle className="w-4 h-4" />Why Avoid / Sell?</p>
                  <ul className="space-y-2">
                    {analysis.thesis.whyAvoidOrSell.map((pt: string, i: number) => (
                      <li key={i} className="text-sm text-zinc-300 flex items-start gap-2"><span className="text-rose-400 shrink-0">✗</span>{pt}</li>
                    ))}
                  </ul>
                </div>
              )}
              {analysis.thesis.outlook3to5Years && (
                <div className="rounded-2xl border border-violet-500/20 bg-violet-500/5 p-5">
                  <p className="text-xs uppercase tracking-widest text-violet-400 mb-2">3–5 Year Long-Term Outlook</p>
                  <p className="text-sm text-zinc-300 leading-relaxed">{analysis.thesis.outlook3to5Years}</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── 12. AI Recommendation ─────────────────────── */}
        {analysis.recommendation && (
          <div className={`relative overflow-hidden rounded-3xl border ${cfg.border} p-8 backdrop-blur-xl`}>
            <div className={`absolute inset-0 bg-gradient-to-br ${cfg.bg}`} />
            <div className="relative">
              <SectionHeader icon={<Activity className={`size-5 ${cfg.color}`} />} title="AI Final Recommendation" />
              <div className="flex flex-col md:flex-row items-start gap-6">
                <div className="shrink-0 text-center">
                  <div className={`text-4xl font-black ${cfg.color} mb-1`}>{analysis.recommendation.verdict}</div>
                  <div className="text-zinc-400 text-xs">Confidence</div>
                  <div className="text-2xl font-black text-white">{analysis.recommendation.confidenceScore}%</div>
                </div>
                <div className="flex-1">
                  <p className="text-zinc-300 text-sm leading-relaxed">{analysis.recommendation.reasoning}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── 13. Reasoning (fallback for old format) ───── */}
        {!analysis.recommendation && data.reasoning && (
          <div className="bg-zinc-900/50 rounded-3xl border border-zinc-800 p-8 backdrop-blur-sm">
            <SectionHeader icon={<FileText className="text-blue-400 size-5" />} title="Investment Reasoning" />
            <div className="prose prose-invert max-w-none text-zinc-300 prose-headings:text-white prose-a:text-blue-400">
              <ReactMarkdown>{data.reasoning}</ReactMarkdown>
            </div>
          </div>
        )}

      </div>{/* end #investment-report-content */}
    </motion.div>
  );
}
