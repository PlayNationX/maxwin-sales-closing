import React, { useEffect, useState, useRef } from 'react';

interface NumberTickerProps {
  value: number;
  format?: (val: number) => string;
  className?: string;
}

/**
 * Animation #2: Denomination Counter Number Ticker Flip
 * Smooth odometer rolling animation when denomination counts or totals increment
 */
export const NumberTicker: React.FC<NumberTickerProps> = ({
  value,
  format,
  className = ''
}) => {
  const [displayValue, setDisplayValue] = useState(value);
  const [isRolling, setIsRolling] = useState(false);
  const prevValueRef = useRef(value);

  useEffect(() => {
    if (prevValueRef.current !== value) {
      prevValueRef.current = value;
      setIsRolling(true);
      setDisplayValue(value);

      const timer = setTimeout(() => {
        setIsRolling(false);
      }, 300);

      return () => clearTimeout(timer);
    }
  }, [value]);

  const formatted = format ? format(displayValue) : displayValue.toLocaleString();

  return (
    <span
      className={`inline-block tabular-nums transition-all ${
        isRolling ? 'animate-number-roll font-bold' : ''
      } ${className}`}
    >
      {formatted}
    </span>
  );
};
