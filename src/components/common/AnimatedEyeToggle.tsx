import React, { useState } from 'react';

interface AnimatedEyeToggleProps {
  isVisible: boolean;
  onToggle: () => void;
  size?: number;
  className?: string;
  title?: string;
}

export const AnimatedEyeToggle: React.FC<AnimatedEyeToggleProps> = ({
  isVisible,
  onToggle,
  size = 16,
  className = '',
  title
}) => {
  const [isBlinking, setIsBlinking] = useState(false);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsBlinking(true);
    setTimeout(() => {
      setIsBlinking(false);
    }, 280);
    onToggle();
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      title={title || (isVisible ? 'Hide password' : 'Show password')}
      className={`p-1.5 rounded-lg text-apple-gray-400 hover:text-apple-blue hover:bg-apple-blue/10 active:scale-95 transition-all flex items-center justify-center ${className}`}
      aria-label={isVisible ? 'Hide password' : 'Show password'}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`transition-transform duration-200 ${isBlinking ? 'animate-eye-blink' : ''}`}
      >
        {/* Eye contour paths */}
        <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
        
        {/* Pupil circle (transitions opacity and scale) */}
        <circle
          cx="12"
          cy="12"
          r={isVisible ? '3' : '0.5'}
          fill={isVisible ? 'currentColor' : 'none'}
          className="transition-all duration-200"
        />

        {/* Diagonal slash when hidden with smooth stroke-dash transition */}
        <line
          x1="2"
          y1="2"
          x2="22"
          y2="22"
          className={`transition-all duration-300 ${
            !isVisible ? 'opacity-100 stroke-[2]' : 'opacity-0 stroke-[0]'
          }`}
        />
      </svg>
    </button>
  );
};
