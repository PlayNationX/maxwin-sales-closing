import React from 'react';

interface PositiveVarianceSparklesProps {
  children?: React.ReactNode;
  className?: string;
  active?: boolean;
}

export const PositiveVarianceSparkles: React.FC<PositiveVarianceSparklesProps> = ({
  children,
  className = '',
  active = true
}) => {
  if (!active) {
    return <>{children}</>;
  }

  return (
    <div className={`relative inline-block ${className}`}>
      {/* 4-point micro-sparkle particles positioned organically around the container */}
      <span
        className="absolute -top-1.5 -left-1.5 w-3 h-3 text-emerald-400 pointer-events-none z-10 animate-sparkle-fast"
        style={{ animationDelay: '0ms' }}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-full h-full drop-shadow-[0_0_6px_rgba(52,211,153,0.8)]">
          <path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z" />
        </svg>
      </span>

      <span
        className="absolute -top-2 right-1 w-3.5 h-3.5 text-teal-300 pointer-events-none z-10 animate-sparkle-med"
        style={{ animationDelay: '450ms' }}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-full h-full drop-shadow-[0_0_6px_rgba(45,212,191,0.8)]">
          <path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z" />
        </svg>
      </span>

      <span
        className="absolute -bottom-1 -right-1 w-2.5 h-2.5 text-emerald-300 pointer-events-none z-10 animate-sparkle-slow"
        style={{ animationDelay: '900ms' }}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-full h-full drop-shadow-[0_0_5px_rgba(110,231,183,0.8)]">
          <path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z" />
        </svg>
      </span>

      <span
        className="absolute bottom-0 -left-1.5 w-2 h-2 text-green-400 pointer-events-none z-10 animate-sparkle-fast"
        style={{ animationDelay: '1350ms' }}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-full h-full drop-shadow-[0_0_4px_rgba(74,222,128,0.8)]">
          <path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z" />
        </svg>
      </span>

      {children}
    </div>
  );
};
