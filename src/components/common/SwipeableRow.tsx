import React, { useState, useRef } from 'react';
import { Trash2 } from 'lucide-react';

interface SwipeableRowProps {
  children: React.ReactNode;
  onDelete?: () => void;
  disabled?: boolean;
  className?: string;
  deleteTitle?: string;
}

/**
 * Animation #8: Swipe-to-Delete Gesture on Entry Rows
 * Smooth drag-to-reveal red delete action button with spring snap-back on mobile swipe
 */
export const SwipeableRow: React.FC<SwipeableRowProps> = ({
  children,
  onDelete,
  disabled = false,
  className = '',
  deleteTitle = 'Delete'
}) => {
  const [translateX, setTranslateX] = useState(0);
  const [isSwiping, setIsSwiping] = useState(false);
  const startXRef = useRef(0);
  const currentXRef = useRef(0);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (disabled || !onDelete) return;
    startXRef.current = e.touches[0].clientX;
    currentXRef.current = 0;
    setIsSwiping(true);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isSwiping || disabled || !onDelete) return;
    const diff = e.touches[0].clientX - startXRef.current;
    // Only allow left drag up to -85px
    if (diff < 0) {
      const clamped = Math.max(-85, diff);
      currentXRef.current = clamped;
      setTranslateX(clamped);
    } else if (translateX < 0) {
      const recovered = Math.min(0, translateX + diff);
      currentXRef.current = recovered;
      setTranslateX(recovered);
    }
  };

  const handleTouchEnd = () => {
    if (!isSwiping) return;
    setIsSwiping(false);
    // If dragged past threshold (-40px), snap open to -75px, else snap back to 0
    if (currentXRef.current < -40) {
      setTranslateX(-75);
    } else {
      setTranslateX(0);
    }
  };

  const handleTriggerDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    setTranslateX(0);
    if (onDelete) onDelete();
  };

  return (
    <div className={`relative overflow-hidden rounded-2xl group ${className}`}>
      {/* Background Revealed Action: Red Trash Button */}
      {onDelete && !disabled && (
        <div className="absolute inset-y-0 right-0 w-[75px] bg-rose-600 flex items-center justify-center text-white z-0 rounded-r-2xl">
          <button
            type="button"
            onClick={handleTriggerDelete}
            title={deleteTitle}
            className="w-full h-full flex flex-col items-center justify-center gap-1 active:scale-95 transition-transform"
          >
            <Trash2 size={16} />
            <span className="text-[10px] font-bold uppercase tracking-wider">Delete</span>
          </button>
        </div>
      )}

      {/* Foreground Draggable Content */}
      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{
          transform: `translateX(${translateX}px)`,
          transition: isSwiping ? 'none' : 'transform 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.25)'
        }}
        className="relative z-10 bg-inherit"
      >
        {children}
      </div>
    </div>
  );
};
