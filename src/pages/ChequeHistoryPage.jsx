import React, { useState, useEffect } from 'react';
import {
  Search,
  Filter,
  Printer,
  XCircle,
  CheckCircle2,
  Eye,
  Calendar,
  Building2,
  RefreshCw,
  ArrowUpDown,
  FileText,
  History
} from 'lucide-react';
import { formatPaisa } from '../utils/currency.js';
import { toast } from 'sonner';
import ChequeDetailsModal from '../components/modals/ChequeDetailsModal.jsx';
import ReprintModal from '../components/modals/ReprintModal.jsx';
import StatusUpdateModal from '../components/modals/StatusUpdateModal.jsx';
import CancelChequeModal from '../components/modals/CancelChequeModal.jsx';
import ChequeReportModal from '../components/modals/ChequeReportModal.jsx';
import TablePagination from '../components/common/TablePagination.jsx';

export default function ChequeHistoryPage() {
  const [cheques, setCheques] = useState([]);
  const [banks, setBanks] = useState([]);
  const [loading, setLoading] = useState(true);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Filters
  const [search, setSearch] = useState('');
  const [bankId, setBankId] = useState('');
  const [paymentType, setPaymentType] = useState('');
  const [status, setStatus] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Selected Cheque for Modals
  const [activeCheque, setActiveCheque] = useState(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isReprintOpen, setIsReprintOpen] = useState(false);
  const [isStatusUpdateOpen, setIsStatusUpdateOpen] = useState(false);
  const [isCancelOpen, setIsCancelOpen] = useState(false);
  const [isReportOpen, setIsReportOpen] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      if (!window.api) return;

      const [bRes, cRes] = await Promise.all([
        window.api.banks.getBanks(),
        window.api.cheques.getCheques({
          search,
          bank_id: bankId ? parseInt(bankId, 10) : null,
          payment_type: paymentType || null,
          status: status || null,
          start_date: startDate || null,
          end_date: endDate || null
        })
      ]);

      if (bRes.success) setBanks(bRes.data);
      if (cRes.success) setCheques(cRes.data);
    } catch (err) {
      console.error('Error fetching cheque records:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [bankId, paymentType, status, startDate, endDate]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    loadData();
  };

  const handleClearFilters = () => {
    setSearch('');
    setBankId('');
    setPaymentType('');
    setStatus('');
    setStartDate('');
    setEndDate('');
    setCurrentPage(1);
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [search, bankId, paymentType, status, startDate, endDate]);

  const paginatedCheques = cheques.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  // Open full details modal with print/status history
  const handleOpenDetails = async (cheque) => {
    try {
      if (window.api) {
        const res = await window.api.cheques.getChequeById(cheque.id);
        if (res.success) {
          setActiveCheque(res.data);
          setIsDetailsOpen(true);
          return;
        }
      }
    } catch (err) {
      console.warn('Error loading full cheque details:', err);
    }
    setActiveCheque(cheque);
    setIsDetailsOpen(true);
  };

  const statusColors = {
    Issued: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    Cleared: 'bg-blue-100 text-blue-800 border-blue-300',
    Cancelled: 'bg-rose-100 text-rose-800 border-rose-300',
    Bounced: 'bg-amber-100 text-amber-800 border-amber-300',
    'Print Failed': 'bg-slate-100 text-slate-800 border-slate-300',
    Pending: 'bg-purple-100 text-purple-800 border-purple-300'
  };

  // Filtered Totals
  const totalAmountPaisa = cheques.reduce((acc, c) => acc + (c.status !== 'Cancelled' ? c.amount_paisa : 0), 0);
  const clearedCheques = cheques.filter((c) => c.status === 'Cleared');
  const clearedAmountPaisa = clearedCheques.reduce((acc, c) => acc + c.amount_paisa, 0);
  const issuedCheques = cheques.filter((c) => c.status === 'Issued');
  const issuedAmountPaisa = issuedCheques.reduce((acc, c) => acc + c.amount_paisa, 0);

  return (
    <div className="space-y-6 select-none max-w-7xl mx-auto pb-12">
      {/* Page Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0f2342] flex items-center space-x-2.5">
            <History className="w-6 h-6 text-blue-700" />
            <span>Cheque Register & Audit History</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Complete audit trail of printed, cleared, and voided cheques with reprint history and status management.
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          <button
            onClick={() => setIsReportOpen(true)}
            className="flex items-center space-x-1.5 px-3.5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs transition cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Generate Report</span>
          </button>
        </div>
      </div>

      {/* Top 4 Summary Cards (Matching Dashboard Design System) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Records */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-500">Total Records</span>
              <h2 className="text-2xl font-black text-[#0f2342] mt-1 font-mono">{cheques.length}</h2>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs pt-2 border-t border-slate-100">
            <span className="text-blue-600 font-bold flex items-center space-x-0.5">
              <span>All Historical Cheques</span>
            </span>
            <svg className="w-16 h-5 text-blue-500" viewBox="0 0 64 20" fill="none">
              <path d="M2 14 L14 10 L26 15 L38 6 L50 9 L62 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        {/* Card 2: Total Disbursed */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-500">Total Disbursed</span>
              <h2 className="text-xl font-black text-emerald-700 mt-1 font-mono truncate">
                PKR {formatPaisa(totalAmountPaisa)}
              </h2>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 font-bold text-xs">
              PKR
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs pt-2 border-t border-slate-100">
            <span className="text-emerald-600 font-bold flex items-center space-x-0.5">
              <span>Net Active Amount</span>
            </span>
            <svg className="w-16 h-5 text-emerald-500" viewBox="0 0 64 20" fill="none">
              <path d="M2 16 L14 13 L26 14 L38 8 L50 11 L62 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        {/* Card 3: Cleared Payments */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-500">Cleared Payments</span>
              <h2 className="text-xl font-black text-blue-700 mt-1 font-mono truncate">
                PKR {formatPaisa(clearedAmountPaisa)}
              </h2>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs pt-2 border-t border-slate-100">
            <span className="text-blue-600 font-bold flex items-center space-x-0.5">
              <span>{clearedCheques.length} Cleared Cheques</span>
            </span>
            <svg className="w-16 h-5 text-blue-500" viewBox="0 0 64 20" fill="none">
              <path d="M2 12 L14 15 L26 8 L38 10 L50 5 L62 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        {/* Card 4: Issued / In-Transit */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-500">Issued / In-Transit</span>
              <h2 className="text-xl font-black text-amber-700 mt-1 font-mono truncate">
                PKR {formatPaisa(issuedAmountPaisa)}
              </h2>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Calendar className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs pt-2 border-t border-slate-100">
            <span className="text-amber-600 font-bold flex items-center space-x-0.5">
              <span>{issuedCheques.length} Pending Clearing</span>
            </span>
            <svg className="w-16 h-5 text-amber-500" viewBox="0 0 64 20" fill="none">
              <path d="M2 15 L14 11 L26 13 L38 6 L50 8 L62 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
        </div>
      </div>

      {/* Search & Filter Header Card */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-[#0f2342]">
              Cheque Payment Records & Reconciliations
            </h2>
            <p className="text-xs text-slate-500">
              Audit trail of all issued, cleared, cancelled, and bounced cheque leaves.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={loadData}
              className="p-2 text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition cursor-pointer"
              title="Refresh Records"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Filter Controls Row */}
        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-3">
          {/* Search Input */}
          <div className="md:col-span-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search cheque #, payee, or memo..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#0f2342]"
              />
            </div>
          </div>

          {/* Bank Filter */}
          <div>
            <select
              value={bankId}
              onChange={(e) => setBankId(e.target.value)}
              className="w-full px-2.5 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#0f2342]"
            >
              <option value="">All Banks</option>
              {banks.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>

          {/* Payment Type Filter */}
          <div>
            <select
              value={paymentType}
              onChange={(e) => setPaymentType(e.target.value)}
              className="w-full px-2.5 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#0f2342]"
            >
              <option value="">All Types</option>
              <option value="Party">Party</option>
              <option value="Cash">Cash</option>
              <option value="Self">Self</option>
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full px-2.5 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#0f2342]"
            >
              <option value="">All Statuses</option>
              <option value="Issued">Issued</option>
              <option value="Cleared">Cleared</option>
              <option value="Cancelled">Cancelled</option>
              <option value="Bounced">Bounced</option>
              <option value="Print Failed">Print Failed</option>
              <option value="Pending">Pending</option>
            </select>
          </div>

          {/* Date Filter */}
          <div className="flex items-center space-x-1">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-1/2 px-2 py-2 bg-slate-50 border border-slate-300 rounded-lg text-[11px] focus:outline-none"
              title="Start Date"
            />
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-1/2 px-2 py-2 bg-slate-50 border border-slate-300 rounded-lg text-[11px] focus:outline-none"
              title="End Date"
            />
          </div>
        </form>
      </div>

      {/* Summary Filter Pill */}
      <div className="flex items-center justify-between text-xs bg-slate-100/80 px-4 py-2.5 rounded-xl border border-slate-200">
        <span className="text-slate-600 font-medium">
          Showing <span className="font-bold text-slate-900">{cheques.length}</span> cheque records
        </span>
        <span className="text-slate-700 font-medium">
          Total Valid Disbursed: <span className="font-mono font-bold text-emerald-800">Rs. {formatPaisa(totalAmountPaisa)}</span>
        </span>
      </div>

      {/* Main Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100 text-slate-700 uppercase tracking-wider font-bold border-b border-slate-200">
              <tr>
                <th className="py-3.5 px-4 text-[11px]">Cheque #</th>
                <th className="py-3.5 px-4 text-[11px]">Bank & Account</th>
                <th className="py-3.5 px-4 text-[11px]">Payee / Party</th>
                <th className="py-3.5 px-4 text-[11px]">Type</th>
                <th className="py-3.5 px-4 text-[11px]">Cheque Date</th>
                <th className="py-3.5 px-4 text-[11px] text-right">Amount (PKR)</th>
                <th className="py-3.5 px-4 text-[11px] text-center">Status</th>
                <th className="py-3.5 px-4 text-[11px] text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {loading ? (
                <tr>
                  <td colSpan="8" className="py-12 text-center text-slate-400">Loading cheque records...</td>
                </tr>
              ) : paginatedCheques.length > 0 ? (
                paginatedCheques.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                      #{c.cheque_number}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-800">{c.bank_name}</p>
                      <p className="text-[11px] text-slate-500 font-mono truncate max-w-[170px]">{c.account_number}</p>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-900 truncate max-w-[200px]">
                      {c.payee_name}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium text-[11px]">
                        {c.payment_type}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-600">
                      {c.cheque_date}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900">
                      Rs. {formatPaisa(c.amount_paisa)}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${statusColors[c.status] || 'bg-slate-100 text-slate-800'}`}>
                        {c.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-1 shrink-0">
                      <button
                        onClick={() => handleOpenDetails(c)}
                        title="View Full Details & Audit Trail"
                        className="p-1.5 rounded-lg text-slate-600 hover:text-blue-700 hover:bg-blue-50 transition cursor-pointer"
                      >
                        <Eye className="w-4 h-4" />
                      </button>

                      {c.status !== 'Cancelled' && (
                        <>
                          <button
                            onClick={() => { setActiveCheque(c); setIsReprintOpen(true); }}
                            title="Reprint Cheque Leaf"
                            className="p-1.5 rounded-lg text-slate-600 hover:text-indigo-700 hover:bg-indigo-50 transition cursor-pointer"
                          >
                            <Printer className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => { setActiveCheque(c); setIsStatusUpdateOpen(true); }}
                            title="Update Status (Cleared / Bounced)"
                            className="p-1.5 rounded-lg text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 transition cursor-pointer"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => { setActiveCheque(c); setIsCancelOpen(true); }}
                            title="Cancel / Void Cheque"
                            className="p-1.5 rounded-lg text-slate-600 hover:text-rose-700 hover:bg-rose-50 transition cursor-pointer"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="8" className="py-12 text-center text-slate-400">
                    <p className="font-medium text-sm">No cheque records match your search criteria.</p>
                    <button
                      onClick={handleClearFilters}
                      className="mt-2 text-xs text-blue-600 underline font-semibold cursor-pointer"
                    >
                      Clear All Filters
                    </button>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Table Pagination */}
        <TablePagination
          currentPage={currentPage}
          totalItems={cheques.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
          pageSizeOptions={[10, 20, 50, 100]}
        />
      </div>

      {/* Modals */}
      <ChequeDetailsModal
        isOpen={isDetailsOpen}
        onClose={() => setIsDetailsOpen(false)}
        cheque={activeCheque}
        onReprintClick={(c) => { setActiveCheque(c); setIsReprintOpen(true); }}
        onStatusUpdateClick={(c) => { setActiveCheque(c); setIsStatusUpdateOpen(true); }}
        onCancelClick={(c) => { setActiveCheque(c); setIsCancelOpen(true); }}
      />

      <ReprintModal
        isOpen={isReprintOpen}
        onClose={() => setIsReprintOpen(false)}
        cheque={activeCheque}
        onReprintComplete={() => loadData()}
      />

      <StatusUpdateModal
        isOpen={isStatusUpdateOpen}
        onClose={() => setIsStatusUpdateOpen(false)}
        cheque={activeCheque}
        onStatusUpdated={() => loadData()}
      />

      <CancelChequeModal
        isOpen={isCancelOpen}
        onClose={() => setIsCancelOpen(false)}
        cheque={activeCheque}
        onCancelled={() => loadData()}
      />

      <ChequeReportModal
        isOpen={isReportOpen}
        onClose={() => setIsReportOpen(false)}
        cheques={cheques}
        filters={{
          start_date: startDate,
          end_date: endDate,
          bank_name: banks.find((b) => String(b.id) === String(bankId))?.name,
          payment_type: paymentType,
          status: status
        }}
      />
    </div>
  );
}
