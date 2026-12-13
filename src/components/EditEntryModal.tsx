import React, { useState } from 'react';
import { Pencil, X } from 'lucide-react';
import { EXPENSE_CATEGORIES } from '../services/storage';
import { TableTab } from '../pages/StatementTablesPage';
import { normalizeDateToISO, getTodayUAEDateString } from '../utils/date';

export interface EditingEntryState {
  table: TableTab;
  cardMachine?: 'NETWORK' | 'ADCB1' | 'ADCB2';
  id: string;
  data: any;
}

interface EditEntryModalProps {
  entry: EditingEntryState;
  onClose: () => void;
  savedCustomers: string[];
  savedSuppliers: string[];
  savedSalesmen: string[];
  onSave: (table: TableTab, id: string, updatedData: any, cardMachine?: 'NETWORK' | 'ADCB1' | 'ADCB2') => void;
}

export const EditEntryModal: React.FC<EditEntryModalProps> = ({
  entry,
  onClose,
  savedCustomers,
  savedSuppliers,
  savedSalesmen,
  onSave
}) => {
  const [customer, setCustomer] = useState(entry.data.customer || '');
  const [supplier, setSupplier] = useState(entry.data.supplier || '');
  const [invoiceNo, setInvoiceNo] = useState(entry.data.invoice_no || '');
  const [serialNo, setSerialNo] = useState(entry.data.serial_no || '');
  const [approvalCode, setApprovalCode] = useState(entry.data.approval_code || '');
  const [amount, setAmount] = useState(entry.data.amount !== undefined ? String(entry.data.amount) : '');
  const [totalAmount, setTotalAmount] = useState(entry.data.total_amount !== undefined ? String(entry.data.total_amount) : '');
  const [discountAmount, setDiscountAmount] = useState(entry.data.discount_amount !== undefined ? String(entry.data.discount_amount) : '');
  const [notes, setNotes] = useState(entry.data.notes || '');
  const [salesman, setSalesman] = useState(entry.data.salesman || '');
  const [purType, setPurType] = useState<'PURCHASE' | 'RETURN'>(entry.data.type || 'PURCHASE');
  const [category, setCategory] = useState(entry.data.category || EXPENSE_CATEGORIES[0]);
  const [description, setDescription] = useState(entry.data.description || '');
  const [carDetails, setCarDetails] = useState(entry.data.car_details || '');
  const [date, setDate] = useState(() => normalizeDateToISO(entry.data.date));

  const getTitle = () => {
    switch (entry.table) {
      case 'ADV_REC': return 'Edit Cash Advance Received';
      case 'ADV_SET': return 'Edit Cash Advance Settled';
      case 'CASH_REC': return 'Edit Cash Receipt (Credit Invoice)';
      case 'BANK_TRANSFER': return 'Edit Bank Transfer';
      case 'DISCOUNT': return 'Edit Discount / Tip Entry';
      case 'CARDS':
        return `Edit ${entry.cardMachine === 'ADCB1' ? 'ADCB 1' : entry.cardMachine === 'ADCB2' ? 'ADCB 2' : 'Network'} Card Payment`;
      case 'PURCHASES': return 'Edit Cash Purchase / Settlement';
      case 'EXPENSES': return 'Edit Other Expense';
      case 'PENDING_SETTLED': return 'Edit Pending Invoice Settled';
      default: return 'Edit Entry';
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numAmt = parseFloat(amount);
    const numTot = parseFloat(totalAmount);
    const numDisc = parseFloat(discountAmount);

    switch (entry.table) {
      case 'ADV_REC':
        if (!isNaN(numAmt) && numAmt > 0 && customer.trim()) {
          onSave(entry.table, entry.id, { customer: customer.trim(), amount: numAmt, serial_no: serialNo.trim() });
        }
        break;
      case 'ADV_SET':
        if (!isNaN(numAmt) && numAmt > 0 && customer.trim()) {
          onSave(entry.table, entry.id, { customer: customer.trim(), amount: numAmt, invoice_no: invoiceNo.trim() });
        }
        break;
      case 'CASH_REC':
        if (!isNaN(numAmt) && numAmt > 0 && customer.trim()) {
          onSave(entry.table, entry.id, { customer: customer.trim(), invoice_no: invoiceNo.trim(), amount: numAmt, notes: notes.trim() });
        }
        break;
      case 'BANK_TRANSFER':
        if (!isNaN(numAmt) && numAmt > 0 && customer.trim()) {
          onSave(entry.table, entry.id, { customer: customer.trim(), invoice_no: invoiceNo.trim(), amount: numAmt });
        }
        break;
      case 'DISCOUNT':
        if (!isNaN(numTot) && !isNaN(numDisc) && customer.trim()) {
          onSave(entry.table, entry.id, {
            invoice_no: invoiceNo.trim(),
            customer: customer.trim(),
            salesman: salesman.trim(),
            total_amount: numTot,
            discount_amount: numDisc
          });
        }
        break;
      case 'CARDS':
        if (!isNaN(numAmt) && numAmt > 0) {
          onSave(entry.table, entry.id, {
            invoice_no: invoiceNo.trim(),
            approval_code: approvalCode.trim(),
            amount: numAmt
          }, entry.cardMachine);
        }
        break;
      case 'PURCHASES':
        if (!isNaN(numAmt) && numAmt > 0 && supplier.trim()) {
          onSave(entry.table, entry.id, {
            supplier: supplier.trim(),
            invoice_no: invoiceNo.trim(),
            amount: numAmt,
            type: purType,
            notes: notes.trim()
          });
        }
        break;
      case 'EXPENSES':
        if (!isNaN(numAmt) && numAmt > 0 && description.trim()) {
          onSave(entry.table, entry.id, {
            category: category.trim(),
            description: description.trim(),
            amount: numAmt,
            car_details: carDetails.trim()
          });
        }
        break;
      case 'PENDING_SETTLED':
        if (!isNaN(numAmt) && numAmt > 0 && customer.trim()) {
          onSave(entry.table, entry.id, {
            customer: customer.trim(),
            invoice_no: invoiceNo.trim(),
            salesman: salesman.trim(),
            amount: numAmt,
            date: normalizeDateToISO(date) || undefined,
            pending_entry_id: entry.data.pending_entry_id,
            original_pending_amount: entry.data.original_pending_amount,
            notes: notes.trim()
          });
        }
        break;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-backdrop-blur">
      <div className="bg-white dark:bg-apple-gray-900 rounded-3xl p-6 border border-apple-gray-200/80 dark:border-apple-gray-800 shadow-2xl max-w-lg w-full space-y-4 max-h-[90vh] overflow-y-auto animate-spring-modal">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-apple-gray-100 dark:border-apple-gray-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-apple-blue/10 text-apple-blue flex items-center justify-center">
              <Pencil size={16} />
            </div>
            <h3 className="text-base font-bold text-apple-gray-900 dark:text-apple-gray-100">
              {getTitle()}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-apple-gray-400 hover:text-apple-gray-700 dark:hover:text-apple-gray-200 rounded-xl hover:bg-apple-gray-100 dark:hover:bg-apple-gray-800 transition-colors btn-tactile"
          >
            <X size={18} />
          </button>
        </div>

        {/* Edit Form */}
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Customer field for tabs that need it */}
          {['ADV_REC', 'ADV_SET', 'CASH_REC', 'BANK_TRANSFER', 'DISCOUNT', 'PENDING_SETTLED'].includes(entry.table) && (
            <div>
              <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">Customer Name *</label>
              <input
                type="text"
                required
                list="modal-saved-customers"
                placeholder="Customer Name"
                value={customer}
                onChange={e => setCustomer(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-apple-gray-50 dark:bg-apple-gray-950 font-semibold"
              />
              <datalist id="modal-saved-customers">
                {savedCustomers.map((c, i) => (
                  <option key={i} value={c} />
                ))}
              </datalist>
            </div>
          )}

          {/* Supplier field for Purchases */}
          {entry.table === 'PURCHASES' && (
            <>
              <div>
                <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">Transaction Type</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPurType('PURCHASE')}
                    className={`h-9 rounded-xl font-bold transition-all text-xs ${
                      purType === 'PURCHASE'
                        ? 'bg-rose-500 text-white shadow-apple'
                        : 'bg-apple-gray-100 dark:bg-apple-gray-800 text-apple-gray-600 dark:text-apple-400'
                    }`}
                  >
                    Purchase (Cash Out)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPurType('RETURN')}
                    className={`h-9 rounded-xl font-bold transition-all text-xs ${
                      purType === 'RETURN'
                        ? 'bg-emerald-600 text-white shadow-apple'
                        : 'bg-apple-gray-100 dark:bg-apple-gray-800 text-apple-gray-600 dark:text-apple-400'
                    }`}
                  >
                    Return / Refund (Cash In)
                  </button>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">Supplier Name *</label>
                <input
                  type="text"
                  required
                  list="modal-saved-suppliers"
                  placeholder="Supplier / Company"
                  value={supplier}
                  onChange={e => setSupplier(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-apple-gray-50 dark:bg-apple-gray-950 font-semibold"
                />
                <datalist id="modal-saved-suppliers">
                  {savedSuppliers.map((s, i) => (
                    <option key={i} value={s} />
                  ))}
                </datalist>
              </div>
            </>
          )}

          {/* Expense Category & Description */}
          {entry.table === 'EXPENSES' && (
            <>
              <div>
                <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">Expense Category</label>
                <select
                  value={category}
                  onChange={e => setCategory(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-apple-gray-50 dark:bg-apple-gray-950 font-bold"
                >
                  {EXPENSE_CATEGORIES.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">Description *</label>
                <input
                  type="text"
                  required
                  placeholder="What was this expense for?"
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-apple-gray-50 dark:bg-apple-gray-950 font-semibold"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">Note / Vehicle Number (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Vehicle # or note"
                  value={carDetails}
                  onChange={e => setCarDetails(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-apple-gray-50 dark:bg-apple-gray-950"
                />
              </div>
            </>
          )}

          {/* Invoice No field */}
          {['ADV_SET', 'CASH_REC', 'BANK_TRANSFER', 'DISCOUNT', 'PURCHASES', 'PENDING_SETTLED'].includes(entry.table) && (
            <div>
              <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">
                {entry.table === 'ADV_SET' ? 'Settled Invoice No' : 'Invoice Number'}
              </label>
              <input
                type="text"
                placeholder="e.g. 41820"
                value={invoiceNo}
                onChange={e => setInvoiceNo(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-apple-gray-50 dark:bg-apple-gray-950 font-mono font-bold"
              />
            </div>
          )}

          {/* Serial No field for ADV_REC */}
          {entry.table === 'ADV_REC' && (
            <div>
              <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">Advance Serial / Receipt No</label>
              <input
                type="text"
                placeholder="e.g. ADV-012"
                value={serialNo}
                onChange={e => setSerialNo(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-apple-gray-50 dark:bg-apple-gray-950"
              />
            </div>
          )}

          {/* Approval Code for CARDS */}
          {entry.table === 'CARDS' && (
            <div>
              <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">Approval Code (Optional)</label>
              <input
                type="text"
                placeholder="e.g. 054812 (Optional)"
                value={approvalCode}
                onChange={e => setApprovalCode(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-apple-gray-50 dark:bg-apple-gray-950 font-mono"
              />
            </div>
          )}

          {/* Date for PENDING_SETTLED */}
          {entry.table === 'PENDING_SETTLED' && (
            <div>
              <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">Date</label>
              <input
                type="date"
                max={getTodayUAEDateString()}
                value={date}
                onChange={e => setDate(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-apple-gray-50 dark:bg-apple-gray-950 font-semibold"
              />
            </div>
          )}

          {/* Salesman for DISCOUNT and PENDING_SETTLED */}
          {['DISCOUNT', 'PENDING_SETTLED'].includes(entry.table) && (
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
          )}

          {/* Discount specific fields */}
          {entry.table === 'DISCOUNT' ? (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">Total Bill (AED) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  placeholder="0.00"
                  value={totalAmount}
                  onChange={e => setTotalAmount(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-apple-gray-50 dark:bg-apple-gray-950 font-mono font-bold"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">
                  Discount Amount (AED) *
                  <span className="block text-[10px] text-apple-gray-400 font-normal">Negative for customer tips</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="0.00 or -5.00"
                  value={discountAmount}
                  onChange={e => setDiscountAmount(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-apple-gray-50 dark:bg-apple-gray-950 font-mono font-bold"
                />
              </div>
            </div>
          ) : (
            /* Standard Amount field for all other tables */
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
          )}

          {/* Notes for tables that have notes */}
          {['CASH_REC', 'PURCHASES', 'PENDING_SETTLED'].includes(entry.table) && (
            <div>
              <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">Notes (Optional)</label>
              <input
                type="text"
                placeholder="Additional notes"
                value={notes}
                onChange={e => setNotes(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-apple-gray-50 dark:bg-apple-gray-950"
              />
            </div>
          )}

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
