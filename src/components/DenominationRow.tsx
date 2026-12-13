import React, { useState } from 'react';
import { Minus, Plus, Hash } from 'lucide-react';
import { formatAED } from '../services/calculationEngine';
import { WarehouseKeypad } from './WarehouseKeypad';
import { NumberTicker } from './common/NumberTicker';

interface DenominationRowProps {
  denomination: number;
  quantity: number;
  onQuantityChange: (qty: number) => void;
  onAdjust: (delta: number) => void;
  disabled?: boolean;
}

export const DenominationRow: React.FC<DenominationRowProps> = ({
  denomination,
  quantity,
  onQuantityChange,
  onAdjust,
  disabled = false
}) => {
  const [showKeypad, setShowKeypad] = useState(false);
  const subtotal = denomination * (quantity || 0);

  // Distinct Apple-style badge colors per UAE banknote
  const getDenomStyle = (denom: number) => {
    switch (denom) {
      case 1000:
        return 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800';
      case 500:
        return 'bg-blue-100 text-blue-900 border-blue-300 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800';
      case 200:
        return 'bg-yellow-100 text-yellow-900 border-yellow-300 dark:bg-yellow-950/60 dark:text-yellow-300 dark:border-yellow-800';
      case 100:
        return 'bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800';
      case 50:
        return 'bg-purple-100 text-purple-900 border-purple-300 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800';
      case 20:
        return 'bg-sky-100 text-sky-900 border-sky-300 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800';
      case 10:
        return 'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800';
      case 5:
        return 'bg-orange-100 text-orange-900 border-orange-300 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800';
      default:
        return 'bg-black/[0.05] text-apple-gray-900 border-black/[0.08]';
    }
  };

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 bg-white dark:bg-[#161618] rounded-cupertino-card border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino-sm active-row-zoom transition-all hover:border-black/[0.12] dark:hover:border-white/[0.14] gap-3">
        {/* Left: Denomination Title */}
        <div className="flex items-center gap-3 min-w-[180px]">
          <div>
            <div className="flex items-center gap-2">
              <span
                className={`px-3 py-1 rounded-xl font-black font-mono text-sm border shadow-sm ${getDenomStyle(
                  denomination
                )}`}
              >
                AED {denomination}
              </span>
              <span className="text-xs text-apple-gray-500 dark:text-apple-gray-400 font-bold uppercase tracking-wider hidden sm:inline">Banknote</span>
            </div>
            <div className="text-[10px] text-apple-gray-400 font-mono mt-0.5">
              Multiplier: × {denomination}
            </div>
          </div>
        </div>

        {/* Center: Controls (- / Input / + / Keypad) */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={disabled || quantity <= 0}
            onClick={() => onAdjust(-1)}
            aria-label={`Decrease AED ${denomination}`}
            className="w-11 h-11 rounded-cupertino-btn bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.08] dark:hover:bg-white/[0.14] disabled:opacity-30 disabled:pointer-events-none text-apple-gray-800 dark:text-apple-gray-200 active:scale-95 btn-tactile flex items-center justify-center transition-all shadow-sm"
          >
            <Minus size={18} />
          </button>

          <div className="relative flex items-center">
            <input
              type="number"
              min="0"
              step="1"
              disabled={disabled}
              value={quantity === 0 ? '' : quantity}
              onChange={e => {
                const val = parseInt(e.target.value, 10);
                onQuantityChange(isNaN(val) ? 0 : Math.max(0, val));
              }}
              placeholder="0"
              className="w-20 sm:w-24 h-11 text-center font-mono font-bold text-lg rounded-cupertino-input border border-black/[0.08] dark:border-white/[0.1] bg-black/[0.02] dark:bg-white/[0.04] text-apple-gray-900 dark:text-apple-gray-100 focus:outline-none focus:ring-2 focus:ring-cyan-500 transition-all tabular-nums"
            />
            {!disabled && (
              <button
                type="button"
                onClick={() => setShowKeypad(true)}
                title="Open touch keypad"
                className="absolute right-1.5 text-apple-gray-400 hover:text-apple-blue p-1 rounded-md transition-colors btn-tactile"
              >
                <Hash size={14} />
              </button>
            )}
          </div>

          <button
            type="button"
            disabled={disabled}
            onClick={() => onAdjust(1)}
            aria-label={`Increase AED ${denomination}`}
            className="w-11 h-11 rounded-cupertino-btn bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.08] dark:hover:bg-white/[0.14] disabled:opacity-30 disabled:pointer-events-none text-apple-gray-800 dark:text-apple-gray-200 active:scale-95 btn-tactile flex items-center justify-center transition-all shadow-sm"
          >
            <Plus size={18} />
          </button>
        </div>

        {/* Right: Subtotal with NumberTicker Odometer Roll */}
        <div className="text-right flex items-center justify-between sm:justify-end gap-2 border-t sm:border-t-0 pt-2 sm:pt-0 border-black/[0.04] dark:border-white/[0.06]">
          <span className="text-xs text-apple-gray-500 sm:hidden">Subtotal:</span>
          <span className="font-mono font-bold text-base text-apple-gray-900 dark:text-apple-gray-100 tabular-nums">
            <NumberTicker value={subtotal} format={formatAED} />
          </span>
        </div>
      </div>

      {showKeypad && (
        <WarehouseKeypad
          title={`AED ${denomination} Notes`}
          currentValue={quantity}
          onConfirm={val => onQuantityChange(val)}
          onClose={() => setShowKeypad(false)}
        />
      )}
    </>
  );
};
