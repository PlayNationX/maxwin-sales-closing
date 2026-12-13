import React from 'react';

interface ProgressRingProps {
  currentStep: number;
  totalSteps?: number;
  size?: number;
  strokeWidth?: number;
  className?: string;
  showText?: boolean;
}

/**
 * Animation #12: Stepper Progress Ring Radial Fill
 * Circular SVG stroke dash progress ring tracking overall wizard completion percentage
 */
export const ProgressRing: React.FC<ProgressRingProps> = ({
  currentStep,
  totalSteps = 16,
  size = 38,
  strokeWidth = 3.5,
  className = '',
  showText = true
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clampedStep = Math.min(totalSteps, Math.max(0, currentStep));
  const percentage = (clampedStep / totalSteps) * 100;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${className}`}
      style={{ width: size, height: size }}
      title={`Step ${clampedStep} of ${totalSteps} (${Math.round(percentage)}% Complete)`}
    >
      <svg
        width={size}
        height={size}
        className="-rotate-90 transform overflow-visible"
      >
        {/* Background Track Circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-black/[0.08] dark:text-white/[0.1]"
        />

        {/* Dynamic Animated Progress Stroke */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="#0071e3"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className="transition-all duration-500 ease-out"
          style={{
            transition: 'stroke-dashoffset 0.45s cubic-bezier(0.16, 1, 0.3, 1)'
          }}
        />
      </svg>

      {/* Center Step Indicator Text */}
      {showText && (
        <span className="absolute text-[10px] font-black font-mono text-apple-gray-900 dark:text-apple-gray-100 tabular-nums">
          {clampedStep}
        </span>
      )}
    </div>
  );
};
