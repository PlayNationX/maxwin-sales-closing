import React, { useState } from 'react';
import { Pencil, X } from 'lucide-react';
import { PendingCustomerEntry } from '../types';
import { normalizeDateToISO, getTodayUAEDateString } from '../utils/date';

interface EditPendingCustomerModalProps {
  entry: PendingCustomerEntry;
  onClose: () => void;
  savedCustomers: string[];
  savedSalesmen: string[];
  onSave: (
    id: string,
    date: string,
    invoice_no: string,
    customer: string,
    salesman: string,
    amount: number,
    notes?: string
  ) => void;
}

export const EditPendingCustomerModal: React.FC<EditPendingCustomerModalProps> = ({
  entry,
  onClose,
  savedCustomers,
  savedSalesmen,
  onSave
}) => {
  const [date, setDate] = useState(() => normalizeDateToISO(entry.date));
  const [invoiceNo, setInvoiceNo] = useState(entry.invoice_no);
  const [customer, setCustomer] = useState(entry.customer);
  const [salesman, setSalesman] = useState(entry.salesman || '');
  const [amount, setAmount] = useState(String(entry.amount));
  const [notes, setNotes] = useState(entry.notes || '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numAmt = parseFloat(amount);
    if (!isNaN(numAmt) && numAmt > 0 && customer.trim()) {
      onSave(
        entry.id,
        normalizeDateToISO(date.trim()),
        invoiceNo.trim() || 'N/A',
        customer.trim(),
        salesman.trim(),
        numAmt,
        notes.trim() || undefined
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-apple-gray-900 rounded-3xl p-6 border border-apple-gray-200/80 dark:border-apple-gray-800 shadow-2xl max-w-lg w-full space-y-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-apple-gray-100 dark:border-apple-gray-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-apple-blue/10 text-apple-blue flex items-center justify-center">
              <Pencil size={16} />
            </div>
            <h3 className="text-base font-bold text-apple-gray-900 dark:text-apple-gray-100">
              Edit Pending Customer Entry
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-apple-gray-400 hover:text-apple-gray-700 dark:hover:text-apple-gray-200 rounded-xl hover:bg-apple-gray-100 dark:hover:bg-apple-gray-800 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Edit Form */}
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Date & Invoice No */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">Date *</label>
              <input
                type="date"
                required
                max={getTodayUAEDateString()}
                value={date}
                onChange={e => setDate(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-apple-gray-50 dark:bg-apple-gray-950 font-semibold"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">Invoice No</label>
              <input
                type="text"
                placeholder="e.g. 41739"
                value={invoiceNo}
                onChange={e => setInvoiceNo(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-apple-gray-50 dark:bg-apple-gray-950 font-mono font-bold"
              />
            </div>
          </div>

          {/* Customer Name */}
          <div>
            <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">Customer Name *</label>
            <input
              type="text"
              required
              list="edit-modal-customers"
              placeholder="Select or type customer name"
              value={customer}
              onChange={e => setCustomer(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-apple-gray-50 dark:bg-apple-gray-950 font-semibold"
            />
            <datalist id="edit-modal-customers">
              {savedCustomers.map((c, i) => (
                <option key={i} value={c} />
              ))}
            </datalist>
          </div>

          {/* Salesman & Amount */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">Salesman</label>
              <select
                value={salesman}
                onChange={e => setSalesman(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-apple-gray-50 dark:bg-apple-gray-950 font-bold"
              >
                <option value="">-- No Salesman (None) --</option>
                {savedSalesmen.map((s, i) => (
                  <option key={i} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">Amount (AED) *</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                placeholder="0.00"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-apple-gray-50 dark:bg-apple-gray-950 font-mono font-bold"
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">Notes (Optional)</label>
            <input
              type="text"
              placeholder="Optional notes or days"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-apple-gray-50 dark:bg-apple-gray-950"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-apple-gray-100 dark:border-apple-gray-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 hover:bg-apple-gray-100 dark:hover:bg-apple-gray-800 text-apple-gray-700 dark:text-apple-gray-300 font-bold text-xs transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-apple-blue hover:bg-apple-blue-hover text-white font-bold text-xs shadow-apple active:scale-95 transition-all"
            >
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
