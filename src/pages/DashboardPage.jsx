import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FileCheck2,
  Calendar,
  Clock,
  ArrowUpRight,
  FilePlus2,
  History,
  Building2,
  Users,
  Landmark,
  BarChart3,
  PieChart as PieIcon,
  ChevronRight,
  RefreshCw,
  Sliders,
  DollarSign,
  TrendingUp,
  FileText
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { formatPaisa } from '../utils/currency.js';
import { toast } from 'sonner';

const BANK_COLORS = ['#2563eb', '#06b6d4', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'];

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [timeFilter, setTimeFilter] = useState('30D');

  const fetchStats = async () => {
    try {
      if (window.api) {
        const res = await window.api.dashboard.getStats();
        if (res.success) {
          setStats(res.data);
        }
      }
    } catch (err) {
      console.error('Error fetching dashboard stats:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const statusColors = {
    Issued: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Cleared: 'bg-blue-50 text-blue-700 border-blue-200',
    Cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
    Bounced: 'bg-amber-50 text-amber-700 border-amber-200',
    'Print Failed': 'bg-slate-100 text-slate-700 border-slate-200',
    Pending: 'bg-purple-50 text-purple-700 border-purple-200'
  };

  const monthlyData = stats?.monthlyAnalytics && stats.monthlyAnalytics.length > 0
    ? stats.monthlyAnalytics
    : [];

  const bankData = stats?.bankDistribution && stats.bankDistribution.length > 0
    ? stats.bankDistribution
    : [];

  return (
    <div className="space-y-6 select-none max-w-7xl mx-auto pb-10">
      {/* 1. TOP WELCOME BANNER (Clean, crisp white header) */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold text-blue-600 uppercase tracking-wider block">
            Welcome Back,
          </span>
          <h1 className="text-2xl font-black tracking-tight text-[#0f2342] mt-0.5">
            Al-Madina Traders Distribution
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage physical cheque issuances, commercial bank disbursements and wholesale supplier payments efficiently
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          <Link
            to="/new-cheque"
            className="flex items-center space-x-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-600/30 transition cursor-pointer"
          >
            <FilePlus2 className="w-4 h-4" />
            <span>Issue Cheque</span>
          </Link>
        </div>
      </div>

      {/* 2. FOUR SUMMARY METRIC CARDS (With Mini Trend & Sparklines) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Cheques */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-500">Total Cheques Issued</span>
              <h2 className="text-2xl font-black text-[#0f2342] mt-1 font-mono">
                {loading ? '...' : (stats?.totalIssuedCount || 0)}
              </h2>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <FileCheck2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs pt-2 border-t border-slate-100">
            <span className="text-emerald-600 font-bold flex items-center space-x-0.5">
              <span>↑ 12%</span>
              <span className="text-slate-400 font-normal">vs last month</span>
            </span>
            {/* Sparkline wave */}
            <svg className="w-16 h-5 text-blue-500" viewBox="0 0 64 20" fill="none">
              <path d="M2 14 L14 10 L26 15 L38 6 L50 9 L62 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        {/* Card 2: Total Disbursed */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-500">Total Cheque Amount</span>
              <h2 className="text-xl font-black text-emerald-700 mt-1 font-mono truncate">
                {loading ? '...' : `PKR ${formatPaisa(stats?.totalIssuedPaisa || 0)}`}
              </h2>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs pt-2 border-t border-slate-100">
            <span className="text-emerald-600 font-bold flex items-center space-x-0.5">
              <span>↑ 8%</span>
              <span className="text-slate-400 font-normal">vs last month</span>
            </span>
            <svg className="w-16 h-5 text-emerald-500" viewBox="0 0 64 20" fill="none">
              <path d="M2 16 L14 13 L26 14 L38 8 L50 11 L62 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        {/* Card 3: Today's Cheques */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-500">Today's Cheques</span>
              <h2 className="text-2xl font-black text-[#0f2342] mt-1 font-mono">
                {loading ? '...' : (stats?.todayChequeCount || 0)}
              </h2>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Calendar className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs pt-2 border-t border-slate-100">
            <span className="text-slate-500 font-medium">Daily Clearing Run</span>
            <svg className="w-16 h-5 text-amber-500" viewBox="0 0 64 20" fill="none">
              <path d="M2 12 L14 15 L26 8 L38 10 L50 5 L62 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        {/* Card 4: Today's Payments */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-500">Today's Payments</span>
              <h2 className="text-xl font-black text-purple-800 mt-1 font-mono truncate">
                {loading ? '...' : `PKR ${formatPaisa(stats?.todayPaymentPaisa || 0)}`}
              </h2>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs pt-2 border-t border-slate-100">
            <span className="text-purple-600 font-bold">Ready to Disburse</span>
            <svg className="w-16 h-5 text-purple-500" viewBox="0 0 64 20" fill="none">
              <path d="M2 15 L14 11 L26 13 L38 6 L50 8 L62 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
        </div>
      </div>

      {/* 3. CHARTS ROW: Payment Overview (Bar/Line) & Bank Distribution (Donut) & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Payment Overview Chart (lg:col-span-5) */}
        <div className="lg:col-span-5 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2">
                <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                  <BarChart3 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-sm">Disbursement Overview</h3>
                  <p className="text-[11px] text-slate-400">Monthly cheque disbursements (PKR)</p>
                </div>
              </div>

              {/* Filter Tabs */}
              <div className="flex items-center space-x-1 p-1 bg-slate-100 rounded-xl text-[11px] font-semibold">
                {['7D', '30D', '90D', 'All'].map((t) => (
                  <button
                    key={t}
                    onClick={() => setTimeFilter(t)}
                    className={`px-2.5 py-1 rounded-lg transition ${
                      timeFilter === t
                        ? 'bg-blue-600 text-white shadow-xs font-bold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            {monthlyData.length === 0 ? (
              <div className="h-56 flex flex-col items-center justify-center text-slate-400 bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
                <BarChart3 className="w-8 h-8 text-slate-300 mb-1" />
                <p className="text-xs font-medium">No cheque history recorded</p>
                <p className="text-[10px] text-slate-400 mt-0.5">Issue cheques or load sample data</p>
              </div>
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis
                      dataKey="month"
                      tick={{ fontSize: 10, fill: '#64748b' }}
                      axisLine={{ stroke: '#e2e8f0' }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 10, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => `Rs.${(v / 1000).toFixed(0)}k`}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f2342',
                        borderColor: '#1e3a8a',
                        borderRadius: '12px',
                        color: '#fff',
                        fontSize: '11px'
                      }}
                      formatter={(val, name) => [
                        name === 'amount' ? `Rs. ${Number(val).toLocaleString('en-PK')}` : val,
                        name === 'amount' ? 'Disbursed Amount' : 'Cheques'
                      ]}
                    />
                    <Bar dataKey="amount" fill="#2563eb" radius={[6, 6, 0, 0]} maxBarSize={38} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        {/* Bank Distribution Donut Chart (lg:col-span-4) */}
        <div className="lg:col-span-4 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center space-x-2 mb-3">
              <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                <PieIcon className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-slate-800 text-sm">Payments by Bank</h3>
                <p className="text-[11px] text-slate-400">Distribution by bank account</p>
              </div>
            </div>

            {bankData.length === 0 ? (
              <div className="h-44 flex flex-col items-center justify-center text-slate-400 bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
                <Landmark className="w-8 h-8 text-slate-300 mb-1" />
                <p className="text-xs">No bank distributions yet</p>
              </div>
            ) : (
              <div className="h-44 w-full relative flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={bankData}
                      dataKey="amount"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={46}
                      outerRadius={68}
                      paddingAngle={3}
                    >
                      {bankData.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={BANK_COLORS[index % BANK_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f2342',
                        borderRadius: '10px',
                        border: 'none',
                        color: '#fff',
                        fontSize: '11px'
                      }}
                      formatter={(val) => [`Rs. ${Number(val).toLocaleString('en-PK')}`, 'Total']}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Bank Legend */}
          <div className="space-y-1.5 pt-3 border-t border-slate-100">
            {bankData.slice(0, 3).map((b, idx) => (
              <div key={b.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center space-x-2 truncate">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: BANK_COLORS[idx % BANK_COLORS.length] }}
                  />
                  <span className="font-medium text-slate-700 truncate">{b.name}</span>
                </div>
                <span className="font-mono text-slate-600 font-semibold text-[11px]">
                  Rs. {Number(b.amount).toLocaleString('en-PK')}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Actions (lg:col-span-3) - Styled like reference */}
        <div className="lg:col-span-3 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center space-x-2 mb-3">
              <span className="text-blue-600 font-black text-sm">⚡</span>
              <h3 className="font-bold text-slate-800 text-sm">Quick Actions</h3>
            </div>

            <div className="space-y-2">
              <Link
                to="/new-cheque"
                className="w-full p-2.5 rounded-xl border border-slate-200/80 hover:border-blue-300 hover:bg-blue-50/40 transition flex items-center justify-between group"
              >
                <div className="flex items-center space-x-2.5">
                  <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                    <FilePlus2 className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-semibold text-slate-800">New Cheque / Print</span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition" />
              </Link>

              <Link
                to="/banks"
                className="w-full p-2.5 rounded-xl border border-slate-200/80 hover:border-emerald-300 hover:bg-emerald-50/40 transition flex items-center justify-between group"
              >
                <div className="flex items-center space-x-2.5">
                  <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-semibold text-slate-800">Add Bank Account</span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition" />
              </Link>

              <Link
                to="/suppliers"
                className="w-full p-2.5 rounded-xl border border-slate-200/80 hover:border-amber-300 hover:bg-amber-50/40 transition flex items-center justify-between group"
              >
                <div className="flex items-center space-x-2.5">
                  <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                    <Users className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-semibold text-slate-800">Add Supplier</span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition" />
              </Link>

              <Link
                to="/history"
                className="w-full p-2.5 rounded-xl border border-slate-200/80 hover:border-purple-300 hover:bg-purple-50/40 transition flex items-center justify-between group"
              >
                <div className="flex items-center space-x-2.5">
                  <div className="w-8 h-8 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                    <History className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-semibold text-slate-800">Cheque History</span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition" />
              </Link>

              <Link
                to="/settings"
                className="w-full p-2.5 rounded-xl border border-slate-200/80 hover:border-indigo-300 hover:bg-indigo-50/40 transition flex items-center justify-between group"
              >
                <div className="flex items-center space-x-2.5">
                  <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                    <Sliders className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-semibold text-slate-800">Templates & Calibration</span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* 4. RECENT TRANSACTIONS TABLE */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
              <FileCheck2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-sm sm:text-base">Recent Cheque Disbursements</h3>
              <p className="text-xs text-slate-400">Latest cheques prepared and issued to wholesale parties</p>
            </div>
          </div>

          <Link
            to="/history"
            className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center space-x-1"
          >
            <span>View All</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="p-12 text-center text-slate-400 text-xs">Loading records...</div>
        ) : !stats?.recentCheques || stats.recentCheques.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs">
            No recent cheque activity found. Issue your first cheque to populate this ledger.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Cheque #</th>
                  <th className="py-3 px-4">Bank & Account</th>
                  <th className="py-3 px-4">Payee / Supplier</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4 text-right">Amount (PKR)</th>
                  <th className="py-3 px-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                {stats.recentCheques.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 text-slate-500 font-mono text-[11px]">
                      {c.cheque_date}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-blue-700">
                      {c.cheque_number}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800 truncate max-w-[160px]">
                        {c.bank_name}
                      </div>
                      <div className="text-[10px] text-slate-400 truncate max-w-[160px]">
                        {c.account_title}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-800 truncate max-w-[160px]">
                      {c.payee_name}
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                        {c.payment_type}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-slate-800">
                      Rs. {formatPaisa(c.amount_paisa)}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                          statusColors[c.status] || 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {c.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
