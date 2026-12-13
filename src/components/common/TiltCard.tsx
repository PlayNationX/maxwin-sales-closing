import React from 'react';
import { useTiltPhysics } from '../../hooks/useTiltPhysics';

interface TiltCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
  scale?: number;
  perspective?: number;
  showGlare?: boolean;
}

export const TiltCard: React.FC<TiltCardProps> = ({
  children,
  className = '',
  maxTilt = 7,
  scale = 1.018,
  perspective = 1000,
  showGlare = true,
  ...props
}) => {
  const { cardRef, tiltStyle, glareStyle } = useTiltPhysics<HTMLDivElement>({
    maxTilt,
    scale,
    perspective
  });

  return (
    <div
      ref={cardRef}
      style={tiltStyle}
      className={`relative overflow-hidden preserve-3d card-tilt-smooth ${className}`}
      {...props}
    >
      {children}
      {showGlare && (
        <div
          className="pointer-events-none absolute inset-0 z-20 rounded-[inherit]"
          style={glareStyle}
          aria-hidden="true"
        />
      )}
    </div>
  );
};
