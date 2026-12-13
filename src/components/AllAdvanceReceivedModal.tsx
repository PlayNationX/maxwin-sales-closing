import React, { useState, useMemo } from 'react';
import { X, Search, History, Calendar, User, DollarSign } from 'lucide-react';
import { CashAdvanceReceivedEntry } from '../types';
import { formatAED } from '../services/calculationEngine';

interface AllAdvanceReceivedModalProps {
  isOpen: boolean;
  onClose: () => void;
  entries: Array<CashAdvanceReceivedEntry & { closingDate?: string; branchName?: string }>;
}

export const AllAdvanceReceivedModal: React.FC<AllAdvanceReceivedModalProps> = ({
  isOpen,
  onClose,
  entries
}) => {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredEntries = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter(
      e =>
        (e.customer || '').toLowerCase().includes(q) ||
        (e.serial_no || '').toLowerCase().includes(q) ||
        (e.customer_bank || '').toLowerCase().includes(q) ||
        (e.shop_bank || '').toLowerCase().includes(q) ||
        (e.date || '').toLowerCase().includes(q) ||
        (e.closingDate || '').toLowerCase().includes(q)
    );
  }, [entries, searchTerm]);

  const totalAmount = useMemo(() => {
    return filteredEntries.reduce((sum, e) => sum + (e.amount || 0), 0);
  }, [filteredEntries]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
      <div className="w-full max-w-4xl bg-white dark:bg-[#1c1c1f] rounded-[24px] shadow-2xl border border-black/10 dark:border-white/10 flex flex-col max-h-[85vh] overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-500/10 dark:bg-purple-500/20 text-purple-600 dark:text-purple-400 flex items-center justify-center">
              <History size={18} />
            </div>
            <div>
              <h3 className="font-bold text-base text-apple-gray-900 dark:text-white">
                Cash Advance Received History
              </h3>
              <p className="text-xs text-apple-gray-500">
                All customer advances collected across sessions and dates
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-apple-gray-400 hover:text-apple-gray-600 dark:hover:text-white hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Search & Stats Bar */}
        <div className="p-4 border-b border-black/[0.04] dark:border-white/[0.06] bg-apple-gray-50/60 dark:bg-black/20 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-apple-gray-400" />
            <input
              type="text"
              autoFocus
              placeholder="Search customer, receipt serial, bank..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full h-9 pl-8 pr-3 text-xs rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#161618] focus:outline-none focus:ring-2 focus:ring-apple-blue"
            />
          </div>

          <div className="flex items-center gap-3 text-xs font-bold">
            <span className="text-apple-gray-500">
              Total Records: <span className="font-mono text-apple-gray-900 dark:text-white">{filteredEntries.length}</span>
            </span>
            <span className="text-apple-gray-300">•</span>
            <span className="text-purple-600 dark:text-purple-400 font-mono text-sm font-black">
              Total: {formatAED(totalAmount)}
            </span>
          </div>
        </div>

        {/* Table */}
        <div className="flex-1 overflow-y-auto p-4">
          {filteredEntries.length === 0 ? (
            <div className="p-8 text-center text-xs text-apple-gray-400">
              No cash advance records match your search criteria.
            </div>
          ) : (
            <div className="border border-black/[0.06] dark:border-white/[0.08] rounded-2xl overflow-hidden bg-white dark:bg-[#161618]">
              <table className="w-full text-xs text-left">
                <thead className="bg-black/[0.02] dark:bg-white/[0.02] border-b border-black/[0.06] dark:border-white/[0.08] font-bold text-apple-gray-500">
                  <tr>
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3">Customer</th>
                    <th className="py-2.5 px-3">Receipt / Serial No</th>
                    <th className="py-2.5 px-3">Customer Bank</th>
                    <th className="py-2.5 px-3">Shop Bank</th>
                    <th className="py-2.5 px-3 text-right">Amount (AED)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.04] dark:divide-white/[0.06]">
                  {filteredEntries.map(e => (
                    <tr key={e.id} className="hover:bg-black/[0.01] dark:hover:bg-white/[0.02]">
                      <td className="py-2.5 px-3 text-apple-gray-500 font-mono text-[11px] whitespace-nowrap">
                        {e.date || e.closingDate || '—'}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-apple-gray-900 dark:text-white">
                        {e.customer}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-apple-gray-600 dark:text-apple-300">
                        {e.serial_no || '—'}
                      </td>
                      <td className="py-2.5 px-3 text-apple-gray-500">
                        {e.customer_bank || '—'}
                      </td>
                      <td className="py-2.5 px-3 text-apple-gray-500">
                        {e.shop_bank || '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-purple-600 dark:text-purple-400">
                        {formatAED(e.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-black/[0.06] dark:border-white/[0.08] bg-apple-gray-50/70 dark:bg-black/20 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 h-9 rounded-xl bg-apple-blue text-white text-xs font-bold shadow-sm"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
