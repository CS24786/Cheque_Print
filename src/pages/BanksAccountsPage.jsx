import React, { useState, useEffect } from 'react';
import {
  Landmark,
  Building2,
  Plus,
  Search,
  CheckCircle,
  XCircle,
  Edit2,
  CreditCard,
  Hash,
  MapPin,
  X,
  AlertCircle,
  FileCheck2,
  Eye,
  Trash2
} from 'lucide-react';
import { toast } from 'sonner';
import TablePagination from '../components/common/TablePagination.jsx';

export default function BanksAccountsPage() {
  const [banks, setBanks] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedBankFilter, setSelectedBankFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // View Modal
  const [viewingAccount, setViewingAccount] = useState(null);
  const [isViewOpen, setIsViewOpen] = useState(false);

  // Modals
  const [isAddBankOpen, setIsAddBankOpen] = useState(false);
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState(null);

  // Bank Form State
  const [bankForm, setBankForm] = useState({ name: '', code: '' });
  const [bankSubmitting, setBankSubmitting] = useState(false);

  // Account Form State
  const [accountForm, setAccountForm] = useState({
    bank_id: '',
    account_title: '',
    account_number: '',
    branch_name: '',
    branch_code: '',
    self_payee_text: ''
  });
  const [accountSubmitting, setAccountSubmitting] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [banksRes, accountsRes] = await Promise.all([
        window.api.banks.getBanks(),
        window.api.banks.getAllAccounts()
      ]);

      if (banksRes.success) setBanks(banksRes.data || []);
      if (accountsRes.success) setAccounts(accountsRes.data || []);
    } catch (err) {
      toast.error('Failed to load bank data: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateBank = async (e) => {
    e.preventDefault();
    if (!bankForm.name.trim()) {
      toast.error('Bank name is required');
      return;
    }

    try {
      setBankSubmitting(true);
      const res = await window.api.banks.addBank(bankForm);
      if (res.success) {
        toast.success(`Bank "${bankForm.name}" created successfully`);
        setBankForm({ name: '', code: '' });
        setIsAddBankOpen(false);
        loadData();
      } else {
        toast.error(res.error || 'Failed to add bank');
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBankSubmitting(false);
    }
  };

  const openAddAccountModal = () => {
    setEditingAccount(null);
    setAccountForm({
      bank_id: banks[0]?.id ? String(banks[0].id) : '',
      account_title: '',
      account_number: '',
      branch_name: '',
      branch_code: '',
      self_payee_text: ''
    });
    setIsAccountModalOpen(true);
  };

  const openEditAccountModal = (acc) => {
    setEditingAccount(acc);
    setAccountForm({
      bank_id: String(acc.bank_id),
      account_title: acc.account_title || '',
      account_number: acc.account_number || '',
      branch_name: acc.branch_name || '',
      branch_code: acc.branch_code || '',
      self_payee_text: acc.self_payee_text || ''
    });
    setIsAccountModalOpen(true);
  };

  const handleSaveAccount = async (e) => {
    e.preventDefault();
    if (!accountForm.bank_id) {
      toast.error('Please select a bank');
      return;
    }
    if (!accountForm.account_title.trim()) {
      toast.error('Account title is required');
      return;
    }
    if (!accountForm.account_number.trim()) {
      toast.error('Account number / IBAN is required');
      return;
    }

    try {
      setAccountSubmitting(true);
      const payload = {
        bank_id: parseInt(accountForm.bank_id, 10),
        account_title: accountForm.account_title.trim(),
        account_number: accountForm.account_number.trim(),
        branch_name: accountForm.branch_name.trim(),
        branch_code: accountForm.branch_code.trim(),
        self_payee_text: accountForm.self_payee_text.trim() || accountForm.account_title.trim()
      };

      if (editingAccount) {
        const res = await window.api.banks.updateAccount(editingAccount.id, payload);
        if (res.success) {
          toast.success('Bank account updated successfully');
          setIsAccountModalOpen(false);
          loadData();
        } else {
          toast.error(res.error || 'Failed to update account');
        }
      } else {
        const res = await window.api.banks.addAccount(payload);
        if (res.success) {
          toast.success('New bank account created and template registered');
          setIsAccountModalOpen(false);
          loadData();
        } else {
          toast.error(res.error || 'Failed to create account');
        }
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAccountSubmitting(false);
    }
  };

  const handleToggleAccountStatus = async (id, currentStatus) => {
    try {
      const res = await window.api.banks.toggleAccountStatus(id);
      if (res.success) {
        toast.success(currentStatus === 1 ? 'Account deactivated' : 'Account activated');
        loadData();
      } else {
        toast.error(res.error || 'Failed to toggle status');
      }
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteAccount = async (account) => {
    if (!window.confirm(`Are you sure you want to delete bank account "${account.account_title}" (${account.account_number})?`)) return;
    try {
      if (window.api?.banks?.deleteAccount) {
        const res = await window.api.banks.deleteAccount(account.id);
        if (res?.success) {
          toast.success(`Account "${account.account_title}" deleted successfully!`);
          loadData();
        } else {
          toast.error(res?.error || 'Failed to delete account');
        }
      }
    } catch (err) {
      toast.error(err.message || 'Error deleting account');
    }
  };

  // Filter accounts
  const filteredAccounts = accounts.filter((acc) => {
    const matchesSearch =
      acc.account_title.toLowerCase().includes(search.toLowerCase()) ||
      acc.account_number.toLowerCase().includes(search.toLowerCase()) ||
      (acc.branch_name && acc.branch_name.toLowerCase().includes(search.toLowerCase())) ||
      (acc.bank_name && acc.bank_name.toLowerCase().includes(search.toLowerCase()));

    const matchesBank = selectedBankFilter ? String(acc.bank_id) === selectedBankFilter : true;
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && acc.is_active === 1) ||
      (statusFilter === 'inactive' && acc.is_active === 0);

    return matchesSearch && matchesBank && matchesStatus;
  });

  useEffect(() => {
    setCurrentPage(1);
  }, [search, selectedBankFilter, statusFilter]);

  const paginatedAccounts = filteredAccounts.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  return (
    <div className="space-y-6 select-none max-w-7xl mx-auto pb-12">
      {/* Page Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0f2342] flex items-center space-x-2.5">
            <Landmark className="w-6 h-6 text-blue-700" />
            <span>Banks & Bank Accounts</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Manage your distribution company bank accounts, IBANs, branches, and cheque book profiles.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setIsAddBankOpen(true)}
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-xs transition cursor-pointer"
          >
            <Building2 className="w-4 h-4 text-blue-600" />
            <span>Add Bank</span>
          </button>

          <button
            onClick={openAddAccountModal}
            className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-600/30 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Bank Account</span>
          </button>
        </div>
      </div>

      {/* Summary Metrics (4 Cards matching Dashboard Design) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Bank Accounts */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-500">Total Bank Accounts</span>
              <h2 className="text-2xl font-black text-[#0f2342] mt-1 font-mono">{accounts.length}</h2>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <CreditCard className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs pt-2 border-t border-slate-100">
            <span className="text-blue-600 font-bold flex items-center space-x-0.5">
              <span>Commercial & Islamic</span>
            </span>
            <svg className="w-16 h-5 text-blue-500" viewBox="0 0 64 20" fill="none">
              <path d="M2 14 L14 10 L26 15 L38 6 L50 9 L62 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        {/* Card 2: Active Accounts */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-500">Active Accounts</span>
              <h2 className="text-2xl font-black text-emerald-700 mt-1 font-mono">
                {accounts.filter((a) => a.is_active === 1).length}
              </h2>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <CheckCircle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs pt-2 border-t border-slate-100">
            <span className="text-emerald-600 font-bold flex items-center space-x-0.5">
              <span>↑ 100% Operational</span>
            </span>
            <svg className="w-16 h-5 text-emerald-500" viewBox="0 0 64 20" fill="none">
              <path d="M2 16 L14 13 L26 14 L38 8 L50 11 L62 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        {/* Card 3: Registered Banks */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-500">Registered Banks</span>
              <h2 className="text-2xl font-black text-[#0f2342] mt-1 font-mono">{banks.length}</h2>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Landmark className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs pt-2 border-t border-slate-100">
            <span className="text-slate-500 font-medium">Partner Banking Hubs</span>
            <svg className="w-16 h-5 text-amber-500" viewBox="0 0 64 20" fill="none">
              <path d="M2 12 L14 15 L26 8 L38 10 L50 5 L62 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        {/* Card 4: Calibrated Cheque Profiles */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-500">Cheque Profiles</span>
              <h2 className="text-2xl font-black text-purple-800 mt-1 font-mono">{accounts.length}</h2>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
              <FileCheck2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs pt-2 border-t border-slate-100">
            <span className="text-purple-600 font-bold">Ready for Leaf Printing</span>
            <svg className="w-16 h-5 text-purple-500" viewBox="0 0 64 20" fill="none">
              <path d="M2 15 L14 11 L26 13 L38 6 L50 8 L62 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search account title, IBAN, branch..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          <select
            value={selectedBankFilter}
            onChange={(e) => setSelectedBankFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-[#0f2342]"
          >
            <option value="">All Banks ({banks.length})</option>
            {banks.map((b) => (
              <option key={b.id} value={String(b.id)}>
                {b.name} {b.code ? `(${b.code})` : ''}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-[#0f2342]"
          >
            <option value="all">All Statuses ({accounts.length})</option>
            <option value="active">Active Only ({accounts.filter((a) => a.is_active === 1).length})</option>
            <option value="inactive">Inactive Only ({accounts.filter((a) => a.is_active === 0).length})</option>
          </select>
        </div>
      </div>

      {/* Accounts Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-sm">
            <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            Loading bank accounts...
          </div>
        ) : filteredAccounts.length === 0 ? (
          <div className="p-12 text-center">
            <Landmark className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-700">No Bank Accounts Found</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              {accounts.length === 0
                ? 'Your system currently has 0 bank accounts. Click "Add Bank Account" above or load sample distribution data from Settings.'
                : 'No accounts match your search filter.'}
            </p>
            {accounts.length === 0 && (
              <button
                onClick={openAddAccountModal}
                className="mt-4 inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold shadow hover:bg-blue-700 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add First Bank Account</span>
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200 text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                  <th className="py-3.5 px-5">Bank Name</th>
                  <th className="py-3.5 px-5">Account Title</th>
                  <th className="py-3.5 px-5">Account Number / IBAN</th>
                  <th className="py-3.5 px-5">Branch Details</th>
                  <th className="py-3.5 px-5">Self Payee Text</th>
                  <th className="py-3.5 px-5 text-center">Status</th>
                  <th className="py-3.5 px-5 text-right whitespace-nowrap min-w-[125px]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                {paginatedAccounts.map((acc) => (
                  <tr key={acc.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-4 px-5">
                      <div className="flex items-center space-x-2.5">
                        <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-700 font-bold shrink-0">
                          <Building2 className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="font-bold text-slate-800">{acc.bank_name || 'Bank'}</div>
                          {acc.branch_code && (
                            <div className="text-[10px] text-slate-400">Code: {acc.branch_code}</div>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-5 font-semibold text-slate-800">
                      {acc.account_title}
                    </td>

                    <td className="py-4 px-5 font-mono text-[11px] text-slate-600 bg-slate-50/50 rounded-lg">
                      {acc.account_number}
                    </td>

                    <td className="py-4 px-5">
                      <div className="flex items-center space-x-1.5 text-slate-600">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate max-w-[160px]">{acc.branch_name || 'Main Branch'}</span>
                      </div>
                    </td>

                    <td className="py-4 px-5 text-slate-600 truncate max-w-[160px]">
                      {acc.self_payee_text || acc.account_title}
                    </td>

                    <td className="py-4 px-5 text-center">
                      <button
                        onClick={() => handleToggleAccountStatus(acc.id, acc.is_active)}
                        className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[10px] font-bold border transition ${
                          acc.is_active === 1
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                            : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200'
                        }`}
                      >
                        {acc.is_active === 1 ? (
                          <>
                            <CheckCircle className="w-3 h-3 text-emerald-600" />
                            <span>Active</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="w-3 h-3 text-slate-400" />
                            <span>Inactive</span>
                          </>
                        )}
                      </button>
                    </td>

                    <td className="py-4 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end space-x-1">
                        <button
                          onClick={() => {
                            setViewingAccount(acc);
                            setIsViewOpen(true);
                          }}
                          title="View Account Details"
                          className="p-1.5 rounded-lg text-slate-600 hover:text-blue-700 hover:bg-blue-50 transition cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        <button
                          onClick={() => openEditAccountModal(acc)}
                          title="Edit Account"
                          className="p-1.5 rounded-lg text-slate-600 hover:text-amber-700 hover:bg-amber-50 transition cursor-pointer"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>

                        <button
                          onClick={() => handleDeleteAccount(acc)}
                          title="Delete Account"
                          className="p-1.5 rounded-lg text-slate-600 hover:text-rose-700 hover:bg-rose-50 transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Table Pagination */}
        <TablePagination
          currentPage={currentPage}
          totalItems={filteredAccounts.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
          pageSizeOptions={[10, 20, 50, 100]}
        />
      </div>

      {/* MODAL: ADD BANK */}
      {isAddBankOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center space-x-2">
                <Building2 className="w-5 h-5 text-blue-700" />
                <h3 className="font-bold text-slate-800 text-base">Add New Bank</h3>
              </div>
              <button
                onClick={() => setIsAddBankOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateBank} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Bank Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. The Bank of Punjab"
                  value={bankForm.name}
                  onChange={(e) => setBankForm({ ...bankForm, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Bank Short Code (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. BOP, BAFL, MEZN"
                  value={bankForm.code}
                  onChange={(e) => setBankForm({ ...bankForm, code: e.target.value.toUpperCase() })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 uppercase"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsAddBankOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={bankSubmitting}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-600/30 transition disabled:opacity-50"
                >
                  {bankSubmitting ? 'Saving...' : 'Save Bank'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD / EDIT ACCOUNT */}
      {isAccountModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center space-x-2">
                <Landmark className="w-5 h-5 text-blue-700" />
                <h3 className="font-bold text-slate-800 text-base">
                  {editingAccount ? 'Edit Bank Account' : 'Add New Bank Account'}
                </h3>
              </div>
              <button
                onClick={() => setIsAccountModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAccount} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Select Bank <span className="text-red-500">*</span>
                </label>
                <select
                  required
                  value={accountForm.bank_id}
                  onChange={(e) => setAccountForm({ ...accountForm, bank_id: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 bg-white"
                >
                  <option value="">-- Choose Bank --</option>
                  {banks.map((b) => (
                    <option key={b.id} value={String(b.id)}>
                      {b.name} {b.code ? `(${b.code})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Account Title (Printed on Cheque leaf) <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. TALHA NAWAZ AND MUHAMMAD NAWAZ"
                  value={accountForm.account_title}
                  onChange={(e) => setAccountForm({ ...accountForm, account_title: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Account Number / Full IBAN <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. PK37 BPUN 5530 3242 3930 0016"
                  value={accountForm.account_number}
                  onChange={(e) => setAccountForm({ ...accountForm, account_number: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Branch Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Chak Jhumra Branch"
                    value={accountForm.branch_name}
                    onChange={(e) => setAccountForm({ ...accountForm, branch_name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Branch Code
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 0133"
                    value={accountForm.branch_code}
                    onChange={(e) => setAccountForm({ ...accountForm, branch_code: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Self-Cheque Payee Text
                </label>
                <input
                  type="text"
                  placeholder="Default payee name when writing Self cheques"
                  value={accountForm.self_payee_text}
                  onChange={(e) => setAccountForm({ ...accountForm, self_payee_text: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  Leave blank to automatically use the Account Title.
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsAccountModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={accountSubmitting}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-600/30 transition disabled:opacity-50"
                >
                  {accountSubmitting ? 'Saving...' : editingAccount ? 'Update Account' : 'Save Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW ACCOUNT DETAILS MODAL */}
      {isViewOpen && viewingAccount && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-white">
              <div className="flex items-center space-x-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-700 font-bold shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-base">{viewingAccount.account_title}</h3>
                  <span className="text-[11px] text-slate-400 font-semibold">{viewingAccount.bank_name || 'Bank'}</span>
                </div>
              </div>
              <button
                onClick={() => setIsViewOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-medium">Status:</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${viewingAccount.is_active === 1 ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-500 border-slate-200'}`}>
                    {viewingAccount.is_active === 1 ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-medium">Account / IBAN:</span>
                  <span className="font-mono font-bold text-slate-900">{viewingAccount.account_number}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-medium">Branch Details:</span>
                  <span className="font-semibold text-slate-800">
                    {viewingAccount.branch_name || 'Main Branch'} {viewingAccount.branch_code ? `(${viewingAccount.branch_code})` : ''}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-medium">Self Payee Text:</span>
                  <span className="font-semibold text-slate-800">{viewingAccount.self_payee_text || viewingAccount.account_title}</span>
                </div>
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsViewOpen(false);
                    openEditAccountModal(viewingAccount);
                  }}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold transition"
                >
                  Edit Account
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
