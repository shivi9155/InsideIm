import { useState } from "react";
import { Search, Loader2 } from "lucide-react";

export function ResearchForm({ onSubmit, isLoading }: { onSubmit: (company: string) => void; isLoading: boolean }) {
  const [company, setCompany] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (company.trim()) {
      onSubmit(company.trim());
    }
  };

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-2xl mx-auto relative group">
      <div className="absolute -inset-1 bg-gradient-to-r from-blue-500 to-purple-600 rounded-2xl blur opacity-25 group-hover:opacity-50 transition duration-1000 group-hover:duration-200"></div>
      <div className="relative flex items-center w-full h-16 bg-zinc-900 rounded-2xl border border-zinc-800 focus-within:border-purple-500/50 shadow-2xl overflow-hidden transition-all duration-300">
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
          className="h-full px-8 bg-zinc-800 hover:bg-zinc-700 text-white font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center border-l border-zinc-800/50"
        >
          {isLoading ? <Loader2 className="animate-spin" size={20} /> : "Analyze"}
        </button>
      </div>
    </form>
  );
}
