import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import MobileHeader from './components/layout/MobileHeader';
import BottomNavigation from './components/layout/BottomNavigation';
import Dashboard from './components/Dashboard';
import SalesInvoice from './components/SalesInvoice';
import Daybook from './components/Daybook';
import MetalRates from './components/MetalRates';
import PrintReceiptModal from './components/PrintReceiptModal';

function MainAppContent() {
  const { activeTab, printedInvoice, setPrintedInvoice } = useApp();

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 font-sans antialiased selection:bg-amber-400 selection:text-slate-950">
      <MobileHeader />

      <main className="w-full">
        {activeTab === 'dashboard' && <Dashboard />}
        {activeTab === 'new_invoice' && <SalesInvoice />}
        {activeTab === 'daybook' && <Daybook />}
        {activeTab === 'rates' && <MetalRates />}
      </main>

      <BottomNavigation />

      {printedInvoice && (
        <PrintReceiptModal
          invoice={printedInvoice}
          onClose={() => setPrintedInvoice(null)}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <MainAppContent />
    </AppProvider>
  );
}
