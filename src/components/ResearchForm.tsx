import { useState } from "react";
import { Search, Loader2, Sparkles } from "lucide-react";
import { motion } from "framer-motion";

const suggestions = [
  { symbol: "NVDA", name: "NVIDIA" },
  { symbol: "MSFT", name: "Microsoft" },
  { symbol: "TSLA", name: "Tesla" },
  { symbol: "AAPL", name: "Apple" },
  { symbol: "GOOGL", name: "Alphabet" },
];

export function ResearchForm({ onSubmit, isLoading }: { onSubmit: (company: string) => void; isLoading: boolean }) {
  const [company, setCompany] = useState("");
  const matches = company.trim()
    ? suggestions.filter((item) => `${item.symbol} ${item.name}`.toLowerCase().includes(company.toLowerCase())).slice(0, 3)
    : suggestions.slice(0, 3);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (company.trim()) {
      onSubmit(company.trim());
    }
  };

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-2xl mx-auto relative group">
      <div className="absolute -inset-1 bg-gradient-to-r from-cyan-400 via-emerald-400 to-fuchsia-500 rounded-2xl blur opacity-25 group-hover:opacity-45 transition duration-700"></div>
      <div className="relative flex items-center w-full h-16 bg-zinc-950/95 rounded-2xl border border-zinc-800 focus-within:border-cyan-400/50 shadow-2xl overflow-hidden transition-all duration-300">
        <div className="pl-6 text-zinc-400">
          <Search size={24} />
        </div>
        <input
          type="text"
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          placeholder="Enter a company name (e.g. Nvidia, Tesla, AAPL)..."
          className="w-full h-full bg-transparent border-none text-white px-6 text-lg placeholder:text-zinc-600 focus:outline-none focus:ring-0"
          disabled={isLoading}
        />
        <button
          type="submit"
          disabled={!company.trim() || isLoading}
          className="h-full px-8 bg-cyan-400 hover:bg-cyan-300 text-zinc-950 font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center border-l border-cyan-300/40 active:scale-[0.98]"
        >
          {isLoading ? <Loader2 className="animate-spin" size={20} /> : "Analyze"}
        </button>
      </div>
      <div className="relative mt-3 flex flex-wrap items-center justify-center gap-2">
        {matches.map((item, index) => (
          <motion.button
            key={item.symbol}
            type="button"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.04 }}
            onClick={() => setCompany(item.symbol)}
            className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/70 px-3 py-1.5 text-sm text-zinc-300 backdrop-blur transition hover:border-cyan-400/50 hover:text-white"
          >
            <Sparkles size={14} className="text-cyan-300" />
            <span className="font-semibold">{item.symbol}</span>
            <span className="text-zinc-500">{item.name}</span>
          </motion.button>
        ))}
      </div>
    </form>
  );
}
