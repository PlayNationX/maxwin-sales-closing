import React, { useState, useEffect } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { DesktopSidebar, MobileBottomNav, PageId } from './components/Navigation';
import { DesktopInspector } from './components/cupertino/DesktopInspector';
import { MobileMoreSheet } from './components/cupertino/MobileMoreSheet';
import { DashboardPage } from './pages/DashboardPage';
import { DailyClosingPage } from './pages/DailyClosingPage';
import { PendingCustomersPage } from './pages/PendingCustomersPage';
import { CashCountPage } from './pages/CashCountPage';
import { StatementTablesPage } from './pages/StatementTablesPage';
import { ClosingHistoryPage } from './pages/ClosingHistoryPage';
import { ReportsPage } from './pages/ReportsPage';
import { ExportPage } from './pages/ExportPage';
import { SettingsPage } from './pages/SettingsPage';
import { BackupRestorePage } from './pages/BackupRestorePage';
import { LoginPage } from './pages/LoginPage';
import { SessionLockModal } from './components/SessionLockModal';
import { SalesClosingWizardModal } from './components/SalesClosingWizardModal';
import { PasswordPromptModal } from './components/PasswordPromptModal';
import { SpotlightSearchModal } from './components/SpotlightSearchModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { formatFullDate } from './utils/date';

const AppContent: React.FC = () => {
  const {
    currentUser,
    logout,
    currentDate,
    selectedBranch,
    isClosingWizardOpen,
    closeClosingWizard,
    openClosingWizard,
    isStartClosingModalOpen,
    closeStartClosingModal,
    isResumeClosingModalOpen,
    closeResumeClosingModal,
    startSalesClosing,
    resumeSalesClosing
  } = useApp();
  const [currentPage, setCurrentPage] = useState<PageId>('dashboard');
  const [statementTab, setStatementTab] = useState<string | undefined>(undefined);
  const [isInspectorOpen, setIsInspectorOpen] = useState<boolean>(false);
  const [isMobileMoreOpen, setIsMobileMoreOpen] = useState<boolean>(false);
  const [isSessionLocked, setIsSessionLocked] = useState<boolean>(false);
  const [isSpotlightOpen, setIsSpotlightOpen] = useState<boolean>(false);

  // Global Spotlight Keyboard Shortcut: Ctrl + K (or Cmd + K)
  useEffect(() => {
    const handleGlobalKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSpotlightOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, []);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return (
        localStorage.getItem('maxwin_theme') === 'dark' ||
        (!('maxwin_theme' in localStorage) &&
          window.matchMedia('(prefers-color-scheme: dark)').matches)
      );
    }
    return false;
  });

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('maxwin_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('maxwin_theme', 'light');
    }
  }, [darkMode]);

  const toggleDarkMode = () => setDarkMode(prev => !prev);

  const handleNavigate = (page: PageId, tab?: string) => {
    if (tab) {
      setStatementTab(tab);
    }
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLock = () => {
    setIsSessionLocked(true);
  };

  // Maximum Security: Automatically lock session if inactive for 15 minutes
  useEffect(() => {
    if (!currentUser || isSessionLocked) return;

    let timeoutId: any;
    const INACTIVITY_TIMEOUT_MS = 15 * 60 * 1000; // 15 minutes

    const resetTimer = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        setIsSessionLocked(true);
      }, INACTIVITY_TIMEOUT_MS);
    };

    const activityEvents = ['mousedown', 'keydown', 'touchstart', 'scroll'];
    activityEvents.forEach(evt => window.addEventListener(evt, resetTimer, { passive: true }));
    resetTimer();

    return () => {
      clearTimeout(timeoutId);
      activityEvents.forEach(evt => window.removeEventListener(evt, resetTimer));
    };
  }, [currentUser, isSessionLocked]);

  // If not logged in, show Cupertino Glass Login Page
  if (!currentUser) {
    return <LoginPage />;
  }

  // POS Dashboard Full-Screen View (No standard top bar or sidebar, as requested)
  if (currentPage === 'dashboard') {
    return (
      <div className="min-h-screen bg-[#eef4f8] dark:bg-[#09090b] text-[#1D1D1F] dark:text-[#F5F5F7] transition-colors">
        <DashboardPage
          onNavigate={handleNavigate}
          onExitPOS={() => handleNavigate('daily-closing')}
          darkMode={darkMode}
          onToggleDarkMode={toggleDarkMode}
          onLockSession={handleLock}
        />

        <SessionLockModal
          isOpen={isSessionLocked}
          onResume={() => setIsSessionLocked(false)}
        />

        {/* Guided Sales Closing Workflow Wizard */}
        {isClosingWizardOpen && (
          <ErrorBoundary
            onClose={closeClosingWizard}
            fallbackTitle="Closing Wizard Encountered an Issue"
            fallbackMessage="A temporary display issue occurred in the closing wizard. All your entered financial data is safely stored in local memory and cloud."
          >
            <SalesClosingWizardModal
              isOpen={isClosingWizardOpen}
              onClose={closeClosingWizard}
              onNavigateToDashboard={() => handleNavigate('dashboard')}
            />
          </ErrorBoundary>
        )}

        {/* Password Prompt to Start Sales Closing */}
        <PasswordPromptModal
          isOpen={isStartClosingModalOpen}
          title="Start Sales Closing"
          description={`Enter your password to officially start recording sales closing data for ${formatFullDate(currentDate)} (${selectedBranch.name}).`}
          requiredRole="any"
          confirmButtonText="Start Sales Closing"
          onSuccess={async (password: string) => {
            const res = await startSalesClosing(password);
            if (!res.success) {
              throw new Error(res.message);
            }
            closeStartClosingModal();
            openClosingWizard();
          }}
          onCancel={closeStartClosingModal}
        />

        {/* Password Prompt to Resume Temporarily Locked Statement */}
        <PasswordPromptModal
          isOpen={isResumeClosingModalOpen}
          title="Resume Sales Closing"
          description={`Enter your password to unlock the daily sales closing for ${formatFullDate(currentDate)} and resume editing. All your entered data is safely preserved.`}
          requiredRole="any"
          confirmButtonText="Resume Closing"
          confirmButtonVariant="primary"
          onSuccess={async (password: string) => {
            const res = resumeSalesClosing(password);
            if (!res.success) {
              throw new Error(res.message);
            }
            closeResumeClosingModal();
            openClosingWizard();
          }}
          onCancel={closeResumeClosingModal}
        />

        {/* Universal Global Spotlight Search Palette */}
        <SpotlightSearchModal
          isOpen={isSpotlightOpen}
          onClose={() => setIsSpotlightOpen(false)}
          onNavigate={handleNavigate}
        />
      </div>
    );
  }

  const renderPage = () => {
    switch (currentPage) {
      case 'daily-closing':
        return <DailyClosingPage onNavigate={handleNavigate} />;
      case 'pending-customers':
        return <PendingCustomersPage onNavigate={handleNavigate} />;
      case 'cash-count':
        return <CashCountPage onNavigate={handleNavigate} />;
      case 'statement-tables':
        return <StatementTablesPage initialTab={statementTab} onTabChange={setStatementTab} />;
      case 'closing-history':
        return <ClosingHistoryPage onNavigate={handleNavigate} />;
      case 'reports':
        return <ReportsPage />;
      case 'export':
        return <ExportPage />;
      case 'settings':
        return <SettingsPage />;
      case 'backup-restore':
        return <BackupRestorePage />;
      default:
        return <DailyClosingPage onNavigate={handleNavigate} />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F5F7] dark:bg-[#0B0B0D] text-[#1D1D1F] dark:text-[#F5F5F7] transition-colors">
      <Navbar
        darkMode={darkMode}
        onToggleDarkMode={toggleDarkMode}
        onLock={handleLock}
        isInspectorOpen={isInspectorOpen}
        onToggleInspector={() => setIsInspectorOpen(prev => !prev)}
        onNavigateToPOS={() => handleNavigate('dashboard')}
        onOpenSpotlight={() => setIsSpotlightOpen(true)}
      />

      <div className={`flex-1 flex max-w-[1500px] w-full mx-auto transition-all duration-500 ${isSessionLocked ? 'session-blurred-numbers' : ''}`}>
        <DesktopSidebar currentPage={currentPage} onSelectPage={setCurrentPage} />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 min-w-0 max-w-full pb-24 md:pb-8">
          {renderPage()}
        </main>

        <DesktopInspector
          isOpen={isInspectorOpen}
          onClose={() => setIsInspectorOpen(false)}
          onNavigate={setCurrentPage}
        />
      </div>

      <MobileBottomNav
        currentPage={currentPage}
        onSelectPage={setCurrentPage}
        onOpenMobileMore={() => setIsMobileMoreOpen(true)}
      />

      <MobileMoreSheet
        isOpen={isMobileMoreOpen}
        onClose={() => setIsMobileMoreOpen(false)}
        onSelectPage={setCurrentPage}
        onLockTerminal={handleLock}
      />

      <SessionLockModal
        isOpen={isSessionLocked}
        onResume={() => setIsSessionLocked(false)}
      />

      {/* Guided Sales Closing Workflow Wizard */}
      {isClosingWizardOpen && (
        <ErrorBoundary
          onClose={closeClosingWizard}
          fallbackTitle="Closing Wizard Encountered an Issue"
          fallbackMessage="A temporary display issue occurred in the closing wizard. All your entered financial data is safely stored in local memory and cloud."
        >
          <SalesClosingWizardModal
            isOpen={isClosingWizardOpen}
            onClose={closeClosingWizard}
            onNavigateToDashboard={() => handleNavigate('dashboard')}
          />
        </ErrorBoundary>
      )}

      {/* Password Prompt to Start Sales Closing */}
      <PasswordPromptModal
        isOpen={isStartClosingModalOpen}
        title="Start Sales Closing"
        description={`Enter your password to officially start recording sales closing data for ${formatFullDate(currentDate)} (${selectedBranch.name}).`}
        requiredRole="any"
        confirmButtonText="Start Sales Closing"
        onSuccess={async (password: string) => {
          const res = await startSalesClosing(password);
          if (!res.success) {
            throw new Error(res.message);
          }
          closeStartClosingModal();
          openClosingWizard();
        }}
        onCancel={closeStartClosingModal}
      />

      {/* Password Prompt to Resume Temporarily Locked Statement */}
      <PasswordPromptModal
        isOpen={isResumeClosingModalOpen}
        title="Resume Sales Closing"
        description={`Enter your password to unlock the daily sales closing for ${formatFullDate(currentDate)} and resume editing. All your entered data is safely preserved.`}
        requiredRole="any"
        confirmButtonText="Resume Closing"
        confirmButtonVariant="primary"
        onSuccess={async (password: string) => {
          const res = resumeSalesClosing(password);
          if (!res.success) {
            throw new Error(res.message);
          }
          closeResumeClosingModal();
          openClosingWizard();
        }}
        onCancel={closeResumeClosingModal}
      />

      {/* Universal Global Spotlight Search Palette */}
      <SpotlightSearchModal
        isOpen={isSpotlightOpen}
        onClose={() => setIsSpotlightOpen(false)}
        onNavigate={handleNavigate}
      />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
};

export default App;
