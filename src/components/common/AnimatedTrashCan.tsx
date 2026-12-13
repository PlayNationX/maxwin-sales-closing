import React from 'react';

interface AnimatedTrashCanProps {
  size?: number;
  className?: string;
  isOpen?: boolean;
}

/**
 * Animation #11: Clear Count Trash Can Lid Open
 * Delightful micro-animation of trash can lid lifting when hovering Clear Count button
 */
export const AnimatedTrashCan: React.FC<AnimatedTrashCanProps> = ({
  size = 15,
  className = '',
  isOpen
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`inline-block select-none overflow-visible ${className}`}
    >
      {/* Animated Lid & Handle */}
      <g
        className={`trash-can-lid transition-transform duration-300 ease-out ${
          isOpen ? '-rotate-[32deg] -translate-y-1' : ''
        }`}
        style={{ transformOrigin: '4px 6px' }}
      >
        {/* Handle */}
        <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
        {/* Horizontal Lid Rim */}
        <line x1="3" y1="6" x2="21" y2="6" />
      </g>

      {/* Trash Can Body */}
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
      {/* Ribs */}
      <line x1="10" y1="11" x2="10" y2="17" strokeWidth="1.8" />
      <line x1="14" y1="11" x2="14" y2="17" strokeWidth="1.8" />
    </svg>
  );
};
