import React, { useState, useEffect } from 'react';
import {
  Database,
  Download,
  Upload,
  FolderOpen,
  ShieldCheck,
  AlertTriangle,
  RefreshCw,
  Clock,
  HardDrive,
  Trash2,
  Power
} from 'lucide-react';
import { toast } from 'sonner';

export default function BackupRestorePage() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const loadHistory = async () => {
    setLoading(true);
    try {
      if (window.api) {
        const res = await window.api.backup.getHistory();
        if (res.success) {
          setHistory(res.data || []);
        }
      }
    } catch (err) {
      console.error('Error loading backup history:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleManualBackup = async () => {
    setCreating(true);
    try {
      const res = await window.api.backup.createManual();
      if (res.success) {
        toast.success(`Safe SQLite Backup created: ${res.data.filename}`);
        loadHistory();
      } else {
        toast.error(res.error || 'Backup creation failed');
      }
    } catch (err) {
      toast.error(err.message || 'Error executing manual backup');
    } finally {
      setCreating(false);
    }
  };

  const handleOpenFolder = async () => {
    try {
      if (window.api) {
        await window.api.backup.openDirectory();
      }
    } catch (err) {
      toast.error('Failed to open backup directory');
    }
  };

  const handleRestoreFromHistory = async (backupItem) => {
    if (
      !window.confirm(
        `Are you sure you want to restore database from "${backupItem.filename}"? Current data will be replaced after creating a safety snapshot.`
      )
    ) {
      return;
    }

    setRestoring(true);
    try {
      const res = await window.api.backup.restore(backupItem.file_path);
      if (res.success) {
        toast.success('Database restored successfully from backup!');
        loadHistory();
      } else {
        toast.error(res.error || 'Restore failed');
      }
    } catch (err) {
      toast.error(err.message || 'Error restoring database');
    } finally {
      setRestoring(false);
    }
  };

  const handleDeleteBackup = async (backupItem) => {
    if (
      !window.confirm(
        `Are you sure you want to permanently delete backup "${backupItem.filename}" from disk?`
      )
    ) {
      return;
    }

    setDeletingId(backupItem.id);
    try {
      const res = await window.api.backup.delete(backupItem.id);
      if (res.success) {
        toast.success(`Backup "${backupItem.filename}" deleted`);
        loadHistory();
      } else {
        toast.error(res.error || 'Failed to delete backup');
      }
    } catch (err) {
      toast.error(err.message || 'Error deleting backup');
    } finally {
      setDeletingId(null);
    }
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return '0 KB';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="space-y-6 select-none max-w-7xl mx-auto pb-12">
      {/* Header Banner */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0f2342] flex items-center space-x-2.5">
            <Database className="w-6 h-6 text-blue-700" />
            <span>SQLite Database Backup & Recovery Vault</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
              WAL Safe
            </span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Automated shutdown backups on system exit, manual snapshots, and one-click database rollback.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={handleManualBackup}
            disabled={creating}
            className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-600/30 transition cursor-pointer disabled:opacity-50"
          >
            <Download className={`w-4 h-4 ${creating ? 'animate-bounce' : ''}`} />
            <span>{creating ? 'Creating Snapshot...' : 'Create Backup Now'}</span>
          </button>
        </div>
      </div>

      {/* Summary Metrics (4 Cards matching Dashboard Design System) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Backups */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-500">Total Backups</span>
              <h2 className="text-2xl font-black text-[#0f2342] mt-1 font-mono">{history.length}</h2>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <Database className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs pt-2 border-t border-slate-100">
            <span className="text-blue-600 font-bold flex items-center space-x-0.5">
              <span>SQLite Snapshots</span>
            </span>
            <svg className="w-16 h-5 text-blue-500" viewBox="0 0 64 20" fill="none">
              <path d="M2 14 L14 10 L26 15 L38 6 L50 9 L62 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        {/* Card 2: Auto Shutdown Snapshots */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-500">Auto Shutdown</span>
              <h2 className="text-2xl font-black text-emerald-700 mt-1 font-mono">
                {history.filter((h) => h.backup_type === 'Automatic_Shutdown').length}
              </h2>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <Power className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs pt-2 border-t border-slate-100">
            <span className="text-emerald-600 font-bold flex items-center space-x-0.5">
              <span>Exit Checkpoints</span>
            </span>
            <svg className="w-16 h-5 text-emerald-500" viewBox="0 0 64 20" fill="none">
              <path d="M2 16 L14 13 L26 14 L38 8 L50 11 L62 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        {/* Card 3: Manual Snapshots */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-500">Manual Snapshots</span>
              <h2 className="text-2xl font-black text-amber-700 mt-1 font-mono">
                {history.filter((h) => h.backup_type === 'Manual').length}
              </h2>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs pt-2 border-t border-slate-100">
            <span className="text-amber-600 font-bold flex items-center space-x-0.5">
              <span>On-Demand Saves</span>
            </span>
            <svg className="w-16 h-5 text-amber-500" viewBox="0 0 64 20" fill="none">
              <path d="M2 12 L14 15 L26 8 L38 10 L50 5 L62 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        {/* Card 4: Local Storage Vault */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-500">Vault Security</span>
              <h2 className="text-xl font-black text-purple-800 mt-1 font-mono">Offline</h2>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
              <HardDrive className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs pt-2 border-t border-slate-100">
            <span className="text-purple-600 font-bold">100% Local Disk Storage</span>
            <svg className="w-16 h-5 text-purple-500" viewBox="0 0 64 20" fill="none">
              <path d="M2 15 L14 11 L26 13 L38 6 L50 8 L62 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
        </div>
      </div>

      {/* Backup History Table */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
          <div>
            <h3 className="text-sm font-bold text-[#0f2342]">Backup Ledger History</h3>
            <p className="text-xs text-slate-500">
              List of automated shutdown and manual SQLite snapshots available for recovery
            </p>
          </div>

          <button
            onClick={loadHistory}
            className="p-1.5 text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-100 rounded-lg border border-slate-200 transition cursor-pointer"
            title="Refresh History"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0f2342] text-slate-200 uppercase font-semibold text-[10px] tracking-wider">
              <tr>
                <th className="py-3 px-4">Backup Filename</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">File Size</th>
                <th className="py-3 px-4">Created Timestamp</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Recovery Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="6" className="py-10 text-center text-slate-400">
                    Loading backup history...
                  </td>
                </tr>
              ) : history.length > 0 ? (
                history.map((b) => {
                  const isShutdown = b.backup_type === 'Automatic_Shutdown';
                  return (
                    <tr key={b.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-800">
                        {b.filename}
                      </td>
                      <td className="py-3.5 px-4">
                        {isShutdown ? (
                          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 font-bold text-[10px]">
                            <Power className="w-3 h-3" />
                            <span>Automatic Shutdown</span>
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold text-[10px]">
                            {b.backup_type}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-600">
                        {formatFileSize(b.file_size)}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 font-mono">
                        {new Date(b.created_at).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            b.status === 'Success'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {b.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end space-x-2">
                          {b.status === 'Success' && (
                            <button
                              onClick={() => handleRestoreFromHistory(b)}
                              disabled={restoring}
                              className="px-2.5 py-1 text-xs font-semibold rounded-lg text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 transition cursor-pointer disabled:opacity-50"
                            >
                              {restoring ? 'Restoring...' : 'Restore'}
                            </button>
                          )}

                          <button
                            onClick={() => handleDeleteBackup(b)}
                            disabled={deletingId === b.id}
                            className="p-1 text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded-lg border border-transparent hover:border-rose-200 transition"
                            title="Delete this backup file"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="6" className="py-10 text-center text-slate-400">
                    No backup records found yet. Click "Create Backup Now" above or exit the app normally.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
