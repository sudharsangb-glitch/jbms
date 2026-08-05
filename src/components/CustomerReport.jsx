import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  Users, 
  Search, 
  Plus, 
  Printer, 
  Download, 
  CreditCard, 
  Phone, 
  FileText, 
  Edit3, 
  Trash2, 
  X, 
  UserCheck, 
  IndianRupee,
  ShoppingBag,
  Sparkles,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

import { exportToExcel } from '../utils/exportUtils';

export default function CustomerReport() {
  const { customers, addOrUpdateCustomer, deleteCustomer, bills } = useApp();
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('spent'); // 'spent' | 'bills' | 'name' | 'recent'
  const [selectedCustomer, setSelectedCustomer] = useState(null); // For purchase history modal
  const [editingCustomer, setEditingCustomer] = useState(null); // For Add/Edit modal
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const [formName, setFormName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formPan, setFormPan] = useState('');
  const [formAddress, setFormAddress] = useState('');
  const [formGstin, setFormGstin] = useState('');
  const [formError, setFormError] = useState('');

  // Handle open add modal
  const handleOpenAdd = () => {
    setEditingCustomer(null);
    setFormName('');
    setFormPhone('');
    setFormPan('');
    setFormAddress('');
    setFormGstin('');
    setFormError('');
    setIsEditModalOpen(true);
  };

  // Handle open edit modal
  const handleOpenEdit = (cust) => {
    setEditingCustomer(cust);
    setFormName(cust.name || '');
    setFormPhone(cust.phone || '');
    setFormPan(cust.pan || '');
    setFormAddress(cust.address || '');
    setFormGstin(cust.gstin || '');
    setFormError('');
    setIsEditModalOpen(true);
  };

  // Save customer record
  const handleSaveCustomer = (e) => {
    e.preventDefault();
    const cleanPhone = formPhone.replace(/\D/g, '').slice(0, 10);
    if (!formName.trim() || cleanPhone.length !== 10) {
      setFormError('Customer Name and a valid 10-digit Phone Number are mandatory!');
      return;
    }

    addOrUpdateCustomer({
      id: editingCustomer?.id,
      name: formName.trim(),
      phone: cleanPhone,
      pan: formPan.trim().toUpperCase(),
      address: formAddress.trim(),
      gstin: formGstin.trim().toUpperCase()
    });

    setIsEditModalOpen(false);
  };

  // Filter customers by search term
  const filteredCustomers = (customers || []).filter((c) => {
    const term = searchTerm.toLowerCase().trim();
    if (!term) return true;
    const nameMatch = c.name?.toLowerCase().includes(term);
    const phoneMatch = c.phone?.includes(term);
    const panMatch = c.pan?.toLowerCase().includes(term);
    return nameMatch || phoneMatch || panMatch;
  });

  // Sort customers
  const sortedCustomers = [...filteredCustomers].sort((a, b) => {
    if (sortBy === 'spent') return (b.totalSpent || 0) - (a.totalSpent || 0);
    if (sortBy === 'bills') return (b.totalBillsCount || 0) - (a.totalBillsCount || 0);
    if (sortBy === 'name') return (a.name || '').localeCompare(b.name || '');
    return 0;
  });

  // Calculate KPI stats
  const totalCustomerCount = customers?.length || 0;
  const totalLifetimeSpent = customers?.reduce((sum, c) => sum + (Number(c.totalSpent) || 0), 0) || 0;
  const avgSpentPerCustomer = totalCustomerCount > 0 ? Math.round(totalLifetimeSpent / totalCustomerCount) : 0;
  const customersWithPanCount = customers?.filter((c) => Boolean(c.pan?.trim())).length || 0;

  // Find customer bills for history modal
  const customerBills = selectedCustomer
    ? bills.filter((b) => 
        (selectedCustomer.phone && b.customer?.phone === selectedCustomer.phone) ||
        (selectedCustomer.name && b.customer?.name?.toLowerCase() === selectedCustomer.name.toLowerCase())
      )
    : [];

  const handlePrint = () => {
    window.print();
  };

  const handleExportCSV = () => {
    const headers = ['Customer Name', 'Phone Number', 'PAN Number', 'Address', 'GSTIN', 'Total Bills', 'Total Spent (INR)'];
    const rows = sortedCustomers.map((c) => [
      c.name || '',
      c.phone || '',
      c.pan || '',
      c.address || '',
      c.gstin || '',
      c.totalBillsCount || 0,
      c.totalSpent || 0
    ]);
    exportToExcel(`Customer_Directory_Report_${new Date().toISOString().split('T')[0]}.csv`, headers, rows);
  };

  return (
    <div className="px-3 sm:px-4 md:px-6 py-3 sm:py-4 max-w-full xl:max-w-7xl mx-auto space-y-5 pb-0">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 text-white p-5 rounded-2xl shadow-md border border-amber-500/30">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-amber-500/20 border border-amber-500/40 rounded-xl text-amber-400">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold tracking-wide text-amber-400">Customer Directory & Report</h1>
              <p className="text-xs text-slate-300">Separate customer records with PAN numbers, contact details & lifetime purchase history.</p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-3 py-2 rounded-xl border border-emerald-500 transition-all cursor-pointer shadow-sm"
          >
            <Download className="w-4 h-4 text-emerald-100" />
            <span>Excel Export</span>
          </button>

          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold px-3 py-2 rounded-xl border border-slate-700 transition-all"
          >
            <Printer className="w-4 h-4 text-amber-400" />
            <span>Print Report</span>
          </button>

          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black px-4 py-2 rounded-xl shadow transition-all active:scale-95"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>+ Add Customer</span>
          </button>
        </div>
      </div>

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold">
            <span>Total Customers</span>
            <Users className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-black text-slate-900">{totalCustomerCount}</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold">
            <span>Total Customer Sales</span>
            <IndianRupee className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-black text-emerald-600">₹{totalLifetimeSpent.toLocaleString('en-IN')}</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold">
            <span>Avg Spending / Cust</span>
            <Sparkles className="w-4 h-4 text-purple-500" />
          </div>
          <p className="text-2xl font-black text-purple-600">₹{avgSpentPerCustomer.toLocaleString('en-IN')}</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold">
            <span>PAN Registered</span>
            <CreditCard className="w-4 h-4 text-blue-500" />
          </div>
          <p className="text-2xl font-black text-blue-600">{customersWithPanCount}</p>
        </div>
      </div>

      {/* Search & Sort Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search by Name, Mobile, or PAN..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-xs font-bold text-slate-600">Sort By:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
          >
            <option value="spent">Total Spent (High to Low)</option>
            <option value="bills">Total Bills Count</option>
            <option value="name">Customer Name (A-Z)</option>
          </select>
        </div>
      </div>

      {/* Customer Directory Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-900 min-w-[640px]">
            <thead className="bg-slate-900 text-amber-400 uppercase tracking-wider text-[11px] font-extrabold border-b border-slate-800">
              <tr>
                <th className="p-3.5">#</th>
                <th className="p-3.5">Customer Name</th>
                <th className="p-3.5">Phone Number *</th>
                <th className="p-3.5">PAN Number</th>
                <th className="p-3.5">Address / GSTIN</th>
                <th className="p-3.5 text-center">Total Bills</th>
                <th className="p-3.5 text-right">Lifetime Spent (₹)</th>
                <th className="p-3.5 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {sortedCustomers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-500">
                    No customer records found matching your search.
                  </td>
                </tr>
              ) : (
                sortedCustomers.map((cust, idx) => (
                  <tr key={cust.id || idx} className="hover:bg-slate-50 transition-colors">
                    <td className="p-3.5 font-bold text-slate-400">{idx + 1}</td>

                    <td className="p-3.5">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-900 font-extrabold text-xs flex items-center justify-center border border-amber-200">
                          {cust.name ? cust.name.charAt(0).toUpperCase() : 'C'}
                        </div>
                        <div>
                          <span className="font-extrabold text-slate-900 block">{cust.name || 'N/A'}</span>
                          {cust.lastVisit && (
                            <span className="text-[10px] text-slate-400">Last visit: {cust.lastVisit}</span>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="p-3.5">
                      <span className="font-bold font-mono text-slate-900 flex items-center gap-1">
                        <Phone className="w-3 h-3 text-amber-500" />
                        {cust.phone || 'N/A'}
                      </span>
                    </td>

                    <td className="p-3.5">
                      {cust.pan ? (
                        <span className="font-mono font-extrabold text-[11px] bg-blue-50 text-blue-900 px-2 py-0.5 rounded border border-blue-200 tracking-wider">
                          {cust.pan}
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-400 italic">Not Provided</span>
                      )}
                    </td>

                    <td className="p-3.5">
                      <div className="space-y-0.5">
                        {cust.address && <p className="text-[11px] text-slate-600 truncate max-w-xs">{cust.address}</p>}
                        {cust.gstin && (
                          <span className="text-[10px] bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded font-mono font-bold">
                            GSTIN: {cust.gstin}
                          </span>
                        )}
                        {!cust.address && !cust.gstin && <span className="text-[10px] text-slate-400">-</span>}
                      </div>
                    </td>

                    <td className="p-3.5 text-center">
                      <span className="font-extrabold bg-slate-100 px-2 py-1 rounded-lg text-slate-800">
                        {cust.totalBillsCount || 0}
                      </span>
                    </td>

                    <td className="p-3.5 text-right">
                      <span className="font-black text-emerald-700 text-sm">
                        ₹{(cust.totalSpent || 0).toLocaleString('en-IN')}
                      </span>
                    </td>

                    <td className="p-3.5 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => setSelectedCustomer(cust)}
                          className="p-1.5 text-slate-700 hover:text-amber-600 bg-amber-50 hover:bg-amber-100 rounded-lg border border-amber-200 transition-colors"
                          title="View Purchase History"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => handleOpenEdit(cust)}
                          className="p-1.5 text-slate-700 hover:text-slate-950 bg-slate-100 hover:bg-slate-200 rounded-lg border border-slate-300 transition-colors"
                          title="Edit Customer Details"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => deleteCustomer(cust.id)}
                          className="p-1.5 text-rose-600 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 rounded-lg border border-rose-200 transition-colors"
                          title="Delete Record"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL 1: ADD / EDIT CUSTOMER MODAL */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden border border-slate-200 animate-in zoom-in-95 duration-200">
            <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between border-b border-amber-500/30">
              <div className="flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-amber-400" />
                <h3 className="font-extrabold text-sm text-amber-400">
                  {editingCustomer ? 'Edit Customer Details' : 'Add New Customer Record'}
                </h3>
              </div>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="w-7 h-7 rounded-full bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCustomer} className="p-5 space-y-4">
              {formError && (
                <div className="bg-rose-50 text-rose-700 p-3 rounded-xl border border-rose-200 text-xs font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Customer Name <span className="text-rose-600 font-black">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ramesh Kumar"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Phone Number <span className="text-rose-600 font-black">*</span>
                </label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  placeholder="10-digit mobile number"
                  value={formPhone}
                  onChange={(e) => {
                    setFormError('');
                    setFormPhone(e.target.value.replace(/\D/g, '').slice(0, 10));
                  }}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
                {formPhone && formPhone.length > 0 && formPhone.length < 10 && (
                  <p className="text-[10px] text-amber-600 font-bold mt-1">
                    Enter {10 - formPhone.length} more digit{10 - formPhone.length > 1 ? 's' : ''} (10 digits required)
                  </p>
                )}
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  PAN Number <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <input
                  type="text"
                  maxLength={10}
                  placeholder="e.g. ABCDE1234F"
                  value={formPan}
                  onChange={(e) => setFormPan(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-900 uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Address
                </label>
                <input
                  type="text"
                  placeholder="Door No, Street, City"
                  value={formAddress}
                  onChange={(e) => setFormAddress(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  GSTIN
                </label>
                <input
                  type="text"
                  placeholder="e.g. 33AAAAA1234A1Z8"
                  value={formGstin}
                  onChange={(e) => setFormGstin(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-mono font-semibold text-slate-900 uppercase focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs rounded-xl shadow"
                >
                  {editingCustomer ? 'Save Changes' : 'Create Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: CUSTOMER PURCHASE HISTORY MODAL */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden border border-slate-200 animate-in zoom-in-95 duration-200 max-h-[85vh] flex flex-col">
            <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between border-b border-amber-500/30 shrink-0">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5 text-amber-400" />
                <div>
                  <h3 className="font-extrabold text-sm text-amber-400">
                    Purchase History: {selectedCustomer.name}
                  </h3>
                  <p className="text-[11px] text-slate-400">Ph: {selectedCustomer.phone} | PAN: {selectedCustomer.pan || 'N/A'}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedCustomer(null)}
                className="w-7 h-7 rounded-full bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-3 flex-1">
              {customerBills.length === 0 ? (
                <div className="text-center py-8 bg-slate-50 rounded-2xl border border-dashed border-slate-300">
                  <p className="text-xs text-slate-500 font-bold">No completed invoices found for this customer.</p>
                </div>
              ) : (
                customerBills.map((b, idx) => (
                  <div key={idx} className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2 text-xs text-slate-900">
                    <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                      <div>
                        <span className="font-mono font-extrabold text-amber-900 bg-amber-100 px-2 py-0.5 rounded text-[11px]">
                          {b.invoiceNo}
                        </span>
                        <span className="text-[11px] text-slate-500 ml-2">{b.date} {b.time}</span>
                      </div>
                      <span className="font-black text-sm text-slate-950">
                        ₹{b.totals?.grandTotal?.toLocaleString('en-IN')}
                      </span>
                    </div>

                    <div className="space-y-1">
                      {b.items?.map((item, i) => (
                        <div key={i} className="flex justify-between text-[11px] text-slate-700">
                          <span>• {item.itemName || item.articleName} ({item.purity}) - Net {item.netWeight}g</span>
                          <span className="font-bold">₹{item.itemTotal?.toLocaleString('en-IN')}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
