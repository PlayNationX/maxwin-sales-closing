import React from 'react';
import { Delete, Check, X } from 'lucide-react';

interface WarehouseKeypadProps {
  title: string;
  currentValue: number;
  onConfirm: (val: number) => void;
  onClose: () => void;
}

export const WarehouseKeypad: React.FC<WarehouseKeypadProps> = ({
  title,
  currentValue,
  onConfirm,
  onClose
}) => {
  const [buffer, setBuffer] = React.useState<string>(currentValue > 0 ? String(currentValue) : '');

  const handleDigit = (d: string) => {
    if (buffer.length >= 6) return;
    setBuffer(prev => (prev === '0' ? d : prev + d));
  };

  const handleBackspace = () => {
    setBuffer(prev => prev.slice(0, -1));
  };

  const handleClear = () => {
    setBuffer('');
  };

  const handleAdd = (delta: number) => {
    const curr = parseInt(buffer || '0', 10);
    const next = Math.max(0, curr + delta);
    setBuffer(String(next));
  };

  const handleDone = () => {
    const val = parseInt(buffer || '0', 10);
    onConfirm(isNaN(val) ? 0 : val);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-apple-gray-900 rounded-3xl shadow-apple-lg border border-apple-gray-200 dark:border-apple-gray-800 w-full max-w-sm overflow-hidden flex flex-col p-5">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-apple-gray-100 dark:border-apple-gray-800">
          <div>
            <div className="text-xs uppercase font-bold tracking-wider text-apple-gray-500">Fast Count Keypad</div>
            <div className="text-lg font-bold text-apple-gray-900 dark:text-apple-gray-100">{title}</div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-apple-gray-100 dark:hover:bg-apple-gray-800 text-apple-gray-500 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Display */}
        <div className="my-4 bg-apple-gray-50 dark:bg-apple-gray-950 rounded-2xl p-4 text-right border border-apple-gray-200 dark:border-apple-gray-800">
          <span className="text-xs text-apple-gray-500 block mb-1">Quantity (Notes)</span>
          <span className="text-4xl font-mono font-bold tracking-tight text-apple-gray-900 dark:text-apple-gray-100">
            {buffer || '0'}
          </span>
        </div>

        {/* Quick Add Pills: +1, +5, +10, +20, +50 as requested */}
        <div className="grid grid-cols-5 gap-1.5 mb-3">
          {[1, 5, 10, 20, 50].map(amt => (
            <button
              key={amt}
              type="button"
              onClick={() => handleAdd(amt)}
              className="py-2 text-xs font-bold rounded-xl bg-apple-blue/10 dark:bg-apple-blue/20 hover:bg-apple-blue hover:text-white text-apple-blue active:scale-95 transition-all shadow-sm flex items-center justify-center font-mono"
            >
              +{amt}
            </button>
          ))}
        </div>

        {/* Keypad Grid */}
        <div className="grid grid-cols-3 gap-2">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(num => (
            <button
              key={num}
              type="button"
              onClick={() => handleDigit(num)}
              className="h-14 rounded-2xl bg-apple-gray-100/80 dark:bg-apple-gray-800 hover:bg-apple-gray-200 dark:hover:bg-apple-gray-700 text-2xl font-semibold text-apple-gray-900 dark:text-apple-gray-100 active:scale-95 transition-all flex items-center justify-center shadow-apple-sm"
            >
              {num}
            </button>
          ))}
          <button
            type="button"
            onClick={handleClear}
            className="h-14 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-apple-red font-semibold text-sm hover:bg-rose-100 dark:hover:bg-rose-900/50 active:scale-95 transition-all flex items-center justify-center border border-rose-200 dark:border-rose-900"
          >
            CLEAR
          </button>
          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="h-14 rounded-2xl bg-apple-gray-100/80 dark:bg-apple-gray-800 hover:bg-apple-gray-200 dark:hover:bg-apple-gray-700 text-2xl font-semibold text-apple-gray-900 dark:text-apple-gray-100 active:scale-95 transition-all flex items-center justify-center shadow-apple-sm"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleBackspace}
            className="h-14 rounded-2xl bg-apple-gray-100/80 dark:bg-apple-gray-800 hover:bg-apple-gray-200 dark:hover:bg-apple-gray-700 text-apple-gray-600 dark:text-apple-gray-400 active:scale-95 transition-all flex items-center justify-center shadow-apple-sm"
          >
            <Delete size={22} />
          </button>
        </div>

        {/* Done Button */}
        <button
          type="button"
          onClick={handleDone}
          className="mt-3 w-full py-4 rounded-2xl bg-apple-blue hover:bg-apple-blue-hover active:scale-[0.98] text-white font-bold text-lg flex items-center justify-center gap-2 shadow-apple transition-all"
        >
          <Check size={20} />
          Confirm Count
        </button>
      </div>
    </div>
  );
};
