import React, { useEffect, useState } from 'react';

interface AnimatedLockIconProps {
  size?: number;
  isLocked?: boolean;
  className?: string;
  triggerSnap?: boolean;
}

/**
 * Animation #3: Lock Icon Shackle Click Animation
 * Animated SVG lock shackle snapping closed when day closing status changes to CLOSED
 */
export const AnimatedLockIcon: React.FC<AnimatedLockIconProps> = ({
  size = 20,
  isLocked = true,
  className = '',
  triggerSnap = true
}) => {
  const [animating, setAnimating] = useState(false);

  useEffect(() => {
    if (isLocked && triggerSnap) {
      setAnimating(true);
      const timer = setTimeout(() => setAnimating(false), 500);
      return () => clearTimeout(timer);
    }
  }, [isLocked, triggerSnap]);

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
      {/* Shackle: snaps downward when locked */}
      <path
        d="M7 11V7a5 5 0 0 1 10 0v4"
        className={animating ? 'animate-shackle-snap text-current' : ''}
        style={{
          transformOrigin: '12px 11px',
          transform: isLocked ? 'translateY(0)' : 'translateY(-6px)'
        }}
      />
      {/* Lock Body */}
      <rect x="3" y="11" width="18" height="11" rx="3" ry="3" />
      {/* Keyhole */}
      <circle cx="12" cy="16" r="1.2" fill="currentColor" />
      <path d="M12 17.2V19" strokeWidth="2" />
    </svg>
  );
};
