import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ShieldCheck, TrendingUp, Menu } from 'lucide-react';
import HeaderDrawer from '../HeaderDrawer';
import { LOGO_DATA_URI } from '../../config/logoDataUri';

export default function MobileHeader() {
  const { rates, activeTab, setActiveTab } = useApp();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  return (
    <header className="bg-[#00897B] text-white shadow-md border-b border-[#00695C] sticky top-0 z-30 w-full">
      {/* Top Branding Bar */}
      <div className="px-3 sm:px-4 py-2 sm:py-2.5 flex items-center justify-between min-w-0">
        <div className="flex items-center space-x-2 sm:space-x-3 min-w-0">
          <button
            onClick={() => setIsDrawerOpen(true)}
            className="p-1.5 sm:p-2 rounded-xl bg-[#00695C] text-[#FFD700] hover:bg-[#005B52] transition-all border border-[#004D40] shadow-sm shrink-0"
            title="Open Menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="flex items-center space-x-2 min-w-0">
            <img
              src={LOGO_DATA_URI}
              alt="Sri Sumangali Logo"
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg object-contain shrink-0"
            />
            <div className="min-w-0">
              <h1 className="font-extrabold text-xs sm:text-sm tracking-wide text-[#FFD700] uppercase flex items-center gap-1 sm:gap-1.5 truncate">
                <span className="truncate">SUMANGALI JEWELLERS</span>
                <span className="text-[9px] sm:text-[10px] bg-[#00695C] text-[#FFD700] px-1 sm:px-1.5 py-0.5 rounded border border-[#FFD700]/30 font-bold shrink-0">PRO</span>
              </h1>
              <p className="text-[10px] sm:text-[11px] text-[#E0F2F1]/80 font-medium truncate">Sales POS &amp; ERP System</p>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          <div className="hidden sm:flex items-center gap-1.5 text-[11px] bg-[#00695C] text-[#FFD700] px-2.5 py-1 rounded-full border border-[#FFD700]/30 font-semibold shadow-sm">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Store Live</span>
          </div>
        </div>
      </div>

      {/* Live Gold Rate Ticker — horizontal scroll on tiny screens, flex on larger */}
      <div className="bg-[#00695C] border-t border-b border-[#004D40] overflow-x-auto">
        <div className="flex items-center justify-between text-xs text-[#E0F2F1] px-3 sm:px-4 py-1.5 min-w-max sm:min-w-0 gap-4 sm:gap-0">
          <div className="flex items-center space-x-2 sm:space-x-3 shrink-0">
            <span className="text-[#FFD700] font-bold flex items-center gap-1 text-[11px]">
              <TrendingUp className="w-3.5 h-3.5" />
              22K GOLD:
            </span>
            <span className="font-extrabold text-white tracking-wide">₹{rates.gold22k?.toLocaleString('en-IN')}/g</span>
          </div>

          <div className="flex items-center space-x-2 sm:space-x-3 shrink-0 text-[#E0F2F1]">
            <span className="text-[#E0F2F1]/80 text-[11px] font-medium">24K:</span>
            <span className="font-bold text-white">₹{rates.gold24k?.toLocaleString('en-IN')}</span>
            <span className="text-[#E0F2F1]/40">|</span>
            <span className="text-[#E0F2F1]/80 text-[11px] font-medium">Silver:</span>
            <span className="font-bold text-white">₹{rates.silver999}/g</span>
          </div>

          <div className="text-[10px] text-[#FFD700]/90 font-medium shrink-0 hidden md:block">
            Updated: {rates.lastUpdated}
          </div>
        </div>
      </div>

      {/* Navigation Drawer Modal */}
      <HeaderDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        activeTab={activeTab}
        onSelectTab={(tabId) => {
          setActiveTab(tabId);
          setIsDrawerOpen(false);
        }}
      />
    </header>
  );
}
