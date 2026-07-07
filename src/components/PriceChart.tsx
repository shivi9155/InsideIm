import React, { useState, useEffect } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Area,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';
import { LineChart as ChartIcon, Eye, EyeOff, Loader2 } from 'lucide-react';

interface PricePoint {
  date: string;
  open: number | null;
  high: number | null;
  low: number | null;
  close: number | null;
  volume: number | null;
  sma50: number | null;
  sma200: number | null;
  ema20: number | null;
  rsi14: number | null;
  bbUpper: number | null;
  bbMiddle: number | null;
  bbLower: number | null;
  macd: number | null;
  macdSignal: number | null;
  macdHistogram: number | null;
}

export default function PriceChart({ symbol, initialSeries }: { symbol: string; initialSeries: any[] }) {
  const [range, setRange] = useState<string>('1y');
  const [chartData, setChartData] = useState<PricePoint[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Indicators toggle
  const [showSMA50, setShowSMA50] = useState<boolean>(false);
  const [showSMA200, setShowSMA200] = useState<boolean>(false);
  const [showEMA20, setShowEMA20] = useState<boolean>(true);
  const [showBB, setShowBB] = useState<boolean>(false);
  const [showMACD, setShowMACD] = useState<boolean>(true);
  const [showRSI, setShowRSI] = useState<boolean>(true);

  // Fetch chart data dynamically when range/symbol changes
  useEffect(() => {
    if (!symbol) return;
    
    // For initial load, if the range is 1y and we have initial series, we can precalculate or fetch
    const fetchChart = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/stock-chart?symbol=${encodeURIComponent(symbol)}&range=${range}`);
        const data = await res.json();
        if (data?.error) throw new Error(data.error);
        if (data?.quotes) {
          setChartData(data.quotes);
        }
      } catch (err: any) {
        setError(err.message || 'Failed to load chart data');
      } finally {
        setLoading(false);
      }
    };

    void fetchChart();
  }, [symbol, range]);

  // Fallback to initial series if fetch fails and we have no data
  const data = chartData.length > 0 ? chartData : (initialSeries || []).map(p => ({
    date: p.date,
    open: p.open ?? null,
    high: p.high ?? null,
    low: p.low ?? null,
    close: p.close ?? null,
    volume: p.volume ?? null,
    sma50: null,
    sma200: null,
    ema20: null,
    rsi14: null,
    bbUpper: null,
    bbMiddle: null,
    bbLower: null,
    macd: null,
    macdSignal: null,
    macdHistogram: null
  }));

  if (data.length === 0 && !loading) {
    return (
      <div className="bg-zinc-900/50 rounded-2xl border border-zinc-800 p-8 text-center text-zinc-500">
        No stock price series available.
      </div>
    );
  }

  // Custom Candlestick shape renderer for Recharts
  const CandlestickProfile = (props: any) => {
    const { x, y, width, open, close, high, low } = props;
    if (open === null || close === null || high === null || low === null) return null;
    
    const isBullish = close >= open;
    const color = isBullish ? '#10b981' : '#f43f5e';
    const candleWidth = Math.max(2, Math.min(width - 2, 8));
    const offset = (width - candleWidth) / 2;

    // Convert values to SVG coordinate space
    const yOpen = props.yOpen;
    const yClose = props.yClose;
    const yHigh = props.yHigh;
    const yLow = props.yLow;

    const top = Math.min(yOpen, yClose);
    const height = Math.max(1.5, Math.abs(yOpen - yClose));

    return (
      <g>
        {/* Wick */}
        <line x1={x + width / 2} y1={yHigh} x2={x + width / 2} y2={yLow} stroke={color} strokeWidth={1.5} />
        {/* Body */}
        <rect x={x + offset} y={top} width={candleWidth} height={height} fill={color} stroke={color} />
      </g>
    );
  };

  const timeframes = [
    { label: '1D', value: '1d' },
    { label: '5D', value: '5d' },
    { label: '1M', value: '1m' },
    { label: '6M', value: '6m' },
    { label: '1Y', value: '1y' },
    { label: '5Y', value: '5y' },
    { label: 'Max', value: 'max' },
  ];

  return (
    <div className="bg-zinc-900/50 rounded-3xl border border-zinc-800 p-6 backdrop-blur-sm space-y-6">
      {/* Chart Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
        <div>
          <div className="text-xs font-semibold tracking-wider text-zinc-500 uppercase">Live Market Data</div>
          <h3 className="text-2xl font-black text-white">{symbol} Price Action</h3>
        </div>
        
        {/* Timeframe Selectors */}
        <div className="flex bg-zinc-950 p-1 rounded-xl border border-zinc-800 self-start">
          {timeframes.map((tf) => (
            <button
              key={tf.value}
              onClick={() => setRange(tf.value)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
                range === tf.value
                  ? 'bg-cyan-400 text-zinc-950 shadow-md'
                  : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
              }`}
            >
              {tf.label}
            </button>
          ))}
        </div>
      </div>

      {/* Overlay Toggles */}
      <div className="flex flex-wrap gap-2 text-xs">
        <button
          onClick={() => setShowEMA20(!showEMA20)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition ${
            showEMA20 ? 'bg-cyan-400/10 border-cyan-400/40 text-cyan-300' : 'bg-zinc-950 border-zinc-800 text-zinc-500'
          }`}
        >
          EMA 20
        </button>
        <button
          onClick={() => setShowSMA50(!showSMA50)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition ${
            showSMA50 ? 'bg-purple-500/10 border-purple-500/40 text-purple-300' : 'bg-zinc-950 border-zinc-800 text-zinc-500'
          }`}
        >
          SMA 50
        </button>
        <button
          onClick={() => setShowSMA200(!showSMA200)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition ${
            showSMA200 ? 'bg-amber-500/10 border-amber-500/40 text-amber-300' : 'bg-zinc-950 border-zinc-800 text-zinc-500'
          }`}
        >
          SMA 200
        </button>
        <button
          onClick={() => setShowBB(!showBB)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition ${
            showBB ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300' : 'bg-zinc-950 border-zinc-800 text-zinc-500'
          }`}
        >
          Bollinger
        </button>
        <button
          onClick={() => setShowRSI(!showRSI)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition ${
            showRSI ? 'bg-indigo-500/10 border-indigo-500/40 text-indigo-300' : 'bg-zinc-950 border-zinc-800 text-zinc-500'
          }`}
        >
          RSI
        </button>
        <button
          onClick={() => setShowMACD(!showMACD)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition ${
            showMACD ? 'bg-rose-500/10 border-rose-500/40 text-rose-300' : 'bg-zinc-950 border-zinc-800 text-zinc-500'
          }`}
        >
          MACD
        </button>
      </div>

      {/* Main Chart Section */}
      <div className="relative">
        {loading && (
          <div className="absolute inset-0 bg-black/40 backdrop-blur-[1px] rounded-2xl z-10 flex items-center justify-center">
            <Loader2 className="animate-spin text-cyan-400 size-8" />
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-xs text-red-300">
            {error}
          </div>
        )}

        <div className="space-y-4">
          {/* 1. Main Price Pane */}
          <div style={{ width: '100%', height: 300 }}>
            <ResponsiveContainer>
              <ComposedChart data={data}>
                <defs>
                  <linearGradient id="colorClose" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#22d3ee" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
                <XAxis dataKey="date" tick={{ fill: '#6b7280', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis
                  domain={['auto', 'auto']}
                  tick={{ fill: '#6b7280', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  orientation="right"
                />
                <Tooltip
                  contentStyle={{ backgroundColor: '#09090b', borderColor: '#27272a', borderRadius: '12px' }}
                  labelStyle={{ color: '#9ca3af', fontWeight: 'bold' }}
                />
                
                {/* Main Close Line & Gradient Area */}
                <Area type="monotone" dataKey="close" stroke="#22d3ee" strokeWidth={2} fillOpacity={1} fill="url(#colorClose)" dot={false} name="Price" />
                
                {/* Technical Indicators Overlays */}
                {showEMA20 && <Line type="monotone" dataKey="ema20" stroke="#06b6d4" strokeWidth={1.5} dot={false} activeDot={false} name="EMA 20" />}
                {showSMA50 && <Line type="monotone" dataKey="sma50" stroke="#a855f7" strokeWidth={1.5} dot={false} activeDot={false} name="SMA 50" />}
                {showSMA200 && <Line type="monotone" dataKey="sma200" stroke="#f59e0b" strokeWidth={1.5} dot={false} activeDot={false} name="SMA 200" />}
                
                {showBB && (
                  <>
                    <Line type="monotone" dataKey="bbUpper" stroke="#10b981" strokeDasharray="3 3" strokeWidth={1} dot={false} name="BB Upper" />
                    <Line type="monotone" dataKey="bbLower" stroke="#10b981" strokeDasharray="3 3" strokeWidth={1} dot={false} name="BB Lower" />
                  </>
                )}
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          {/* 2. Volume Pane */}
          <div style={{ width: '100%', height: 80 }}>
            <div className="text-[10px] uppercase font-bold tracking-widest text-zinc-500 mb-1 px-1">Volume</div>
            <ResponsiveContainer>
              <ComposedChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
                <XAxis dataKey="date" hide />
                <YAxis tick={{ fill: '#6b7280', fontSize: 8 }} axisLine={false} tickLine={false} orientation="right" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#09090b', borderColor: '#27272a', borderRadius: '12px' }}
                />
                <Bar dataKey="volume" fill="#4b5563" opacity={0.4} name="Volume" />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          {/* 3. RSI Sub-Pane */}
          {showRSI && data[0]?.rsi14 !== undefined && (
            <div style={{ width: '100%', height: 110 }}>
              <div className="text-[10px] uppercase font-bold tracking-widest text-zinc-500 mb-1 px-1">Relative Strength Index (14)</div>
              <ResponsiveContainer>
                <ComposedChart data={data}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
                  <XAxis dataKey="date" hide />
                  <YAxis domain={[0, 100]} tick={{ fill: '#6b7280', fontSize: 8 }} axisLine={false} tickLine={false} orientation="right" />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#09090b', borderColor: '#27272a', borderRadius: '12px' }}
                  />
                  <ReferenceLine y={70} stroke="#f43f5e" strokeDasharray="3 3" strokeWidth={1} />
                  <ReferenceLine y={30} stroke="#10b981" strokeDasharray="3 3" strokeWidth={1} />
                  <Line type="monotone" dataKey="rsi14" stroke="#6366f1" strokeWidth={1.5} dot={false} name="RSI" />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* 4. MACD Sub-Pane */}
          {showMACD && data[0]?.macd !== undefined && (
            <div style={{ width: '100%', height: 120 }}>
              <div className="text-[10px] uppercase font-bold tracking-widest text-zinc-500 mb-1 px-1">MACD (12, 26, 9)</div>
              <ResponsiveContainer>
                <ComposedChart data={data}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
                  <XAxis dataKey="date" hide />
                  <YAxis tick={{ fill: '#6b7280', fontSize: 8 }} axisLine={false} tickLine={false} orientation="right" />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#09090b', borderColor: '#27272a', borderRadius: '12px' }}
                  />
                  <ReferenceLine y={0} stroke="#4b5563" />
                  
                  {/* MACD Histogram */}
                  <Bar 
                    dataKey="macdHistogram" 
                    fill="#10b981" 
                    name="Hist"
                  />
                  
                  {/* Lines */}
                  <Line type="monotone" dataKey="macd" stroke="#3b82f6" strokeWidth={1.2} dot={false} name="MACD" />
                  <Line type="monotone" dataKey="macdSignal" stroke="#f43f5e" strokeWidth={1.2} dot={false} name="Signal" />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
