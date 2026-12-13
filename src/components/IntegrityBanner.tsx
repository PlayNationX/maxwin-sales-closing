import React from 'react';
import { AlertTriangle, AlertCircle, ShieldAlert } from 'lucide-react';

interface IntegrityBannerProps {
  warnings: string[];
  onDismiss?: () => void;
}

export const IntegrityBanner: React.FC<IntegrityBannerProps> = ({ warnings, onDismiss }) => {
  if (!warnings || warnings.length === 0) return null;

  return (
    <div className="mb-6 p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 shadow-apple-sm animate-in slide-in-from-top-2 duration-300">
      <div className="flex items-start gap-3">
        <div className="p-2 rounded-xl bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200 shrink-0">
          <ShieldAlert size={20} />
        </div>
        <div className="flex-1">
          <h4 className="text-sm font-bold text-amber-900 dark:text-amber-100">
            Data Continuity / Integrity Notice
          </h4>
          <ul className="mt-1 space-y-1">
            {warnings.map((w, idx) => (
              <li key={idx} className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed font-medium">
                • {w}
              </li>
            ))}
          </ul>
        </div>
        {onDismiss && (
          <button
            onClick={onDismiss}
            className="text-xs font-semibold text-amber-700 dark:text-amber-400 hover:underline px-2 py-1"
          >
            Dismiss
          </button>
        )}
      </div>
    </div>
  );
};
