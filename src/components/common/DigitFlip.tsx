import React, { useEffect, useState, useRef } from 'react';

interface DigitFlipProps {
  value: number;
  format?: (val: number) => string;
  className?: string;
}

/**
 * Animation #19: Total Sales Digit Flip Animation
 * Staggered digit-by-digit flip effect when Total Net Sales from ERP is updated
 */
export const DigitFlip: React.FC<DigitFlipProps> = ({
  value,
  format,
  className = ''
}) => {
  const [key, setKey] = useState(0);
  const prevValueRef = useRef(value);

  useEffect(() => {
    if (prevValueRef.current !== value) {
      prevValueRef.current = value;
      setKey(prev => prev + 1);
    }
  }, [value]);

  const text = format ? format(value) : value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const chars = text.split('');

  return (
    <span key={key} className={`inline-flex items-center tabular-nums ${className}`}>
      {chars.map((char, index) => {
        const isDigit = /\d/.test(char);
        if (!isDigit) {
          return <span key={index} className="inline-block">{char}</span>;
        }
        return (
          <span
            key={index}
            className="animate-digit-flip inline-block"
            style={{
              animationDelay: `${index * 35}ms`
            }}
          >
            {char}
          </span>
        );
      })}
    </span>
  );
};
