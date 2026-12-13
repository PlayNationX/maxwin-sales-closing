import React from 'react';

export interface SegmentOption<T extends string = string> {
  id: T;
  label: string;
  badge?: number | string;
  icon?: React.ComponentType<{ size?: number; className?: string }>;
}

interface SegmentedControlProps<T extends string = string> {
  options: Array<SegmentOption<T>>;
  activeId: T;
  onChange: (id: T) => void;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function SegmentedControl<T extends string = string>({
  options,
  activeId,
  onChange,
  className = '',
  size = 'md'
}: SegmentedControlProps<T>) {
  const sizeStyles = {
    sm: 'p-0.5 text-xs',
    md: 'p-1 text-xs',
    lg: 'p-1.5 text-sm'
  };

  const itemPadding = {
    sm: 'px-2.5 py-1',
    md: 'px-3.5 py-1.5',
    lg: 'px-4 py-2'
  };

  return (
    <div
      className={`inline-flex items-center rounded-[14px] bg-black/[0.05] dark:bg-white/[0.06] border border-black/[0.04] dark:border-white/[0.06] ${sizeStyles[size]} ${className}`}
      role="tablist"
    >
      {options.map(option => {
        const isActive = option.id === activeId;
        const Icon = option.icon;

        return (
          <button
            key={option.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(option.id)}
            className={`relative flex items-center justify-center gap-1.5 rounded-[11px] font-semibold transition-all select-none ${itemPadding[size]} ${
              isActive
                ? 'bg-white dark:bg-[#252528] text-apple-gray-900 dark:text-apple-gray-100 shadow-cupertino-sm font-bold'
                : 'text-apple-gray-600 dark:text-apple-gray-400 hover:text-apple-gray-900 dark:hover:text-apple-gray-100'
            }`}
          >
            {Icon && <Icon size={size === 'sm' ? 12 : 14} className={isActive ? 'text-apple-blue' : 'text-apple-gray-400'} />}
            <span>{option.label}</span>
            {option.badge !== undefined && (
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold ${
                  isActive
                    ? 'bg-apple-blue/10 text-apple-blue dark:bg-apple-blue/20 dark:text-blue-300'
                    : 'bg-black/[0.04] text-apple-gray-500 dark:bg-white/[0.06] dark:text-apple-gray-400'
                }`}
              >
                {option.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
