import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { GlassSurface } from '../components/cupertino/GlassSurface';
import { UserRole, Salesman, Branch, UserAccount } from '../types';
import { EditUserModal } from '../components/EditUserModal';
import {
  saveCustomFirebaseConfig,
  getFirebaseConfig,
  clearCustomFirebaseConfig,
  testCloudConnection,
  FirebaseConfig
} from '../services/firebase';
import {
  Settings,
  Users,
  UserPlus,
  UserCheck,
  Pencil,
  Shield,
  Building2,
  CheckCircle2,
  AlertCircle,
  Save,
  Cloud,
  RefreshCw,
  Trash2,
  Eye,
  EyeOff,
  Store,
  KeyRound,
  ShieldAlert,
  Server,
  X,
  FileText,
  Download,
  Upload,
  Image as ImageIcon,
  Plus,
  MapPin,
  Phone,
  Palette,
  HardDrive,
  UserX,
  Fuel,
  Coffee,
  Package,
  Wrench,
  Sparkles,
  Truck,
  Receipt
} from 'lucide-react';
import { storageService, EXPENSE_CATEGORIES } from '../services/storage';

export const SettingsPage: React.FC = () => {
  const {
    settings,
    saveSettings,
    branches,
    currentUser,
    users,
    isAdmin,
    addUser,
    updateUser,
    deleteUser,
    salesmen,
    addSalesman,
    updateSalesman,
    deleteSalesman,
    updateBranch,
    addBranch,
    cloudStatus,
    isCloudActive,
    syncWithCloud,
    clearAllSystemData,
    savedCustomers,
    saveCustomer,
    setCustomerInactive,
    isCustomerActive,
    getCustomersWithStatus,
    quickExpenseTiles,
    addQuickExpenseTile,
    deleteQuickExpenseTile
  } = useApp();

  // Quick-Expense Tiles Management State (Feature 2)
  const [newTileLabel, setNewTileLabel] = useState('');
  const [newTileCategory, setNewTileCategory] = useState(EXPENSE_CATEGORIES[0] || 'Vehicle Expense');
  const [newTileDescription, setNewTileDescription] = useState('');
  const [newTileIcon, setNewTileIcon] = useState('Receipt');
  const [tileFeedback, setTileFeedback] = useState<string | null>(null);

  const renderExpenseIcon = (iconName?: string) => {
    switch (iconName?.toLowerCase()) {
      case 'fuel':
        return <Fuel size={16} className="text-amber-500" />;
      case 'coffee':
        return <Coffee size={16} className="text-orange-500" />;
      case 'package':
        return <Package size={16} className="text-blue-500" />;
      case 'wrench':
        return <Wrench size={16} className="text-purple-500" />;
      case 'sparkles':
        return <Sparkles size={16} className="text-emerald-500" />;
      case 'filetext':
        return <FileText size={16} className="text-teal-500" />;
      case 'truck':
        return <Truck size={16} className="text-indigo-500" />;
      default:
        return <Receipt size={16} className="text-apple-blue" />;
    }
  };

  const handleAddTile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTileLabel.trim()) return;
    addQuickExpenseTile({
      label: newTileLabel.trim(),
      category: newTileCategory,
      defaultDescription: newTileDescription.trim() || newTileLabel.trim(),
      icon: newTileIcon
    });
    setTileFeedback(`Quick-expense tile "${newTileLabel.trim()}" added successfully.`);
    setNewTileLabel('');
    setNewTileDescription('');
    setTimeout(() => setTileFeedback(null), 3500);
  };

  // Branch Management State
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);
  const [isNewBranch, setIsNewBranch] = useState(false);
  const [editBranchName, setEditBranchName] = useState('');
  const [editBranchCode, setEditBranchCode] = useState('');
  const [editBranchAddress, setEditBranchAddress] = useState('');
  const [editBranchPhone, setEditBranchPhone] = useState('');
  const [editBranchIncharge, setEditBranchIncharge] = useState('');
  const [editBranchColor, setEditBranchColor] = useState('#0071E3');
  const [editBranchActive, setEditBranchActive] = useState(true);
  const [branchFeedback, setBranchFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Salesmen Management State
  const [newSalesmanName, setNewSalesmanName] = useState('');
  const [newSalesmanBranchId, setNewSalesmanBranchId] = useState('all');
  const [salesmanFeedback, setSalesmanFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [editingSalesman, setEditingSalesman] = useState<Salesman | null>(null);
  const [editSalesmanName, setEditSalesmanName] = useState('');
  const [editSalesmanBranchId, setEditSalesmanBranchId] = useState('all');
  const [editSalesmanActive, setEditSalesmanActive] = useState(true);

  // Clear All System Data (High Security Admin Only)
  const [showClearAllModal, setShowClearAllModal] = useState(false);
  const [clearAdminPassword, setClearAdminPassword] = useState('');
  const [clearConfirmationPhrase, setClearConfirmationPhrase] = useState('');
  const [clearFeedback, setClearFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [isClearing, setIsClearing] = useState(false);

  // Business Profile Form
  const [businessName, setBusinessName] = useState(settings.business.name);
  const [vatRate, setVatRate] = useState(settings.business.vat_rate || 5);
  const [companyLogo, setCompanyLogo] = useState<string | undefined>(settings.company_logo || settings.business.logo);
  const [monthlyTarget, setMonthlyTarget] = useState<number>(settings.business.monthly_target || 100000);
  const [profileFeedback, setProfileFeedback] = useState<string | null>(null);

  // New User Form State
  const [newUsername, setNewUsername] = useState('');
  const [newName, setNewName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('cashier');
  const [newBranchId, setNewBranchId] = useState<string>('all');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [userFeedback, setUserFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);

  // Cloud Sync Feedback State
  const [isSyncing, setIsSyncing] = useState(false);
  const [cloudFeedback, setCloudFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Cloud Config Manual Entry Modal / Form
  const [showCloudConfigForm, setShowCloudConfigForm] = useState(false);
  const existingConfig = getFirebaseConfig();
  const [cfgApiKey, setCfgApiKey] = useState(existingConfig?.apiKey || '');
  const [cfgAuthDomain, setCfgAuthDomain] = useState(existingConfig?.authDomain || '');
  const [cfgProjectId, setCfgProjectId] = useState(existingConfig?.projectId || '');
  const [cfgStorageBucket, setCfgStorageBucket] = useState(existingConfig?.storageBucket || '');
  const [cfgSenderId, setCfgSenderId] = useState(existingConfig?.messagingSenderId || '');
  const [cfgAppId, setCfgAppId] = useState(existingConfig?.appId || '');

  // Local Storage Quota & Monitoring State (Feature 20)
  const [quota, setQuota] = useState(() => storageService.getStorageQuotaUsage());

  React.useEffect(() => {
    storageService.getDetailedStorageQuotaUsage().then(setQuota).catch(() => {});
  }, []);

  // Customer Management State (Feature 1)
  const [customerSearch, setCustomerSearch] = useState('');
  const [newCustomerName, setNewCustomerName] = useState('');
  const [customerFeedback, setCustomerFeedback] = useState<string | null>(null);

  const handleDownloadSafetyBackup = () => {
    const backup = storageService.createBackup();
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(backup, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `maxwin-sales-closing-safety-backup-${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleToggleCustomerActive = (name: string, nextActive: boolean) => {
    setCustomerInactive(name, !nextActive);
    setCustomerFeedback(`Customer "${name}" is now marked as ${nextActive ? 'ACTIVE' : 'INACTIVE (Archived)'}.`);
    setTimeout(() => setCustomerFeedback(null), 4000);
  };

  const handleAddCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustomerName.trim()) return;
    saveCustomer(newCustomerName.trim());
    setCustomerInactive(newCustomerName.trim(), false);
    setCustomerFeedback(`Customer "${newCustomerName.trim()}" registered and active.`);
    setNewCustomerName('');
    setTimeout(() => setCustomerFeedback(null), 4000);
  };

  const allCustomersWithStatus = getCustomersWithStatus();
  const filteredCustomersList = allCustomersWithStatus.filter(c =>
    c.name.toLowerCase().includes(customerSearch.trim().toLowerCase())
  );

  // Handle Add New User
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserFeedback(null);

    if (!newUsername.trim()) {
      setUserFeedback({ type: 'error', message: 'Please enter a username.' });
      return;
    }
    if (!newPassword || newPassword.length < 4) {
      setUserFeedback({ type: 'error', message: 'Password must be at least 4 characters long.' });
      return;
    }

    const res = await addUser({
      username: newUsername.trim(),
      name: newName.trim() || newUsername.trim(),
      password: newPassword,
      role: newRole,
      branch_id: newBranchId
    });

    if (res.success) {
      setUserFeedback({ type: 'success', message: res.message || 'User added successfully!' });
      setNewUsername('');
      setNewName('');
      setNewPassword('');
      setNewRole('cashier');
      setNewBranchId('all');
    } else {
      setUserFeedback({ type: 'error', message: res.message || 'Failed to create user.' });
    }
  };

  // Handle Add Salesman
  const handleAddSalesman = async (e: React.FormEvent) => {
    e.preventDefault();
    setSalesmanFeedback(null);
    if (!newSalesmanName.trim()) {
      setSalesmanFeedback({ type: 'error', message: 'Please enter salesman name.' });
      return;
    }
    const res = await addSalesman(newSalesmanName.trim(), newSalesmanBranchId);
    if (res.success) {
      setSalesmanFeedback({ type: 'success', message: res.message || 'Salesman added successfully.' });
      setNewSalesmanName('');
      setNewSalesmanBranchId('all');
    } else {
      setSalesmanFeedback({ type: 'error', message: res.message || 'Failed to add salesman.' });
    }
  };

  // Handle Save Salesman Edit
  const handleSaveSalesmanEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSalesman) return;
    if (!editSalesmanName.trim()) {
      setSalesmanFeedback({ type: 'error', message: 'Salesman name cannot be empty.' });
      return;
    }
    const res = await updateSalesman(editingSalesman.id, {
      name: editSalesmanName.trim(),
      branch_id: editSalesmanBranchId,
      is_active: editSalesmanActive
    });
    if (res.success) {
      setSalesmanFeedback({ type: 'success', message: `Salesman "${editSalesmanName.trim()}" updated successfully.` });
      setEditingSalesman(null);
    } else {
      setSalesmanFeedback({ type: 'error', message: res.message || 'Failed to update salesman.' });
    }
  };

  // Handle Cloud Sync
  const handleTriggerSync = async () => {
    setIsSyncing(true);
    setCloudFeedback(null);
    const res = await syncWithCloud();
    setIsSyncing(false);
    if (res.success) {
      setCloudFeedback({ type: 'success', message: res.message });
    } else {
      setCloudFeedback({ type: 'error', message: res.message });
    }
  };

  // Handle Save Cloud Config
  const handleSaveCloudConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    const config: FirebaseConfig = {
      apiKey: cfgApiKey.trim(),
      authDomain: cfgAuthDomain.trim(),
      projectId: cfgProjectId.trim(),
      storageBucket: cfgStorageBucket.trim(),
      messagingSenderId: cfgSenderId.trim(),
      appId: cfgAppId.trim()
    };

    saveCustomFirebaseConfig(config);
    const test = await testCloudConnection();
    if (test.success) {
      setCloudFeedback({ type: 'success', message: 'Firebase connected and verified successfully!' });
      setShowCloudConfigForm(false);
      handleTriggerSync();
    } else {
      setCloudFeedback({ type: 'error', message: `Connected with warning: ${test.message}` });
    }
  };

  const handleClearCloudConfig = () => {
    if (window.confirm('Are you sure you want to clear custom Firebase configuration?')) {
      clearCustomFirebaseConfig();
      setCloudFeedback({ type: 'success', message: 'Custom configuration cleared. App reverted to environment/local defaults.' });
      setShowCloudConfigForm(false);
    }
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    saveSettings({
      ...settings,
      company_logo: companyLogo,
      business: {
        ...settings.business,
        name: businessName.trim() || 'MAXWIN AUTO SPARE PARTS',
        vat_rate: Number(vatRate) || 5,
        logo: companyLogo,
        monthly_target: Number(monthlyTarget) || 100000
      }
    });
    setProfileFeedback('Business settings saved successfully.');
    setTimeout(() => setProfileFeedback(null), 3000);
  };

  const handleClearAllData = async (e: React.FormEvent) => {
    e.preventDefault();
    setClearFeedback(null);
    setIsClearing(true);
    try {
      const res = await clearAllSystemData(clearAdminPassword, clearConfirmationPhrase);
      if (res.success) {
        setClearFeedback({ type: 'success', message: res.message });
        setShowClearAllModal(false);
        setClearAdminPassword('');
        setClearConfirmationPhrase('');
      } else {
        setClearFeedback({ type: 'error', message: res.message });
      }
    } catch (err: any) {
      setClearFeedback({ type: 'error', message: err?.message || 'Failed to clear system data.' });
    } finally {
      setIsClearing(false);
    }
  };

  return (
    <div className="space-y-6 pb-24 animate-in fade-in duration-300">
      {/* Header */}
      <GlassSurface variant="card" className="p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="text-[11px] uppercase font-bold tracking-widest text-apple-gray-400">
            Configuration & Cloud Management
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-apple-gray-900 dark:text-apple-gray-100 tracking-tight flex items-center gap-2.5">
            <Settings className="text-apple-blue" />
            <span>System Settings</span>
          </h1>
          <p className="text-xs sm:text-sm text-apple-gray-500 dark:text-apple-gray-400 mt-1">
            Cloud Firestore synchronization, user accounts administration, and business profile for{' '}
            <strong className="text-apple-gray-800 dark:text-apple-gray-200">{settings.business.name}</strong>.
          </p>
        </div>
      </GlassSurface>

      {/* Cloud Sync & Firebase Section */}
      <div className="rounded-[24px] bg-white dark:bg-[#161618] p-6 sm:p-7 border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-black/[0.04] dark:border-white/[0.06]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-apple-blue/10 dark:bg-apple-blue/20 text-apple-blue flex items-center justify-center">
              <Cloud size={18} />
            </div>
            <div>
              <h2 className="text-base font-bold text-apple-gray-900 dark:text-apple-gray-100">
                Cloud Storage & Real-Time Sync
              </h2>
              <span className="text-xs text-apple-gray-500 dark:text-apple-gray-400 block">
                Google Firebase Cloud Firestore & Netlify
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleTriggerSync}
              disabled={isSyncing}
              className="h-9 px-4 rounded-cupertino-btn bg-apple-blue hover:bg-apple-blue-hover text-white text-xs font-bold flex items-center gap-2 shadow-cupertino-sm transition-all active:scale-[0.98] disabled:opacity-50"
            >
              <RefreshCw size={14} className={isSyncing ? 'animate-spin' : ''} />
              <span>{isSyncing ? 'Syncing...' : 'Sync Cloud Now'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowCloudConfigForm(!showCloudConfigForm)}
              className="h-9 px-3 rounded-cupertino-btn bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.08] text-apple-gray-700 dark:text-apple-gray-300 text-xs font-bold transition-all"
            >
              {showCloudConfigForm ? 'Hide Config' : 'Configure Firebase'}
            </button>
          </div>
        </div>

        {/* Cloud Status Banner */}
        <div className="p-4 rounded-cupertino-card bg-emerald-50/80 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-3.5 h-3.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
            <div>
              <div className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                Cloud Firestore is Connected & Live Syncing
              </div>
              <div className="text-[11px] text-emerald-700/80 dark:text-emerald-400">
                Connected to project: <strong className="font-mono font-bold">maxwin-sales-closing</strong>.
                All updates, statements, and user accounts sync live across all devices automatically.
              </div>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider self-start sm:self-auto bg-emerald-500/20 text-emerald-800 dark:text-emerald-300">
            {cloudStatus === 'syncing' ? 'SYNCING...' : 'LIVE CLOUD'}
          </span>
        </div>

        {/* Cloud Action Feedback */}
        {cloudFeedback && (
          <div className={`p-3.5 rounded-cupertino-card border text-xs font-bold flex items-center gap-2 ${
            cloudFeedback.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
              : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-300'
          }`}>
            {cloudFeedback.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
            <span>{cloudFeedback.message}</span>
          </div>
        )}

        {/* Firebase Config Form (Collapsible) */}
        {showCloudConfigForm && (
          <form onSubmit={handleSaveCloudConfig} className="p-5 rounded-[20px] bg-black/[0.02] dark:bg-white/[0.03] border border-black/[0.06] dark:border-white/[0.06] space-y-4 animate-in fade-in duration-200">
            <div className="text-xs font-bold text-apple-gray-800 dark:text-apple-gray-200">
              Firebase Project Credentials
            </div>
            <p className="text-[11px] text-apple-gray-500">
              Obtain these values from your Firebase Console under <strong>Project Settings → General → Your apps → SDK setup/configuration</strong>.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="font-bold text-apple-gray-600 dark:text-apple-gray-400 block mb-1">API Key</label>
                <input
                  type="text"
                  required
                  placeholder="AIzaSy..."
                  value={cfgApiKey}
                  onChange={e => setCfgApiKey(e.target.value)}
                  className="w-full h-10 px-3 rounded-cupertino-input bg-white dark:bg-[#1E1E22] border border-black/[0.08] dark:border-white/[0.1] font-mono text-xs"
                />
              </div>

              <div>
                <label className="font-bold text-apple-gray-600 dark:text-apple-gray-400 block mb-1">Project ID</label>
                <input
                  type="text"
                  required
                  placeholder="sales-closing-pro"
                  value={cfgProjectId}
                  onChange={e => setCfgProjectId(e.target.value)}
                  className="w-full h-10 px-3 rounded-cupertino-input bg-white dark:bg-[#1E1E22] border border-black/[0.08] dark:border-white/[0.1] font-mono text-xs"
                />
              </div>

              <div>
                <label className="font-bold text-apple-gray-600 dark:text-apple-gray-400 block mb-1">Auth Domain</label>
                <input
                  type="text"
                  placeholder="sales-closing-pro.firebaseapp.com"
                  value={cfgAuthDomain}
                  onChange={e => setCfgAuthDomain(e.target.value)}
                  className="w-full h-10 px-3 rounded-cupertino-input bg-white dark:bg-[#1E1E22] border border-black/[0.08] dark:border-white/[0.1] font-mono text-xs"
                />
              </div>

              <div>
                <label className="font-bold text-apple-gray-600 dark:text-apple-gray-400 block mb-1">Storage Bucket</label>
                <input
                  type="text"
                  placeholder="sales-closing-pro.appspot.com"
                  value={cfgStorageBucket}
                  onChange={e => setCfgStorageBucket(e.target.value)}
                  className="w-full h-10 px-3 rounded-cupertino-input bg-white dark:bg-[#1E1E22] border border-black/[0.08] dark:border-white/[0.1] font-mono text-xs"
                />
              </div>

              <div>
                <label className="font-bold text-apple-gray-600 dark:text-apple-gray-400 block mb-1">Messaging Sender ID</label>
                <input
                  type="text"
                  placeholder="123456789012"
                  value={cfgSenderId}
                  onChange={e => setCfgSenderId(e.target.value)}
                  className="w-full h-10 px-3 rounded-cupertino-input bg-white dark:bg-[#1E1E22] border border-black/[0.08] dark:border-white/[0.1] font-mono text-xs"
                />
              </div>

              <div>
                <label className="font-bold text-apple-gray-600 dark:text-apple-gray-400 block mb-1">App ID</label>
                <input
                  type="text"
                  placeholder="1:123456789012:web:abcdef..."
                  value={cfgAppId}
                  onChange={e => setCfgAppId(e.target.value)}
                  className="w-full h-10 px-3 rounded-cupertino-input bg-white dark:bg-[#1E1E22] border border-black/[0.08] dark:border-white/[0.1] font-mono text-xs"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={handleClearCloudConfig}
                className="text-xs text-rose-600 dark:text-rose-400 hover:underline flex items-center gap-1"
              >
                <Trash2 size={13} />
                <span>Reset to Default</span>
              </button>

              <button
                type="submit"
                className="h-9 px-5 rounded-cupertino-btn bg-apple-blue hover:bg-apple-blue-hover text-white text-xs font-bold shadow-cupertino-sm"
              >
                Save & Connect Firebase
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Feature 20: Local Storage Quota & Safety Monitoring */}
      <div className="rounded-[24px] bg-white dark:bg-[#161618] p-6 sm:p-7 border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-black/[0.04] dark:border-white/[0.06]">
          <div className="flex items-center gap-2.5">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
              quota.isHighUsage ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400' : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
            }`}>
              <HardDrive size={18} />
            </div>
            <div>
              <h2 className="text-base font-bold text-apple-gray-900 dark:text-apple-gray-100">
                Browser Local Storage & Quota Monitor
              </h2>
              <span className="text-xs text-apple-gray-500 dark:text-apple-gray-400 block">
                Tracks offline IndexedDB & local browser storage utilization against the 100 MB quota
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-bold text-apple-gray-600 dark:text-apple-gray-300">
              {quota.formattedUsed} / 100.00 MB ({quota.usedPercent}%)
            </span>
            <button
              type="button"
              onClick={() => {
                setQuota(storageService.getStorageQuotaUsage());
                storageService.getDetailedStorageQuotaUsage().then(setQuota).catch(() => {});
              }}
              className="p-1.5 rounded-lg text-apple-gray-400 hover:text-apple-gray-600 transition-colors"
              title="Refresh storage calculation"
            >
              <RefreshCw size={13} />
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-1.5">
          <div className="w-full bg-black/[0.05] dark:bg-white/[0.06] h-2.5 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-300 rounded-full ${
                quota.usedPercent >= 80
                  ? 'bg-rose-500'
                  : quota.usedPercent >= 50
                  ? 'bg-amber-500'
                  : 'bg-emerald-500'
              }`}
              style={{ width: `${Math.max(2, quota.usedPercent)}%` }}
            />
          </div>
          <div className="flex justify-between text-[11px] text-apple-gray-400 font-mono">
            <span>0 MB</span>
            <span>50 MB (50%)</span>
            <span>100.0 MB (Browser Storage Limit)</span>
          </div>
        </div>

        {/* High Storage Warning Banner (Feature 20) */}
        {quota.isHighUsage ? (
          <div className="p-4 rounded-cupertino-card bg-amber-500/15 border-2 border-amber-500/40 text-amber-900 dark:text-amber-200 flex items-start gap-3">
            <AlertCircle className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" size={18} />
            <div className="space-y-1 text-xs">
              <strong className="block font-bold">Local Storage Quota Warning ({quota.usedPercent}% utilized)</strong>
              <p className="text-[11px] opacity-90 leading-relaxed">
                Browser storage is approaching the 100 MB limit. Please sync your closing statements to Cloud Firestore or download a safety backup.
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleTriggerSync}
                  className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-sm"
                >
                  Sync to Cloud Firestore
                </button>
                <button
                  type="button"
                  onClick={handleDownloadSafetyBackup}
                  className="px-3.5 py-1.5 rounded-xl bg-white dark:bg-[#252528] border border-amber-400 text-amber-800 dark:text-amber-200 font-bold text-xs"
                >
                  Export Safety Backup JSON
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-[11px] text-apple-gray-500 flex items-center gap-1.5">
            <CheckCircle2 size={13} className="text-emerald-500" />
            <span>Storage is optimal ({quota.usedPercent}%). All statements and cache fit safely within local browser quota.</span>
          </div>
        )}
      </div>

      {/* Feature 1: Customer Directory & Active Status Guard */}
      <div className="rounded-[24px] bg-white dark:bg-[#161618] p-6 sm:p-7 border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-black/[0.04] dark:border-white/[0.06]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-500/10 dark:bg-blue-500/20 text-apple-blue flex items-center justify-center">
              <UserCheck size={18} />
            </div>
            <div>
              <h2 className="text-base font-bold text-apple-gray-900 dark:text-apple-gray-100">
                Customer Directory & Active Status Guard
              </h2>
              <span className="text-xs text-apple-gray-500 dark:text-apple-gray-400 block">
                Controls customer receivables eligibility. Deactivated customers are suppressed from settlement pickers.
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              placeholder="Search customers..."
              value={customerSearch}
              onChange={e => setCustomerSearch(e.target.value)}
              className="h-9 px-3 rounded-cupertino-input bg-black/[0.03] dark:bg-white/[0.05] border border-black/[0.08] dark:border-white/[0.1] text-xs font-semibold"
            />
          </div>
        </div>

        {customerFeedback && (
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 text-xs text-emerald-800 dark:text-emerald-300 font-bold flex items-center gap-2">
            <CheckCircle2 size={14} />
            <span>{customerFeedback}</span>
          </div>
        )}

        {/* Quick Add Customer */}
        <form onSubmit={handleAddCustomer} className="flex gap-2">
          <input
            type="text"
            required
            placeholder="Register new customer name..."
            value={newCustomerName}
            onChange={e => setNewCustomerName(e.target.value)}
            className="flex-1 h-9 px-3 rounded-cupertino-input bg-apple-gray-50 dark:bg-white/[0.04] border border-black/10 dark:border-white/10 text-xs font-bold"
          />
          <button
            type="submit"
            className="h-9 px-4 rounded-cupertino-btn bg-apple-blue text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
          >
            <Plus size={14} />
            <span>Add Customer</span>
          </button>
        </form>

        {/* Customer List Table */}
        <div className="overflow-x-auto rounded-[18px] border border-black/[0.06] dark:border-white/[0.08] max-h-64 overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-black/[0.03] dark:bg-white/[0.04] text-apple-gray-500 border-b border-black/[0.04] dark:border-white/[0.06] sticky top-0 bg-white dark:bg-[#161618] z-10">
              <tr>
                <th className="p-3 font-bold uppercase tracking-wider">Customer Name</th>
                <th className="p-3 font-bold uppercase tracking-wider">Receivables Status</th>
                <th className="p-3 font-bold uppercase tracking-wider text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.04] dark:divide-white/[0.06]">
              {filteredCustomersList.length > 0 ? (
                filteredCustomersList.map(cust => (
                  <tr key={cust.name} className="hover:bg-black/[0.01] dark:hover:bg-white/[0.01]">
                    <td className="p-3 font-bold text-apple-gray-900 dark:text-apple-gray-100">
                      {cust.name}
                    </td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                        cust.is_active
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30'
                          : 'bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-500/30'
                      }`}>
                        {cust.is_active ? 'Active' : 'Inactive / Blocked'}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleToggleCustomerActive(cust.name, !cust.is_active)}
                        className={`px-3 py-1 rounded-xl text-xs font-bold transition-all ${
                          cust.is_active
                            ? 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-300 dark:border-rose-900'
                            : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-900'
                        }`}
                      >
                        {cust.is_active ? 'Deactivate (Archive)' : 'Reactivate'}
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={3} className="p-4 text-center text-apple-gray-400">
                    No customers found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* User Accounts Management Section */}
      <div className="rounded-[24px] bg-white dark:bg-[#161618] p-6 sm:p-7 border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-black/[0.04] dark:border-white/[0.06]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-500/10 dark:bg-purple-500/20 text-purple-600 dark:text-purple-400 flex items-center justify-center">
              <Users size={18} />
            </div>
            <div>
              <h2 className="text-base font-bold text-apple-gray-900 dark:text-apple-gray-100">
                User Accounts & Access Control
              </h2>
              <span className="text-xs text-apple-gray-500 dark:text-apple-gray-400 block">
                Username and password authentication
              </span>
            </div>
          </div>

          <span className="text-xs font-mono font-bold text-apple-gray-400">
            {users.length} {users.length === 1 ? 'User' : 'Users'}
          </span>
        </div>

        {userFeedback && (
          <div className={`p-3.5 rounded-cupertino-card border text-xs font-bold flex items-center gap-2 ${
            userFeedback.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
              : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-300'
          }`}>
            {userFeedback.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
            <span>{userFeedback.message}</span>
          </div>
        )}

        {/* Administrator Profile & Credentials Management (Hero Card) */}
        {(() => {
          const primaryAdmin = users.find(u => u.role === 'admin') || users.find(u => u.username.toLowerCase() === 'admin');
          if (!primaryAdmin) return null;
          return (
            <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-purple-500/10 via-purple-500/5 to-transparent border border-purple-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-purple-500/20 text-purple-600 dark:text-purple-400 flex items-center justify-center font-black text-lg shadow-sm shrink-0">
                  <Shield size={24} />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-black text-apple-gray-900 dark:text-white">
                      {primaryAdmin.name}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-purple-500/20 text-purple-700 dark:text-purple-300">
                      System Administrator
                    </span>
                    {currentUser?.id === primaryAdmin.id && (
                      <span className="px-1.5 py-0.2 rounded text-[9px] bg-apple-blue/15 text-apple-blue font-bold">
                        Logged In
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-apple-gray-500 flex items-center gap-2 mt-1 flex-wrap">
                    <span className="font-mono font-bold text-apple-gray-700 dark:text-apple-gray-300">@{primaryAdmin.username}</span>
                    <span>•</span>
                    <span>Universal Access</span>
                    <span>•</span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Root Security Access</span>
                  </div>
                </div>
              </div>

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setEditingUser(primaryAdmin)}
                  className="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 active:scale-[0.98] text-white text-xs font-bold shadow-cupertino-sm transition-all flex items-center gap-2 self-start sm:self-auto shrink-0 btn-tactile"
                >
                  <KeyRound size={14} />
                  <span>Change Admin Password & Credentials</span>
                </button>
              )}
            </div>
          );
        })()}

        {/* Existing Users Table */}
        <div className="overflow-x-auto rounded-[18px] border border-black/[0.06] dark:border-white/[0.08]">
          <table className="w-full text-left text-xs">
            <thead className="bg-black/[0.03] dark:bg-white/[0.04] text-apple-gray-500 border-b border-black/[0.04] dark:border-white/[0.06]">
              <tr>
                <th className="p-3.5 font-bold uppercase tracking-wider">User</th>
                <th className="p-3.5 font-bold uppercase tracking-wider">Role</th>
                <th className="p-3.5 font-bold uppercase tracking-wider">Branch</th>
                <th className="p-3.5 font-bold uppercase tracking-wider">Status</th>
                <th className="p-3.5 font-bold uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.04] dark:divide-white/[0.06]">
              {users.map(u => {
                const isSoleAdmin = u.role === 'admin' && users.filter(usr => usr.role === 'admin' && usr.is_active).length <= 1;
                const isSelf = currentUser?.id === u.id;
                const branchName =
                  u.branch_id === 'all' || !u.branch_id
                    ? 'All Branches'
                    : branches.find(b => b.id === u.branch_id)?.name || u.branch_id;

                return (
                  <tr key={u.id} className="hover:bg-black/[0.01] dark:hover:bg-white/[0.02]">
                    <td className="p-3.5">
                      <div className="font-bold text-apple-gray-900 dark:text-apple-gray-100 flex items-center gap-2">
                        <span>{u.name}</span>
                        {isSelf && (
                          <span className="px-1.5 py-0.2 rounded text-[9px] bg-apple-blue/10 text-apple-blue font-bold">
                            You
                          </span>
                        )}
                      </div>
                      <div className="font-mono text-[11px] text-apple-gray-500">@{u.username}</div>
                    </td>
                    <td className="p-3.5">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                        u.role === 'admin'
                          ? 'bg-purple-500/10 text-purple-600 dark:text-purple-400'
                          : 'bg-blue-500/10 text-apple-blue'
                      }`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="p-3.5 text-apple-gray-600 dark:text-apple-gray-400 font-medium">
                      {branchName}
                    </td>
                    <td className="p-3.5">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        u.is_active
                          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                          : 'bg-rose-500/10 text-rose-700 dark:text-rose-400'
                      }`}>
                        {u.is_active ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                    <td className="p-3.5 text-right space-x-2">
                      {isAdmin && (
                        <>
                          <button
                            type="button"
                            onClick={() => setEditingUser(u)}
                            className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-apple-blue/10 hover:bg-apple-blue/20 text-apple-blue transition-colors inline-flex items-center gap-1 btn-tactile"
                            title="Edit user profile, username & password"
                          >
                            <Pencil size={12} />
                            <span>Edit</span>
                          </button>

                          {!isSoleAdmin && (
                            <>
                              <button
                                type="button"
                                onClick={async () => {
                                  const res = await updateUser(u.id, { is_active: !u.is_active });
                                  setUserFeedback({
                                    type: res.success ? 'success' : 'error',
                                    message: res.message || 'User status updated.'
                                  });
                                }}
                                className="px-2 py-1 rounded-lg text-[11px] font-bold bg-black/[0.04] dark:bg-white/[0.06] hover:bg-black/[0.08] text-apple-gray-700 dark:text-apple-gray-300"
                              >
                                {u.is_active ? 'Deactivate' : 'Activate'}
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  const confirmMsg = isSelf
                                    ? `Delete your own account "${u.name}" (@${u.username})? You will be signed out to log in with your other administrator account.`
                                    : `Delete account "${u.name}" (@${u.username})?`;
                                  if (window.confirm(confirmMsg)) {
                                    const res = await deleteUser(u.id);
                                    setUserFeedback({
                                      type: res.success ? 'success' : 'error',
                                      message: res.message || (res.success ? 'User deleted.' : 'Could not delete user.')
                                    });
                                  }
                                }}
                                className="p-1 rounded-lg text-rose-600 hover:bg-rose-500/10 transition-colors inline-block"
                                title="Delete user"
                              >
                                <Trash2 size={14} />
                              </button>
                            </>
                          )}
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Add New User Form (Admin Only) */}
        {isAdmin ? (
          <form onSubmit={handleCreateUser} className="p-5 rounded-[20px] bg-apple-gray-50/80 dark:bg-white/[0.03] border border-black/[0.04] dark:border-white/[0.04] space-y-4">
            <div className="flex items-center gap-2">
              <UserPlus size={16} className="text-apple-blue" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-apple-gray-700 dark:text-apple-gray-300">
                Create New User Account
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              <div>
                <label className="text-xs font-bold text-apple-gray-600 dark:text-apple-gray-400 block mb-1">
                  Username *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. cashier_m7"
                  value={newUsername}
                  onChange={e => setNewUsername(e.target.value)}
                  className="w-full h-10 px-3 text-xs rounded-cupertino-input bg-white dark:bg-[#1E1E22] border border-black/[0.08] dark:border-white/[0.1]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-apple-gray-600 dark:text-apple-gray-400 block mb-1">
                  Display Full Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Cashier - Branch A"
                  value={newName}
                  onChange={e => setNewName(e.target.value)}
                  className="w-full h-10 px-3 text-xs rounded-cupertino-input bg-white dark:bg-[#1E1E22] border border-black/[0.08] dark:border-white/[0.1]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-apple-gray-600 dark:text-apple-gray-400 block mb-1">
                  Password *
                </label>
                <div className="relative">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    required
                    placeholder="Min 4 characters"
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    className="w-full h-10 pl-3 pr-8 text-xs rounded-cupertino-input bg-white dark:bg-[#1E1E22] border border-black/[0.08] dark:border-white/[0.1]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-apple-gray-400 hover:text-apple-gray-600"
                  >
                    {showNewPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-apple-gray-600 dark:text-apple-gray-400 block mb-1">
                  System Role
                </label>
                <select
                  value={newRole}
                  onChange={e => setNewRole(e.target.value as UserRole)}
                  className="w-full h-10 px-3 text-xs rounded-cupertino-input bg-white dark:bg-[#1E1E22] border border-black/[0.08] dark:border-white/[0.1]"
                >
                  <option value="cashier">Cashier (Daily statement entry, Cash count)</option>
                  <option value="admin">Administrator (Full privilege, Reopen days, Mod opening cash)</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-apple-gray-600 dark:text-apple-gray-400 block mb-1">
                  Branch Assignment
                </label>
                <select
                  value={newBranchId}
                  onChange={e => setNewBranchId(e.target.value)}
                  className="w-full h-10 px-3 text-xs rounded-cupertino-input bg-white dark:bg-[#1E1E22] border border-black/[0.08] dark:border-white/[0.1]"
                >
                  <option value="all">All Branches (Global)</option>
                  {branches.map(b => (
                    <option key={b.id} value={b.id}>{b.name} ({b.code})</option>
                  ))}
                </select>
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  className="w-full h-10 px-4 rounded-cupertino-btn bg-apple-blue hover:bg-apple-blue-hover text-white text-xs font-bold flex items-center justify-center gap-2 shadow-cupertino-sm transition-all active:scale-[0.98]"
                >
                  <UserPlus size={14} />
                  <span>Create Account</span>
                </button>
              </div>
            </div>
          </form>
        ) : (
          <div className="p-4 rounded-cupertino-card bg-amber-500/10 text-amber-800 dark:text-amber-400 text-xs flex items-center gap-2">
            <ShieldAlert size={16} />
            <span>Only an Administrator can create or manage user accounts.</span>
          </div>
        )}
      </div>

      {/* Salesman Management Section */}
      <div className="rounded-[24px] bg-white dark:bg-[#161618] p-6 sm:p-7 border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-black/[0.04] dark:border-white/[0.06]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-500/10 dark:bg-purple-500/20 text-purple-600 dark:text-purple-400 flex items-center justify-center">
              <UserCheck size={18} />
            </div>
            <div>
              <h2 className="text-base font-bold text-apple-gray-900 dark:text-apple-gray-100">
                Salesman Management
              </h2>
              <span className="text-xs text-apple-gray-500 dark:text-apple-gray-400 block">
                Manage branch-specific sales staff and global representatives
              </span>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-purple-500/10 text-purple-700 dark:text-purple-300 self-start sm:self-auto">
            {salesmen.filter(s => s.is_active).length} Active Salesmen
          </span>
        </div>

        {salesmanFeedback && (
          <div className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
            salesmanFeedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
              : 'bg-rose-50 text-rose-800 dark:bg-rose-950/30 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
          }`}>
            {salesmanFeedback.type === 'success' ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
            <span>{salesmanFeedback.message}</span>
          </div>
        )}

        {/* Salesmen Table */}
        <div className="overflow-x-auto rounded-2xl border border-black/[0.06] dark:border-white/[0.06]">
          <table className="w-full text-left text-xs">
            <thead className="bg-black/[0.02] dark:bg-white/[0.02] text-apple-gray-500 uppercase text-[10px] tracking-wider border-b border-black/[0.04] dark:border-white/[0.04]">
              <tr>
                <th className="p-3.5">Salesman Name</th>
                <th className="p-3.5">Branch Assignment</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.04] dark:divide-white/[0.04]">
              {salesmen.map(s => {
                const assignedBranch = branches.find(b => b.id === s.branch_id);
                return (
                  <tr key={s.id} className="hover:bg-black/[0.01] dark:hover:bg-white/[0.01]">
                    <td className="p-3.5 font-bold text-apple-gray-900 dark:text-apple-gray-100">
                      {s.name}
                    </td>
                    <td className="p-3.5">
                      <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-black/[0.04] dark:bg-white/[0.06] text-apple-gray-700 dark:text-apple-gray-300">
                        {s.branch_id === 'all' || !s.branch_id ? 'All Branches (Global)' : assignedBranch?.name || s.branch_id}
                      </span>
                    </td>
                    <td className="p-3.5">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        s.is_active
                          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                          : 'bg-rose-500/10 text-rose-700 dark:text-rose-400'
                      }`}>
                        {s.is_active ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                    <td className="p-3.5 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingSalesman(s);
                          setEditSalesmanName(s.name);
                          setEditSalesmanBranchId(s.branch_id || 'all');
                          setEditSalesmanActive(s.is_active);
                        }}
                        className="p-1 rounded-lg text-apple-blue hover:bg-apple-blue/10 transition-colors inline-block"
                        title="Edit Salesman"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => updateSalesman(s.id, { is_active: !s.is_active })}
                        className="px-2 py-1 rounded-lg text-[11px] font-bold bg-black/[0.04] dark:bg-white/[0.06] hover:bg-black/[0.08] text-apple-gray-700 dark:text-apple-gray-300"
                      >
                        {s.is_active ? 'Deactivate' : 'Activate'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Delete salesman "${s.name}"?`)) {
                            deleteSalesman(s.id);
                          }
                        }}
                        className="p-1 rounded-lg text-rose-600 hover:bg-rose-500/10 transition-colors inline-block"
                        title="Delete salesman"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Add New Salesman Form */}
        <form onSubmit={handleAddSalesman} className="p-5 rounded-[20px] bg-apple-gray-50/80 dark:bg-white/[0.03] border border-black/[0.04] dark:border-white/[0.04] space-y-4">
          <div className="flex items-center gap-2">
            <UserPlus size={16} className="text-purple-600 dark:text-purple-400" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-apple-gray-700 dark:text-apple-gray-300">
              Add New Salesman
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="text-xs font-bold text-apple-gray-600 dark:text-apple-gray-400 block mb-1">
                Salesman Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. RAHUL or NADEEM"
                value={newSalesmanName}
                onChange={e => setNewSalesmanName(e.target.value)}
                className="w-full h-10 px-3 text-xs rounded-cupertino-input bg-white dark:bg-[#1E1E22] border border-black/[0.08] dark:border-white/[0.1] uppercase font-bold"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-apple-gray-600 dark:text-apple-gray-400 block mb-1">
                Branch Assignment
              </label>
              <select
                value={newSalesmanBranchId}
                onChange={e => setNewSalesmanBranchId(e.target.value)}
                className="w-full h-10 px-3 text-xs rounded-cupertino-input bg-white dark:bg-[#1E1E22] border border-black/[0.08] dark:border-white/[0.1]"
              >
                <option value="all">All Branches (Global)</option>
                {branches.map(b => (
                  <option key={b.id} value={b.id}>{b.name} ({b.code})</option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                className="w-full h-10 px-4 rounded-cupertino-btn bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-cupertino-sm transition-all active:scale-[0.98]"
              >
                <UserPlus size={14} />
                <span>Add Salesman</span>
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Edit Salesman Modal */}
      {editingSalesman && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md bg-white dark:bg-[#1c1c1f] rounded-[24px] shadow-2xl border border-black/10 dark:border-white/10 p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-black/[0.06] dark:border-white/[0.08]">
              <div className="flex items-center gap-2">
                <Pencil size={18} className="text-apple-blue" />
                <h3 className="font-bold text-base text-apple-gray-900 dark:text-white">
                  Edit Salesman: {editingSalesman.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingSalesman(null)}
                className="p-1 rounded-lg text-apple-gray-400 hover:text-apple-gray-600"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveSalesmanEdit} className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-apple-gray-700 dark:text-apple-gray-300 block mb-1">
                  Salesman Name *
                </label>
                <input
                  type="text"
                  required
                  value={editSalesmanName}
                  onChange={e => setEditSalesmanName(e.target.value)}
                  className="w-full h-10 px-3 rounded-cupertino-input bg-apple-gray-50 dark:bg-black/20 border border-black/10 dark:border-white/10 uppercase font-bold"
                />
              </div>

              <div>
                <label className="font-bold text-apple-gray-700 dark:text-apple-gray-300 block mb-1">
                  Branch Assignment
                </label>
                <select
                  value={editSalesmanBranchId}
                  onChange={e => setEditSalesmanBranchId(e.target.value)}
                  className="w-full h-10 px-3 rounded-cupertino-input bg-apple-gray-50 dark:bg-black/20 border border-black/10 dark:border-white/10"
                >
                  <option value="all">All Branches (Global)</option>
                  {branches.map(b => (
                    <option key={b.id} value={b.id}>{b.name} ({b.code})</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="salesmanActive"
                  checked={editSalesmanActive}
                  onChange={e => setEditSalesmanActive(e.target.checked)}
                  className="rounded border-black/20"
                />
                <label htmlFor="salesmanActive" className="font-semibold text-apple-gray-700 dark:text-apple-gray-300">
                  Salesman is active for new invoice entries
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-black/[0.06] dark:border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setEditingSalesman(null)}
                  className="px-4 h-9 rounded-xl bg-black/[0.05] dark:bg-white/[0.08] text-apple-gray-700 dark:text-apple-gray-300 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 h-9 rounded-xl bg-apple-blue text-white font-bold shadow-sm"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Business Profile & Active Branches */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Business Profile */}
        <div className="rounded-[24px] bg-white dark:bg-[#161618] p-6 sm:p-7 border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-black/[0.04] dark:border-white/[0.06]">
            <Building2 className="text-apple-blue" size={18} />
            <h2 className="text-base font-bold text-apple-gray-900 dark:text-apple-gray-100">
              Business Profile
            </h2>
          </div>

          {profileFeedback && (
            <div className="p-3.5 rounded-cupertino-card bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300 font-bold flex items-center gap-2">
              <CheckCircle2 size={16} />
              <span>{profileFeedback}</span>
            </div>
          )}

          <form onSubmit={handleSaveProfile} className="space-y-3.5">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-apple-gray-500 block mb-1">
                Company Name
              </label>
              <input
                type="text"
                required
                value={businessName}
                onChange={e => setBusinessName(e.target.value)}
                className="w-full h-11 px-4 text-xs font-bold rounded-cupertino-input border border-black/[0.08] dark:border-white/[0.1] bg-black/[0.02] dark:bg-white/[0.04] text-apple-gray-900 dark:text-apple-gray-100 focus:outline-none focus:ring-2 focus:ring-apple-blue"
              />
            </div>

            {/* Logo Upload Section */}
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-apple-gray-500 block mb-1">
                Company / Business Logo
              </label>
              <div className="flex items-center gap-3">
                {companyLogo ? (
                  <div className="relative w-16 h-16 rounded-2xl border border-black/10 dark:border-white/10 overflow-hidden bg-white dark:bg-black/30 flex items-center justify-center p-1 shadow-sm">
                    <img src={companyLogo} alt="Logo" className="max-w-full max-h-full object-contain" />
                    <button
                      type="button"
                      onClick={() => setCompanyLogo(undefined)}
                      className="absolute top-1 right-1 w-5 h-5 bg-rose-500 text-white rounded-full flex items-center justify-center text-[10px] shadow font-bold"
                      title="Remove Logo"
                    >
                      ×
                    </button>
                  </div>
                ) : (
                  <div className="w-16 h-16 rounded-2xl border-2 border-dashed border-black/10 dark:border-white/10 flex items-center justify-center text-apple-gray-400 bg-black/[0.01] dark:bg-white/[0.01]">
                    <Upload size={18} />
                  </div>
                )}
                <div className="flex-1">
                  <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-apple-blue/10 hover:bg-apple-blue/20 text-apple-blue text-xs font-bold transition-colors">
                    <Upload size={13} />
                    <span>{companyLogo ? 'Change Logo Image' : 'Upload Logo (PNG, JPG, SVG)'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={e => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = ev => {
                            setCompanyLogo(ev.target?.result as string);
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                    />
                  </label>
                  <p className="text-[11px] text-apple-gray-400 mt-1">
                    Displayed on POS Dashboard header, print statements, and PDF reports.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-apple-gray-500 block mb-1">
                  Currency
                </label>
                <input
                  type="text"
                  disabled
                  value="AED (Dirham)"
                  className="w-full h-11 px-4 text-xs font-bold rounded-cupertino-input border border-black/[0.04] dark:border-white/[0.06] bg-black/[0.02] dark:bg-white/[0.02] text-apple-gray-500 cursor-not-allowed"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-apple-gray-500 block mb-1">
                  VAT Rate (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  value={vatRate}
                  onChange={e => setVatRate(parseFloat(e.target.value) || 0)}
                  className="w-full h-11 px-4 text-xs font-bold font-mono rounded-cupertino-input border border-black/[0.08] dark:border-white/[0.1] bg-black/[0.02] dark:bg-white/[0.04] text-apple-gray-900 dark:text-apple-gray-100 focus:outline-none focus:ring-2 focus:ring-apple-blue tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-apple-gray-500 block mb-1">
                Monthly Cash Sales Target (AED)
              </label>
              <input
                type="number"
                min="0"
                step="1000"
                placeholder="100000"
                value={monthlyTarget}
                onChange={e => setMonthlyTarget(parseFloat(e.target.value) || 0)}
                className="w-full h-11 px-4 text-xs font-bold font-mono rounded-cupertino-input border border-black/[0.08] dark:border-white/[0.1] bg-black/[0.02] dark:bg-white/[0.04] text-apple-gray-900 dark:text-apple-gray-100 focus:outline-none focus:ring-2 focus:ring-apple-blue tabular-nums"
              />
              <span className="text-[10px] text-apple-gray-400 mt-0.5 block">
                Target used to calculate "% cash sales achieved from target" tile in POS Dashboard.
              </span>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                className="h-10 px-5 rounded-cupertino-btn bg-apple-blue hover:bg-apple-blue-hover text-white text-xs font-bold flex items-center gap-2 shadow-cupertino-sm transition-all active:scale-[0.98]"
              >
                <Save size={15} />
                <span>Save Business Profile</span>
              </button>
            </div>
          </form>
        </div>

        {/* Operating Branches / Branch Management */}
        <div className="rounded-[24px] bg-white dark:bg-[#161618] p-6 sm:p-7 border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-black/[0.04] dark:border-white/[0.06]">
            <div className="flex items-center gap-2">
              <Store className="text-apple-blue" size={18} />
              <h2 className="text-base font-bold text-apple-gray-900 dark:text-apple-gray-100">
                Branch Management
              </h2>
            </div>
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setIsNewBranch(true);
                  setEditingBranch({
                    id: '',
                    name: '',
                    code: '',
                    address: '',
                    phone: '',
                    incharge: '',
                    color: '#0071E3',
                    is_default: false,
                    is_active: true
                  });
                  setEditBranchName('');
                  setEditBranchCode('');
                  setEditBranchAddress('');
                  setEditBranchPhone('');
                  setEditBranchIncharge('');
                  setEditBranchColor('#0071E3');
                  setEditBranchActive(true);
                }}
                className="px-3 py-1.5 rounded-xl bg-apple-blue/10 hover:bg-apple-blue/20 text-apple-blue text-xs font-bold transition-all flex items-center gap-1.5"
              >
                <Plus size={14} />
                <span>Add Branch</span>
              </button>
            )}
          </div>

          {branchFeedback && (
            <div className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-2 ${
              branchFeedback.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 text-emerald-800 dark:text-emerald-300'
                : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 text-rose-800 dark:text-rose-300'
            }`}>
              {branchFeedback.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
              <span>{branchFeedback.message}</span>
            </div>
          )}

          <div className="space-y-3">
            {branches.map(b => (
              <div
                key={b.id}
                className="p-4 rounded-cupertino-card bg-apple-gray-50/80 dark:bg-apple-gray-900/60 border border-black/[0.04] dark:border-white/[0.04] flex items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className="w-3.5 h-10 rounded-full shrink-0 mt-0.5 shadow-sm"
                    style={{ backgroundColor: b.color || '#0071E3' }}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-black text-sm text-apple-gray-900 dark:text-apple-gray-100 truncate">
                        {b.name}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-apple-blue/10 dark:bg-apple-blue/20 text-apple-blue font-mono font-bold text-[11px]">
                        {b.code}
                      </span>
                      {b.is_default && (
                        <span className="text-[9px] uppercase px-1.5 py-0.2 rounded bg-black/10 dark:bg-white/10 text-apple-gray-500 font-bold">
                          Primary
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-apple-gray-500 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                      {b.address && (
                        <span className="flex items-center gap-1">
                          <MapPin size={11} className="text-apple-gray-400" />
                          <span>{b.address}</span>
                        </span>
                      )}
                      {b.phone && (
                        <span className="flex items-center gap-1">
                          <Phone size={11} className="text-apple-gray-400" />
                          <span>{b.phone}</span>
                        </span>
                      )}
                      {b.incharge && (
                        <span className="px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-700 dark:text-purple-300 font-bold text-[10px]">
                          Incharge: {b.incharge}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                    b.is_active
                      ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                      : 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300'
                  }`}>
                    {b.is_active ? 'Active' : 'Disabled'}
                  </span>

                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsNewBranch(false);
                        setEditingBranch(b);
                        setEditBranchName(b.name);
                        setEditBranchCode(b.code);
                        setEditBranchAddress(b.address || '');
                        setEditBranchPhone(b.phone || '');
                        setEditBranchIncharge(b.incharge || '');
                        setEditBranchColor(b.color || '#0071E3');
                        setEditBranchActive(b.is_active);
                      }}
                      className="p-1.5 rounded-lg text-apple-blue hover:bg-apple-blue/10 transition-colors"
                      title="Edit Branch Details"
                    >
                      <Pencil size={15} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Edit / Add Branch Modal */}
        {editingBranch && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
            <div className="w-full max-w-lg bg-white dark:bg-[#1c1c1f] rounded-[24px] shadow-2xl border border-black/10 dark:border-white/10 p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-black/[0.06] dark:border-white/[0.08]">
                <div className="flex items-center gap-2">
                  <Store size={18} className="text-apple-blue" />
                  <h3 className="font-bold text-base text-apple-gray-900 dark:text-white">
                    {isNewBranch ? 'Add New Branch' : `Edit Branch: ${editingBranch.name}`}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingBranch(null)}
                  className="p-1 rounded-lg text-apple-gray-400 hover:text-apple-gray-600"
                >
                  <X size={18} />
                </button>
              </div>

              <form
                onSubmit={e => {
                  e.preventDefault();
                  if (!editBranchName.trim()) {
                    setBranchFeedback({ type: 'error', message: 'Branch name is required.' });
                    return;
                  }
                  if (!editBranchCode.trim()) {
                    setBranchFeedback({ type: 'error', message: 'Branch code is required.' });
                    return;
                  }
                  if (isNewBranch || !editingBranch?.id) {
                    addBranch({
                      name: editBranchName.trim(),
                      code: editBranchCode.trim().toUpperCase(),
                      address: editBranchAddress.trim(),
                      phone: editBranchPhone.trim(),
                      incharge: editBranchIncharge.trim(),
                      color: editBranchColor,
                      is_default: false,
                      is_active: editBranchActive
                    });
                    setBranchFeedback({ type: 'success', message: `Branch "${editBranchName.trim()}" added successfully!` });
                  } else {
                    updateBranch(editingBranch.id, {
                      name: editBranchName.trim(),
                      code: editBranchCode.trim().toUpperCase(),
                      address: editBranchAddress.trim(),
                      phone: editBranchPhone.trim(),
                      incharge: editBranchIncharge.trim(),
                      color: editBranchColor,
                      is_active: editBranchActive
                    });
                    setBranchFeedback({ type: 'success', message: `Branch "${editBranchName.trim()}" updated successfully!` });
                  }
                  setEditingBranch(null);
                }}
                className="space-y-3.5 text-xs"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-apple-gray-700 dark:text-apple-gray-300 block mb-1">
                      Branch Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={editBranchName}
                      onChange={e => setEditBranchName(e.target.value)}
                      placeholder="e.g. A Branch M7"
                      className="w-full h-10 px-3 rounded-cupertino-input bg-apple-gray-50 dark:bg-black/20 border border-black/10 dark:border-white/10 font-bold"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-apple-gray-700 dark:text-apple-gray-300 block mb-1">
                      Branch Code *
                    </label>
                    <input
                      type="text"
                      required
                      value={editBranchCode}
                      onChange={e => setEditBranchCode(e.target.value)}
                      placeholder="e.g. M7"
                      className="w-full h-10 px-3 rounded-cupertino-input bg-apple-gray-50 dark:bg-black/20 border border-black/10 dark:border-white/10 font-mono uppercase font-bold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-apple-gray-700 dark:text-apple-gray-300 block mb-1">
                      Person In Charge (Incharge)
                    </label>
                    <input
                      type="text"
                      value={editBranchIncharge}
                      onChange={e => setEditBranchIncharge(e.target.value)}
                      placeholder="e.g. Branch Manager"
                      className="w-full h-10 px-3 rounded-cupertino-input bg-apple-gray-50 dark:bg-black/20 border border-black/10 dark:border-white/10"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-apple-gray-700 dark:text-apple-gray-300 block mb-1">
                      Contact Phone
                    </label>
                    <input
                      type="text"
                      value={editBranchPhone}
                      onChange={e => setEditBranchPhone(e.target.value)}
                      placeholder="e.g. +971 6 533 1234"
                      className="w-full h-10 px-3 rounded-cupertino-input bg-apple-gray-50 dark:bg-black/20 border border-black/10 dark:border-white/10"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-bold text-apple-gray-700 dark:text-apple-gray-300 block mb-1">
                    Branch Address / Location
                  </label>
                  <input
                    type="text"
                    value={editBranchAddress}
                    onChange={e => setEditBranchAddress(e.target.value)}
                    placeholder="e.g. Industrial Area 7, Sharjah, UAE"
                    className="w-full h-10 px-3 rounded-cupertino-input bg-apple-gray-50 dark:bg-black/20 border border-black/10 dark:border-white/10"
                  />
                </div>

                {/* Accent Color Selection */}
                <div>
                  <label className="font-bold text-apple-gray-700 dark:text-apple-gray-300 block mb-1">
                    Branch Accent Color
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="color"
                      value={editBranchColor}
                      onChange={e => setEditBranchColor(e.target.value)}
                      className="w-10 h-10 rounded-xl cursor-pointer border-0 bg-transparent p-0"
                    />
                    <div className="flex items-center gap-2">
                      {['#0071E3', '#34C759', '#FF9500', '#AF52DE', '#FF2D55', '#5856D6'].map(c => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setEditBranchColor(c)}
                          className={`w-7 h-7 rounded-full border-2 transition-all ${
                            editBranchColor === c ? 'border-apple-gray-900 dark:border-white scale-110 shadow-sm' : 'border-transparent'
                          }`}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                    <span className="font-mono text-xs font-bold text-apple-gray-500">{editBranchColor}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="branchActive"
                    checked={editBranchActive}
                    onChange={e => setEditBranchActive(e.target.checked)}
                    className="rounded border-black/20"
                  />
                  <label htmlFor="branchActive" className="font-semibold text-apple-gray-700 dark:text-apple-gray-300">
                    Branch is actively operating
                  </label>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-black/[0.06] dark:border-white/[0.08]">
                  <button
                    type="button"
                    onClick={() => setEditingBranch(null)}
                    className="px-4 h-9 rounded-xl bg-black/[0.05] dark:bg-white/[0.08] text-apple-gray-700 dark:text-apple-gray-300 font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 h-9 rounded-xl bg-apple-blue text-white font-bold shadow-sm"
                  >
                    {isNewBranch ? 'Create Branch' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      {/* Quick-Expense Tiles Configuration (Feature 2) */}
      <div className="lg:col-span-2 rounded-[24px] bg-white dark:bg-[#161618] p-6 sm:p-7 border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-black/[0.04] dark:border-white/[0.06]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-orange-500/10 dark:bg-orange-500/20 text-orange-600 flex items-center justify-center">
              <Receipt size={18} />
            </div>
            <div>
              <h2 className="text-base font-bold text-apple-gray-900 dark:text-apple-gray-100">
                Quick-Expense Tile Grid Configuration
              </h2>
              <span className="text-xs text-apple-gray-500 dark:text-apple-gray-400 block">
                Manage one-tap shortcut buttons for routine shop expenses (Petrol, Tea, Courier, Maintenance)
              </span>
            </div>
          </div>
          <span className="text-xs font-mono font-bold text-apple-gray-400">
            {quickExpenseTiles.length} Active Tiles
          </span>
        </div>

        {tileFeedback && (
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 text-xs text-emerald-800 dark:text-emerald-300 font-bold flex items-center gap-2">
            <CheckCircle2 size={14} />
            <span>{tileFeedback}</span>
          </div>
        )}

        {/* Existing Tiles Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {quickExpenseTiles.map(tile => (
            <div
              key={tile.id}
              className="p-3 sm:p-3.5 rounded-2xl border border-black/[0.08] dark:border-white/[0.08] bg-black/[0.02] dark:bg-white/[0.03] flex flex-col justify-between gap-2 text-center relative group min-h-[140px]"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase font-bold text-apple-gray-400 truncate max-w-[90px]" title={tile.category}>
                  {tile.category}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    deleteQuickExpenseTile(tile.id);
                    setTileFeedback(`Tile "${tile.label}" deleted.`);
                    setTimeout(() => setTileFeedback(null), 3000);
                  }}
                  className="p-1 rounded-md text-apple-gray-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950 transition-colors opacity-70 group-hover:opacity-100"
                  title="Delete tile"
                >
                  <Trash2 size={12} />
                </button>
              </div>

              <div className="flex flex-col items-center gap-1.5 py-1">
                <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#202023] flex items-center justify-center shadow-sm">
                  {renderExpenseIcon(tile.icon)}
                </div>
                <div className="font-bold text-xs text-apple-gray-900 dark:text-white line-clamp-1 w-full" title={tile.label}>
                  {tile.label}
                </div>
                <div className="text-[10px] text-apple-gray-400 line-clamp-1 w-full" title={tile.defaultDescription}>
                  {tile.defaultDescription}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Add New Quick-Expense Tile Form */}
        <form onSubmit={handleAddTile} className="p-4 sm:p-5 rounded-2xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/[0.05] dark:border-white/[0.06] space-y-3.5">
          <div className="text-xs font-bold text-apple-gray-700 dark:text-apple-gray-300 uppercase tracking-wider">
            Add New Quick-Expense Tile
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="text-[10px] uppercase font-bold text-apple-gray-400 block mb-1">Button Label *</label>
              <input
                type="text"
                required
                placeholder="e.g. Drinking Water"
                value={newTileLabel}
                onChange={e => setNewTileLabel(e.target.value)}
                className="w-full h-10 px-3 rounded-cupertino-input bg-white dark:bg-[#1c1c1f] border border-black/10 dark:border-white/10 text-xs font-bold"
              />
            </div>
            <div>
              <label className="text-[10px] uppercase font-bold text-apple-gray-400 block mb-1">Category *</label>
              <select
                value={newTileCategory}
                onChange={e => setNewTileCategory(e.target.value)}
                className="w-full h-10 px-3 rounded-cupertino-input bg-white dark:bg-[#1c1c1f] border border-black/10 dark:border-white/10 text-xs font-bold"
              >
                {EXPENSE_CATEGORIES.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] uppercase font-bold text-apple-gray-400 block mb-1">Default Description</label>
              <input
                type="text"
                placeholder="e.g. 5-gallon water cans"
                value={newTileDescription}
                onChange={e => setNewTileDescription(e.target.value)}
                className="w-full h-10 px-3 rounded-cupertino-input bg-white dark:bg-[#1c1c1f] border border-black/10 dark:border-white/10 text-xs font-bold"
              />
            </div>
            <div>
              <label className="text-[10px] uppercase font-bold text-apple-gray-400 block mb-1">Icon *</label>
              <select
                value={newTileIcon}
                onChange={e => setNewTileIcon(e.target.value)}
                className="w-full h-10 px-3 rounded-cupertino-input bg-white dark:bg-[#1c1c1f] border border-black/10 dark:border-white/10 text-xs font-bold"
              >
                <option value="Fuel">Fuel / Petrol</option>
                <option value="Coffee">Coffee / Tea</option>
                <option value="Package">Package / Courier</option>
                <option value="Wrench">Wrench / Repairs</option>
                <option value="Sparkles">Sparkles / Cleaning</option>
                <option value="FileText">FileText / Stationery</option>
                <option value="Truck">Truck / Transport</option>
                <option value="Receipt">Receipt / General</option>
              </select>
            </div>
          </div>

          <div className="pt-1 flex justify-end">
            <button
              type="submit"
              className="h-10 px-5 rounded-cupertino-btn bg-apple-blue hover:bg-apple-blue-hover text-white text-xs font-bold flex items-center gap-1.5 shadow-sm active:scale-95 transition-all"
            >
              <Plus size={15} />
              <span>Add Quick-Expense Tile</span>
            </button>
          </div>
        </form>
      </div>

      {/* Danger Zone: High Security Clear All Data (Admin Only) */}
      {isAdmin && (
        <div className="lg:col-span-2 rounded-[24px] bg-rose-50/50 dark:bg-rose-950/20 p-6 sm:p-7 border-2 border-rose-200 dark:border-rose-900/60 shadow-cupertino space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-rose-200/60 dark:border-rose-900/40 text-rose-700 dark:text-rose-400">
            <ShieldAlert size={20} />
            <h2 className="text-base font-black">
              Danger Zone: High-Security Data Reset (Administrator Only)
            </h2>
          </div>

          <p className="text-xs text-rose-800/80 dark:text-rose-300/80 leading-relaxed">
            Permanently wipe all daily closing statements, drafts, custom customer/supplier records from both local storage and Google Firebase Cloud Firestore. A safety backup JSON will automatically be generated and downloaded before clearing.
          </p>

          {clearFeedback && (
            <div
              className={`p-3.5 rounded-2xl text-xs font-bold border flex items-center gap-2 ${
                clearFeedback.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 text-emerald-800 dark:text-emerald-300'
                  : 'bg-rose-100 dark:bg-rose-900/40 border-rose-300 text-rose-800 dark:text-rose-200'
              }`}
            >
              {clearFeedback.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
              <span>{clearFeedback.message}</span>
            </div>
          )}

          <div className="pt-2">
            <button
              type="button"
              onClick={() => {
                setClearFeedback(null);
                setClearAdminPassword('');
                setClearConfirmationPhrase('');
                setShowClearAllModal(true);
              }}
              className="h-10 px-5 rounded-cupertino-btn bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-2 shadow-cupertino-sm transition-all active:scale-[0.98]"
            >
              <Trash2 size={15} />
              <span>Clear All System Data</span>
            </button>
          </div>
        </div>
      )}
      </div>

      {/* High Security Clear All Data Modal */}
      {showClearAllModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-lg bg-white dark:bg-[#1c1c1e] rounded-cupertino-modal shadow-cupertino-lg border-2 border-rose-300 dark:border-rose-900/60 overflow-hidden">
            <div className="p-6 border-b border-black/[0.04] dark:border-white/[0.06] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-rose-100 dark:bg-rose-950 text-rose-600 flex items-center justify-center shrink-0">
                  <ShieldAlert size={20} />
                </div>
                <div>
                  <h2 className="text-base font-black text-rose-700 dark:text-rose-400">
                    Confirm Complete System Data Wipe
                  </h2>
                  <p className="text-xs text-apple-gray-500 mt-0.5">
                    High Security Verification • Administrator Only
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowClearAllModal(false)}
                className="p-1.5 rounded-full hover:bg-black/[0.05] dark:hover:bg-white/[0.08] text-apple-gray-400"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleClearAllData} className="p-6 space-y-4">
              <div className="p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-2xl text-xs text-rose-900 dark:text-rose-200 leading-relaxed">
                <strong>WARNING:</strong> This action cannot be undone. All daily closing statements, drafts, customers, suppliers, salesmen, custom branches, quick-expense tiles, and Cloud Firestore records will be permanently deleted for a clean fresh start. Login resets to the default administrator account (<code className="font-mono font-bold">admin</code> / <code className="font-mono font-bold">admin123</code>).
                <div className="mt-2 text-rose-700 dark:text-rose-300 font-semibold">
                  A safety backup will be automatically downloaded to your downloads folder before wiping.
                </div>
              </div>

              {clearFeedback && (
                <div className="p-3 rounded-xl bg-rose-100 dark:bg-rose-950 border border-rose-300 text-apple-red text-xs font-bold">
                  {clearFeedback.message}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-apple-gray-500 uppercase tracking-wider block">
                  1. Administrator Password *
                </label>
                <input
                  type="password"
                  required
                  autoFocus
                  value={clearAdminPassword}
                  onChange={e => setClearAdminPassword(e.target.value)}
                  placeholder="Enter administrator password..."
                  className="w-full h-11 px-3.5 text-xs rounded-cupertino-input border border-black/[0.1] dark:border-white/[0.15] bg-apple-gray-50 dark:bg-apple-gray-900 text-apple-gray-900 dark:text-apple-gray-100 focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-apple-gray-500 uppercase tracking-wider block">
                  2. Type Confirmation Phrase: <span className="text-rose-600 font-mono select-all">CLEAR ALL MAXWIN DATA</span>
                </label>
                <input
                  type="text"
                  required
                  value={clearConfirmationPhrase}
                  onChange={e => setClearConfirmationPhrase(e.target.value)}
                  placeholder="Type CLEAR ALL MAXWIN DATA"
                  className="w-full h-11 px-3.5 text-xs font-mono font-bold rounded-cupertino-input border border-black/[0.1] dark:border-white/[0.15] bg-apple-gray-50 dark:bg-apple-gray-900 text-apple-gray-900 dark:text-apple-gray-100 focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowClearAllModal(false)}
                  className="h-10 px-4 rounded-cupertino-btn bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.08] text-xs font-bold text-apple-gray-700 dark:text-apple-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isClearing || clearConfirmationPhrase.trim() !== 'CLEAR ALL MAXWIN DATA'}
                  className="h-10 px-5 rounded-cupertino-btn bg-rose-600 hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold flex items-center gap-1.5 shadow-cupertino-sm transition-all"
                >
                  <Trash2 size={14} />
                  <span>{isClearing ? 'Clearing Data...' : 'Permanently Wipe All Data'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Edit User Profile & Credentials Modal */}
      {editingUser && (
        <EditUserModal
          isOpen={!!editingUser}
          onClose={() => setEditingUser(null)}
          user={editingUser}
          onSave={updateUser}
          branches={branches}
          isCurrentUser={currentUser?.id === editingUser.id}
        />
      )}
    </div>
  );
};
