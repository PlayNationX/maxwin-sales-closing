import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { Building2, ChevronDown, Check, MapPin } from 'lucide-react';

export const BranchSelector: React.FC = () => {
  const { branches, selectedBranchId, setSelectedBranchId, selectedBranch } = useApp();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.08] dark:hover:bg-white/[0.12] border border-black/[0.06] dark:border-white/[0.08] text-apple-gray-900 dark:text-apple-gray-100 transition-all text-xs font-semibold active:scale-[0.98]"
        aria-label="Select Operating Branch"
      >
        <span className="w-5 h-5 rounded-full bg-apple-blue text-white flex items-center justify-center text-[10px] font-black shrink-0">
          {selectedBranch.code || 'M'}
        </span>
        <span className="font-bold tracking-tight truncate max-w-[120px] sm:max-w-none">
          {selectedBranch.name}
        </span>
        <ChevronDown size={12} className={`text-apple-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute right-0 sm:left-0 sm:right-auto mt-2 w-64 bg-white/95 dark:bg-[#161618]/95 backdrop-blur-[24px] rounded-[20px] shadow-cupertino-lg border border-black/[0.08] dark:border-white/[0.12] p-2 z-50 animate-dropdown-spring">
          <div className="px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-apple-gray-400 border-b border-black/[0.04] dark:border-white/[0.06] mb-1">
            Operating Branch
          </div>

          <div className="space-y-1">
            {branches.map(b => {
              const isSelected = b.id === selectedBranchId;
              const subtext = b.code === 'M7' ? 'Mussafah M7' : b.code === 'M6' ? 'Mussafah M6' : (b.address || 'Sharjah / Abu Dhabi');
              return (
                <button
                  type="button"
                  key={b.id}
                  onClick={() => {
                    setSelectedBranchId(b.id);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-center justify-between p-2.5 rounded-[14px] text-left transition-all btn-tactile ${
                    isSelected
                      ? 'bg-apple-blue text-white font-bold shadow-sm'
                      : 'text-apple-gray-800 dark:text-apple-gray-200 hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                  }`}
                >
                  <div className="min-w-0 pr-2">
                    <div className="text-xs font-bold truncate flex items-center gap-1.5">
                      <span>{b.name}</span>
                    </div>
                    <div className={`text-[10px] flex items-center gap-1 mt-0.5 ${isSelected ? 'text-white/80' : 'text-apple-gray-400'}`}>
                      <MapPin size={10} />
                      <span>{subtext}</span>
                    </div>
                  </div>

                  {isSelected && <Check size={16} strokeWidth={2.5} className="shrink-0 text-white" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
