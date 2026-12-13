import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { BranchSelector } from './cupertino/BranchSelector';
import { EditUserModal } from './EditUserModal';
import {
  Calendar,
  Moon,
  Sun,
  Lock,
  SidebarClose,
  SidebarOpen,
  LogOut,
  Cloud,
  Sparkles,
  Grid,
  Search,
  Pencil
} from 'lucide-react';
import { getTodayUAEDateString, getYesterdayUAEDateString } from '../utils/date';

interface NavbarProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onOpenSettings?: () => void;
  onLock?: () => void;
  isInspectorOpen?: boolean;
  onToggleInspector?: () => void;
  onNavigateToPOS?: () => void;
  onOpenSpotlight?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  darkMode,
  onToggleDarkMode,
  onOpenSettings,
  onLock,
  isInspectorOpen,
  onToggleInspector,
  onNavigateToPOS,
  onOpenSpotlight
}) => {
  const {
    currentDate,
    setCurrentDate,
    lastSaved,
    settings,
    currentUser,
    updateUser,
    branches,
    logout,
    isCloudActive,
    handleStartClosingClick
  } = useApp();

  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);

  const today = getTodayUAEDateString();
  const yesterday = getYesterdayUAEDateString();
  const logoUrl = settings.company_logo || settings.business.logo;

  return (
    <header className="sticky top-0 z-40 bg-white/80 dark:bg-[#161618]/80 backdrop-blur-[24px] border-b border-black/[0.06] dark:border-white/[0.08] transition-colors">
      <div className="max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3">
          {/* Brand Logo & Title */}
          <div
            className="flex items-center gap-3 min-w-0 cursor-pointer group"
            onClick={onNavigateToPOS}
            title="Switch to POS Dashboard"
          >
            {logoUrl ? (
              <img
                src={logoUrl}
                alt="Logo"
                className="w-9 h-9 rounded-[12px] object-contain bg-white dark:bg-black/30 border border-black/10 dark:border-white/10 p-0.5 shadow-cupertino-sm shrink-0 group-hover:scale-105 transition-transform"
              />
            ) : (
              <div className="w-9 h-9 rounded-[12px] bg-apple-blue flex items-center justify-center text-white shadow-cupertino-sm font-black text-sm shrink-0 group-hover:scale-105 transition-transform">
                M
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-sm sm:text-base tracking-tight text-apple-gray-900 dark:text-apple-gray-100 truncate group-hover:text-apple-blue transition-colors">
                  SALES CLOSING PRO
                </span>
                <span className="hidden sm:inline-block text-[9px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-apple-blue/10 dark:bg-apple-blue/20 text-apple-blue">
                  CUPERTINO
                </span>
              </div>
              <div className="text-[11px] font-semibold text-apple-gray-500 tracking-tight truncate hidden xs:block">
                {settings.business.name} • UAE
              </div>
            </div>
          </div>

          {/* Center: Branch Selector & Quick Date Navigator */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Branch Selector */}
            <BranchSelector />

            {/* Quick Date Switcher */}
            <div className="hidden md:flex items-center bg-black/[0.04] dark:bg-white/[0.06] p-1 rounded-full border border-black/[0.04] dark:border-white/[0.06] text-xs font-semibold">
              <button
                type="button"
                onClick={() => setCurrentDate(today)}
                className={`px-3 py-1 rounded-full transition-all ${
                  currentDate === today
                    ? 'bg-white dark:bg-[#252528] text-apple-blue shadow-cupertino-sm font-bold'
                    : 'text-apple-gray-600 dark:text-apple-gray-400 hover:text-apple-gray-900 dark:hover:text-apple-gray-100'
                }`}
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setCurrentDate(yesterday)}
                className={`px-3 py-1 rounded-full transition-all ${
                  currentDate === yesterday
                    ? 'bg-white dark:bg-[#252528] text-apple-blue shadow-cupertino-sm font-bold'
                    : 'text-apple-gray-600 dark:text-apple-gray-400 hover:text-apple-gray-900 dark:hover:text-apple-gray-100'
                }`}
              >
                Yesterday
              </button>
              <div className="flex items-center px-2 gap-1 text-apple-gray-400 border-l border-black/[0.08] dark:border-white/[0.08] ml-1">
                <Calendar size={13} />
                <input
                  type="date"
                  value={currentDate}
                  max={getTodayUAEDateString()}
                  onChange={e => e.target.value && setCurrentDate(e.target.value)}
                  className="bg-transparent text-xs font-semibold text-apple-gray-800 dark:text-apple-gray-200 focus:outline-none cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Right Controls: POS Dashboard button, Auto-save, Cloud status, User profile, Theme */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Universal Spotlight Search Button (Ctrl + K) */}
            {onOpenSpotlight && (
              <button
                type="button"
                onClick={onOpenSpotlight}
                className="h-9 px-2.5 sm:px-3 rounded-cupertino-btn bg-black/[0.04] dark:bg-white/[0.06] hover:bg-black/[0.08] dark:hover:bg-white/[0.12] text-apple-gray-700 dark:text-apple-gray-300 text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm shrink-0"
                title="Universal Spotlight Search (Ctrl + K / Cmd + K)"
              >
                <Search size={14} className="text-apple-blue shrink-0" />
                <span className="hidden md:inline text-apple-gray-600 dark:text-apple-gray-400">Search</span>
                <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[9px] font-mono rounded bg-black/5 dark:bg-white/10 text-apple-gray-400 border border-black/5 dark:border-white/10">
                  Ctrl+K
                </kbd>
              </button>
            )}

            {/* Big POS Dashboard / Terminal Switcher Shortcut as requested */}
            {onNavigateToPOS && (
              <button
                type="button"
                onClick={onNavigateToPOS}
                className="h-10 px-3.5 sm:px-4 rounded-xl bg-gradient-to-r from-apple-blue to-indigo-600 hover:from-apple-blue-hover hover:to-indigo-700 text-white text-xs font-black flex items-center gap-2 shadow-cupertino hover:shadow-cupertino-lg transition-all active:scale-[0.97] ring-2 ring-apple-blue/30 shrink-0"
                title="Return to Full-Screen POS Dashboard"
              >
                <Grid size={15} className="text-white" />
                <span className="hidden xs:inline tracking-wider">POS DASHBOARD</span>
                <span className="xs:hidden">POS</span>
              </button>
            )}

            {/* "Start Sales Closing" Button in Top Bar */}
            <button
              type="button"
              onClick={handleStartClosingClick}
              className="h-9 px-3 sm:px-3.5 rounded-cupertino-btn bg-apple-blue hover:bg-apple-blue-hover text-white text-xs font-bold flex items-center gap-1.5 shadow-cupertino-sm hover:shadow-cupertino transition-all active:scale-[0.98] shrink-0 group"
              title="Start Sales Closing"
            >
              <Sparkles size={14} className="text-amber-300 group-hover:rotate-12 transition-transform duration-300 shrink-0" />
              <span className="hidden sm:inline">Start Sales Closing</span>
              <span className="sm:hidden">Start Closing</span>
            </button>

            {/* Cloud Status Badge */}
            <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full border border-black/[0.04] dark:border-white/[0.06] bg-black/[0.02] dark:bg-white/[0.04]">
              {isCloudActive ? (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  <span className="text-emerald-700 dark:text-emerald-400 font-bold">Cloud Synced</span>
                </>
              ) : (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                  <span className="text-apple-gray-500 dark:text-apple-gray-400">Local Cache</span>
                </>
              )}
            </div>

            {/* User Profile & Role (Clickable to Edit Profile & Password) */}
            {currentUser && (
              <div className="flex items-center gap-2 pl-1 border-l border-black/[0.06] dark:border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setIsEditProfileOpen(true)}
                  className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-black/[0.03] dark:bg-white/[0.06] hover:bg-black/[0.07] dark:hover:bg-white/[0.12] transition-all cursor-pointer group btn-tactile border border-transparent hover:border-black/[0.08] dark:hover:border-white/[0.1]"
                  title="Click to edit profile, username, or change password"
                >
                  <div className="w-5 h-5 rounded-full bg-apple-blue text-white flex items-center justify-center text-[10px] font-bold group-hover:scale-105 transition-transform">
                    {currentUser.username[0].toUpperCase()}
                  </div>
                  <span className="text-xs font-bold text-apple-gray-800 dark:text-apple-gray-200 hidden sm:inline-block max-w-[110px] truncate">
                    {currentUser.name}
                  </span>
                  <span className={`text-[9px] uppercase font-black px-1.5 py-0.5 rounded-md ${
                    currentUser.role === 'admin'
                      ? 'bg-purple-500/10 text-purple-600 dark:text-purple-400'
                      : 'bg-blue-500/10 text-apple-blue'
                  }`}>
                    {currentUser.role}
                  </span>
                  <Pencil size={11} className="text-apple-gray-400 group-hover:text-apple-blue transition-colors hidden sm:inline-block" />
                </button>

                {/* Lock Session Button */}
                {onLock && (
                  <button
                    type="button"
                    onClick={onLock}
                    className="p-2 rounded-[11px] bg-black/[0.03] dark:bg-white/[0.06] hover:bg-black/[0.08] dark:hover:bg-white/[0.12] text-apple-gray-600 dark:text-apple-gray-300 transition-colors"
                    title="Lock Session"
                  >
                    <Lock size={15} />
                  </button>
                )}

                {/* Sign Out Button */}
                <button
                  type="button"
                  onClick={logout}
                  className="p-2 rounded-[11px] bg-black/[0.03] dark:bg-white/[0.06] hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400 text-apple-gray-500 dark:text-apple-gray-400 transition-colors"
                  title="Sign Out"
                >
                  <LogOut size={15} />
                </button>
              </div>
            )}

            {/* Desktop Inspector Toggle (for XL/2XL wide screens) */}
            {onToggleInspector && (
              <button
                type="button"
                onClick={onToggleInspector}
                className="hidden xl:flex p-2 rounded-[11px] bg-black/[0.03] dark:bg-white/[0.06] hover:bg-black/[0.06] dark:hover:bg-white/[0.10] text-apple-gray-600 dark:text-apple-gray-300 transition-colors"
                title={isInspectorOpen ? "Hide Inspector" : "Show Inspector"}
              >
                {isInspectorOpen ? <SidebarClose size={16} /> : <SidebarOpen size={16} />}
              </button>
            )}

            {/* Dark Mode Toggle with Circular Theme Morph */}
            <button
              type="button"
              onClick={(e) => {
                const x = e.clientX;
                const y = e.clientY;
                const maxRadius = Math.hypot(
                  Math.max(x, window.innerWidth - x),
                  Math.max(y, window.innerHeight - y)
                );

                if (typeof (document as any).startViewTransition === 'function') {
                  const transition = (document as any).startViewTransition(() => {
                    onToggleDarkMode();
                  });
                  transition.ready.then(() => {
                    document.documentElement.animate(
                      {
                        clipPath: [
                          `circle(0px at ${x}px ${y}px)`,
                          `circle(${maxRadius}px at ${x}px ${y}px)`
                        ]
                      },
                      {
                        duration: 520,
                        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
                        pseudoElement: '::view-transition-new(root)'
                      }
                    );
                  });
                } else {
                  // Fallback circular wipe overlay
                  const ripple = document.createElement('div');
                  ripple.className = 'fixed rounded-full pointer-events-none z-[999999]';
                  ripple.style.left = `${x}px`;
                  ripple.style.top = `${y}px`;
                  ripple.style.width = '0px';
                  ripple.style.height = '0px';
                  ripple.style.transform = 'translate(-50%, -50%)';
                  ripple.style.backgroundColor = darkMode ? '#fbfbfd' : '#000000';
                  ripple.style.opacity = '0.3';
                  ripple.style.transition = 'width 0.55s cubic-bezier(0.16, 1, 0.3, 1), height 0.55s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.55s ease-out';
                  document.body.appendChild(ripple);
                  requestAnimationFrame(() => {
                    ripple.style.width = `${maxRadius * 2}px`;
                    ripple.style.height = `${maxRadius * 2}px`;
                    ripple.style.opacity = '0';
                  });
                  setTimeout(() => ripple.remove(), 550);
                  onToggleDarkMode();
                }
              }}
              className="p-2 rounded-[11px] bg-black/[0.03] dark:bg-white/[0.06] hover:bg-black/[0.06] dark:hover:bg-white/[0.10] text-apple-gray-600 dark:text-apple-gray-300 transition-colors"
              aria-label="Toggle Dark Mode"
            >
              {darkMode ? <Sun size={17} /> : <Moon size={17} />}
            </button>
          </div>
        </div>
      </div>

      {/* Edit Current User Profile & Password Modal */}
      {isEditProfileOpen && currentUser && (
        <EditUserModal
          isOpen={isEditProfileOpen}
          onClose={() => setIsEditProfileOpen(false)}
          user={currentUser}
          onSave={updateUser}
          branches={branches}
          isCurrentUser={true}
        />
      )}
    </header>
  );
};
