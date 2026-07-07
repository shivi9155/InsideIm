'use client';

import React from 'react';
import { CheckCircle, Zap, Crown, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

type PricingProps = {
  isPremium?: boolean;
  onUpgradeSuccess?: () => void;
};

export default function Pricing({ isPremium = false, onUpgradeSuccess }: PricingProps) {
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [billingPeriod, setBillingPeriod] = React.useState<'monthly' | 'yearly'>('monthly');
  const [isOpen, setIsOpen] = React.useState(false);
  const stripeEnabled = process.env.NEXT_PUBLIC_STRIPE_ENABLED === 'true';

  const handleUpgrade = async () => {
    if (!stripeEnabled) {
      setError('Stripe checkout is not configured. Set STRIPE_SECRET_KEY, STRIPE_PRICE_PRO or STRIPE_PRICE_PRO_MONTHLY/STRIPE_PRICE_PRO_YEARLY, and NEXT_PUBLIC_STRIPE_ENABLED=true in .env.local.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          billingPeriod,
          successUrl: window.location.origin + '/?premium=true',
          cancelUrl: window.location.href,
        }),
      });
      const data = await res.json();
      if (res.status === 401) {
        setError('Please log in before upgrading.');
        return;
      }
      if (data?.url) {
        window.location.href = data.url;
      } else {
        setError(data.error || 'Failed to create checkout session.');
      }
    } catch (e: any) {
      setError(e?.message || 'Checkout error');
    } finally {
      setLoading(false);
    }
  };

  const freeFeatures = [
    '2 company analyses per day',
    'Basic financial snapshot',
    'News headlines',
    'Buy / Hold / Sell verdict',
  ];

  const premiumFeatures = [
    'Unlimited company analyses',
    'Full AI investment reports (Gemini-powered)',
    'Advanced technical analysis (RSI, MACD, Bollinger)',
    'Real-time news sentiment scoring',
    'Interactive stock charts (all timeframes)',
    'PDF report downloads',
    'Investment thesis (3–5 yr outlook)',
    'Valuation & business quality scores',
    'Priority access to new features',
  ];

  if (isPremium) {
    return (
      <div className="fixed left-4 bottom-4 z-50">
        <div className="flex items-center gap-2 rounded-full border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-sm font-semibold text-amber-300 backdrop-blur-md shadow-lg">
          <Crown className="w-4 h-4" /> Premium Active
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Floating Upgrade Trigger */}
      <div className="fixed left-4 bottom-4 z-50">
        <motion.button
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-2 rounded-full border border-cyan-500/40 bg-gradient-to-r from-cyan-500/20 to-blue-500/20 px-5 py-2.5 text-sm font-semibold text-cyan-200 backdrop-blur-md shadow-xl transition hover:border-cyan-400/70 hover:text-white"
        >
          <Zap className="w-4 h-4 text-cyan-400" />
          Upgrade to Premium
        </motion.button>
      </div>

      {/* Pricing Modal */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/70 backdrop-blur-md"
            onClick={() => setIsOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 30 }}
              transition={{ type: 'spring', duration: 0.4 }}
              onClick={e => e.stopPropagation()}
              className="w-full max-w-3xl bg-zinc-950 border border-zinc-800 rounded-3xl p-8 shadow-2xl"
            >
              {/* Modal Header */}
              <div className="flex items-start justify-between mb-6">
                <div>
                  <h2 className="text-2xl font-black text-white">Choose Your Plan</h2>
                  <p className="text-zinc-400 text-sm mt-1">Unlock professional-grade investment research</p>
                </div>
                <button onClick={() => setIsOpen(false)} className="rounded-full p-2 text-zinc-500 hover:text-white hover:bg-zinc-800 transition">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Billing Toggle */}
              <div className="flex items-center justify-center gap-3 mb-8">
                <span className={`text-sm font-semibold ${billingPeriod === 'monthly' ? 'text-white' : 'text-zinc-500'}`}>Monthly</span>
                <button
                  onClick={() => setBillingPeriod(p => p === 'monthly' ? 'yearly' : 'monthly')}
                  className={`relative w-12 h-6 rounded-full transition ${billingPeriod === 'yearly' ? 'bg-cyan-500' : 'bg-zinc-700'}`}
                >
                  <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all shadow ${billingPeriod === 'yearly' ? 'left-6.5' : 'left-0.5'}`} />
                </button>
                <span className={`text-sm font-semibold ${billingPeriod === 'yearly' ? 'text-white' : 'text-zinc-500'}`}>
                  Yearly <span className="ml-1 text-xs rounded-full bg-emerald-500/20 text-emerald-400 px-2 py-0.5 border border-emerald-500/30">Save 30%</span>
                </span>
              </div>

              {/* Plan Cards */}
              <div className="grid md:grid-cols-2 gap-4">
                {/* Free Plan */}
                <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
                  <div className="mb-4">
                    <p className="text-xs uppercase tracking-widest text-zinc-500 mb-1">Free</p>
                    <div className="text-3xl font-black text-white">$0 <span className="text-base font-normal text-zinc-500">/ month</span></div>
                  </div>
                  <ul className="space-y-2.5 mb-6">
                    {freeFeatures.map(f => (
                      <li key={f} className="flex items-start gap-2 text-sm text-zinc-400">
                        <CheckCircle className="w-4 h-4 text-zinc-600 shrink-0 mt-0.5" /> {f}
                      </li>
                    ))}
                  </ul>
                  <div className="rounded-xl border border-zinc-700 bg-zinc-800/50 px-4 py-2.5 text-center text-sm text-zinc-400 font-semibold">Current Plan</div>
                </div>

                {/* Premium Plan */}
                <div className="relative rounded-2xl border border-cyan-500/30 bg-gradient-to-b from-cyan-500/5 to-zinc-900/60 p-6 overflow-hidden">
                  <div className="absolute top-4 right-4">
                    <span className="rounded-full bg-gradient-to-r from-cyan-500 to-blue-600 px-3 py-1 text-xs font-bold text-white">POPULAR</span>
                  </div>
                  <div className="mb-4">
                    <p className="text-xs uppercase tracking-widest text-cyan-400 mb-1">Premium</p>
                    <div className="text-3xl font-black text-white">
                      {billingPeriod === 'yearly' ? '$14' : '$19'}
                      <span className="text-base font-normal text-zinc-500"> / month</span>
                    </div>
                    {billingPeriod === 'yearly' && (
                      <p className="text-xs text-emerald-400 mt-1">Billed $168/yr — save $60</p>
                    )}
                  </div>
                  <ul className="space-y-2.5 mb-6">
                    {premiumFeatures.map(f => (
                      <li key={f} className="flex items-start gap-2 text-sm text-zinc-300">
                        <CheckCircle className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" /> {f}
                      </li>
                    ))}
                  </ul>
                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    onClick={handleUpgrade}
                    disabled={loading}
                    className="w-full rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-3 text-sm font-bold text-white shadow-lg transition hover:from-cyan-400 hover:to-blue-500 disabled:opacity-60"
                  >
                    {loading ? 'Redirecting to Stripe…' : stripeEnabled ? `Upgrade ${billingPeriod === 'yearly' ? 'Yearly' : 'Monthly'}` : 'Stripe Not Configured'}
                  </motion.button>
                </div>
              </div>

              {error && (
                <div className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">
                  {error}
                </div>
              )}

              {!stripeEnabled && (
                <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-300">
                  Set <code>STRIPE_SECRET_KEY</code>, <code>STRIPE_PRICE_PRO</code> or <code>STRIPE_PRICE_PRO_MONTHLY</code>/<code>STRIPE_PRICE_PRO_YEARLY</code>, and <code>NEXT_PUBLIC_STRIPE_ENABLED=true</code> in <code>.env.local</code> to enable payments.
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
