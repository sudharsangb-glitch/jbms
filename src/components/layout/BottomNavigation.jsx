import React from 'react';
import { useApp } from '../../context/AppContext';
import { LayoutDashboard, PlusCircle, BookOpen, TrendingUp, Archive } from 'lucide-react';

export default function BottomNavigation() {
  const { activeTab, setActiveTab, activeInvoice } = useApp();

  const itemCount = activeInvoice?.items?.length || 0;

  const tabs = [
    {
      id: 'dashboard',
      label: 'Overview',
      icon: LayoutDashboard
    },
    {
      id: 'new_invoice',
      label: 'New Bill',
      icon: PlusCircle,
      badge: itemCount > 0 ? itemCount : null
    },
    {
      id: 'opening_stock',
      label: 'Stock',
      icon: Archive
    },
    {
      id: 'daybook',
      label: 'Daybook',
      icon: BookOpen
    },
    {
      id: 'rates',
      label: 'Rates',
      icon: TrendingUp
    }
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-[#00897B] border-t border-[#00695C] shadow-lg">
      <div className="w-full max-w-full sm:max-w-lg md:max-w-4xl mx-auto flex items-center justify-around h-14 sm:h-16 px-1 sm:px-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex flex-col items-center justify-center flex-1 py-1 transition-all duration-150 min-w-0 ${
                isActive ? 'text-[#FFD700] font-bold scale-105' : 'text-[#E0F2F1]/70 hover:text-[#E0F2F1]'
              }`}
            >
              <div className="relative">
                <Icon className={`w-5 h-5 sm:w-6 sm:h-6 ${isActive ? 'stroke-[2.5]' : 'stroke-2'}`} />
                {tab.badge && (
                  <span className="absolute -top-1.5 -right-2 sm:-right-2.5 bg-[#FFC107] text-[#0B3C36] font-extrabold text-[9px] sm:text-[10px] w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full flex items-center justify-center border border-[#00695C] animate-pulse">
                    {tab.badge}
                  </span>
                )}
              </div>
              <span className="text-[10px] sm:text-[11px] mt-0.5 sm:mt-1 tracking-tight truncate max-w-full px-0.5">{tab.label}</span>
              {isActive && (
                <div className="absolute top-0 w-6 sm:w-8 h-1 bg-[#FFD700] rounded-b-full shadow-sm shadow-[#FFD700]/50" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
