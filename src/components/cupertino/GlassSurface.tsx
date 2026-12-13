import React from 'react';

interface GlassSurfaceProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  variant?: 'nav' | 'card' | 'floating' | 'modal';
}

export const GlassSurface: React.FC<GlassSurfaceProps> = ({
  children,
  className = '',
  variant = 'card',
  ...props
}) => {
  const variantStyles = {
    nav: 'bg-white/75 dark:bg-[#161618]/75 backdrop-blur-[24px] border-b border-black/[0.06] dark:border-white/[0.08]',
    card: 'bg-white dark:bg-[#161618] rounded-[20px] border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino-sm dark:shadow-none',
    floating: 'bg-white/80 dark:bg-[#161618]/80 backdrop-blur-[24px] rounded-[24px] border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino',
    modal: 'bg-white/95 dark:bg-[#161618]/95 backdrop-blur-[28px] rounded-[28px] border border-black/[0.08] dark:border-white/[0.12] shadow-cupertino-lg'
  };

  return (
    <div className={`${variantStyles[variant]} ${className}`} {...props}>
      {children}
    </div>
  );
};
