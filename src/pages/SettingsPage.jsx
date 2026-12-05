import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sliders,
  Database,
  Github,
  Lock,
  ShieldCheck,
  RefreshCw,
  AlertTriangle,
  Download,
  Trash2,
  CheckCircle2,
  ExternalLink,
  Building2,
  Users,
  LogOut,
  Info,
  Upload,
  Image as ImageIcon,
  Check,
  RotateCcw
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext.jsx';
import ChequeVisualDesigner from '../components/templates/ChequeVisualDesigner.jsx';

export default function SettingsPage() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  // Tabs: 'templates' | 'sample_data' | 'updates' | 'security'
  const [activeTab, setActiveTab] = useState('templates');

  // Accounts & Templates state
  const [accounts, setAccounts] = useState([]);
  const [selectedTemplateAccountId, setSelectedTemplateAccountId] = useState('');
  const [activeTemplate, setActiveTemplate] = useState(null);
  const [allTemplates, setAllTemplates] = useState([]);
  const [printers, setPrinters] = useState([]);
  const leafFileInputRef = useRef(null);

  // Sample data & reset action states
  const [loadingSample, setLoadingSample] = useState(false);
  const [resettingDb, setResettingDb] = useState(false);

  // GitHub update state
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateInfo, setUpdateInfo] = useState(null);
  const [githubRepo, setGithubRepo] = useState('CS24786/Cheque_Print');
  const [editingRepo, setEditingRepo] = useState(false);
  const [repoDraft, setRepoDraft] = useState('CS24786/Cheque_Print');
  const [installedVersion, setInstalledVersion] = useState('1.4.0');
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [downloadComplete, setDownloadComplete] = useState(false);
  const [downloadStage, setDownloadStage] = useState('');
  const [downloadedInstallerPath, setDownloadedInstallerPath] = useState('');

  // Admin password change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPass, setChangingPass] = useState(false);

  // App settings state
  const [appSettings, setAppSettings] = useState({});

  const loadData = async () => {
    try {
      if (!window.api) return;

      const [aRes, pRes, setRes, tRes] = await Promise.all([
        window.api.banks.getAllAccounts(),
        window.api.printers.getPrinters(),
        window.api.settings.getSettings(),
        window.api.templates.getTemplates()
      ]);

      if (aRes.success) {
        setAccounts(aRes.data || []);
        if (aRes.data && aRes.data.length > 0 && !selectedTemplateAccountId) {
          setSelectedTemplateAccountId(String(aRes.data[0].id));
        }
      }
      if (tRes && tRes.success) {
        setAllTemplates(tRes.data || []);
      }
      if (pRes.success) setPrinters(pRes.data || []);
      if (setRes.success && setRes.data) {
        setAppSettings(setRes.data);
        if (setRes.data.github_repo) {
          setGithubRepo(setRes.data.github_repo);
          setRepoDraft(setRes.data.github_repo);
        }
      }
      if (window.api.app && window.api.app.getInfo) {
        const info = await window.api.app.getInfo();
        if (info?.version) setInstalledVersion(info.version);
      }
    } catch (err) {
      console.error('Error loading settings data:', err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // When selected template account changes, load its template
  useEffect(() => {
    if (selectedTemplateAccountId && window.api) {
      window.api.templates.getTemplateByAccount(parseInt(selectedTemplateAccountId, 10)).then((res) => {
        if (res.success) {
          setActiveTemplate(res.data);
        }
      });
    }
  }, [selectedTemplateAccountId]);

  // Handle Save Template
  const handleSaveTemplate = async (templateData) => {
    if (!window.api) return;
    const res = await window.api.templates.saveTemplate(templateData);
    if (res.success) {
      toast.success('Cheque leaf printing coordinates saved successfully!');
      setActiveTemplate(res.data);
    } else {
      toast.error(res.error || 'Failed to save template');
    }
  };

  // Test Print
  const handleTestPrint = async (templateData) => {
    if (!window.api) return;
    const res = await window.api.templates.testPrint(templateData);
    if (res.success) {
      toast.success('Test pattern sent to printer! Place plain sheet in tray.');
    } else {
      toast.error(res.error || 'Test print failed');
    }
  };

  // Handle Load Sample Data
  const handleLoadSampleData = async () => {
    if (
      !window.confirm(
        'Are you sure you want to load realistic sample distribution data? This will add Bank of Punjab, Bank Alfalah, Meezan Bank, Allied Bank, wholesale suppliers, and cheques. You will be redirected to the login screen to sign in afresh.'
      )
    ) {
      return;
    }

    setLoadingSample(true);
    try {
      if (window.api && window.api.system) {
        const res = await window.api.system.loadSampleData();
        if (res.success) {
          toast.success('Sample distribution data loaded successfully! Redirecting to login...');
          setTimeout(async () => {
            if (logout) await logout();
            navigate('/login');
          }, 1200);
        } else {
          toast.error(res.error || 'Failed to load sample data');
        }
      }
    } catch (err) {
      toast.error('Error loading sample data: ' + err.message);
    } finally {
      setLoadingSample(false);
    }
  };

  // Handle Reset Database to Zero
  const handleResetDatabase = async () => {
    if (
      !window.confirm(
        'CRITICAL ACTION: Are you sure you want to RESET the database back to complete ZERO? All banks, accounts, suppliers, and cheques will be erased. Only your admin credentials will be preserved.'
      )
    ) {
      return;
    }

    setResettingDb(true);
    try {
      if (window.api && window.api.system) {
        const res = await window.api.system.resetDatabase();
        if (res.success) {
          toast.success('Database reset to 0 data successfully!');
          loadData();
          setAccounts([]);
          setActiveTemplate(null);
        } else {
          toast.error(res.error || 'Failed to reset database');
        }
      }
    } catch (err) {
      toast.error('Error resetting database: ' + err.message);
    } finally {
      setResettingDb(false);
    }
  };

  // Handle GitHub Update Check & Real In-App Update Flow
  const handleCheckUpdate = async () => {
    setCheckingUpdate(true);
    setUpdateInfo(null);
    setIsDownloading(false);
    setDownloadProgress(0);
    setDownloadComplete(false);
    setDownloadStage('');
    setDownloadedInstallerPath('');

    try {
      if (window.api && window.api.system) {
        const res = await window.api.system.checkGithubUpdate(githubRepo);
        if (res.success && res.data) {
          setUpdateInfo(res.data);
          if (res.data.hasUpdate) {
            toast.info(`New release available: ${res.data.latestVersion}`);
          } else if (res.data.repoInaccessible || res.data.offline) {
            toast.warning(res.data.message || 'Could not verify GitHub releases');
          } else {
            toast.success(`System is on latest version (${res.data.latestVersion || `v${installedVersion}`})`);
          }
          return;
        }
      }
      setUpdateInfo({
        hasUpdate: false,
        offline: true,
        latestVersion: `v${installedVersion}`,
        message: 'Could not reach GitHub API.'
      });
    } catch (err) {
      setUpdateInfo({
        hasUpdate: false,
        offline: true,
        latestVersion: `v${installedVersion}`,
        message: err.message || 'Failed to check GitHub releases.'
      });
      toast.error('Failed to check updates: ' + (err.message || 'Network error'));
    } finally {
      setCheckingUpdate(false);
    }
  };

  const handleSaveGithubRepo = async () => {
    const clean = repoDraft.trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\.git$/i, '');
    if (!clean.includes('/')) {
      toast.error('Enter repository in owner/repo format (e.g. CS24786/Cheque_Print)');
      return;
    }
    setGithubRepo(clean);
    setRepoDraft(clean);
    setEditingRepo(false);
    setUpdateInfo(null);
    try {
      if (window.api?.settings?.updateSettings) {
        await window.api.settings.updateSettings({ github_repo: clean });
      }
      toast.success(`Connected repository updated to ${clean}`);
    } catch (err) {
      toast.error('Could not save repository setting');
    }
  };

  const handleStartDownload = async () => {
    if (!updateInfo) return;

    // Fallback to opening release page in browser if no .exe asset was attached or in browser mode
    if (!updateInfo.assetUrl || !window.api?.system?.downloadUpdate) {
      if (updateInfo.downloadUrl) {
        window.open(updateInfo.downloadUrl, '_blank');
        toast.info('Opening GitHub Release download page...');
      } else {
        toast.error('No Windows .exe installer found in this release.');
      }
      return;
    }

    setIsDownloading(true);
    setDownloadProgress(0);
    setDownloadComplete(false);
    setDownloadedInstallerPath('');
    setDownloadStage(`Connecting to GitHub & downloading ${updateInfo.assetName || 'installer'}...`);

    let unsubscribe = null;
    if (window.api.system.onDownloadProgress) {
      unsubscribe = window.api.system.onDownloadProgress(({ percent, downloadedBytes, totalBytes }) => {
        setDownloadProgress(percent);
        const dlMb = (downloadedBytes / (1024 * 1024)).toFixed(1);
        const totMb = totalBytes > 0 ? ` / ${(totalBytes / (1024 * 1024)).toFixed(1)} MB` : ' MB';
        setDownloadStage(`Downloading ${updateInfo.latestVersion} Setup (${dlMb}${totMb})...`);
      });
    }

    try {
      const res = await window.api.system.downloadUpdate({
        url: updateInfo.assetUrl,
        fileName: updateInfo.assetName
      });

      if (!res.success || !res.data?.filePath) {
        throw new Error(res.error || 'Installer download failed');
      }

      setDownloadProgress(100);
      setDownloadComplete(true);
      setDownloadedInstallerPath(res.data.filePath);
      setDownloadStage(`Download Complete (100%) — ${res.data.fileName} ready to install.`);
      toast.success('New version downloaded! Click "Restart & Install Update" to install.');
    } catch (err) {
      toast.error('Download failed: ' + (err.message || 'Network error'));
      setDownloadStage('Download failed. You can also download manually from GitHub Releases.');
    } finally {
      setIsDownloading(false);
      if (typeof unsubscribe === 'function') unsubscribe();
    }
  };

  const handleRestartAndApply = async () => {
    if (downloadedInstallerPath && window.api?.system?.installUpdate) {
      toast.success('Launching installer and restarting application...');
      const res = await window.api.system.installUpdate(downloadedInstallerPath);
      if (!res.success) {
        toast.error(res.error || 'Could not launch downloaded installer.');
      }
      return;
    }
    window.location.reload();
  };

  // Handle Admin Password Change
  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!currentPassword || !newPassword) {
      toast.error('Please enter current and new passwords');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    if (newPassword.length < 6) {
      toast.error('New password must be at least 6 characters');
      return;
    }

    setChangingPass(true);
    try {
      const res = await window.api.auth.changePassword({
        currentPassword,
        newPassword
      });
      if (res.success) {
        toast.success('Master Administrator password hash updated successfully!');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        toast.error(res.error || 'Password update failed');
      }
    } catch (err) {
      toast.error('Password change error: ' + err.message);
    } finally {
      setChangingPass(false);
    }
  };

  // Direct Leaf Upload from Account Card
  const handleUploadLeafFromCard = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select a valid image file (JPG, PNG, WebP)');
      return;
    }
    const reader = new FileReader();
    reader.onload = async (event) => {
      const dataUrl = event.target?.result;
      if (activeTemplate) {
        const updated = { ...activeTemplate, background_image: dataUrl };
        await handleSaveTemplate(updated);
        toast.success(`Cheque leaf photo uploaded & saved for ${activeTemplate.bank_name || 'selected account'}!`);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveLeafFromCard = async () => {
    if (activeTemplate) {
      const updated = { ...activeTemplate, background_image: null };
      await handleSaveTemplate(updated);
      toast.info('Cheque leaf photo removed.');
      if (leafFileInputRef.current) leafFileInputRef.current.value = '';
    }
  };

  const handleDeleteTemplate = async (tpl) => {
    if (
      !window.confirm(
        `Are you sure you want to delete template "${tpl.name}" for ${tpl.bank_name || 'bank'}?`
      )
    ) {
      return;
    }
    try {
      if (window.api && window.api.templates && window.api.templates.deleteTemplate) {
        const res = await window.api.templates.deleteTemplate(tpl.id);
        if (res.success) {
          toast.success(`Template deleted successfully`);
          loadData();
          if (activeTemplate?.id === tpl.id) {
            setActiveTemplate(null);
          }
        } else {
          toast.error(res.error || 'Failed to delete template');
        }
      }
    } catch (err) {
      toast.error('Error deleting template: ' + err.message);
    }
  };

  return (
    <div className="space-y-6 select-none max-w-7xl mx-auto pb-12">
      {/* Header Banner */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0f2342] flex items-center space-x-2.5">
            <Sliders className="w-6 h-6 text-blue-700" />
            <span>System Settings & Configuration</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Cheque printing leaf coordinates, sample distribution data, GitHub release updates, and security credentials.
          </p>
        </div>

        {/* Tab Navigation Buttons */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl">
          <button
            onClick={() => setActiveTab('templates')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center space-x-1.5 ${
              activeTab === 'templates'
                ? 'bg-white text-blue-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Cheque Templates</span>
          </button>

          <button
            onClick={() => setActiveTab('sample_data')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center space-x-1.5 ${
              activeTab === 'sample_data'
                ? 'bg-white text-blue-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            <span>Sample Data & Reset</span>
          </button>

          <button
            onClick={() => setActiveTab('updates')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center space-x-1.5 ${
              activeTab === 'updates'
                ? 'bg-white text-blue-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Github className="w-3.5 h-3.5" />
            <span>GitHub Updates</span>
          </button>

          <button
            onClick={() => setActiveTab('security')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center space-x-1.5 ${
              activeTab === 'security'
                ? 'bg-white text-blue-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Security & Admin</span>
          </button>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* TAB 1: CHEQUE PRINTING TEMPLATES & COORDINATE CALIBRATION            */}
      {/* ==================================================================== */}
      {activeTab === 'templates' && (
        <div className="space-y-6">
          {accounts.length === 0 ? (
            <div className="bg-white p-12 rounded-2xl border border-slate-200/90 shadow-sm text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto shadow-xs">
                <Sliders className="w-7 h-7" />
              </div>
              <h3 className="text-base font-bold text-slate-800">No Bank Accounts or Templates Configured</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                There are currently 0 bank accounts configured in your database. Add bank accounts in the Banks & Accounts module or load sample distribution data to calibrate physical cheque leaf dimensions.
              </p>
              <div className="pt-2 flex items-center justify-center space-x-3">
                <button
                  type="button"
                  onClick={() => navigate('/banks')}
                  className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-600/30 transition cursor-pointer"
                >
                  Go to Banks & Accounts
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('sample_data')}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold text-xs transition cursor-pointer"
                >
                  Load Sample Data
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Bank Account Selection & Cheque Picture Upload Bar */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1">
                    Select Bank Account to Calibrate
                  </label>
                  <select
                    value={selectedTemplateAccountId}
                    onChange={(e) => setSelectedTemplateAccountId(e.target.value)}
                    className="px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0f2342] min-w-[340px]"
                  >
                    {accounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.bank_name} — {a.account_title} ({a.account_number})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Upload Cheque Picture Button & Preview on the Right */}
                <div className="flex items-center space-x-3">
                  <input
                    type="file"
                    ref={leafFileInputRef}
                    onChange={handleUploadLeafFromCard}
                    accept="image/*"
                    className="hidden"
                  />

                  {activeTemplate?.background_image ? (
                    <div className="flex items-center space-x-2.5 bg-slate-50 p-2 rounded-xl border border-slate-200">
                      <img
                        src={activeTemplate.background_image}
                        alt="Cheque Leaf"
                        className="h-10 w-24 object-cover rounded-lg border border-slate-300 shadow-2xs"
                      />
                      <div className="flex flex-col">
                        <span className="text-[11px] font-bold text-slate-700 flex items-center space-x-1">
                          <Check className="w-3 h-3 text-emerald-600" />
                          <span>Leaf Photo Uploaded</span>
                        </span>
                        <div className="flex items-center space-x-2 mt-0.5">
                          <button
                            type="button"
                            onClick={() => leafFileInputRef.current?.click()}
                            className="text-[10px] text-blue-700 hover:underline font-semibold cursor-pointer"
                          >
                            Change Picture
                          </button>
                          <span className="text-slate-300">•</span>
                          <button
                            type="button"
                            onClick={handleRemoveLeafFromCard}
                            className="text-[10px] text-rose-600 hover:underline font-semibold cursor-pointer"
                          >
                            Remove Picture
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        if (!activeTemplate) {
                          toast.error('Please select a bank account first');
                          return;
                        }
                        leafFileInputRef.current?.click();
                      }}
                      className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-600/30 transition flex items-center space-x-2 cursor-pointer"
                    >
                      <Upload className="w-4 h-4" />
                      <span>Upload Cheque Picture</span>
                    </button>
                  )}
                </div>
              </div>

              {activeTemplate ? (
                <ChequeVisualDesigner
                  template={activeTemplate}
                  onSave={handleSaveTemplate}
                  onDelete={() => handleDeleteTemplate(activeTemplate)}
                  onTestPrint={handleTestPrint}
                  availablePrinters={printers}
                />
              ) : (
                <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 shadow-sm">
                  <Sliders className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                  <h3 className="text-sm font-bold text-slate-700">No Template Selected</h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                    Select a bank account from the dropdown above to calibrate its cheque layout.
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 2: SAMPLE DATA & DATABASE RESET (ZERO START)                     */}
      {/* ==================================================================== */}
      {activeTab === 'sample_data' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Card 1: Load Sample Distribution Data */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center space-x-2.5 pb-3 border-b border-slate-100">
                <div className="p-2.5 bg-blue-50 text-blue-700 rounded-xl">
                  <Database className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-800">
                    Load Distribution Sample Data
                  </h3>
                  <p className="text-xs text-slate-500">
                    Preloads realistic bank accounts, suppliers directory, and sample cheques
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-2 text-xs text-slate-600">
                <p>
                  Populates complete operational records including Pakistani commercial banks, distributor bank accounts, wholesale suppliers, and sample cheque transactions for workflow testing and demonstration.
                </p>
                <div className="p-3 bg-blue-50/70 rounded-xl text-[11px] text-blue-800">
                  Ready to test immediately. You can reset all records back to zero at any time.
                </div>
              </div>
            </div>

            <button
              onClick={handleLoadSampleData}
              disabled={loadingSample}
              className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-600/30 transition flex items-center justify-center space-x-2 disabled:opacity-50"
            >
              <Download className={`w-4 h-4 ${loadingSample ? 'animate-bounce' : ''}`} />
              <span>
                {loadingSample ? 'Loading Dataset...' : 'Load Sample Distribution Data'}
              </span>
            </button>
          </div>

          {/* Card 2: Reset Database to Complete Zero */}
          <div className="bg-white p-6 rounded-2xl border border-rose-200 shadow-sm flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center space-x-2.5 pb-3 border-b border-rose-100">
                <div className="p-2.5 bg-rose-50 text-rose-700 rounded-xl">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-800">
                    Reset Database to Zero
                  </h3>
                  <p className="text-xs text-rose-600 font-medium">Clean slate initial state</p>
                </div>
              </div>

              <div className="mt-4 space-y-2 text-xs text-slate-600">
                <p>
                  Safely clears all operational records (banks, accounts, suppliers, and cheque issuances) back to a zero state so you can start completely fresh.
                </p>
                <div className="p-3 bg-rose-50/70 rounded-xl text-[11px] text-rose-800">
                  Your administrator login credentials remain preserved.
                </div>
              </div>
            </div>

            <button
              onClick={handleResetDatabase}
              disabled={resettingDb}
              className="w-full py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md shadow-rose-600/30 transition flex items-center justify-center space-x-2 disabled:opacity-50"
            >
              <Trash2 className="w-4 h-4" />
              <span>{resettingDb ? 'Resetting Database...' : 'Reset Database to Zero'}</span>
            </button>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 3: GITHUB SYSTEM UPDATES & RELEASES                              */}
      {/* ==================================================================== */}
      {activeTab === 'updates' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-800 flex items-center space-x-2">
                <Github className="w-5 h-5 text-slate-800" />
                <span>GitHub Releases & System Updates</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Check upstream GitHub repository releases for desktop installer updates and bug fixes.
              </p>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={() => handleCheckUpdate(false)}
                disabled={checkingUpdate || isDownloading}
                className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-[#0f2342] hover:bg-[#162f54] text-white text-xs font-bold shadow-sm transition disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${checkingUpdate ? 'animate-spin' : ''}`} />
                <span>{checkingUpdate ? 'Checking GitHub...' : 'Check for Updates'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Installed Application Version
              </span>
              <p className="text-xl font-black text-slate-800 mt-1 font-mono">v{installedVersion}</p>
              <p className="text-[11px] text-emerald-600 font-semibold mt-0.5 flex items-center space-x-1">
                <CheckCircle2 className="w-3 h-3" />
                <span>Official Native Windows Build</span>
              </p>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Connected GitHub Repository
              </span>
              {editingRepo ? (
                <div className="mt-1.5 flex items-center space-x-1.5">
                  <input
                    type="text"
                    value={repoDraft}
                    onChange={(e) => setRepoDraft(e.target.value)}
                    placeholder="owner/repo"
                    className="w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-600"
                  />
                  <button
                    type="button"
                    onClick={handleSaveGithubRepo}
                    className="px-2.5 py-1 rounded-lg bg-blue-600 text-white text-[11px] font-bold cursor-pointer"
                  >
                    Save
                  </button>
                </div>
              ) : (
                <>
                  <p className="text-sm font-bold text-slate-800 mt-1 font-mono truncate">
                    {githubRepo}
                  </p>
                  <div className="flex items-center space-x-3 mt-0.5">
                    <a
                      href={`https://github.com/${githubRepo}/releases`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[11px] text-blue-600 hover:text-blue-800 font-semibold inline-flex items-center space-x-1"
                    >
                      <span>Open Releases</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <button
                      type="button"
                      onClick={() => { setRepoDraft(githubRepo); setEditingRepo(true); }}
                      className="text-[11px] text-slate-500 hover:text-slate-800 font-semibold cursor-pointer"
                    >
                      Change Repo
                    </button>
                  </div>
                </>
              )}
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Architecture & Security
              </span>
              <p className="text-sm font-bold text-slate-800 mt-1">Windows x64 Native</p>
              <p className="text-[11px] text-slate-500 mt-0.5">Electron.js + better-sqlite3</p>
            </div>
          </div>

          {/* Update Result Card */}
          {updateInfo && (
            <div
              className={`p-5 rounded-2xl border space-y-4 ${
                updateInfo.hasUpdate
                  ? 'bg-blue-50/70 border-blue-200'
                  : updateInfo.repoInaccessible || updateInfo.offline
                    ? 'bg-amber-50/80 border-amber-200'
                    : 'bg-emerald-50/70 border-emerald-200'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1">
                  <h4 className="font-bold text-slate-900 text-sm flex items-center space-x-2">
                    {updateInfo.hasUpdate ? (
                      <>
                        <Download className="w-4 h-4 text-blue-600" />
                        <span>New Release Available: {updateInfo.latestVersion}</span>
                      </>
                    ) : updateInfo.repoInaccessible || updateInfo.offline ? (
                      <>
                        <AlertTriangle className="w-4 h-4 text-amber-600" />
                        <span>Unable to Verify GitHub Releases ({githubRepo})</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>System is already on latest version ({updateInfo.latestVersion || `v${installedVersion}`})</span>
                      </>
                    )}
                  </h4>
                  <p className="text-xs text-slate-600">
                    {updateInfo.message || 'Latest version verification completed successfully.'}
                  </p>
                  {updateInfo.releaseNotes && (
                    <div className="mt-2.5 p-3 bg-white/90 rounded-xl border border-slate-200 text-xs font-mono text-slate-700 max-h-36 overflow-y-auto whitespace-pre-wrap">
                      {updateInfo.releaseNotes}
                    </div>
                  )}
                </div>

                {updateInfo.hasUpdate && !isDownloading && !downloadComplete && (
                  <button
                    onClick={handleStartDownload}
                    className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shrink-0 transition shadow-md shadow-blue-600/30 flex items-center space-x-2 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>{updateInfo.assetUrl ? 'Download New Version' : 'Open Release Page'}</span>
                  </button>
                )}

                {downloadComplete && (
                  <button
                    onClick={handleRestartAndApply}
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0 transition shadow-md shadow-emerald-600/30 flex items-center space-x-2 cursor-pointer animate-pulse"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Restart & Install Update</span>
                  </button>
                )}
              </div>

              {/* In-App Download Progress Tracker */}
              {(isDownloading || downloadComplete) && (
                <div className="bg-white p-4 rounded-xl border border-blue-200/90 shadow-2xs space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700 flex items-center space-x-2">
                      {downloadComplete ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <RefreshCw className="w-4 h-4 text-blue-600 animate-spin" />
                      )}
                      <span>{downloadStage}</span>
                    </span>
                    <span className="font-mono font-bold text-slate-800">
                      {downloadProgress}%
                    </span>
                  </div>

                  <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden p-0.5 border border-slate-200">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        downloadComplete ? 'bg-emerald-500' : 'bg-blue-600'
                      }`}
                      style={{ width: `${downloadProgress}%` }}
                    />
                  </div>

                  {downloadComplete && (
                    <div className="flex items-center justify-between pt-1 text-xs">
                      <span className="text-emerald-700 font-bold">
                        Download Complete (100%) — Application update ready to be activated.
                      </span>
                      <button
                        onClick={handleRestartAndApply}
                        className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer shadow-xs"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Restart & Install Update</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 4: SECURITY & ADMIN CONFIGURATION                                */}
      {/* ==================================================================== */}
      {activeTab === 'security' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Admin Password Change Card */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-[#0f2342] flex items-center space-x-2 border-b border-slate-100 pb-3">
              <Lock className="w-4 h-4 text-blue-600" />
              <span>Change Master Administrator Password</span>
            </h3>

            <form onSubmit={handleChangePassword} className="space-y-3.5">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Current Password <span className="text-red-500">*</span>
                </label>
                <input
                  type="password"
                  required
                  placeholder="Enter current password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  New Password <span className="text-red-500">*</span>
                </label>
                <input
                  type="password"
                  required
                  placeholder="At least 6 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Confirm New Password <span className="text-red-500">*</span>
                </label>
                <input
                  type="password"
                  required
                  placeholder="Re-type new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
              </div>

              <button
                type="submit"
                disabled={changingPass}
                className="w-full py-2.5 bg-[#0f2342] hover:bg-[#1b3a6b] text-white text-xs font-bold rounded-xl shadow-sm transition disabled:opacity-50"
              >
                {changingPass ? 'Updating...' : 'Update Password Hash'}
              </button>
            </form>
          </div>

          {/* Preferences & System Info */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-[#0f2342] flex items-center space-x-2 border-b border-slate-100 pb-3">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>System & Environment Preferences</span>
            </h3>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <span className="font-semibold text-slate-700 block">Currency Convention</span>
                <span className="text-slate-500">
                  PKR (Pakistani Rupee) with Thousand, Lakh, Crore numbering system
                </span>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <span className="font-semibold text-slate-700 block">Automatic Shutdown Backup</span>
                <span className="text-slate-500">
                  Enabled — intercepts application close and writes safe WAL backup snapshot
                </span>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <span className="font-semibold text-slate-700 block">Database Storage Engine</span>
                <span className="text-slate-500">
                  Local SQLite (better-sqlite3) with WAL journal mode and foreign keys enabled
                </span>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <span className="font-semibold text-slate-700 block">Active Admin User</span>
                <span className="text-slate-500">
                  @{user?.username || 'admin'} ({user?.fullName || 'Master Administrator'})
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
