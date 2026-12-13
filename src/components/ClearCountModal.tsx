import React from 'react';
import { AnimatedTrashCan } from './common/AnimatedTrashCan';

interface ClearCountModalProps {
  onConfirm: () => void;
  onCancel: () => void;
}

export const ClearCountModal: React.FC<ClearCountModalProps> = ({ onConfirm, onCancel }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-backdrop-blur">
      <div className="bg-white dark:bg-apple-gray-900 rounded-3xl shadow-apple-lg border border-apple-gray-200 dark:border-apple-gray-800 w-full max-w-sm overflow-hidden p-6 text-center animate-spring-modal">
        <div className="w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-apple-red flex items-center justify-center mx-auto mb-4 border border-rose-200 dark:border-rose-900 animate-danger-pulse">
          <AnimatedTrashCan size={28} isOpen={true} />
        </div>
        <h3 className="text-lg font-bold text-apple-gray-900 dark:text-apple-gray-100 mb-2">
          Clear Current Cash Count?
        </h3>
        <p className="text-xs text-apple-gray-500 mb-6 leading-relaxed">
          This will reset all physical note quantities and coin amounts to zero. Your opening cash, sales totals, and expenses will remain unchanged.
        </p>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 py-3 rounded-2xl bg-apple-gray-100 dark:bg-apple-gray-800 hover:bg-apple-gray-200 dark:hover:bg-apple-gray-700 text-apple-gray-700 dark:text-apple-gray-300 font-semibold text-sm transition-all"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 py-3 rounded-2xl bg-apple-red hover:bg-red-600 text-white font-bold text-sm shadow-apple transition-all active:scale-95"
          >
            Clear Count
          </button>
        </div>
      </div>
    </div>
  );
};
