import React from 'react';
import { useApp } from '../../context/AppContext';
import { ShieldCheck, TrendingUp, Sparkles } from 'lucide-react';

export default function MobileHeader() {
  const { rates } = useApp();

  return (
    <header className="bg-slate-900 text-white shadow-md border-b border-amber-500/30 sticky top-0 z-30">
      {/* Top Branding Bar */}
      <div className="px-4 py-2.5 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-amber-500 to-amber-300 flex items-center justify-center text-slate-950 font-bold text-lg shadow-sm">
            SJ
          </div>
          <div>
            <h1 className="font-extrabold text-sm tracking-wide text-amber-400 uppercase flex items-center gap-1">
              SUMANGALI JEWELLERS
              <span className="text-[10px] bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded border border-amber-500/40">PRO</span>
            </h1>
            <p className="text-[11px] text-slate-400">Sales POS & Billing System</p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <div className="hidden sm:flex items-center gap-1 text-[11px] bg-emerald-500/10 text-emerald-400 px-2 py-1 rounded-full border border-emerald-500/30">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Store Live</span>
          </div>
        </div>
      </div>

      {/* Live Gold Rate Ticker */}
      <div className="bg-gradient-to-r from-amber-950/80 via-slate-900 to-amber-950/80 px-4 py-1.5 border-t border-b border-amber-500/20 flex items-center justify-between text-xs overflow-x-auto">
        <div className="flex items-center space-x-3 shrink-0">
          <span className="text-amber-400 font-semibold flex items-center gap-1 text-[11px]">
            <TrendingUp className="w-3 h-3" />
            22K GOLD:
          </span>
          <span className="font-bold text-white tracking-wide">₹{rates.gold22k?.toLocaleString('en-IN')}/g</span>
        </div>

        <div className="flex items-center space-x-3 shrink-0 text-slate-300">
          <span className="text-slate-400 text-[11px]">24K:</span>
          <span className="font-semibold">₹{rates.gold24k?.toLocaleString('en-IN')}</span>
          <span className="text-slate-500">|</span>
          <span className="text-slate-400 text-[11px]">Silver 999:</span>
          <span className="font-semibold">₹{rates.silver999}/g</span>
        </div>

        <div className="text-[10px] text-amber-300/70 shrink-0 hidden md:block">
          Updated: {rates.lastUpdated}
        </div>
      </div>
    </header>
  );
}
