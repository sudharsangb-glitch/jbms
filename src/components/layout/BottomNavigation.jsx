import React from 'react';
import { useApp } from '../../context/AppContext';
import { LayoutDashboard, PlusCircle, BookOpen, TrendingUp } from 'lucide-react';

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
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-slate-900 border-t border-slate-800 shadow-lg">
      <div className="max-w-md md:max-w-4xl mx-auto flex items-center justify-around h-16 px-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex flex-col items-center justify-center flex-1 py-1 transition-all duration-150 ${
                isActive ? 'text-amber-400 font-bold scale-105' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className="relative">
                <Icon className={`w-6 h-6 ${isActive ? 'stroke-[2.5]' : 'stroke-2'}`} />
                {tab.badge && (
                  <span className="absolute -top-1.5 -right-2.5 bg-amber-500 text-slate-950 font-extrabold text-[10px] w-4 h-4 rounded-full flex items-center justify-center border border-slate-900 animate-pulse">
                    {tab.badge}
                  </span>
                )}
              </div>
              <span className="text-[11px] mt-1 tracking-tight">{tab.label}</span>
              {isActive && (
                <div className="absolute top-0 w-8 h-1 bg-amber-400 rounded-b-full shadow-sm shadow-amber-400/50" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
