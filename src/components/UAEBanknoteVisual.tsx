import React from 'react';

export type UAEDenomination = 1000 | 500 | 200 | 100 | 50 | 20 | 10 | 5 | 'coins';

interface UAEBanknoteVisualProps {
  denomination: UAEDenomination;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

export const UAEBanknoteVisual: React.FC<UAEBanknoteVisualProps> = ({
  denomination,
  size = 'md',
  className = ''
}) => {
  // Dimensions per size (compact dimensions for sleek drawer layout)
  const dimensions = {
    xs: { width: 44, height: 25 },
    sm: { width: 54, height: 30 },
    md: { width: 85, height: 48 },
    lg: { width: 140, height: 76 }
  }[size];

  if (denomination === 'coins') {
    return (
      <div
        style={{ width: dimensions.width, height: dimensions.height }}
        className={`relative flex items-center justify-center shrink-0 ${className}`}
        title="UAE Dirham Coins"
      >
        <svg
          viewBox="0 0 100 100"
          className="w-full h-full drop-shadow-md select-none"
        >
          <defs>
            <radialGradient id="coinGrad" cx="35%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="40%" stopColor="#E2E8F0" />
              <stop offset="75%" stopColor="#94A3B8" />
              <stop offset="100%" stopColor="#475569" />
            </radialGradient>
            <radialGradient id="goldCoin" cx="35%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="45%" stopColor="#EAB308" />
              <stop offset="85%" stopColor="#CA8A04" />
              <stop offset="100%" stopColor="#713F12" />
            </radialGradient>
          </defs>

          {/* Background overlapping 50 fils coin */}
          <circle cx="36" cy="56" r="30" fill="url(#coinGrad)" stroke="#475569" strokeWidth="2" />
          <circle cx="36" cy="56" r="26" fill="none" stroke="#64748B" strokeWidth="1" strokeDasharray="2 2" />
          <text x="36" y="60" textAnchor="middle" fontSize="13" fontWeight="bold" fill="#334155" fontFamily="sans-serif">50</text>

          {/* Foreground 1 AED coin with Dallah Coffee Pot */}
          <circle cx="62" cy="44" r="34" fill="url(#goldCoin)" stroke="#713F12" strokeWidth="2.5" />
          <circle cx="62" cy="44" r="30" fill="none" stroke="#CA8A04" strokeWidth="1" strokeDasharray="3 2" />
          
          {/* Stylized Dallah Pot */}
          <path
            d="M 62 26 L 64 30 L 60 30 Z M 60 30 L 64 30 L 65 37 L 59 37 Z M 57 37 Q 54 44 58 52 L 66 52 Q 70 44 67 37 Z M 58 52 L 66 52 L 68 56 L 56 56 Z M 65 39 Q 71 42 70 49 L 66 49"
            fill="#713F12"
          />
          <text x="62" y="61" textAnchor="middle" fontSize="8" fontWeight="bold" fill="#713F12" fontFamily="sans-serif">1 AED</text>
        </svg>
      </div>
    );
  }

  // Banknote Themes (authentic UAE Central Bank colors and motifs)
  const configs: Record<number, {
    primary: string;
    secondary: string;
    accent: string;
    foil: string;
    arabicNum: string;
    landmark: string;
    patternColor: string;
  }> = {
    1000: {
      primary: '#5C3818',
      secondary: '#8C5827',
      accent: '#D4AF37',
      foil: '#F59E0B',
      arabicNum: '١٠٠٠',
      landmark: 'SHEIKH ZAYED',
      patternColor: 'rgba(212,175,55,0.18)'
    },
    500: {
      primary: '#0B5E75',
      secondary: '#138CA6',
      accent: '#38BDF8',
      foil: '#0EA5E9',
      arabicNum: '٥٠٠',
      landmark: 'JUMEIRAH MOSQUE',
      patternColor: 'rgba(56,189,248,0.2)'
    },
    200: {
      primary: '#926B08',
      secondary: '#B8860B',
      accent: '#FDE047',
      foil: '#EAB308',
      arabicNum: '٢٠٠',
      landmark: 'ZAYED SPORTS CITY',
      patternColor: 'rgba(250,204,21,0.2)'
    },
    100: {
      primary: '#991B1B',
      secondary: '#DC2626',
      accent: '#FCA5A5',
      foil: '#EF4444',
      arabicNum: '١٠٠',
      landmark: 'AL FAHIDI FORT',
      patternColor: 'rgba(252,165,165,0.2)'
    },
    50: {
      primary: '#5B21B6',
      secondary: '#7C3AED',
      accent: '#C4B5FD',
      foil: '#8B5CF6',
      arabicNum: '٥٠',
      landmark: 'MEMORIAL OASIS',
      patternColor: 'rgba(196,181,253,0.2)'
    },
    20: {
      primary: '#0D7260',
      secondary: '#10B981',
      accent: '#6EE7B7',
      foil: '#059669',
      arabicNum: '٢٠',
      landmark: 'DUBAI CREEK DHOW',
      patternColor: 'rgba(110,231,183,0.2)'
    },
    10: {
      primary: '#166534',
      secondary: '#15803D',
      accent: '#86EFAC',
      foil: '#22C55E',
      arabicNum: '١٠',
      landmark: 'KHANJAR DAGGER',
      patternColor: 'rgba(134,239,172,0.2)'
    },
    5: {
      primary: '#9A3412',
      secondary: '#EA580C',
      accent: '#FDBA74',
      foil: '#F97316',
      arabicNum: '٥',
      landmark: 'CENTRAL SOUQ',
      patternColor: 'rgba(253,186,116,0.2)'
    }
  };

  const cfg = configs[denomination] || configs[100];

  return (
    <div
      style={{ width: dimensions.width, height: dimensions.height }}
      className={`relative rounded-md overflow-hidden shadow-md select-none shrink-0 border border-white/20 dark:border-black/30 group transition-transform hover:scale-105 ${className}`}
      title={`UAE ${denomination} Dirhams Banknote`}
    >
      <svg
        viewBox="0 0 160 86"
        className="w-full h-full block"
      >
        <defs>
          <linearGradient id={`grad-${denomination}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={cfg.primary} />
            <stop offset="50%" stopColor={cfg.secondary} />
            <stop offset="100%" stopColor={cfg.primary} />
          </linearGradient>

          <linearGradient id={`foilGrad-${denomination}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.8" />
            <stop offset="35%" stopColor={cfg.foil} stopOpacity="0.9" />
            <stop offset="65%" stopColor="#FFFFFF" stopOpacity="0.8" />
            <stop offset="100%" stopColor={cfg.foil} stopOpacity="0.9" />
          </linearGradient>

          {/* Guilloche pattern */}
          <pattern id={`pattern-${denomination}`} width="12" height="12" patternUnits="userSpaceOnUse">
            <circle cx="6" cy="6" r="4.5" fill="none" stroke={cfg.patternColor} strokeWidth="0.8" />
            <path d="M 0 6 Q 6 0 12 6 Q 6 12 0 6" fill="none" stroke={cfg.patternColor} strokeWidth="0.5" />
          </pattern>
        </defs>

        {/* Banknote Body */}
        <rect x="0" y="0" width="160" height="86" fill={`url(#grad-${denomination})`} />
        <rect x="0" y="0" width="160" height="86" fill={`url(#pattern-${denomination})`} />

        {/* Ornamental Border Line */}
        <rect x="3" y="3" width="154" height="80" rx="3" fill="none" stroke={cfg.accent} strokeWidth="0.8" opacity="0.6" strokeDasharray="3 1" />

        {/* Holographic Security Thread (Vertical Strip) */}
        <rect x="118" y="0" width="6" height="86" fill={`url(#foilGrad-${denomination})`} opacity="0.85" />

        {/* Top Header: United Arab Emirates Central Bank */}
        <text x="8" y="12" fontSize="5.5" fontWeight="900" fill="#FFFFFF" letterSpacing="0.4" fontFamily="sans-serif">
          CENTRAL BANK OF THE UAE
        </text>
        <text x="8" y="19" fontSize="6.5" fontWeight="bold" fill={cfg.accent} fontFamily="sans-serif">
          مَصْرِف الإِمَارَات المَرْكَزِي
        </text>

        {/* UAE National Falcon Emblem Silhouette */}
        <g transform="translate(132, 28) scale(0.45)" fill={cfg.accent} opacity="0.85">
          <circle cx="16" cy="16" r="15" fill="none" stroke="#FFFFFF" strokeWidth="1.5" />
          <path d="M 16 6 L 19 12 L 25 14 L 20 18 L 22 25 L 16 21 L 10 25 L 12 18 L 7 14 L 13 12 Z" />
        </g>

        {/* Central Denomination Watermark */}
        <text
          x="72"
          y="56"
          textAnchor="middle"
          fontSize="34"
          fontWeight="900"
          fill="#FFFFFF"
          opacity="0.22"
          fontFamily="monospace"
        >
          {denomination}
        </text>

        {/* Bottom Left Big Denomination */}
        <text x="8" y="74" fontSize="24" fontWeight="900" fill="#FFFFFF" fontFamily="sans-serif">
          {denomination}
        </text>
        <text x="8" y="82" fontSize="6.5" fontWeight="bold" fill={cfg.accent} letterSpacing="0.8" fontFamily="sans-serif">
          DIRHAMS
        </text>

        {/* Right Corner Arabic Denomination */}
        <text x="110" y="72" textAnchor="end" fontSize="20" fontWeight="bold" fill="#FFFFFF">
          {cfg.arabicNum}
        </text>
        <text x="110" y="81" textAnchor="end" fontSize="6.5" fontWeight="bold" fill={cfg.accent}>
          درهم
        </text>

        {/* Landmark watermark label */}
        <text x="58" y="78" textAnchor="middle" fontSize="4.2" fontWeight="bold" fill="#FFFFFF" opacity="0.65" letterSpacing="0.5" fontFamily="sans-serif">
          {cfg.landmark}
        </text>
      </svg>
    </div>
  );
};
