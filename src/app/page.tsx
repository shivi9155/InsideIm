"use client";

import { useEffect, useState, useCallback } from "react";
import { ResearchForm } from "@/components/ResearchForm";
import { ResultsCard, ResultsData } from "@/components/ResultsCard";
import { Sparkles, Bot, AlertCircle, Clock, Moon, Sun, LogOut, User, Crown, ChevronRight, X, Eye, EyeOff, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Pricing from "@/components/Pricing";

type Theme = "dark" | "light";
type AuthView = "login" | "signup" | "forgot";

interface UserInfo {
  id: string;
  email: string;
}

// ─── Auth Modal ──────────────────────────────────────────────────────────────
function AuthModal({
  onClose,
  onSuccess,
}: {
  onClose: () => void;
  onSuccess: (user: UserInfo) => void;
}) {
  const [view, setView] = useState<AuthView>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);

    try {
      if (view === "forgot") {
        const res = await fetch("/api/auth/forgot-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        setSuccessMsg(data.message || "Reset link sent! Check your inbox.");
        return;
      }

      if (view === "signup") {
        const res = await fetch("/api/auth/signup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        setSuccessMsg(data.message || "Account created! Please log in.");
        setView("login");
        return;
      }

      // login
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      onSuccess(data.user);
    } catch (err: any) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const titles = { login: "Welcome Back", signup: "Create Account", forgot: "Reset Password" };
  const subtitles = {
    login: "Sign in to access AI investment research",
    signup: "Join to unlock company analysis",
    forgot: "We'll send a reset link to your email",
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 24 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.92, y: 24 }}
        transition={{ type: "spring", duration: 0.4 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-zinc-950 border border-zinc-800 rounded-3xl p-8 shadow-2xl"
      >
        <div className="flex items-start justify-between mb-6">
          <div>
            <h2 className="text-2xl font-black text-white">{titles[view]}</h2>
            <p className="text-zinc-400 text-sm mt-1">{subtitles[view]}</p>
          </div>
          <button onClick={onClose} className="rounded-full p-2 text-zinc-500 hover:text-white hover:bg-zinc-800 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {successMsg && (
          <div className="mb-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-300">
            {successMsg}
          </div>
        )}
        {error && (
          <div className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs uppercase tracking-widest text-zinc-500 mb-1.5 block">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-12 rounded-xl border border-zinc-800 bg-zinc-900 px-4 text-sm text-white outline-none focus:border-cyan-400/60 transition"
              placeholder="you@example.com"
            />
          </div>

          {view !== "forgot" && (
            <div>
              <label className="text-xs uppercase tracking-widest text-zinc-500 mb-1.5 block">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-12 rounded-xl border border-zinc-800 bg-zinc-900 px-4 pr-12 text-sm text-white outline-none focus:border-cyan-400/60 transition"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white transition"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          <motion.button
            whileTap={{ scale: 0.97 }}
            type="submit"
            disabled={loading}
            className="w-full h-12 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 font-bold text-white text-sm shadow-lg transition hover:from-cyan-400 hover:to-blue-500 disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            {view === "login" ? "Sign In" : view === "signup" ? "Create Account" : "Send Reset Link"}
          </motion.button>
        </form>

        <div className="mt-5 flex flex-col gap-2 text-center text-sm">
          {view === "login" && (
            <>
              <button onClick={() => { setView("forgot"); setError(null); setSuccessMsg(null); }} className="text-zinc-500 hover:text-zinc-300 transition">
                Forgot password?
              </button>
              <p className="text-zinc-500">
                No account?{" "}
                <button onClick={() => { setView("signup"); setError(null); setSuccessMsg(null); }} className="text-cyan-400 hover:text-cyan-300 font-semibold transition">
                  Sign up free
                </button>
              </p>
            </>
          )}
          {view === "signup" && (
            <p className="text-zinc-500">
              Already have an account?{" "}
              <button onClick={() => { setView("login"); setError(null); setSuccessMsg(null); }} className="text-cyan-400 hover:text-cyan-300 font-semibold transition">
                Sign in
              </button>
            </p>
          )}
          {view === "forgot" && (
            <button onClick={() => { setView("login"); setError(null); setSuccessMsg(null); }} className="text-zinc-500 hover:text-zinc-300 transition">
              ← Back to Sign In
            </button>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Main Page ───────────────────────────────────────────────────────────────
export default function Home() {
  const [theme, setTheme] = useState<Theme>("dark");
  const [isLoading, setIsLoading] = useState(false);
  const [results, setResults] = useState<ResultsData | null>(null);
  const [lastCompany, setLastCompany] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [streamStatus, setStreamStatus] = useState("Waiting for ticker");
  const [agentReports, setAgentReports] = useState<any[]>([]);
  const [history, setHistory] = useState<Array<ResultsData & { companyName: string; createdAt: string }>>([]);

  // Auth state
  const [user, setUser] = useState<UserInfo | null>(null);
  const [isPremium, setIsPremium] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [showAuthModal, setShowAuthModal] = useState(false);

  // Load persisted theme + history from localStorage
  useEffect(() => {
    window.requestAnimationFrame(() => {
      const savedTheme = window.localStorage.getItem("investment-agent-theme");
      const savedHistory = window.localStorage.getItem("investment-agent-history");
      if (savedTheme === "light") setTheme("light");
      if (savedHistory) {
        try { setHistory(JSON.parse(savedHistory)); } catch {}
      }
    });
  }, []);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.classList.remove("theme-light", "theme-dark");
      document.body.classList.remove("theme-light", "theme-dark");
      document.documentElement.classList.add(`theme-${theme}`);
      document.body.classList.add(`theme-${theme}`);
    }
  }, [theme]);

  // Fetch current user session
  const fetchSession = useCallback(async () => {
    setAuthLoading(true);
    try {
      const res = await fetch("/api/auth/me");
      if (res.ok) {
        const data = await res.json();
        setUser(data.user || null);
        setIsPremium(data.isPremium || false);
      }
    } catch {}
    finally { setAuthLoading(false); }
  }, []);

  useEffect(() => { fetchSession(); }, [fetchSession]);

  // Handle URL params after Stripe redirect
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("premium") === "true" || params.get("success") === "true") {
      fetchSession();
      window.history.replaceState({}, '', '/');
    }
  }, [fetchSession]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setIsPremium(false);
    setResults(null);
  };

  const handleResearch = async (companyName: string) => {
    if (isLoading) return;
    if (!user) {
      setShowAuthModal(true);
      return;
    }

    setIsLoading(true);
    setError(null);
    setResults(null);
    setAgentReports([]);
    setLastCompany(companyName);
    setStreamStatus("Starting research desk");

    const timeoutId = window.setTimeout(() => {
      setError("The analysis is taking longer than 30 seconds. Please wait or try again.");
      setIsLoading(false);
    }, 30000);

    try {
      const response = await fetch("/api/research", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ companyName }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({ error: "Unable to analyze this company. Please try again later." }));
        if (response.status === 401) {
          setShowAuthModal(true);
          throw new Error("Please sign in to analyze companies.");
        }
        throw new Error(data.error || "Unable to analyze this company. Please try again later.");
      }

      const data = await response.json();
      if (!data || typeof data !== "object") {
        throw new Error("Invalid response from analysis service.");
      }

      if (data.error) {
        throw new Error(data.error);
      }

      setError(null);
      setResults(data);
      setStreamStatus("Research complete");
      setAgentReports(data.agentReports || []);
      setHistory((current) => {
        const next = [{ companyName, createdAt: new Date().toISOString(), ...data }, ...current].slice(0, 5);
        window.localStorage.setItem("investment-agent-history", JSON.stringify(next));
        return next;
      });
    } catch (err: unknown) {
      if ((err as any)?.name === "AbortError") {
        setError("The analysis request timed out after 30 seconds. Please try again.");
      } else {
        setError(err instanceof Error ? err.message : "Unable to analyze this company. Please try again later.");
      }
    } finally {
      clearTimeout(timeoutId);
      setIsLoading(false);
    }
  };

  const toggleTheme = () => {
    setTheme((current) => {
      const next = current === "dark" ? "light" : "dark";
      window.localStorage.setItem("investment-agent-theme", next);
      return next;
    });
  };

  return (
    <main style={{ backgroundColor: "var(--background)", color: "var(--foreground)" }} className="min-h-screen selection:bg-cyan-500/30 font-sans transition-colors duration-300">
      {/* Background */}
      <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_10%,rgba(6,182,212,0.12),transparent_30%),radial-gradient(circle_at_80%_0%,rgba(16,185,129,0.10),transparent_28%),linear-gradient(180deg,#020617_0%,#050505_45%,#000_100%)]" />
      </div>

      {/* Navigation Bar */}
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-zinc-900/80 bg-black/60 backdrop-blur-xl">
        <div className="container mx-auto px-4 h-14 flex items-center justify-between gap-4">
          {/* Brand */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="grid size-8 place-items-center rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 shadow-lg">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <span className="font-black text-white tracking-tight hidden sm:block">VestIQ</span>
          </div>

          {/* Right side */}
          <div className="flex items-center gap-3">
            {/* Theme toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900/80 px-3 text-xs font-medium text-zinc-400 transition hover:border-zinc-700 hover:text-white"
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            >
              {theme === "dark" ? <Sun size={14} className="text-amber-300" /> : <Moon size={14} className="text-cyan-600" />}
              <span className="hidden sm:block">{theme === "dark" ? "Light" : "Dark"}</span>
            </button>

            {/* Auth */}
            {authLoading ? (
              <div className="w-8 h-8 rounded-full border border-zinc-700 animate-pulse bg-zinc-800" />
            ) : user ? (
              <div className="flex items-center gap-2">
                {isPremium && (
                  <div className="hidden sm:flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-300">
                    <Crown className="w-3 h-3" /> Premium
                  </div>
                )}
                <div className="flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/80 px-3 py-1.5 text-xs font-medium text-zinc-300">
                  <User className="w-3.5 h-3.5" />
                  <span className="hidden sm:block max-w-[120px] truncate">{user.email}</span>
                </div>
                <button
                  onClick={handleLogout}
                  className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/80 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-white"
                >
                  <LogOut className="w-3.5 h-3.5" /> Sign out
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowAuthModal(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-gradient-to-r from-cyan-500 to-blue-600 px-4 text-xs font-semibold text-white shadow-lg transition hover:from-cyan-400 hover:to-blue-500"
              >
                Sign in <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="relative z-10 container mx-auto px-6 pt-28 pb-20 min-h-screen flex flex-col items-center">

        {/* Hero */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="text-center space-y-6 mb-14 max-w-3xl"
        >
          <div className="inline-flex items-center justify-center space-x-2 bg-zinc-900/80 border border-zinc-800 rounded-full px-4 py-1.5 backdrop-blur-md">
            <Sparkles className="w-4 h-4 text-cyan-300" />
            <span className="text-sm font-medium text-zinc-300">Gemini-powered · Real-time financial data</span>
          </div>

          <h1 className="text-5xl md:text-7xl font-black tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-white via-zinc-200 to-zinc-500">
            VestIQ
          </h1>

          <p className="text-lg md:text-xl text-zinc-400 max-w-2xl mx-auto font-light leading-relaxed">
            Enter any company or ticker. Get an institutional-grade investment report — financials, technicals, sentiment, valuation, and AI recommendation in seconds.
          </p>

          {/* Auth CTA for logged-out users */}
          {!user && !authLoading && (
            <div className="flex items-center justify-center gap-4 pt-2">
              <button
                onClick={() => setShowAuthModal(true)}
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-cyan-500 to-blue-600 px-6 py-3 text-sm font-bold text-white shadow-xl transition hover:from-cyan-400 hover:to-blue-500"
              >
                Get Started Free <ChevronRight className="w-4 h-4" />
              </button>
              <span className="text-zinc-600 text-sm">3 free analyses total</span>
            </div>
          )}
        </motion.div>

        {/* Search Form */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="w-full max-w-2xl mb-12"
        >
          <ResearchForm onSubmit={handleResearch} isLoading={isLoading} />

          {/* Quota indicator */}
          {user && !isPremium && (
            <p className="text-center text-xs text-zinc-600 mt-3">
              Free plan: 2 analyses per 24 hours ·{" "}
              <button className="text-cyan-500 hover:text-cyan-400 transition" onClick={() => {}}>
                Upgrade for unlimited
              </button>
            </p>
          )}
        </motion.div>

        {/* Errors */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="w-full max-w-2xl mb-8 overflow-hidden"
            >
              <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 p-4 rounded-xl flex items-start space-x-3 backdrop-blur-md">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p>{error}</p>
                  {error.includes("daily limit") && (
                    <button
                      className="mt-2 text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
                      onClick={() => {}}
                    >
                      Upgrade to Premium for unlimited access <ChevronRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Loading Skeleton */}
        <AnimatePresence>
          {(isLoading || agentReports.length > 0) && !results && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="w-full max-w-4xl my-8"
            >
              <div className="mb-5 flex items-center justify-center gap-3 text-zinc-300">
                <motion.div
                  animate={{ scale: [1, 1.08, 1] }}
                  transition={{ repeat: Infinity, duration: 1.6 }}
                  className="grid size-10 place-items-center rounded-xl border border-cyan-400/30 bg-cyan-400/10"
                >
                  <Bot className="size-5 text-cyan-300" />
                </motion.div>
                <span className="text-sm">{streamStatus}</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {[0, 1, 2, 3].map((index) => {
                  const report = agentReports[index];
                  return report ? (
                    <motion.div key={report.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-zinc-800 bg-zinc-900/55 p-5">
                      <div className="mb-3 flex items-center justify-between">
                        <p className="font-semibold text-white">{report.name}</p>
                        <p className={`text-xs ${report.verdict === 'Bullish' ? 'text-emerald-300' : report.verdict === 'Bearish' ? 'text-rose-300' : 'text-amber-300'}`}>{report.verdict}</p>
                      </div>
                      <p className="text-sm leading-6 text-zinc-300">{report.summary}</p>
                    </motion.div>
                  ) : (
                    <div key={index} className="rounded-2xl border border-zinc-800 bg-zinc-900/45 p-5">
                      <div className="h-4 w-40 animate-pulse rounded bg-zinc-800" />
                      <div className="mt-5 space-y-3">
                        <div className="h-3 animate-pulse rounded bg-zinc-800" />
                        <div className="h-3 w-5/6 animate-pulse rounded bg-zinc-800" />
                        <div className="h-3 w-2/3 animate-pulse rounded bg-zinc-800" />
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Results */}
        {results && !isLoading && (
          <ResultsCard data={results} companyName={lastCompany} />
        )}

        {/* History */}
        {!!history.length && (
          <div className="mt-12 w-full max-w-4xl rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5">
            <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-zinc-300">
              <Clock size={16} className="text-cyan-300" />
              Recent analyses
            </div>
            <div className="flex flex-wrap gap-2">
              {history.map((item) => (
                <button
                  key={`${item.companyName}-${item.createdAt}`}
                  onClick={() => { setResults(item); setLastCompany(item.companyName); }}
                  className="rounded-full border border-zinc-800 px-3 py-1.5 text-sm text-zinc-300 transition hover:border-cyan-400/50 hover:text-white"
                >
                  {item.companyName} · {item.decision}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Auth Modal */}
      <AnimatePresence>
        {showAuthModal && (
          <AuthModal
            onClose={() => setShowAuthModal(false)}
            onSuccess={(u) => { setUser(u); setShowAuthModal(false); fetchSession(); }}
          />
        )}
      </AnimatePresence>

      {/* Pricing / Upgrade button */}
      <Pricing isPremium={isPremium} onUpgradeSuccess={fetchSession} />
    </main>
  );
}
