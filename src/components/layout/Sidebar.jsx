import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  LayoutDashboard,
  FilePlus2,
  History,
  Settings,
  Database,
  LogOut,
  FileCheck2,
  Landmark,
  Users
} from 'lucide-react';

const NAV_GROUPS = [
  {
    category: 'MAIN',
    items: [
      { name: 'Dashboard', path: '/', icon: LayoutDashboard }
    ]
  },
  {
    category: 'CHEQUE OPERATIONS',
    items: [
      { name: 'New Cheque', path: '/new-cheque', icon: FilePlus2, highlight: true },
      { name: 'Cheque History', path: '/history', icon: History }
    ]
  },
  {
    category: 'ACCOUNTS & PARTIES',
    items: [
      { name: 'Banks & Accounts', path: '/banks', icon: Landmark },
      { name: 'Suppliers / Parties', path: '/suppliers', icon: Users }
    ]
  },
  {
    category: 'SYSTEM & DATA',
    items: [
      { name: 'Backup & Restore', path: '/backup', icon: Database },
      { name: 'Settings', path: '/settings', icon: Settings }
    ]
  }
];

export default function Sidebar() {
  const { user, logout } = useAuth();

  return (
    <aside className="w-64 bg-[#0a1728] text-slate-100 flex flex-col h-screen select-none border-r border-[#152e4d] shadow-2xl shrink-0">
      {/* Top Application Branding */}
      <div className="p-4 border-b border-[#152e4d] flex items-center space-x-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-sky-500 flex items-center justify-center text-white shadow-md shadow-blue-900/30 shrink-0">
          <FileCheck2 className="w-5 h-5 text-white" />
        </div>
        <div className="overflow-hidden">
          <h1 className="font-bold text-sm tracking-tight text-white leading-tight truncate">
            Cheque Manager
          </h1>
          <p className="text-[11px] text-blue-300/80 font-medium truncate">
            Wholesale Distribution Suite
          </p>
        </div>
      </div>

      {/* Navigation List with Category Labels */}
      <nav className="flex-1 px-3 py-3 space-y-4 overflow-y-auto">
        {NAV_GROUPS.map((group) => (
          <div key={group.category} className="space-y-1">
            <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400/80">
              {group.category}
            </div>

            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === '/'}
                  className={({ isActive }) =>
                    `flex items-center space-x-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 ${
                      isActive
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-700/30'
                        : item.highlight
                        ? 'text-blue-100 bg-white/5 hover:bg-white/10 hover:text-white'
                        : 'text-slate-300 hover:bg-[#12243d] hover:text-white'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="flex-1 truncate">{item.name}</span>
                  {item.highlight && (
                    <span className="text-[9px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-1.5 py-0.5 rounded-full font-bold">
                      Print
                    </span>
                  )}
                </NavLink>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Bottom: Simple & Clean Logout Button */}
      <div className="p-3 border-t border-[#152e4d] bg-[#07111e]/60">
        <button
          onClick={logout}
          className="w-full flex items-center justify-center space-x-2 px-3 py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 hover:text-rose-200 border border-rose-500/20 transition text-xs font-semibold cursor-pointer shadow-xs"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}
