/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        apple: {
          blue: '#0071e3',
          'blue-hover': '#0077ED',
          green: '#34c759',
          'green-bg': '#eefbf2',
          red: '#ff3b30',
          'red-bg': '#fef1f0',
          amber: '#ff9500',
          'amber-bg': '#fff8ec',
          yellow: '#ffcc00',
          50: '#fbfbfd',
          100: '#f5f5f7',
          200: '#e5e5ea',
          300: '#d1d1d6',
          400: '#aeaeb2',
          500: '#8e8e93',
          600: '#636366',
          700: '#48484a',
          800: '#2c2c2e',
          900: '#1c1c1e',
          950: '#000000',
          gray: {
            50: '#fbfbfd',
            100: '#f5f5f7',
            200: '#e5e5ea',
            300: '#d1d1d6',
            400: '#aeaeb2',
            500: '#8e8e93',
            600: '#636366',
            700: '#48484a',
            800: '#2c2c2e',
            900: '#1c1c1e',
            950: '#000000',
          }
        },
        cupertino: {
          light: {
            bg: '#F5F5F7',
            card: '#FFFFFF',
            tertiary: '#EDEDEF',
            primary: '#1D1D1F',
            secondary: '#6E6E73',
            tertiaryText: '#86868B',
            border: '#D2D2D7',
            borderSubtle: 'rgba(0, 0, 0, 0.06)',
            glass: 'rgba(255, 255, 255, 0.72)'
          },
          dark: {
            bg: '#0B0B0D',
            card: '#161618',
            tertiary: '#1F1F22',
            primary: '#F5F5F7',
            secondary: '#98989D',
            tertiaryText: '#6E6E73',
            border: 'rgba(255, 255, 255, 0.10)',
            borderSubtle: 'rgba(255, 255, 255, 0.06)',
            glass: 'rgba(22, 22, 24, 0.75)'
          }
        }
      },
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          '"SF Pro Text"',
          '"SF Pro Display"',
          'Inter',
          'system-ui',
          'sans-serif'
        ],
        mono: [
          '"SF Mono"',
          'Menlo',
          'Monaco',
          'Consolas',
          'monospace'
        ]
      },
      borderRadius: {
        'control': '10px',
        'input': '12px',
        'btn': '12px',
        'card': '18px',
        'card-lg': '24px',
        'hero': '28px',
        'modal': '28px',
      },
      boxShadow: {
        'apple-sm': '0 1px 3px rgba(0, 0, 0, 0.05)',
        'apple': '0 4px 20px -2px rgba(0, 0, 0, 0.06)',
        'apple-lg': '0 12px 32px -4px rgba(0, 0, 0, 0.08)',
        'apple-glass': '0 8px 32px 0 rgba(0, 0, 0, 0.08)',
        'cupertino-sm': '0 2px 8px 0 rgba(0, 0, 0, 0.04)',
        'cupertino': '0 4px 20px -2px rgba(0, 0, 0, 0.06)',
        'cupertino-lg': '0 12px 32px -4px rgba(0, 0, 0, 0.08)',
        'cupertino-glass': '0 8px 32px 0 rgba(0, 0, 0, 0.08)',
      },
      backdropBlur: {
        'cupertino': '24px'
      }
    },
  },
  plugins: [],
}
