import React from 'react';
import { useLocation } from 'react-router-dom';
import { Calendar, Landmark, User, Menu } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

const PAGE_TITLES = {
  '/': { title: 'Distribution Dashboard', subtitle: 'Overview of cheque issuances and financial activities' },
  '/new-cheque': { title: 'Issue New Cheque', subtitle: 'Prepare and print physical bank cheque leaves' },
  '/history': { title: 'Cheque Payment History', subtitle: 'Search, review, reprint, and reconcile issued cheques' },
  '/banks': { title: 'Banks & Accounts', subtitle: 'Commercial and Islamic bank accounts and cheque books' },
  '/suppliers': { title: 'Suppliers & Parties', subtitle: 'Directory of wholesale manufacturers and suppliers' },
  '/settings': { title: 'System Settings', subtitle: 'Cheque leaf templates, sample data, and configuration' },
  '/backup': { title: 'Backup & Recovery', subtitle: 'Safeguard and restore local SQLite financial databases' }
};

export default function Header() {
  const location = useLocation();
  const { user } = useAuth();
  const current = PAGE_TITLES[location.pathname] || {
    title: 'Cheque Management System',
    subtitle: 'Wholesale Distribution'
  };

  // Current Pakistani date formatted
  const todayFormatted = new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(new Date());

  return (
    <header className="h-16 bg-white border-b border-slate-200/90 px-6 flex items-center justify-between select-none shadow-xs shrink-0">
      <div className="flex items-center space-x-3">
        <div>
          <h1 className="text-base font-bold text-[#0f2342] leading-tight">
            {current.title}
          </h1>
          <p className="text-xs text-slate-500 font-medium">
            {current.subtitle}
          </p>
        </div>
      </div>

      <div className="flex items-center space-x-3">
        {/* Date Pill */}
        <div className="hidden sm:flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-600">
          <Calendar className="w-3.5 h-3.5 text-slate-400" />
          <span>{todayFormatted}</span>
        </div>

        {/* Currency badge */}
        <div className="hidden md:flex items-center space-x-1 px-2.5 py-1.5 rounded-xl bg-blue-50 border border-blue-200/80 text-xs font-semibold text-blue-700">
          <Landmark className="w-3.5 h-3.5 text-blue-600" />
          <span>PKR Currency</span>
        </div>

        {/* Admin User Profile Pill */}
        <div className="flex items-center space-x-2 pl-2 border-l border-slate-200">
          <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 text-slate-700 flex items-center justify-center font-bold text-xs">
            <User className="w-4 h-4 text-slate-600" />
          </div>
          <div className="text-left hidden sm:block">
            <span className="text-xs font-bold text-slate-800 block leading-tight">
              Admin
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
