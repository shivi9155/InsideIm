"use client";

import { useEffect, useMemo, useState } from "react";
import { Activity, RefreshCw, TrendingDown, TrendingUp, Users } from "lucide-react";
import { Line, LineChart, ResponsiveContainer } from "recharts";

function useCountUp(value, duration = 1000) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (value === null || value === undefined) return;

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) {
      const frameId = requestAnimationFrame(() => setDisplay(value));
      return () => cancelAnimationFrame(frameId);
    }

    let frameId;
    const start = performance.now();
    const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      setDisplay(value * easeOutCubic(progress));
      if (progress < 1) frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [duration, value]);

  return display;
}

const numberFormatter = new Intl.NumberFormat("en-US");

function formatCount(value) {
  if (value === null || value === undefined) return "N/A";
  return numberFormatter.format(Math.round(value));
}

function formatMoneyM(value) {
  if (value === null || value === undefined) return "N/A";
  return `$${value.toFixed(2)}M`;
}

function formatPct(value) {
  if (value === null || value === undefined) return "N/A";
  return `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;
}

export function WorkforceLaborSkeleton() {
  return (
    <div className="workforce-card workforce-card--skeleton" aria-label="Loading workforce and labor data">
      <div className="workforce-skeleton workforce-skeleton-title" />
      <div className="workforce-grid">
        {[0, 1, 2, 3].map((item) => (
          <div className="workforce-panel" key={item}>
            <div className="workforce-skeleton workforce-skeleton-label" />
            <div className="workforce-skeleton workforce-skeleton-value" />
          </div>
        ))}
      </div>
      <div className="workforce-skeleton workforce-skeleton-line" />
    </div>
  );
}

export default function WorkforceLaborCard({ data, ticker, onRefresh, isRefreshing = false }) {
  const employeeCount = useCountUp(data?.employeeCount);
  const employeeGrowthPct = useCountUp(data?.employeeGrowthPct ?? 0);
  const revenuePerEmployeeM = useCountUp(data?.revenuePerEmployeeM ?? 0);
  const unemploymentRate = useCountUp(data?.unemploymentRate ?? 0);
  const isEmployeeGrowthPositive = (data?.employeeGrowthPct ?? 0) >= 0;
  const series = useMemo(
    () => (data?.unemploymentSeries || []).map((value, index) => ({ index, value })),
    [data?.unemploymentSeries]
  );

  return (
    <section className="workforce-card" aria-labelledby="workforce-labor-title">
      <div className="workforce-header">
        <div>
          <div className="workforce-eyebrow">
            <span className="workforce-live-dot" />
            Live labor signal
          </div>
          <h3 id="workforce-labor-title">Workforce &amp; Labor</h3>
        </div>
        <button
          type="button"
          className="workforce-refresh"
          onClick={onRefresh}
          disabled={isRefreshing}
          aria-label={`Regenerate ${ticker} labor insight`}
        >
          <RefreshCw size={17} className={isRefreshing ? "workforce-spin" : ""} />
        </button>
      </div>

      <div className="workforce-grid">
        <div className="workforce-panel">
          <div className="workforce-label">
            <Users size={15} />
            Employees
          </div>
          <div className="workforce-value">{formatCount(employeeCount)}</div>
        </div>

        <div className="workforce-panel">
          <div className="workforce-label">
            {isEmployeeGrowthPositive ? <TrendingUp size={15} /> : <TrendingDown size={15} />}
            YoY headcount
          </div>
          <div className={`workforce-pill ${isEmployeeGrowthPositive ? "workforce-pill--positive" : "workforce-pill--caution"}`}>
            {formatPct(employeeGrowthPct)}
          </div>
        </div>

        <div className="workforce-panel">
          <div className="workforce-label">
            <Activity size={15} />
            Revenue / employee
          </div>
          <div className="workforce-value">{formatMoneyM(revenuePerEmployeeM)}</div>
        </div>

        <div className="workforce-panel workforce-panel--chart">
          <div className="workforce-label">US unemployment</div>
          <div className="workforce-chart-row">
            <div className="workforce-value">{formatPct(unemploymentRate)}</div>
            <div className="workforce-chart" aria-label="12-month unemployment trend">
              {series.length ? (
                <ResponsiveContainer width="100%" height={48}>
                  <LineChart data={series}>
                    <Line
                      type="monotone"
                      dataKey="value"
                      stroke="#2DD4BF"
                      strokeWidth={2.5}
                      dot={false}
                      isAnimationActive
                      animationDuration={1000}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <span className="workforce-empty-chart">No trend</span>
              )}
            </div>
          </div>
        </div>
      </div>

      <p className="workforce-insight">{data?.aiInsight || "Labor insight is not available yet."}</p>
    </section>
  );
}
