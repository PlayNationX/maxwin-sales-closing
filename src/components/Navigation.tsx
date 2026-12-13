import React from 'react';
import {
  LayoutDashboard,
  FileText,
  Coins,
  UsersRound,
  TableProperties,
  History,
  FileBarChart2,
  FileSpreadsheet,
  Settings,
  DatabaseBackup,
  Grid,
  ShieldCheck
} from 'lucide-react';

export type PageId =
  | 'dashboard'
  | 'daily-closing'
  | 'pending-customers'
  | 'cash-count'
  | 'statement-tables'
  | 'closing-history'
  | 'reports'
  | 'export'
  | 'settings'
  | 'backup-restore';

interface NavigationProps {
  currentPage: PageId;
  onSelectPage: (page: PageId) => void;
  onOpenMobileMore?: () => void;
}

export const NAV_ITEMS = [
  { id: 'dashboard' as PageId, label: 'POS Dashboard', icon: LayoutDashboard, badge: 'POS' },
  { id: 'daily-closing' as PageId, label: 'Daily Closing', icon: FileText, badge: 'Main' },
  { id: 'cash-count' as PageId, label: 'Cash Drawer', icon: Coins, badge: 'Physical' },
  { id: 'pending-customers' as PageId, label: 'Pending Customers', icon: UsersRound, badge: null },
  { id: 'statement-tables' as PageId, label: 'Statement Tables', icon: TableProperties, badge: null },
  { id: 'closing-history' as PageId, label: 'History', icon: History, badge: null },
  { id: 'reports' as PageId, label: 'Reports', icon: FileBarChart2, badge: null },
  { id: 'export' as PageId, label: 'Print Center', icon: FileSpreadsheet, badge: null },
  { id: 'settings' as PageId, label: 'Settings', icon: Settings, badge: null },
  { id: 'backup-restore' as PageId, label: 'Backup & Restore', icon: DatabaseBackup, badge: null }
];

export const DesktopSidebar: React.FC<NavigationProps> = ({ currentPage, onSelectPage }) => {
  return (
    <aside className="w-[240px] bg-white/70 dark:bg-[#161618]/70 backdrop-blur-[24px] border-r border-black/[0.06] dark:border-white/[0.08] p-3 hidden md:flex flex-col gap-1 shrink-0 min-h-[calc(100vh-4rem)]">
      {/* Sidebar Header */}
      <div className="px-3 pt-2 pb-3 mb-1 border-b border-black/[0.04] dark:border-white/[0.06]">
        <div className="text-[10px] font-extrabold tracking-wider text-apple-gray-400 uppercase">
          Financial Workspace
        </div>
        <div className="text-xs font-bold text-apple-gray-900 dark:text-apple-gray-100">
          MAXWIN Terminal
        </div>
      </div>

      {/* Prominent POS Dashboard Return Card */}
      <button
        type="button"
        onClick={() => onSelectPage('dashboard')}
        className={`w-full my-1 px-3 py-2.5 rounded-xl flex items-center justify-between text-xs font-black transition-all shadow-sm active:scale-95 border ${
          currentPage === 'dashboard'
            ? 'bg-apple-blue text-white border-apple-blue ring-2 ring-apple-blue/30 shadow-cupertino'
            : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white border-blue-400/30 shadow-sm'
        }`}
        title="Open Fullscreen POS Dashboard"
      >
        <div className="flex items-center gap-2">
          <LayoutDashboard size={16} />
          <span>POS DASHBOARD</span>
        </div>
        <span className="text-[9px] px-1.5 py-0.5 rounded bg-white/20 uppercase tracking-widest font-black">
          ⊞ POS
        </span>
      </button>

      {/* Main Operations */}
      <div className="px-3 pt-2 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-apple-gray-400">
        Cash Operations
      </div>
      {NAV_ITEMS.slice(0, 3).map(item => {
        const Icon = item.icon;
        const isActive = currentPage === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectPage(item.id)}
            className={`flex items-center justify-between px-3 py-2 rounded-[12px] text-xs font-semibold transition-all select-none ${
              isActive
                ? 'bg-apple-blue text-white shadow-cupertino-sm font-bold'
                : 'text-apple-gray-700 dark:text-apple-gray-300 hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Icon size={16} className={isActive ? 'text-white' : 'text-apple-gray-400'} />
              <span>{item.label}</span>
            </div>
            {item.badge && (
              <span
                className={`text-[9px] px-1.5 py-0.2 rounded-full font-bold ${
                  isActive ? 'bg-white/20 text-white' : 'bg-black/[0.04] dark:bg-white/[0.06] text-apple-gray-400'
                }`}
              >
                {item.badge}
              </span>
            )}
          </button>
        );
      })}

      {/* Itemized & Balances */}
      <div className="px-3 pt-4 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-apple-gray-400">
        Invoices & Tables
      </div>
      {NAV_ITEMS.slice(3, 5).map(item => {
        const Icon = item.icon;
        const isActive = currentPage === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectPage(item.id)}
            className={`flex items-center justify-between px-3 py-2 rounded-[12px] text-xs font-semibold transition-all select-none ${
              isActive
                ? 'bg-apple-blue text-white shadow-cupertino-sm font-bold'
                : 'text-apple-gray-700 dark:text-apple-gray-300 hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Icon size={16} className={isActive ? 'text-white' : 'text-apple-gray-400'} />
              <span>{item.label}</span>
            </div>
          </button>
        );
      })}

      {/* Reports & History */}
      <div className="px-3 pt-4 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-apple-gray-400">
        Audit & Reports
      </div>
      {NAV_ITEMS.slice(5, 8).map(item => {
        const Icon = item.icon;
        const isActive = currentPage === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectPage(item.id)}
            className={`flex items-center justify-between px-3 py-2 rounded-[12px] text-xs font-semibold transition-all select-none ${
              isActive
                ? 'bg-apple-blue text-white shadow-cupertino-sm font-bold'
                : 'text-apple-gray-700 dark:text-apple-gray-300 hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Icon size={16} className={isActive ? 'text-white' : 'text-apple-gray-400'} />
              <span>{item.label}</span>
            </div>
          </button>
        );
      })}

      {/* System & Settings */}
      <div className="px-3 pt-4 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-apple-gray-400">
        Preferences
      </div>
      {NAV_ITEMS.slice(8).map(item => {
        const Icon = item.icon;
        const isActive = currentPage === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectPage(item.id)}
            className={`flex items-center justify-between px-3 py-2 rounded-[12px] text-xs font-semibold transition-all select-none ${
              isActive
                ? 'bg-apple-blue text-white shadow-cupertino-sm font-bold'
                : 'text-apple-gray-700 dark:text-apple-gray-300 hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Icon size={16} className={isActive ? 'text-white' : 'text-apple-gray-400'} />
              <span>{item.label}</span>
            </div>
          </button>
        );
      })}

      {/* Bottom Subtle Badge */}
      <div className="mt-auto p-3 rounded-[16px] bg-black/[0.02] dark:bg-white/[0.03] border border-black/[0.04] dark:border-white/[0.06] text-[11px] space-y-1">
        <div className="font-bold text-apple-gray-800 dark:text-apple-gray-200 flex items-center gap-1.5">
          <ShieldCheck size={13} className="text-emerald-500" />
          <span>Secured Terminal</span>
        </div>
        <div className="text-[10px] text-apple-gray-400">
          Maxwin Auto Spare Parts • UAE
        </div>
      </div>
    </aside>
  );
};

export const MobileBottomNav: React.FC<NavigationProps> = ({
  currentPage,
  onSelectPage,
  onOpenMobileMore
}) => {
  const isMoreActive = [
    'pending-customers',
    'statement-tables',
    'closing-history',
    'reports',
    'export',
    'settings',
    'backup-restore'
  ].includes(currentPage);

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/85 dark:bg-[#161618]/85 backdrop-blur-[24px] border-t border-black/[0.06] dark:border-white/[0.08] md:hidden flex justify-around items-center h-16 px-2 safe-area-bottom">
      {/* 1. Overview */}
      <button
        type="button"
        onClick={() => onSelectPage('dashboard')}
        className={`flex flex-col items-center justify-center flex-1 py-1 transition-all ${
          currentPage === 'dashboard'
            ? 'text-apple-blue font-bold scale-[1.05]'
            : 'text-apple-gray-500 dark:text-apple-gray-400'
        }`}
      >
        <LayoutDashboard size={20} />
        <span className="text-[10px] mt-0.5">Overview</span>
      </button>

      {/* 2. Closing */}
      <button
        type="button"
        onClick={() => onSelectPage('daily-closing')}
        className={`flex flex-col items-center justify-center flex-1 py-1 transition-all ${
          currentPage === 'daily-closing'
            ? 'text-apple-blue font-bold scale-[1.05]'
            : 'text-apple-gray-500 dark:text-apple-gray-400'
        }`}
      >
        <FileText size={20} />
        <span className="text-[10px] mt-0.5">Closing</span>
      </button>

      {/* 3. Cash Drawer */}
      <button
        type="button"
        onClick={() => onSelectPage('cash-count')}
        className={`flex flex-col items-center justify-center flex-1 py-1 transition-all ${
          currentPage === 'cash-count'
            ? 'text-apple-blue font-bold scale-[1.05]'
            : 'text-apple-gray-500 dark:text-apple-gray-400'
        }`}
      >
        <Coins size={20} />
        <span className="text-[10px] mt-0.5">Cash</span>
      </button>

      {/* 4. More */}
      <button
        type="button"
        onClick={onOpenMobileMore}
        className={`flex flex-col items-center justify-center flex-1 py-1 transition-all ${
          isMoreActive
            ? 'text-apple-blue font-bold scale-[1.05]'
            : 'text-apple-gray-500 dark:text-apple-gray-400'
        }`}
      >
        <Grid size={20} />
        <span className="text-[10px] mt-0.5">More</span>
      </button>
    </nav>
  );
};
