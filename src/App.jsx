import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import MobileHeader from './components/layout/MobileHeader';
import BottomNavigation from './components/layout/BottomNavigation';
import Dashboard from './components/Dashboard';
import SalesInvoice from './components/SalesInvoice';
import Daybook from './components/Daybook';
import MetalRates from './components/MetalRates';
import CategorySetting from './components/CategorySetting';
import AutoNumberingSetting from './components/AutoNumberingSetting';
import Purchase from './components/Purchase';
import OpeningStock from './components/OpeningStock';
import MonthlyReport from './components/MonthlyReport';
import PurchaseReport from './components/PurchaseReport';
import SalesReport from './components/SalesReport';
import CustomerReport from './components/CustomerReport';
import StockReport from './components/StockReport';
import PrintReceiptModal from './components/PrintReceiptModal';

function MainAppContent() {
  const { activeTab, printedInvoice, setPrintedInvoice } = useApp();

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 font-sans antialiased selection:bg-amber-400 selection:text-slate-950 overflow-x-hidden w-full">
      <MobileHeader />

      <main className="w-full max-w-full pb-24 sm:pb-28 md:pb-36 overflow-x-hidden">
        {activeTab === 'dashboard' && <Dashboard />}
        {activeTab === 'new_invoice' && <SalesInvoice />}
        {activeTab === 'purchase' && <Purchase />}
        {activeTab === 'opening_stock' && <OpeningStock />}
        {activeTab === 'monthly_report' && <MonthlyReport />}
        {activeTab === 'purchase_report' && <PurchaseReport />}
        {activeTab === 'sales_report' && <SalesReport />}
        {activeTab === 'customer_report' && <CustomerReport />}
        {activeTab === 'stock_report' && <StockReport />}
        {activeTab === 'daybook' && <Daybook />}
        {activeTab === 'rates' && <MetalRates />}
        {activeTab === 'categories' && <CategorySetting />}
        {activeTab === 'numbering' && <AutoNumberingSetting />}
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
