import { useRef, useState, useCallback, useEffect } from 'react';

interface TiltOptions {
  maxTilt?: number; // max tilt degrees (default 8)
  scale?: number; // scale on hover (default 1.02)
  perspective?: number; // perspective in px (default 1000)
}

export function useTiltPhysics<T extends HTMLElement = HTMLDivElement>(options: TiltOptions = {}) {
  const { maxTilt = 8, scale = 1.02, perspective = 1000 } = options;
  const cardRef = useRef<T | null>(null);
  const [style, setStyle] = useState<React.CSSProperties>({
    transform: `perspective(${perspective}px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)`,
    transition: 'transform 0.4s cubic-bezier(0.2, 0.8, 0.2, 1)'
  });
  const [glareStyle, setGlareStyle] = useState<React.CSSProperties>({
    opacity: 0,
    background: 'radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.25) 0%, rgba(255, 255, 255, 0) 70%)'
  });

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const normalizedX = (x / rect.width) - 0.5;
    const normalizedY = (y / rect.height) - 0.5;

    const rotateX = -normalizedY * maxTilt * 2;
    const rotateY = normalizedX * maxTilt * 2;

    setStyle({
      transform: `perspective(${perspective}px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(${scale}, ${scale}, ${scale})`,
      transition: 'transform 0.08s ease-out'
    });

    setGlareStyle({
      opacity: 0.55,
      background: `radial-gradient(circle at ${(x / rect.width) * 100}% ${(y / rect.height) * 100}%, rgba(255, 255, 255, 0.3) 0%, rgba(255, 255, 255, 0) 75%)`,
      transition: 'opacity 0.2s ease-out'
    });
  }, [maxTilt, scale, perspective]);

  const handleMouseLeave = useCallback(() => {
    setStyle({
      transform: `perspective(${perspective}px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)`,
      transition: 'transform 0.45s cubic-bezier(0.34, 1.56, 0.64, 1)'
    });
    setGlareStyle(prev => ({
      ...prev,
      opacity: 0,
      transition: 'opacity 0.4s ease-out'
    }));
  }, [perspective]);

  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;

    // Check prefers-reduced-motion
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    el.addEventListener('mousemove', handleMouseMove);
    el.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      el.removeEventListener('mousemove', handleMouseMove);
      el.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [handleMouseMove, handleMouseLeave]);

  return { cardRef, tiltStyle: style, glareStyle };
}
