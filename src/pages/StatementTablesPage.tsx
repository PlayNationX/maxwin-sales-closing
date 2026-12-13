import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { formatAED } from '../services/calculationEngine';
import { formatDisplayDate, normalizeDateToISO } from '../utils/date';
import { EXPENSE_CATEGORIES } from '../services/storage';
import { EditEntryModal, EditingEntryState } from '../components/EditEntryModal';
import { GlassSurface } from '../components/cupertino/GlassSurface';
import { PendingInvoiceTiles, PendingInvoiceItem } from '../components/PendingInvoiceTiles';
import { CustomerPendingPicker } from '../components/CustomerPendingPicker';
import {
  TableProperties,
  Plus,
  Trash2,
  Pencil,
  Receipt,
  CreditCard,
  ShoppingBag,
  Coins,
  Percent,
  Landmark,
  FileCheck,
  CheckCircle2,
  Clock,
  RotateCcw,
  Fuel,
  Coffee,
  Package,
  Wrench,
  Sparkles,
  Truck,
  FileText
} from 'lucide-react';
import { QuickExpenseTile } from '../types';

export type TableTab =
  | 'ADV_REC'
  | 'ADV_SET'
  | 'CASH_REC'
  | 'BANK_TRANSFER'
  | 'DISCOUNT'
  | 'CARDS'
  | 'PURCHASES'
  | 'EXPENSES'
  | 'PENDING_SETTLED';

interface StatementTablesPageProps {
  initialTab?: string;
  onTabChange?: (tab: string) => void;
}

export const StatementTablesPage: React.FC<StatementTablesPageProps> = ({
  initialTab,
  onTabChange
}) => {
  const {
    currentClosing,
    closings,
    savedCustomers,
    savedSuppliers,
    savedSalesmen,
    addCashAdvanceReceived,
    updateCashAdvanceReceived,
    removeCashAdvanceReceived,
    addCashAdvanceSettled,
    updateCashAdvanceSettled,
    removeCashAdvanceSettled,
    addCashReceipt,
    updateCashReceipt,
    removeCashReceipt,
    addDiscount,
    updateDiscount,
    removeDiscount,
    addNetworkCard,
    updateNetworkCard,
    removeNetworkCard,
    addAdcb1Card,
    updateAdcb1Card,
    removeAdcb1Card,
    addAdcb2Card,
    updateAdcb2Card,
    removeAdcb2Card,
    addCashPurchase,
    updateCashPurchase,
    removeCashPurchase,
    addOtherExpense,
    updateOtherExpense,
    removeOtherExpense,
    addBankTransfer,
    updateBankTransfer,
    removeBankTransfer,
    addPendingSettled,
    addMultiplePendingSettled,
    updatePendingSettled,
    removePendingSettled,
    quickExpenseTiles
  } = useApp();

  const [editingEntry, setEditingEntry] = useState<EditingEntryState | null>(null);

  // Input refs to restore cursor to first input field after "Add" is pressed
  const advRecFirstRef = useRef<HTMLInputElement>(null);
  const advSetFirstRef = useRef<HTMLInputElement>(null);
  const recFirstRef = useRef<HTMLInputElement>(null);
  const btFirstRef = useRef<HTMLInputElement>(null);
  const discFirstRef = useRef<HTMLInputElement>(null);
  const cardFirstRef = useRef<HTMLInputElement>(null);
  const purFirstRef = useRef<HTMLInputElement>(null);
  const expFirstRef = useRef<HTMLSelectElement>(null);
  const expAmtInputRef = useRef<HTMLInputElement>(null);
  const settleFirstRef = useRef<HTMLInputElement>(null);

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

  const handleSaveEdit = (table: TableTab, id: string, updatedData: any, cardMachine?: 'NETWORK' | 'ADCB1' | 'ADCB2') => {
    switch (table) {
      case 'ADV_REC':
        updateCashAdvanceReceived(id, updatedData.customer, updatedData.amount, updatedData.serial_no);
        break;
      case 'ADV_SET':
        updateCashAdvanceSettled(id, updatedData.customer, updatedData.amount, updatedData.invoice_no);
        break;
      case 'CASH_REC':
        updateCashReceipt(id, updatedData.customer, updatedData.invoice_no, updatedData.amount, updatedData.notes);
        break;
      case 'BANK_TRANSFER':
        updateBankTransfer(id, updatedData.customer, updatedData.invoice_no, updatedData.amount);
        break;
      case 'DISCOUNT':
        updateDiscount(id, updatedData.invoice_no, updatedData.customer, updatedData.salesman, updatedData.total_amount, updatedData.discount_amount);
        break;
      case 'CARDS':
        if (cardMachine === 'ADCB1') {
          updateAdcb1Card(id, updatedData.invoice_no, updatedData.approval_code, updatedData.amount);
        } else if (cardMachine === 'ADCB2') {
          updateAdcb2Card(id, updatedData.invoice_no, updatedData.approval_code, updatedData.amount);
        } else {
          updateNetworkCard(id, updatedData.invoice_no, updatedData.approval_code, updatedData.amount);
        }
        break;
      case 'PURCHASES':
        updateCashPurchase(id, updatedData.supplier, updatedData.invoice_no, updatedData.amount, updatedData.type, updatedData.notes);
        break;
      case 'EXPENSES':
        updateOtherExpense(id, updatedData.category, updatedData.description, updatedData.amount, updatedData.car_details);
        break;
      case 'PENDING_SETTLED':
        updatePendingSettled(
          id,
          updatedData.customer,
          updatedData.invoice_no,
          updatedData.salesman,
          updatedData.amount,
          updatedData.date,
          updatedData.pending_entry_id,
          updatedData.original_pending_amount,
          updatedData.notes
        );
        break;
    }
    setEditingEntry(null);
  };

  const normalizeTab = (tab?: string): TableTab => {
    if (!tab) return 'ADV_REC';
    if (tab.includes('ADV_REC')) return 'ADV_REC';
    if (tab.includes('ADV_SET')) return 'ADV_SET';
    if (tab.includes('CASH_REC')) return 'CASH_REC';
    if (tab.includes('DISCOUNT')) return 'DISCOUNT';
    if (tab.includes('CARDS')) return 'CARDS';
    if (tab.includes('PURCHASES')) return 'PURCHASES';
    if (tab.includes('EXPENSES')) return 'EXPENSES';
    if (tab.includes('BANK_TRANSFER')) return 'BANK_TRANSFER';
    if (tab.includes('PENDING_SETTLED')) return 'PENDING_SETTLED';
    return (tab as TableTab) || 'ADV_REC';
  };

  const [activeTab, setActiveTabState] = useState<TableTab>(() => normalizeTab(initialTab));
  const isClosed = currentClosing.status === 'CLOSED';

  useEffect(() => {
    if (initialTab) {
      setActiveTabState(normalizeTab(initialTab));
    }
  }, [initialTab]);

  const handleSelectTab = (tab: TableTab) => {
    setActiveTabState(tab);
    onTabChange?.(tab);
  };

  // Local Form States
  // Advance Received
  const [advRecCust, setAdvRecCust] = useState('');
  const [advRecAmt, setAdvRecAmt] = useState('');
  const [advRecSerial, setAdvRecSerial] = useState('');

  // Advance Settled
  const [advSetCust, setAdvSetCust] = useState('');
  const [advSetAmt, setAdvSetAmt] = useState('');
  const [advSetInv, setAdvSetInv] = useState('');
  const [advSetPendingId, setAdvSetPendingId] = useState<string | undefined>(undefined);
  const [advSetMode, setAdvSetMode] = useState<'PENDING' | 'NEW'>('PENDING');
  const [selectedAdvInvoiceIds, setSelectedAdvInvoiceIds] = useState<string[]>([]);
  const [selectedSingleAdvInvoice, setSelectedSingleAdvInvoice] = useState<PendingInvoiceItem | null>(null);

  // Cash Receipts (Credit Invoices)
  const [recCust, setRecCust] = useState('');
  const [recInv, setRecInv] = useState('');
  const [recAmt, setRecAmt] = useState('');
  const [recNotes, setRecNotes] = useState('');

  // Bank Transfer
  const [btCust, setBtCust] = useState('');
  const [btInv, setBtInv] = useState('');
  const [btAmt, setBtAmt] = useState('');
  const [btPendingId, setBtPendingId] = useState<string | undefined>(undefined);
  const [btMode, setBtMode] = useState<'PENDING' | 'NEW'>('PENDING');
  const [selectedBtInvoiceIds, setSelectedBtInvoiceIds] = useState<string[]>([]);
  const [selectedSingleBtInvoice, setSelectedSingleBtInvoice] = useState<PendingInvoiceItem | null>(null);

  // Discount (default customer "CASH", optional salesman)
  const [discInv, setDiscInv] = useState('');
  const [discCust, setDiscCust] = useState('CASH');
  const [discSalesman, setDiscSalesman] = useState('');
  const [discTotal, setDiscTotal] = useState('');
  const [discAmt, setDiscAmt] = useState('');

  // Cards (Amount first, approval code optional, no invoice number)
  const [cardMachine, setCardMachine] = useState<'NETWORK' | 'ADCB1' | 'ADCB2'>('NETWORK');
  const [cardApproval, setCardApproval] = useState('');
  const [cardAmt, setCardAmt] = useState('');

  // Purchases
  const [purType, setPurType] = useState<'PURCHASE' | 'RETURN'>('PURCHASE');
  const [purSupplier, setPurSupplier] = useState('');
  const [purInv, setPurInv] = useState('');
  const [purAmt, setPurAmt] = useState('');
  const [purNotes, setPurNotes] = useState('');

  // Other Expenses
  const [expCategory, setExpCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [expDesc, setExpDesc] = useState('');
  const [expCar, setExpCar] = useState('');
  const [expAmt, setExpAmt] = useState('');

  // Pending Invoices Settled (optional salesman)
  const [settleCust, setSettleCust] = useState('');
  const [settleInv, setSettleInv] = useState('');
  const [settleSalesman, setSettleSalesman] = useState('');
  const [settleAmt, setSettleAmt] = useState('');
  const [settleDate, setSettleDate] = useState(currentClosing.date);
  const [settlePendingId, setSettlePendingId] = useState<string | undefined>(undefined);
  const [settleOrigAmt, setSettleOrigAmt] = useState<number | undefined>(undefined);
  const [settleNotes, setSettleNotes] = useState('');
  const [selectedInvoiceIds, setSelectedInvoiceIds] = useState<string[]>([]);
  const [selectedSingleSettleInvoice, setSelectedSingleSettleInvoice] = useState<PendingInvoiceItem | null>(null);

  // Shared Helper: Query all open pending invoices across current and previous closings
  const allOpenPendingInvoices = useMemo((): PendingInvoiceItem[] => {
    const results: PendingInvoiceItem[] = [];

    // Collect from current closing
    (currentClosing.pending_customer_entries || []).forEach(p => {
      const cust = String(p.customer || '').trim();
      if (p.amount > 0.001) {
        const settledCash = (currentClosing.pending_settled_entries || [])
          .filter(s => s.pending_entry_id === p.id || (s.invoice_no === p.invoice_no && s.customer.toLowerCase() === cust.toLowerCase()))
          .reduce((sum, s) => sum + s.amount, 0);

        const settledAdv = (currentClosing.cash_advance_settled_entries || [])
          .filter(s => s.invoice_no === p.invoice_no && s.customer.toLowerCase() === cust.toLowerCase())
          .reduce((sum, s) => sum + s.amount, 0);

        const totalSettled = settledCash + settledAdv;

        results.push({
          id: p.id,
          date: p.date,
          invoice_no: p.invoice_no,
          customer: cust,
          salesman: p.salesman || '',
          notes: p.notes,
          amount: p.amount + totalSettled,
          settledSoFar: totalSettled,
          remainingAmount: p.amount
        });
      }
    });

    // Also check previous closings if not already in results
    closings.forEach(c => {
      if (c.id === currentClosing.id) return;
      (c.pending_customer_entries || []).forEach(p => {
        const cust = String(p.customer || '').trim();
        if (p.amount > 0.001 && !results.some(r => r.invoice_no === p.invoice_no)) {
          const settledCash = (currentClosing.pending_settled_entries || [])
            .filter(s => s.invoice_no === p.invoice_no && s.customer.toLowerCase() === cust.toLowerCase())
            .reduce((sum, s) => sum + s.amount, 0);

          const settledAdv = (currentClosing.cash_advance_settled_entries || [])
            .filter(s => s.invoice_no === p.invoice_no && s.customer.toLowerCase() === cust.toLowerCase())
            .reduce((sum, s) => sum + s.amount, 0);

          const totalSettled = settledCash + settledAdv;
          const rem = Math.max(0, p.amount - totalSettled);
          if (rem > 0.001) {
            results.push({
              id: p.id,
              date: p.date,
              invoice_no: p.invoice_no,
              customer: cust,
              salesman: p.salesman || '',
              notes: p.notes,
              amount: p.amount,
              settledSoFar: totalSettled,
              remainingAmount: rem
            });
          }
        }
      });
    });

    return results;
  }, [currentClosing, closings]);

  // Exact matching for specific chosen customer name (prevents mixing e.g. Timoor-01 and Timoor-02)
  const openPendingInvoicesForCustomer = useMemo(() => {
    if (!settleCust.trim()) return [];
    const target = settleCust.trim().toLowerCase();
    return allOpenPendingInvoices.filter(i => i.customer.trim().toLowerCase() === target);
  }, [settleCust, allOpenPendingInvoices]);

  const openPendingInvoicesForAdvCustomer = useMemo(() => {
    if (!advSetCust.trim()) return [];
    const target = advSetCust.trim().toLowerCase();
    return allOpenPendingInvoices.filter(i => i.customer.trim().toLowerCase() === target);
  }, [advSetCust, allOpenPendingInvoices]);

  const openPendingInvoicesForBtCustomer = useMemo(() => {
    if (!btCust.trim()) return [];
    const target = btCust.trim().toLowerCase();
    return allOpenPendingInvoices.filter(i => i.customer.trim().toLowerCase() === target);
  }, [btCust, allOpenPendingInvoices]);

  // Settle Tab Multi-select
  const toggleSelectInvoice = (invId: string) => {
    setSelectedInvoiceIds(prev =>
      prev.includes(invId) ? prev.filter(id => id !== invId) : [...prev, invId]
    );
  };

  const handleSelectAllInvoices = () => {
    if (selectedInvoiceIds.length === openPendingInvoicesForCustomer.length) {
      setSelectedInvoiceIds([]);
    } else {
      setSelectedInvoiceIds(openPendingInvoicesForCustomer.map(i => i.id));
    }
  };

  const selectedInvoices = useMemo(() => {
    return openPendingInvoicesForCustomer.filter(inv => selectedInvoiceIds.includes(inv.id));
  }, [openPendingInvoicesForCustomer, selectedInvoiceIds]);

  const totalSelectedAmount = useMemo(() => {
    return selectedInvoices.reduce((sum, inv) => sum + inv.remainingAmount, 0);
  }, [selectedInvoices]);

  const handleSettleSelectedInvoices = () => {
    if (selectedInvoices.length === 0 || isClosed) return;

    addMultiplePendingSettled(
      selectedInvoices.map(inv => ({
        customer: inv.customer,
        invoice_no: inv.invoice_no,
        salesman: inv.salesman,
        amount: inv.remainingAmount,
        date: normalizeDateToISO(inv.date, currentClosing.date),
        pending_entry_id: inv.id,
        original_pending_amount: inv.amount,
        notes: 'Settled from pending list'
      }))
    );

    setSelectedInvoiceIds([]);
    setSelectedSingleSettleInvoice(null);
    setSettleCust('');
    setSettleInv('');
    setSettleAmt('');
    setSettlePendingId(undefined);
    setSettleOrigAmt(undefined);
    setSettleNotes('');
    settleFirstRef.current?.focus();
  };

  const selectPendingInvoiceToSettle = (inv: PendingInvoiceItem) => {
    setSelectedSingleSettleInvoice(inv);
    setSettleCust(inv.customer);
    setSettleInv(inv.invoice_no);
    setSettleSalesman(inv.salesman || '');
    setSettleDate(normalizeDateToISO(inv.date, currentClosing.date));
    setSettlePendingId(inv.id);
    setSettleOrigAmt(inv.amount);
    setSettleAmt(inv.remainingAmount > 0 ? inv.remainingAmount.toString() : inv.amount.toString());
  };

  // Advance Settled Multi-select & single select
  const toggleSelectAdvInvoice = (invId: string) => {
    setSelectedAdvInvoiceIds(prev =>
      prev.includes(invId) ? prev.filter(id => id !== invId) : [...prev, invId]
    );
  };

  const handleSelectAllAdvInvoices = () => {
    if (selectedAdvInvoiceIds.length === openPendingInvoicesForAdvCustomer.length) {
      setSelectedAdvInvoiceIds([]);
    } else {
      setSelectedAdvInvoiceIds(openPendingInvoicesForAdvCustomer.map(i => i.id));
    }
  };

  const selectedAdvInvoices = useMemo(() => {
    return openPendingInvoicesForAdvCustomer.filter(inv => selectedAdvInvoiceIds.includes(inv.id));
  }, [openPendingInvoicesForAdvCustomer, selectedAdvInvoiceIds]);

  const handleSettleSelectedAdvInvoices = () => {
    if (selectedAdvInvoices.length === 0 || isClosed) return;
    selectedAdvInvoices.forEach(inv => {
      addCashAdvanceSettled(inv.customer, inv.remainingAmount, inv.invoice_no, inv.id);
    });
    setSelectedAdvInvoiceIds([]);
    setSelectedSingleAdvInvoice(null);
    setAdvSetCust('');
    setAdvSetInv('');
    setAdvSetAmt('');
    setAdvSetPendingId(undefined);
    advSetFirstRef.current?.focus();
  };

  const selectSingleAdvInvoice = (inv: PendingInvoiceItem) => {
    setSelectedSingleAdvInvoice(inv);
    setAdvSetCust(inv.customer);
    setAdvSetInv(inv.invoice_no);
    setAdvSetPendingId(inv.id);
    setAdvSetAmt(inv.remainingAmount.toString());
  };

  // Bank Transfer Multi-select & single select
  const toggleSelectBtInvoice = (invId: string) => {
    setSelectedBtInvoiceIds(prev =>
      prev.includes(invId) ? prev.filter(id => id !== invId) : [...prev, invId]
    );
  };

  const handleSelectAllBtInvoices = () => {
    if (selectedBtInvoiceIds.length === openPendingInvoicesForBtCustomer.length) {
      setSelectedBtInvoiceIds([]);
    } else {
      setSelectedBtInvoiceIds(openPendingInvoicesForBtCustomer.map(i => i.id));
    }
  };

  const selectedBtInvoices = useMemo(() => {
    return openPendingInvoicesForBtCustomer.filter(inv => selectedBtInvoiceIds.includes(inv.id));
  }, [openPendingInvoicesForBtCustomer, selectedBtInvoiceIds]);

  const handleSettleSelectedBtInvoices = () => {
    if (selectedBtInvoices.length === 0 || isClosed) return;
    selectedBtInvoices.forEach(inv => {
      addBankTransfer(inv.customer, inv.invoice_no, inv.remainingAmount, inv.id);
    });
    setSelectedBtInvoiceIds([]);
    setSelectedSingleBtInvoice(null);
    setBtCust('');
    setBtInv('');
    setBtAmt('');
    setBtPendingId(undefined);
    btFirstRef.current?.focus();
  };

  const selectSingleBtInvoice = (inv: PendingInvoiceItem) => {
    setSelectedSingleBtInvoice(inv);
    setBtCust(inv.customer);
    setBtInv(inv.invoice_no);
    setBtPendingId(inv.id);
    setBtAmt(inv.remainingAmount.toString());
  };

  const tabsConfig: Array<{ id: TableTab; label: string; count?: number; icon: any }> = [
    { id: 'ADV_REC', label: 'Cash Advance Received', count: currentClosing.cash_advance_received_entries?.length, icon: Receipt },
    { id: 'ADV_SET', label: 'Cash Advance Settled', count: currentClosing.cash_advance_settled_entries?.length, icon: FileCheck },
    { id: 'CASH_REC', label: 'Cash Receipts', count: currentClosing.cash_receipt_entries?.length, icon: Landmark },
    { id: 'BANK_TRANSFER', label: 'Bank Transfers', count: currentClosing.bank_transfer_entries?.length, icon: Landmark },
    { id: 'DISCOUNT', label: 'Discounts & Tips', count: currentClosing.discount_entries?.length, icon: Percent },
    { id: 'CARDS', label: 'Card Payments', count: (currentClosing.card_network_entries?.length || 0) + (currentClosing.card_adcb1_entries?.length || 0) + (currentClosing.card_adcb2_entries?.length || 0), icon: CreditCard },
    { id: 'PURCHASES', label: 'Purchases & Settlements', count: currentClosing.purchases_entries?.length, icon: ShoppingBag },
    { id: 'EXPENSES', label: 'Other Expenses', count: currentClosing.other_expenses_entries?.length, icon: Coins },
    { id: 'PENDING_SETTLED', label: 'Pending Invoices Settled', count: currentClosing.pending_settled_entries?.length, icon: CheckCircle2 }
  ];

  return (
    <div className="space-y-6 pb-20 animate-in fade-in duration-300">
      {/* Header */}
      <GlassSurface
        variant="card"
        className="p-6 sm:p-8 space-y-1"
      >
        <div className="text-[11px] uppercase font-bold tracking-widest text-apple-gray-400">
          Statement Itemized Details
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-apple-gray-900 dark:text-apple-gray-100 tracking-tight flex items-center gap-2.5">
          <TableProperties className="text-apple-blue" />
          <span>Statement Data Tables</span>
        </h1>
        <p className="text-xs sm:text-sm text-apple-gray-500 dark:text-apple-gray-400 mt-1">
          Detailed itemized data feeding into the Daily Statement: Advances, Purchases, Receipts, Expenses, Discounts, Cards, Bank Transfers & Pending Invoice Settlements
        </p>
      </GlassSurface>

      {/* Tabs Row (Segmented Cupertino Styling) */}
      <div className="bg-white/80 dark:bg-[#161618]/80 backdrop-blur-md rounded-[20px] p-2 border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino-sm flex flex-wrap gap-1.5 text-xs font-bold">
        {tabsConfig.map(t => {
          const Icon = t.icon;
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => handleSelectTab(t.id)}
              className={`px-3.5 py-2.5 rounded-cupertino-btn flex items-center gap-2 transition-all active:scale-[0.98] ${
                isActive
                  ? 'bg-apple-blue text-white shadow-cupertino-sm font-bold'
                  : 'bg-transparent text-apple-gray-700 dark:text-apple-gray-300 hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
              }`}
            >
              <Icon size={14} />
              <span>{t.label}</span>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono tabular-nums ${
                  isActive
                    ? 'bg-white/20 text-white'
                    : 'bg-black/[0.06] dark:bg-white/[0.08] text-apple-gray-600 dark:text-apple-300'
                }`}
              >
                {t.count || 0}
              </span>
            </button>
          );
        })}
      </div>

      {/* TAB: Cash Advance Received */}
      {activeTab === 'ADV_REC' && (
        <div className="rounded-[24px] bg-white dark:bg-[#161618] p-6 border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-apple-gray-100 dark:border-apple-gray-800">
            <div>
              <h3 className="text-base font-bold text-apple-gray-900 dark:text-apple-gray-100">
                Cash Advance Received Table
              </h3>
              <p className="text-xs text-apple-gray-500">
                Customer cash advance amounts received today with receipt book serial numbers
              </p>
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold text-apple-gray-400 block">Total Received</span>
              <span className="text-lg font-mono font-bold text-apple-blue">
                +{formatAED(currentClosing.cash_advance_received)}
              </span>
            </div>
          </div>

          {!isClosed && (
            <form
              onSubmit={e => {
                e.preventDefault();
                const amt = parseFloat(advRecAmt);
                if (amt > 0 && advRecCust.trim()) {
                  addCashAdvanceReceived(advRecCust, amt, advRecSerial);
                  setAdvRecCust('');
                  setAdvRecAmt('');
                  setAdvRecSerial('');
                  advRecFirstRef.current?.focus();
                }
              }}
              className="p-4 bg-apple-gray-50 dark:bg-apple-gray-950 rounded-2xl border space-y-3"
            >
              <span className="text-xs font-bold text-apple-gray-700 dark:text-apple-300 block">
                Record New Customer Cash Advance
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">Customer Name *</label>
                  <input
                    ref={advRecFirstRef}
                    type="text"
                    required
                    list="cust-advrec"
                    placeholder="Customer Name"
                    value={advRecCust}
                    onChange={e => setAdvRecCust(e.target.value)}
                    className="w-full h-9 px-3 rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-white dark:bg-apple-gray-900 font-semibold"
                  />
                  <datalist id="cust-advrec">
                    {savedCustomers.map((c, i) => (
                      <option key={i} value={c} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">Amount (AED) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    placeholder="0.00"
                    value={advRecAmt}
                    onChange={e => setAdvRecAmt(e.target.value)}
                    className="w-full h-9 px-3 font-mono font-bold rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-white dark:bg-apple-gray-900"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">Receipt Book Serial No</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="e.g. REC-1042"
                      value={advRecSerial}
                      onChange={e => setAdvRecSerial(e.target.value)}
                      className="w-full h-9 px-3 rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-white dark:bg-apple-gray-900"
                    />
                    <button
                      type="submit"
                      className="px-4 h-9 bg-apple-blue text-white font-bold rounded-xl hover:bg-apple-blue-hover text-xs shadow-apple active:scale-95 transition-all"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>
            </form>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-apple-gray-50 dark:bg-apple-gray-950 font-sans uppercase font-bold text-apple-gray-500 border-b">
                <tr>
                  <th className="p-3">Customer Name</th>
                  <th className="p-3">Receipt Serial No</th>
                  <th className="p-3 text-right">Amount (AED)</th>
                  {!isClosed && <th className="p-3 text-center">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-apple-gray-100 dark:divide-apple-gray-800">
                {(currentClosing.cash_advance_received_entries || []).map(e => (
                  <tr key={e.id}>
                    <td className="p-3 font-sans font-bold">{e.customer}</td>
                    <td className="p-3">{e.serial_no}</td>
                    <td className="p-3 text-right font-bold text-apple-blue">+{formatAED(e.amount)}</td>
                    {!isClosed && (
                      <td className="p-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => setEditingEntry({ table: 'ADV_REC', id: e.id, data: { ...e } })}
                            className="p-1 text-apple-gray-400 hover:text-apple-blue transition-colors"
                            title="Edit Entry"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeCashAdvanceReceived(e.id)}
                            className="p-1 text-apple-gray-400 hover:text-apple-red transition-colors"
                            title="Delete Entry"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: Cash Advance Settled */}
      {activeTab === 'ADV_SET' && (
        <div className="rounded-[24px] bg-white dark:bg-[#161618] p-6 border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-apple-gray-100 dark:border-apple-gray-800">
            <div>
              <h3 className="text-base font-bold text-apple-gray-900 dark:text-apple-gray-100">
                Cash Advance Settled Table
              </h3>
              <p className="text-xs text-apple-gray-500">
                Customer advances settled today against open pending invoices or new invoices
              </p>
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold text-apple-gray-400 block">Total Settled</span>
              <span className="text-lg font-mono font-bold text-apple-red">
                {formatAED(currentClosing.cash_advance_settled)}
              </span>
            </div>
          </div>

          {!isClosed && (
            <div className="p-4 bg-apple-gray-50 dark:bg-apple-gray-950 rounded-2xl border space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-bold text-apple-gray-700 dark:text-apple-300 block">
                    Record Cash Advance Settled Today
                  </span>
                  <span className="text-[11px] text-apple-gray-500">
                    Settle against open pending customer invoices or record against a new invoice.
                  </span>
                </div>

                <div className="flex items-center gap-1.5 p-1 bg-black/[0.04] dark:bg-white/[0.06] rounded-xl self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={() => setAdvSetMode('PENDING')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                      advSetMode === 'PENDING'
                        ? 'bg-apple-blue text-white shadow-apple-xs'
                        : 'text-apple-gray-600 dark:text-apple-gray-300 hover:text-apple-blue'
                    }`}
                  >
                    Settle Pending Invoices
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAdvSetMode('NEW');
                      setAdvSetPendingId(undefined);
                      setSelectedSingleAdvInvoice(null);
                    }}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                      advSetMode === 'NEW'
                        ? 'bg-apple-blue text-white shadow-apple-xs'
                        : 'text-apple-gray-600 dark:text-apple-gray-300 hover:text-apple-blue'
                    }`}
                  >
                    Enter New Invoice
                  </button>
                </div>
              </div>

              {/* Mode 1: Settle Open Pending Invoices */}
              {advSetMode === 'PENDING' && (
                <div className="space-y-4 pt-1">
                  <CustomerPendingPicker
                    allPendingInvoices={allOpenPendingInvoices}
                    selectedCustomer={advSetCust}
                    onSelectCustomer={cust => {
                      setAdvSetCust(cust);
                      setSelectedAdvInvoiceIds([]);
                    }}
                    onClearCustomer={() => {
                      setAdvSetCust('');
                      setSelectedAdvInvoiceIds([]);
                    }}
                    savedCustomers={savedCustomers}
                    disabled={isClosed}
                    label="Select Customer First"
                    placeholder="Search customer (e.g. TIMOOR)..."
                  />

                  {advSetCust.trim() && (
                    <div className="pt-1">
                      <PendingInvoiceTiles
                        customerName={advSetCust}
                        invoices={openPendingInvoicesForAdvCustomer}
                        selectedIds={selectedAdvInvoiceIds}
                        onToggleSelect={toggleSelectAdvInvoice}
                        onSelectAll={handleSelectAllAdvInvoices}
                        onDeselectAll={() => setSelectedAdvInvoiceIds([])}
                        onSettleSingle={(inv, amount) => {
                          addCashAdvanceSettled(inv.customer, amount, inv.invoice_no, inv.id);
                        }}
                        onBulkSettle={items => {
                          items.forEach(({ inv, amount }) => {
                            addCashAdvanceSettled(inv.customer, amount, inv.invoice_no, inv.id);
                          });
                          setSelectedAdvInvoiceIds([]);
                        }}
                        actionTitle="Settle Adv"
                        isClosed={isClosed}
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Mode 2: Enter New Invoice Form */}
              {advSetMode === 'NEW' && (
                <form
                  onSubmit={e => {
                    e.preventDefault();
                    const amt = parseFloat(advSetAmt);
                    if (amt > 0 && advSetCust.trim()) {
                      addCashAdvanceSettled(advSetCust.trim(), amt, advSetInv.trim() || undefined);
                      setAdvSetCust('');
                      setAdvSetAmt('');
                      setAdvSetInv('');
                      advSetFirstRef.current?.focus();
                    }
                  }}
                  className="pt-2 border-t border-black/[0.06] dark:border-white/[0.08]"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">Customer Name *</label>
                      <input
                        ref={advSetFirstRef}
                        type="text"
                        required
                        list="cust-advset-new"
                        placeholder="Customer Name"
                        value={advSetCust}
                        onChange={e => setAdvSetCust(e.target.value)}
                        className="w-full h-9 px-3 rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-white dark:bg-apple-gray-900 font-semibold"
                      />
                      <datalist id="cust-advset-new">
                        {savedCustomers.map((c, i) => (
                          <option key={i} value={c} />
                        ))}
                      </datalist>
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">Invoice Number *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. 41609"
                        value={advSetInv}
                        onChange={e => setAdvSetInv(e.target.value)}
                        className="w-full h-9 px-3 rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-white dark:bg-apple-gray-900 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">Amount (AED) *</label>
                      <div className="flex gap-2">
                        <input
                          type="number"
                          step="0.01"
                          min="0.01"
                          required
                          placeholder="0.00"
                          value={advSetAmt}
                          onChange={e => setAdvSetAmt(e.target.value)}
                          className="w-full h-9 px-3 font-mono font-bold rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-white dark:bg-apple-gray-900"
                        />
                        <button
                          type="submit"
                          disabled={!advSetCust.trim() || !advSetAmt}
                          className="px-4 h-9 bg-apple-blue disabled:opacity-50 text-white font-bold rounded-xl hover:bg-apple-blue-hover text-xs shadow-apple active:scale-95 transition-all flex items-center justify-center gap-1.5 shrink-0"
                        >
                          <Plus size={14} />
                          <span>Add</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </form>
              )}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-apple-gray-50 dark:bg-apple-gray-950 font-sans uppercase font-bold text-apple-gray-500 border-b">
                <tr>
                  <th className="p-3">Customer Name</th>
                  <th className="p-3">Settled Invoice No</th>
                  <th className="p-3 text-right">Amount (AED)</th>
                  {!isClosed && <th className="p-3 text-center">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-apple-gray-100 dark:divide-apple-gray-800">
                {(currentClosing.cash_advance_settled_entries || []).map(e => (
                  <tr key={e.id}>
                    <td className="p-3 font-sans font-bold">{e.customer}</td>
                    <td className="p-3">{e.invoice_no}</td>
                    <td className="p-3 text-right font-bold text-apple-red">{formatAED(e.amount)}</td>
                    {!isClosed && (
                      <td className="p-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => setEditingEntry({ table: 'ADV_SET', id: e.id, data: { ...e } })}
                            className="p-1 text-apple-gray-400 hover:text-apple-blue transition-colors"
                            title="Edit Entry"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeCashAdvanceSettled(e.id)}
                            className="p-1 text-apple-gray-400 hover:text-apple-red transition-colors"
                            title="Delete Entry"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: Cash Receipts against Credit Invoices */}
      {activeTab === 'CASH_REC' && (
        <div className="rounded-[24px] bg-white dark:bg-[#161618] p-6 border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-apple-gray-100 dark:border-apple-gray-800">
            <div>
              <h3 className="text-base font-bold text-apple-gray-900 dark:text-apple-gray-100">
                Cash Receipts Table (Credit Invoices Received)
              </h3>
              <p className="text-xs text-apple-gray-500">
                Customer cash received against credit invoices: Customer Name, Invoice Number & Amount
              </p>
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold text-apple-gray-400 block">Total Receipts</span>
              <span className="text-lg font-mono font-bold text-apple-blue">
                +{formatAED(currentClosing.cash_receipts)}
              </span>
            </div>
          </div>

          {!isClosed && (
            <form
              onSubmit={e => {
                e.preventDefault();
                const amt = parseFloat(recAmt);
                if (amt > 0 && recCust.trim()) {
                  addCashReceipt(recCust, recInv, amt, recNotes);
                  setRecCust('');
                  setRecInv('');
                  setRecAmt('');
                  setRecNotes('');
                  recFirstRef.current?.focus();
                }
              }}
              className="p-4 bg-apple-gray-50 dark:bg-apple-gray-950 rounded-2xl border space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">Customer Name *</label>
                  <input
                    ref={recFirstRef}
                    type="text"
                    required
                    list="cust-cashrec"
                    placeholder="Customer Name"
                    value={recCust}
                    onChange={e => setRecCust(e.target.value)}
                    className="w-full h-9 px-3 rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-white dark:bg-apple-gray-900 font-semibold"
                  />
                  <datalist id="cust-cashrec">
                    {savedCustomers.map((c, i) => (
                      <option key={i} value={c} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">Invoice Number *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 41820"
                    value={recInv}
                    onChange={e => setRecInv(e.target.value)}
                    className="w-full h-9 px-3 rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-white dark:bg-apple-gray-900"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">Amount (AED) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    placeholder="0.00"
                    value={recAmt}
                    onChange={e => setRecAmt(e.target.value)}
                    className="w-full h-9 px-3 font-mono font-bold rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-white dark:bg-apple-gray-900"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">Notes / Description</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Optional notes"
                      value={recNotes}
                      onChange={e => setRecNotes(e.target.value)}
                      className="w-full h-9 px-3 rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-white dark:bg-apple-gray-900"
                    />
                    <button
                      type="submit"
                      className="px-4 h-9 bg-apple-blue text-white font-bold rounded-xl hover:bg-apple-blue-hover text-xs shadow-apple active:scale-95 transition-all"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>
            </form>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-apple-gray-50 dark:bg-apple-gray-950 font-sans uppercase font-bold text-apple-gray-500 border-b">
                <tr>
                  <th className="p-3">Customer Name</th>
                  <th className="p-3">Invoice Number</th>
                  <th className="p-3">Notes</th>
                  <th className="p-3 text-right">Amount (AED)</th>
                  {!isClosed && <th className="p-3 text-center">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-apple-gray-100 dark:divide-apple-gray-800">
                {(currentClosing.cash_receipt_entries || []).map(e => (
                  <tr key={e.id}>
                    <td className="p-3 font-sans font-bold">{e.customer}</td>
                    <td className="p-3 font-bold">{e.invoice_no}</td>
                    <td className="p-3 font-sans text-apple-gray-500">{e.notes || '-'}</td>
                    <td className="p-3 text-right font-bold text-apple-blue">+{formatAED(e.amount)}</td>
                    {!isClosed && (
                      <td className="p-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => setEditingEntry({ table: 'CASH_REC', id: e.id, data: { ...e } })}
                            className="p-1 text-apple-gray-400 hover:text-apple-blue transition-colors"
                            title="Edit Entry"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeCashReceipt(e.id)}
                            className="p-1 text-apple-gray-400 hover:text-apple-red transition-colors"
                            title="Delete Entry"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: Bank Transfers */}
      {activeTab === 'BANK_TRANSFER' && (
        <div className="rounded-[24px] bg-white dark:bg-[#161618] p-6 border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-apple-gray-100 dark:border-apple-gray-800">
            <div>
              <h3 className="text-base font-bold text-apple-gray-900 dark:text-apple-gray-100">
                Bank Transfer Received Table
              </h3>
              <p className="text-xs text-apple-gray-500">
                Direct customer bank transfers against open pending invoices or new invoices
              </p>
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold text-apple-gray-400 block">Total Bank Transfers</span>
              <span className="text-lg font-mono font-bold text-apple-blue">
                {formatAED(currentClosing.bank_transfer)}
              </span>
            </div>
          </div>

          {!isClosed && (
            <div className="p-4 bg-apple-gray-50 dark:bg-apple-gray-950 rounded-2xl border space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-bold text-apple-gray-700 dark:text-apple-300 block">
                    Record Bank Transfer Received Today
                  </span>
                  <span className="text-[11px] text-apple-gray-500">
                    Direct customer bank transfers against open pending invoices or new invoices.
                  </span>
                </div>

                <div className="flex items-center gap-1.5 p-1 bg-black/[0.04] dark:bg-white/[0.06] rounded-xl self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={() => setBtMode('PENDING')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                      btMode === 'PENDING'
                        ? 'bg-apple-blue text-white shadow-apple-xs'
                        : 'text-apple-gray-600 dark:text-apple-gray-300 hover:text-apple-blue'
                    }`}
                  >
                    Settle Pending Invoices
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBtMode('NEW');
                      setBtPendingId(undefined);
                      setSelectedSingleBtInvoice(null);
                    }}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                      btMode === 'NEW'
                        ? 'bg-apple-blue text-white shadow-apple-xs'
                        : 'text-apple-gray-600 dark:text-apple-gray-300 hover:text-apple-blue'
                    }`}
                  >
                    Enter New Invoice
                  </button>
                </div>
              </div>

              {/* Mode 1: Settle Open Pending Invoices */}
              {btMode === 'PENDING' && (
                <div className="space-y-4 pt-1">
                  <CustomerPendingPicker
                    allPendingInvoices={allOpenPendingInvoices}
                    selectedCustomer={btCust}
                    onSelectCustomer={cust => {
                      setBtCust(cust);
                      setSelectedBtInvoiceIds([]);
                    }}
                    onClearCustomer={() => {
                      setBtCust('');
                      setSelectedBtInvoiceIds([]);
                    }}
                    savedCustomers={savedCustomers}
                    disabled={isClosed}
                    label="Select Customer First"
                    placeholder="Search customer (e.g. TIMOOR)..."
                  />

                  {btCust.trim() && (
                    <div className="pt-1">
                      <PendingInvoiceTiles
                        customerName={btCust}
                        invoices={openPendingInvoicesForBtCustomer}
                        selectedIds={selectedBtInvoiceIds}
                        onToggleSelect={toggleSelectBtInvoice}
                        onSelectAll={handleSelectAllBtInvoices}
                        onDeselectAll={() => setSelectedBtInvoiceIds([])}
                        onSettleSingle={(inv, amount) => {
                          addBankTransfer(inv.customer, inv.invoice_no, amount, inv.id);
                        }}
                        onBulkSettle={items => {
                          items.forEach(({ inv, amount }) => {
                            addBankTransfer(inv.customer, inv.invoice_no, amount, inv.id);
                          });
                          setSelectedBtInvoiceIds([]);
                        }}
                        actionTitle="Transfer"
                        isClosed={isClosed}
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Mode 2: Enter New Invoice Form */}
              {btMode === 'NEW' && (
                <form
                  onSubmit={e => {
                    e.preventDefault();
                    const amt = parseFloat(btAmt);
                    if (amt > 0 && btCust.trim()) {
                      addBankTransfer(btCust.trim(), btInv.trim() || 'N/A', amt);
                      setBtCust('');
                      setBtAmt('');
                      setBtInv('');
                      btFirstRef.current?.focus();
                    }
                  }}
                  className="pt-2 border-t border-black/[0.06] dark:border-white/[0.08]"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">Customer Name *</label>
                      <input
                        ref={btFirstRef}
                        type="text"
                        required
                        list="cust-bt-new"
                        placeholder="Customer Name"
                        value={btCust}
                        onChange={e => setBtCust(e.target.value)}
                        className="w-full h-9 px-3 rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-white dark:bg-apple-gray-900 font-semibold"
                      />
                      <datalist id="cust-bt-new">
                        {savedCustomers.map((c, i) => (
                          <option key={i} value={c} />
                        ))}
                      </datalist>
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">Invoice / Ref Number *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. 41412"
                        value={btInv}
                        onChange={e => setBtInv(e.target.value)}
                        className="w-full h-9 px-3 rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-white dark:bg-apple-gray-900 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">Amount (AED) *</label>
                      <div className="flex gap-2">
                        <input
                          type="number"
                          step="0.01"
                          min="0.01"
                          required
                          placeholder="0.00"
                          value={btAmt}
                          onChange={e => setBtAmt(e.target.value)}
                          className="w-full h-9 px-3 font-mono font-bold rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-white dark:bg-apple-gray-900"
                        />
                        <button
                          type="submit"
                          disabled={!btCust.trim() || !btAmt}
                          className="px-4 h-9 bg-apple-blue disabled:opacity-50 text-white font-bold rounded-xl hover:bg-apple-blue-hover text-xs shadow-apple active:scale-95 transition-all flex items-center justify-center gap-1.5 shrink-0"
                        >
                          <Plus size={14} />
                          <span>Add</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </form>
              )}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-apple-gray-50 dark:bg-apple-gray-950 font-sans uppercase font-bold text-apple-gray-500 border-b">
                <tr>
                  <th className="p-3">Customer Name</th>
                  <th className="p-3">Invoice Number</th>
                  <th className="p-3 text-right">Amount (AED)</th>
                  {!isClosed && <th className="p-3 text-center">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-apple-gray-100 dark:divide-apple-gray-800">
                {(currentClosing.bank_transfer_entries || []).map(e => (
                  <tr key={e.id}>
                    <td className="p-3 font-sans font-bold">{e.customer}</td>
                    <td className="p-3">{e.invoice_no}</td>
                    <td className="p-3 text-right font-bold text-apple-blue">{formatAED(e.amount)}</td>
                    {!isClosed && (
                      <td className="p-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => setEditingEntry({ table: 'BANK_TRANSFER', id: e.id, data: { ...e } })}
                            className="p-1 text-apple-gray-400 hover:text-apple-blue transition-colors"
                            title="Edit Entry"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeBankTransfer(e.id)}
                            className="p-1 text-apple-gray-400 hover:text-apple-red transition-colors"
                            title="Delete Entry"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: Discounts & Tips */}
      {activeTab === 'DISCOUNT' && (
        <div className="rounded-[24px] bg-white dark:bg-[#161618] p-6 border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-apple-gray-100 dark:border-apple-gray-800">
            <div>
              <h3 className="text-base font-bold text-apple-gray-900 dark:text-apple-gray-100">
                Discounts & Customer Tips Table
              </h3>
              <p className="text-xs text-apple-gray-500">
                Bill discounts given to customers. Supports negative amounts for customer tips (e.g. -10 AED reduces total discount).
              </p>
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold text-apple-gray-400 block">Net Discounts</span>
              <span className="text-lg font-mono font-bold text-apple-amber">
                {formatAED(currentClosing.discount_total)}
              </span>
            </div>
          </div>

          {!isClosed && (
            <form
              onSubmit={e => {
                e.preventDefault();
                const dAmt = parseFloat(discAmt);
                const tAmt = parseFloat(discTotal) || 0;
                if (!isNaN(dAmt) && dAmt !== 0 && discCust.trim()) {
                  addDiscount(discInv, discCust, discSalesman, tAmt, dAmt);
                  setDiscInv('');
                  setDiscCust('CASH');
                  setDiscSalesman('');
                  setDiscTotal('');
                  setDiscAmt('');
                  discFirstRef.current?.focus();
                }
              }}
              className="p-4 bg-apple-gray-50 dark:bg-apple-gray-950 rounded-2xl border space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
                <div>
                  <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">Invoice No</label>
                  <input
                    ref={discFirstRef}
                    type="text"
                    placeholder="e.g. 41674"
                    value={discInv}
                    onChange={e => setDiscInv(e.target.value)}
                    className="w-full h-9 px-3 rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-white dark:bg-apple-gray-900"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">Customer Name *</label>
                  <input
                    type="text"
                    required
                    list="cust-disc"
                    placeholder="Customer Name"
                    value={discCust}
                    onChange={e => setDiscCust(e.target.value)}
                    className="w-full h-9 px-3 rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-white dark:bg-apple-gray-900 font-semibold"
                  />
                  <datalist id="cust-disc">
                    {savedCustomers.map((c, i) => (
                      <option key={i} value={c} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">Salesman</label>
                  <select
                    value={discSalesman}
                    onChange={e => setDiscSalesman(e.target.value)}
                    className="w-full h-9 px-3 rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-white dark:bg-apple-gray-900 font-bold"
                  >
                    <option value="">-- No Salesman (None) --</option>
                    {savedSalesmen.map((s, i) => (
                      <option key={i} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">Total Bill (AED)</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={discTotal}
                    onChange={e => setDiscTotal(e.target.value)}
                    className="w-full h-9 px-3 font-mono rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-white dark:bg-apple-gray-900"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">
                    Discount (AED) <span className="font-normal text-[10px] text-apple-gray-400">(Negative for Tips)</span> *
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      step="0.01"
                      required
                      placeholder="e.g. 15 or -10"
                      value={discAmt}
                      onChange={e => setDiscAmt(e.target.value)}
                      className="w-full h-9 px-3 font-mono font-bold rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-white dark:bg-apple-gray-900"
                    />
                    <button
                      type="submit"
                      className="px-4 h-9 bg-apple-blue text-white font-bold rounded-xl hover:bg-apple-blue-hover text-xs shadow-apple active:scale-95 transition-all"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>
            </form>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-apple-gray-50 dark:bg-apple-gray-950 font-sans uppercase font-bold text-apple-gray-500 border-b">
                <tr>
                  <th className="p-3">Invoice No</th>
                  <th className="p-3">Customer</th>
                  <th className="p-3">Salesman</th>
                  <th className="p-3 text-right">Total Bill</th>
                  <th className="p-3 text-right">Discount / Tip (AED)</th>
                  {!isClosed && <th className="p-3 text-center">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-apple-gray-100 dark:divide-apple-gray-800">
                {(currentClosing.discount_entries || []).map(e => (
                  <tr key={e.id}>
                    <td className="p-3 font-bold">{e.invoice_no}</td>
                    <td className="p-3 font-sans font-bold">{e.customer}</td>
                    <td className="p-3 font-sans">{e.salesman || '-'}</td>
                    <td className="p-3 text-right">{formatAED(e.total_amount)}</td>
                    <td className={`p-3 text-right font-bold ${e.discount_amount < 0 ? 'text-apple-green' : 'text-apple-amber'}`}>
                      {formatAED(e.discount_amount, true)}
                      {e.discount_amount < 0 && <span className="ml-1 text-[10px] uppercase font-sans text-apple-green font-bold">(Tip)</span>}
                    </td>
                    {!isClosed && (
                      <td className="p-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => setEditingEntry({ table: 'DISCOUNT', id: e.id, data: { ...e } })}
                            className="p-1 text-apple-gray-400 hover:text-apple-blue transition-colors"
                            title="Edit Entry"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeDiscount(e.id)}
                            className="p-1 text-apple-gray-400 hover:text-apple-red transition-colors"
                            title="Delete Entry"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: Card Payments (Network / ADCB 1 / ADCB 2) */}
      {activeTab === 'CARDS' && (
        <div className="rounded-[24px] bg-white dark:bg-[#161618] p-6 border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-apple-gray-100 dark:border-apple-gray-800">
            <div>
              <h3 className="text-base font-bold text-apple-gray-900 dark:text-apple-gray-100">
                Card Payments Received (Network, ADCB 1 & ADCB 2)
              </h3>
              <p className="text-xs text-apple-gray-500">
                Card swiping machines reconciliation: Network Card, ADCB Machine 1 & ADCB Machine 2
              </p>
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold text-apple-gray-400 block">Total All Cards</span>
              {/* High-contrast styling to ensure complete visibility in dark mode */}
              <span className="text-xl font-mono font-black text-apple-gray-900 dark:text-white bg-apple-gray-100 dark:bg-apple-gray-800 px-3 py-1 rounded-xl inline-block">
                {formatAED(currentClosing.card_payments_total)}
              </span>
            </div>
          </div>

          {/* Prominent, Bigger POS Machine Selector Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => setCardMachine('NETWORK')}
              className={`p-4 rounded-2xl border text-left transition-all relative flex flex-col justify-between ${
                cardMachine === 'NETWORK'
                  ? 'border-apple-blue bg-apple-blue/10 dark:bg-apple-blue/20 ring-2 ring-apple-blue shadow-cupertino-sm'
                  : 'border-black/[0.08] dark:border-white/[0.08] bg-apple-gray-50/80 dark:bg-[#1f1f22] hover:border-apple-blue/40'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-apple-gray-900 dark:text-apple-gray-100 flex items-center gap-2">
                  <CreditCard size={18} className="text-apple-blue" />
                  <span>Network Card</span>
                </span>
                {cardMachine === 'NETWORK' && (
                  <CheckCircle2 size={16} className="text-apple-blue shrink-0" />
                )}
              </div>
              <div className="mt-3">
                <span className="text-[10px] uppercase font-bold text-apple-gray-400 block">Total Recorded</span>
                <span className="text-lg font-mono font-bold text-apple-blue">
                  {formatAED(currentClosing.card_network_total)}
                </span>
                <span className="text-[10px] text-apple-gray-400 font-mono block mt-0.5">
                  {(currentClosing.card_network_entries || []).length} transactions
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setCardMachine('ADCB1')}
              className={`p-4 rounded-2xl border text-left transition-all relative flex flex-col justify-between ${
                cardMachine === 'ADCB1'
                  ? 'border-emerald-500 bg-emerald-500/10 dark:bg-emerald-500/20 ring-2 ring-emerald-500 shadow-cupertino-sm'
                  : 'border-black/[0.08] dark:border-white/[0.08] bg-apple-gray-50/80 dark:bg-[#1f1f22] hover:border-emerald-500/40'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-apple-gray-900 dark:text-apple-gray-100 flex items-center gap-2">
                  <CreditCard size={18} className="text-emerald-600 dark:text-emerald-400" />
                  <span>ADCB 1 Machine</span>
                </span>
                {cardMachine === 'ADCB1' && (
                  <CheckCircle2 size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                )}
              </div>
              <div className="mt-3">
                <span className="text-[10px] uppercase font-bold text-apple-gray-400 block">Total Recorded</span>
                <span className="text-lg font-mono font-bold text-emerald-600 dark:text-emerald-400">
                  {formatAED(currentClosing.card_adcb1_total)}
                </span>
                <span className="text-[10px] text-apple-gray-400 font-mono block mt-0.5">
                  {(currentClosing.card_adcb1_entries || []).length} transactions
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setCardMachine('ADCB2')}
              className={`p-4 rounded-2xl border text-left transition-all relative flex flex-col justify-between ${
                cardMachine === 'ADCB2'
                  ? 'border-purple-500 bg-purple-500/10 dark:bg-purple-500/20 ring-2 ring-purple-500 shadow-cupertino-sm'
                  : 'border-black/[0.08] dark:border-white/[0.08] bg-apple-gray-50/80 dark:bg-[#1f1f22] hover:border-purple-500/40'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-apple-gray-900 dark:text-apple-gray-100 flex items-center gap-2">
                  <CreditCard size={18} className="text-purple-600 dark:text-purple-400" />
                  <span>ADCB 2 Machine</span>
                </span>
                {cardMachine === 'ADCB2' && (
                  <CheckCircle2 size={16} className="text-purple-600 dark:text-purple-400 shrink-0" />
                )}
              </div>
              <div className="mt-3">
                <span className="text-[10px] uppercase font-bold text-apple-gray-400 block">Total Recorded</span>
                <span className="text-lg font-mono font-bold text-purple-600 dark:text-purple-400">
                  {formatAED(currentClosing.card_adcb2_total)}
                </span>
                <span className="text-[10px] text-apple-gray-400 font-mono block mt-0.5">
                  {(currentClosing.card_adcb2_entries || []).length} transactions
                </span>
              </div>
            </button>
          </div>

          {!isClosed && (
            <form
              onSubmit={e => {
                e.preventDefault();
                const amt = parseFloat(cardAmt);
                if (amt > 0) {
                  const appr = cardApproval.trim() || undefined;
                  if (cardMachine === 'NETWORK') addNetworkCard(amt, appr);
                  else if (cardMachine === 'ADCB1') addAdcb1Card(amt, appr);
                  else if (cardMachine === 'ADCB2') addAdcb2Card(amt, appr);
                  setCardApproval('');
                  setCardAmt('');
                  cardFirstRef.current?.focus();
                }
              }}
              className="p-4 bg-apple-gray-50 dark:bg-apple-gray-950 rounded-2xl border space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">
                    Amount (AED) * <span className="text-apple-blue font-normal">(Mandatory)</span>
                  </label>
                  <input
                    ref={cardFirstRef}
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    placeholder="0.00"
                    value={cardAmt}
                    onChange={e => setCardAmt(e.target.value)}
                    className="w-full h-10 px-3 font-mono font-bold rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-white dark:bg-apple-gray-900 focus:ring-2 focus:ring-apple-blue"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">
                    Approval Code <span className="text-apple-gray-400 font-normal">(Optional)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 849201"
                    value={cardApproval}
                    onChange={e => setCardApproval(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-white dark:bg-apple-gray-900"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={!cardAmt || parseFloat(cardAmt) <= 0}
                    className="w-full h-10 bg-apple-blue disabled:opacity-50 text-white font-bold rounded-xl hover:bg-apple-blue-hover text-xs shadow-apple active:scale-95 transition-all flex items-center justify-center gap-1.5"
                  >
                    <Plus size={15} />
                    <span>Add to {cardMachine === 'NETWORK' ? 'Network Card' : cardMachine === 'ADCB1' ? 'ADCB 1' : 'ADCB 2'}</span>
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Cards Table */}
          <div className="overflow-x-auto space-y-3">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-apple-gray-50 dark:bg-apple-gray-950 font-sans uppercase font-bold text-apple-gray-500 border-b">
                <tr>
                  <th className="p-3">Card Machine</th>
                  <th className="p-3">Approval Code</th>
                  <th className="p-3 text-right">Amount (AED)</th>
                  {!isClosed && <th className="p-3 text-center">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-apple-gray-100 dark:divide-apple-gray-800">
                {(currentClosing.card_network_entries || []).map(e => (
                  <tr key={e.id}>
                    <td className="p-3 font-sans font-bold text-apple-blue">Network Card</td>
                    <td className="p-3 font-mono text-apple-gray-500">{e.approval_code || '—'}</td>
                    <td className="p-3 text-right font-bold text-apple-blue">{formatAED(e.amount)}</td>
                    {!isClosed && (
                      <td className="p-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => setEditingEntry({ table: 'CARDS', cardMachine: 'NETWORK', id: e.id, data: { ...e } })}
                            className="p-1 text-apple-gray-400 hover:text-apple-blue transition-colors"
                            title="Edit Entry"
                          >
                            <Pencil size={14} />
                          </button>
                          <button onClick={() => removeNetworkCard(e.id)} className="p-1 text-apple-gray-400 hover:text-apple-red transition-colors" title="Delete Entry">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
                {(currentClosing.card_adcb1_entries || []).map(e => (
                  <tr key={e.id}>
                    <td className="p-3 font-sans font-bold text-emerald-600 dark:text-emerald-400">ADCB 1</td>
                    <td className="p-3 font-mono text-apple-gray-500">{e.approval_code || '—'}</td>
                    <td className="p-3 text-right font-bold text-emerald-600 dark:text-emerald-400">{formatAED(e.amount)}</td>
                    {!isClosed && (
                      <td className="p-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => setEditingEntry({ table: 'CARDS', cardMachine: 'ADCB1', id: e.id, data: { ...e } })}
                            className="p-1 text-apple-gray-400 hover:text-apple-blue transition-colors"
                            title="Edit Entry"
                          >
                            <Pencil size={14} />
                          </button>
                          <button onClick={() => removeAdcb1Card(e.id)} className="p-1 text-apple-gray-400 hover:text-apple-red transition-colors" title="Delete Entry">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
                {(currentClosing.card_adcb2_entries || []).map(e => (
                  <tr key={e.id}>
                    <td className="p-3 font-sans font-bold text-purple-600 dark:text-purple-400">ADCB 2</td>
                    <td className="p-3 font-mono text-apple-gray-500">{e.approval_code || '—'}</td>
                    <td className="p-3 text-right font-bold text-purple-600 dark:text-purple-400">{formatAED(e.amount)}</td>
                    {!isClosed && (
                      <td className="p-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => setEditingEntry({ table: 'CARDS', cardMachine: 'ADCB2', id: e.id, data: { ...e } })}
                            className="p-1 text-apple-gray-400 hover:text-apple-blue transition-colors"
                            title="Edit Entry"
                          >
                            <Pencil size={14} />
                          </button>
                          <button onClick={() => removeAdcb2Card(e.id)} className="p-1 text-apple-gray-400 hover:text-apple-red transition-colors" title="Delete Entry">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: Purchases & Returns */}
      {activeTab === 'PURCHASES' && (
        <div className="rounded-[24px] bg-white dark:bg-[#161618] p-6 border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-apple-gray-100 dark:border-apple-gray-800">
            <div>
              <h3 className="text-base font-bold text-apple-gray-900 dark:text-apple-gray-100">
                Purchases by Cash & Supplier Bill Settlements
              </h3>
              <p className="text-xs text-apple-gray-500">
                Cash purchases paid from drawer. Choose "Purchase" (outflow) or "Return" (refund cash inflow from supplier).
              </p>
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold text-apple-gray-400 block">Net Cash Purchases</span>
              <span className="text-lg font-mono font-bold text-apple-red">
                {formatAED(currentClosing.purchases)}
              </span>
            </div>
          </div>

          {!isClosed && (
            <form
              onSubmit={e => {
                e.preventDefault();
                const amt = parseFloat(purAmt);
                if (amt > 0 && purSupplier.trim()) {
                  addCashPurchase(purSupplier, purInv, amt, purType, purNotes);
                  setPurSupplier('');
                  setPurInv('');
                  setPurAmt('');
                  setPurNotes('');
                  purFirstRef.current?.focus();
                }
              }}
              className="p-4 bg-apple-gray-50 dark:bg-apple-gray-950 rounded-2xl border space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
                <div>
                  <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">Type *</label>
                  <select
                    value={purType}
                    onChange={e => setPurType(e.target.value as 'PURCHASE' | 'RETURN')}
                    className={`w-full h-9 px-3 rounded-xl border font-bold ${
                      purType === 'RETURN'
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'border-apple-gray-300 dark:border-apple-gray-700 bg-white dark:bg-apple-gray-900'
                    }`}
                  >
                    <option value="PURCHASE">Purchase (Outflow)</option>
                    <option value="RETURN">Return (Refund Inflow)</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">Supplier *</label>
                  <input
                    ref={purFirstRef}
                    type="text"
                    required
                    list="supp-list"
                    placeholder="Supplier name"
                    value={purSupplier}
                    onChange={e => setPurSupplier(e.target.value)}
                    className="w-full h-9 px-3 rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-white dark:bg-apple-gray-900 font-semibold"
                  />
                  <datalist id="supp-list">
                    {savedSuppliers.map((s, i) => (
                      <option key={i} value={s} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">Invoice / Bill Ref</label>
                  <input
                    type="text"
                    placeholder="e.g. QMP-208914"
                    value={purInv}
                    onChange={e => setPurInv(e.target.value)}
                    className="w-full h-9 px-3 rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-white dark:bg-apple-gray-900"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">Amount (AED) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    placeholder="0.00"
                    value={purAmt}
                    onChange={e => setPurAmt(e.target.value)}
                    className="w-full h-9 px-3 font-mono font-bold rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-white dark:bg-apple-gray-900"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">Notes</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Optional notes"
                      value={purNotes}
                      onChange={e => setPurNotes(e.target.value)}
                      className="w-full h-9 px-3 rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-white dark:bg-apple-gray-900"
                    />
                    <button
                      type="submit"
                      className="px-4 h-9 bg-apple-blue text-white font-bold rounded-xl hover:bg-apple-blue-hover text-xs shadow-apple active:scale-95 transition-all"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>
            </form>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-apple-gray-50 dark:bg-apple-gray-950 font-sans uppercase font-bold text-apple-gray-500 border-b">
                <tr>
                  <th className="p-3">Type</th>
                  <th className="p-3">Supplier</th>
                  <th className="p-3">Invoice No</th>
                  <th className="p-3">Notes</th>
                  <th className="p-3 text-right">Amount (AED)</th>
                  {!isClosed && <th className="p-3 text-center">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-apple-gray-100 dark:divide-apple-gray-800">
                {(currentClosing.purchases_entries || []).map(e => {
                  const isReturn = e.type === 'RETURN';
                  return (
                    <tr key={e.id}>
                      <td className="p-3 font-sans">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            isReturn
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                              : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                          }`}
                        >
                          {isReturn ? 'Return (Refund)' : 'Purchase'}
                        </span>
                      </td>
                      <td className="p-3 font-sans font-bold">{e.supplier}</td>
                      <td className="p-3">{e.invoice_no}</td>
                      <td className="p-3 font-sans text-apple-gray-500">{e.notes || '-'}</td>
                      <td className={`p-3 text-right font-bold ${isReturn ? 'text-apple-green' : 'text-apple-red'}`}>
                        {isReturn ? `+${formatAED(e.amount)}` : `-${formatAED(e.amount)}`}
                      </td>
                      {!isClosed && (
                        <td className="p-3 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => setEditingEntry({ table: 'PURCHASES', id: e.id, data: { ...e } })}
                              className="p-1 text-apple-gray-400 hover:text-apple-blue transition-colors"
                              title="Edit Entry"
                            >
                              <Pencil size={14} />
                            </button>
                            <button onClick={() => removeCashPurchase(e.id)} className="p-1 text-apple-gray-400 hover:text-apple-red transition-colors" title="Delete Entry">
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: Other Expenses */}
      {activeTab === 'EXPENSES' && (
        <div className="rounded-[24px] bg-white dark:bg-[#161618] p-6 border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-apple-gray-100 dark:border-apple-gray-800">
            <div>
              <h3 className="text-base font-bold text-apple-gray-900 dark:text-apple-gray-100">
                Other Expenses Table
              </h3>
              <p className="text-xs text-apple-gray-500">
                Operational cash expenses: Petrol bike/car, courier charges, tea & refreshments, workshop balances
              </p>
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold text-apple-gray-400 block">Total Expenses</span>
              <span className="text-lg font-mono font-bold text-apple-red">
                {formatAED(currentClosing.other_expenses)}
              </span>
            </div>
          </div>

          {!isClosed && (
            <div className="p-3.5 rounded-2xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/[0.06] dark:border-white/[0.08] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase font-bold tracking-wider text-apple-gray-500">
                  ⚡ Quick-Expense One-Tap Shortcuts
                </span>
                <span className="text-[10px] text-apple-gray-400">
                  Click to populate category & description
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                {quickExpenseTiles.map(tile => (
                  <button
                    key={tile.id}
                    type="button"
                    onClick={() => {
                      setExpCategory(tile.category);
                      setExpDesc(tile.defaultDescription);
                      setTimeout(() => expAmtInputRef.current?.focus(), 50);
                    }}
                    className="p-2 rounded-xl border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#1a1a1c] hover:border-apple-blue hover:bg-apple-blue/5 flex flex-col items-center justify-center gap-1.5 transition-all active:scale-95 text-center group cursor-pointer shadow-sm"
                    title={`Click to fill ${tile.category}: ${tile.defaultDescription}`}
                  >
                    <div className="w-7 h-7 rounded-lg bg-black/[0.04] dark:bg-white/[0.06] flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                      {renderExpenseIcon(tile.icon)}
                    </div>
                    <span className="text-[10px] font-bold text-apple-gray-800 dark:text-apple-gray-200 truncate w-full">
                      {tile.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {!isClosed && (
            <form
              onSubmit={e => {
                e.preventDefault();
                const amt = parseFloat(expAmt);
                if (amt > 0 && expDesc.trim()) {
                  addOtherExpense(expCategory, expDesc, amt, expCar);
                  setExpDesc('');
                  setExpCar('');
                  setExpAmt('');
                  expFirstRef.current?.focus();
                }
              }}
              className="p-4 bg-apple-gray-50 dark:bg-apple-gray-950 rounded-2xl border space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">Category *</label>
                  <select
                    ref={expFirstRef}
                    value={expCategory}
                    onChange={e => setExpCategory(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Escape') {
                        e.preventDefault();
                        e.stopPropagation();
                        expFirstRef.current?.blur();
                      }
                    }}
                    className="w-full h-9 px-3 rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-white dark:bg-apple-gray-900 font-bold"
                  >
                    {EXPENSE_CATEGORIES.map((c, i) => (
                      <option key={i} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">Description *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Courier charge uniform"
                    value={expDesc}
                    onChange={e => setExpDesc(e.target.value)}
                    className="w-full h-9 px-3 rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-white dark:bg-apple-gray-900"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">Note / Vehicle Number</label>
                  <input
                    type="text"
                    placeholder="e.g. Vehicle # or note"
                    value={expCar}
                    onChange={e => setExpCar(e.target.value)}
                    className="w-full h-9 px-3 rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-white dark:bg-apple-gray-900"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-apple-gray-500 block mb-1">Amount (AED) *</label>
                  <div className="flex gap-2">
                    <input
                      ref={expAmtInputRef}
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      placeholder="0.00"
                      value={expAmt}
                      onChange={e => setExpAmt(e.target.value)}
                      className="w-full h-9 px-3 font-mono font-bold rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-white dark:bg-apple-gray-900"
                    />
                    <button
                      type="submit"
                      className="px-4 h-9 bg-apple-blue text-white font-bold rounded-xl hover:bg-apple-blue-hover text-xs shadow-apple active:scale-95 transition-all"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>
            </form>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-apple-gray-50 dark:bg-apple-gray-950 font-sans uppercase font-bold text-apple-gray-500 border-b">
                <tr>
                  <th className="p-3">Category</th>
                  <th className="p-3">Description</th>
                  <th className="p-3">Car / Bike Details</th>
                  <th className="p-3 text-right">Amount (AED)</th>
                  {!isClosed && <th className="p-3 text-center">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-apple-gray-100 dark:divide-apple-gray-800">
                {(currentClosing.other_expenses_entries || []).map(e => (
                  <tr key={e.id}>
                    <td className="p-3 font-sans font-bold">{e.category}</td>
                    <td className="p-3 font-sans">{e.description}</td>
                    <td className="p-3 font-sans">{e.car_details || '-'}</td>
                    <td className="p-3 text-right font-bold text-apple-red">-{formatAED(e.amount)}</td>
                    {!isClosed && (
                      <td className="p-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => setEditingEntry({ table: 'EXPENSES', id: e.id, data: { ...e } })}
                            className="p-1 text-apple-gray-400 hover:text-apple-blue transition-colors"
                            title="Edit Entry"
                          >
                            <Pencil size={14} />
                          </button>
                          <button onClick={() => removeOtherExpense(e.id)} className="p-1 text-apple-gray-400 hover:text-apple-red transition-colors" title="Delete Entry">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: Pending Invoices Settled Table (NEW!) */}
      {activeTab === 'PENDING_SETTLED' && (
        <div className="rounded-[24px] bg-white dark:bg-[#161618] p-6 border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-apple-gray-100 dark:border-apple-gray-800">
            <div>
              <h3 className="text-base font-bold text-apple-gray-900 dark:text-apple-gray-100 flex items-center gap-2">
                <span>Pending Invoices Settled Table</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300 font-bold">
                  Cash Collections
                </span>
              </h3>
              <p className="text-xs text-apple-gray-500">
                Customer cash received against previously pending invoices. Typing or selecting a customer auto-shows open pending invoices. Supports partial or full settlement.
              </p>
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold text-apple-gray-400 block">Total Settled Pending</span>
              <span className="text-lg font-mono font-bold text-apple-blue">
                {formatAED(currentClosing.cash_settled_pending || 0)}
              </span>
            </div>
          </div>

          {!isClosed && (
            <div className="p-4 bg-apple-gray-50 dark:bg-apple-gray-950 rounded-2xl border space-y-4">
              <div>
                <span className="text-xs font-bold text-apple-gray-700 dark:text-apple-300 block">
                  Settle Pending Customer Invoices
                </span>
                <span className="text-[11px] text-apple-gray-500">
                  Select customer first to view outstanding invoices and enter partial or full payment amounts directly in each tile.
                </span>
              </div>

              <CustomerPendingPicker
                allPendingInvoices={allOpenPendingInvoices}
                selectedCustomer={settleCust}
                onSelectCustomer={cust => {
                  setSettleCust(cust);
                  setSelectedInvoiceIds([]);
                }}
                onClearCustomer={() => {
                  setSettleCust('');
                  setSelectedInvoiceIds([]);
                }}
                savedCustomers={savedCustomers}
                disabled={isClosed}
                label="Select Customer First"
                placeholder="Search customer (e.g. TIMOOR)..."
              />

              {settleCust.trim() && (
                <div className="pt-1">
                  <PendingInvoiceTiles
                    customerName={settleCust}
                    invoices={openPendingInvoicesForCustomer}
                    selectedIds={selectedInvoiceIds}
                    onToggleSelect={toggleSelectInvoice}
                    onSelectAll={handleSelectAllInvoices}
                    onDeselectAll={() => setSelectedInvoiceIds([])}
                    onSettleSingle={(inv, amount) => {
                      addPendingSettled(
                        inv.customer,
                        inv.invoice_no,
                        inv.salesman,
                        amount,
                        normalizeDateToISO(inv.date, currentClosing.date),
                        inv.id,
                        inv.amount,
                        amount < inv.remainingAmount ? `Partial (${amount} of ${inv.remainingAmount})` : 'Settled from pending list'
                      );
                    }}
                    onBulkSettle={items => {
                      addMultiplePendingSettled(
                        items.map(({ inv, amount }) => ({
                          customer: inv.customer,
                          invoice_no: inv.invoice_no,
                          salesman: inv.salesman,
                          amount,
                          date: normalizeDateToISO(inv.date, currentClosing.date),
                          pending_entry_id: inv.id,
                          original_pending_amount: inv.amount,
                          notes: amount < inv.remainingAmount ? `Partial (${amount} of ${inv.remainingAmount})` : 'Settled from pending list'
                        }))
                      );
                      setSelectedInvoiceIds([]);
                    }}
                    actionTitle="Settle"
                    isClosed={isClosed}
                  />
                </div>
              )}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-apple-gray-50 dark:bg-apple-gray-950 font-sans uppercase font-bold text-apple-gray-500 border-b">
                <tr>
                  <th className="p-3">Date</th>
                  <th className="p-3">Customer</th>
                  <th className="p-3">Invoice No</th>
                  <th className="p-3">Salesman</th>
                  <th className="p-3">Notes</th>
                  <th className="p-3 text-right">Settled Amount (AED)</th>
                  {!isClosed && <th className="p-3 text-center">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-apple-gray-100 dark:divide-apple-gray-800">
                {(currentClosing.pending_settled_entries || []).map(e => (
                  <tr key={e.id}>
                    <td className="p-3 font-sans text-apple-gray-500">{formatDisplayDate(e.date)}</td>
                    <td className="p-3 font-sans font-bold">{e.customer}</td>
                    <td className="p-3 font-bold">{e.invoice_no}</td>
                    <td className="p-3 font-sans">{e.salesman || '-'}</td>
                    <td className="p-3 font-sans text-apple-gray-500">{e.notes || '-'}</td>
                    <td className="p-3 text-right font-bold text-apple-blue">{formatAED(e.amount)}</td>
                    {!isClosed && (
                      <td className="p-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => setEditingEntry({ table: 'PENDING_SETTLED', id: e.id, data: { ...e } })}
                            className="p-1 text-apple-gray-400 hover:text-apple-blue transition-colors"
                            title="Edit Entry"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => removePendingSettled(e.id)}
                            className="p-1 text-apple-gray-400 hover:text-apple-red transition-colors"
                            title="Delete Entry"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Edit Entry Modal */}
      {editingEntry && (
        <EditEntryModal
          entry={editingEntry}
          onClose={() => setEditingEntry(null)}
          savedCustomers={savedCustomers}
          savedSuppliers={savedSuppliers}
          savedSalesmen={savedSalesmen}
          onSave={handleSaveEdit}
        />
      )}
    </div>
  );
};
