import React from 'react';
import { Check, AlertTriangle, AlertCircle, Lock, CircleDot } from 'lucide-react';
import { FinancialStatus, ClosingStatus } from '../../types';

interface StatusBadgeProps {
  status: FinancialStatus | ClosingStatus | string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  size = 'md',
  className = ''
}) => {
  const sizeClasses = {
    sm: 'text-[10px] px-2 py-0.5 gap-1',
    md: 'text-xs px-2.5 py-1 gap-1.5',
    lg: 'text-sm px-3.5 py-1.5 gap-2'
  };

  const iconSizes = {
    sm: 11,
    md: 13,
    lg: 15
  };

  switch (status) {
    case 'BALANCED':
      return (
        <span
          className={`inline-flex items-center font-bold tracking-tight rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60 transition-all duration-500 ease-out animate-balance-morph ${sizeClasses[size]} ${className}`}
        >
          <Check size={iconSizes[size]} strokeWidth={2.5} />
          <span>BALANCED</span>
        </span>
      );

    case 'SHORT':
      return (
        <span
          className={`inline-flex items-center font-bold tracking-tight rounded-full bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400 border border-rose-200 dark:border-rose-900/60 transition-all duration-500 ease-out ${sizeClasses[size]} ${className}`}
        >
          <AlertTriangle size={iconSizes[size]} strokeWidth={2.5} />
          <span>SHORT</span>
        </span>
      );

    case 'EXCESS':
      return (
        <span
          className={`inline-flex items-center font-bold tracking-tight rounded-full bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-200 dark:border-amber-800/60 transition-all duration-500 ease-out ${sizeClasses[size]} ${className}`}
        >
          <AlertCircle size={iconSizes[size]} strokeWidth={2.5} />
          <span>EXCESS</span>
        </span>
      );

    case 'CLOSED':
      return (
        <span
          className={`inline-flex items-center font-bold tracking-tight rounded-full bg-apple-gray-100 text-apple-gray-700 dark:bg-apple-gray-800 dark:text-apple-gray-300 border border-apple-gray-200 dark:border-apple-gray-700 ${sizeClasses[size]} ${className}`}
        >
          <Lock size={iconSizes[size]} strokeWidth={2.5} />
          <span>LOCKED & CLOSED</span>
        </span>
      );

    case 'OPEN':
      return (
        <span
          className={`inline-flex items-center font-bold tracking-tight rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400 border border-blue-200 dark:border-blue-900/60 ${sizeClasses[size]} ${className}`}
        >
          <CircleDot size={iconSizes[size]} strokeWidth={2.5} />
          <span>OPEN FOR ENTRY</span>
        </span>
      );

    default:
      return (
        <span
          className={`inline-flex items-center font-bold tracking-tight rounded-full bg-apple-gray-100 text-apple-gray-600 dark:bg-apple-gray-800 dark:text-apple-gray-400 border border-apple-gray-200 dark:border-apple-gray-700 ${sizeClasses[size]} ${className}`}
        >
          <span>{status}</span>
        </span>
      );
  }
};
