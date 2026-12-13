import React from 'react';

interface DrawCheckmarkProps {
  size?: number;
  strokeWidth?: number;
  className?: string;
}

/**
 * Animation #6: Pending Invoice Tile Checkmark Draw
 * SVG path stroke-dashoffset animation simulating hand-drawn checkmark when selecting invoice
 */
export const DrawCheckmark: React.FC<DrawCheckmarkProps> = ({
  size = 12,
  strokeWidth = 3,
  className = 'text-white'
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path
        d="M20 6L9 17L4 12"
        className="svg-checkmark-draw"
      />
    </svg>
  );
};
